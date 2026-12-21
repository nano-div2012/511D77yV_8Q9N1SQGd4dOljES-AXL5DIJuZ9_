(() => {
  const body = document.body;
  let hasIndexShellParent = false;
  if (window.parent !== window) {
    try {
      hasIndexShellParent = Boolean(window.parent.document.getElementById("game-frame"));
    } catch {
      // A cross-origin host cannot provide the project's persistent game frame.
    }
  }
  if (!hasIndexShellParent) {
    const shellUrl = new URL("/index.html", window.location.href);
    shellUrl.searchParams.set("view", "discover");
    window.location.replace(shellUrl.href);
    return;
  }

  body.classList.add("home-page", "games-webblox-page");

  // This page is normally embedded inside the home shell (index.html) rather
  // than being visited as a standalone tab. When embedded, the game must be
  // joined through the parent, exactly like Home's own card: the parent owns
  // the real game frame that connects to websim. Building another self-hosted
  // game frame here would nest two iframes deep and break the join/disconnect.
  const isEmbedded = window.top !== window;
  const parentHost = isEmbedded ? window.parent : null;

  // Keep the captured navbar present, but make its unavailable destinations
  // behave exactly like the matching home page.
  // Only process the real top navigation. The mobile sidebar is injected
  // inside the navbar wrapper too, but its Home item must stay active and
  // must keep the same state as Home's sidebar.
  document.querySelectorAll(".navbar-wrapper-main nav a, .footer-0-2-75 a").forEach((link) => {
    if (link.textContent.trim() === "Discover") {
      link.href = "/games-webblox.html";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
      return;
    }
    if (link.textContent.trim() === "Avatar Shop") {
      link.href = "/webblox-catalog.html";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
      return;
    }
    if (link.textContent.trim() === "Create") {
      link.href = "/creator-dashboard.html";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
      return;
    }
    if (link.matches(".websim-user-chip, .websim-tix-chip a, .notification-navbar-control a")
      || link.querySelector(".icon-nav-robux, .icon-nav-tix, .icon-nav-settings, .icon-nav-notification-stream")) {
      link.classList.remove("home-disabled-link");
      link.classList.add("websim-nav-enabled");
      return;
    }
    if (link.hasAttribute("href")) {
      link.classList.remove("home-disabled-link");
      return;
    }
    link.classList.add("home-disabled-link");
  });

  const footerMessage = document.querySelector(".footer-0-2-75 .disclaimer-0-2-80 p");
  if (footerMessage) footerMessage.textContent = "THANK YOU SO MUCH FOR PLAYING WEBBLOX";

  document.querySelectorAll(".robuxText-0-2-102, .robuxText-0-2-106").forEach((element) => {
    // Leave the static HTML "Loading" placeholder; webbux.js fills the real value.
  });
  document.querySelectorAll(".linkContainerCol-0-2-101 p[title], .linkContainerCol-0-2-105 p[title]").forEach((element) => {
    if (element.querySelector(".icon-nav-robux")) element.title = "0";
  });

  // Baseplate cards: never intercept the click. The captured markup already
  // points each card at uploads/gametemplate.html, which is the same details
  // document used everywhere else. Interfering with it (preventDefault /
  // change href / postMessage) is what made the card "do nothing" when the
  // page had loaded its JS. Just keep the native link and its target intact,
  // and make sure nothing can render it disabled.
  document.querySelectorAll("a.gameCard-0-2-136").forEach((link) => {
    link.classList.remove("home-disabled-link", "webblox-disabled");
    link.removeAttribute("tabindex");
    link.removeAttribute("aria-disabled");
    const img = link.querySelector("img.img-0-2-133");
    if (img) {
      img.src = "/uploads/image-19.png";
      img.alt = "Baseplate";
      img.removeAttribute("data-savepage-src");
    }
  });
  const cacheKey = "webblox.community-games.v2";
  const baseCard = document.querySelector("a.gameCard-0-2-122");
  const firstGamesShelf = document.querySelector(".gamesContainer-0-2-48");
  const shelfHosts = [...document.querySelectorAll(".gamesContainer-0-2-48 > .col-12 > .row > .col-12")];
  const section = document.createElement("div");
  section.id = "studio-published-games";
  section.className = "col-12 studio-published-games";
  section.innerHTML = '<div class="row"><div class="col-12"><h3 class="title-0-2-52 title-d3-0-2-105" style="font-weight:700">Community Games</h3><div class="rowContainer-0-2-53"><div class="pagerButton-0-2-56 pagerButton-d4-0-2-106 pagerLeft-0-2-57 pagerDisabled-0-2-59 pagerDisabled-d5-0-2-107" role="button" tabindex="-1" aria-label="Previous community games" aria-disabled="true"><span class="generic generic-games-carousel-left"></span></div><div class="gameRow-0-2-54 studio-discover-community-track" aria-label="Community games" aria-roledescription="carousel"></div><div class="pagerButton-0-2-56 pagerButton-d4-0-2-106 pagerRight-0-2-58 pagerDisabled-0-2-59 pagerDisabled-d5-0-2-107" role="button" tabindex="-1" aria-label="Next community games" aria-disabled="true"><span class="generic generic-games-carousel-right"></span></div></div></div></div>';
  const grid = section.querySelector(".studio-discover-community-track");
  const previous = section.querySelector(".pagerLeft-0-2-57");
  const next = section.querySelector(".pagerRight-0-2-58");
  const updateCarousel = () => {
    if (!grid) return;
    const previousDisabled = grid.scrollLeft <= 1;
    const nextDisabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 1;
    for (const [arrow, disabled] of [[previous, previousDisabled], [next, nextDisabled]]) {
      arrow.setAttribute("aria-disabled", String(disabled));
      arrow.setAttribute("tabindex", disabled ? "-1" : "0");
      arrow.classList.toggle("pagerDisabled-0-2-59", disabled);
      arrow.classList.toggle("pagerDisabled-d5-0-2-107", disabled);
    }
  };
  const moveCarousel = (arrow, direction) => {
    if (arrow.getAttribute("aria-disabled") === "true") return;
    grid.scrollBy({ left: direction * Math.max(1, grid.clientWidth - 34), behavior: "smooth" });
  };
  previous.addEventListener("click", () => moveCarousel(previous, -1));
  next.addEventListener("click", () => moveCarousel(next, 1));
  for (const [arrow, direction] of [[previous, -1], [next, 1]]) {
    arrow.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      moveCarousel(arrow, direction);
    });
  }
  grid.addEventListener("scroll", updateCarousel, { passive: true });
  if (firstGamesShelf?.parentElement) firstGamesShelf.parentElement.before(section);
  else (document.querySelector("footer") || document.body).before(section);

  const createCard = (game) => {
    const card = baseCard?.cloneNode(true) || document.createElement("a");
    card.classList.add("studio-community-card");
    card.href = game.builtIn
      ? "uploads/gametemplate.html"
      : `/uploads/gametemplate.html?studioPlace=${encodeURIComponent(game.id)}`;
    card.removeAttribute("target");
    card.removeAttribute("aria-disabled");
    card.setAttribute("aria-label", game.name || "Untitled experience");
    card.style.cssText = "display:block;position:relative;color:inherit;text-decoration:none";
    const title = card.querySelector(".label-0-2-114");
    if (title) title.textContent = game.name || "Untitled experience";
    const image = card.querySelector("img.img-0-2-119");
    if (image) {
      image.src = game.thumbnail || "/uploads/image-19.png";
      image.alt = game.name || "Game thumbnail";
      image.removeAttribute("data-savepage-src");
    }
    const stats = card.querySelectorAll(".infoItem-0-2-116 span:not(.icon)");
    if (stats[0]) stats[0].textContent = game.rating != null && Number.isFinite(Number(game.rating)) ? `${Number(game.rating)}%` : "--";
    if (stats[1]) stats[1].textContent = String(Math.max(0, Number(game.players) || 0));
    if (isEmbedded && !game.builtIn) {
      card.addEventListener("click", (event) => {
        event.preventDefault();
        parentHost?.postMessage({ type: "webblox:open-studio-place", studioPlace: game.id }, "*");
      });
    }
    const container = document.createElement("div");
    container.className = "gameCard-0-2-55 gameCardContainer-0-2-123";
    container.dataset.gameId = game.id;
    container.append(card);
    return container;
  };

  const renderShelf = (host, games) => {
    const track = host.querySelector(".gameRow-0-2-54");
    if (!track) return;
    const scrollLeft = track.scrollLeft;
    track.replaceChildren(...games.slice(0, 24).map(createCard));
    track.scrollLeft = Math.min(scrollLeft, Math.max(0, track.scrollWidth - track.clientWidth));
    const left = host.querySelector(".pagerLeft-0-2-57");
    const right = host.querySelector(".pagerRight-0-2-58");
    const update = () => {
      const leftDisabled = track.scrollLeft <= 1;
      const rightDisabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
      for (const [arrow, disabled] of [[left, leftDisabled], [right, rightDisabled]]) {
        if (!arrow) continue;
        arrow.setAttribute("aria-disabled", String(disabled));
        arrow.setAttribute("tabindex", disabled ? "-1" : "0");
        arrow.classList.toggle("pagerDisabled-0-2-59", disabled);
        for (const disabledClass of [...arrow.classList].filter(name => name.startsWith("pagerDisabled-d"))) {
          arrow.classList.toggle(disabledClass, disabled);
        }
      }
    };
    if (!track.dataset.carouselBound) {
      track.dataset.carouselBound = "true";
      track.addEventListener("scroll", update, { passive: true });
      const scroll = (direction) => {
        const arrow = direction < 0 ? left : right;
        if (!arrow || arrow.getAttribute("aria-disabled") === "true") return;
        track.scrollBy({ left: direction * Math.max(1, track.clientWidth - 34), behavior: "smooth" });
      };
      for (const [arrow, direction] of [[left, -1], [right, 1]]) {
        if (!arrow) continue;
        arrow.setAttribute("role", "button");
        arrow.setAttribute("aria-label", direction < 0 ? "Previous games" : "Next games");
        arrow.addEventListener("click", () => scroll(direction));
        arrow.addEventListener("keydown", event => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          scroll(direction);
        });
      }
    }
    requestAnimationFrame(update);
  };

  const updateDiscoverShelves = (places, baseplate) => {
    const allGames = [...places, ...(baseplate ? [baseplate] : [])];
    const totalVotes = game => (Number(game.likes) || 0) + (Number(game.dislikes) || 0);
    const popular = [...allGames].sort((a, b) =>
      (Number(b.players) || 0) - (Number(a.players) || 0)
      || totalVotes(b) - totalVotes(a)
      || (Number(b.rating) || 0) - (Number(a.rating) || 0)
    );
    const mostFavorited = [...allGames].sort((a, b) =>
      (Number(b.favorites) || 0) - (Number(a.favorites) || 0)
      || (Number(b.players) || 0) - (Number(a.players) || 0)
    );
    const recentlyUpdated = [...places].sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    const shelves = shelfHosts.map(host => ({ host, title: host.querySelector("h3")?.textContent.trim() }));
    for (const { host, title } of shelves) {
      if (title === "Popular") renderShelf(host, popular);
      else if (title === "Most Favorited") renderShelf(host, mostFavorited);
      else if (title === "Recently Updated") renderShelf(host, recentlyUpdated);
    }
  };

  const renderPlaces = (places) => {
    if (!places.length) {
      grid.textContent = "No community games yet.";
      updateCarousel();
      return;
    }
    grid.replaceChildren();
    for (const game of places.slice(0, 12)) {
      grid.append(createCard(game));
    }
    updateCarousel();
  };

  const syncCommunityGames = (places) => {
    const visiblePlaces = places.slice(0, 12);
    const currentIds = [...grid.children].map(card => card.dataset.gameId || card.querySelector("a")?.dataset.gameId || "");
    const nextIds = visiblePlaces.map(game => String(game.id));
    if (currentIds.length === nextIds.length && currentIds.every((id, index) => id === nextIds[index]) && (nextIds.length > 0 || !grid.textContent.trim())) {
      const byId = new Map(visiblePlaces.map(game => [String(game.id), game]));
      for (const card of grid.children) {
        const game = byId.get(card.dataset.gameId || card.querySelector("a")?.dataset.gameId || "");
        const values = card.querySelectorAll(".infoItem-0-2-116 span:not(.icon)");
        if (!game) continue;
        if (values[0]) values[0].textContent = game.rating != null ? `${Number(game.rating)}%` : "--";
        if (values[1]) values[1].textContent = String(Math.max(0, Number(game.players) || 0));
      }
      return;
    }
    renderPlaces(places);
  };

  let currentPlaces = [];
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) || "[]");
    if (Array.isArray(cached) && cached.length) {
      currentPlaces = cached;
      renderPlaces(currentPlaces);
    }
    else grid.textContent = "Loading community games…";
  } catch { grid.textContent = "Loading community games…"; }

  const refreshDiscoverGames = async () => {
    try {
      const response = await fetch("/api/discover-places?includeBaseplate=1", { cache: "no-store" });
      if (!response.ok) throw new Error(`Discover request failed (${response.status})`);
      const payload = await response.json();
      const places = Array.isArray(payload?.places) ? payload.places : [];
      if (places.length || !currentPlaces.length) currentPlaces = places;
      try { if (places.length) localStorage.setItem(cacheKey, JSON.stringify(places.slice(0, 12))); } catch {}
      syncCommunityGames(currentPlaces);
      updateDiscoverShelves(places, payload?.baseplate || null);
    } catch {
      if (!currentPlaces.length) grid.textContent = "Community games are unavailable right now.";
    }
  };
  void refreshDiscoverGames();
  window.setInterval(refreshDiscoverGames, 10000);

})();
