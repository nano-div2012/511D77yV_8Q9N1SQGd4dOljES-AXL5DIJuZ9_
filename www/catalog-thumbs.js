import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { OBJLoader } from "https://unpkg.com/three@0.160.0/examples/jsm/loaders/OBJLoader.js";
import { GLTFLoader } from "https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinnedSkeleton } from "https://unpkg.com/three@0.160.0/examples/jsm/utils/SkeletonUtils.js";

// Same reverse-engineered Roblox thumbnail preset used by the in-game avatar
// editor (main.js), so catalog thumbnails match what the editor shows.
const THUMB_DIR = new THREE.Vector3(-0.47489210963249207, 0.8225368857383728, 0.3129066228866577);

// Same head orientation used by the in-game avatar editor (main.js), so the
// thumbnail looks at the hat the same way the editor's preview does. Any hat
// that needs a fixed Y spin (because its studio mesh faces sideways) uses the
// yawRotation below to face the camera.
const HATS = [
  // Messy / Fabulous hair are authored front-faces -Z, so the standalone bake
  // shows their back. The game applies R15_ACCESSORY_YAW_CORRECTION (+180°) to
  // head accessories — mirror it here so they face the camera in the thumbnail.
  { alt: "Messy Hair", mesh: "uploads/MessyHair.obj", texture: "uploads/Messyhair1_diff.png", yaw: Math.PI },
  { alt: "Fabulous Hair", mesh: "uploads/Ultra-Fabulous_hair_brown.obj", texture: "uploads/UltrafabulousHairBrown1_diff.png", yaw: Math.PI },
  { alt: "Long Hair Headband", mesh: "uploads/LongHairHeadBandBrown.obj", texture: "uploads/Longhairheadbandbrown1_diff.png", yaw: Math.PI / 2 },
  { alt: "Traffic Cone", mesh: "uploads/TrafficCone.obj", texture: "uploads/Trafficcone1_diff.png", yaw: 0 },
  { alt: "Fedora", mesh: "uploads/Fedora.obj", texture: "uploads/Fedora1_diff.png", yaw: 0 },
  { alt: "Party Hat", mesh: "uploads/PartyHat.obj", texture: "uploads/PartyHat1_diff.png", yaw: 0 },
  { alt: "Guest Cap", mesh: "uploads/GuestCap.obj", texture: "uploads/Handle1_diff.png", yaw: Math.PI / 2 },
];

const SIZE = 512;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(SIZE, SIZE);
renderer.setClearColor(new THREE.Color(0x000000), 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

// Exact match to the in-game avatar editor's hat preview (main.js): same
// ambient/key/fill lights (cloned from the world), a white background, and the
// same YXZ camera pitch/yaw/roll + FOV. Only the distance is recomputed from
// the hat's bounding sphere so the single hat fills the same way the avatar
// fills its own preview.
const PITCH = THREE.MathUtils.degToRad(-23.927);
const YAW = THREE.MathUtils.degToRad(26.341);
const ROLL = 0;

const scene = new THREE.Scene();
const AMBIENT_INTENSITY = (Math.PI / 2) * 0.7;
const ambient = new THREE.AmbientLight(new THREE.Color(128 / 255, 128 / 255, 128 / 255), AMBIENT_INTENSITY);
scene.add(ambient);
// Warm the key a touch toward the game's world light but keep it well below
// the 3.14-strong bare key so surfaces carry shading (R15 skin/hair) instead of
// blowing out to flat white — that blowout read as a brighter "filter" than the
// in-game look.
const thumbColor = new THREE.Color(Math.PI, Math.PI, Math.PI);
const keyLight = new THREE.DirectionalLight(thumbColor, 0.82);
keyLight.position.copy(THUMB_DIR).multiplyScalar(10);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(thumbColor, Math.PI * 0.045);
fillLight.position.copy(THUMB_DIR).multiplyScalar(-10);
scene.add(fillLight);

// The hat OBJs are authored in stud-scale (extents of ~200-300 units), so the
// computed fit distance lands far from the model. A small far plane would push
// the whole hat outside the frustum and cull it - every preview renders blank.
const camera = new THREE.PerspectiveCamera(70, 1, 0.001, 5000);
camera.rotation.order = "YXZ";

// Preserve alpha in baked PNGs so 3D UGC previews sit directly on the tile.
renderer.setClearColor(0x000000, 0);

const loader = new OBJLoader();
const textureLoader = new THREE.TextureLoader();
textureLoader.setCrossOrigin("anonymous");

const materialSettings = { roughness: 0.5, specular: 0.1 };

function buildMaterial(texture) {
  const mat = new THREE.MeshPhongMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.01,
    side: THREE.DoubleSide,
    flatShading: false,
  });
  mat.color.setRGB(1, 1, 1);
  const highlight = THREE.MathUtils.clamp(materialSettings.specular, 0, 1);
  mat.specular.setRGB(highlight, highlight, highlight);
  mat.shininess = Math.round(9 + (0.5 - materialSettings.roughness) * 13.333);
  return mat;
}

function fitCamera(mesh) {
  // Same framing as the avatar editor: FOV 70, the editor's pitch/yaw/roll, and
  // a distance that fits the object's bounding sphere with a little breathing
  // room. The mesh is recentered to the origin here, so the camera must aim at
  // the origin (not the pre-recenter world offset) or it frames empty space and
  // the whole rip renders solid white.
  const box = new THREE.Box3().setFromObject(mesh);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const center = sphere.center;
  mesh.position.sub(center);

  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const distance = (sphere.radius / Math.tan(verticalFov / 2)) * 1.12;

  camera.rotation.set(PITCH, YAW, ROLL);
  camera.updateMatrixWorld(true);
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  // Match the avatar editor (main.js updateHatPreviewCamera): the camera keeps
  // its fixed rotation and is placed back along its own view axis. We do NOT
  // call lookAt() here — the editor never does, and re-aiming the camera flips
  // some side-facing hats (Messy Hair, Fabulous Hair) and soft-shadows the flat
  // diffuse look. The object was recentered to the origin, so frame the origin.
  camera.position.set(0, 0, 0).addScaledVector(dir, -distance);
  camera.updateMatrixWorld(true);
}

// True if the <img> already shows a real PNG (a static/baked thumbnail that has
// actually decoded, or a previously rendered data URL). A stale `src` string is
// NOT enough — an image URL that 404s/broken would be "usable" by name and yet
// the card's onerror would hide it, leaving an item with no image. We only trust
// an image once it has actually loaded pixels.
function hasUsableThumb(img) {
  const src = (img && typeof img.getAttribute === "function" && img.getAttribute("src")) || "";
  if (!src) return false;
  if (src.startsWith("data:image/")) return true;
  // A real image that has already decoded (baked catthumb, websim-hosted
  // texture, previously rendered preview) is trustworthy — keep it.
  if (img.complete && img.naturalWidth > 0) return true;
  return false;
}

// Resolve once the src either serves a real image (true) or fails to load
// (false). Used to distinguish a working thumbnail from a stale 404 URL so we
// only bake a 3D preview over genuinely broken images, never a slow-but-valid
// one.
function testImage(src, timeout = 4500) {
  return new Promise((resolve) => {
    const im = new Image();
    let settled = false;
    const finish = (ok) => { if (settled) return; settled = true; resolve(ok); };
    im.onload = () => finish(im.naturalWidth > 0);
    im.onerror = () => finish(false);
    im.onabort = () => finish(false);
    setTimeout(() => finish(false), timeout);
    im.src = src;
  });
}

// alt -> baked data URL. The shop rebuilds the grid after each catalog load,
// swapping in fresh <img> nodes, so persisting the render here lets re-runs
// drop the same pixels in instantly instead of re-rendering the mesh every time.
const bakedThumbs = new Map();
function applyThumbToMatchingCards(item, dataUrl, fallbackImage) {
  const id = String(item.item_id || "");
  const root = window.__webbloxCatalogRoot || document;
  const images = id
    ? [...root.querySelectorAll(`[data-server-item-id="${CSS.escape(id)}"] .item-card-thumb-container img`)]
    : [];
  if (fallbackImage && !images.includes(fallbackImage)) images.push(fallbackImage);
  for (const image of images) {
    image.dataset.thumbReady = "1";
    image.src = dataUrl;
    image.style.display = "block";
  }
}
const renderKey = (item) => [
  String(item.item_id || item.alt),
  String(item.category || ""),
  String(item.mesh || ""),
  String(item.texture || ""),
].join("|");
const THUMB_DB_NAME = "webblox-catalog-thumbs-v2";
let thumbDbPromise;
function openThumbDb() {
  if (!("indexedDB" in window)) return Promise.resolve(null);
  if (thumbDbPromise) return thumbDbPromise;
  thumbDbPromise = new Promise((resolve) => {
    const request = indexedDB.open(THUMB_DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("renders")) request.result.createObjectStore("renders");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
  return thumbDbPromise;
}
async function readSavedThumb(key) {
  const db = await openThumbDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const request = db.transaction("renders", "readonly").objectStore("renders").get(key);
      request.onsuccess = () => resolve(typeof request.result === "string" ? request.result : null);
      request.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}
async function saveThumb(key, dataUrl) {
  const db = await openThumbDb();
  if (!db) return;
  try { db.transaction("renders", "readwrite").objectStore("renders").put(dataUrl, key); } catch {}
}
let renderQueue = Promise.resolve();
function withRenderLock(render) {
  const task = renderQueue.then(render, render);
  renderQueue = task.catch(() => {});
  return task;
}

async function bakeThumb(hat, img) {
  const key = renderKey(hat);
  if (inFlight.has(key)) return;
  inFlight.add(key);
  try {
    const saved = await readSavedThumb(key);
    if (saved) {
      bakedThumbs.set(key, saved);
      if (img?.isConnected) {
        applyThumbToMatchingCards(hat, saved, img);
      }
      if (String(window.__webbloxActiveCatalogItemId || "") === String(hat.item_id || "")) {
        const hero = window.__webbloxCatalogRoot?.querySelector(".webblox-detail-image img");
        if (hero) hero.src = saved;
      }
      return;
    }
    const [obj, texture] = await Promise.all([loadObj(hat.mesh), loadTexture(hat.texture)]);
    const meshes = [];
    obj.traverse((c) => { if (c.isMesh) meshes.push(c); });
    if (!meshes.length) return;

    const mat = buildMaterial(texture);
    meshes.forEach((m) => { m.material = mat; });

    // Accessories are rendered with the same 180° yaw correction the avatar
    // editor applies to R15 head accessories (R15_ACCESSORY_YAW_CORRECTION in
    // main.js). Without it the standalone OBJ renders with its front facing away
    // from the camera — every hat would look backwards next to the in-game look.
    obj.rotation.set(0, hat.yaw || 0, 0);
    const url = await withRenderLock(() => {
      scene.add(obj);
      try {
        fitCamera(obj);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL("image/png");
      } finally {
        scene.remove(obj);
      }
    });
    meshes.forEach((m) => { m.geometry?.dispose?.(); });
    texture?.dispose?.();

    // Remember this render so a re-built grid can reuse it without re-baking.
    bakedThumbs.set(key, url);
    void saveThumb(key, url);

    // Keep this hat from being farmed out (blanked) again once rendered.
    if (!img?.isConnected) return;
    applyThumbToMatchingCards(hat, url, img);
    if (String(window.__webbloxActiveCatalogItemId || "") === String(hat.item_id || "")) {
      const hero = window.__webbloxCatalogRoot?.querySelector(".webblox-detail-image img");
      if (hero) hero.src = url;
    }
    // A broken thumbnail's onerror may have hidden the <img>; show it again now
    // that a real preview is in place.
  } finally {
    inFlight.delete(key);
  }
}

async function renderHat(hat, img) {
  // Shirts & pants: render the default character wearing the clothing, matching
  // the in-game avatar editor preview, instead of the flat template texture.
  if (hat._clothing) {
    await bakeClothingThumb(hat, img);
    return;
  }
  if (!img) return;
  // Skip a hat that already shows a rendered preview so re-runs don't churn.
  if (img.dataset.thumbReady === "1") return;
  // Keep an already-usable thumbnail (a static baked PNG, a websim-hosted
  // texture, or a previously edited/baked preview that has actually decoded).
  // Without this, the 3D re-bake could replace a good thumbnail with a blank
  // render — the exact reason edited hats lost their preview.
  if (!hat.forceRender && hasUsableThumb(img)) {
    img.dataset.thumbReady = "1";
    return;
  }
  // A previously rendered preview can be dropped back into a freshly-built grid
  // instantly — no need to re-bake the mesh.
  const key = renderKey(hat);
  if (bakedThumbs.has(key)) {
    img.dataset.thumbReady = "1";
    img.src = bakedThumbs.get(key);
    img.style.display = "block";
    return;
  }
  // The shop seeds cards with the item's flat texture. Render a real 3D preview
  // from the .obj mesh for every hat so the card shows the accessory in 3D like
  // the avatar editor, not the raw diffuse texture.
  if (hat.mesh) {
    await bakeThumb(hat, img);
    return;
  }
  // Mesh-less items: prefer the item's own texture, if it actually serves. A
  // stored thumbnail URL that 404s hides the card entirely — in that case bake
  // a 3D preview so the item is never left imageless.
  const candidate = (hat.texture && isImage(hat.texture)) ? hat.texture : null;
  if (candidate && await testImage(candidate)) {
    img.dataset.thumbReady = "1";
    img.src = candidate;
    img.style.display = "block";
    return;
  }
  await bakeThumb(hat, img);
}

async function keepCatalogFallback(hat, img) {
  if (!img?.isConnected) return;
  const candidates = [hat.thumbnail_url, hat.texture_url, hat.texture]
    .filter((url, index, all) => typeof url === "string" && url.trim() && isImage(url) && all.indexOf(url) === index);
  for (const src of candidates) {
    if (await testImage(src, 2500)) {
      img.src = src;
      img.style.display = "block";
      img.dataset.thumbReady = "1";
      return;
    }
  }
  // If the source thumbnail already decoded, leave it visible when a 3D
  // mesh/texture fails to load. A failed render must never leave the card in a
  // perpetual preview state or blank a good image.
  if (img.complete && img.naturalWidth > 0) {
    img.style.display = "block";
    img.dataset.thumbReady = "1";
  }
}

function loadObj(url) {
  return withTimeout(new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject)));
}
function loadTexture(url) {
  // A mesh-only item has no texture to load; resolve null so the material is
  // built without a map instead of choking the whole thumbnail bake.
  if (!url) return Promise.resolve(null);
  return withTimeout(new Promise((resolve, reject) => textureLoader.load(url, resolve, undefined, reject)));
}

// A stalled cross-origin fetch (e.g. a blob URL that never answers) must never
// hold up the bake queue: reject after a while so every card still renders.
const LOAD_TIMEOUT = 15000;
function withTimeout(promise) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("load timed out")), LOAD_TIMEOUT);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); }
    );
  });
}

// ---------------------------------------------------------------------------
// Clothing (shirts & pants) thumbnails
// ---------------------------------------------------------------------------
// The Avatar Shop seeds every shirt/pants card with the flat template texture.
// To make clothing cards look like the in-game avatar editor preview, we load
// the default noob avatar, drape the actual shirt/pants over it (same rig
// geometry, per-part transforms, and inflation the game uses in main.js's
// applyClothingToRoot), and render the whole character with the same camera
// framing the editor uses for its hat preview.
const CLOTHING_OBJ_URL = "uploads/rig_r6_clothing_uv_bevels_r6_fixed2.obj";
const DEFAULT_AVATAR_URL = "uploads/r6_roblox_noob_animated.glb";
const CLOTHING_GROUP_MAP = {
  Rig1: "Right Leg", Rig2: "Left Leg", Rig3: "Right Arm", Rig4: "Left Arm", Rig5: "Torso", Rig6: "Head",
  rig1: "Right Leg", rig2: "Left Leg", rig3: "Right Arm", rig4: "Left Arm", rig5: "Torso", rig6: "Head",
};
const CLOTHING_REST_CENTERS = {
  Torso: [-3.75, 6.00, -3.41], Head: [-3.75, 7.50, -3.41],
  "Left Arm": [-5.25, 6.00, -3.41], "Right Arm": [-2.25, 6.00, -3.41],
  "Left Leg": [-4.25, 4.00, -3.41], "Right Leg": [-3.25, 4.00, -3.41],
};
const CLOTHING_ATTACHMENTS = {
  Torso: "Torso", "Left Arm": "LeftArm", "Right Arm": "RightArm", "Left Leg": "LeftLeg", "Right Leg": "RightLeg", "Head": "Head",
};
const CLOTHING_SHIRT_TRANSFORMS = {
  Torso: { pos: [0, 0, 0] },
  "Left Arm": { pos: [0.5, 0.6, 0], flip: true },
  "Right Arm": { pos: [-0.5, 0.6, 0], flip: true },
};
const CLOTHING_PANTS_TRANSFORMS = {
  Torso: { pos: [0, 0, 0] },
  "Left Leg": { pos: [-0.5, 1, 0], flip: true },
  "Right Leg": { pos: [0.5, 1, 0], flip: true },
};
const CLOTHING_INFLATE = 0.012;

let clothingGeometries = null;
let clothingGeometryPromise = null;
let defaultAvatarScene = null;
let defaultAvatarPromise = null;

// Same editor camera framing used for the full character (main.js
// updateHatPreviewCamera): FOV 70, the same pitch/yaw/roll, and a distance that
// fits the avatar's whole bounding sphere.
const CLOTHING_CAM_FOV = 70;
const CLOTHING_CAM_PITCH = THREE.MathUtils.degToRad(-23.927);
const CLOTHING_CAM_YAW = THREE.MathUtils.degToRad(26.341);
const CLOTHING_CAM_ROLL = 0;
const CLOTHING_CAM_MIN_DIST = 6.5;
const CLOTHING_CAM_MAX_DIST = 8.5;
const CLOTHING_CAM_FOCUS = new THREE.Vector3();
const CLOTHING_CAM_DIR = new THREE.Vector3();

function parseClothingObj(objText) {
  const lines = objText.split("\n");
  const positions = [], texcoords = [], normals = [];
  const groups = {};
  let currentGroup = "default";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split(/\s+/);
    const cmd = parts[0];
    if (cmd === "v") positions.push([+parts[1], +parts[2], +parts[3]]);
    else if (cmd === "vt") texcoords.push([+parts[1], +parts[2]]);
    else if (cmd === "vn") normals.push([+parts[1], +parts[2], +parts[3]]);
    else if (cmd === "g" || cmd === "o") currentGroup = parts[1] || "default";
    else if (cmd === "f") {
      if (!groups[currentGroup]) groups[currentGroup] = [];
      const faceVerts = [];
      for (let i = 1; i < parts.length; i++) {
        const idx = parts[i].split("/").map((s) => (s ? parseInt(s, 10) : null));
        faceVerts.push(idx);
      }
      for (let i = 1; i < faceVerts.length - 1; i++) groups[currentGroup].push([faceVerts[0], faceVerts[i], faceVerts[i + 1]]);
    }
  }
  const geometries = {};
  for (const [grpName, tris] of Object.entries(groups)) {
    const partName = CLOTHING_GROUP_MAP[grpName] || grpName;
    if (!CLOTHING_REST_CENTERS[partName]) continue;
    const center = CLOTHING_REST_CENTERS[partName];
    const posArray = [], uvArray = [], normArray = [];
    for (const tri of tris) for (const vert of tri) {
      const [v, vt, vn] = vert;
      const p = positions[v - 1];
      if (!p) continue;
      posArray.push(p[0] - center[0], p[1] - center[1], p[2] - center[2]);
      if (vt && texcoords[vt - 1]) uvArray.push(texcoords[vt - 1][0], texcoords[vt - 1][1]);
      else uvArray.push(0, 0);
      if (vn && normals[vn - 1]) normArray.push(normals[vn - 1][0], normals[vn - 1][1], normals[vn - 1][2]);
      else normArray.push(0, 1, 0);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(posArray, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvArray, 2));
    geom.setAttribute("normal", new THREE.Float32BufferAttribute(normArray, 3));
    geometries[partName] = geom;
  }
  return geometries;
}

function ensureClothingGeometries() {
  if (clothingGeometries) return Promise.resolve(clothingGeometries);
  if (clothingGeometryPromise) return clothingGeometryPromise;
  clothingGeometryPromise = fetch(CLOTHING_OBJ_URL)
    .then((res) => {
      if (!res.ok) throw new Error("Clothing rig could not load");
      return res.text();
    })
    .then((text) => {
      clothingGeometries = parseClothingObj(text);
      return clothingGeometries;
    })
    .catch((err) => {
      console.warn("Clothing rig unavailable", err);
      clothingGeometryPromise = null;
      return null;
    });
  return clothingGeometryPromise;
}

function ensureDefaultAvatar() {
  if (defaultAvatarScene) return Promise.resolve(defaultAvatarScene);
  if (defaultAvatarPromise) return defaultAvatarPromise;
  defaultAvatarPromise = new Promise((resolve, reject) => {
    new GLTFLoader().load(DEFAULT_AVATAR_URL, (gltf) => {
      defaultAvatarScene = gltf.scene;
      resolve(defaultAvatarScene);
    }, undefined, reject);
  });
  return defaultAvatarPromise;
}

function findClothingHeadBone(root) {
  let found = null;
  root.traverse((object) => {
    if (!found && object.isBone && /head|neck/i.test(object.name)) found = object;
  });
  return found;
}

function findClothingAttachBone(root, attachment, fallback = null) {
  if (!root) return fallback;
  const matches = {
    Head: ["head", "neck", "headbone"],
    Torso: ["torso", "chest", "spine", "upperbody", "humanoidrootpart", "root"],
    LeftArm: ["leftarm", "leftupperarm", "leftlowerarm", "leftforearm", "larm"],
    RightArm: ["rightarm", "rightupperarm", "rightlowerarm", "rightforearm", "rarm"],
    LeftLeg: ["leftleg", "leftupperleg", "leftlowerleg", "leftfoot", "lleg"],
    RightLeg: ["rightleg", "rightupperleg", "rightlowerleg", "rightfoot", "rleg"],
  };
  const bones = [];
  root.traverse((object) => { if (object.isBone) bones.push(object); });
  const found = matches[attachment]?.flatMap((part) => bones.filter((bone) => {
    const name = String(bone.name || "").replace(/[^a-z0-9]/gi, "").toLowerCase();
    return name.includes(part) && !name.includes("end");
  }))[0] || matches[attachment]?.flatMap((part) => bones.filter((bone) => {
    const name = String(bone.name || "").replace(/[^a-z0-9]/gi, "").toLowerCase();
    return name.includes(part);
  }))[0];
  return found || fallback;
}

const clothingInflatedGeometries = {};
function inflatedClothingGeometry(partName) {
  if (clothingInflatedGeometries[partName]) return clothingInflatedGeometries[partName];
  const geom = clothingGeometries[partName];
  if (!geom) return null;
  const g = geom.clone();
  const pos = g.attributes.position;
  const norm = g.attributes.normal;
  const vector = new THREE.Vector3();
  if (pos && norm && CLOTHING_INFLATE > 0) {
    for (let i = 0; i < pos.count; i += 1) {
      vector.set(norm.getX(i), norm.getY(i), norm.getZ(i)).normalize();
      pos.setXYZ(i, pos.getX(i) + vector.x * CLOTHING_INFLATE, pos.getY(i) + vector.y * CLOTHING_INFLATE, pos.getZ(i) + vector.z * CLOTHING_INFLATE);
    }
    pos.needsUpdate = true;
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }
  clothingInflatedGeometries[partName] = g;
  return g;
}

function buildClothingMaterial(texture) {
  const mat = new THREE.MeshPhongMaterial({
    map: texture,
    color: 0xffffff,
    specular: new THREE.Color(0.1, 0.1, 0.1),
    shininess: 8,
    transparent: true,
    alphaTest: 0.02,
    // Real depth testing + a small depth bias (same recipe main.js uses for
    // in-game clothing). The shell sits 0.012 studs outside the skin, and a
    // negative polygon offset beats the coincident skin depth so the clothing
    // still wins over the body — while the opaque head stays true to its own
    // depth and correctly reads on top of the shirt/pants at the neck. This
    // avoids the fragile transparent-draw-order hack that could push the head
    // behind the clothing.
    depthTest: true,
    depthWrite: false,
    side: THREE.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  return mat;
}

// Drape one shirt or pants item over a fresh clone of the default avatar using
// the exact per-part rig, transforms, and inflation the game uses (main.js
// applyClothingToRoot). Returns the standalone avatar group ready to render.
// The noob GLB's stock bind pose already stands the character upright, so the
// clone is used as loaded — no skeleton.pose()/Idle-clip pass, which would
// flatten it to a lying frame.

async function buildClothingAvatar(kind, textureUrl) {
  const [avatar, geometries] = await Promise.all([ensureDefaultAvatar(), ensureClothingGeometries()]);
  if (!avatar || !geometries) return null;
  clothingGeometries = geometries;

  const texture = textureUrl ? await loadTexture(textureUrl) : null;
  const group = cloneSkinnedSkeleton(avatar);
  group.updateMatrixWorld(true);
  // Use a neutral gray noob under the clothes instead of the GLB's default
  // skin texture, so the garment is the focus of the preview.
  group.traverse((o) => {
    if (!o.isMesh) return;
    const gray = new THREE.MeshPhongMaterial({ color: 0x999999, specular: 0x111111, shininess: 8 });
    o.material = Array.isArray(o.material) ? o.material.map(() => gray.clone()) : gray;
  });
  // The game scales the avatar to 5 studs tall before applying clothing (its rig
  // is authored in stud space), so match it here or the draped parts won't line
  // up with the body. scalePlayerToStuds uses 5/height on the sole skinned mesh.
  let meshBox = null;
  group.traverse((o) => { if (!meshBox && o.isMesh) meshBox = new THREE.Box3().setFromObject(o); });
  let avatarScale = 1;
  if (meshBox) {
    const h = meshBox.max.y - meshBox.min.y;
    if (Number.isFinite(h) && h > 0.01) avatarScale = 5 / h;
  }
  group.scale.set(avatarScale, avatarScale, avatarScale);
  group.position.set(0, 0, 0);
  group.rotation.set(0, 0, 0);
  group.updateMatrixWorld(true);

  const material = buildClothingMaterial(texture);
  const parts = kind === "shirt"
    ? ["Torso", "Left Arm", "Right Arm"]
    : kind === "pants"
      ? ["Torso", "Left Leg", "Right Leg"]
      : [];
  const transforms = kind === "shirt" ? CLOTHING_SHIRT_TRANSFORMS : CLOTHING_PANTS_TRANSFORMS;
  const head = findClothingHeadBone(group);

  for (const partName of parts) {
    const geom = inflatedClothingGeometry(partName);
    if (!geom) continue;
    const bone = findClothingAttachBone(group, CLOTHING_ATTACHMENTS[partName], head);
    if (!bone) continue;
    const t = transforms[partName] || { pos: [0, 0, 0] };
    const meshFlipZ = t.flip === true;
    const overlay = new THREE.Group();
    overlay.position.set(t.pos[0], t.pos[1], t.pos[2]);
    // Match the game's shirt transform exactly (main.js applyClothingToRoot):
    // the whole shirt part is yawed 180° in bone space so its front faces the
    // body's front, then the arms get an extra Z flip. Without this yaw the
    // shirt torso renders with its back toward the lens.
    if (kind === "shirt") overlay.rotation.y = Math.PI;
    const meshMesh = new THREE.Mesh(geom, material);
    if (meshFlipZ) meshMesh.rotation.z = Math.PI;
    meshMesh.renderOrder = kind === "shirt" ? 3 : 2;
    overlay.add(meshMesh);
    bone.add(overlay);
  }
  // The inflated shell can overlap the head at the neck, so the head must read
  // on top of the shirt/pants there. Instead of fighting draw order (which is
  // fragile and can push the head behind), buildClothingMaterial uses real
  // depth testing + polygonOffset (the same approach main.js uses in-game): the
  // opaque head wins wherever it is truly in front, and the clothing wins where
  // it covers the skin.
  group.updateMatrixWorld(true);
  return group;
}

// Same full-body camera framing as the in-game hat preview (main.js
// updateHatPreviewCamera): aim the optical axis at the avatar's bounding-sphere
// center and back off along the fixed view direction to fit it.
function frameClothingCamera(avatarGroup) {
  avatarGroup.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(avatarGroup);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  if (sphere) CLOTHING_CAM_FOCUS.copy(sphere.center);
  else CLOTHING_CAM_FOCUS.setFromMatrixPosition(avatarGroup.matrixWorld);
  const aspect = Math.max(0.1, camera.aspect || 1);
  const verticalFov = THREE.MathUtils.degToRad(CLOTHING_CAM_FOV);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect);
  const verticalDistance = sphere ? sphere.radius / Math.tan(verticalFov / 2) : 7.5;
  const horizontalDistance = sphere ? sphere.radius / Math.tan(horizontalFov / 2) : 7.5;
  const distance = THREE.MathUtils.clamp(
    Math.max(verticalDistance, horizontalDistance) * 1.12,
    CLOTHING_CAM_MIN_DIST,
    CLOTHING_CAM_MAX_DIST
  );
  camera.rotation.set(CLOTHING_CAM_PITCH, CLOTHING_CAM_YAW, CLOTHING_CAM_ROLL);
  camera.updateMatrixWorld(true);
  camera.getWorldDirection(CLOTHING_CAM_DIR);
  camera.position.copy(CLOTHING_CAM_FOCUS).addScaledVector(CLOTHING_CAM_DIR, -distance);
  camera.updateMatrixWorld(true);
}

// The standalone clothing bake reuses the hat camera (same renderer/scene), so
// it must re-target that camera rather than the editor's dedicated canvas. The
// hat camera starts with FOV 70 + YXZ, which matches; just swap to avatar framing.
async function bakeClothingThumb(item, img) {
  const key = `clothing:${renderKey(item)}:${item.texture || ""}`;
  if (inFlight.has(key)) return false;
  if (bakedThumbs.has(key)) {
    if (img) {
      applyThumbToMatchingCards(item, bakedThumbs.get(key), img);
      return true;
    }
  }
  inFlight.add(key);
  try {
    const saved = await readSavedThumb(key);
    if (saved) {
      bakedThumbs.set(key, saved);
      if (img?.isConnected) {
        applyThumbToMatchingCards(item, saved, img);
      }
      return true;
    }
    const kind = String(item.category || "").toLowerCase() === "pants" ? "pants" : "shirt";
    const textureUrl = isImage(item.texture) ? item.texture : null;
    const avatar = await buildClothingAvatar(kind, textureUrl);
    if (!avatar) return false;
    const url = await withRenderLock(() => {
      scene.add(avatar);
      const savedState = {
        pos: camera.position.clone(),
        rotation: camera.rotation.clone(),
        fov: camera.fov,
        aspect: camera.aspect,
      };
      try {
        camera.fov = CLOTHING_CAM_FOV;
        camera.updateProjectionMatrix();
        camera.aspect = 1;
        frameClothingCamera(avatar);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL("image/png");
      } finally {
        camera.aspect = savedState.aspect;
        camera.position.copy(savedState.pos);
        camera.rotation.copy(savedState.rotation);
        camera.fov = savedState.fov;
        camera.updateProjectionMatrix();
        scene.remove(avatar);
      }
    });

    bakedThumbs.set(key, url);
    void saveThumb(key, url);
    if (img?.isConnected) {
      applyThumbToMatchingCards(item, url, img);
      if (String(window.__webbloxActiveCatalogItemId || "") === String(item.item_id || "")) {
        const hero = window.__webbloxCatalogRoot?.querySelector(".webblox-detail-image img");
        if (hero) hero.src = url;
      }
    }
    return true;
  } catch (err) {
    console.warn("Clothing thumb failed", item.alt, "::", err && (err.stack || err.message || err));
    return false;
  } finally {
    inFlight.delete(key);
  }
}

renderer.domElement.style.display = "none";
document.body.appendChild(renderer.domElement);

// Render all hats: the 7 built-ins plus whatever players have uploaded, looked
// up by the exact item name that webblox-shop.js writes to the card <img alt>.
// Built-in hats carry their orientation in the table above; uploaded hats use a
// neutral forward-facing view.
const KNOWN_YAW = new Map(HATS.map((h) => [h.alt, h.yaw]));
const inFlight = new Set();
let thumbObserver = null;
const observingThumbs = new WeakSet();
const queuedThumbs = new WeakSet();
const thumbWorkQueue = [];
let thumbWorkActive = 0;
let thumbDrainScheduled = false;
const MAX_THUMB_LOADS = 3;

// Fetch a few visible models and textures concurrently. WebGL draws still pass
// through withRenderLock, so only the network/decode work runs in parallel.
function scheduleThumbDrain() {
  if (thumbDrainScheduled || thumbWorkActive >= MAX_THUMB_LOADS || !thumbWorkQueue.length) return;
  thumbDrainScheduled = true;
  const run = () => {
    thumbDrainScheduled = false;
    if (document.hidden) return;
    while (thumbWorkActive < MAX_THUMB_LOADS && thumbWorkQueue.length) {
      const { hat, img } = thumbWorkQueue.shift();
      if (!img?.isConnected || img.dataset.thumbReady === "1") continue;
      thumbWorkActive++;
      renderHat(hat, img)
        .catch(() => keepCatalogFallback(hat, img))
        .finally(() => {
          thumbWorkActive--;
          scheduleThumbDrain();
        });
    }
  };
  // Start on the next task so catalog layout/input can finish first, without
  // waiting for a browser idle slot before showing the first transparent bake.
  setTimeout(run, 0);
}

function queueThumb(hat, img) {
  if (!img || queuedThumbs.has(img) || img.dataset.thumbReady === "1") return;
  queuedThumbs.add(img);
  thumbWorkQueue.push({ hat, img });
  scheduleThumbDrain();
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) scheduleThumbDrain();
});

function buildRenderList(root) {
  const cards = [...root.querySelectorAll("li[data-server-item-id]")];
  if (!cards.length) return HATS.map((h) => ({ ...h, alt: h.alt }));
  return cards.map((card) => {
    const name = card.querySelector(".item-card-name")?.textContent?.trim() || card.querySelector("img")?.alt || "";
    const category = String(card.dataset.itemCategory || "").toLowerCase();
    const mesh = isObjMesh(card.dataset.meshUrl) ? card.dataset.meshUrl : "";
    const image = card.querySelector(".item-card-thumb-container img");
    return {
      alt: name,
      _card: card,
      item_id: card.dataset.serverItemId,
      category,
      mesh,
      texture: card.dataset.textureUrl || null,
      texture_url: card.dataset.textureUrl || null,
      thumbnail_url: image?.getAttribute("src") || "",
      yaw: KNOWN_YAW.get(name) || 0,
      _clothing: category === "shirt" || category === "pants",
      forceRender: Boolean(mesh && category !== "shirt" && category !== "pants"),
    };
  }).filter((item) => item.category !== "bundle");
}

function isImage(url) {
  return typeof url === "string" && (/\.(png|jpe?g|webp|gif)(\?|#|$)/i.test(url) || /\.websim\.com\//i.test(url));
}

function isObjMesh(url) {
  if (typeof url !== "string" || !url) return false;
  try { return new URL(url, location.href).pathname.toLowerCase().endsWith(".obj"); }
  catch { return /\.obj(?:\?|#|$)/i.test(url); }
}

function renderAll(root = window.__webbloxCatalogRoot || document) {
  const list = buildRenderList(root);
  if (typeof IntersectionObserver !== "undefined" && !thumbObserver) {
    thumbObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const img = entry.target;
        thumbObserver.unobserve(img);
        const job = img.__webbloxThumbJob;
        if (job) queueThumb(job.hat, img);
      }
    }, { rootMargin: "240px 0px", threshold: 0.01 });
  }
  for (const hat of list) {
    const card = hat._card || (hat.item_id ? root.querySelector(`[data-server-item-id="${CSS.escape(String(hat.item_id))}"]`) : null);
    const img = card?.querySelector(".item-card-thumb-container img") || root.querySelector(`img[alt="${CSS.escape(hat.alt)}"]`);
    if (!img || img.dataset.thumbReady === "1" || observingThumbs.has(img)) continue;
    if (thumbObserver) {
      observingThumbs.add(img);
      img.__webbloxThumbJob = { hat, img };
      thumbObserver.observe(img);
    } else {
      // Old browsers: bake the first screen first; scrolling will trigger the
      // catalog-ready event as the grid grows.
      const index = list.indexOf(hat);
      if (index < 12) queueThumb(hat, img);
    }
  }
}

// The catalog grid is in a Shadow DOM. The bridge calls this after creating
// or replacing cards, which lets every item's 3D preview target the right img.
window.__webbloxRenderCatalogThumbs = renderAll;
window.addEventListener("webblox:catalog-ready", (event) => renderAll(event.detail));
