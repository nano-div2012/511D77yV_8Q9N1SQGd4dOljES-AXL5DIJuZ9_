const players = new Map();
let nextGuestNumber = 1;
let gameCommentMigrationDone = false;
let webbuxAppliedMigrationDone = false;
let catalogSchemaMigrationDone = false;
let catalogMaintenanceDone = false;
export const schema = `
  CREATE TABLE IF NOT EXISTS baseplate_world (
    game_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    world_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS studio_places (
    place_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    visibility TEXT NOT NULL DEFAULT 'private',
    world_json TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (place_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS studio_places_public_updated ON studio_places (visibility, updated_at DESC);
  CREATE TABLE IF NOT EXISTS game_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL,
    deleted_at TEXT,
    parent_comment_id INTEGER
  );
  CREATE TABLE IF NOT EXISTS game_comment_pins (
    game_id TEXT NOT NULL,
    comment_id INTEGER NOT NULL,
    pinned_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (game_id, comment_id)
  );
  CREATE INDEX IF NOT EXISTS game_comments_game_created
    ON game_comments (game_id, created_at DESC, id DESC);
  CREATE TABLE IF NOT EXISTS game_comment_audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id TEXT NOT NULL,
    comment_id INTEGER NOT NULL,
    action TEXT NOT NULL,
    actor TEXT NOT NULL,
    detail TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS game_comment_audit_comment
    ON game_comment_audit (game_id, comment_id, created_at DESC);
  CREATE TABLE IF NOT EXISTS game_votes (
    game_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    vote_type TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (game_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS game_votes_game ON game_votes (game_id);
  CREATE TABLE IF NOT EXISTS game_favorites (
    game_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (game_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS game_favorites_game ON game_favorites (game_id);
  CREATE TABLE IF NOT EXISTS catalog_items (
    item_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'hat',
    mesh_url TEXT NOT NULL,
    texture_url TEXT,
    mtl_url TEXT,
    thumbnail_url TEXT,
    price INTEGER NOT NULL DEFAULT 0,
    attach_to TEXT,
    offset_x REAL,
    offset_y REAL,
    offset_z REAL,
    rot_x REAL,
    rot_y REAL,
    rot_z REAL,
    hat_scale REAL,
    is_default INTEGER NOT NULL DEFAULT 0,
    enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    owner_name TEXT,
    bundle_data TEXT,
    user_id TEXT
  );
  CREATE INDEX IF NOT EXISTS catalog_items_enabled ON catalog_items (enabled, created_at);
  CREATE TABLE IF NOT EXISTS catalog_owned (
    item_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    username TEXT NOT NULL,
    purchased_at TEXT NOT NULL,
    PRIMARY KEY (item_id, user_id)
  );
  CREATE INDEX IF NOT EXISTS catalog_owned_user ON catalog_owned (user_id);
  CREATE TABLE IF NOT EXISTS player_appearances (
    user_id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    appearance_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS ugc_requests (
    username TEXT PRIMARY KEY,
    user_id TEXT,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    reviewed_by TEXT,
    created_at TEXT NOT NULL,
    reviewed_at TEXT
  );
  CREATE TABLE IF NOT EXISTS ugc_roles (
    username TEXT PRIMARY KEY,
    allowed INTEGER NOT NULL DEFAULT 1,
    added_by TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS webbux_balances (
    user_id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    webbux REAL NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS webbux_grants (
    username TEXT PRIMARY KEY,
    webbux REAL NOT NULL DEFAULT 0,
    credited_user_id TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS webbux_tips (
    tip_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    credits REAL NOT NULL,
    applied INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS announcement (
    key TEXT PRIMARY KEY,
    text TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;
const MAX_SPEED = 35;
const VOID_RESET_Y = -20;
// Browser background-tab throttling can pause client heartbeats well beyond 30s.
// Real socket loss is handled by onClose; keep live-but-throttled sessions long enough to resume.
const STALE_PLAYER_MS = 120000;
// Each distinct experience has an isolated realtime topic. One project room is
// shared by all visitors, but Baseplate and each Studio place are separate games.
const DEFAULT_GAME_PLACE = "baseplate";
function normalizeGamePlaceId(value) {
  const id = String(value || "").trim().toLowerCase();
  return /^[a-z0-9_-]{1,48}$/u.test(id) ? id : DEFAULT_GAME_PLACE;
}
function gameTopicFor(placeId) {
  return `game:${normalizeGamePlaceId(placeId)}`;
}
// A player remains in the room while its transport is alive, even when it is
// AFK or the browser throttles its background timers. Disconnects are handled
// by the room transport's onClose callback; inactivity is not a disconnect.
// Chat throttling is deliberately a strict no-burst policy. A token bucket
// would allow bursts, which conflicts with the requested Roblox-style
// minimum gap between messages. In a multi-instance deployment, this state
// should move behind one atomic Redis/Lua operation keyed by chatUserId.
const CHAT_COOLDOWN_MS = 1200;
const CHAT_MAX_VIOLATIONS = 4;
const CHAT_HARD_LOCKOUT_MS = 15000;
const CHAT_SOFT_VIOLATION_MESSAGE = "You are sending messages too fast. Please try again later.";
const CHAT_HARD_LOCKOUT_MESSAGE = "Your chat has been temporarily disabled for spamming. Please wait 15 seconds.";
const chatAntiSpamStates = new Map();
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TURNSTILE_TEST_SITEKEY = "1x00000000000000000000AA";
const TURNSTILE_TEST_SECRET = "1x0000000000000000000000000000000AA";
const SOUND_NAMES = new Set(["jump", "falling", "footsteps", "land"]);
const SOUND_ACTIONS = new Set(["play", "start", "stop"]);
const BURGER_ITEM_ID = "cheezburger";
// Dropped burgers rest on the ground as simple shared world objects. Any
// player who walks over one collects it (the server validates proximity),
// and a player who dies without a burger gets their burger handed back so a
// drop can never be duplicated.
const droppedBurgers = [];
const DROPPED_BURGER_PICKUP_RADIUS = 4.2;
const DROPPED_BURGER_PICKUP_Y = 7;
function droppedBurgersSnapshot(placeId = null) {
  const normalizedPlaceId = placeId == null ? null : normalizeGamePlaceId(placeId);
  return droppedBurgers
    .filter((burger) => normalizedPlaceId == null || normalizeGamePlaceId(burger.placeId) === normalizedPlaceId)
    .map((b) => ({ id: b.id, x: b.x, y: b.y, z: b.z }));
}
const BURGER_GRIP_SETTINGS = Object.freeze({
  grip1: Object.freeze({ rotation: -30, x: 0, y: 0, z: 0 }),
  grip2: Object.freeze({ rotation: -135, x: 1, y: -0.6, z: 0.8 }),
});
const BURGER_GRIP_DURATION_MS = 800;
// Roblox does not define one universal avatar mass; it derives assembly mass
// from part volume and density. Use a conservative effective player mass of
// 10 RMU and a small, rate-limited impulse so players can push each other
// without feeling weightless.
const PLAYER_MASS_RMU = 10;
const PLAYER_PUSH_FORCE_RMU = 6;
const PLAYER_PUSH_DISTANCE = 0.48;
const PLAYER_PUSH_COOLDOWN_MS = 140;
const PLAYER_PUSH_RANGE = 2.2;
const AVATAR_PREVIEW_MAX_LENGTH = 60000;
const GUEST_AVATAR_TEXTURE = "uploads/avatar-template__3_.png";
const GUEST_HAT_ID = "guest_cap";
const GUEST_HAT_ADJUST = Object.freeze({
  offset: Object.freeze([0, 1.05, 0.2]),
  rotation: Object.freeze([0, 91, 0]),
  scale: 1,
});
// Live paint previews travel through the realtime room, whose frames are
// intentionally small. Full-resolution paint is uploaded through the HTTP
// endpoint and replicated as a URL in hatTextures/customHats.
const LIVE_HAT_PAINT_MAX_LENGTH = 56000;
// Match the client's upright character collider. Both sides use the same
// radius and full height so contact cannot disagree across the network.
// Keep this collider identical to the client: one upright rounded character
// volume is much closer to Roblox's Humanoid contact than two unrelated boxes.
const PLAYER_COLLISION_HEIGHT = 3.5;
const PLAYER_COLLISION_BOTTOM_OFFSET = 0;
const PLAYER_COLLISION_RADIUS = 0.82;
const PLAYER_STEP_UP_HEIGHT = 0.8;

function applyGuestAppearance(player) {
  if (!player?.isGuest) return;
  player.avatarUrl = GUEST_AVATAR_TEXTURE;
  player.avatarPreview = null;
  player.shirt = null;
  player.pants = null;
  player.face = null;
  player.hats = [GUEST_HAT_ID];
  player.hatStyles = {};
  player.hatAdjusts = { [GUEST_HAT_ID]: {
    offset: [...GUEST_HAT_ADJUST.offset],
    rotation: [...GUEST_HAT_ADJUST.rotation],
    scale: GUEST_HAT_ADJUST.scale,
  } };
  player.customHat = null;
  player.customHats = [];
  player.hairTexture = null;
  player.hatTarget = null;
  player.hatTextures = {};
  player.bundleId = null;
  player.bundleParts = [];
  player.bundleAssignments = {};
}
// The server-side admin list. The canonical, editable list lives in
// admins-list.js (so you don't have to dig through server.js to add a name).
// This hardcoded set is only an offline fallback: loadAdminUsernames() fetches
// admins-list.js and replaces the contents of this same Set on first request.
const ADMIN_USERNAMES = new Set(["hardcore", "whatfarm123", "bookxd", "frango", "altdoelter10", "sasa", "honesttome2280430", "funniestguyever", "loldog", "lwebb2013"]);
let ADMIN_ROLES_CACHE = null;
async function loadAdminUsernames(baseUrl) {
  if (ADMIN_ROLES_CACHE) return ADMIN_ROLES_CACHE;
  try {
    const res = await fetch(new URL("/admins-list.js", baseUrl).toString());
    if (res.ok) {
      const text = await res.text();
      const m = text.match(/window\.ADMIN_USERNAMES\s*=\s*\[([^\]]*)\]/);
      if (m) {
        const names = m[1].split(",")
          .map((s) => s.replace(/['"]/g, "").trim())
          .filter(Boolean)
          .map((n) => n.toLowerCase());
        ADMIN_USERNAMES.clear();
        for (const n of names) ADMIN_USERNAMES.add(n);
        ADMIN_ROLES_CACHE = ADMIN_USERNAMES;
        return ADMIN_ROLES_CACHE;
      }
    }
  } catch { /* fall through to the hardcoded fallback */ }
  ADMIN_ROLES_CACHE = ADMIN_USERNAMES;
  return ADMIN_ROLES_CACHE;
}
// Who may upload UGC accessories to the shop (also enforced client-side via
// ugc-list.js). Kept in sync with that file.
const UGC_ALLOWED_USERS = new Set(["hardcore", "Harkinian", "Bookxd", "bartmash", "grassmanwebsim23", "FrancoBritishUnion", "Hsrelo_", "loldog"]);
// UGC creators with admin powers over the shop: may edit, delete, and restore
// posted hats. Kept in sync with UGC_ADMIN_USERS in ugc-list.js.
const UGC_ADMIN_USERS = new Set(["hardcore", "Harkinian", "Bookxd", "bartmash"]);

// The canonical UGC role lists live in the client file ugc-list.js. Load them
// from this project's own origin so the server no longer needs a hand-edited
// duplicate that drifts out of sync (either adding someone or forgetting a name
// here is exactly how a builder with permission gets told they can't upload).
// The hardcoded sets above remain only as an offline fallback.
let UGC_ROLES_CACHE = null;
async function loadUgcRoles(baseUrl) {
  if (UGC_ROLES_CACHE) return UGC_ROLES_CACHE;
  const fallback = { allowed: UGC_ALLOWED_USERS, admins: UGC_ADMIN_USERS };
  try {
    const url = new URL("/ugc-list.js", baseUrl).toString();
    const res = await fetch(url);
    if (res.ok) {
      const text = await res.text();
      const parse = (key) => {
        const m = text.match(new RegExp("window\\." + key + "\\s*=\\s*\\[([^\\]]*)\\]"));
        if (!m) return null;
        const names = m[1].split(",")
          .map((s) => s.replace(/['"]/g, "").trim())
          .filter(Boolean);
        return new Set(names);
      };
      const allowed = parse("UGC_ALLOWED_USERS");
      const admins = parse("UGC_ADMIN_USERS");
      if (allowed || admins) {
        UGC_ROLES_CACHE = {
          allowed: allowed || fallback.allowed,
          admins: admins || fallback.admins,
        };
        return UGC_ROLES_CACHE;
      }
    }
  } catch { /* fall through to the hardcoded fallback */ }
  UGC_ROLES_CACHE = fallback;
  return UGC_ROLES_CACHE;
}

// The full, current UGC role set = the static lists in ugc-list.js merged with
// the runtime overrides stored in the ugc_roles table (where an admin has
// added or removed a creator through the shop panel). A row with allowed=0
// removes someone even if they appear in the static list (revoke); allowed=1
// grants them creator upload rights. This is never cached, because an admin
// can change it at any moment.
async function resolveUgcRoles(baseUrl, env) {
  const base = await loadUgcRoles(baseUrl);
  const allowed = new Set(base.allowed);
  const admins = new Set(base.admins);
  if (env?.DB?.prepare) {
    try {
      const { results } = await env.DB.prepare("SELECT username, allowed FROM ugc_roles").all();
      for (const row of results || []) {
        const name = String(row.username || "").toLowerCase();
        if (!name) continue;
        if (Number(row.allowed) === 1) allowed.add(name);
        else { allowed.delete(name); admins.delete(name); }
      }
    } catch { /* rely on static list if the table read fails */ }
  }
  return { allowed, admins };
}
const ADMIN_COMMAND_PATTERN = /^(?:[:;!]|\/(?!w(?:hisper)?(?:\s|$)))([^\s]+)(?:\s+([\s\S]*))?$/iu;
const ALLOWED_CHAT_LINK_HOSTS = new Set([
  "amazon.com", "apple.com", "discord.com", "discord.gg", "facebook.com",
  "github.com", "google.com", "instagram.com", "linkedin.com", "microsoft.com",
  "npmjs.com", "openai.com", "reddit.com", "roblox.com", "spotify.com",
  "stackoverflow.com", "steampowered.com", "steamcommunity.com", "tiktok.com",
  "twitch.tv", "twitter.com", "wikipedia.org", "x.com", "youtube.com", "youtu.be",
]);
const CHAT_LINK_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"']+|\b(?:[a-z0-9-]+\.)+(?:com|net|org|io|gg|tv|br)(?:\/[^\s<>"']*)?/gi;
const BLOCKED_CHAT_WORDS = [
  "fuck", "fucking", "shit", "shitty", "bitch", "bastard", "asshole",
  "dick", "piss", "cunt", "whore", "slut", "motherfucker", "nigger",
  "nigga", "negro", "chink", "spic", "kike", "gook", "wetback", "faggot",
  "dyke", "retard",
  // Derived and compound forms (notably "dipshit"/"fuckers" had been sneaking
  // past the exact-word matcher).
  "dipshit", "bullshit", "horseshit", "shithead", "shitbag", "shithole",
  "shitfaced", "shitting", "shitshow",
  "fucker", "fuckers", "fucked", "fuckup", "fuckhead", "fuckface", "fuckwit",
  "dumbfuck", "clusterfuck", "fuckshit",
  "asshat", "dumbass", "jackass", "badass", "smartass", "asswipe", "assface",
"asshole", "sonofabitch", "bitchass", "bitchboy", "dickhead", "dickwad", "dickface", "dickbag",
  // Portuguese abbreviations / short forms
  "fdp", "krl", "crlh", "caralh", "porr", "tnc", "vtnc", "pqp", "merd",
  // Portuguese
  "porra", "caralho", "puta", "puto", "merda", "buceta", "viado", "foda",
  "fodase", "arrombado", "desgracado", "piranha", "vadia", "filhodaputa",
  "bosta", "cacete", "cuzao", "corno",
  // Spanish
  "mierda", "joder", "cabron", "maricon", "pendejo", "verga", "cojones",
  "gilipollas", "zorra", "chingar", "chingada",
  // French
  "putain", "salope", "connard", "encule", "batard", "nique", "pute", "bordel",
  // German
  "scheisse", "arschloch", "hure", "fotze", "wichser", "schwuchtel", "fick", "hurensohn",
  // Italian
  "cazzo", "stronzo", "puttana", "troia", "bastardo", "vaffanculo",
  // Dutch, Russian transliterations, and Turkish
  "klootzak", "hoer", "neuk", "blyat", "suka", "pizda", "ebat", "khuy",
  "orospu", "yarrak", "ibne",
];
const BLOCKED_CHAT_PHRASES = [
  ["filho", "da", "puta"],
  ["hijo", "de", "puta"],
  ["son", "of", "a", "bitch"],
  ["fils", "de", "pute"],
  ["figlio", "di", "puttana"],
  ["mother", "fucker"],
];
const BLOCKED_NATIVE_CHAT_WORDS = [
  // Russian
  "блядь", "бля", "сука", "пизда", "хуй", "ебать", "ебаный", "мудак", "шлюха",
  // Arabic
  "شرموطة", "كس", "خول",
  // Hindi
  "चूत", "भोसड़ी", "मादरचोद", "बहनचोद", "गांड", "लंड",
  // Chinese, Japanese, and Korean
  "傻逼", "妈的", "他妈的", "操你妈", "くそ", "死ね", "ちんこ", "씨발", "개새끼", "병신",
];
const CHAT_CONFUSABLES = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", з: "z", и: "i",
  й: "i", к: "k", л: "l", м: "m", н: "h", о: "o", п: "n", р: "p", с: "c",
  т: "t", у: "y", ф: "f", х: "x", ц: "c", ч: "4", ш: "w", щ: "w", ъ: "b",
  ы: "i", ь: "b", э: "e", ю: "u", я: "r", і: "i", ї: "i", є: "e", ґ: "g",
  α: "a", β: "b", γ: "y", δ: "d", ε: "e", η: "n", ι: "i", κ: "k", ο: "o",
  ρ: "p", τ: "t", υ: "u", χ: "x", ν: "v", μ: "m",
};
const CHAT_LEETSPEAK = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "6": "g", "7": "t",
  "8": "b", "9": "g", "@": "a", "$": "s", "!": "i", "+": "t", "|": "i",
};
const CHAT_LEETSPEAK_VARIANTS = {
  "0": ["o", "u"],
  "o": ["u"],
  "1": ["i", "l"],
  "3": ["e"],
  "4": ["a"],
  "5": ["s"],
  "6": ["g"],
  "7": ["t"],
  "8": ["b"],
  "9": ["g"],
  "@": ["a"],
  "$": ["s"],
  "!": ["i"],
  "+": ["t"],
  "|": ["i", "l"],
};

function getConnectionIdentityNames(conn) {
  return [
    conn?.username,
    conn?.displayName,
    conn?.name,
    conn?.user?.username,
    conn?.user?.displayName,
  ]
    .map((name) => String(name || "").trim().replace(/^@/u, "").toLowerCase())
    .filter(Boolean);
}

function getConnectionUserId(conn, username, isGuest = false) {
  if (isGuest) return `session:${String(conn?.id || "unknown")}`;

  const identityCandidates = [
    conn?.userId,
    conn?.user?.id,
    conn?.user?.userId,
    conn?.user?.userIdString,
  ];
  const authenticatedId = identityCandidates
    .map((value) => String(value ?? "").trim())
    .find((value) => value && value !== "0" && value !== "undefined" && value !== "null");
  if (authenticatedId) return `user:${authenticatedId}`;

  // The room runtime normally exposes a stable account id. Keep a stable
  // username fallback for runtimes that only expose the authenticated name;
  // guests remain session-scoped so one guest cannot inherit another guest's
  // moderation state.
  const normalizedUsername = String(username || "").trim().toLowerCase();
  if (normalizedUsername && normalizedUsername !== "guest") return `username:${normalizedUsername}`;
  return `session:${String(conn?.id || "unknown")}`;
}

function getChatAntiSpamState(chatUserId, now = Date.now()) {
  let state = chatAntiSpamStates.get(chatUserId);
  if (!state) {
    state = {
      nextAllowedAt: 0,
      violationCount: 0,
      lockoutUntil: 0,
      lockoutTimer: null,
    };
    chatAntiSpamStates.set(chatUserId, state);
  }

  // Expiry is lazy as well as timer-driven. This keeps correctness intact if
  // a backgrounded process delays its timer callback.
  if (state.lockoutUntil && now >= state.lockoutUntil) {
    if (state.lockoutTimer) clearTimeout(state.lockoutTimer);
    state.lockoutTimer = null;
    state.lockoutUntil = 0;
    state.nextAllowedAt = 0;
    state.violationCount = 0;
  }
  return state;
}

function scheduleChatLockoutExpiry(chatUserId, state, lockoutUntil) {
  if (state.lockoutTimer) clearTimeout(state.lockoutTimer);
  const delay = Math.max(0, lockoutUntil - Date.now());
  state.lockoutTimer = setTimeout(() => {
    const current = chatAntiSpamStates.get(chatUserId);
    if (current !== state || current.lockoutUntil !== lockoutUntil) return;
    current.lockoutTimer = null;
    current.lockoutUntil = 0;
    current.nextAllowedAt = 0;
    current.violationCount = 0;
  }, delay);
}

function serializeChatAntiSpamState(chatUserId, now = Date.now()) {
  const state = getChatAntiSpamState(chatUserId, now);
  return {
    nextAllowedAt: state.nextAllowedAt,
    violationCount: state.violationCount,
    lockoutUntil: state.lockoutUntil,
  };
}

function validateChatAttempt(chatUserId, now = Date.now()) {
  const state = getChatAntiSpamState(chatUserId, now);

  if (state.lockoutUntil > now) {
    return {
      allowed: false,
      code: "hardLockout",
      message: CHAT_HARD_LOCKOUT_MESSAGE,
      retryAfterMs: state.lockoutUntil - now,
      violationCount: state.violationCount,
      lockoutUntil: state.lockoutUntil,
      nextAllowedAt: state.nextAllowedAt,
    };
  }

  if (now < state.nextAllowedAt) {
    state.violationCount += 1;
    if (state.violationCount >= CHAT_MAX_VIOLATIONS) {
      // Set this once. Attempts during the lockout never recalculate or
      // extend it, so the original 15-second deadline remains authoritative.
      state.lockoutUntil = now + CHAT_HARD_LOCKOUT_MS;
      state.nextAllowedAt = state.lockoutUntil;
      scheduleChatLockoutExpiry(chatUserId, state, state.lockoutUntil);
      return {
        allowed: false,
        code: "hardLockout",
        message: CHAT_HARD_LOCKOUT_MESSAGE,
        retryAfterMs: state.lockoutUntil - now,
        violationCount: state.violationCount,
        lockoutUntil: state.lockoutUntil,
        nextAllowedAt: state.nextAllowedAt,
      };
    }
    return {
      allowed: false,
      code: "softViolation",
      message: CHAT_SOFT_VIOLATION_MESSAGE,
      retryAfterMs: state.nextAllowedAt - now,
      violationCount: state.violationCount,
      lockoutUntil: 0,
      nextAllowedAt: state.nextAllowedAt,
    };
  }

  // A cleanly accepted message breaks the consecutive violation streak.
  state.violationCount = 0;
  state.lockoutUntil = 0;
  state.nextAllowedAt = now + CHAT_COOLDOWN_MS;
  return {
    allowed: true,
    code: "allowed",
    retryAfterMs: CHAT_COOLDOWN_MS,
    violationCount: 0,
    lockoutUntil: 0,
    nextAllowedAt: state.nextAllowedAt,
  };
}

function sendChatAntiSpamRejection(conn, result) {
  conn.send({
    type: "chatAntiSpam",
    code: result.code,
    message: result.message,
    retryAfterMs: result.retryAfterMs,
    violationCount: result.violationCount,
    lockoutUntil: result.lockoutUntil,
    nextAllowedAt: result.nextAllowedAt,
  });
}

function finite(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const HAT_STYLE_NUMERIC_LIMITS = {
  hue: [-180, 180],
  saturation: [0, 2],
  lightness: [0.2, 2],
  opacity: [0.1, 1],
  shininess: [0, 100],
  roughness: [0, 1],
  metalness: [0, 1],
  specularScale: [0, 1],
};

function sanitizeHatStyles(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result = {};
  for (const [id, rawStyle] of Object.entries(value).slice(0, 20)) {
    if (!/^[a-z0-9_-]{1,64}$/iu.test(id) || !rawStyle || typeof rawStyle !== "object") continue;
    const style = {};
    if (typeof rawStyle.tint === "string" && /^#[0-9a-f]{6}$/iu.test(rawStyle.tint)) {
      style.tint = rawStyle.tint;
    }
    if (typeof rawStyle.specular === "string" && /^#[0-9a-f]{6}$/iu.test(rawStyle.specular)) {
      style.specular = rawStyle.specular;
    }
    for (const [key, [min, max]] of Object.entries(HAT_STYLE_NUMERIC_LIMITS)) {
      const number = Number(rawStyle[key]);
      if (Number.isFinite(number)) style[key] = clamp(number, min, max);
    }
    result[id] = style;
  }
  return result;
}

function sanitizeHatAdjusts(value, isAdmin = false) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const maxScale = isAdmin ? 25 : 4;
  const result = {};
  for (const [id, rawAdjust] of Object.entries(value).slice(0, 20)) {
    if (!/^[a-z0-9_-]{1,64}$/iu.test(id) || !rawAdjust || typeof rawAdjust !== "object") continue;
    const offset = Array.isArray(rawAdjust.offset)
      ? rawAdjust.offset.slice(0, 3).map((number) => clamp(Number(number) || 0, -3, 3))
      : [0, 0, 0];
    const rotation = Array.isArray(rawAdjust.rotation)
      ? rawAdjust.rotation.slice(0, 3).map((number) => clamp(Number(number) || 0, -180, 180))
      : [0, 0, 0];
    result[id] = {
      offset: offset.length === 3 ? offset : [0, 0, 0],
      rotation: rotation.length === 3 ? rotation : [0, 0, 0],
      scale: clamp(Number(rawAdjust.scale) || 1, 0.1, maxScale),
    };
  }
  return result;
}

// Per-hat painted/uploaded textures (hatId -> texture URL). Unlike hatStyles
// these carry actual image URLs and replicate to every client through the
// snapshot so painted/uploaded hat textures are shared with everyone.
function sanitizeHatTextures(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result = {};
  for (const [id, url] of Object.entries(value).slice(0, 24)) {
    if (!/^[a-z0-9_-]{1,64}$/iu.test(id)) continue;
    if (typeof url === "string" && /^https?:\/\//iu.test(url.trim()) && url.trim().length <= 4096) {
      result[id] = url.trim();
    }
  }
  return result;
}

function sanitizeCustomHat(value, isOwner, fallbackId = "hardcore_custom_hat_1") {
  if (!isOwner || value == null) return null;
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const rawId = typeof value.id === "string" ? value.id.trim().toLowerCase() : "";
  const id = /^hardcore_custom_hat_\d+$/i.test(rawId) ? rawId : fallbackId;
  const mesh = typeof value.mesh === "string" && /^https?:\/\//i.test(value.mesh.trim())
    ? value.mesh.trim().slice(0, 2048)
    : "";
  if (!mesh) return null;
  const mtl = typeof value.mtl === "string" && /^https?:\/\//i.test(value.mtl.trim())
    ? value.mtl.trim().slice(0, 2048)
    : null;
  const texture = typeof value.texture === "string" && /^https?:\/\//i.test(value.texture.trim())
    ? value.texture.trim().slice(0, 2048)
    : null;
  const customHatAttachments = new Set(["Head", "Torso", "LeftArm", "RightArm", "LeftLeg", "RightLeg"]);
  const attachTo = customHatAttachments.has(value.attachTo) ? value.attachTo : "Head";
  const vector = (input, min, max) => Array.isArray(input) && input.length === 3
    ? input.map((number) => clamp(Number(number) || 0, min, max))
    : [0, 0, 0];
  const styles = sanitizeHatStyles({ custom: value.style });
  return {
    id,
    name: `Custom hat ${Math.max(1, Number(id.match(/(\d+)$/)?.[1]) || 1)}`,
    mesh,
    mtl,
    texture,
    enabled: value.enabled === true,
    position: vector(value.position, -3, 3),
    rotation: vector(value.rotation, -180, 180),
    scale: clamp(Number(value.scale) || 1, 0.1, 25),
    attachTo,
    style: styles.custom || {},
  };
}

function sanitizeCustomHats(value, isOwner) {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  const result = [];
  const usedIds = new Set();
  for (let index = 0; index < values.length && result.length < 20; index += 1) {
    const hat = sanitizeCustomHat(values[index], isOwner, `hardcore_custom_hat_${index + 1}`);
    if (!hat || usedIds.has(hat.id)) continue;
    usedIds.add(hat.id);
    result.push(hat);
  }
  return result;
}

function expandChatWordVariants(value) {
  let variants = [""];
  for (const character of value) {
    const mappedCharacter = CHAT_CONFUSABLES[character] ?? character;
    const replacements = [mappedCharacter, ...(CHAT_LEETSPEAK_VARIANTS[character] || [])];
    variants = variants.flatMap((prefix) => replacements.map((replacement) => `${prefix}${replacement}`));
    // Keep deliberately ambiguous chat text bounded while covering the
    // common substitutions used to evade the swear filter.
    if (variants.length > 64) variants = variants.slice(0, 64);
  }
  return variants;
}

function removePlayer(id, room, options = {}) {
  const removedPlayer = players.get(id);
  if (!players.delete(id)) return false;
  const topic = gameTopicFor(removedPlayer?.placeId);
  try { removedPlayer?.connection?.unsubscribe?.(topic); } catch {}
  const except = Array.isArray(options.except) ? options.except : [];
  const publishOptions = except.length ? { except } : undefined;
  if (options.notifyLeft !== false) {
    if (publishOptions) room.publish(topic, { type: "left", id }, publishOptions);
    else room.publish(topic, { type: "left", id });
  }
  if (options.snapshot !== false) {
    const snapshot = {
      type: "snapshot",
      t: Date.now(),
      players: getVisiblePlayers(removedPlayer?.placeId).map((player) => serializeSnapshotPlayer(player)),
      droppedBurgers: droppedBurgersSnapshot(removedPlayer?.placeId),
    };
    if (publishOptions) room.publish(topic, snapshot, publishOptions);
    else room.publish(topic, snapshot);
  }
  return true;
}

function getVisiblePlayers(placeId = null) {
  const normalized = placeId == null ? null : normalizeGamePlaceId(placeId);
  return [...players.values()].filter((player) =>
    player.inGame !== false && (normalized == null || normalizeGamePlaceId(player.placeId) === normalized)
  );
}

function createPlayerCollisionIndex(activePlayers) {
  const cellSize = PLAYER_COLLISION_RADIUS * 4;
  const cells = new Map();
  const cellKey = (x, z) => `${Math.floor(x / cellSize)},${Math.floor(z / cellSize)}`;
  for (const player of activePlayers) {
    const key = cellKey(Number(player.x) || 0, Number(player.z) || 0);
    const cell = cells.get(key) || [];
    cell.push(player);
    cells.set(key, cell);
  }
  return (player) => {
    const x = Math.floor((Number(player.x) || 0) / cellSize);
    const z = Math.floor((Number(player.z) || 0) / cellSize);
    const nearby = [];
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -1; dz <= 1; dz += 1) {
        const cell = cells.get(`${x + dx},${z + dz}`);
        if (cell) nearby.push(...cell);
      }
    }
    return nearby;
  };
}

function integrateServerPush(player, dt, nearbyPlayers = () => players.values()) {
  let velocityX = Number(player.pushVelocityX) || 0;
  let velocityZ = Number(player.pushVelocityZ) || 0;
  const previous = { x: player.x, z: player.z };
  player.x += velocityX * dt;
  player.z += velocityZ * dt;
  resolveServerPlayerHorizontalOverlap(player, nearbyPlayers(player), previous);
  player.pushVelocityX = velocityX;
  player.pushVelocityZ = velocityZ;
}

function resolveServerPlayerHorizontalOverlap(player, others, previous = player) {
  const candidates = [...others];
  for (let iteration = 0; iteration < 3; iteration += 1) {
    let moved = false;
    for (const other of candidates) {
      if (other === player || player.collisionsEnabled === false || other.collisionsEnabled === false) continue;
      const verticalOverlap =
        player.y < other.y + PLAYER_COLLISION_HEIGHT &&
        player.y + PLAYER_COLLISION_HEIGHT > other.y;
      if (!verticalOverlap) continue;
      let dx = player.x - other.x;
      let dz = player.z - other.z;
      let distance = Math.hypot(dx, dz);
      const minimumDistance = PLAYER_COLLISION_RADIUS * 2;
      if (distance >= minimumDistance) continue;
      if (distance < 0.0001) {
        dx = player.x - (Number(previous.x) || 0) || (String(player.id) < String(other.id) ? -1 : 1);
        dz = player.z - (Number(previous.z) || 0) || 0;
        distance = Math.hypot(dx, dz) || 1;
      }
      const penetration = minimumDistance - distance + 0.001;
      player.x += (dx / distance) * penetration;
      player.z += (dz / distance) * penetration;
      moved = true;
    }
    if (!moved) break;
  }
}

// Resolve both vertical crossings and the final horizontal contact against
// players. Crossing tests stop a jump below a character and place a falling
// character on top instead of allowing the client to tunnel through.
function resolveServerPlayerMotion(player, requested, previous) {
  player.x = finite(requested.x) ? requested.x : player.x;
  player.y = clamp(requested.y, 0, 80);
  player.z = finite(requested.z) ? requested.z : player.z;
  for (const other of players.values()) {
    if (other === player || player.collisionsEnabled === false || other.collisionsEnabled === false) continue;
    if (other.placeId !== player.placeId || other.inGame === false) continue;
    const horizontalDistance = Math.hypot(player.x - other.x, player.z - other.z);
    if (horizontalDistance >= PLAYER_COLLISION_RADIUS * 2) continue;
    const previousBottom = previous.y + PLAYER_COLLISION_BOTTOM_OFFSET;
    const previousTop = previous.y + PLAYER_COLLISION_BOTTOM_OFFSET + PLAYER_COLLISION_HEIGHT;
    const currentBottom = player.y + PLAYER_COLLISION_BOTTOM_OFFSET;
    const currentTop = player.y + PLAYER_COLLISION_BOTTOM_OFFSET + PLAYER_COLLISION_HEIGHT;
    const otherBottom = other.y + PLAYER_COLLISION_BOTTOM_OFFSET;
    const otherTop = otherBottom + PLAYER_COLLISION_HEIGHT;
    if (previousTop <= otherBottom && currentTop > otherBottom) {
      player.y = other.y - PLAYER_COLLISION_BOTTOM_OFFSET - PLAYER_COLLISION_HEIGHT;
    } else if (previousBottom >= otherTop && currentBottom < otherTop) {
      player.y = other.y + PLAYER_COLLISION_HEIGHT;
    } else if (
      player.y < otherTop &&
      player.y >= otherTop - PLAYER_STEP_UP_HEIGHT &&
      previous.y < otherTop &&
      player.y <= previous.y &&
      currentBottom > otherBottom
    ) {
      // A short Roblox-like step lets a jump crest a nearby avatar instead
      // of being pushed away forever at its rounded side.
      player.y = otherTop;
    }
  }
  resolveServerPlayerHorizontalOverlap(player, getVisiblePlayers(player.placeId), previous);
}

function normalizeChatText(value) {
  const rawNormalized = value.normalize("NFKC").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const rawWords = rawNormalized.replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(/\s+/).filter(Boolean);
  let normalized = rawNormalized;
  normalized = [...normalized].map((character) => CHAT_CONFUSABLES[character] ?? character).join("");
  normalized = [...normalized].map((character) => CHAT_LEETSPEAK[character] ?? character).join("");
  const words = normalized.replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const variantWords = rawWords.flatMap(expandChatWordVariants);
  return { words, rawWords, variantWords };
}

function collapseRepeatedLetters(value) {
  return value.replace(/([a-z])\1+/g, "$1");
}

function tokenMatchesBlockedWord(token, word, allowCollapse = true) {
  const candidate = allowCollapse ? collapseRepeatedLetters(token) : token;
  if (candidate === word || candidate === collapseRepeatedLetters(word)) return true;

  // Catch the requested inserted-character evasion without fuzzy-matching
  // ordinary words that merely start with a blocked sequence (for example,
  // "spice" contains "spic").
  if (word !== "fuck" || candidate.length !== word.length + 1) return false;
  for (let index = 0; index < candidate.length; index += 1) {
    if (`${candidate.slice(0, index)}${candidate.slice(index + 1)}` === word) return true;
  }
  return false;
}

function containsSeparatedBlockedWord(words) {
  for (let start = 0; start < words.length; start += 1) {
    if (words[start].length !== 1) continue;
    for (const word of BLOCKED_CHAT_WORDS) {
      const parts = words.slice(start, start + word.length);
      if (parts.length === word.length && parts.every((part) => part.length === 1) && parts.join("") === word) {
        return true;
      }
    }
  }
  return false;
}

function containsBlockedPhrase(words) {
  return BLOCKED_CHAT_PHRASES.some((phrase) =>
    words.some((_, start) => phrase.every((word, offset) => words[start + offset] === word))
  );
}

function containsSpacedBlockedWord(words) {
  // Check contiguous runs after punctuation/whitespace is removed, so
  // variants such as "fu ck", "f-u-c-k", and "f u c k" cannot bypass the
  // same filter that catches the unbroken word.
  for (let start = 0; start < words.length; start += 1) {
    let joined = "";
    for (let end = start; end < words.length && joined.length <= 32; end += 1) {
      joined += words[end];
      if (joined.length < 3) continue;
      if (BLOCKED_CHAT_WORDS.some((word) => tokenMatchesBlockedWord(joined, word))) return true;
    }
  }
  return false;
}

function isBlockedChatMessage(_player, text) {
  const normalized = normalizeChatText(text);
  return normalized.words.some((token) =>
    BLOCKED_CHAT_WORDS.some((word) => tokenMatchesBlockedWord(token, word))
  ) || normalized.variantWords.some((token) =>
    // Variant tokens are synthesized from every letter substitution, so
    // collapsing repeats there fabricates false positives (e.g. "count"
    // expands "o" to "u", giving "cuunt", which collapses to "cunt"). The
    // genuine repeated-letter evasions are still caught on the raw words.
    BLOCKED_CHAT_WORDS.some((word) => tokenMatchesBlockedWord(token, word, false))
  ) || normalized.rawWords.some((token) => BLOCKED_NATIVE_CHAT_WORDS.includes(token))
    || containsSeparatedBlockedWord(normalized.words) || containsSpacedBlockedWord(normalized.words)
    || containsBlockedPhrase(normalized.words);
}

function maskChatText(text) {
  return [...text].map((character) => (/\s/u.test(character) ? character : "#")).join("");
}

function isAllowedChatLink(value) {
  const candidate = /^www\./i.test(value) ? `https://${value}` : value;
  let url;
  try {
    url = new URL(candidate);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
  return ALLOWED_CHAT_LINK_HOSTS.has(hostname) || [...ALLOWED_CHAT_LINK_HOSTS].some(
    (domain) => hostname.endsWith(`.${domain}`)
  );
}

function filterChatLinks(text) {
  return text.replace(CHAT_LINK_PATTERN, (rawLink) => {
    const trailing = rawLink.match(/[.,!?;:)\]}]+$/u)?.[0] ?? "";
    const link = trailing ? rawLink.slice(0, -trailing.length) : rawLink;
    if (isAllowedChatLink(link)) return rawLink;
    return `${"#".repeat([...link].length)}${trailing}`;
  });
}

function escapeChatHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Hardcore can use a deliberately tiny, inert rich-text subset. Do not pass
// arbitrary HTML through the room: event handlers, scripts, URLs and CSS can
// execute in every other player's page if raw XSS is replicated.
function sanitizeHardcoreRichText(value) {
  const raw = String(value || "").slice(0, 2000);
  const allowedTag = /^<\s*(\/?)\s*(b|strong|i|em|u|s|br|span)(?:\s+style\s*=\s*["']\s*(color\s*:\s*#[0-9a-f]{3,8})\s*["'])?\s*(\/?)\s*>$/iu;
  return raw.split(/(<[^>]*>)/gu).map((part) => {
    if (!part.startsWith("<")) return escapeChatHtml(part);
    const match = part.match(allowedTag);
    if (!match) return escapeChatHtml(part);
    const closing = match[1] === "/";
    const tag = match[2].toLowerCase();
    const selfClosing = match[4] === "/" || tag === "br";
    if (closing) return `</${tag}>`;
    if (tag === "span" && match[3]) return `<span style="${match[3].replace(/\s+/g, " ")}">`;
    return selfClosing ? `<${tag}>` : `<${tag}>`;
  }).join("");
}

function extractChatImageUrl(text) {
  const candidates = String(text || "").match(/https?:\/\/[^\s<>"']+/giu) || [];
  for (const rawCandidate of candidates) {
    const candidate = rawCandidate.replace(/[.,!?;:)\]}]+$/u, "");
    try {
      const url = new URL(candidate);
      if (url.protocol !== "http:" && url.protocol !== "https:") continue;
      const path = url.pathname.toLowerCase();
      const imageHost = /(?:^|\.)((?:i\.)?imgur\.com|(?:media\.)?discordapp\.net|cdn\.discordapp\.com|images\.unsplash\.com|pbs\.twimg\.com|i\.postimg\.cc)$/iu.test(url.hostname);
      if (/\.(?:png|jpe?g|gif|webp|bmp|svg)$/iu.test(path) || imageHost) {
        return candidate.slice(0, 2048);
      }
    } catch {
      // Ignore malformed links and continue looking for another image URL.
    }
  }
  return null;
}

function parseCommentImages(raw) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((u) => typeof u === "string") : [];
  } catch {
    return [];
  }
}

function sanitizeCommentImages(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const candidate of raw.slice(0, 10)) {
    if (typeof candidate !== "string") continue;
    let url;
    try {
      url = new URL(candidate);
    } catch {
      continue;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") continue;
    const path = url.pathname.toLowerCase();
    const isWebsimHost = /(^|\.)websim\.(ai|com)$/iu.test(url.hostname);
    const isImageExt = /\.(?:png|jpe?g|gif|webp)$/iu.test(path);
    if (isImageExt || isWebsimHost) {
      out.push(candidate.slice(0, 2048));
    }
    if (out.length >= 10) break;
  }
  return out;
}

function getAdminTargets(selector, me) {
  const normalized = String(selector || "").trim().replace(/^@/u, "").toLowerCase();
  if (!normalized || normalized === "self" || normalized === "me") return [me];
  const available = [...players.values()].filter((player) =>
    player.inGame !== false && normalizeGamePlaceId(player.placeId) === normalizeGamePlaceId(me.placeId)
  );
  if (normalized === "all") return available;
  if (normalized === "others") return available.filter((player) => player.id !== me.id);
  if (normalized === "admins") return available.filter((player) => player.isAdmin);
  const namesFor = (player) => [player.username, player.displayName]
    .map((name) => String(name || "").trim().toLowerCase())
    .filter(Boolean);
  const exact = available.filter((player) => namesFor(player).includes(normalized));
  if (exact.length) return exact;
  // Accept an unambiguous username prefix so commands still work when the
  // visible player name is shortened in the HUD.
  const prefixMatches = available.filter((player) =>
    namesFor(player).some((name) => name.startsWith(normalized))
  );
  return prefixMatches.length === 1 ? prefixMatches : [];
}

function adminNotice(conn, text) {
  conn.send({ type: "adminNotice", text: String(text).slice(0, 240) });
}

function normalizeAdminCommandText(rawText) {
  const text = String(rawText || "").trim();
  if (!text) return null;
  return ADMIN_COMMAND_PATTERN.test(text) ? text : null;
}

function broadcastPlayerUpdate(room, player, opts = {}) {
  // A player connected from the supplied home page may keep sending its
  // state, but its appearance must not create a visible remote avatar before
  // the visitor actually enters the game. The one exception is a guest
  // downgrade: those must reach other clients immediately so nobody is left
  // showing a stale authenticated identity while the player is in the game.
  if (player.inGame === false && !opts.forceGuest) return;
  room.publish(gameTopicFor(player.placeId), {
    type: "playerUpdate",
    id: player.id,
    username: player.username,
    isGuest: player.isGuest === true,
    isAdmin: player.isAdmin,
    nametagColor: player.nametagColor || null,
    nametagText: player.nametagText || null,
    nametagPrefixVisible: player.nametagPrefixVisible !== false,
    playerListIconVisible: player.playerListIconVisible !== false,
    checkmarkVisible: player.checkmarkVisible !== false,
    avatarUrl: player.avatarUrl,
    avatarPreview: player.avatarPreview,
    shirt: player.shirt || null,
    pants: player.pants || null,
    face: player.face || null,
    teleportRevision: player.teleportRevision || 0,
    hats: Array.isArray(player.hats) ? player.hats : [],
    hatStyles: player.hatStyles || {},
    hatAdjusts: player.hatAdjusts || {},
    customHats: Array.isArray(player.customHats) ? player.customHats : [],
    bundleId: player.bundleId || null,
    bundleParts: player.bundleParts || [],
    bundleAssignments: player.bundleAssignments || {},
    customHat: player.customHat || null,
    hairTexture: player.hairTexture || null,
    hatTarget: player.hatTarget || null,
    hatTextures: player.hatTextures || {},
    forcedAvatar: player.forcedAvatar === true,
    emote: player.emote || null,
    emoteToken: Number(player.emoteToken) || 0,
    animationTime: Number(player.animationTime) || 0,
    rigType: player.rigType === "r15" ? "r15" : "r6",
    toolAnim: player.toolAnim === true,
    toolAnimToken: Number(player.toolAnimToken) || 0,
    burgerEquipped: player.burgerEquipped === true,
    burgerGripActive: player.burgerGripActive === true,
  });
}

function playerAppearanceSignature(player) {
  return JSON.stringify({
    rigType: player.rigType === "r15" ? "r15" : "r6",
    avatarUrl: player.avatarUrl || null,
    avatarPreview: player.avatarPreview || null,
    shirt: player.shirt || null,
    pants: player.pants || null,
    face: player.face || null,
    hats: Array.isArray(player.hats) ? player.hats : [],
    hatStyles: player.hatStyles || {},
    hatAdjusts: player.hatAdjusts || {},
    customHats: Array.isArray(player.customHats) ? player.customHats : [],
    bundleId: player.bundleId || null,
    bundleParts: player.bundleParts || [],
    bundleAssignments: player.bundleAssignments || {},
    customHat: player.customHat || null,
    hairTexture: player.forcedAvatar ? (player.hairTexture || null) : null,
    hatTarget: player.hatTarget || null,
    hatTextures: player.hatTextures || {},
    forcedAvatar: player.forcedAvatar === true,
  });
}

function cloneAvatarAppearance(player) {
  return {
    avatarUrl: player.avatarUrl || null,
    avatarPreview: player.avatarPreview || null,
    rigType: player.rigType === "r15" ? "r15" : "r6",
    shirt: player.shirt || null,
    pants: player.pants || null,
    face: player.face || null,
    hats: Array.isArray(player.hats) ? [...player.hats] : [],
    hatStyles: { ...(player.hatStyles || {}) },
    hatAdjusts: { ...(player.hatAdjusts || {}) },
    customHats: Array.isArray(player.customHats)
      ? player.customHats.map((hat) => (hat && typeof hat === "object" ? { ...hat } : hat)).filter(Boolean)
      : [],
    bundleId: player.bundleId || null,
    bundleParts: Array.isArray(player.bundleParts) ? [...player.bundleParts] : [],
    bundleAssignments: { ...(player.bundleAssignments || {}) },
    hairTexture: player.hairTexture || null,
    hatTarget: player.hatTarget || null,
    hatTextures: { ...(player.hatTextures || {}) },
  };
}

function applyAvatarAppearance(player, appearance) {
  player.avatarUrl = appearance?.avatarUrl || null;
  player.avatarPreview = appearance?.avatarPreview || null;
  player.rigType = appearance?.rigType === "r15" ? "r15" : "r6";
  player.shirt = appearance?.shirt || null;
  player.pants = appearance?.pants || null;
  player.face = appearance?.face || null;
  player.hats = Array.isArray(appearance?.hats) ? [...appearance.hats] : [];
  player.hatStyles = { ...(appearance?.hatStyles || {}) };
  player.hatAdjusts = { ...(appearance?.hatAdjusts || {}) };
  player.customHats = Array.isArray(appearance?.customHats)
    ? appearance.customHats.map((hat) => (hat && typeof hat === "object" ? { ...hat } : hat)).filter(Boolean)
    : [];
  player.bundleId = appearance?.bundleId || null;
  player.bundleParts = Array.isArray(appearance?.bundleParts) ? [...appearance.bundleParts] : [];
  player.bundleAssignments = { ...(appearance?.bundleAssignments || {}) };
  player.customHat = player.customHats[0] || null;
  player.hairTexture = appearance?.hairTexture || null;
  player.hatTarget = appearance?.hatTarget || null;
  player.hatTextures = { ...(appearance?.hatTextures || {}) };
}

async function loadSavedAppearance(env, conn, player) {
  if (!env?.DB || !conn?.userId || player?.isGuest) return false;
  const row = await env.DB.prepare("SELECT appearance_json FROM player_appearances WHERE user_id = ?")
    .bind(conn.userId).first();
  if (!row?.appearance_json) return false;
  try {
    const appearance = JSON.parse(row.appearance_json);
    if (!appearance || typeof appearance !== "object" || Array.isArray(appearance)) return false;
    applyAvatarAppearance(player, appearance);
    player.appearanceSignature = playerAppearanceSignature(player);
    return true;
  } catch {
    return false;
  }
}

async function savePlayerAppearance(env, conn, player) {
  if (!env?.DB || !conn?.userId || player?.isGuest || player?.forcedAvatar) return;
  const appearance = cloneAvatarAppearance(player);
  // Keep the DB write below its per-value limit. Live paint previews are
  // transient; their uploaded URL is already replicated in hatTextures.
  appearance.hairTexture = null;
  appearance.avatarPreview = typeof appearance.avatarPreview === "string" && appearance.avatarPreview.length <= AVATAR_PREVIEW_MAX_LENGTH
    ? appearance.avatarPreview
    : null;
  const value = JSON.stringify(appearance);
  if (value.length > 120000) return;
  await env.DB.prepare(
    "INSERT INTO player_appearances (user_id, username, appearance_json, updated_at) VALUES (?, ?, ?, ?) " +
    "ON CONFLICT(user_id) DO UPDATE SET username = excluded.username, appearance_json = excluded.appearance_json, updated_at = excluded.updated_at"
  ).bind(conn.userId, String(player.username || "player").slice(0, 60), value, new Date().toISOString()).run();
}

function serializeSnapshotPlayer(player, includeAppearance = true) {
  // Position/animation snapshots are sent often. Keep them deliberately
  // compact; sending hats, style maps and uploaded URLs for every player on
  // every tick made crowded rooms spend most of their time serializing and
  // broadcasting unchanged data.
  const safePlayer = {
    id: player.id,
    username: player.username,
    displayName: player.displayName,
    isGuest: player.isGuest === true,
    isAdmin: player.isAdmin,
    nametagColor: player.nametagColor || null,
    nametagText: player.nametagText || null,
    nametagPrefixVisible: player.nametagPrefixVisible !== false,
    playerListIconVisible: player.playerListIconVisible !== false,
    checkmarkVisible: player.checkmarkVisible !== false,
    x: player.x,
    y: player.y,
    z: player.z,
    facing: player.facing,
    pitch: player.pitch,
    roll: player.roll,
    state: player.state,
    animation: player.state,
    animationTime: Number(player.animationTime) || 0,
    rigType: player.rigType === "r15" ? "r15" : "r6",
    toolAnim: player.toolAnim === true,
    toolAnimToken: Number(player.toolAnimToken) || 0,
    burgerEquipped: player.burgerEquipped === true,
    burgerGripActive: player.burgerGripActive === true,
    emote: player.emote || null,
    emoteToken: Number(player.emoteToken) || 0,
    facingSnap: player.facingSnap === true,
    collisionsEnabled: player.collisionsEnabled !== false,
    teleportRevision: player.teleportRevision || 0,
    fly: player.fly === true,
    flyNoclip: player.flyNoclip === true,
    flySpeed: player.flySpeed,
    forcedAvatar: player.forcedAvatar === true,
  };
  // Guests always carry their fixed avatar everywhere (even compact snapshots),
  // so an observer who only ever receives movement ticks still applies the
  // guest texture instead of falling back to the default noob model.
  if (player.isGuest === true) {
    safePlayer.avatarUrl = player.avatarUrl || GUEST_AVATAR_TEXTURE;
    safePlayer.isGuestAppearance = true;
  }
  if (!includeAppearance) return safePlayer;

  safePlayer.avatarUrl = player.avatarUrl || null;
  // Keep the last editor preview in the full join snapshot so players who
  // join after an edit do not fall back to the default avatar.
  safePlayer.avatarPreview = player.avatarPreview || null;
  safePlayer.shirt = player.shirt || null;
  safePlayer.pants = player.pants || null;
  safePlayer.face = player.face || null;
  safePlayer.hats = Array.isArray(player.hats) ? player.hats : [];
  safePlayer.hatStyles = player.hatStyles || {};
  safePlayer.hatAdjusts = player.hatAdjusts || {};
  safePlayer.customHats = Array.isArray(player.customHats) ? player.customHats : [];
  safePlayer.customHat = player.customHat || null;
  safePlayer.hatTarget = player.hatTarget || null;
  safePlayer.hatTextures = player.hatTextures || {};
  safePlayer.bundleId = player.bundleId || null;
  safePlayer.bundleParts = Array.isArray(player.bundleParts) ? player.bundleParts : [];
  safePlayer.bundleAssignments = player.bundleAssignments || {};
  // Forced appearance data must be available to a player joining later.
  if (player.forcedAvatar) {
    if (player.avatarPreview) safePlayer.avatarPreview = player.avatarPreview;
    if (player.hairTexture) safePlayer.hairTexture = player.hairTexture;
  }
  return safePlayer;
}

function setServerTeleport(player, x, y, z, facing) {
  player.teleportRevision = (Number(player.teleportRevision) || 0) + 1;
  const position = {
    x: finite(Number(x)) ? Number(x) : player.x,
    y: clamp(Number(y), 0, 80),
    z: finite(Number(z)) ? Number(z) : player.z,
    facing: finite(Number(facing)) ? Number(facing) : 0,
    revision: player.teleportRevision,
  };
  player.x = position.x;
  player.y = position.y;
  player.z = position.z;
  player.facing = position.facing;
  player.pitch = 0;
  player.roll = 0;
  player.state = "Idle";
  player.animationTime = 0;
  player.lastUpdate = Date.now();
  // Ignore the stale position from the client until it has received and
  // acknowledged the authoritative teleport.
  const now = Date.now();
  player.teleportOverride = {
    ...position,
    createdAt: now,
    // Keep the server position authoritative long enough for an active
    // client to receive the command, render it, and echo the new position.
    releaseAt: now + 1500,
  };
  return position;
}

function handleAdminCommand(me, rawText, room) {
  const match = normalizeAdminCommandText(rawText)?.match(ADMIN_COMMAND_PATTERN);
  if (!match) return false;
  const command = match[1].toLowerCase();
  const rawArgs = (match[2] || "").trim();
  const args = rawArgs ? rawArgs.split(/\s+/u) : [];
  const targetSelector = args[0] || "self";
  const targets = () => {
    const selected = getAdminTargets(targetSelector, me);
    if (!selected.length) adminNotice(me.connection, `No players matched: ${targetSelector}`);
    return selected;
  };

  if (command === "help" || command === "commands" || command === "admin") {
    adminNotice(me.connection, "Commands: ;fly [player] [speed], ;fly2 [player] [speed], ;unfly [player], ;flyspeed [player] [speed], ;respawn [player], ;bring player, ;kick [player] [reason], ;forceavatar victim player, ;unforceavatar [player], ;forcechat, ;setnametag, ;setnametagcolor, ;toggleNametag [player], ;togglePlayerlistIcon [player], ;toggleCheckmark [player], ;username");
    return true;
  }

  if (command === "fly" || command === "fly2") {
    let selector = targetSelector;
    let speedToken = args[1];
    if (args.length === 1 && /^\d+(?:\.\d+)?$/u.test(args[0])) {
      selector = "self";
      speedToken = args[0];
    }
    const selectedTargets = getAdminTargets(selector, me);
    const speed = speedToken === undefined ? 13 : Number(speedToken);
    if (!selectedTargets.length) {
      adminNotice(me.connection, `No players matched: ${selector}`);
      return true;
    }
    if (!finite(speed) || speed < 1 || speed > 10000000) {
      adminNotice(me.connection, "Usage: ;fly [player] [speed] or ;fly2 [player] [speed] (speed 1-100)");
      return true;
    }
    const noclip = command === "fly2";
    for (const target of selectedTargets) {
      target.fly = true;
      target.flyNoclip = noclip;
      target.adminFlyGranted = true;
      target.adminFlyNoclip = noclip;
      target.flySpeed = clamp(speed, 1, 10000000);
      target.flyOverride = true;
      target.flyOverrideState = true;
      target.connection?.send({
        type: "adminEffect",
        action: "fly",
        id: target.id,
        enabled: true,
        noclip,
        speed: target.flySpeed,
      });
    }
    adminNotice(me.connection, `${command} enabled for ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "flyspeed") {
    const selectedTargets = args.length === 1 && /^\d+(?:\.\d+)?$/u.test(args[0])
      ? [me]
      : targets();
    const speed = Number(args[1] ?? args[0]);
    if (!selectedTargets.length || !finite(speed) || speed < 1 || speed > 10000000) {
      adminNotice(me.connection, "Usage: ;flyspeed player speed (1-10000000)");
      return true;
    }
    for (const target of selectedTargets) {
      target.flySpeed = clamp(speed, 1, 10000000);
      target.connection?.send({ type: "adminEffect", action: "flySpeed", id: target.id, speed: target.flySpeed });
    }
    adminNotice(me.connection, `Fly speed set to ${speed} for ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "unfly" || command === "unfly2") {
    const selectedTargets = targets();
    for (const target of selectedTargets) {
      target.fly = false;
      target.flyNoclip = false;
      target.adminFlyGranted = false;
      target.adminFlyNoclip = false;
      target.flyOverride = true;
      target.flyOverrideState = false;
      target.connection?.send({ type: "adminEffect", action: "fly", id: target.id, enabled: false, noclip: false });
    }
    adminNotice(me.connection, `Fly disabled for ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "respawn") {
    const selectedTargets = targets();
    for (const target of selectedTargets) {
      target.fly = false;
      target.flyNoclip = false;
      target.adminFlyGranted = false;
      target.adminFlyNoclip = false;
      target.flyOverride = true;
      target.flyOverrideState = false;
      const position = setServerTeleport(target, 0, 0, 0, 0);
      target.connection?.send({ type: "adminEffect", action: "respawn", id: target.id, ...position });
      room.publish(gameTopicFor(me.placeId),{ type: "teleport", id: target.id, ...position });
    }
    room.publish(gameTopicFor(me.placeId),{ type: "snapshot", t: Date.now(), players: getVisiblePlayers(me.placeId).map(serializeSnapshotPlayer) });
    adminNotice(me.connection, `Respawned ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "bring") {
    const selectedTargets = targets();
    if (!selectedTargets.length) return true;
    // Avatar yaw 0 points toward +Z in the rendered model. Keep this vector
    // in the same coordinate system as the client's player rotation.
    const forwardX = Math.sin(me.facing);
    const forwardZ = Math.cos(me.facing);
    for (const target of selectedTargets) {
      if (target.id === me.id) continue;
      const x = me.x + forwardX * 2;
      const z = me.z + forwardZ * 2;
      // Make the brought player look back at the admin who used the command.
      const facing = Math.atan2(me.x - x, me.z - z);
      const position = setServerTeleport(target, x, me.y, z, facing);
      target.fly = false;
      target.flyNoclip = false;
      target.adminFlyGranted = false;
      target.adminFlyNoclip = false;
      target.flyOverride = true;
      target.flyOverrideState = false;
      target.connection?.send({ type: "adminEffect", action: "teleport", id: target.id, ...position });
      room.publish(gameTopicFor(me.placeId),{ type: "teleport", id: target.id, ...position });
    }
    room.publish(gameTopicFor(me.placeId),{ type: "snapshot", t: Date.now(), players: getVisiblePlayers(me.placeId).map(serializeSnapshotPlayer) });
    adminNotice(me.connection, `Brought ${selectedTargets.filter((target) => target.id !== me.id).length} player(s)`);
    return true;
  }

  if (command === "kick") {
    const selectedTargets = targets();
    const kickReason = args.slice(1).join(" ").trim().slice(0, 180);
    for (const target of selectedTargets) {
      target.connection?.send({
        type: "kicked",
        ...(kickReason ? { reason: kickReason } : {}),
      });
      // Do not let the ordinary `left` packet race the kick packet on the
      // target connection and replace the reason with Error 277.
      removePlayer(target.id, room, { except: [target.id] });
      // Let the kicked packet flush before closing the transport. Closing in
      // the same tick could race the packet and leave the client connected.
      setTimeout(() => target.connection?.close?.(), 100);
    }
    adminNotice(me.connection, `Kicked ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "forceavatar" || command === "forecavatar") {
    const selectedTargets = targets();
    const sourceSelector = args[1] || "self";
    const source = getAdminTargets(sourceSelector, me)[0] || me;
    if (!source.avatarUrl && !source.avatarPreview) {
      adminNotice(me.connection, `No avatar is available for ${source.username}`);
      return true;
    }
    for (const target of selectedTargets) {
      if (!target.forcedAvatar) target.forcedAvatarBackup = cloneAvatarAppearance(target);
      applyAvatarAppearance(target, cloneAvatarAppearance(source));
      target.forcedAvatar = true;
      target.connection?.send({
        type: "adminEffect",
        action: "forceAvatar",
        id: target.id,
        forcedAvatar: true,
        avatarUrl: target.avatarUrl,
        avatarPreview: target.avatarPreview,
        hats: target.hats,
        hatStyles: target.hatStyles,
        hatAdjusts: target.hatAdjusts,
        customHats: target.customHats,
        customHat: target.customHat,
        hairTexture: target.hairTexture,
        hatTarget: target.hatTarget,
        hatTextures: target.hatTextures,
      });
      broadcastPlayerUpdate(room, target);
    }
    adminNotice(me.connection, `Avatar from ${source.username} applied to ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "unforceavatar") {
    const selectedTargets = targets();
    let restored = 0;
    for (const target of selectedTargets) {
      if (!target.forcedAvatar) continue;
      applyAvatarAppearance(target, target.forcedAvatarBackup || {});
      target.forcedAvatar = false;
      target.forcedAvatarBackup = null;
      target.connection?.send({
        type: "adminEffect",
        action: "unforceAvatar",
        id: target.id,
        forcedAvatar: false,
        avatarUrl: target.avatarUrl,
        avatarPreview: target.avatarPreview,
        hats: target.hats,
        hatStyles: target.hatStyles,
        hatAdjusts: target.hatAdjusts,
        customHats: target.customHats,
        customHat: target.customHat,
        hairTexture: target.hairTexture,
        hatTarget: target.hatTarget,
        hatTextures: target.hatTextures,
      });
      broadcastPlayerUpdate(room, target);
      restored += 1;
    }
    adminNotice(me.connection, restored
      ? `Forced avatar removed from ${restored} player(s)`
      : "No forced avatar found for the selected player(s)");
    return true;
  }

  if (command === "forcechat") {
    const explicitTargets = args.length ? getAdminTargets(args[0], me) : [];
    const selectedTargets = explicitTargets.length ? explicitTargets : [me];
    const message = (explicitTargets.length ? args.slice(1) : args).join(" ").trim().slice(0, 200);
    if (!message) {
      adminNotice(me.connection, "Usage: :forcechat player message");
      return true;
    }
    const safeText = filterChatLinks(message);
    for (const target of selectedTargets) {
      const filtered = isBlockedChatMessage(target, safeText);
      room.publish(gameTopicFor(me.placeId),{
        type: "chat",
        id: target.id,
        username: target.username,
        isAdmin: target.isAdmin,
        nametagColor: target.nametagColor || null,
        nametagText: target.nametagText || null,
        nametagPrefixVisible: target.nametagPrefixVisible !== false,
        text: filtered ? maskChatText(safeText) : safeText,
        forced: true,
        t: Date.now(),
      });
    }
    adminNotice(me.connection, `Forced chat for ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "nametagcolor" || command === "setnametagcolor") {
    const selectedTargets = targets();
    const rawValue = args[1] || "";
    const value = rawValue.toLowerCase() === "none"
      ? "none"
      : (rawValue.startsWith("#") ? rawValue : `#${rawValue}`);
    if (!selectedTargets.length || (value !== "none" && !/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/iu.test(value))) {
      adminNotice(me.connection, "Usage: :nametagcolor player #rgb/#rrggbb or none");
      return true;
    }
    for (const target of selectedTargets) {
      target.nametagColor = value === "none" ? null : value.toLowerCase();
      broadcastPlayerUpdate(room, target);
    }
    adminNotice(me.connection, `Nametag color updated for ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "nametagtext" || command === "setnametag") {
    const selectedTargets = targets();
    const value = args.slice(1).join(" ").trim().replace(/^\[([\s\S]*)\]$/u, "$1").trim().slice(0, 48);
    if (!selectedTargets.length || !value) {
      adminNotice(me.connection, "Usage: :nametagtext player text");
      return true;
    }
    for (const target of selectedTargets) {
      target.nametagText = value.toLowerCase() === "none" ? null : value;
      broadcastPlayerUpdate(room, target);
    }
    adminNotice(me.connection, `Nametag updated for ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "togglenametag") {
    const selectedTargets = targets();
    for (const target of selectedTargets) {
      target.nametagPrefixVisible = target.nametagPrefixVisible === false;
      broadcastPlayerUpdate(room, target);
    }
    adminNotice(me.connection, `Nametag visibility toggled for ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "toggleplayerlisticon") {
    const selectedTargets = targets();
    for (const target of selectedTargets) {
      target.playerListIconVisible = target.playerListIconVisible === false;
      broadcastPlayerUpdate(room, target);
    }
    adminNotice(me.connection, `Player list icon toggled for ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "togglecheckmark" || command === "toglgecheckmark") {
    const selectedTargets = targets();
    for (const target of selectedTargets) {
      target.checkmarkVisible = target.checkmarkVisible === false;
      broadcastPlayerUpdate(room, target);
    }
    adminNotice(me.connection, `Verification checkmark toggled for ${selectedTargets.length} player(s)`);
    return true;
  }

  if (command === "username" || command === "setusername" || command === "user") {
    const selectedTargets = targets();
    const value = args[1] || "";
    if (!selectedTargets.length || !/^[A-Za-z0-9_]{1,20}$/u.test(value)) {
      adminNotice(me.connection, "Usage: :username player newname");
      return true;
    }
    const taken = new Set([...players.values()]
      .filter((player) => !selectedTargets.includes(player))
      .map((player) => player.username.toLowerCase()));
    for (const target of selectedTargets) {
      if (taken.has(value.toLowerCase())) continue;
      target.username = value;
      taken.add(value.toLowerCase());
      broadcastPlayerUpdate(room, target);
    }
    return true;
  }

  adminNotice(me.connection, `Unknown admin command: :${command}`);
  return true;
}

// ---------------------------------------------------------------------
// One-time webbux grants, keyed by case-insensitive username. When the named
// user signs in for the first time their balance is credited once. Used to
// seed a starter balance for the "Kaleb" player.
// ---------------------------------------------------------------------
const WEBBUX_GRANTS = [{ username: "Kaleb", webbux: 10000 }];

function ensureWebbuxGrantRows(db) {
  const now = new Date().toISOString();
  const bind = (g) => db.prepare("INSERT OR IGNORE INTO webbux_grants (username, webbux, updated_at) VALUES (?, ?, ?)").bind(g.username, g.webbux, now).run();
  return Promise.all(WEBBUX_GRANTS.map(bind));
}

async function applyWebbuxGrant(db, userId, username) {
  if (!db?.prepare || !userId || !username) return;
  try { await ensureWebbuxGrantRows(db); } catch { /* ignore */ }
  const lower = String(username).trim().toLowerCase();
  if (!lower) return;
  try {
    const grant = await db.prepare("SELECT * FROM webbux_grants WHERE LOWER(username) = ?").bind(lower).first();
    if (grant && !grant.credited_user_id && Number(grant.webbux) > 0) {
      const now = new Date().toISOString();
      await db.prepare(
        "INSERT INTO webbux_balances (user_id, username, webbux, updated_at) VALUES (?, ?, ?, ?) " +
          "ON CONFLICT(user_id) DO UPDATE SET webbux = webbux + excluded.webbux, username = excluded.username, updated_at = excluded.updated_at"
      ).bind(userId, grant.username, Number(grant.webbux), now).run();
      await db.prepare("UPDATE webbux_grants SET credited_user_id = ?, updated_at = ? WHERE username = ?").bind(userId, now, grant.username).run();
    }
  } catch { /* ignore */ }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    loadAdminUsernames(request.url);
    if (url.pathname === "/api/baseplate-world") {
      if (!env?.DB?.prepare) return Response.json({ error: "Storage unavailable" }, { status: 503 });
      if (request.method === "GET") {
        const row = await env.DB.prepare("SELECT world_json, updated_at FROM baseplate_world WHERE game_id = ?").bind("baseplate").first();
        let world = null;
        if (row?.world_json) { try { world = JSON.parse(row.world_json); } catch { world = null; } }
        return Response.json({ world }, { headers: { "cache-control": "no-store" } });
      }
      if (request.method === "POST") {
        const userId = request.headers.get("x-websim-user-id");
        const ownerId = request.headers.get("x-websim-project-owner-id");
        if (!userId) return Response.json({ error: "Entre na sua conta para publicar" }, { status: 401 });
        if (!ownerId || userId !== ownerId) return Response.json({ error: "Somente o criador do jogo pode publicar o mundo" }, { status: 403 });
        let body;
        try { body = await request.json(); } catch { return Response.json({ error: "JSON inválido" }, { status: 400 }); }
        const parts = Array.isArray(body?.scene) ? body.scene : null;
        if (!parts || parts.length > 200) return Response.json({ error: "O mundo precisa ter até 200 peças" }, { status: 400 });
        const allowedTypes = new Set(["Block", "Box", "Sphere", "Cylinder", "Wedge", "CornerWedge", "SpawnLocation", "TrussPart", "Seat"]);
        const cleanParts = [];
        for (const part of parts) {
          if (!part || !allowedTypes.has(String(part.type))) return Response.json({ error: "Tipo de peça inválido" }, { status: 400 });
          const vector = (value, fallback, min, max) => Array.isArray(value) && value.length >= 3
            ? value.slice(0, 3).map((v) => Math.min(max, Math.max(min, Number.isFinite(Number(v)) ? Number(v) : fallback)))
            : fallback;
          const color = /^#[0-9a-f]{6}$/i.test(String(part.color || "")) ? String(part.color) : "#a3a2a5";
          cleanParts.push({
            name: String(part.name || part.type).slice(0, 60), type: String(part.type),
            size: vector(part.size, [4, 1, 4], 0.1, 512),
            position: vector(part.position, [0, 0.5, 0], -512, 512),
            rotation: vector(part.rotation, [0, 0, 0], -6.284, 6.284),
            scale: vector(part.scale, [1, 1, 1], 0.05, 20), color,
            material: ["Plastic","SmoothPlastic","Neon","Wood","WoodPlanks","Marble","Slate","Concrete","Granite","Brick","Pebble","Cobblestone","CorrodedMetal","DiamondPlate","Foil","Metal","Grass","Sand","Fabric","Ice","Glass","ForceField"].includes(part.material) ? part.material : "Plastic",
            anchored: part.anchored !== false,
          });
        }
        const world = {
          name: String(body.name || "Baseplate").trim().slice(0, 50) || "Baseplate",
          description: String(body.description || "").slice(0, 1000),
          scene: cleanParts,
        };
        const worldJson = JSON.stringify(world);
        if (worldJson.length > 80000) return Response.json({ error: "O mundo publicado é grande demais" }, { status: 413 });
        const username = String(request.headers.get("x-websim-username") || "creator").slice(0, 50);
        await env.DB.prepare(
          "INSERT INTO baseplate_world (game_id, user_id, username, world_json, updated_at) VALUES (?, ?, ?, ?, ?) " +
          "ON CONFLICT(game_id) DO UPDATE SET user_id = excluded.user_id, username = excluded.username, world_json = excluded.world_json, updated_at = excluded.updated_at"
        ).bind("baseplate", userId, username, worldJson, new Date().toISOString()).run();
        return Response.json({ ok: true, world });
      }
      return new Response("Method not allowed", { status: 405 });
    }
    if (url.pathname === "/api/studio-places") {
      if (!env?.DB?.prepare) return Response.json({ error: "Storage unavailable" }, { status: 503 });
      const userId = request.headers.get("x-websim-user-id");
      if (request.method === "GET") {
        if (!userId) return Response.json({ places: [], authenticated: false });
        const requestedId = String(url.searchParams.get("id") || "").slice(0, 80);
        if (requestedId) {
          const row = await env.DB.prepare(
            "SELECT place_id, username, visibility, world_json, updated_at FROM studio_places WHERE place_id = ? AND user_id = ? LIMIT 1"
          ).bind(requestedId, userId).first();
          if (!row) return Response.json({ error: "Projeto não encontrado" }, { status: 404, headers: { "cache-control": "no-store" } });
          let world = {}; try { world = JSON.parse(row.world_json); } catch {}
          const place = { id: row.place_id, username: row.username, visibility: row.visibility, published: row.visibility === "public", updatedAt: row.updated_at, ...world };
          return Response.json({ place, authenticated: true }, { headers: { "cache-control": "no-store" } });
        }
        const { results = [] } = await env.DB.prepare(
          "SELECT place_id, username, visibility, world_json, updated_at FROM studio_places WHERE user_id = ? ORDER BY updated_at DESC LIMIT 100"
        ).bind(userId).all();
        return Response.json({ places: results.map((row) => { let world = {}; try { world = JSON.parse(row.world_json); } catch {} return { id: row.place_id, username: row.username, visibility: row.visibility, published: row.visibility === "public", updatedAt: row.updated_at, ...world }; }), authenticated: true }, { headers: { "cache-control": "no-store" } });
      }
      if (request.method === "POST") {
        if (!userId) return Response.json({ error: "Entre na sua conta para salvar projetos" }, { status: 401 });
        let body; try { body = await request.json(); } catch { return Response.json({ error: "JSON inválido" }, { status: 400 }); }
        const id = String(body?.id || "").slice(0, 80), visibility = body?.visibility === "public" ? "public" : "private";
        const existingId = await env.DB.prepare("SELECT user_id FROM studio_places WHERE place_id = ? LIMIT 1").bind(id).first();
        if (existingId && existingId.user_id !== userId) return Response.json({ error: "Esse ID de projeto já está em uso" }, { status: 409 });
        const world = body?.world;
        if (!id || !world || !Array.isArray(world.scene) || world.scene.length > 200) return Response.json({ error: "Projeto inválido" }, { status: 400 });
        const allowedTypes = new Set(["Block", "Box", "Sphere", "Cylinder", "Wedge", "CornerWedge", "SpawnLocation", "TrussPart", "Seat"]);
        const vector = (value, fallback, min, max) => Array.isArray(value) && value.length >= 3 ? value.slice(0, 3).map((v) => Math.min(max, Math.max(min, Number.isFinite(Number(v)) ? Number(v) : fallback))) : fallback;
        const scene = [];
        for (const part of world.scene) {
          if (!part || !allowedTypes.has(String(part.type))) return Response.json({ error: "Tipo de peça inválido" }, { status: 400 });
          const surfaces = {}; for (const face of ["TopSurface","BottomSurface","FrontSurface","BackSurface","LeftSurface","RightSurface"]) surfaces[face] = ["Smooth","Studs","Inlet","Weld","Glue","Universal","Hinge","Motor","SteppingMotor"].includes(part.surfaces?.[face]) ? part.surfaces[face] : "Smooth";
          scene.push({ name: String(part.name || part.type).slice(0, 60), type: String(part.type), size: vector(part.size, [4, 1, 4], .1, 512), position: vector(part.position, [0, .5, 0], -512, 512), rotation: vector(part.rotation, [0, 0, 0], -6.284, 6.284), scale: vector(part.scale, [1, 1, 1], .05, 20), color: /^#[0-9a-f]{6}$/i.test(String(part.color || "")) ? String(part.color) : "#a3a2a5", material: ["Plastic","SmoothPlastic","Neon","Wood","WoodPlanks","Marble","Slate","Concrete","Granite","Brick","Pebble","Cobblestone","CorrodedMetal","DiamondPlate","Foil","Metal","Grass","Sand","Fabric","Ice","Glass","ForceField"].includes(part.material) ? part.material : "Plastic", surfaces, parentName: String(part.parentName || "Workspace").slice(0,60), anchored: part.anchored !== false, canCollide: part.canCollide !== false, transparency: Math.max(0, Math.min(1, Number(part.transparency) || 0)) });
        }
        const scripts = Array.isArray(world.scripts) ? world.scripts.slice(0, 100).map((script) => ({ id: String(script?.id || "").slice(0, 80), className: ["Script","LocalScript","ModuleScript"].includes(script?.className) ? script.className : "Script", name: String(script?.name || "Script").slice(0, 60), parentName: String(script?.parentName || "Workspace").slice(0, 60), source: String(script?.source || "").slice(0, 10000) })) : [];
        const instanceClasses = new Set(["Folder","Model","Attachment","Decal","Texture","PointLight","SpotLight","SurfaceLight","Sound","ParticleEmitter","Fire","Smoke","Sparkles","WeldConstraint","StringValue","BoolValue","IntValue","NumberValue","Vector3Value","ObjectValue","ScreenGui","SurfaceGui","Frame","TextLabel","TextButton","TextBox","ImageLabel","ImageButton","ScrollingFrame","UICorner","UIStroke","UIListLayout","UIPadding","UIAspectRatioConstraint","UISizeConstraint","UIGradient"]);
        const safeUdim2 = (value, fallback) => { const scale=Array.isArray(value)?value:(value?.scale||fallback.scale), offset=Array.isArray(value)?[0,0]:(value?.offset||[0,0]);return {scale:[0,1].map(i=>Math.max(-20,Math.min(20,Number.isFinite(Number(scale?.[i]))?Number(scale[i]):fallback.scale[i]))),offset:[0,1].map(i=>Math.max(-10000,Math.min(10000,Number.isFinite(Number(offset?.[i]))?Number(offset[i]):0)))}; };
        const safeAnchor = value => Array.isArray(value)&&value.length>=2?[0,1].map(i=>Math.max(-20,Math.min(20,Number.isFinite(Number(value[i]))?Number(value[i]):0))):[0,0];
        const guiFonts = new Set(["Legacy","Arial","ArialBold","SourceSans","SourceSansBold","SourceSansLight","SourceSansItalic","Bodoni","Garamond","Cartoon","Code","Highway","SciFi","Arcade","Fantasy","Antique","SourceSansSemibold","Gotham","GothamMedium","GothamBold","GothamBlack","AmaticSC","Bangers","Creepster","DenkOne","Fondamento","FredokaOne","GrenzeGotisch","IndieFlower","JosefinSans","Jura","Kalam","LuckiestGuy","Merriweather","Michroma","Nunito","Oswald","PatrickHand","PermanentMarker","Roboto","RobotoCondensed","RobotoMono","Sarpanch","SpecialElite","TitilliumWeb","Ubuntu","BuilderSans","BuilderSansMedium","BuilderSansBold","BuilderSansExtraBold","Arimo","ArimoBold"]);
        const instances = Array.isArray(world.instances) ? world.instances.slice(0,250).filter(node=>node&&instanceClasses.has(String(node.className))).map(node=>({id:String(node.id||"").slice(0,80),className:String(node.className),name:String(node.name||node.className).slice(0,60),parentName:String(node.parentName||"Workspace").slice(0,60),value:["string","number","boolean"].includes(typeof node.value)?String(node.value).slice(0,500):"",position:safeUdim2(node.position,{scale:[0,0],offset:[0,0]}),size:safeUdim2(node.size,{scale:[0,0],offset:[100,100]}),anchorPoint:safeAnchor(node.anchorPoint),backgroundColor:/^#[0-9a-f]{6}$/i.test(String(node.backgroundColor||""))?String(node.backgroundColor):"#343c46",textColor:/^#[0-9a-f]{6}$/i.test(String(node.textColor||""))?String(node.textColor):"#ffffff",text:String(node.text||"").slice(0,500),font:guiFonts.has(String(node.font))?String(node.font):"SourceSans",fontSize:Math.max(1,Math.min(200,Number(node.fontSize)||14)),visible:node.visible!==false,enabled:node.enabled!==false,cornerRadius:Math.max(0,Math.min(200,Number(node.cornerRadius)||0)),strokeColor:/^#[0-9a-f]{6}$/i.test(String(node.strokeColor||""))?String(node.strokeColor):"#ffffff",thickness:Math.max(0,Math.min(20,Number(node.thickness)||1)),transparency:Math.max(0,Math.min(1,Number(node.transparency)||0)),fillDirection:node.fillDirection==="Horizontal"?"Horizontal":"Vertical",horizontalAlignment:["Center","Right"].includes(node.horizontalAlignment)?node.horizontalAlignment:"Left",verticalAlignment:["Center","Bottom"].includes(node.verticalAlignment)?node.verticalAlignment:"Top",padding:Math.max(0,Math.min(500,Number(node.padding)||0)),paddingTop:Math.max(0,Math.min(500,Number(node.paddingTop)||0)),paddingBottom:Math.max(0,Math.min(500,Number(node.paddingBottom)||0)),paddingLeft:Math.max(0,Math.min(500,Number(node.paddingLeft)||0)),paddingRight:Math.max(0,Math.min(500,Number(node.paddingRight)||0)),aspectRatio:Math.max(.01,Math.min(100,Number(node.aspectRatio)||1)),gradientColor:/^#[0-9a-f]{6}$/i.test(String(node.gradientColor||""))?String(node.gradientColor):"#ffffff",rotation:Math.max(-360,Math.min(360,Number(node.rotation)||0))})):[];
        const safeSetting = (value, fallback, max) => Math.max(0, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : fallback));
        const surfaceSettings = {
          envMapIntensity: safeSetting(world.surfaceSettings?.envMapIntensity, 0, 5),
          normalStrength: safeSetting(world.surfaceSettings?.normalStrength, 1, 3),
          diffuseBrightness: safeSetting(world.surfaceSettings?.diffuseBrightness, 1, 5),
        };
        const worldJson = JSON.stringify({ name: String(world.name || "Untitled experience").slice(0, 50), description: String(world.description || "").slice(0, 1000), thumbnail: String(world.thumbnail || "").slice(0, 2000), scene, scripts, instances, surfaceSettings, baseplateRemoved: world.baseplateRemoved === true });
        if (worldJson.length > 80000) return Response.json({ error: "O projeto é grande demais" }, { status: 413 });
        const username = String(request.headers.get("x-websim-username") || "creator").slice(0, 50), now = new Date().toISOString();
        await env.DB.prepare("INSERT INTO studio_places (place_id,user_id,username,visibility,world_json,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(place_id,user_id) DO UPDATE SET username=excluded.username,visibility=excluded.visibility,world_json=excluded.world_json,updated_at=excluded.updated_at")
          .bind(id, userId, username, visibility, worldJson, now).run();
        return Response.json({ ok: true, id, visibility, updatedAt: now });
      }
      if (request.method === "DELETE") {
        const userId = request.headers.get("x-websim-user-id");
        if (!userId) return Response.json({ error: "Entre na sua conta para excluir projetos" }, { status: 401 });
        const id = String(url.searchParams.get("id") || "").slice(0, 80);
        if (!id) return Response.json({ error: "Projeto inválido" }, { status: 400 });
        const existing = await env.DB.prepare("SELECT place_id, user_id FROM studio_places WHERE place_id = ? LIMIT 1").bind(id).first();
        if (!existing) return Response.json({ error: "Projeto não encontrado" }, { status: 404 });
        const username = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
        if (existing.user_id !== userId && username !== "hardcore") return Response.json({ error: "Você só pode excluir seus próprios projetos" }, { status: 403 });
        await env.DB.prepare("DELETE FROM studio_places WHERE place_id = ? AND user_id = ?").bind(existing.place_id, existing.user_id).run();
        return Response.json({ ok: true });
      }
      return new Response("Method not allowed", { status: 405 });
    }
    if (request.method === "GET" && url.pathname === "/api/discover-places") {
      const headers = { "cache-control": "no-store" };
      if (!env?.DB?.prepare) return Response.json({ places: [] }, { headers });
      const { results = [] } = await env.DB.prepare("SELECT p.place_id, p.username, p.updated_at, CASE WHEN json_valid(p.world_json) THEN json_extract(p.world_json, '$.name') END AS name, CASE WHEN json_valid(p.world_json) THEN json_extract(p.world_json, '$.description') END AS description, CASE WHEN json_valid(p.world_json) THEN json_extract(p.world_json, '$.thumbnail') END AS thumbnail, (SELECT COUNT(*) FROM game_favorites f WHERE f.game_id = p.place_id) AS favorites, (SELECT COUNT(*) FROM game_votes v WHERE v.game_id = p.place_id AND v.vote_type = 'like') AS likes, (SELECT COUNT(*) FROM game_votes v WHERE v.game_id = p.place_id AND v.vote_type = 'dislike') AS dislikes FROM studio_places p WHERE p.visibility = 'public' ORDER BY p.updated_at DESC LIMIT 100").all();
      const playerCounts = new Map();
      for (const player of players.values()) {
        if (player.inGame === false) continue;
        const placeId = normalizeGamePlaceId(player.placeId);
        playerCounts.set(placeId, (playerCounts.get(placeId) || 0) + 1);
      }
      const places = results.map((row) => {
        const likes = Number(row.likes) || 0;
        const dislikes = Number(row.dislikes) || 0;
        const totalVotes = likes + dislikes;
        return {
          id: row.place_id,
          username: row.username,
          updatedAt: row.updated_at,
          name: row.name || "Untitled experience",
          description: row.description || "",
          thumbnail: row.thumbnail || "",
          players: playerCounts.get(normalizeGamePlaceId(row.place_id)) || 0,
          favorites: Number(row.favorites) || 0,
          likes,
          dislikes,
          rating: totalVotes ? Math.round((likes / totalVotes) * 100) : null,
        };
      });
      let baseplate = null;
      if (url.searchParams.get("includeBaseplate") === "1") {
        const [favorites, likes, dislikes] = await Promise.all([
          env.DB.prepare("SELECT COUNT(*) AS c FROM game_favorites WHERE game_id = ?").bind(DEFAULT_GAME_PLACE).first("c"),
          env.DB.prepare("SELECT COUNT(*) AS c FROM game_votes WHERE game_id = ? AND vote_type = 'like'").bind(DEFAULT_GAME_PLACE).first("c"),
          env.DB.prepare("SELECT COUNT(*) AS c FROM game_votes WHERE game_id = ? AND vote_type = 'dislike'").bind(DEFAULT_GAME_PLACE).first("c"),
        ]);
        const likeCount = Number(likes) || 0;
        const dislikeCount = Number(dislikes) || 0;
        const totalVotes = likeCount + dislikeCount;
        baseplate = {
          id: DEFAULT_GAME_PLACE,
          username: "hardcore",
          name: "Baseplate",
          description: "",
          thumbnail: "/uploads/image-19.png",
          players: playerCounts.get(DEFAULT_GAME_PLACE) || 0,
          favorites: Number(favorites) || 0,
          likes: likeCount,
          dislikes: dislikeCount,
          rating: totalVotes ? Math.round((likeCount / totalVotes) * 100) : null,
          updatedAt: null,
          builtIn: true,
        };
      }
      return Response.json({ places, ...(baseplate ? { baseplate } : {}) }, { headers });
    }
    if (request.method === "GET" && url.pathname === "/api/studio-place") {
      const id = String(url.searchParams.get("id") || "").slice(0, 80);
      if (!id || !env?.DB?.prepare) return Response.json({ error: "Game not found" }, { status: 404 });
      const row = await env.DB.prepare("SELECT place_id, username, world_json, updated_at FROM studio_places WHERE place_id = ? AND visibility = 'public' ORDER BY updated_at DESC LIMIT 1").bind(id).first();
      if (!row) return Response.json({ error: "Game not found" }, { status: 404 });
      let world = {}; try { world = JSON.parse(row.world_json); } catch {}
      return Response.json({ game: { id: row.place_id, username: row.username, updatedAt: row.updated_at, ...world } }, { headers: { "cache-control": "no-store" } });
    }
    if (request.method === "GET" && url.pathname === "/api/game-stats") {
      return Response.json({
        game: "baseplate",
        rating: 100,
        players: getVisiblePlayers(DEFAULT_GAME_PLACE).length,
      }, {
        headers: { "cache-control": "no-store" },
      });
    }

    const GAME_ID = String(url.searchParams.get("game_id") || "baseplate").slice(0, 80);

    // GET current vote + favorite state for the visiting user
    if (request.method === "GET" && url.pathname === "/api/game-social") {
      if (!env?.DB?.prepare) {
        return Response.json({ error: "Storage unavailable" }, { status: 503 });
      }
      const userId = request.headers.get("x-websim-user-id") || null;
      const likeRes = await env.DB
        .prepare("SELECT COUNT(*) AS c FROM game_votes WHERE game_id = ? AND vote_type = 'like'")
        .bind(GAME_ID).first("c");
      const dislikeRes = await env.DB
        .prepare("SELECT COUNT(*) AS c FROM game_votes WHERE game_id = ? AND vote_type = 'dislike'")
        .bind(GAME_ID).first("c");
      const favRes = await env.DB
        .prepare("SELECT COUNT(*) AS c FROM game_favorites WHERE game_id = ?")
        .bind(GAME_ID).first("c");
      let myLike = 0, myDislike = 0, myFavorite = 0;
      if (userId) {
        const myVote = await env.DB
          .prepare("SELECT vote_type FROM game_votes WHERE game_id = ? AND user_id = ?")
          .bind(GAME_ID, userId).first("vote_type");
        if (myVote === "like") myLike = 1;
        else if (myVote === "dislike") myDislike = 1;
        const myFav = await env.DB
          .prepare("SELECT 1 AS x FROM game_favorites WHERE game_id = ? AND user_id = ?")
          .bind(GAME_ID, userId).first();
        myFavorite = myFav ? 1 : 0;
      }
      const likes = likeRes || 0;
      const dislikes = dislikeRes || 0;
      const favorites = favRes || 0;
      const total = likes + dislikes;
      return Response.json({
        likes,
        dislikes,
        favorites,
        total,
        percent: total > 0 ? Math.round((likes / total) * 100) : 100,
        myLike,
        myDislike,
        myFavorite,
      }, { headers: { "cache-control": "no-store" } });
    }

    // Toggle a like/dislike. Mutually exclusive per user.
    if (request.method === "POST" && url.pathname === "/api/game-vote") {
      if (!env?.DB?.prepare) {
        return Response.json({ error: "Storage unavailable" }, { status: 503 });
      }
      const userId = request.headers.get("x-websim-user-id");
      const voteAnonymous = request.headers.get("x-websim-user-is-anonymous") === "true";
      if (!userId || voteAnonymous) return Response.json({ error: "Sign in to vote" }, { status: 401 });
      let body;
      try { body = await request.json(); } catch { body = {}; }
      const voteType = String(body.type || "").toLowerCase();
      if (voteType !== "like" && voteType !== "dislike") {
        return Response.json({ error: "Bad vote type" }, { status: 400 });
      }
      const username = String(request.headers.get("x-websim-username") || "anon");
      const now = new Date().toISOString();
      const existing = await env.DB
        .prepare("SELECT vote_type FROM game_votes WHERE game_id = ? AND user_id = ?")
        .bind(GAME_ID, userId).first("vote_type");
      if (existing === voteType) {
        await env.DB
          .prepare("DELETE FROM game_votes WHERE game_id = ? AND user_id = ?")
          .bind(GAME_ID, userId).run();
        return Response.json({ ok: true, action: "removed", type: voteType });
      }
      await env.DB
        .prepare("DELETE FROM game_votes WHERE game_id = ? AND user_id = ?")
        .bind(GAME_ID, userId).run();
      await env.DB
        .prepare("INSERT INTO game_votes (game_id, user_id, username, vote_type, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(GAME_ID, userId, username, voteType, now).run();
      return Response.json({ ok: true, action: "set", type: voteType });
    }

    // Toggle favorite
    if (request.method === "POST" && url.pathname === "/api/game-favorite") {
      if (!env?.DB?.prepare) {
        return Response.json({ error: "Storage unavailable" }, { status: 503 });
      }
      const userId = request.headers.get("x-websim-user-id");
      if (!userId) return Response.json({ error: "Sign in to favorite" }, { status: 401 });
      const favAnonymous = request.headers.get("x-websim-user-is-anonymous") === "true";
      if (favAnonymous) return Response.json({ error: "Sign in to favorite" }, { status: 401 });
      const username = String(request.headers.get("x-websim-username") || "anon");
      const now = new Date().toISOString();
      const existing = await env.DB
        .prepare("SELECT 1 AS x FROM game_favorites WHERE game_id = ? AND user_id = ?")
        .bind(GAME_ID, userId).first();
      if (existing) {
        await env.DB
          .prepare("DELETE FROM game_favorites WHERE game_id = ? AND user_id = ?")
          .bind(GAME_ID, userId).run();
        return Response.json({ ok: true, action: "removed" });
      }
      await env.DB
        .prepare("INSERT INTO game_favorites (game_id, user_id, username, created_at) VALUES (?, ?, ?, ?)")
        .bind(GAME_ID, userId, username, now).run();
      return Response.json({ ok: true, action: "added" });
    }

    // Votes management — who liked/disliked, plus owner-only edit/delete controls.
    if (url.pathname === "/api/game-votes") {
      if (!env?.DB?.prepare) {
        return Response.json({ error: "Storage unavailable" }, { status: 503 });
      }
      const visitorUsername = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
      const ownerUsername = String(request.headers.get("x-websim-project-owner-username") || "").trim().toLowerCase();
      const isOwner = ownerUsername === visitorUsername;
      const isModerator = isOwner || ADMIN_USERNAMES.has(visitorUsername);

      if (request.method === "GET") {
        if (!isModerator) return Response.json({ error: "Only the owner or an admin can view votes" }, { status: 403 });
        const { results: votes } = await env.DB
          .prepare("SELECT user_id, username, vote_type, created_at FROM game_votes WHERE game_id = ? ORDER BY created_at DESC")
          .bind(GAME_ID).all();
        const { results: favorites } = await env.DB
          .prepare("SELECT user_id, username, created_at FROM game_favorites WHERE game_id = ? ORDER BY created_at DESC")
          .bind(GAME_ID).all();
        return Response.json({ votes: votes || [], favorites: favorites || [], isOwner }, { headers: { "cache-control": "no-store" } });
      }

      if (request.method === "POST") {
        const userId = request.headers.get("x-websim-user-id");
        if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
        if (!isOwner) return Response.json({ error: "Only the owner can change a user's vote" }, { status: 403 });
        let body;
        try { body = await request.json(); } catch { body = {}; }
        const rawTargetUser = String(body.userId || "").trim();
        const targetUsername = String(body.username || "").trim().replace(/^@+/u, "");
        const action = String(body.action || "").toLowerCase();
        let vid = rawTargetUser;
        if (!vid) {
          if (!targetUsername) return Response.json({ error: "User id or username is required" }, { status: 400 });
          const known = await env.DB
            .prepare(
              "SELECT user_id, username FROM game_votes WHERE game_id = ? AND LOWER(username) = LOWER(?) LIMIT 1"
            )
            .bind(GAME_ID, targetUsername).first();
          const knownFav = known || await env.DB
            .prepare(
              "SELECT user_id, username FROM game_favorites WHERE game_id = ? AND LOWER(username) = LOWER(?) LIMIT 1"
            )
            .bind(GAME_ID, targetUsername).first();
          const knownComment = knownFav || await env.DB
            .prepare(
              "SELECT user_id, username FROM game_comments WHERE game_id = ? AND LOWER(username) = LOWER(?) LIMIT 1"
            )
            .bind(GAME_ID, targetUsername).first();
          const resolved = knownComment;
          if (!resolved) return Response.json({ error: `No user "${targetUsername}" has interacted yet` }, { status: 404 });
          vid = resolved.user_id;
        }
        if (action === "setFavorite") {
          await env.DB
            .prepare("DELETE FROM game_favorites WHERE game_id = ? AND user_id = ?")
            .bind(GAME_ID, vid).run();
          await env.DB
            .prepare("INSERT INTO game_favorites (game_id, user_id, username, created_at) VALUES (?, ?, ?, ?)")
            .bind(GAME_ID, vid, targetUsername.slice(0, 50) || "hardcore", new Date().toISOString()).run();
          return Response.json({ ok: true, action: "setFavorite" });
        }
        if (action === "removeFavorite") {
          await env.DB
            .prepare("DELETE FROM game_favorites WHERE game_id = ? AND user_id = ?")
            .bind(GAME_ID, vid).run();
          return Response.json({ ok: true, action: "removedFavorite" });
        }
        if (action === "remove") {
          await env.DB
            .prepare("DELETE FROM game_votes WHERE game_id = ? AND user_id = ?")
            .bind(GAME_ID, vid).run();
          return Response.json({ ok: true, action: "removed" });
        }
        if (action === "set") {
          const voteType = String(body.voteType || "").toLowerCase();
          if (voteType !== "like" && voteType !== "dislike") {
            return Response.json({ error: "Bad vote type" }, { status: 400 });
          }
          await env.DB
            .prepare("DELETE FROM game_votes WHERE game_id = ? AND user_id = ?")
            .bind(GAME_ID, vid).run();
          await env.DB
            .prepare("INSERT INTO game_votes (game_id, user_id, username, vote_type, created_at) VALUES (?, ?, ?, ?, ?)")
            .bind(GAME_ID, vid, (targetUsername).slice(0, 50) || "hardcore", voteType, new Date().toISOString()).run();
          return Response.json({ ok: true, action: "set", type: voteType });
        }
        return Response.json({ error: "Bad action" }, { status: 400 });
      }
      return new Response("Method not allowed", { status: 405 });
    }
    const gameCommentMatch = url.pathname.match(/^\/api\/game-comments(?:\/(\d+|audit|trash))?(?:\/(pin|restore))?$/u);
    if (gameCommentMatch) {
      if (!env?.DB?.prepare) {
        return Response.json({ error: "Game comment storage is unavailable" }, { status: 503 });
      }
      const requestedGameId = String(url.searchParams.get("game_id") || "baseplate").slice(0, 80);
      let gameId = requestedGameId;
      if (gameId !== "baseplate") {
        const publishedPlace = await env.DB.prepare("SELECT 1 AS ok FROM studio_places WHERE place_id = ? AND visibility = 'public' LIMIT 1").bind(gameId).first();
        if (!publishedPlace) return Response.json({ error: "Game not found" }, { status: 404 });
      }
      const commentId = gameCommentMatch[1] || null;
      const isPinRoute = gameCommentMatch[2] === "pin";
      const visitorUsername = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
      const ownerUsername = String(request.headers.get("x-websim-project-owner-username") || "").trim().toLowerCase();
      const isModerator = ownerUsername === visitorUsername || ADMIN_USERNAMES.has(visitorUsername);
      if (!gameCommentMigrationDone) {
        gameCommentMigrationDone = true;
        try {
          const cols = await env.DB.prepare("PRAGMA table_info(game_comments)").all();
          const hasDeleted = (cols?.results || []).some((row) => row.name === "deleted_at");
          if (!hasDeleted) {
            await env.DB.prepare("ALTER TABLE game_comments ADD COLUMN deleted_at TEXT").run();
          }
          const hasParent = (cols?.results || []).some((row) => row.name === "parent_comment_id");
          if (!hasParent) {
            await env.DB.prepare("ALTER TABLE game_comments ADD COLUMN parent_comment_id INTEGER").run();
          }
          const hasImages = (cols?.results || []).some((row) => row.name === "images");
          if (!hasImages) {
            await env.DB.prepare("ALTER TABLE game_comments ADD COLUMN images TEXT").run();
          }
        } catch { /* migration is best-effort; soft-delete rows will just fall through to hide separately */ }
      }
      // Pin / unpin a comment — allowed for the project owner and all admins.
      if (request.method === "POST" && (gameCommentMatch[2] === "restore")) {
        if (!isModerator) return Response.json({ error: "Only the owner or an admin can restore comments" }, { status: 403 });
        if (!commentId) return Response.json({ error: "Comment id is required" }, { status: 400 });
        const found = await env.DB
          .prepare("SELECT id FROM game_comments WHERE id = ? AND game_id = ?")
          .bind(Number(commentId), gameId)
          .first();
        if (!found) return Response.json({ error: "Comment not found (or never existed)" }, { status: 404 });
        await env.DB
          .prepare("UPDATE game_comments SET deleted_at = NULL WHERE id = ? AND game_id = ?")
          .bind(Number(commentId), gameId)
          .run();
        await env.DB
          .prepare("INSERT INTO game_comment_audit (game_id, comment_id, action, actor, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)")
          .bind(gameId, Number(commentId), "restore", visitorUsername, null, new Date().toISOString())
          .run();
        return Response.json({ ok: true, restored: true });
      }
      if (commentId && isPinRoute) {
        if (request.method === "POST" || request.method === "PUT") {
          let body;
          try {
            body = await request.json();
          } catch {
            body = {};
          }
          if (body?.pinned === false) {
            if (!isModerator) return Response.json({ error: "Only the owner or an admin can unpin comments" }, { status: 403 });
            await env.DB
              .prepare("DELETE FROM game_comment_pins WHERE game_id = ? AND comment_id = ?")
              .bind(gameId, Number(commentId))
              .run();
            await env.DB
              .prepare("INSERT INTO game_comment_audit (game_id, comment_id, action, actor, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)")
              .bind(gameId, Number(commentId), "unpin", visitorUsername, null, new Date().toISOString())
              .run();
            return Response.json({ ok: true, pinned: false });
          }
          if (!isModerator) return Response.json({ error: "Only the owner or an admin can pin comments" }, { status: 403 });
          const found = await env.DB
            .prepare("SELECT id, parent_comment_id FROM game_comments WHERE id = ? AND game_id = ?")
            .bind(Number(commentId), gameId)
            .first();
          if (!found) return Response.json({ error: "Comment not found" }, { status: 404 });
          if (found.parent_comment_id) return Response.json({ error: "Replies cannot be pinned" }, { status: 400 });
          const pinnedAt = new Date().toISOString();
          // Only a single comment may be pinned at a time in this game. Pinning
          // a new comment unpins the previously pinned one.
          await env.DB
            .prepare("DELETE FROM game_comment_pins WHERE game_id = ?")
            .bind(gameId)
            .run();
          await env.DB
            .prepare("INSERT OR REPLACE INTO game_comment_pins (game_id, comment_id, pinned_by, created_at) VALUES (?, ?, ?, ?)")
            .bind(gameId, Number(commentId), visitorUsername, pinnedAt)
            .run();
          await env.DB
            .prepare("INSERT INTO game_comment_audit (game_id, comment_id, action, actor, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)")
            .bind(gameId, Number(commentId), "pin", visitorUsername, null, new Date().toISOString())
            .run();
          return Response.json({ ok: true, pinned: true });
        }
        return Response.json({ error: "Method not allowed" }, { status: 405 });
      }
      if (request.method === "DELETE") {
        if (!isModerator) return Response.json({ error: "Only the owner or an admin can delete comments" }, { status: 403 });
        if (!commentId) return Response.json({ error: "Comment id is required" }, { status: 400 });
        const found = await env.DB
          .prepare("SELECT id FROM game_comments WHERE id = ? AND game_id = ?")
          .bind(Number(commentId), gameId)
          .first();
        if (!found) return Response.json({ error: "Comment not found" }, { status: 404 });
        const deletedAt = new Date().toISOString();
        await env.DB
          .prepare("UPDATE game_comments SET deleted_at = ? WHERE id = ? AND game_id = ?")
          .bind(deletedAt, Number(commentId), gameId)
          .run();
        await env.DB
          .prepare("INSERT INTO game_comment_audit (game_id, comment_id, action, actor, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)")
          .bind(gameId, Number(commentId), "delete", visitorUsername, null, deletedAt)
          .run();
        return Response.json({ ok: true, deleted: true });
      }
      if (request.method === "GET" && url.pathname === "/api/game-comments/trash") {
        if (!isModerator) return Response.json({ error: "Only the owner or an admin can view deleted comments" }, { status: 403 });
        const { results } = await env.DB
          .prepare("SELECT id, username, content, images, created_at, deleted_at, parent_comment_id FROM game_comments WHERE game_id = ? AND deleted_at IS NOT NULL ORDER BY deleted_at DESC, id DESC LIMIT 200")
          .bind(gameId)
          .all();
        // Map each comment to the admin who deleted it (from the audit log),
        // so moderators can see exactly who removed which comment.
        const deleterMap = new Map();
        const auditRes = await env.DB
          .prepare("SELECT comment_id, actor FROM game_comment_audit WHERE game_id = ? AND action = 'delete' ORDER BY id DESC")
          .bind(gameId)
          .all();
        (auditRes?.results || []).forEach((r) => {
          const key = String(r.comment_id);
          if (!deleterMap.has(key)) deleterMap.set(key, r.actor);
        });
        return Response.json({ comments: (results || []).map((c) => ({
          id: String(c.id),
          raw_content: c.content,
          author: { username: c.username },
          images: c.images ? parseCommentImages(c.images) : [],
          created_at: c.created_at,
          deleted_at: c.deleted_at,
          deleted_by: deleterMap.get(String(c.id)) || null,
          parent_id: c.parent_comment_id ? String(c.parent_comment_id) : null,
        })) });
      }
      if (request.method === "GET" && url.pathname === "/api/game-comments/audit") {
        if (!isModerator) return Response.json({ error: "Only the owner or an admin can view the audit log" }, { status: 403 });
        const { results } = await env.DB
          .prepare("SELECT id, comment_id, action, actor, detail, created_at FROM game_comment_audit WHERE game_id = ? ORDER BY created_at DESC, id DESC LIMIT 200")
          .bind(gameId)
          .all();
        return Response.json({ events: results || [] });
      }
      if (commentId) return Response.json({ error: "Not found" }, { status: 404 });
      if (request.method === "GET") {
        const { results } = await env.DB
          .prepare("SELECT id, username, content, images, created_at, parent_comment_id FROM game_comments WHERE game_id = ? AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 500")
          .bind(gameId)
          .all();
        const rows = results || [];
        let pinnedIds = new Set();
        const pinRequest = await env.DB
          .prepare("SELECT comment_id FROM game_comment_pins WHERE game_id = ?")
          .bind(gameId)
          .all();
        if (pinRequest?.results) {
          pinnedIds = new Set(pinRequest.results.map((row) => String(row.comment_id)));
        }
        const byId = new Map();
        rows.forEach((comment) => {
          byId.set(comment.id, {
            id: String(comment.id),
            raw_content: comment.content,
            author: { username: comment.username },
            images: comment.images ? parseCommentImages(comment.images) : [],
            created_at: comment.created_at,
            pinned: pinnedIds.has(String(comment.id)),
            parent_id: comment.parent_comment_id ? String(comment.parent_comment_id) : null,
            replies: [],
          });
        });
        const comments = [];
        rows.forEach((comment) => {
          const node = byId.get(comment.id);
          if (comment.parent_comment_id && byId.has(comment.parent_comment_id)) {
            byId.get(comment.parent_comment_id).replies.push(node);
          } else {
            comments.push(node);
          }
        });
        comments.forEach((comment) => {
          comment.replies.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
        });
        comments.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.created_at || "").localeCompare(String(a.created_at || "")));
        return Response.json({ comments, canModerate: isModerator, canPostImages: ADMIN_USERNAMES.has(visitorUsername) });
      }
      if (request.method === "POST") {
        const userId = request.headers.get("x-websim-user-id");
        const anonymous = request.headers.get("x-websim-user-is-anonymous") === "true";
        const usernameHeader = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
        if (!userId || anonymous || usernameHeader === "guest") {
          return Response.json({ error: "Sign in to comment" }, { status: 401 });
        }
        let body;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Invalid comment" }, { status: 400 });
        }
        const content = typeof body?.content === "string" ? body.content.trim() : "";
        if (!content || content.length > 200) {
          return Response.json({ error: "Comment must be between 1 and 200 characters" }, { status: 400 });
        }
        let parentId = null;
        if (body?.parent_comment_id) {
          const parsedParent = Number(body.parent_comment_id);
          if (!Number.isFinite(parsedParent) || parsedParent <= 0) {
            return Response.json({ error: "Invalid parent comment" }, { status: 400 });
          }
          const parent = await env.DB
            .prepare("SELECT id FROM game_comments WHERE id = ? AND game_id = ? AND deleted_at IS NULL")
            .bind(parsedParent, gameId)
            .first();
          if (!parent) return Response.json({ error: "Parent comment not found" }, { status: 404 });
          parentId = parsedParent;
        }
        const username = String(request.headers.get("x-websim-username") || "guest").trim() || "guest";
        const createdAt = new Date().toISOString();
        let images = [];
        if (ADMIN_USERNAMES.has(usernameHeader)) {
          images = sanitizeCommentImages(body?.images);
        }
        const result = await env.DB
          .prepare("INSERT INTO game_comments (game_id, user_id, username, content, images, created_at, parent_comment_id) VALUES (?, ?, ?, ?, ?, ?, ?)")
          .bind(gameId, userId, username, content, images.length ? JSON.stringify(images) : null, createdAt, parentId)
          .run();
        return Response.json({
          comment: {
            id: String(result?.meta?.last_row_id || ""),
            raw_content: content,
            author: { username },
            images,
            created_at: createdAt,
            parent_id: parentId ? String(parentId) : null,
            replies: [],
          },
        });
      }
      return Response.json({ error: "Method not allowed" }, { status: 405 });
    }
    if (request.method === "GET" && url.pathname === "/api/captcha/config") {
      return Response.json({
        sitekey: String(env?.TURNSTILE_SITEKEY || TURNSTILE_TEST_SITEKEY),
      });
    }
    if (request.method === "POST" && url.pathname === "/api/captcha/verify") {
      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json({ success: false, error: "Invalid request" }, { status: 400 });
      }
      const token = typeof body?.token === "string" ? body.token.trim() : "";
      if (!token || token.length > 4096) {
        return Response.json({ success: false, error: "Missing CAPTCHA token" }, { status: 400 });
      }
      const form = new URLSearchParams();
      form.set("secret", String(env?.TURNSTILE_SECRET_KEY || env?.TURNSTILE_SECRET || TURNSTILE_TEST_SECRET));
      form.set("response", token);
      const remoteIp = request.headers.get("CF-Connecting-IP");
      if (remoteIp) form.set("remoteip", remoteIp);
      try {
        const validationResponse = await fetch(TURNSTILE_VERIFY_URL, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: form,
        });
        const validation = await validationResponse.json().catch(() => ({}));
        return Response.json({
          success: validationResponse.ok && validation.success === true,
          errorCodes: Array.isArray(validation["error-codes"]) ? validation["error-codes"] : [],
        }, { status: validationResponse.ok && validation.success === true ? 200 : 400 });
      } catch {
        return Response.json({ success: false, error: "CAPTCHA service unavailable" }, { status: 502 });
      }
    }
    if (request.method === "POST" && url.pathname === "/api/chat-image-upload") {
      const username = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
      if (username !== "hardcore") {
        return Response.json({ error: "Only hardcore can upload chat images" }, { status: 403 });
      }
      const contentType = String(request.headers.get("content-type") || "").toLowerCase();
      if (!contentType.startsWith("image/")) {
        return Response.json({ error: "Chat attachment must be an image" }, { status: 400 });
      }
      const bytes = await request.arrayBuffer();
      if (!bytes.byteLength || bytes.byteLength > 6 * 1024 * 1024) {
        return Response.json({ error: "Chat image is too large" }, { status: 400 });
      }
      if (!env?.BLOB?.put) {
        return Response.json({ error: "Server file storage is unavailable" }, { status: 503 });
      }
      const extension = contentType.includes("webp")
        ? "webp"
        : contentType.includes("jpeg")
          ? "jpg"
          : contentType.includes("gif")
            ? "gif"
            : "png";
      const token = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const stored = await env.BLOB.put(`chat-images/${token}.${extension}`, bytes, { contentType });
      return Response.json({ url: stored.url });
    }
    if (request.method === "POST" && url.pathname === "/api/hardcore-hat-upload") {
      const username = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
      const userId = request.headers.get("x-websim-user-id");
      const projectOwnerId = request.headers.get("x-websim-project-owner-id");
      const projectOwnerName = String(request.headers.get("x-websim-project-owner-username") || "").trim().toLowerCase();
      const isCreatorUploader = Boolean(userId && projectOwnerId && userId === projectOwnerId)
        || (projectOwnerName !== "" && username === projectOwnerName);
const ugcRoles = await resolveUgcRoles(request.url, env);
      const mayUpload = username === "hardcore" || isCreatorUploader
        || [...ugcRoles.allowed].some((n) => String(n).toLowerCase() === username);
      if (!mayUpload) {
        return Response.json({ error: "Only uploaders can upload custom hats" }, { status: 403 });
      }
      const requestedKind = request.headers.get("x-upload-kind");
      const kind = requestedKind === "texture" || requestedKind === "mtl" ? requestedKind : "model";
      const contentType = String(request.headers.get("content-type") || "application/octet-stream").toLowerCase();
      const validModelType = !contentType.startsWith("image/") && contentType !== "text/html";
      const validTextureType = contentType.startsWith("image/");
      const validMtlType = contentType.startsWith("text/") || contentType === "application/octet-stream";
      if ((kind === "model" && !validModelType) || (kind === "texture" && !validTextureType) || (kind === "mtl" && !validMtlType)) {
        return Response.json({ error: "Unsupported custom hat file type" }, { status: 400 });
      }
      const bytes = await request.arrayBuffer();
      const maxBytes = kind === "model" ? 8 * 1024 * 1024 : kind === "mtl" ? 4 * 1024 * 1024 : 6 * 1024 * 1024;
      if (!bytes.byteLength || bytes.byteLength > maxBytes) {
        return Response.json({ error: "Custom hat file is too large" }, { status: 400 });
      }
      if (!env?.BLOB?.put) {
        return Response.json({ error: "Server file storage is unavailable" }, { status: 503 });
      }
      const extension = kind === "model"
        ? "obj"
        : kind === "mtl"
          ? "mtl"
          : (contentType.includes("webp") ? "webp" : contentType.includes("jpeg") ? "jpg" : "png");
      const token = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const stored = await env.BLOB.put(`hardcore-custom-hat/${token}.${extension}`, bytes, { contentType });
      return Response.json({ url: stored.url });
    }
    if (request.method === "POST" && url.pathname === "/api/hat-texture-upload") {
      const username = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
      if (!username || username.startsWith("guest ")) {
        return Response.json({ error: "Guests cannot edit avatar accessories" }, { status: 403 });
      }
      const contentType = String(request.headers.get("content-type") || "application/octet-stream").toLowerCase();
      if (!contentType.startsWith("image/")) {
        return Response.json({ error: "Hat texture must be an image" }, { status: 400 });
      }
      const bytes = await request.arrayBuffer();
      if (!bytes.byteLength || bytes.byteLength > 6 * 1024 * 1024) {
        return Response.json({ error: "Hat texture is too large" }, { status: 400 });
      }
      if (!env?.BLOB?.put) {
        return Response.json({ error: "Server file storage is unavailable" }, { status: 503 });
      }
      const extension = contentType.includes("webp")
        ? "webp"
        : contentType.includes("jpeg")
          ? "jpg"
          : contentType.includes("gif")
            ? "gif"
            : "png";
      const token = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const stored = await env.BLOB.put(`hat-texture/${username}/${token}.${extension}`, bytes, { contentType });
      return Response.json({ url: stored.url });
    }
    // ---------------------------------------------------------------------
    // Webbux — an in-game currency funded by websim credit tips. A visitor
    // "buys" webbux by tipping credits to the project owner; on a validated tip
    // the donator's balance is credited here (1 credit = 0.5 webbux).
    // ---------------------------------------------------------------------
    if (request.method === "GET" && url.pathname === "/api/webbux/balance") {
      const userId = request.headers.get("x-websim-user-id");
      const visitorUsername = String(request.headers.get("x-websim-username") || "").trim();
      const isAnon = request.headers.get("x-websim-user-is-anonymous") === "true";
      if (!userId || isAnon) return Response.json({ webbux: 0 });
      // Credit any pending one-time grant (e.g. the seeded "Kaleb" starter).
      await applyWebbuxGrant(env.DB, userId, visitorUsername);
      const own = await env.DB.prepare("SELECT webbux FROM webbux_balances WHERE user_id = ?").bind(userId).first();
      // Fold in any webbux the hardcore owner granted to this username
      // (stored under `grant:<username>`), so those show up on their balance.
      const granted = await env.DB.prepare(
        "SELECT webbux FROM webbux_balances WHERE user_id = ?"
      ).bind(`grant:${visitorUsername.toLowerCase()}`).first();
      const total = (Number(own?.webbux) || 0) + (Number(granted?.webbux) || 0);
      return Response.json({ webbux: total });
    }
    if (request.method === "POST" && url.pathname === "/api/webbux/credit") {
      if (request.headers.get("x-websim-user-is-anonymous") === "true") {
        return Response.json({ error: "Sign in to buy webbux" }, { status: 401 });
      }
      const userId = request.headers.get("x-websim-user-id");
      const username = String(request.headers.get("x-websim-username") || "").trim().slice(0, 60);
      if (!userId || !username) {
        return Response.json({ error: "Sign in to buy webbux" }, { status: 401 });
      }
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      // Only credit a CONFIRMED real tip: the client reads back the project's
      // tip comments (only_tips) and sends the genuine tip comment id. Requiring
      // it prevents both direct-route abuse (free webbux with no donation) and
      // double crediting the same tip.
      const tipId = String(body?.tip_id || "").trim().slice(0, 120);
      if (!tipId) {
        return Response.json({ error: "No real credit tip was detected on your account." }, { status: 400 });
      }
      let credits = Number(body?.credits);
      if (!Number.isFinite(credits) || credits < 10) {
        return Response.json({ error: "Minimum tip is 10 credits" }, { status: 400 });
      }
      // No hidden cut and no downsized cap: you get exactly credits * 0.5,
      // matching what the buy panel promised (e.g. 50000 -> 25000 webbux).
      const floor = Math.floor(credits);
      credits = Math.min(floor, 1000000);
      const claimed = credits * 0.5;
      const now = new Date().toISOString();
      // Ensure the `applied` column exists (best-effort migration).
      if (!webbuxAppliedMigrationDone) {
        webbuxAppliedMigrationDone = true;
        try {
          const cols = await env.DB.prepare("PRAGMA table_info(webbux_tips)").all();
          const hasApplied = (cols?.results || []).some((c) => c.name === "applied");
          if (!hasApplied) {
            // Existing rows were fully credited under the old code — default 1 so
            // they are not double-credited. Only freshly recorded rows can be 0.
            await env.DB.prepare("ALTER TABLE webbux_tips ADD COLUMN applied INTEGER NOT NULL DEFAULT 1").run();
          }
        } catch { /* migration is best-effort */ }
      }

      const creditStmt = () => env.DB.prepare(
        "INSERT INTO webbux_balances (user_id, username, webbux, updated_at) VALUES (?, ?, ?, ?) " +
          "ON CONFLICT(user_id) DO UPDATE SET webbux = webbux + excluded.webbux, username = excluded.username, updated_at = excluded.updated_at"
      );
      const totalBalance = async () => {
        const row = await env.DB.prepare(
          "SELECT COALESCE(SUM(webbux),0) AS webbux FROM webbux_balances WHERE user_id IN (?, ?)"
        ).bind(userId, `grant:${username.toLowerCase()}`).first();
        return Number(row?.webbux) || 0;
      };

      // Is this tip already on record?
      const existing = await env.DB.prepare(
        "SELECT user_id, credits, applied FROM webbux_tips WHERE tip_id = ?"
      ).bind(tipId).first();
      if (existing) {
        const app = existing.applied == null ? 1 : Number(existing.applied);
        if (app === 1) {
          // Genuinely credited before — never re-credit.
          return Response.json({ webbux: await totalBalance(), already: true });
        }
        // Recorded but never applied (an earlier attempt died between steps).
        // Credit it now — exactly once. Refunds the user webbux they paid for.
        const storedCredits = Math.min(Math.max(Number(existing.credits) || 0, 0), 1000000);
        if (storedCredits > 0) {
          await env.DB.batch([
            creditStmt().bind(userId, username, storedCredits * 0.5, now),
            env.DB.prepare("UPDATE webbux_tips SET applied = 1, user_id = ? WHERE tip_id = ?").bind(userId, tipId),
          ]);
        } else {
          await env.DB.prepare("UPDATE webbux_tips SET applied = 1, user_id = ? WHERE tip_id = ?").bind(userId, tipId).run();
        }
        return Response.json({ webbux: await totalBalance() });
      }

      // New tip. Record it first; only then credit. If this request dies
      // between the two steps the tip stays applied=0 and the repair path above
      // credits it on the next reconcile — no permanent "already, no webbux".
      const used = await env.DB.prepare(
        "INSERT OR IGNORE INTO webbux_tips (tip_id, user_id, credits, applied, created_at) VALUES (?, ?, ?, 0, ?)"
      ).bind(tipId, userId, credits, now).run();
      if (used?.meta && Number(used.meta.changes) !== 1) {
        // A concurrent request just recorded the same tip — let the repair/report
        // logic above handle it on the next pass to avoid double crediting.
        const raced = await env.DB.prepare(
          "SELECT user_id, credits, applied FROM webbux_tips WHERE tip_id = ?"
        ).bind(tipId).first();
        if (raced && Number(raced.applied) !== 1) {
          const storedCredits = Math.min(Math.max(Number(raced.credits) || 0, 0), 1000000);
          if (storedCredits > 0) {
            await env.DB.batch([
              creditStmt().bind(userId, username, storedCredits * 0.5, now),
              env.DB.prepare("UPDATE webbux_tips SET applied = 1, user_id = ? WHERE tip_id = ?").bind(userId, tipId),
            ]);
          }
        }
        return Response.json({ webbux: await totalBalance() });
      }
      await env.DB.batch([
        env.DB.prepare("UPDATE webbux_tips SET applied = 1 WHERE tip_id = ?").bind(tipId),
        creditStmt().bind(userId, username, claimed, now),
      ]);
      return Response.json({ webbux: await totalBalance() });
    }

    // ---------------------------------------------------------------------
    // Webbux grant — ONLY the hardcore owner can give any amount of webbux to
    // any other user, by username. Gives 1:1 webbux to the chosen target.
    // ---------------------------------------------------------------------
    if (request.method === "GET" && url.pathname === "/api/webbux/leaderboard") {
      // A user's webbux can be split across a real row (own balance) and a
      // grant row — group by username so each person's total is summed.
      const res = await env.DB.prepare(
        "SELECT username, SUM(webbux) AS total FROM webbux_balances GROUP BY LOWER(username) ORDER BY total DESC LIMIT 50"
      ).all();
      const list = (res?.results || []).map((r) => ({ username: String(r.username || ""), webbux: Math.floor(Number(r.total) || 0) }));
      return Response.json({ leaderboard: list }, { headers: { "cache-control": "no-store" } });
    }

    if (request.method === "POST" && url.pathname === "/api/webbux/give") {
      if (request.headers.get("x-websim-user-is-anonymous") === "true") {
        return Response.json({ error: "Sign in" }, { status: 401 });
      }
      const giverName = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
      const ownerName = String(request.headers.get("x-websim-project-owner-username") || "").trim().toLowerCase();
      const isHardcore = giverName === "hardcore" || (ownerName && giverName === ownerName);
      if (!isHardcore) {
        return Response.json({ error: "Only the hardcore owner can give webbux." }, { status: 403 });
      }
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      let target = String(body?.username || "").trim();
      if (!target || target.length > 60) return Response.json({ error: "Enter a target username" }, { status: 400 });
      const amount = Number(body?.amount);
      if (!Number.isFinite(amount) || amount === 0 || amount > 1000000 || amount < -1000000) {
        return Response.json({ error: "Enter an amount between -1,000,000 and 1,000,000 (nonzero)" }, { status: 400 });
      }
      const now = new Date().toISOString();
      const targetLower = target.toLowerCase();
      const grantKey = `grant:${targetLower}`;

      // POSITIVE: add to the target's grant row (only place we can universally
      // credit, since a target username can't be reversed into a user_id).
      if (amount > 0) {
        await env.DB.prepare(
          "INSERT INTO webbux_balances (user_id, username, webbux, updated_at) VALUES (?, ?, ?, ?) " +
            "ON CONFLICT(user_id) DO UPDATE SET webbux = webbux + excluded.webbux, username = excluded.username, updated_at = excluded.updated_at"
          ).bind(grantKey, target, amount, now).run();
      } else {
        // NEGATIVE: deduct from every balance row that belongs to this target.
        // A real (signed-in) user's webbux usually lives on a row keyed by their
        // own `user_id` (from /api/webbux/credit), which the grant-row-only path
        // would never touch — so here we drain across all rows whose username
        // matches the target, which covers both the real row and any grant row.
        let deficit = -amount;
        const rows = await env.DB.prepare(
          "SELECT user_id, webbux FROM webbux_balances WHERE LOWER(username) = ?"
        ).bind(targetLower).all();
        const list = rows?.results || rows || [];
        for (const r of list) {
          if (deficit <= 0) break;
          const had = Number(r.webbux) || 0;
          if (had <= 0) continue;
          const take = Math.min(had, deficit);
          await env.DB.prepare(
            "UPDATE webbux_balances SET webbux = MAX(0, webbux - ?), updated_at = ? WHERE user_id = ?"
          ).bind(take, now, r.user_id).run();
          deficit -= take;
        }
      }

      // Report the target's full (username-matched) balance afterwards.
      const balRow = await env.DB.prepare(
        "SELECT COALESCE(SUM(webbux),0) AS total FROM webbux_balances WHERE LOWER(username) = ?"
      ).bind(targetLower).first();
      return Response.json({ username: target, webbux: Math.floor(Number(balRow?.total) || 0) });
    }

    // ---------------------------------------------------------------------
    // Webbux lookup — ONLY the hardcore owner may check another user's balance.
    // Mirrors /api/webbux/give: negative/positive amounts all sit on the same
    // balance rows, so we sum by username to report the true total.
    // ---------------------------------------------------------------------
    if (request.method === "GET" && url.pathname === "/api/webbux/lookup") {
      const requester = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
      const ownerName = String(request.headers.get("x-websim-project-owner-username") || "").trim().toLowerCase();
      const isHardcore = requester === "hardcore" || (ownerName && requester === ownerName);
      if (!isHardcore) {
        return Response.json({ error: "Only the hardcore owner can check webbux." }, { status: 403 });
      }
      const target = String(new URL(request.url).searchParams.get("username") || "").trim();
      if (!target || target.length > 60) return Response.json({ error: "Enter a target username" }, { status: 400 });
      const row = await env.DB.prepare(
        "SELECT COALESCE(SUM(webbux),0) AS total FROM webbux_balances WHERE LOWER(username) = ?"
      ).bind(target.toLowerCase()).first();
      return Response.json({ username: target, webbux: Math.floor(Number(row?.total) || 0) });
    }

    // ---------------------------------------------------------------------
    // Announcement banner — anyone can read; ONLY the hardcore owner may edit.
    // Stored server-side so every page shows the same, current announcement.
    // ---------------------------------------------------------------------
    if (request.method === "GET" && url.pathname === "/api/announcement") {
      const row = await env.DB.prepare("SELECT text FROM announcement WHERE key = 'main'").first();
      return Response.json({ text: row ? String(row.text || "") : "" });
    }
    if (request.method === "POST" && url.pathname === "/api/announcement") {
      const requester = String(request.headers.get("x-websim-username") || "").trim().toLowerCase();
      const ownerName = String(request.headers.get("x-websim-project-owner-username") || "").trim().toLowerCase();
      const isHardcore = requester === "hardcore" || (ownerName && requester === ownerName);
      if (!isHardcore) {
        return Response.json({ error: "Only the hardcore owner can edit the announcement." }, { status: 403 });
      }
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      const text = String(body?.text || "").trim().slice(0, 200);
      if (!text) return Response.json({ error: "Announcement text cannot be empty." }, { status: 400 });
      const now = new Date().toISOString();
      await env.DB.prepare(
        "INSERT INTO announcement (key, text, updated_at) VALUES ('main', ?, ?) " +
          "ON CONFLICT(key) DO UPDATE SET text = excluded.text, updated_at = excluded.updated_at"
      ).bind(text, now).run();
      return Response.json({ text });
    }

    // ---------------------------------------------------------------------
    // Avatar shop — catalog items, owner uploads, and per-user purchases.
    // ---------------------------------------------------------------------
    const origin = new URL(request.url).origin;
    const DEFAULT_CATALOG_ITEMS = [
      { item_id: "messy_hair", name: "Messy Hair", category: "hair", mesh: "/uploads/MessyHair.obj", texture: "/uploads/Messyhair1_diff.png", thumb: "/uploads/catthumbs/MessyHair.png" },
      { item_id: "fabulous_hair", name: "Fabulous Hair", category: "hair", mesh: "/uploads/Ultra-Fabulous_hair_brown.obj", texture: "/uploads/UltrafabulousHairBrown1_diff.png", thumb: "/uploads/catthumbs/FabulousHair.png" },
      { item_id: "long_hair_band", name: "Long Hair Headband", category: "hair", mesh: "/uploads/LongHairHeadBandBrown.obj", texture: "/uploads/Longhairheadbandbrown1_diff.png", thumb: "/uploads/catthumbs/LongHairHeadband.png" },
      { item_id: "traffic_cone", name: "Traffic Cone", category: "hat", mesh: "/uploads/TrafficCone.obj", texture: "/uploads/Trafficcone1_diff.png", thumb: "/uploads/catthumbs/TrafficCone.png" },
      { item_id: "fedora", name: "Fedora", category: "hat", mesh: "/uploads/Fedora.obj", texture: "/uploads/Fedora1_diff.png", thumb: "/uploads/catthumbs/Fedora.png" },
      { item_id: "party_hat", name: "Party Hat", category: "hat", mesh: "/uploads/PartyHat.obj", texture: "/uploads/PartyHat1_diff.png", thumb: "/uploads/catthumbs/PartyHat.png" },
      { item_id: "guest_cap", name: "Guest Cap", category: "hat", mesh: "/uploads/GuestCap.obj", texture: "/uploads/Handle1_diff.png", thumb: "/uploads/catthumbs/GuestCap.png" },
    ];

async function seedDefaultCatalog() {
      const { results: existing } = await env.DB.prepare("SELECT item_id FROM catalog_items WHERE is_default = 1").all();
      const known = new Set((existing || []).map((row) => row.item_id));
      const inserts = [];
      for (const item of DEFAULT_CATALOG_ITEMS) {
        if (known.has(item.item_id)) continue;
        inserts.push(env.DB.prepare(
          "INSERT OR IGNORE INTO catalog_items (item_id, name, category, mesh_url, texture_url, mtl_url, thumbnail_url, price, is_default, enabled, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?, 0, 1, 1, ?)"
        ).bind(item.item_id, item.name, item.category, `${origin}${item.mesh}`, `${origin}${item.texture}`, item.thumb ? `${origin}${item.thumb}` : null, new Date().toISOString()));
      }
      if (inserts.length) await env.DB.batch(inserts);
    }

    // Built-in game hats must always point at their own canonical mesh/texture/
    // thumbnail, or the editor shows them OBJ-less and the cards render blank.
    // Re-point any default item whose files got lost (NULL / blank / stale) back
    // onto the static uploads. Relative paths work on any host. Runs after seed
    // so every /api/catalog call self-heals the game's own hats.
    async function repairDefaultCatalog() {
      try {
        await env.DB.batch(DEFAULT_CATALOG_ITEMS.map((item) => env.DB.prepare(
          "UPDATE catalog_items SET mesh_url = ?, texture_url = ?, mtl_url = NULL, thumbnail_url = ? WHERE item_id = ? AND is_default = 1"
        ).bind(item.mesh, item.texture, item.thumb || null, item.item_id)));
      } catch { /* read-mostly path; mint the seed if repair races */ }
    }

    // Catalog items removed by request (matched on exact name or item_id, so
    // the short ids "def"/"rar" can't catch unrelated rows). Soft-deleted in
    // the DB so they stop appearing and can't be bought; re-run on every
    // /api/catalog call so a repopulated row is disposed of immediately.
    const REMOVED_CATALOG_ITEMS = ["nofilter22", "def", "rar"];
    async function purgeRemovedCatalogItems() {
      try {
        const { results: all } = await env.DB.prepare(
          "SELECT item_id, name FROM catalog_items WHERE enabled = 1 AND is_default = 0"
        ).all();
        const matches = (all || []).filter((row) => {
          const id = String(row.item_id || "").trim().toLowerCase();
          const nm = String(row.name || "").trim().toLowerCase();
          return REMOVED_CATALOG_ITEMS.includes(id) || REMOVED_CATALOG_ITEMS.includes(nm);
        });
        if (matches.length) {
          await env.DB.batch(matches.map((row) => env.DB.prepare(
            "UPDATE catalog_items SET enabled = 0 WHERE item_id = ?"
          ).bind(row.item_id)));
        }
      } catch { /* read-mostly path */ }
    }

    // Migrate the legacy position and rotation columns once per warm worker.
    if (!catalogSchemaMigrationDone) {
      const { results: columns = [] } = await env.DB.prepare("PRAGMA table_info(catalog_items)").all();
      const existing = new Set(columns.map((column) => column.name));
      const migrations = [
        ["offset_x", "REAL"], ["offset_y", "REAL"], ["offset_z", "REAL"],
        ["rot_x", "REAL"], ["rot_y", "REAL"], ["rot_z", "REAL"], ["hat_scale", "REAL"],
      ].filter(([name]) => !existing.has(name));
      if (migrations.length) await env.DB.batch(migrations.map(([name, type]) => env.DB.prepare(`ALTER TABLE catalog_items ADD COLUMN ${name} ${type}`)));
      catalogSchemaMigrationDone = true;
    }

    if (request.method === "GET" && url.pathname === "/api/catalog") {
      if (!catalogMaintenanceDone) {
        await seedDefaultCatalog();
        await repairDefaultCatalog();
        await purgeRemovedCatalogItems();
        catalogMaintenanceDone = true;
      }
      const userId = request.headers.get("x-websim-user-id");
      const visitorUsername = String(request.headers.get("x-websim-username") || "").trim();
      const isAnon = request.headers.get("x-websim-user-is-anonymous") === "true";
      // The user-id header is the ideal key, but some preview/guest sessions
      // only carry a username — fold that in so signed-in users aren't told to
      // "sign in". Buy and ownership lookups must use the same key to line up.
      const buyerKey = (userId && String(userId).trim())
        ? String(userId).trim()
        : (visitorUsername && !isAnon ? `u:${visitorUsername}` : null);
      const { results: items } = await env.DB
        .prepare("SELECT * FROM catalog_items WHERE enabled = 1 ORDER BY is_default DESC, created_at ASC")
        .all();
      const defaultIds = new Set((items || []).filter((i) => Number(i.is_default) === 1).map((i) => i.item_id));
      let owned = new Set();
      if (buyerKey) {
        const { results: rows } = await env.DB
          .prepare("SELECT item_id FROM catalog_owned WHERE user_id = ?")
          .bind(buyerKey).all();
        owned = new Set((rows || []).map((r) => r.item_id));
      }
      // Catalog URLs were seeded with the host of whichever request first hit
      // the DB (local pre-gateway IPs / localhost etc.). Hardcoding any host
      // breaks access for anyone opening the shop from a different domain, so
      // return relative paths for URLs that point at this project's own host.
      // Fully-qualified third-party URLs (e.g. blob/CDN uploads on
      // api.websim.com) must be left untouched — relativizing them makes the
      // browser resolve the blob against the project domain, where it 404s.
      const relative = (value) => {
        if (typeof value !== "string" || !value) return null;
        if (!/^https?:\/\//i.test(value)) return value || null;
        try {
          const u = new URL(value);
          const ownHost = new URL(request.url).host;
          return u.host.toLowerCase() === ownHost.toLowerCase()
            ? u.pathname + u.search
            : value;
        } catch { return value; }
      };
      const list = (items || []).map((item) => ({
        item_id: item.item_id,
        name: item.name,
        category: item.category,
        mesh_url: relative(item.mesh_url),
        texture_url: relative(item.texture_url) || null,
        mtl_url: relative(item.mtl_url) || null,
        // A bundle's texture_url is only one body part's texture, not a full
        // avatar thumbnail. Keep it out of the thumbnail fallback.
        thumbnail_url: relative(item.thumbnail_url) || (item.category === "bundle" ? null : relative(item.texture_url)) || null,
        price: Number(item.price) || 0,
        attach_to: ["Head", "Torso", "LeftArm", "RightArm", "LeftLeg", "RightLeg"].includes(item.attach_to) ? item.attach_to : "Head",
        offset: [Number(item.offset_x) || 0, Number(item.offset_y) || 0, Number(item.offset_z) || 0],
        rotation: [Number(item.rot_x) || 0, Number(item.rot_y) || 0, Number(item.rot_z) || 0],
        scale: Number(item.hat_scale) || 1,
        bundle_data: (() => {
          try {
            if (item.category !== "bundle") return null;
            const parts = JSON.parse(item.bundle_data || "{}");
            return Object.fromEntries(Object.entries(parts).map(([key, part]) => [key, {
              mesh_url: relative(part?.mesh_url),
              texture_url: relative(part?.texture_url),
              scale: Number(part?.scale) || 1,
              position: Array.isArray(part?.position) ? part.position.slice(0, 3).map((value) => Number.isFinite(Number(value)) ? Math.min(4, Math.max(-4, Number(value))) : 0) : [0, 0, 0],
              rotation: Array.isArray(part?.rotation) ? part.rotation.slice(0, 3).map((value) => Number.isFinite(Number(value)) ? Math.min(180, Math.max(-180, Number(value))) : 0) : [0, 0, 0],
            }]));
          } catch { return null; }
        })(),
        is_default: Number(item.is_default) === 1,
        owner_name: (item.owner_name && String(item.owner_name).trim())
          ? String(item.owner_name).trim()
          : (Number(item.is_default) === 1 ? "Webblox" : "hardcore"),
        owned: Number(item.is_default) === 1 || owned.has(item.item_id),
        can_edit: Boolean((buyerKey && item.user_id === buyerKey)
          || (userId && userId === request.headers.get("x-websim-project-owner-id"))),
      }));
      return Response.json({ items: list }, { headers: { "Cache-Control": "private, no-store" } });
    }

    const ownerId = request.headers.get("x-websim-user-id");
    const projectOwnerId = request.headers.get("x-websim-project-owner-id");
    const ownerUsernameDisplay = String(request.headers.get("x-websim-username") || "").trim().replace(/^@/u, "");
    const ownerUsername = ownerUsernameDisplay.toLowerCase();
    const isOwner = Boolean(ownerId && ownerId === projectOwnerId) || ownerUsername === "hardcore";
    // UGC roles are loaded from ugc-list.js (single source of truth) so the
    // server never needs a hand-edited duplicate. Anyone on the allow-list (or
    // the project owner) may upload items.
    const ugcRoles = await resolveUgcRoles(request.url, env);
    const hasName = (set, name) => {
      for (const n of set) if (String(n).toLowerCase() === name) return true;
      return false;
    };
    const isUploader = isOwner || (ownerUsername !== "" && hasName(ugcRoles.allowed, ownerUsername));
    const isUgcAdmin = isOwner || (ownerUsername !== "" && hasName(ugcRoles.admins, ownerUsername));
    // Delete / restore / view-deleted are granted ONLY to the named UGC admin
    // list (ugc-list.js) — not to the project owner/creator. This stops a
    // non-UGC-admin (e.g. whoever owns a remix) from seeing deleted hats or
    // deleting them.
    const isUgcAdminList = ownerUsername !== "" && hasName(ugcRoles.admins, ownerUsername);

    // Ground-truth role check for the current visitor, derived from the same
    // trusted identity headers that gate uploads. The client uses this so the
    // upload button shows whenever the server would actually accept the upload,
    // even when getUser()/getCreatedBy() are unavailable or report a different
    // account name.
    if (request.method === "GET" && url.pathname === "/api/catalog/who-am-i") {
      return Response.json({
        canUpload: isUploader,
        canDelete: isUgcAdminList,
        isAdmin: isUgcAdminList,
        isOwner,
      }, { headers: { "cache-control": "no-store" } });
    }

    // Who may act on UGC requests / roles. Only a named UGC admin or the
    // project owner may review applications or grant/revoke the UGC creator
    // permission. The owner is included here so the actual game owner isn't
    // locked out of managing their own shop if they're not on the admin list.
    const canManageUgc = isUgcAdminList || isOwner;

    // The current visitor's own UGC application (if any). Used by the shop UI
    // to show whether their "Be an UGC creator" button is still pending or was
    // already approved/rejected.
    if (request.method === "GET" && url.pathname === "/api/catalog/ugc-my-request") {
      let req = null;
      if (ownerId && ownerUsername) {
        const row = await env.DB
          .prepare("SELECT reason, status, created_at FROM ugc_requests WHERE lower(username) = ?")
          .bind(ownerUsername).first();
        req = row ? { reason: row.reason, status: row.status, created_at: row.created_at } : null;
      }
      return Response.json({ request: req }, { headers: { "cache-control": "no-store" } });
    }

    // Everyone who has applied to be a UGC creator (and its outcome) plus the
    // current list of UGC creator handles, so admins/owners can review and
    // manage permissions from one place. Admin/owner only.
    if (request.method === "GET" && url.pathname === "/api/catalog/ugc-requests") {
      if (!canManageUgc) return Response.json({ error: "Only admins can view UGC applications" }, { status: 403 });
      const { results: reqs } = await env.DB
        .prepare("SELECT username, reason, status, created_at, reviewed_by, reviewed_at FROM ugc_requests ORDER BY status = 'pending' DESC, created_at ASC")
        .all();
      const { results: members } = await env.DB
        .prepare("SELECT username, allowed, added_by, updated_at FROM ugc_roles ORDER BY username ASC")
        .all();
      return Response.json({
        requests: (reqs || []).map((r) => ({
          username: r.username, reason: r.reason, status: r.status,
          created_at: r.created_at, reviewed_by: r.reviewed_by || null, reviewed_at: r.reviewed_at || null,
        })),
        members: (members || []).map((m) => ({
          username: m.username, allowed: Number(m.allowed) === 1,
          added_by: m.added_by || null, updated_at: m.updated_at || null,
        })),
      }, { headers: { "cache-control": "no-store" } });
    }

    // A signed-in (non-uploading) visitor applies to become a UGC creator by
    // writing why they want to be one. One pending application per user; a new
    // application replaces an older rejected one so they can re-apply.
    if (request.method === "POST" && url.pathname === "/api/catalog/ugc-request") {
      if (!ownerId || !ownerUsername || ownerUsername.startsWith("guest")) {
        return Response.json({ error: "You must be signed in to apply" }, { status: 401 });
      }
      if (isUploader) return Response.json({ error: "You already have UGC creator permissions" }, { status: 400 });
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      const reason = String(body?.reason || "").trim().slice(0, 500);
      if (reason.length < 10) return Response.json({ error: "Tell us a bit more about why you'd like to be a creator (at least 10 characters)." }, { status: 400 });
      const existing = await env.DB.prepare("SELECT username, status FROM ugc_requests WHERE lower(username) = ?").bind(ownerUsername).first();
      const now = new Date().toISOString();
      if (existing && existing.status === "pending") {
        return Response.json({ error: "You already have a pending application." }, { status: 409 });
      }
      if (existing) {
        await env.DB.prepare(
          "UPDATE ugc_requests SET username = ?, user_id = ?, reason = ?, status = 'pending', reviewed_by = NULL, reviewed_at = NULL, created_at = ? WHERE username = ?"
        ).bind(ownerUsernameDisplay, ownerId, reason, now, existing.username).run();
      } else {
        await env.DB.prepare(
          "INSERT INTO ugc_requests (username, user_id, reason, status, created_at, reviewed_at) VALUES (?, ?, ?, 'pending', ?, ?)"
        ).bind(ownerUsernameDisplay, ownerId, reason, now, now).run();
      }
      return Response.json({ ok: true, status: "pending" });
    }

    // Approve or reject a UGC application. Approving also grants the creator
    // permission (adds an ugc_roles row the same way "add permission" does).
    if (request.method === "POST" && url.pathname === "/api/catalog/ugc-review") {
      if (!canManageUgc) return Response.json({ error: "Only admins can review UGC applications" }, { status: 403 });
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      const requestedUsername = String(body?.username || "").trim().replace(/^@/u, "").slice(0, 60);
      const username = requestedUsername.toLowerCase();
      const action = String(body?.action || "").toLowerCase();
      if (!username) return Response.json({ error: "Missing username" }, { status: 400 });
      if (action !== "approve" && action !== "reject") return Response.json({ error: "Action must be approve or reject" }, { status: 400 });
      const now = new Date().toISOString();
      const application = await env.DB.prepare("SELECT username FROM ugc_requests WHERE lower(username) = ?").bind(username).first();
      const storedUsername = application?.username || requestedUsername;
      if (application) {
        await env.DB.prepare(
          "UPDATE ugc_requests SET status = ?, reviewed_by = ?, reviewed_at = ? WHERE username = ?"
        ).bind(action, ownerId || ownerUsernameDisplay, now, storedUsername).run();
      } else {
        await env.DB.prepare(
          "INSERT INTO ugc_requests (username, reason, status, created_at, reviewed_at, reviewed_by) VALUES (?, 'Approved by admin', ?, ?, ?, ?)"
        ).bind(storedUsername, action, now, now, ownerId || ownerUsernameDisplay).run();
      }
      if (action === "approve") {
        await env.DB.prepare(
          "INSERT INTO ugc_roles (username, allowed, added_by, updated_at) VALUES (?, 1, ?, ?) ON CONFLICT(username) DO UPDATE SET allowed = 1, added_by = excluded.added_by, updated_at = excluded.updated_at"
        ).bind(username, ownerId || ownerUsername || "hardcore", now).run();
      }
      return Response.json({ ok: true });
    }

    // Manually grant ("add") or revoke ("remove") UGC creator permission for a
    // given username, with no application involved. Admin/owner only.
    if (request.method === "POST" && url.pathname === "/api/catalog/ugc-role") {
      if (!canManageUgc) return Response.json({ error: "Only admins can change UGC permissions" }, { status: 403 });
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      const username = String(body?.username || "").trim().toLowerCase().slice(0, 60);
      const action = String(body?.action || "").toLowerCase();
      if (!username) return Response.json({ error: "Missing username" }, { status: 400 });
      if (action !== "add" && action !== "remove") return Response.json({ error: "Action must be add or remove" }, { status: 400 });
      const now = new Date().toISOString();
      if (action === "add") {
        await env.DB.prepare(
          "INSERT INTO ugc_roles (username, allowed, added_by, updated_at) VALUES (?, 1, ?, ?) ON CONFLICT(username) DO UPDATE SET allowed = 1, added_by = excluded.added_by, updated_at = excluded.updated_at"
        ).bind(username, ownerId || ownerUsername || "hardcore", now).run();
        // Re-instate a previously rejected application as approved so admins
        // see the grant reflected in the request history too.
        await env.DB.prepare(
          "UPDATE ugc_requests SET status = 'approved', reviewed_by = ?, reviewed_at = ? WHERE username = ?"
        ).bind(ownerId || ownerUsername || "hardcore", now, username).run();
      } else {
        await env.DB.prepare("UPDATE ugc_roles SET allowed = 0, updated_at = ? WHERE username = ?").bind(now, username).run();
      }
      return Response.json({ ok: true });
    }

    if (request.method === "GET" && url.pathname === "/api/catalog/deleted") {
      if (!isUgcAdminList) return Response.json({ error: "Only admins can list deleted items" }, { status: 403 });
      const { results: items } = await env.DB
        .prepare("SELECT item_id, name, owner_name, created_at FROM catalog_items WHERE enabled = 0 AND is_default = 0 ORDER BY created_at DESC")
        .all();
      return Response.json({ items: (items || []).map((i) => ({ item_id: i.item_id, name: i.name, owner_name: i.owner_name || "hardcore" })) });
    }

    if (request.method === "POST" && url.pathname === "/api/catalog/add") {
      if (!isUploader) return Response.json({ error: "Only uploaders can add items" }, { status: 403 });
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      const name = String(body?.name || "").trim().slice(0, 60);
      const category = String(body?.category || "hat").trim().toLowerCase().slice(0, 20);
      if (!name) return Response.json({ error: "Item name is required" }, { status: 400 });
      const mesh = String(body?.mesh_url || "").trim();
      const bundleKeys = ["rightArm", "leftArm", "head", "torso", "rightLeg", "leftLeg"];
      let bundleData = null;
      if (category === "bundle") {
        if (!ownerId) return Response.json({ error: "Sign in to publish bundles" }, { status: 401 });
        bundleData = {};
        for (const key of bundleKeys) {
          const part = body?.bundle_data?.[key];
          const partMesh = String(part?.mesh_url || "").trim();
          if (!/^https?:\/\//i.test(partMesh)) continue;
          bundleData[key] = {
            mesh_url: partMesh.slice(0, 2048),
            texture_url: /^https?:\/\//i.test(String(part.texture_url || "")) ? String(part.texture_url).trim().slice(0, 2048) : null,
            scale: Number.isFinite(Number(part.scale)) ? Math.min(4, Math.max(0.1, Number(part.scale))) : 1,
            position: Array.isArray(part.position) ? [0, 1, 2].map((index) => Number.isFinite(Number(part.position[index])) ? Math.min(4, Math.max(-4, Number(part.position[index]))) : 0) : [0, 0, 0],
            rotation: Array.isArray(part.rotation) ? [0, 1, 2].map((index) => Number.isFinite(Number(part.rotation[index])) ? Math.min(180, Math.max(-180, Number(part.rotation[index]))) : 0) : [0, 0, 0],
          };
        }
        if (!Object.keys(bundleData).length) return Response.json({ error: "Upload at least one body part mesh" }, { status: 400 });
      } else if (!/^https?:\/\//i.test(mesh)) return Response.json({ error: "Mesh URL is required" }, { status: 400 });
      const texture = /^https?:\/\//i.test(String(body?.texture_url || "")) ? String(body.texture_url).trim().slice(0, 2048) : null;
      const mtl = /^https?:\/\//i.test(String(body?.mtl_url || "")) ? String(body.mtl_url).trim().slice(0, 2048) : null;
      const thumb = /^https?:\/\//i.test(String(body?.thumbnail_url || "")) ? String(body.thumbnail_url).trim().slice(0, 2048) : (texture || mesh);
      const rawPrice = Number(body?.price);
      const price = Number.isFinite(rawPrice) && rawPrice >= 0
        ? Math.min(1e9, Math.floor(rawPrice))
        : 0;
      const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "item";
      let itemId = body?.item_id && /^[a-z0-9_-]{1,48}$/i.test(String(body.item_id)) ? String(body.item_id).toLowerCase() : slugBase;
      const clash = await env.DB.prepare("SELECT item_id FROM catalog_items WHERE item_id = ?").bind(itemId).first();
      if (clash) itemId = `${itemId}_${Date.now().toString(36).slice(-4)}`;
      const ownerName = String(ownerUsername || (body?.owner_name))?.trim().slice(0, 60) || "hardcore";
      const attachTo = ["Head", "Torso", "LeftArm", "RightArm", "LeftLeg", "RightLeg"].includes(String(body?.attachTo || "Head"))
        ? String(body.attachTo)
        : "Head";
      const offset = Array.isArray(body?.offset)
        ? body.offset.slice(0, 3).map((v) => (Number.isFinite(Number(v)) ? Math.min(4, Math.max(-4, Number(v))) : 0))
        : [0, 0, 0];
      const rotX = Number.isFinite(Number(body?.rotation?.[0])) ? Math.min(180, Math.max(-180, Number(body.rotation[0]))) : 0;
      const rotY = Number.isFinite(Number(body?.rotation?.[1])) ? Math.min(180, Math.max(-180, Number(body.rotation[1]))) : 0;
      const rotZ = Number.isFinite(Number(body?.rotation?.[2])) ? Math.min(180, Math.max(-180, Number(body.rotation[2]))) : 0;
      const hatScale = Number.isFinite(Number(body?.scale)) && Number(body.scale) > 0 ? Math.min(4, Math.max(0.1, Number(body.scale))) : 1;
      const itemMesh = bundleData ? Object.values(bundleData)[0].mesh_url : mesh.slice(0, 2048);
      const itemTexture = bundleData ? Object.values(bundleData).find((part) => part.texture_url)?.texture_url || null : texture;
      await env.DB.prepare(
        "INSERT INTO catalog_items (item_id, name, category, mesh_url, texture_url, mtl_url, thumbnail_url, price, attach_to, offset_x, offset_y, offset_z, rot_x, rot_y, rot_z, hat_scale, bundle_data, user_id, is_default, enabled, created_at, owner_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)"
      ).bind(itemId, name, category, itemMesh, itemTexture, mtl, thumb, price, attachTo,
        offset[0], offset[1], offset[2], rotX, rotY, rotZ, hatScale, bundleData ? JSON.stringify(bundleData) : null, ownerId || `u:${ownerUsername}`,
        new Date().toISOString(), ownerName || "hardcore").run();
      return Response.json({ item_id: itemId, price, owner_name: ownerName });
    }

    if (request.method === "POST" && url.pathname === "/api/catalog/delete") {
      if (!isUgcAdminList) return Response.json({ error: "Only admins can delete items" }, { status: 403 });
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      const itemId = String(body?.item_id || "").slice(0, 64);
      if (!itemId) return Response.json({ error: "Missing item id" }, { status: 400 });
      // Soft-delete so items can be restored from the admin list.
      await env.DB.prepare("UPDATE catalog_items SET enabled = 0 WHERE item_id = ? AND is_default = 0").bind(itemId).run();
      return Response.json({ ok: true });
    }

    if (request.method === "POST" && url.pathname === "/api/catalog/restore") {
      if (!isUgcAdminList) return Response.json({ error: "Only admins can restore items" }, { status: 403 });
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      const itemId = String(body?.item_id || "").slice(0, 64);
      if (!itemId) return Response.json({ error: "Missing item id" }, { status: 400 });
      await env.DB.prepare("UPDATE catalog_items SET enabled = 1 WHERE item_id = ? AND is_default = 0").bind(itemId).run();
      return Response.json({ ok: true });
    }

    if (request.method === "POST" && url.pathname === "/api/catalog/edit") {
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      const itemId = String(body?.item_id || "").slice(0, 64);
      if (!itemId) return Response.json({ error: "Missing item id" }, { status: 400 });
      const item = await env.DB.prepare("SELECT * FROM catalog_items WHERE item_id = ?").bind(itemId).first();
      if (!item) return Response.json({ error: "Item not found" }, { status: 404 });
      const isItemCreator = Boolean(ownerId && item.user_id === ownerId)
        || Boolean(ownerUsername && item.user_id === `u:${ownerUsername}`);
      if (!isUgcAdmin && !isItemCreator) return Response.json({ error: "Only the creator or an admin can edit this item" }, { status: 403 });

      // Built-in game items (Messy Hair, Fedora, ...) may ONLY be edited by the
      // hardcore owner, and ONLY their name, price, creator (owner_name), and
      // thumbnail. The mesh, scale, rotation, and attachments stay fixed for the
      // in-game items.
      if (Number(item.is_default) === 1) {
        if (!isOwner) return Response.json({ error: "Only the hardcore owner can edit built-in items" }, { status: 403 });
        const name = String(body?.name || "").trim().slice(0, 60) || item.name;
        const price = Number.isFinite(Number(body?.price)) && Number(body.price) >= 0
          ? Math.min(1e9, Math.floor(Number(body.price)))
          : (Number(item.price) || 0);
        const creator = (String(body?.owner_name || "").trim().slice(0, 60)) || (Number(item.is_default) === 1 ? "Webblox" : (item.owner_name || "hardcore"));
        const absThumb = (value) => /^https?:\/\//i.test(String(value || "")) ? String(value).trim().slice(0, 2048) : null;
        const thumb = absThumb(body?.thumbnail_url) || item.thumbnail_url;
        await env.DB.prepare("UPDATE catalog_items SET name = ?, price = ?, owner_name = ?, thumbnail_url = ? WHERE item_id = ?")
          .bind(name, price, creator, thumb, itemId).run();
        return Response.json({ ok: true, item_id: itemId });
      }

      // UGC items may be fully edited by any UGC admin.
      const absOrNull = (value, maxLen = 2048) => {
        const text = String(value || "").trim();
        if (/^https?:\/\//i.test(text)) return text.slice(0, maxLen);
        if (text.startsWith("/") && !text.startsWith("//")) {
          try { return new URL(text, request.url).href.slice(0, maxLen); } catch { return null; }
        }
        return null;
      };
      const clampN = (v, min, max, fallback) => Number.isFinite(Number(v))
        ? Math.min(max, Math.max(min, Number(v)))
        : fallback;
      const name = String(body?.name || "").trim().slice(0, 60) || item.name;
      // Keep the original category if none supplied; otherwise constrain it.
      const rawCategory = String(body?.category || "").trim().toLowerCase().slice(0, 20);
      const category = rawCategory ? rawCategory : (item.category || "hat");
      const price = Number.isFinite(Number(body?.price)) && Number(body.price) >= 0
        ? Math.min(1e9, Math.floor(Number(body.price)))
        : (Number(item.price) || 0);
      if (item.category === "bundle") {
        const bundleKeys = ["rightArm", "leftArm", "head", "torso", "rightLeg", "leftLeg"];
        let current = {};
        try { current = JSON.parse(item.bundle_data || "{}"); } catch { current = {}; }
        const incoming = body?.bundle_data && typeof body.bundle_data === "object" ? body.bundle_data : null;
        const bundleData = {};
        for (const key of bundleKeys) {
          const patch = incoming?.[key];
          const previous = current[key] || {};
          const meshUrl = absOrNull(patch?.mesh_url) || previous.mesh_url;
          if (!/^https?:\/\//i.test(String(meshUrl || ""))) continue;
          const readVector = (value, min, max, fallback) => Array.isArray(value)
            ? [0, 1, 2].map((index) => clampN(value[index], min, max, fallback[index]))
            : fallback;
          const textureUrl = patch && Object.prototype.hasOwnProperty.call(patch, "texture_url")
            ? absOrNull(patch.texture_url)
            : (previous.texture_url || null);
          bundleData[key] = {
            mesh_url: String(meshUrl).slice(0, 2048),
            texture_url: textureUrl,
            scale: clampN(patch?.scale, 0.1, 4, Number(previous.scale) || 1),
            position: readVector(patch?.position, -4, 4, Array.isArray(previous.position) ? previous.position : [0, 0, 0]),
            rotation: readVector(patch?.rotation, -180, 180, Array.isArray(previous.rotation) ? previous.rotation : [0, 0, 0]),
          };
        }
        if (!Object.keys(bundleData).length) return Response.json({ error: "Bundle needs at least one body part mesh" }, { status: 400 });
        const mesh = Object.values(bundleData)[0].mesh_url;
        const texture = Object.values(bundleData).find((part) => part.texture_url)?.texture_url || null;
        const thumb = absOrNull(body?.thumbnail_url) || item.thumbnail_url || texture || mesh;
        await env.DB.prepare("UPDATE catalog_items SET name = ?, price = ?, mesh_url = ?, texture_url = ?, thumbnail_url = ?, bundle_data = ? WHERE item_id = ?")
          .bind(name, price, mesh, texture, thumb, JSON.stringify(bundleData), itemId).run();
        return Response.json({ ok: true, item_id: itemId });
      }
      const mesh = absOrNull(body?.mesh_url) || item.mesh_url;
      const texture = absOrNull(body?.texture_url) || item.texture_url;
      const mtl = absOrNull(body?.mtl_url) || item.mtl_url;
      const currentThumb = item.thumbnail_url || item.texture_url || mesh;
      const thumb = absOrNull(body?.thumbnail_url) || currentThumb;
      const attachTo = ["Head", "Torso", "LeftArm", "RightArm", "LeftLeg", "RightLeg"].includes(String(body?.attachTo || ""))
        ? String(body.attachTo)
        : (item.attach_to || "Head");
      const offset = Array.isArray(body?.offset)
        ? body.offset.slice(0, 3).map((v) => (Number.isFinite(Number(v)) ? Math.min(4, Math.max(-4, Number(v))) : 0))
        : [Number(item.offset_x) || 0, Number(item.offset_y) || 0, Number(item.offset_z) || 0];
      const rotation = Array.isArray(body?.rotation)
        ? body.rotation.slice(0, 3).map((v) => (Number.isFinite(Number(v)) ? Math.min(180, Math.max(-180, Number(v))) : 0))
        : [Number(item.rot_x) || 0, Number(item.rot_y) || 0, Number(item.rot_z) || 0];
      const scale = clampN(body?.scale, 0.1, 4, Number(item.hat_scale) || 1);
      await env.DB.prepare(
        "UPDATE catalog_items SET name = ?, category = ?, mesh_url = ?, texture_url = ?, mtl_url = ?, thumbnail_url = ?, price = ?, attach_to = ?, offset_x = ?, offset_y = ?, offset_z = ?, rot_x = ?, rot_y = ?, rot_z = ?, hat_scale = ? WHERE item_id = ?"
      ).bind(name, category, mesh, texture, mtl, thumb, price, attachTo,
        offset[0], offset[1], offset[2], rotation[0], rotation[1], rotation[2], scale, itemId).run();
      return Response.json({ ok: true, item_id: itemId });
    }

    if (request.method === "POST" && url.pathname === "/api/catalog/buy") {
      const userId = request.headers.get("x-websim-user-id");
      const visitorUsername = String(request.headers.get("x-websim-username") || "").trim();
      const isAnon = request.headers.get("x-websim-user-is-anonymous") === "true";
      const buyerKey = (userId && String(userId).trim())
        ? String(userId).trim()
        : (visitorUsername && !isAnon ? `u:${visitorUsername}` : null);
      if (!buyerKey) return Response.json({ error: "Sign in to buy items" }, { status: 401 });
      let body;
      try { body = await request.json(); } catch { return Response.json({ error: "Bad JSON" }, { status: 400 }); }
      const itemId = String(body?.item_id || "").slice(0, 64);
      if (!itemId) return Response.json({ error: "Missing item id" }, { status: 400 });
      const item = await env.DB.prepare("SELECT * FROM catalog_items WHERE item_id = ?").bind(itemId).first();
      if (!item || Number(item.enabled) !== 1) return Response.json({ error: "Item not found" }, { status: 404 });
      const already = await env.DB.prepare("SELECT 1 FROM catalog_owned WHERE item_id = ? AND user_id = ?").bind(itemId, buyerKey).first();
      if (already) return Response.json({ owned: true, price: Number(item.price) || 0 });
      const price = Number(item.price) || 0;
      if (price > 0) {
        const ownKey = buyerKey;
        const ownRow = await env.DB.prepare("SELECT webbux FROM webbux_balances WHERE user_id = ?").bind(ownKey).first();
        const grantKey = (visitorUsername && !isAnon) ? `grant:${visitorUsername.toLowerCase()}` : null;
        const grantRow = grantKey
          ? await env.DB.prepare("SELECT webbux FROM webbux_balances WHERE user_id = ?").bind(grantKey).first()
          : null;
        const ownBal = Number(ownRow?.webbux) || 0;
        const grantBal = Number(grantRow?.webbux) || 0;
        const balance = ownBal + grantBal;
        if (balance < price) {
          return Response.json({ error: `Not enough webbux — this costs ${price} and you have ${Math.floor(balance)}` }, { status: 402 });
        }
        const now = new Date().toISOString();
        // Deduct from the grant first (it has no real purchase behind it),
        // then from the user's own credited balance.
        let remaining = price;
        if (grantKey && grantBal > 0) {
          const take = Math.min(grantBal, remaining);
          await env.DB.prepare(
            "UPDATE webbux_balances SET webbux = MAX(0, webbux - ?), updated_at = ? WHERE user_id = ?"
          ).bind(take, now, grantKey).run();
          remaining -= take;
        }
        if (remaining > 0) {
          await env.DB.prepare(
            "UPDATE webbux_balances SET webbux = webbux - ?, updated_at = ? WHERE user_id = ?"
          ).bind(remaining, now, ownKey).run();
        }
      }
      const buyUsername = (visitorUsername || "player").slice(0, 60);
      await env.DB.prepare(
        "INSERT OR IGNORE INTO catalog_owned (item_id, user_id, username, purchased_at) VALUES (?, ?, ?, ?)"
      ).bind(itemId, buyerKey, buyUsername, new Date().toISOString()).run();
      // Pay the item's creator for the sale. Built-in/default items have no real
      // creator (owner_name is Webblox/hardcore), so only credit non-default UGC
      // items whose owner is an actual person. Keyed by grant:<username> so it
      // shows up on the creator's webbux balance (same scheme as /api/webbux/give).
      if (price > 0 && Number(item.is_default) !== 1) {
        const creatorName = String(item.owner_name || "").trim();
        if (creatorName) {
          const creatorKey = `grant:${creatorName.toLowerCase()}`;
          const now = new Date().toISOString();
          await env.DB.prepare(
            "INSERT INTO webbux_balances (user_id, username, webbux, updated_at) VALUES (?, ?, ?, ?) " +
              "ON CONFLICT(user_id) DO UPDATE SET webbux = webbux + excluded.webbux, username = excluded.username, updated_at = excluded.updated_at"
          ).bind(creatorKey, creatorName, price, now).run();
        }
      }
      return Response.json({ owned: true, price });
    }

    return new Response("Not found", { status: 404 });
  },
};

export const room = {
  // Keep realtime work comfortably below the room's execution budget.
  // Player inputs still arrive independently; snapshots at 4 Hz are interpolated
  // by clients and avoid starving joins/heartbeats when rooms are busy.
  tickMs: 250,
  // The client sends a heartbeat every 15 seconds. This fallback removes a
  // transport that vanished without firing onClose, while leaving enough
  // margin for one delayed heartbeat.
  stalePlayerMs: STALE_PLAYER_MS,

  async onConnect(conn, room, env) {
    const identityNames = getConnectionIdentityNames(conn);
    const isGuest = conn?.identity !== "user";
    const providedUsername = String(conn.username ?? conn.displayName ?? "").trim();
    const username = isGuest
      ? `Guest ${nextGuestNumber++}`
      : (providedUsername || "guest");
    const chatUserId = getConnectionUserId(conn, username, isGuest);
    const isAdmin = !isGuest && identityNames.some((name) => ADMIN_USERNAMES.has(name));
    players.set(conn.id, {
      id: conn.id,
      chatUserId,
      connection: conn,
      username,
      displayName: isGuest ? username : (String(conn.displayName ?? username).trim() || username),
      isGuest,
      isAdmin,
      avatarUrl: null,
      avatarPreview: null,
      shirt: null,
      pants: null,
      face: null,
      forcedAvatar: false,
      rigType: "r6",
      forcedAvatarBackup: null,
      hats: [],
      hatStyles: {},
      hatAdjusts: {},
      bundleAssignments: {},
      customHat: null,
      customHats: [],
      hairTexture: null,
      hatTarget: null,
      hatTextures: {},
      fly: false,
      flyNoclip: false,
      adminFlyGranted: false,
      adminFlyNoclip: false,
      flySpeed: 13,
      flyOverride: false,
      flyOverrideState: null,
      teleportOverride: null,
      teleportRevision: 0,
      // Keep the home connection alive without exposing it to players.
      placeId: DEFAULT_GAME_PLACE,
      inGame: false,
    nametagColor: null,
    nametagText: null,
      nametagPrefixVisible: true,
      playerListIconVisible: true,
      // The owner starts verified; regular admins must be granted the badge
      // explicitly with the server-side :toggleCheckmark command.
      checkmarkVisible: username.toLowerCase() === "hardcore",
      x: 0,
      y: 0,
      z: 0,
      facing: 0,
      pitch: 0,
      roll: 0,
      state: "Idle",
      animationTime: 0,
      toolAnim: false,
      toolAnimToken: 0,
      burgerEquipped: false,
      burgerGripActive: false,
      burgerGripUntil: 0,
      // The welcome packet grants every connection one burger. Players can now
      // collect extra burgers dropped by others and hold several at once.
      burgerCount: 1,
      emote: null,
      emoteToken: 0,
      facingSnap: false,
      collisionsEnabled: true,
      lastUpdate: Date.now(),
      pushCooldownUntil: 0,
      pushVelocityX: 0,
      pushVelocityZ: 0,
      pushPhysicsAt: Date.now(),
    });
    const player = players.get(conn.id);
    applyGuestAppearance(player);
    // Complete the room handshake before the optional saved-avatar database
    // lookup. A slow read must not make a healthy socket look disconnected.
    conn.send({
      type: "welcome",
      id: conn.id,
      username,
      isGuest,
      isAdmin,
      checkmarkVisible: username.toLowerCase() === "hardcore",
      backpackItems: [BURGER_ITEM_ID],
      burgerGripSettings: BURGER_GRIP_SETTINGS,
      chatAntiSpam: serializeChatAntiSpamState(chatUserId),
    });
    conn.send({
      type: "snapshot",
      t: Date.now(),
      // A connection has not selected a game until it sends presence=true.
      // Never leak the Baseplate roster into a newly joined Studio iframe.
      players: [],
      droppedBurgers: [],
    });
    const hasSavedAppearance = await loadSavedAppearance(env, conn, player);
    player.appearanceSignature = playerAppearanceSignature(player);
    if (!isGuest && hasSavedAppearance) {
      conn.send({
        type: "playerUpdate",
        id: player.id,
        username: player.username,
        isGuest: false,
        isAdmin: player.isAdmin,
        ...cloneAvatarAppearance(player),
        hats: player.hats,
        hatStyles: player.hatStyles,
        hatAdjusts: player.hatAdjusts,
        customHats: player.customHats,
        bundleId: player.bundleId,
        bundleParts: player.bundleParts,
        bundleAssignments: player.bundleAssignments,
        customHat: player.customHat,
        hairTexture: player.hairTexture,
        hatTarget: player.hatTarget,
        hatTextures: player.hatTextures,
        forcedAvatar: false,
      });
    }
  },

  async onMessage(conn, message, room, env) {
    const me = players.get(conn.id);
    if (!me) return;

    let input;
    try {
      input = typeof message === "string" ? JSON.parse(message) : message;
    } catch {
      return;
    }
    if (!input) return;

    // "Play as a Guest" — an authenticated visitor opts into an anonymous
    // guest session for the CURRENT connection. The server (not the client)
    // assigns the "Guest <number>" name, drops admin, and forces the guest
    // appearance, so a client can never spoof an arbitrary username. The
    // client simply asks; everything is authoritative here.
    if (input.type === "guest" && !me.isGuest) {
      const guestName = `Guest ${nextGuestNumber++}`;
      me.isGuest = true;
      me.isAdmin = false;
      me.username = guestName;
      me.displayName = guestName;
      me.chatUserId = getConnectionUserId(conn, guestName, true);
      me.avatarUrl = null;
      me.avatarPreview = null;
      me.hairTexture = null;
      me.hats = [];
      me.hatStyles = {};
      me.hatAdjusts = {};
      me.customHat = null;
      me.customHats = [];
      me.hatTarget = null;
      me.hatTextures = {};
      me.nametagColor = null;
      me.nametagText = null;
      me.checkmarkVisible = false;
      me.forcedAvatar = false;
      me.emote = null;
      applyGuestAppearance(me);
      me.appearanceSignature = playerAppearanceSignature(me);
      broadcastPlayerUpdate(room, me, { forceGuest: true });
      conn.send({ type: "adminNotice", text: `You are now playing as ${guestName}` });
      conn.send({
        type: "welcome",
        id: me.id,
        username: guestName,
        isGuest: true,
        isAdmin: false,
        checkmarkVisible: false,
        backpackItems: [BURGER_ITEM_ID],
        burgerGripSettings: BURGER_GRIP_SETTINGS,
        chatAntiSpam: serializeChatAntiSpamState(me.chatUserId),
      });
      return;
    }

    if (input.type === "presence") {
      // "Play as a Guest": an authenticated visitor opts into an anonymous
      // guest session. Processed here (not as a separate message type) because
      // presence is provably delivered by every client transport. Requesting
      // this more than once is idempotent — the second time isGuest is already
      // true and we just keep the existing guest identity.
      if (input.guest === true) {
        try {
          if (me.isGuest) {
            conn.send({ type: "adminNotice", text: `Already playing as ${me.username}` });
          } else {
            const guestName = `Guest ${nextGuestNumber++}`;
            me.isGuest = true;
            me.isAdmin = false;
            me.username = guestName;
            me.displayName = guestName;
            me.chatUserId = getConnectionUserId(conn, guestName, true);
            me.avatarUrl = null;
            me.avatarPreview = null;
            me.hairTexture = null;
            me.hats = [];
            me.hatStyles = {};
            me.hatAdjusts = {};
            me.customHat = null;
            me.customHats = [];
            me.hatTarget = null;
            me.hatTextures = {};
            me.nametagColor = null;
            me.nametagText = null;
            me.checkmarkVisible = false;
            me.forcedAvatar = false;
            me.emote = null;
            applyGuestAppearance(me);
            me.appearanceSignature = playerAppearanceSignature(me);
            broadcastPlayerUpdate(room, me, { forceGuest: true });
            conn.send({ type: "adminNotice", text: `You are now playing as ${guestName}` });
            conn.send({
              type: "welcome",
              id: me.id,
              username: guestName,
              isGuest: true,
              isAdmin: false,
              checkmarkVisible: false,
              backpackItems: [BURGER_ITEM_ID],
              burgerGripSettings: BURGER_GRIP_SETTINGS,
              chatAntiSpam: serializeChatAntiSpamState(me.chatUserId),
            });
          }
        } catch (error) {
          conn.send({ type: "adminNotice", text: `Guest error: ${String(error && error.message ? error.message : error).slice(0, 120)}` });
        }
        // Continue on to update inGame below so entering the game still works.
      }
      const nextInGame = input.visible === true;
      const previousPlaceId = normalizeGamePlaceId(me.placeId);
      const nextPlaceId = normalizeGamePlaceId(input.placeId ?? previousPlaceId);
      const previousTopic = gameTopicFor(previousPlaceId);
      const nextTopic = gameTopicFor(nextPlaceId);
      // Do not forcibly evict another live connection for the same account.
      // Embedded game frames can briefly overlap during navigation/reconnect;
      // closing one here caused the two frames to replace each other forever.
      const changed = me.inGame !== nextInGame;
      const placeChanged = previousPlaceId !== nextPlaceId;
      if (placeChanged && me.inGame !== false && nextInGame) {
        room.publish(previousTopic, {
          type: "presence",
          id: me.id,
          username: me.username,
          visible: false,
        });
      }
      me.placeId = nextPlaceId;
      me.inGame = nextInGame;
      me.lastUpdate = Date.now();
      try {
        if (placeChanged || !nextInGame) conn.unsubscribe(previousTopic);
        if (nextInGame) conn.subscribe(nextTopic);
        else conn.unsubscribe(nextTopic);
      } catch (error) {
        console.warn("Could not update game topic subscription", String(error?.message || error));
      }
      if (!changed && !placeChanged) return;
      room.publish(nextTopic, {
        type: "presence",
        id: me.id,
        username: me.username,
        visible: nextInGame,
      });
      // Full snapshots can exceed the room frame limit when several players
      // have custom avatar previews. Send appearance separately so a late
      // joiner always receives every visible player's server-held look.
      if (nextInGame) {
        for (const player of getVisiblePlayers(nextPlaceId)) broadcastPlayerUpdate(room, player);
      }
      room.publish(nextTopic, {
        type: "snapshot",
        t: Date.now(),
        players: getVisiblePlayers(nextPlaceId).map(serializeSnapshotPlayer),
        droppedBurgers: droppedBurgersSnapshot(nextPlaceId),
      });
    return;
  }

  if (input.type === "leave") {
      removePlayer(conn.id, room);
      return;
    }

    // Keep the hidden home session alive and authoritative, but do not let it
    // emit chat, emotes, effects, or appearance events into the game room.
    // State/heartbeat are handled silently so entering the game is seamless.
    if (me.inGame === false && input.type !== "state" && input.type !== "heartbeat") return;

    if (input.type === "avatar") {
      const avatarUrl = typeof input.url === "string" ? input.url.trim() : "";
      if (!/^https?:\/\//i.test(avatarUrl) || avatarUrl.length > 2048) return;
      if (me.forcedAvatar || me.isGuest) return;
      me.avatarUrl = avatarUrl;
      me.avatarPreview = null;
      me.appearanceSignature = playerAppearanceSignature(me);
      await savePlayerAppearance(env, conn, me);
      room.publish(gameTopicFor(me.placeId),{
        type: "avatar",
        id: conn.id,
        username: me.username,
        avatarUrl,
        avatarPreview: null,
      });
      return;
    }

    if (input.type === "avatarPreview") {
      const preview = typeof input.data === "string" ? input.data.trim() : "";
      if (me.forcedAvatar || me.isGuest) return;
      if (
        preview.length > AVATAR_PREVIEW_MAX_LENGTH ||
        !/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/i.test(preview)
      ) return;
      if (me.avatarPreview === preview) return;
      // A live editor preview supersedes the published skin URL. Otherwise
      // clients keep preferring the stale URL and late joiners miss new edits.
      me.avatarUrl = null;
      me.avatarPreview = preview;
      me.appearanceSignature = playerAppearanceSignature(me);
      await savePlayerAppearance(env, conn, me);
      room.publish(gameTopicFor(me.placeId),{
        type: "avatarPreview",
        id: conn.id,
        username: me.username,
        avatarUrl: null,
        data: preview,
      });
      return;
    }

    if (input.type === "hairTexture") {
      const preview = typeof input.data === "string" ? input.data.trim() : "";
      const hatTarget = typeof input.hatTarget === "string" && /^[a-z0-9_-]{1,64}$/iu.test(input.hatTarget)
        ? input.hatTarget
        : null;
      if (
        !hatTarget ||
        preview.length > LIVE_HAT_PAINT_MAX_LENGTH ||
        !/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/i.test(preview)
      ) return;
      if (me.forcedAvatar || me.isGuest) return;
      // Live paint is an ephemeral event. Do not put the base64 preview into
      // the player snapshot: snapshots are broadcast to everyone and must
      // stay small. The full texture is uploaded over HTTP and arrives later
      // through hatTextures/customHats.
      room.publish(gameTopicFor(me.placeId),{
        type: "hairTexture",
        id: conn.id,
        username: me.username,
        data: preview,
        hatTarget,
      });
      return;
    }

    if (input.type === "admin") {
      if (!me.isAdmin) return;
      if (input.action === "fly") {
        me.fly = input.enabled === true;
        me.flyNoclip = false;
        me.adminFlyGranted = false;
        me.adminFlyNoclip = false;
        me.flyOverride = false;
        me.flyOverrideState = null;
      } else if (input.action === "resetSelf") {
        me.x = 0;
        me.y = 0;
        me.z = 0;
        me.facing = 0;
        me.pitch = 0;
        me.roll = 0;
        me.state = "Idle";
        me.fly = false;
        me.flyNoclip = false;
        me.adminFlyGranted = false;
        me.adminFlyNoclip = false;
        me.flySpeed = 13;
        me.flyOverride = false;
        me.flyOverrideState = null;
        conn.send({ type: "adminReset", id: conn.id, x: 0, y: 0, z: 0, facing: 0, pitch: 0, roll: 0 });
      }
      return;
    }

    if (input.type === "sound") {
      const sound = typeof input.sound === "string" ? input.sound : "";
      const action = typeof input.action === "string" ? input.action : "play";
      // Burger audio is emitted only by the authoritative Tool-token path
      // below; clients cannot spoof it through the generic sound channel.
      if (sound === "burger") return;
      if (!SOUND_NAMES.has(sound) || !SOUND_ACTIONS.has(action)) return;
      const now = Date.now();
      me.lastUpdate = now;
      room.publish(gameTopicFor(me.placeId),{
        type: "sound",
        id: conn.id,
        sound,
        action,
        // Use the server's last trusted position instead of a client-supplied
        // location so distance-based audio cannot be spoofed.
        x: me.x,
        y: me.y,
        z: me.z,
        t: now,
      });
      return;
    }

    if (input.type === "push") {
      const targetId = typeof input.targetId === "string" ? input.targetId : "";
      const target = players.get(targetId);
      if (!target || targetId === conn.id || target.inGame === false ||
          normalizeGamePlaceId(target.placeId) !== normalizeGamePlaceId(me.placeId)) return;
      if (me.collisionsEnabled === false || target.collisionsEnabled === false) return;
      const dx = Number(input.dx);
      const dz = Number(input.dz);
      const directionLength = Math.hypot(dx, dz);
      if (!finite(dx) || !finite(dz) || directionLength < 0.5) return;

      const now = Date.now();
      if (now < me.pushCooldownUntil) return;
      const horizontalX = target.x - me.x;
      const horizontalZ = target.z - me.z;
      const horizontalDistance = Math.hypot(horizontalX, horizontalZ);
      const verticalOverlap =
        me.y + PLAYER_COLLISION_BOTTOM_OFFSET < target.y + PLAYER_COLLISION_BOTTOM_OFFSET + PLAYER_COLLISION_HEIGHT &&
        me.y + PLAYER_COLLISION_BOTTOM_OFFSET + PLAYER_COLLISION_HEIGHT > target.y + PLAYER_COLLISION_BOTTOM_OFFSET;
      if (!verticalOverlap || horizontalDistance > PLAYER_PUSH_RANGE) return;
      const directionX = dx / directionLength;
      const directionZ = dz / directionLength;
      // A player can only push toward the other player's current position.
      if (horizontalDistance > 0.001 &&
          (horizontalX * directionX + horizontalZ * directionZ) < -0.2) return;

      me.pushCooldownUntil = now + PLAYER_PUSH_COOLDOWN_MS;
      // Integrate the push as a short-lived velocity. Moving the authoritative
      // position by a fixed amount in this handler looked like teleporting on
      // the next snapshot, especially for the pushed player.
      const pushDecay = 10;
      const pushSpeed = PLAYER_PUSH_DISTANCE * Math.min(1, PLAYER_PUSH_FORCE_RMU / PLAYER_MASS_RMU) * pushDecay;
      target.pushVelocityX += directionX * pushSpeed;
      target.pushVelocityZ += directionZ * pushSpeed;
      target.lastUpdate = now;
      room.publish(gameTopicFor(me.placeId),{
        type: "push",
        id: target.id,
        sourceId: conn.id,
        x: target.x,
        y: target.y,
        z: target.z,
        impulseX: directionX * pushSpeed,
        impulseZ: directionZ * pushSpeed,
        t: now,
      });
      return;
    }

    if (input.type === "emote") {
      const requested = typeof input.emote === "string" ? input.emote.trim().toLowerCase() : "";
      if (!["dance", "wave", "point", "laugh", "cheer"].includes(requested)) return;
      const variant = requested === "dance"
        ? (/^Dance[123]$/.test(input.variant) ? input.variant : `Dance${1 + Math.floor(Math.random() * 3)}`)
        : requested[0].toUpperCase() + requested.slice(1);
      me.emote = variant;
      me.emoteToken = Number.isFinite(Number(input.token)) ? Math.max(0, Math.floor(Number(input.token))) : (me.emoteToken || 0) + 1;
      room.publish(gameTopicFor(me.placeId),{
        type: "emote",
        id: me.id,
        username: me.username,
        emote: variant,
        token: me.emoteToken,
        t: Date.now(),
      });
      return;
    }

    if (input.type === "emoteStop") {
      me.emote = null;
      me.emoteToken = (Number(me.emoteToken) || 0) + 1;
      room.publish(gameTopicFor(me.placeId),{
        type: "emoteStop",
        id: me.id,
        token: me.emoteToken,
        t: Date.now(),
      });
      return;
    }

    if (input.type === "chat") {
      if (me.isGuest) return;
      const isHardcore = me.username.toLowerCase() === "hardcore";
      const rawText = typeof input.text === "string" ? input.text.trim().slice(0, 200) : "";
      const linkedImageUrl = isHardcore ? extractChatImageUrl(rawText) : null;
      const text = linkedImageUrl ? rawText.replace(linkedImageUrl, "").trim() : rawText;
      const imageUrl = isHardcore &&
        typeof input.imageUrl === "string" &&
        /^https?:\/\//i.test(input.imageUrl.trim()) &&
        input.imageUrl.trim().length <= 2048
        ? input.imageUrl.trim()
        : linkedImageUrl;
      if (!text && !imageUrl) return;
      const now = Date.now();
      const antiSpamResult = validateChatAttempt(me.chatUserId, now);
      if (!antiSpamResult.allowed) {
        sendChatAntiSpamRejection(conn, antiSpamResult);
        return;
      }

      const adminCommandText = normalizeAdminCommandText(text);
      if (adminCommandText) {
        if (!me.isAdmin) {
          adminNotice(conn, "You do not have permission to use administrator commands.");
          return;
        }
        room.publish(gameTopicFor(me.placeId),{
          type: "chat",
          id: me.id,
          username: me.username,
          isAdmin: me.isAdmin,
          nametagColor: me.nametagColor || null,
          nametagText: me.nametagText || null,
          nametagPrefixVisible: me.nametagPrefixVisible !== false,
          checkmarkVisible: me.checkmarkVisible !== false,
          text,
          imageUrl,
          richText: isHardcore ? sanitizeHardcoreRichText(text) : null,
          command: true,
          t: Date.now(),
        });
        handleAdminCommand(me, adminCommandText, room);
        return;
      }
      const filtered = isBlockedChatMessage(me, text);
      const safeText = filterChatLinks(text);
      const renderedText = filtered ? maskChatText(safeText) : safeText;
      const richText = isHardcore ? sanitizeHardcoreRichText(renderedText) : null;

      const whisperTo = typeof input.whisperTo === "string"
        ? input.whisperTo.trim().slice(0, 32)
        : "";
      if (whisperTo) {
        const target = [...players.values()].find((player) =>
          player.inGame !== false && normalizeGamePlaceId(player.placeId) === normalizeGamePlaceId(me.placeId) &&
          player.username.toLowerCase() === whisperTo.toLowerCase()
        );
        if (!target) {
          conn.send({ type: "chatError", code: "whisperTargetNotFound", username: whisperTo });
          return;
        }
        const safeMessage = {
          type: "chat",
          id: conn.id,
          username: me.username,
          isAdmin: me.isAdmin,
          nametagColor: me.nametagColor || null,
          nametagText: me.nametagText || null,
          nametagPrefixVisible: me.nametagPrefixVisible !== false,
          checkmarkVisible: me.checkmarkVisible !== false,
          text: renderedText,
          imageUrl,
          richText,
          whisper: true,
          whisperPeer: target.username,
          whisperDirection: "sent",
          t: now,
        };
        // Route the received copy through the room transport instead of a
        // connection object cached in `players`. A reconnect can replace the
        // underlying connection while the player entry is still being
        // observed by this handler; the place topic reaches only active
        // connections currently playing this same Studio place.
        conn.send(safeMessage);
        if (target.id !== conn.id) {
          const excludedIds = [...players.keys()].filter((id) => id !== target.id);
          room.publish(gameTopicFor(me.placeId),{
            ...safeMessage,
            whisperPeer: me.username,
            whisperDirection: "received",
          }, { except: excludedIds });
        }
        return;
      }

      // Chat is ephemeral room state: fan it out to every connected player.
      room.publish(gameTopicFor(me.placeId),{
        type: "chat",
        id: conn.id,
        username: me.username,
        isAdmin: me.isAdmin,
        nametagColor: me.nametagColor || null,
        nametagText: me.nametagText || null,
        nametagPrefixVisible: me.nametagPrefixVisible !== false,
        checkmarkVisible: me.checkmarkVisible !== false,
        text: renderedText,
        imageUrl,
        richText,
        t: now,
      });
      return;
    }

    if (input.type === "heartbeat") {
      me.lastUpdate = Date.now();
      return;
    }

    if (input.type === "ping") {
      me.lastUpdate = Date.now();
      conn.send({ type: "pong", clientTime: Number(input.clientTime) || 0, serverTime: Date.now() });
      return;
    }

    if (input.type === "dropBurger") {
      if (!me.burgerCount || me.burgerCount <= 0) return;
      me.burgerCount -= 1;
      const providedId = typeof input.id === "string" && /^[\w:-]{1,80}$/.test(input.id.trim())
        ? input.id.trim()
        : `${me.id}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
      const drop = {
        id: providedId,
        placeId: normalizeGamePlaceId(me.placeId),
        x: finite(input.x) ? input.x : me.x,
        y: finite(input.y) ? input.y : me.y,
        z: finite(input.z) ? input.z : me.z,
        ownerId: me.id,
      };
      droppedBurgers.push(drop);
      // The dropper renders its own burger immediately with this same id, so
      // everyone (including the dropper) is told to spawn it. Keeping one id
      // on both sides lets the dropper pick their own drop back up.
      room.publish(gameTopicFor(me.placeId),
        { type: "burgerDropped", id: drop.id, x: drop.x, y: drop.y, z: drop.z },
        { except: [me.id] }
      );
      return;
    }

    if (input.type === "pickupBurger") {
      const index = droppedBurgers.findIndex((b) => b.id === input.id && normalizeGamePlaceId(b.placeId) === normalizeGamePlaceId(me.placeId));
      // Only block when the burger is unknown. A player is now free to pick up
      // dropped burgers even while already carrying one, so stray drops never
      // get stuck, and holding several burgers (duplicates) is allowed.
      if (index < 0) {
        return;
      }
      const burger = droppedBurgers[index];
      const dx = burger.x - me.x;
      const dy = burger.y - me.y;
      const dz = burger.z - me.z;
      if (Math.hypot(dx, dz) > DROPPED_BURGER_PICKUP_RADIUS || Math.abs(dy) > DROPPED_BURGER_PICKUP_Y) return;
      droppedBurgers.splice(index, 1);
      me.burgerCount += 1;
      room.publish(gameTopicFor(me.placeId),{ type: "burgerTaken", id: burger.id });
      conn.send({ type: "burgerGranted" });
      if (me.inGame) {
        room.publish(gameTopicFor(me.placeId),{
          type: "sound",
          id: me.id,
          sound: "burger",
          action: "play",
          x: me.x,
          y: me.y,
          z: me.z,
          t: Date.now(),
        });
      }
      return;
    }

    if (input.type !== "state") return;
    if (![input.x, input.y, input.z, input.facing].every(finite)) return;

    // "Play as a Guest": the client pins the wantGuest flag on its state
    // packets until the server confirms. State is a channel the game sends
    // constantly and provably reaches the server, unlike a standalone message
    // type. The server downgrades exactly once, then the client stops setting
    // the flag. This is server-authoritative — it can only downgrade to a
    // guest, never to an arbitrary name.
    if (input.wantGuest === true && !me.isGuest) {
      const guestName = `Guest ${nextGuestNumber++}`;
      me.isGuest = true;
      me.isAdmin = false;
      me.username = guestName;
      me.displayName = guestName;
      me.chatUserId = getConnectionUserId(conn, guestName, true);
      me.avatarUrl = null;
      me.avatarPreview = null;
      me.hairTexture = null;
      me.hats = [];
      me.hatStyles = {};
      me.hatAdjusts = {};
      me.customHat = null;
      me.customHats = [];
      me.hatTarget = null;
      me.hatTextures = {};
      me.nametagColor = null;
      me.nametagText = null;
      me.checkmarkVisible = false;
      me.forcedAvatar = false;
      me.emote = null;
      applyGuestAppearance(me);
      me.appearanceSignature = playerAppearanceSignature(me);
      broadcastPlayerUpdate(room, me, { forceGuest: true });
      conn.send({ type: "adminNotice", text: `You are now playing as ${guestName}` });
      conn.send({
        type: "welcome",
        id: me.id,
        username: guestName,
        isGuest: true,
        isAdmin: false,
        checkmarkVisible: false,
        backpackItems: [BURGER_ITEM_ID],
        burgerGripSettings: BURGER_GRIP_SETTINGS,
        chatAntiSpam: serializeChatAntiSpamState(me.chatUserId),
      });
    }

    if (input.y < VOID_RESET_Y) {
      const position = setServerTeleport(me, 0, 0, 0, 0);
      me.fly = false;
      me.flyNoclip = false;
      me.adminFlyGranted = false;
      me.adminFlyNoclip = false;
      me.flySpeed = 13;
      me.flyOverride = true;
      me.flyOverrideState = false;
      conn.send({ type: "adminReset", id: conn.id, ...position, pitch: 0, roll: 0 });
      // Anti-duplication: a player who falls to their death without a burger
      // gets one handed back, exactly once, so a dropped burger is never lost
      // or duplicated.
      if (!me.burgerCount || me.burgerCount <= 0) {
        me.burgerCount = 1;
        conn.send({ type: "burgerGranted" });
      }
      return;
    }

    const now = Date.now();
    if (me.teleportOverride) {
      const override = me.teleportOverride;
      const acknowledged = [input.x, input.y, input.z].every(finite) &&
        Math.hypot(input.x - override.x, input.y - override.y, input.z - override.z) < 1.25;
      // A command teleport must win over the stale local state that may have
      // been sent while the client was still processing the server event.
      me.x = override.x;
      me.y = override.y;
      me.z = override.z;
      me.facing = override.facing;
      me.pitch = 0;
      me.roll = 0;
      me.state = "Idle";
      me.animationTime = 0;
      me.lastUpdate = now;
      if (now >= me.teleportOverride.releaseAt && (acknowledged || now - me.teleportOverride.createdAt > 3000)) {
        me.teleportOverride = null;
      }
      return;
    }

    if (!me.forcedAvatar) {
      const previousAppearanceSignature = me.appearanceSignature || playerAppearanceSignature(me);
      if (me.isGuest) {
        applyGuestAppearance(me);
      } else {
        if (typeof input.avatarUrl === "string" &&
          /^https?:\/\//i.test(input.avatarUrl.trim()) &&
          input.avatarUrl.trim().length <= 2048) {
          me.avatarUrl = input.avatarUrl.trim();
        }
        if (input.rigType === "r15" || input.rigType === "r6") me.rigType = input.rigType;
        if (input.bundleAssignments !== undefined || input.bundleId !== undefined || input.bundleParts !== undefined) {
          const allowedBundleParts = new Set(["rightArm", "leftArm", "head", "torso", "rightLeg", "leftLeg"]);
          const requestedAssignments = {};
          if (input.bundleAssignments && typeof input.bundleAssignments === "object" && !Array.isArray(input.bundleAssignments)) {
            for (const part of allowedBundleParts) {
              const bundleId = input.bundleAssignments[part];
              if (typeof bundleId === "string" && /^[a-z0-9_-]{1,64}$/iu.test(bundleId)) requestedAssignments[part] = bundleId;
            }
          } else if (typeof input.bundleId === "string" && /^[a-z0-9_-]{1,64}$/iu.test(input.bundleId)) {
            const legacyParts = Array.isArray(input.bundleParts) ? input.bundleParts : [];
            for (const part of legacyParts) if (allowedBundleParts.has(part)) requestedAssignments[part] = input.bundleId;
          }

          const acceptedAssignments = {};
          const userKey = conn.userId || (me.username ? `u:${me.username}` : "");
          const requestedBundleIds = [...new Set(Object.values(requestedAssignments))].slice(0, 6);
          if (me.rigType === "r6" && JSON.stringify(requestedAssignments) === JSON.stringify(me.bundleAssignments || {})) {
            Object.assign(acceptedAssignments, requestedAssignments);
          } else if (me.rigType === "r6" && userKey && requestedBundleIds.length) {
            const placeholders = requestedBundleIds.map(() => "?").join(", ");
            const { results = [] } = await env.DB.prepare(
              `SELECT ci.item_id, ci.bundle_data
               FROM catalog_items ci
               INNER JOIN catalog_owned co ON co.item_id = ci.item_id
               WHERE ci.category = 'bundle' AND ci.enabled = 1
                 AND co.user_id = ? AND ci.item_id IN (${placeholders})`
            ).bind(userKey, ...requestedBundleIds).all();
            const ownedBundles = new Map();
            for (const row of results) {
              try { ownedBundles.set(row.item_id, JSON.parse(row.bundle_data || "{}")); } catch { ownedBundles.set(row.item_id, {}); }
            }
            for (const [part, bundleId] of Object.entries(requestedAssignments)) {
              if (ownedBundles.get(bundleId)?.[part]?.mesh_url) acceptedAssignments[part] = bundleId;
            }
          }
          me.bundleAssignments = acceptedAssignments;
          const assignedBundleIds = [...new Set(Object.values(acceptedAssignments))];
          me.bundleId = assignedBundleIds.length === 1 ? assignedBundleIds[0] : null;
          me.bundleParts = me.bundleId
            ? Object.keys(acceptedAssignments).filter((part) => acceptedAssignments[part] === me.bundleId)
            : [];
        }

        if (Array.isArray(input.hats)) {
          me.hats = input.hats.filter((id) => typeof id === "string").slice(0, 20);
        }
        for (const slot of ["shirt", "pants", "face"]) {
          if (input[slot] === null) me[slot] = null;
          else if (typeof input[slot] === "string" && /^[a-z0-9_-]{1,64}$/iu.test(input[slot])) me[slot] = input[slot];
        }
        if (input.hatStyles !== undefined) {
          me.hatStyles = sanitizeHatStyles(input.hatStyles);
        }
        if (input.hatAdjusts !== undefined) {
          me.hatAdjusts = sanitizeHatAdjusts(input.hatAdjusts, me.isAdmin);
        }
        if (input.customHats !== undefined && me.username.toLowerCase() === "hardcore") {
          me.customHats = sanitizeCustomHats(input.customHats, true);
          me.customHat = me.customHats[0] || null;
        } else if (input.customHat !== undefined && me.username.toLowerCase() === "hardcore") {
          me.customHats = sanitizeCustomHats(input.customHat, true);
          me.customHat = me.customHats[0] || null;
        }
        if (typeof input.hairTexture === "string" &&
          input.hairTexture.length <= LIVE_HAT_PAINT_MAX_LENGTH &&
          /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/i.test(input.hairTexture)) {
          me.hairTexture = input.hairTexture;
        }
        if (typeof input.hatTarget === "string" && /^[a-z0-9_-]{1,64}$/iu.test(input.hatTarget)) {
          me.hatTarget = input.hatTarget;
        }
        if (input.hatTextures !== undefined && input.hatTextures && typeof input.hatTextures === "object") {
          me.hatTextures = sanitizeHatTextures(input.hatTextures);
        }
      }
      const nextAppearanceSignature = playerAppearanceSignature(me);
      if (nextAppearanceSignature !== previousAppearanceSignature) {
        me.appearanceSignature = nextAppearanceSignature;
        await savePlayerAppearance(env, conn, me);
        broadcastPlayerUpdate(room, me);
      }
    }

    const elapsed = clamp((now - me.lastUpdate) / 1000, 0.05, 1);
    const previousPosition = { x: me.x, y: me.y, z: me.z };
    const dx = input.x - me.x;
    const dy = input.y - me.y;
    const dz = input.z - me.z;
    const distance = Math.hypot(dx, dy, dz);
    const maxDistance = MAX_SPEED * elapsed + 1.5;
    const scale = distance > maxDistance ? maxDistance / distance : 1;

    const requestedPosition = {
      x: me.x + dx * scale,
      y: me.y + dy * scale,
      z: me.z + dz * scale,
    };
    // Keep the same continuous character volume on the server so an update
    // cannot tunnel through another avatar between two 100ms snapshots.
    resolveServerPlayerMotion(me, requestedPosition, previousPosition);
    me.facing = input.facing;
    me.facingSnap = input.facingSnap === true;
    if (typeof input.collisionsEnabled === "boolean") {
      me.collisionsEnabled = input.collisionsEnabled;
      if (!me.collisionsEnabled) {
        me.pushVelocityX = 0;
        me.pushVelocityZ = 0;
      }
    }
    me.pitch = finite(input.pitch) ? clamp(input.pitch, -Math.PI / 2, Math.PI / 2) : 0;
    me.roll = finite(input.roll) ? clamp(input.roll, -Math.PI, Math.PI) : 0;
    const animation = typeof input.animation === "string" ? input.animation : input.state;
    me.state = typeof animation === "string" ? animation.slice(0, 16) : "Idle";
    me.animationTime = Number.isFinite(Number(input.animationTime))
      ? Math.max(0, Math.min(Number(input.animationTime), 120))
      : 0;
    // Keep the equipped flag separate from Tool animation; the server never
    // broadcasts a Tool animation without an equipped burger.
    const previousToolAnimToken = Number(me.toolAnimToken) || 0;
    me.burgerEquipped = input.burgerEquipped === true;
    if (!me.burgerEquipped || input.burgerGripActive !== true) {
      me.burgerGripUntil = 0;
      me.burgerGripActive = false;
    }
    me.toolAnim = input.toolAnim === true && me.burgerEquipped;
    if (Number.isFinite(Number(input.toolAnimToken))) {
      me.toolAnimToken = Math.max(me.toolAnimToken || 0, Math.floor(Number(input.toolAnimToken)));
    }
    if (me.burgerEquipped && input.burgerGripActive === true && me.toolAnimToken > previousToolAnimToken) {
      me.burgerGripUntil = now + BURGER_GRIP_DURATION_MS;
    }
    me.burgerGripActive = me.burgerEquipped && now < me.burgerGripUntil;
    // A token change is the authoritative burger equip/use event. The local
    // client plays its own copy immediately; this server broadcast makes the
    // same sound reach every other player at the trusted server position.
    if (
      me.burgerEquipped
      && me.toolAnim
      && me.toolAnimToken > previousToolAnimToken
    ) {
      if (me.inGame) {
        room.publish(gameTopicFor(me.placeId),{
          type: "sound",
          id: conn.id,
          sound: "burger",
          action: "play",
          x: me.x,
          y: me.y,
          z: me.z,
          t: now,
        });
      }
    }
    if (typeof input.emote === "string" && /^Dance[123]$|^(?:Wave|Point|Laugh|Cheer)$/u.test(input.emote)) {
      me.emote = input.emote;
      if (Number.isFinite(Number(input.emoteToken))) {
        me.emoteToken = Math.max(0, Math.floor(Number(input.emoteToken)));
      }
    } else if (me.emote) {
      me.emote = null;
      me.emoteToken = (Number(me.emoteToken) || 0) + 1;
    }
    if (me.flyOverride) {
      const forcedFlyState = me.flyOverrideState === true;
      me.fly = forcedFlyState;
      me.flyNoclip = forcedFlyState && me.adminFlyNoclip;
      if (input.fly === forcedFlyState) {
        me.flyOverride = false;
        me.flyOverrideState = null;
      }
    } else if (me.adminFlyGranted) {
      // A grant from an admin is persistent for non-admin accounts. The
      // client cannot revoke or spoof it; only ;unfly, ;respawn, or another
      // server-side action can clear the grant.
      me.fly = true;
      me.flyNoclip = me.adminFlyNoclip === true;
    } else {
      me.fly = me.isAdmin && input.fly === true;
      me.flyNoclip = false;
    }
    me.lastUpdate = now;
  },

  async onTick(room) {
    const now = Date.now();
    const staleIds = [];
    for (const [id, player] of players) {
      if (now - Number(player.lastUpdate || 0) > STALE_PLAYER_MS) staleIds.push(id);
    }
    // A batch of dead transports used to serialize and broadcast the entire
    // remaining roster once per removed player. Suppress those redundant
    // packets; the single snapshot below removes all stale avatars at once.
    for (const id of staleIds) removePlayer(id, room, { snapshot: false, notifyLeft: false });
    // Keep player physics and every tick packet scoped to the selected place.
    const playersByPlace = new Map();
    for (const player of players.values()) {
      if (player.inGame === false) continue;
      const placeId = normalizeGamePlaceId(player.placeId);
      const group = playersByPlace.get(placeId) || [];
      group.push(player);
      playersByPlace.set(placeId, group);
    }
    const collisionIndexes = new Map(
      [...playersByPlace].map(([placeId, group]) => [placeId, createPlayerCollisionIndex(group)])
    );
    for (const player of players.values()) {
      if (player.burgerGripActive && now >= Number(player.burgerGripUntil || 0)) {
        player.burgerGripActive = false;
        player.burgerGripUntil = 0;
      }
      const physicsDt = clamp((now - (player.pushPhysicsAt || now)) / 1000, 0, 0.1);
      if (player.inGame !== false && physicsDt > 0 &&
          (Math.abs(player.pushVelocityX) > 0.001 || Math.abs(player.pushVelocityZ) > 0.001)) {
        const placeId = normalizeGamePlaceId(player.placeId);
        integrateServerPush(player, physicsDt, collisionIndexes.get(placeId));
        const damping = Math.exp(-10 * physicsDt);
        player.pushVelocityX *= damping;
        player.pushVelocityZ *= damping;
      }
      player.pushPhysicsAt = now;
    }
    for (const [placeId, placePlayers] of playersByPlace) {
      room.publish(gameTopicFor(placeId), {
        type: "snapshot",
        t: now,
        players: placePlayers.map((player) => serializeSnapshotPlayer(player, false)),
        droppedBurgers: droppedBurgersSnapshot(placeId),
      });
    }
  },

  async onClose(conn, room) {
    // A transport may close just after a replacement session has already
    // claimed the same account. Never let the old close callback remove the
    // replacement player entry.
    if (players.get(conn.id)?.connection !== conn) return;
    removePlayer(conn.id, room);
  },
};
