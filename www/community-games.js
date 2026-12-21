(() => {
  const host = document.querySelector(".mainBody-0-2-58") || document.querySelector(".main-0-2-45");
  if (!host) return;

  const CACHE_KEY = "webblox.community-games.v2";
  const baseCard = document.querySelector("a.gameCard-0-2-136");
  const section = document.createElement("section");
  section.id = "studio-community-games";
  section.style.cssText = "margin:28px 0;padding:0 10px;color:#393b3d;font-family:'HCo Gotham SSm','Helvetica Neue',Helvetica,Arial,'Lucida Grande',sans-serif";

  const heading = document.createElement("h2");
  heading.textContent = "Community Games";
  heading.style.cssText = "font-family:inherit;font-size:20px;font-weight:700;line-height:1.2;margin:0 0 14px";
  section.append(heading);

  const carousel = document.createElement("div");
  carousel.className = "rowContainer-0-2-118 studio-community-carousel";

  const previous = document.createElement("div");
  previous.className = "pagerButton-0-2-121 pagerButton-d1-0-2-126 pagerLeft-0-2-122 pagerDisabled-0-2-124 pagerDisabled-d2-0-2-127";
  previous.setAttribute("role", "button");
  previous.setAttribute("tabindex", "-1");
  previous.setAttribute("aria-label", "Previous community games");
  previous.setAttribute("aria-disabled", "true");
  previous.innerHTML = '<span class="generic generic-games-carousel-left"></span>';

  const viewport = document.createElement("div");
  viewport.className = "gameRow-0-2-119 studio-community-viewport";
  viewport.setAttribute("aria-label", "Community games");
  viewport.setAttribute("aria-roledescription", "carousel");

  const grid = document.createElement("div");
  grid.className = "studio-community-track";
  viewport.append(grid);

  const next = document.createElement("div");
  next.className = "pagerButton-0-2-121 pagerButton-d1-0-2-126 pagerRight-0-2-123 pagerDisabled-0-2-124 pagerDisabled-d2-0-2-127";
  next.setAttribute("role", "button");
  next.setAttribute("tabindex", "-1");
  next.setAttribute("aria-label", "Next community games");
  next.setAttribute("aria-disabled", "true");
  next.innerHTML = '<span class="generic generic-games-carousel-right"></span>';

  carousel.append(previous, viewport, next);
  section.append(carousel);
  host.append(section);

  let firstVisibleIndex = 0;
  const getCards = () => [...grid.children];
  const getPageSize = () => {
    const cardWidth = getCards()[0]?.getBoundingClientRect().width || 190;
    const visibleWidth = Math.max(0, viewport.clientWidth - 34);
    return Math.max(1, Math.floor((visibleWidth + 8) / (cardWidth + 8)));
  };
  const updateArrows = () => {
    const lastStart = Math.max(0, getCards().length - getPageSize());
    firstVisibleIndex = Math.min(firstVisibleIndex, lastStart);
    const previousDisabled = firstVisibleIndex === 0;
    const nextDisabled = firstVisibleIndex >= lastStart;
    for (const [arrow, disabled] of [[previous, previousDisabled], [next, nextDisabled]]) {
      arrow.setAttribute("aria-disabled", String(disabled));
      arrow.setAttribute("tabindex", disabled ? "-1" : "0");
      arrow.classList.toggle("pagerDisabled-0-2-124", disabled);
      arrow.classList.toggle("pagerDisabled-d2-0-2-127", disabled);
    }
  };
  const movePage = (direction) => {
    const cards = getCards();
    const lastStart = Math.max(0, cards.length - getPageSize());
    firstVisibleIndex = Math.max(0, Math.min(lastStart, firstVisibleIndex + direction * getPageSize()));
    const target = cards[firstVisibleIndex];
    if (target) {
      const targetLeft = target.getBoundingClientRect().left - viewport.getBoundingClientRect().left + viewport.scrollLeft;
      viewport.scrollTo({ left: targetLeft, behavior: "smooth" });
    }
    updateArrows();
  };
  const activateArrow = (arrow, direction) => {
    if (arrow.getAttribute("aria-disabled") === "true") return;
    movePage(direction);
  };
  previous.addEventListener("click", () => activateArrow(previous, -1));
  next.addEventListener("click", () => activateArrow(next, 1));
  for (const [arrow, direction] of [[previous, -1], [next, 1]]) {
    arrow.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activateArrow(arrow, direction);
    });
  }
  window.addEventListener("resize", updateArrows);

  const renderPlaces = (places) => {
    if (!places.length) {
      grid.textContent = "No community games yet.";
      return;
    }
    grid.replaceChildren();
    firstVisibleIndex = 0;
    viewport.scrollLeft = 0;
    for (const game of places.slice(0, 12)) {
      const card = baseCard?.cloneNode(true) || document.createElement("a");
      card.classList.add("studio-community-card");
      card.href = `/index.html?studioPlace=${encodeURIComponent(game.id)}`;
      card.removeAttribute("target");
      card.removeAttribute("aria-disabled");
      card.setAttribute("aria-label", game.name || "Untitled experience");
      card.dataset.studioPlace = String(game.id);
      card.style.cssText = "display:block;position:relative;flex:0 0 182px;width:182px;color:inherit;text-decoration:none";

      const title = card.querySelector(".label-0-2-128");
      if (title) title.textContent = game.name || "Untitled experience";
      else {
        const label = document.createElement("p");
        label.className = "studio-community-card-title";
        label.textContent = game.name || "Untitled experience";
        card.append(label);
      }

      const image = card.querySelector("img.img-0-2-133");
      if (image) {
        image.src = game.thumbnail || "/uploads/image-19.png";
        image.alt = game.name || "Game thumbnail";
        image.removeAttribute("data-savepage-src");
      }

      let stats = card.querySelectorAll(".infoItem-0-2-130 span:not(.icon)");
      if (stats.length < 2) {
        const row = document.createElement("div");
        row.className = "infoRow-0-2-129 infoRow-d1-0-2-140";
        row.innerHTML = '<div class="infoItem-0-2-130"><span class="icon icon-rating-sm"></span><span>--</span></div><div class="infoItem-0-2-130"><span class="icon icon-currently-playing-sm"></span><span>0</span></div>';
        const cardBody = card.querySelector(".pe-2");
        if (cardBody) cardBody.append(row);
        else card.append(row);
        stats = card.querySelectorAll(".infoItem-0-2-130 span:not(.icon)");
      }
      const rating = stats[0];
      if (rating) {
        rating.textContent = game.rating != null && Number.isFinite(Number(game.rating)) ? `${Number(game.rating)}%` : "--";
      }
      if (stats[1]) stats[1].textContent = String(Math.max(0, Number(game.players) || 0));

      grid.append(card);
    }
    updateArrows();
  };

  let hasCachedPlaces = false;
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
    if (Array.isArray(cached) && cached.length) {
      hasCachedPlaces = true;
      renderPlaces(cached);
    }
    else grid.textContent = "Loading community games…";
  } catch { grid.textContent = "Loading community games…"; }

  fetch("/api/discover-places")
    .then((response) => {
      if (!response.ok) throw new Error(`Discover request failed (${response.status})`);
      return response.json();
    })
    .then((payload) => {
      const places = Array.isArray(payload?.places) ? payload.places : [];
      if (!places.length) {
        if (!hasCachedPlaces) renderPlaces([]);
        return;
      }
      hasCachedPlaces = true;
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(places.slice(0, 12))); } catch {}
      renderPlaces(places);
    })
    .catch(() => {
      if (!hasCachedPlaces) grid.textContent = "Community games are unavailable right now.";
    });

  const refreshPlayerCounts = async () => {
    try {
      const response = await fetch("/api/discover-places", { cache: "no-store" });
      if (!response.ok) return;
      const payload = await response.json();
      const placesById = new Map((payload.places || []).map(game => [String(game.id), game]));
      for (const card of getCards()) {
        const id = card.dataset.studioPlace;
        const game = placesById.get(id);
        if (!game) continue;
        const values = card.querySelectorAll(".infoItem-0-2-130 span:not(.icon)");
        if (values[0]) values[0].textContent = game.rating != null ? `${Number(game.rating)}%` : "--";
        if (values[1]) values[1].textContent = String(Math.max(0, Number(game.players) || 0));
      }
    } catch {}
  };
  window.setInterval(refreshPlayerCounts, 10000);
})();
