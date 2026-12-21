const STORE_PREFIX = "webblox.creator.experiences.v2.";
const grid = document.getElementById("creation-grid");
const status = document.getElementById("creation-status");
const account = document.getElementById("creator-account");
const avatar = document.getElementById("creator-avatar");

function readLocal(key) {
  try {
    const items = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(items) ? items : [];
  } catch { return []; }
}

function dateLabel(value) {
  if (!value) return "Saved locally";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Saved locally" : `Updated ${date.toLocaleDateString()}`;
}

function render(items) {
  grid.replaceChildren();
  if (!items.length) {
    status.hidden = true;
    const empty = document.createElement("div");
    empty.className = "creation-empty";
    empty.innerHTML = "<strong>No experiences found</strong>";
    grid.append(empty);
    return;
  }
  status.hidden = true;
  for (const item of items) {
    const link = document.createElement("a");
    link.className = "creation-card";
    link.href = `/create.html?place=${encodeURIComponent(item.id)}`;
    link.setAttribute("aria-label", `Open ${item.name || "Untitled experience"} in Studio`);
    const thumb = document.createElement("div");
    thumb.className = "creation-thumb";
    if (item.thumbnail) {
      const image = document.createElement("img");
      image.src = item.thumbnail;
      image.alt = "";
      image.loading = "lazy";
      image.onerror = () => { image.remove(); thumb.innerHTML = '<span class="creation-placeholder" aria-hidden="true">W</span>'; };
      thumb.append(image);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "creation-placeholder";
      placeholder.setAttribute("aria-hidden", "true");
      placeholder.textContent = "W";
      thumb.append(placeholder);
    }
    const info = document.createElement("div");
    info.className = "creation-card-info";
    const name = document.createElement("h3");
    name.className = "creation-name";
    name.textContent = item.name || "Untitled experience";
    name.title = name.textContent;
    const meta = document.createElement("div");
    meta.className = "creation-meta";
    const visibility = document.createElement("span");
    visibility.className = "creation-visibility";
    visibility.textContent = item.visibility === "public" || item.published ? "Public" : "Private";
    const updated = document.createElement("span");
    updated.textContent = dateLabel(item.updatedAt);
    meta.append(visibility, updated);
    info.append(name, meta);
    link.append(thumb, info);
    grid.append(link);
  }
}

async function loadCreations() {
  status.hidden = false;
  status.className = "creation-status";
  status.textContent = "Loading your creations…";
  grid.replaceChildren();
  let user = null;
  try { user = await window.websim?.getUser?.() || null; } catch {}
  const storeKey = STORE_PREFIX + (user?.id || "anonymous");
  let items = readLocal(storeKey);
  if (user?.id) {
    try {
      const response = await fetch("/api/studio-places", { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      const result = await response.json();
      const remote = Array.isArray(result.places) ? result.places : [];
      const ids = new Set(remote.map((item) => String(item.id)));
      items = [...remote, ...items.filter((item) => !ids.has(String(item.id)))];
      try { localStorage.setItem(storeKey, JSON.stringify(items)); } catch {}
    } catch (error) {
      console.warn("Could not refresh saved creations", error);
    }
    if (!items.length) {
      const legacy = readLocal("webblox.creator.experiences.v1");
      items = legacy.filter((item) => item.ownerId === user.id);
    }
  }
  items.sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
  if (user?.username) {
    account.textContent = `@${user.username}`;
    avatar.href = `https://websim.com/@${encodeURIComponent(user.username)}`;
    avatar.setAttribute("aria-label", `@${user.username}`);
    const image = document.createElement("img");
    image.src = `https://images.websim.com/avatar/${encodeURIComponent(user.username)}`;
    image.alt = "";
    image.onerror = () => image.remove();
    avatar.replaceChildren(image);
  } else {
    account.textContent = "My Creations";
    avatar.replaceChildren(document.createTextNode("W"));
  }
  render(items);
}

document.getElementById("refresh-creations").addEventListener("click", loadCreations);
loadCreations().catch((error) => {
  console.error("Could not load your creations", error);
  status.hidden = false;
  status.className = "creation-status creation-error";
  status.replaceChildren(document.createTextNode("Could not load your creations."));
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "Try again";
  retry.addEventListener("click", loadCreations);
  status.append(retry);
});
