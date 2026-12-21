// Connects Studio-created experience details to the embedded game/runtime frame.
(() => {
  const id = new URLSearchParams(location.search).get("studioPlace");
  if (!id) return;
  window.addEventListener("DOMContentLoaded", async () => {
    const title = document.querySelector(".gameName-0-2-114");
    const creator = document.querySelector(".creatorName-0-2-117");
    const description = document.querySelector(".descriptionText-0-2-201");
    if (title) title.textContent = "Loading experience…";
    if (creator) {
      creator.textContent = "Loading creator…";
      creator.removeAttribute("href");
    }
    if (description) description.textContent = "";
    let payload = {};
    try {
      const request = await fetch("/api/studio-place?id=" + encodeURIComponent(id), { cache: "no-store" });
      payload = await request.json().catch(() => ({}));
      if (!request.ok || !payload.game) throw new Error("Game not found");
    } catch {
      if (title) title.textContent = "Experience unavailable";
      if (creator) creator.textContent = "Unknown creator";
      return;
    }
    const game = payload.game;
    if (title) {
      title.textContent = game.name || "Untitled experience";
      title.title = title.textContent;
    }
    document.title = game.name || "Untitled experience";
    if (creator) {
      creator.textContent = "@" + (game.username || "creator");
      creator.title = game.username || "creator";
      creator.href = "https://websim.com/@" + encodeURIComponent(game.username || "creator");
    }
    if (description) description.textContent = game.description || "";
    const thumbnail = document.querySelector("img[alt='Game Thumbnail']");
    if (thumbnail && game.thumbnail) {
      thumbnail.src = game.thumbnail;
      thumbnail.removeAttribute("data-savepage-src");
    }
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, options) => {
      const raw = typeof input === "string" ? input : input?.url || "";
      if (/^\/api\/(game-social|game-vote|game-favorite|game-votes|game-comments)(?:\/|\?|$)/.test(raw)) {
        const url = new URL(raw, location.href);
        if (!url.searchParams.has("game_id")) url.searchParams.set("game_id", id);
        input = url.pathname + url.search;
      }
      return nativeFetch(input, options);
    };
    window.parent?.postMessage({ type: "webblox:studio-details", game }, "*");
  });
})();
