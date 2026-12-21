(() => {
  // Top "announcement" banner, editable only by the hardcore owner.
  // Everyone reads the server-stored text via /api/announcement; the owner
  // clicks the banner to open a panel where they pick new text and save it.
  const DEFAULT_TEXT = "We have a server now! Click me to join it.";
  const DISCORD_URL = "https://discord.gg/fksKkFvmgU";

  let me = null;
  let isHardcore = false;
  let lastText = null;

  function getLink(announcement) {
    let link = announcement.querySelector(".alertLink-0-2-40, .alertLink-d2-0-2-44");
    if (!link) {
      link = document.createElement("a");
      link.className = "alertLink-0-2-40 alertLink-d2-0-2-44";
      announcement.textContent = "";
      announcement.appendChild(link);
    }
    return link;
  }

  function applyAll(text) {
    lastText = text;
    document.querySelectorAll(".alertText-0-2-39").forEach((announcement) => {
      const link = getLink(announcement);
      if (link.href && !link.dataset.announceHref) link.dataset.announceHref = link.href;
      link.textContent = text;
      if (!link.dataset.announceBound) {
        link.dataset.announceBound = "1";
        link.target = "_blank";
        link.rel = "noopener";
        if (isHardcore) {
          link.href = "#";
          link.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); openEdit(); });
        } else {
          link.href = link.dataset.announceHref || DISCORD_URL;
        }
      } else if (!isHardcore && !link.href) {
        link.href = link.dataset.announceHref || DISCORD_URL;
      }
    });
  }

  async function loadText() {
    let text = DEFAULT_TEXT;
    try {
      const res = await fetch("/api/announcement");
      if (res.ok) {
        const json = await res.json();
        if (json && typeof json.text === "string" && json.text.trim()) text = json.text.trim();
      }
    } catch { /* keep default */ }
    applyAll(text);
  }

  function openEdit() {
    if (document.getElementById("announce-edit-modal")) return;
    const overlay = document.createElement("div");
    overlay.id = "announce-edit-modal";
    overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;";
    overlay.innerHTML = `
      <div style="background:#fff;border-radius:0;padding:22px 24px;width:360px;max-width:92vw;box-shadow:0 10px 40px rgba(0,0,0,0.35);color:#1a1a2e;text-align:center;">
        <h3 style="margin:0 0 10px;font-size:20px;font-weight:700;">Edit announcement</h3>
        <p style="margin:0 0 12px;color:#666;font-size:13px;">Choose the text shown on the banner. It changes on the server for everyone.</p>
        <textarea id="announce-edit-text" rows="3" maxlength="200" placeholder="Write the new announcement…"
          style="width:100%;box-sizing:border-box;padding:9px 12px;font-size:14px;border:1px solid #1a1a2e;border-radius:0;resize:vertical;margin-bottom:8px;color:#1a1a2e;font-family:inherit;"></textarea>
        <p id="announce-edit-status" style="margin:0 0 10px;font-size:12px;color:#e11;min-height:16px;"></p>
        <div style="display:flex;gap:8px;">
          <button id="announce-edit-cancel" style="flex:1;padding:10px;font-size:14px;font-weight:700;color:#1a1a2e;background:#e9ecef;border:none;border-radius:0;cursor:pointer;">Cancel</button>
          <button id="announce-edit-save" style="flex:1;padding:10px;font-size:14px;font-weight:700;color:#fff;background:#1a1a2e;border:none;border-radius:0;cursor:pointer;">Save</button>
        </div>
      </div>`;
    overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);

    const ta = overlay.querySelector("#announce-edit-text");
    const status = overlay.querySelector("#announce-edit-status");
    const save = overlay.querySelector("#announce-edit-save");
    overlay.querySelector("#announce-edit-cancel").addEventListener("click", () => overlay.remove());

    fetch("/api/announcement").then((r) => r.json()).then((j) => {
      if (j && typeof j.text === "string") ta.value = j.text;
    }).catch(() => { ta.value = DEFAULT_TEXT; });

    save.addEventListener("click", async () => {
      const text = ta.value.trim();
      if (!text) { status.textContent = "Text cannot be empty."; return; }
      status.textContent = "";
      save.disabled = true;
      try {
        const res = await fetch("/api/announcement", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text }),
        });
        const body = res.ok ? await res.json().catch(() => null) : null;
        if (!res.ok) {
          status.textContent = (body?.error) || "Could not save the announcement.";
          save.disabled = false;
          return;
        }
        lastText = null;
        applyAll(body.text);
        overlay.remove();
      } catch (err) {
        status.textContent = err?.message || "Could not save the announcement.";
        save.disabled = false;
      }
    });
  }

  async function resolveHardcore() {
    try {
      const role = await (await fetch("/api/catalog/who-am-i")).json();
      if (role && role.isOwner) return true;
    } catch { /* ignore */ }
    try {
      const user = await window.websim?.getUser?.();
      const name = String(user?.username || "").trim().toLowerCase();
      if (name === "hardcore") return true;
      const creator = await window.websim?.getCreatedBy?.();
      const ownerName = String(creator?.username || "").trim().toLowerCase();
      return ownerName !== "" && name === ownerName;
    } catch { return false; }
  }

  async function boot() {
    isHardcore = await resolveHardcore();
    await loadText();
    // The archived pages can re-parse and drop the banners; keep re-applying so
    // the server text (and the owner's edit trigger) always come back.
    setInterval(() => applyAll(lastText), 3000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else void boot();
})();