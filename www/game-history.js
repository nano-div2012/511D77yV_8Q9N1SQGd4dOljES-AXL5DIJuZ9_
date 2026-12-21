(() => {
  const KEY = "webblox.continue-games.v1";
  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(value) ? value.filter((item) => item && item.id) : [];
    } catch { return []; }
  };

  function render() {
    const row = document.querySelector(".title-0-2-117.title-d0-0-2-125")?.parentElement?.querySelector(".gameRow-0-2-119");
    if (!row) return;
    const template = row.querySelector(".gameCardContainer-0-2-137");
    if (!template) return;
    const games = read();
    if (!games.length) return;
    row.replaceChildren(...games.map((game) => {
      const card = template.cloneNode(true);
      const link = card.querySelector("a.gameCard-0-2-136");
      const image = card.querySelector("img.img-0-2-133");
      const label = card.querySelector(".label-0-2-128");
      if (link) {
        link.href = game.studioPlace ? `#studioPlace=${encodeURIComponent(game.studioPlace)}` : "#baseplate";
        link.dataset.continueGameId = game.id;
        link.dataset.continueStudioPlace = game.studioPlace || "";
        link.dataset.continueName = game.name || "Baseplate";
      }
      if (image) {
        image.removeAttribute("data-savepage-src");
        image.src = game.thumbnail || "/uploads/image.png";
        image.alt = game.name || "Game";
      }
      if (label) label.textContent = game.name || "Baseplate";
      const counts = card.querySelectorAll(".infoItem-0-2-130 span:last-child");
      if (counts[0]) counts[0].textContent = "—";
      if (counts[1]) counts[1].textContent = "";
      return card;
    }));
    const controls = row.parentElement;
    const left = controls?.querySelector(".pagerLeft-0-2-122");
    const right = controls?.querySelector(".pagerRight-0-2-123");
    const disabled = (button, value) => {
      button?.classList.toggle("pagerDisabled-0-2-124", value);
      button?.classList.toggle("pagerDisabled-d2-0-2-127", value);
    };
    const update = () => {
      disabled(left, row.scrollLeft <= 1);
      disabled(right, row.scrollLeft + row.clientWidth >= row.scrollWidth - 1);
    };
    if (!row.dataset.continueArrowsBound) {
      row.dataset.continueArrowsBound = "true";
      left?.addEventListener("click", () => row.scrollBy({ left: -row.clientWidth, behavior: "smooth" }));
      right?.addEventListener("click", () => row.scrollBy({ left: row.clientWidth, behavior: "smooth" }));
      row.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
    }
    row.scrollLeft = 0;
    requestAnimationFrame(update);
  }

  function record(game) {
    const id = String(game?.id || game?.studioPlace || "baseplate");
    const list = read().filter((item) => String(item.id) !== id);
    list.unshift({
      id,
      studioPlace: String(game?.studioPlace || ""),
      name: String(game?.name || "Baseplate").slice(0, 100),
      thumbnail: String(game?.thumbnail || ""),
      playedAt: Date.now(),
    });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 20)));
    render();
  }

  window.WebbloxGameHistory = { record, render, list: read };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render, { once: true });
  else render();
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[data-continue-game-id]");
    if (!link) return;
    event.preventDefault();
    document.dispatchEvent(new CustomEvent("webblox:continue-game", { detail: {
      id: link.dataset.continueGameId,
      studioPlace: link.dataset.continueStudioPlace,
      name: link.dataset.continueName,
    }}));
  });
})();
