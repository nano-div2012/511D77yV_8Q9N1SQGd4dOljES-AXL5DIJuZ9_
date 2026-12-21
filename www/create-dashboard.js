const localPath = (id = "") => `/create.html${id ? `?place=${encodeURIComponent(id)}` : "?new=1"}`;
const localKey = (id) => `webblox.creator.experiences.v2.${id || "anonymous"}`;

async function getUser() {
  const apis = [window.websim];
  try { if (window.parent !== window) apis.push(window.parent.websim); } catch {}
  try { if (window.top !== window && window.top !== window.parent) apis.push(window.top.websim); } catch {}
  for (const api of apis) {
    if (typeof api?.getUser !== "function") continue;
    try {
      const user = await Promise.race([api.getUser(), new Promise((resolve) => setTimeout(() => resolve(null), 1800))]);
      if (user?.id || user?.username) return user;
    } catch {}
  }
  return null;
}

function mergePlaces(...groups) {
  const byId = new Map();
  for (const group of groups) for (const item of group) {
    if (!item?.id) continue;
    const id = String(item.id);
    byId.set(id, { ...(byId.get(id) || {}), ...item, id });
  }
  return [...byId.values()];
}

async function loadPlaces() {
  const user = await getUser();
  const localPlaces = [];
  for (const key of new Set([localKey(user?.id), localKey("anonymous")])) {
    try { const data = JSON.parse(localStorage.getItem(key) || "[]"); if (Array.isArray(data)) localPlaces.push(...data); } catch {}
  }
  if (user?.id) {
    try {
      const legacy = JSON.parse(localStorage.getItem("webblox.creator.experiences.v1") || "[]");
      if (Array.isArray(legacy)) localPlaces.push(...legacy.filter((item) => item.ownerId === user.id));
    } catch {}
  }
  let places = mergePlaces(localPlaces);
  if (user?.id) {
    try {
      const response = await Promise.race([
        fetch("/api/studio-places", { cache: "no-store", credentials: "same-origin" }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Request timeout")), 4000)),
      ]);
      if (response.ok) {
        const data = await response.json();
        const remote = Array.isArray(data.places) ? data.places : [];
        places = mergePlaces(places, remote);
        try { localStorage.setItem(localKey(user.id), JSON.stringify(places)); } catch {}
      }
    } catch {}
  }
  return { places, user };
}

function makeExperienceCard(template, project) {
  const shell = template.cloneNode(true);
  const link = shell.querySelector("a");
  link.href = localPath(project.id);
  link.removeAttribute("target");
  const thumb = shell.querySelector("img");
  if (thumb) { thumb.src = project.thumbnail || "data:image/png;base64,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"; thumb.alt = project.name || "Experience"; }
  const name = shell.querySelector(".jss601");
  if (name) name.textContent = project.name || "Untitled experience";
  const visibility = shell.querySelector(".jss604");
  if (visibility) visibility.textContent = project.visibility === "public" || project.published ? "Public" : "Private";
  const edit = shell.querySelector('[data-testid="edit-experience-button"]');
  edit?.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); location.href = localPath(project.id); });
  const options = shell.querySelector('[data-testid="experience-options-button"]');
  if (options) { options.disabled = true; options.setAttribute("aria-disabled", "true"); }
  return shell;
}

async function bindDashboard() {
  const sample = document.querySelector('[data-testid="item-card-testId"]')?.closest(".jss1040");
  const grid = sample?.parentElement;
  const template = sample?.cloneNode(true);
  if (grid && sample) {
    const loading = document.createElement("div");
    loading.className = "creator-empty-state";
    loading.textContent = "Loading your experiences…";
    grid.replaceChildren(loading);
  }
  document.querySelectorAll(".jss139, .jss134").forEach((label) => { label.textContent = "Websim"; });
  document.querySelectorAll("img.jss1013, img.jss472, img.jss111").forEach((image) => {
    image.src = "data:image/png;base64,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";
    image.alt = "Webblox";
    image.removeAttribute("data-savepage-src");
  });
  // The archived dashboard points this button to the old Octane site.
  // Route it back into this project before any asynchronous account loading.
  document.querySelectorAll("a").forEach((link) => {
    if (link.textContent.trim() !== "Back to Octane") return;
    link.href = "/home-webblox.html";
    link.removeAttribute("target");
    link.removeAttribute("aria-disabled");
    link.classList.remove("creator-external-disabled");
    link.textContent = "Back to Webblox";
  });

  const create = document.querySelector('[data-testid="create-experiences-button"]');
  if (create) { create.href = localPath(); create.removeAttribute("target"); }

  const openStudio = [...document.querySelectorAll("button")].find((button) => button.textContent.trim().toLowerCase() === "open studio");
  openStudio?.addEventListener("click", () => { location.href = localPath(); });
  document.querySelectorAll("a").forEach((link) => {
    if (["Discord", "Contact", "Privacy", "Downloads"].includes(link.textContent.trim())) {
      link.removeAttribute("href"); link.setAttribute("aria-disabled", "true"); link.classList.add("creator-external-disabled");
    }
  });

  // Bind the original dashboard controls immediately. Profile or storage
  // requests must never leave its buttons pointing at the archived Octane page.
  const { places, user } = await loadPlaces();
  if (user?.username) {
    const username = user.username;
    document.querySelectorAll(".jss139, .jss134").forEach((label) => {
      label.textContent = "@" + username;
      const profileLink = label.closest("a");
      if (profileLink) profileLink.href = `https://websim.com/@${encodeURIComponent(username)}`;
    });
    document.querySelectorAll("img.jss1013, img.jss472").forEach((image) => {
      image.src = `https://images.websim.com/avatar/${encodeURIComponent(username)}`;
      image.alt = username;
      image.removeAttribute("data-savepage-src");
    });
  }

  if (grid && template) {
    if (places.length) {
      grid.replaceChildren(...places.map((place) => makeExperienceCard(template, place)));
    } else {
      const empty = document.createElement("div");
      empty.className = sample.className;
      empty.innerHTML = '<div class="creator-empty-state">No Webblox experiences yet. Select “Create Experience” to open Studio.</div>';
      grid.replaceChildren(empty);
    }
  }

  // The captured Creator Dashboard contains links to Octane pages that do not
  // belong to this project. Keep those entries visible but inactive.
  document.querySelectorAll("a[href]").forEach((link) => {
    const href = link.getAttribute("href") || "";
    if (link.textContent.trim() === "Back to Octane") {
      link.href = "/home-webblox.html";
      link.removeAttribute("target");
      link.removeAttribute("aria-disabled");
      link.classList.remove("creator-external-disabled");
      link.textContent = "Back to Webblox";
      return;
    }
    let isOctaneLink = false;
    try { isOctaneLink = /(^|\.)octane\.wtf$/i.test(new URL(href, location.href).hostname); } catch {}
    if (isOctaneLink) {
      link.removeAttribute("href");
      link.removeAttribute("target");
      link.setAttribute("aria-disabled", "true");
      link.classList.add("creator-external-disabled");
      link.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); });
    }
  });
}

bindDashboard().catch((error) => console.error("Creator dashboard could not load", error));
