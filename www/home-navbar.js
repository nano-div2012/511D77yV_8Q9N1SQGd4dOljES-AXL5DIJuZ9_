(() => {
  const SIDEBAR_CLASS = "home-mobile-sidebar";
  const NAV_SELECTOR = ".navbar-wrapper-main nav";

  const normalizeAnnouncement = (doc) => {
    doc.querySelectorAll(".alertText-0-2-39").forEach((announcement) => {
    let link = announcement.querySelector(".alertLink-0-2-40, .alertLink-d2-0-2-44");
    if (!link) {
      link = document.createElement("a");
      link.className = "alertLink-0-2-40 alertLink-d2-0-2-44";
      announcement.textContent = "";
      announcement.appendChild(link);
    }
    link.target = "_blank";
    link.rel = "noopener";
  });
  };

  const activateDiscover = (doc) => {
    doc.querySelectorAll(".navbar-wrapper-main a").forEach((link) => {
      if (link.textContent.trim() !== "Discover") return;
      link.href = "/games-webblox.html";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
      link.setAttribute("aria-label", "Discover");
    });
  };

  const activateAvatarShop = (doc) => {
    doc.querySelectorAll(".navbar-wrapper-main a").forEach((link) => {
      if (link.textContent.trim() !== "Avatar Shop") return;
      link.href = "/webblox-catalog.html";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
      link.classList.add("websim-nav-enabled");
      link.setAttribute("aria-label", "Avatar Shop");
      if (link.dataset.webbloxAvatarShopBound) return;

      const win = doc.defaultView;
      let parentOwnsGameShell = false;
      try {
        parentOwnsGameShell = win !== win.parent
          && Boolean(win.parent.document.getElementById("game-frame"))
          && Boolean(win.parent.document.getElementById("game-details-frame"));
      } catch {}

      const shellOwnsGame = doc === document
        && Boolean(doc.getElementById("game-frame"))
        && Boolean(doc.getElementById("game-details-frame"));
      if (!parentOwnsGameShell && !shellOwnsGame) return;

      link.dataset.webbloxAvatarShopBound = "true";
      link.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (shellOwnsGame) {
          const detailsFrame = doc.getElementById("game-details-frame");
          const gameFrame = doc.getElementById("game-frame");
          const page = doc.body;
          if (detailsFrame) {
            // Recreate the shop document on every explicit click so an earlier
            // failed iframe mount cannot leave the user stuck on its loader.
            detailsFrame.setAttribute("src", "/webblox-catalog.html");
            detailsFrame.setAttribute("aria-hidden", "false");
          }
          gameFrame?.setAttribute("aria-hidden", "true");
          page.classList.add("game-open");
          page.classList.remove("game-playing");
          return;
        }
        win.parent.postMessage({ type: "webblox:open-avatar-shop" }, "*");
      });
    });
  };

  const activateSidebarAvatar = (doc, sidebar) => {
    const link = [...sidebar.querySelectorAll("a")].find((item) => item.textContent.trim() === "Avatar");
    if (!link) return;
    link.href = "/avatar-editor.html";
    link.classList.remove("home-disabled-link");
    link.setAttribute("aria-label", "Avatar");
    if (link.dataset.webbloxAvatarBound) return;
    link.dataset.webbloxAvatarBound = "true";
    const win = doc.defaultView;
    link.addEventListener("click", (event) => {
      let owner = doc;
      if (doc !== document) {
        try { owner = win.parent.document; } catch { owner = null; }
      }
      const detailsFrame = owner?.getElementById("game-details-frame");
      if (!detailsFrame) return;
      event.preventDefault();
      event.stopPropagation();
      detailsFrame.src = "/avatar-editor.html";
      detailsFrame.setAttribute("aria-hidden", "false");
      owner.getElementById("game-frame")?.setAttribute("aria-hidden", "true");
      owner.body.classList.add("game-open");
      owner.body.classList.remove("game-playing");
    });
  };

  const activateCreate = (doc) => {
    const win = doc.defaultView;
    const isCreationsPage = (() => { try { return win.location.pathname.endsWith("/creations.html"); } catch { return false; } })();
    const shellOwnsGame = doc === document
      && Boolean(doc.getElementById("game-frame"))
      && Boolean(doc.getElementById("game-details-frame"));
    doc.querySelectorAll(".navbar-wrapper-main a").forEach((link) => {
      if (link.textContent.trim() !== "Create") return;
      link.href = "/creator-dashboard.html";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
      link.classList.add("websim-nav-enabled");
      link.setAttribute("aria-label", "Create");
      let embeddedInHomeShell = false;
      try {
        embeddedInHomeShell = win !== win.parent
          && (win.parent.location.pathname === "/" || /\/index\.html$/.test(win.parent.location.pathname));
      } catch {}
      if (!isCreationsPage && (embeddedInHomeShell || shellOwnsGame) && !link.dataset.webbloxCreateBound) {
        link.dataset.webbloxCreateBound = "true";
        link.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          if (shellOwnsGame) {
            const detailsFrame = doc.getElementById("game-details-frame");
            const gameFrame = doc.getElementById("game-frame");
            if (detailsFrame) {
              detailsFrame.setAttribute("src", "/creator-dashboard.html");
              detailsFrame.setAttribute("aria-hidden", "false");
            }
            gameFrame?.setAttribute("aria-hidden", "true");
            doc.body.classList.add("game-open");
            doc.body.classList.remove("game-playing");
            return;
          }
          win.parent.postMessage({ type: "webblox:open-create" }, "*");
        });
      }
    });
  };

  const normalizeBaseplateIcon = (doc) => {
    // Home was captured with the old placeholder image, while Discover uses
    // the actual Baseplate icon. Keep both cards backed by the same asset so
    // the game context and the visible thumbnail cannot diverge.
    doc.querySelectorAll(
      ".gameCard-0-2-136 img.img-0-2-133, .gameCard-0-2-122[aria-label='Baseplate'] img.img-0-2-119"
    ).forEach((image) => {
      image.src = "/uploads/image-19.png";
      image.alt = "Baseplate";
      image.removeAttribute("data-savepage-src");
    });
  };

  let baseplateRating = "--";
  let baseplateRatingLoaded = false;
  let baseplateRatingRequest = null;
  const updateBaseplateStats = (doc, playerCount) => {
    doc.querySelectorAll(
      ".gameCard-0-2-136[href='#baseplate'], .gameCard-0-2-122[aria-label='Baseplate']"
    ).forEach((card) => {
      const infoItems = card.querySelectorAll(".infoItem-0-2-130, .infoItem-0-2-116");
      const rating = infoItems[0]?.querySelector("span:last-child");
      const players = infoItems[1]?.querySelector("span:last-child");
      if (rating) rating.textContent = baseplateRating;
      if (players) players.textContent = String(playerCount);
    });
    if (!baseplateRatingLoaded && !baseplateRatingRequest) {
      baseplateRatingRequest = fetch("/api/game-social?game_id=baseplate", { cache: "no-store" })
        .then(response => {
          if (!response.ok) throw new Error("Baseplate rating unavailable");
          return response.json();
        })
        .then(social => {
          const likes = Math.max(0, Number(social.likes) || 0);
          const dislikes = Math.max(0, Number(social.dislikes) || 0);
          const totalVotes = likes + dislikes;
          baseplateRating = totalVotes ? Math.round((likes / totalVotes) * 100) + "%" : "--";
        })
        .catch(() => {})
        .finally(() => {
          baseplateRatingLoaded = true;
          baseplateRatingRequest = null;
          updateBaseplateStats(document, currentPlayerCount);
          const detailsFrame = document.getElementById("game-details-frame");
          if (detailsFrame?.contentDocument) updateBaseplateStats(detailsFrame.contentDocument, currentPlayerCount);
        });
    }
  };

  const updateRobux = (doc, amount) => {
    doc.querySelectorAll(".robuxText-0-2-106, .robuxText-0-2-102, .robuxText-0-2-121").forEach((element) => {
      element.title = String(amount);
      const value = element.querySelector("span");
      if (value) value.textContent = String(amount);
    });
    doc.querySelectorAll(".linkContainerCol-0-2-105 p[title], .linkContainerCol-0-2-101 p[title], .linkContainerCol-0-2-120 p[title]").forEach((element) => {
      if (element.querySelector(".icon-nav-robux")) element.title = String(amount);
    });
    doc.querySelectorAll(".websim-robux-balance-label").forEach((element) => {
      element.textContent = `${amount} Robux`;
    });
  };

  const ensureEconomyDropdown = (doc, host, triggers, kind) => {
    if (!host || host.querySelector(`.websim-${kind}-popover`)) return;
    const menu = doc.createElement("div");
    menu.className = `websim-currency-popover websim-${kind}-popover`;
    menu.hidden = true;
    if (kind === "tix") {
      menu.innerHTML = '<ul class="currency-popover-menu"><li><a class="currency-balance-label" href="#tix">0&nbsp;Tix</a></li><li><a href="/buy-robux.html">Trade Currency</a></li></ul>';
    } else {
      menu.innerHTML = '<ul class="currency-popover-menu"><li><a class="websim-robux-balance-label" href="/buy-robux.html">0 Robux</a></li><li><a href="/buy-robux.html">Buy Webbux</a></li></ul>';
    }
    host.appendChild(menu);
    const close = () => {
      menu.hidden = true;
      triggers.forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
    };
    triggers.forEach((trigger) => {
      trigger.dataset.currencyDropdownBound = "true";
      trigger.setAttribute("aria-haspopup", "true");
      trigger.setAttribute("aria-expanded", "false");
      trigger.addEventListener("click", (event) => {
        if (menu.contains(event.target)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const open = menu.hidden;
        doc.querySelectorAll(".websim-currency-popover").forEach((other) => { other.hidden = true; });
        doc.querySelectorAll("[data-currency-dropdown-bound]").forEach((other) => other.setAttribute("aria-expanded", "false"));
        menu.hidden = !open;
        triggers.forEach((item) => item.setAttribute("aria-expanded", String(open)));
      });
    });
    menu.addEventListener("click", (event) => {
      close();
    });
    doc.addEventListener("pointerdown", (event) => {
      if (host.contains(event.target) || triggers.some((trigger) => trigger.contains(event.target))) return;
      close();
    });
  };

  const ensureRightNavbar = (doc) => {
    const group = doc.querySelector('[class*="linkContainerCol"]');
    const row = group?.querySelector('[class*="linkContainer"]');
    if (!row) return;
    group.style.maxWidth = "none";
    group.style.width = "auto";
    if (!doc.getElementById("websim-navbar-reference-style")) {
      const stylesheet = doc.createElement("link");
      stylesheet.id = "websim-navbar-reference-style";
      stylesheet.rel = "stylesheet";
      stylesheet.href = "/home-navbar.css";
      doc.head.appendChild(stylesheet);
    }
    row.classList.add("websim-navbar-right");
    if (!row.querySelector(".websim-user-chip")) {
      const chip = doc.createElement("a");
      chip.className = "websim-user-chip";
      chip.innerHTML = '<img class="websim-user-avatar" alt=""><span class="websim-user-prefix"></span><span class="websim-user-name">Websim</span><span class="websim-user-age">13+</span>';
      row.insertBefore(chip, row.firstChild);
    }
    if (!row.querySelector(".websim-tix-chip")) {
      const tix = doc.createElement("p");
      tix.className = "websim-tix-chip";
      tix.title = "Tix";
      tix.innerHTML = '<a href="#tix" aria-label="Tix" title="Tix"><span class="icon-nav-tix" aria-hidden="true"></span><span class="websim-tix-amount">0</span></a>';
      const settings = row.querySelector("[id^=\"nav-settings\"], .settingsIcon-0-2-118, .settingsIcon-0-2-103");
      const settingsItem = settings?.closest("p, li") || null;
      if (settingsItem?.parentNode) settingsItem.after(tix);
      else row.appendChild(tix);
    }
    if (!row.querySelector(".notification-navbar-control")) {
      const notification = doc.createElement("p");
      notification.className = "notification-navbar-control";
      notification.title = "Notifications";
      notification.innerHTML = '<a href="#notifications" aria-label="Notifications" title="Notifications"><span class="icon-nav-notification-stream" id="nav-notifications" aria-hidden="true"></span></a>';
      row.appendChild(notification);
    }
    if (!row.querySelector(".navbar-mobile-search-toggle")) {
      const searchToggle = doc.createElement("p");
      searchToggle.className = "navbar-mobile-search-toggle";
      searchToggle.innerHTML = '<a href="#search" aria-label="Search" aria-expanded="false"><span class="icon-nav-search" aria-hidden="true"></span></a>';
      row.insertBefore(searchToggle, row.children[1] || null);
    }
    const searchToggleLink = row.querySelector(".navbar-mobile-search-toggle a");
    if (searchToggleLink && !searchToggleLink.dataset.mobileSearchBound) {
      searchToggleLink.dataset.mobileSearchBound = "true";
      searchToggleLink.addEventListener("click", (event) => {
        event.preventDefault();
        const search = wrapper.querySelector(".search-0-2-5");
        if (!search) return;
        const open = !search.classList.contains("mobile-search-shown");
        search.classList.toggle("mobile-search-shown", open);
        searchToggleLink.setAttribute("aria-expanded", String(open));
        if (open) search.querySelector("input")?.focus();
      });
    }
    row.querySelectorAll(".icon-nav-robux").forEach((icon) => {
      icon.setAttribute("aria-label", "Robux");
      icon.title = "Robux";
    });

    const profileItem = row.querySelector(".websim-user-chip");
    const settingsItem = row.querySelector("[id^=\"nav-settings\"], .settingsIcon-0-2-118, .settingsIcon-0-2-103")?.closest("p");
    const tixItem = row.querySelector(".websim-tix-chip");
    const robuxItem = row.querySelector(".icon-nav-robux")?.closest("p");
    const amountItem = row.querySelector(".robuxText-0-2-106, .robuxText-0-2-102, .robuxText-0-2-121");
    const notificationItem = row.querySelector(".notification-navbar-control");
    const settingsLink = settingsItem?.querySelector("a");
    if (settingsLink) {
      settingsLink.classList.remove("home-disabled-link");
      settingsLink.href = "/settings.html";
      settingsLink.setAttribute("aria-label", "Settings");
      settingsLink.title = "Settings";
      settingsLink.classList.add("websim-nav-enabled");
      ensureSettingsDropdown(doc, settingsLink);
    }
    profileItem?.classList.add("websim-nav-enabled");
    const robuxLink = robuxItem?.querySelector("a");
    if (robuxLink) {
      robuxLink.href = "/buy-robux.html";
      robuxLink.classList.remove("home-disabled-link");
      robuxLink.classList.add("websim-nav-enabled");
      robuxLink.removeAttribute("aria-disabled");
    }
    const notificationLink = notificationItem?.querySelector("a");
    const tixLink = tixItem?.querySelector("a");
    const robuxAmountLink = amountItem?.querySelector("a");
    [profileItem, robuxLink, robuxAmountLink, tixLink].filter(Boolean).forEach((link) => {
      link.classList.remove("home-disabled-link");
      link.classList.add("websim-nav-enabled");
      link.removeAttribute("aria-disabled");
    });
    ensureEconomyDropdown(doc, tixItem, [tixLink].filter(Boolean), "tix");
    // Keep each economy menu attached to the control group its arrow belongs to.
    // The legacy header positions the Robux popover under the notification slot.
    ensureEconomyDropdown(doc, notificationItem || amountItem, [robuxItem?.querySelector("a"), robuxAmountLink, amountItem].filter(Boolean), "robux");
    [notificationLink].filter(Boolean).forEach((link) => {
      link.classList.add("websim-nav-enabled");
      link.classList.remove("home-disabled-link");
      if (!link.dataset.navControlBound) {
        link.dataset.navControlBound = "true";
        link.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
        });
      }
    });
    // Match the requested order after the two swaps: notifications, Robux,
    // Tix, Settings. Robux's icon and balance stay adjacent.
    [profileItem, notificationItem, robuxItem, amountItem, tixItem, settingsItem]
      .filter(Boolean)
      .forEach((item) => row.appendChild(item));
  };

  const ensureNavbarControls = (doc, wrapper) => {
    const menuButton = wrapper.querySelector(".openSideNavMobile-0-2-15");
    if (menuButton && !menuButton.querySelector(".icon-nav-menu")) {
      const menuIcon = doc.createElement("span");
      menuIcon.className = "icon-nav-menu";
      menuIcon.setAttribute("aria-hidden", "true");
      menuButton.appendChild(menuIcon);
    }

    const search = wrapper.querySelector(".search-0-2-5");
    const input = search?.querySelector(".searchInput-0-2-29");
    const searchWrap = input?.closest(".wrapper-0-2-28");
    if (!input || !searchWrap) return;
    input.classList.add("input-field", "new-input-field");
    const existingButton = searchWrap.querySelector(".navbar-search-submit");
    if (existingButton) {
      const existingIcon = existingButton.querySelector(".icon-common-search-sm, .icon-nav-search");
      if (existingIcon) {
        existingIcon.classList.remove("icon-common-search-sm");
        existingIcon.classList.add("icon-nav-search");
      }
      ensureSearchDropdown(doc, search, input);
      return;
    }

    searchWrap.querySelectorAll(".icon-0-2-32, .icon-nav-search").forEach((icon) => icon.remove());
    const button = doc.createElement("button");
    button.className = "input-addon-btn navbar-search-submit";
    button.type = "button";
    button.setAttribute("aria-label", "Search");
    button.innerHTML = '<span class="icon-nav-search" aria-hidden="true"></span>';
    searchWrap.insertBefore(button, input);
    ensureSearchDropdown(doc, search, input);
  };

  const ensureSearchDropdown = (doc, search, input) => {
    if (!search || !input) return;
    let dropdown = search.querySelector(".websim-search-dropdown");
    if (!dropdown) {
      dropdown = doc.createElement("ul");
      dropdown.className = "dropdown-menu new-dropdown-menu websim-search-dropdown";
      dropdown.setAttribute("role", "menu");
      dropdown.hidden = true;
      search.appendChild(dropdown);
    }
    const hide = () => { dropdown.hidden = true; dropdown.classList.remove("open"); };
    const render = () => {
      const query = input.value.trim();
      if (!query) { hide(); dropdown.replaceChildren(); return; }
      const encoded = encodeURIComponent(query);
      const options = [
        ["icon-menu-games-off", query, "in Experiences", `/games-webblox.html?keyword=${encoded}`],
        ["icon-menu-profile", query, "in People", `https://websim.com/search/users?keyword=${encoded}`],
        ["icon-menu-shop", query, "in Avatar Shop", `/webblox-catalog.html?CatalogContext=1&Keyword=${encoded}`],
        ["icon-menu-groups", query, "in Groups", `https://websim.com/search/groups?keyword=${encoded}`],
        ["icon-menu-library", query, "in Library", `/create.html?keyword=${encoded}`],
      ];
      dropdown.replaceChildren(...options.map(([icon, text, suffix, href], index) => {
        const li = doc.createElement("li");
        li.className = `navbar-search-option rbx-clickable-li${index === 0 ? " new-selected" : ""}`;
        const a = doc.createElement("a");
        a.className = "new-navbar-search-anchor";
        a.href = href;
        a.innerHTML = `<span class="${icon} navbar-list-option-icon"></span><span class="navbar-list-option-text"></span><span class="navbar-list-option-suffix"></span>`;
        a.querySelector(".navbar-list-option-text").textContent = text;
        a.querySelector(".navbar-list-option-suffix").textContent = suffix;
        a.addEventListener("click", hide, { once: true });
        li.appendChild(a);
        return li;
      }));
      dropdown.hidden = false;
      dropdown.classList.add("open");
    };
    if (input.dataset.searchDropdownBound) return;
    input.dataset.searchDropdownBound = "true";
    input.addEventListener("input", render);
    input.addEventListener("focus", () => { if (input.value.trim()) render(); });
    input.addEventListener("keydown", (event) => { if (event.key === "Escape") hide(); });
    doc.addEventListener("pointerdown", (event) => { if (!search.contains(event.target)) hide(); });
    search.querySelector(".navbar-search-submit")?.addEventListener("click", render);
  };

  const ensureSettingsDropdown = (doc, settingsLink) => {
    if (!settingsLink || settingsLink.dataset.settingsDropdownBound) return;
    settingsLink.dataset.settingsDropdownBound = "true";
    const menu = doc.createElement("div");
    menu.className = "websim-settings-popover";
    menu.hidden = true;
    menu.innerHTML = '<ul id="settings-popover-menu" class="dropdown-menu"><li><a class="rbx-menu-item settings-page-link" href="/settings.html">Settings</a></li><li><a class="rbx-menu-item" href="https://octane.wtf/info/help?locale=">Help</a></li><li><a class="rbx-menu-item logout-menu-item" href="#">Logout</a></li></ul>';
    menu.querySelectorAll("#settings-popover-menu a:not(.settings-page-link)").forEach((item) => {
      item.setAttribute("aria-disabled", "true");
      item.setAttribute("tabindex", "-1");
    });
    settingsLink.parentElement?.appendChild(menu);
    settingsLink.setAttribute("aria-haspopup", "true");
    settingsLink.setAttribute("aria-expanded", "false");
    settingsLink.addEventListener("click", (event) => {
      event.preventDefault(); event.stopPropagation();
      const open = menu.hidden;
      menu.hidden = !open;
      settingsLink.setAttribute("aria-expanded", String(open));
    });
    menu.addEventListener("click", (event) => {
      const item = event.target.closest("#settings-popover-menu a");
      if (!item) return;
      event.preventDefault();
      event.stopPropagation();
      menu.hidden = true;
      settingsLink.setAttribute("aria-expanded", "false");
      if (item.classList.contains("settings-page-link")) {
        const win = doc.defaultView;
        const shellOwnsGame = doc === document
          && Boolean(doc.getElementById("game-frame"))
          && Boolean(doc.getElementById("game-details-frame"));
        let parentOwnsGameShell = false;
        try {
          parentOwnsGameShell = win !== win.parent
            && Boolean(win.parent.document.getElementById("game-frame"))
            && Boolean(win.parent.document.getElementById("game-details-frame"));
        } catch {}
        if (shellOwnsGame) {
          const detailsFrame = doc.getElementById("game-details-frame");
          const gameFrame = doc.getElementById("game-frame");
          if (detailsFrame) {
            detailsFrame.setAttribute("src", "/settings.html");
            detailsFrame.setAttribute("aria-hidden", "false");
          }
          gameFrame?.setAttribute("aria-hidden", "true");
          doc.body.classList.add("game-open");
          doc.body.classList.remove("game-playing");
        } else if (parentOwnsGameShell) {
          win.parent.postMessage({ type: "webblox:open-settings" }, "*");
        } else {
          win.location.assign("/settings.html");
        }
      }
    }, true);
    menu.addEventListener("click", (event) => {
      const anchor = event.target.closest("a");
      if (!anchor) return;
      menu.hidden = true;
      settingsLink.setAttribute("aria-expanded", "false");
    });
    doc.addEventListener("pointerdown", (event) => {
      if (settingsLink.parentElement?.contains(event.target)) return;
      menu.hidden = true;
      settingsLink.setAttribute("aria-expanded", "false");
    });
  };

  const setNavbarIdentity = (doc, username) => {
    const chip = doc.querySelector(".websim-user-chip");
    if (!chip) return;
    const name = String(username || "").trim();
    chip.href = name ? `https://websim.com/@${encodeURIComponent(name)}` : "https://websim.com";
    chip.setAttribute("aria-label", name ? `@${name} on Websim` : "Websim profile");
    const label = chip.querySelector(".websim-user-name");
    const prefix = chip.querySelector(".websim-user-prefix");
    if (prefix) prefix.textContent = name ? "@" : "";
    if (label) label.textContent = name || "Websim";
    const avatar = chip.querySelector(".websim-user-avatar");
    if (avatar) {
      avatar.src = name ? `https://images.websim.com/avatar/${encodeURIComponent(name)}` : "data:image/png;base64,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";
      avatar.alt = name || "Websim";
    }
  };

  const ensureHomeAdSlot = (doc) => {
    const row = doc.querySelector(".container-0-2-47 > .row");
    const mainBody = row?.querySelector(":scope > .mainBody-0-2-58");
    if (!row || !mainBody) return;

    const currentRails = [...row.querySelectorAll(":scope > .home-ad-column")];
    if (currentRails.length === 2) return;
    currentRails.forEach((rail) => rail.remove());

    const createAdColumn = () => {
      const column = doc.createElement("div");
      column.className = "d-none d-lg-flex col-2 adColumn-0-2-52 home-ad-column";
      column.setAttribute("aria-hidden", "true");
      column.innerHTML = '<div class="row"><div class="col-12"><div class="adWrapper-0-2-85 home-ad-placeholder" aria-hidden="true"></div></div></div>';
      return column;
    };

    // Match the original Home grid: one centered ad rail on each side of the
    // col-lg-8 content area. Both rails stay empty while preserving spacing.
    const leftRail = createAdColumn();
    const rightRail = createAdColumn();
    row.insertBefore(leftRail, mainBody);
    row.insertBefore(rightRail, mainBody.nextElementSibling);
  };

  // Top ad banner: an ad bar shown just below the announcement bar on every
  // page that carries one (Home, Discover, Catalog, and the game-details
  // frame). Inserted once per document.
  const ensureTopAd = (doc) => {
    if (!doc?.documentElement || doc.querySelector(".top-ad-banner")) return;
    // The Avatar Shop already contains the catalog's own ad from its source
    // HTML, so don't stack the generic Home banner above it.
    if (doc.location?.pathname?.endsWith("/webblox-catalog.html")) return;
    const announcement = doc.querySelector(".alertBg-0-2-38, .alertBg-d0-0-2-42");
    const main = doc.querySelector(".main-0-2-45");
    if (!announcement && !main) return;
    const banner = doc.createElement("div");
    banner.className = "top-ad-banner";
    // Inline styles guarantee the ad is always centered on X regardless of the
    // page's own stylesheet.
    banner.style.textAlign = "center";
    banner.style.display = "block";
    banner.innerHTML = '<img class="top-ad-img" src="uploads/image-28.png" alt="Advertisement" style="display:block;margin:0 auto;max-width:100%;width:728px;height:auto;" />';
    if (announcement && announcement.parentNode) announcement.after(banner);
    else if (main) main.parentNode.insertBefore(banner, main);
  };

  const sidebarCardMarkup = () => `
    <div class="card-0-2-89 card-d0-0-2-96">
      <a class="userRow-0-2-90 userRow-d1-0-2-97 sidebar-profile-link" href="https://websim.com/" target="_blank" rel="noopener"><span class="avatarWrap-0-2-91"><img class="sidebarAvatarImg-0-2-92" alt=""></span><span class="username-0-2-93 username-d2-0-2-98"></span></a>
      <div class="divider-0-2-94 divider-d3-0-2-99"></div>
      <a href="/home-webblox.html" class="link-0-2-163 link-d1-0-2-168">
        <div class="wrapper-0-2-162 hover-icon-nav-home"><p class="linkEntry-0-2-160"><span class="icon-nav-home"></span> <span class="name-0-2-161 name-d0-0-2-167">Home</span></p></div>
      </a>
      <a class="link-0-2-163 link-d4-0-2-171 home-disabled-link">
        <div class="wrapper-0-2-162 hover-icon-nav-profile"><p class="linkEntry-0-2-160"><span class="icon-nav-profile"></span> <span class="name-0-2-161 name-d3-0-2-170">Profile</span></p></div>
      </a>
      <a class="link-0-2-163 link-d7-0-2-174 home-disabled-link">
        <div class="wrapper-0-2-162 hover-icon-nav-message"><p class="linkEntry-0-2-160"><span class="icon-nav-message"></span> <span class="name-0-2-161 name-d6-0-2-173">Messages</span></p></div>
      </a>
      <a class="link-0-2-163 link-d10-0-2-177 home-disabled-link">
        <div class="wrapper-0-2-162 hover-icon-nav-friends"><p class="linkEntry-0-2-160"><span class="icon-nav-friends"></span> <span class="name-0-2-161 name-d9-0-2-176">Friends</span></p></div>
      </a>
      <a class="link-0-2-163 link-d13-0-2-180 home-disabled-link">
        <div class="wrapper-0-2-162 hover-icon-nav-charactercustomizer"><p class="linkEntry-0-2-160"><span class="icon-nav-charactercustomizer"></span> <span class="name-0-2-161 name-d12-0-2-179">Avatar</span></p></div>
      </a>
      <a class="link-0-2-163 link-d16-0-2-183 home-disabled-link">
        <div class="wrapper-0-2-162 hover-icon-nav-inventory"><p class="linkEntry-0-2-160"><span class="icon-nav-inventory"></span> <span class="name-0-2-161 name-d15-0-2-182">Inventory</span></p></div>
      </a>
      <a class="link-0-2-163 link-d19-0-2-186 home-disabled-link">
        <div class="wrapper-0-2-162 hover-icon-nav-trade"><p class="linkEntry-0-2-160"><span class="icon-nav-trade"></span> <span class="name-0-2-161 name-d18-0-2-185">Trade</span></p></div>
      </a>
      <a class="link-0-2-163 link-d22-0-2-189 home-disabled-link">
        <div class="wrapper-0-2-162 hover-icon-nav-group"><p class="linkEntry-0-2-160"><span class="icon-nav-group"></span> <span class="name-0-2-161 name-d21-0-2-188">Groups</span></p></div>
      </a>
      <a class="home-disabled-link promo-sidebar-link"><p class="upgradeNowButton-0-2-95 upgradeNowButton-d4-0-2-100">Promocodes</p></a>
    </div>`;

  const sidebarMarkup = () => `
    <div class="container-0-2-88 home-mobile-sidebar" hidden aria-hidden="true">${sidebarCardMarkup()}</div>`;

  const setUsername = (doc, username) => {
    setNavbarIdentity(doc, username);
    doc.querySelectorAll(`.${SIDEBAR_CLASS} .username-0-2-93`).forEach((element) => {
      element.textContent = username;
    });
    doc.querySelectorAll(`.${SIDEBAR_CLASS} .sidebar-profile-link`).forEach((link) => {
      link.href = username ? `https://websim.com/@${encodeURIComponent(username)}` : "https://websim.com/";
      const image = link.querySelector("img");
      if (image && username) {
        image.src = `https://images.websim.com/avatar/${encodeURIComponent(username)}`;
        image.alt = username;
      }
    });

    doc.querySelectorAll(".mainBody-0-2-58 .helloMessage-0-2-50 span").forEach((element) => {
      element.textContent = username;
    });

    doc.querySelectorAll(".mainBody-0-2-58 .profileSection-0-2-48 .headshotWrapper-0-2-49 img.image-0-2-87").forEach((image) => {
      image.alt = username;
      if (username) {
        image.src = `https://images.websim.com/avatar/${encodeURIComponent(username)}`;
        image.removeAttribute("data-savepage-src");
      }
    });
  };

  const normalizeHardcoreFriend = (doc) => {
    const entry = doc.querySelector(".friendRow-0-2-57 .friendEntry-0-2-109");
    if (!entry) return;
    const link = entry.querySelector("a");
    const name = entry.querySelector(".username-0-2-112");
    const image = entry.querySelector("img.image-0-2-87");
    if (link) {
      link.href = "https://websim.com/@hardcore";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
    }
    if (name) name.textContent = "hardcore";
    if (image) {
      image.src = "https://images.websim.com/avatar/hardcore";
      image.alt = "hardcore";
      image.removeAttribute("data-savepage-src");
    }
  };

  const updateSidebarPosition = (doc, nav) => {
    const bottom = Math.max(0, Math.ceil(nav.getBoundingClientRect().bottom));
    doc.documentElement.style.setProperty("--home-navbar-height", `${bottom}px`);
    doc.querySelectorAll(`.${SIDEBAR_CLASS}`).forEach((sidebar) => {
      sidebar.style.setProperty("top", `${bottom}px`, "important");
    });
  };

  const bindDocument = (doc) => {
    if (!doc?.documentElement) return;
    normalizeAnnouncement(doc);
    normalizeHardcoreFriend(doc);
    activateDiscover(doc);
    activateAvatarShop(doc);
    activateCreate(doc);
    normalizeBaseplateIcon(doc);
    ensureHomeAdSlot(doc);
    ensureTopAd(doc);
    const nav = doc.querySelector(NAV_SELECTOR);
    const wrapper = doc.querySelector(".navbar-wrapper-main");
    const menuButton = wrapper?.querySelector(".openSideNavMobile-0-2-15");
    if (!nav || !wrapper || !menuButton) return;

    ensureNavbarControls(doc, wrapper);
    ensureRightNavbar(doc);
    setNavbarIdentity(doc, loadedUsername || "");

    let sidebar = wrapper.querySelector(`.${SIDEBAR_CLASS}`);
    if (!sidebar) {
      wrapper.insertAdjacentHTML("beforeend", sidebarMarkup());
      sidebar = wrapper.querySelector(`.${SIDEBAR_CLASS}`);
    }
    sidebar.innerHTML = sidebarCardMarkup();
    sidebar.id = sidebar.id || "home-mobile-sidebar";
    activateSidebarAvatar(doc, sidebar);

    if (!menuButton.dataset.sidebarBound) {
      menuButton.dataset.sidebarBound = "true";
      menuButton.setAttribute("role", "button");
      menuButton.setAttribute("tabindex", "0");
      menuButton.setAttribute("aria-controls", sidebar.id);
      menuButton.setAttribute("aria-expanded", "false");

      const toggle = () => {
        const open = sidebar.hidden;
        sidebar.hidden = !open;
        sidebar.setAttribute("aria-hidden", String(!open));
        menuButton.setAttribute("aria-expanded", String(open));
        updateSidebarPosition(doc, nav);
      };

      menuButton.addEventListener("click", toggle);
      menuButton.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggle();
        }
      });
    }
    if (!sidebar.dataset.responsiveSidebarBound) {
      sidebar.dataset.responsiveSidebarBound = "true";
      const syncResponsiveSidebar = () => {
        // The supplied Octane header keeps its left rail open on desktop and
        // switches to the hamburger controlled rail at tablet/mobile widths.
        const autoOpen = Boolean(doc.defaultView?.matchMedia("(min-width: 992px)").matches);
        sidebar.hidden = !autoOpen;
        sidebar.setAttribute("aria-hidden", String(!autoOpen));
        menuButton.setAttribute("aria-expanded", String(autoOpen));
        updateSidebarPosition(doc, nav);
      };
      doc.defaultView?.addEventListener("resize", syncResponsiveSidebar, { passive: true });
      syncResponsiveSidebar();
    }

    updateSidebarPosition(doc, nav);
    if (typeof ResizeObserver !== "undefined" && !nav.dataset.sidebarResizeBound) {
      nav.dataset.sidebarResizeBound = "true";
      new ResizeObserver(() => updateSidebarPosition(doc, nav)).observe(nav);
    }

    if (!wrapper.dataset.sidebarMutationBound) {
      wrapper.dataset.sidebarMutationBound = "true";
      new MutationObserver(() => updateSidebarPosition(doc, nav)).observe(wrapper, { childList: true, subtree: true });
    }

    if (!doc.defaultView?.__homeNavbarResizeBound) {
      doc.defaultView.__homeNavbarResizeBound = true;
      doc.defaultView.addEventListener("resize", () => updateSidebarPosition(doc, nav));
    }
  };

  const bindDetailsFrame = () => {
    const frame = document.getElementById("game-details-frame");
    if (!frame) return;
    frame.addEventListener("load", () => {
      bindDocument(frame.contentDocument);
      if (loadedUsername !== null && frame.contentDocument) setUsername(frame.contentDocument, loadedUsername);
    });
    if (frame.contentDocument?.querySelector(NAV_SELECTOR)) bindDocument(frame.contentDocument);
  };

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const route = {
      "webblox:open-avatar-shop": "/webblox-catalog.html",
      "webblox:open-create": "/creator-dashboard.html",
      "webblox:open-settings": "/settings.html",
    }[event.data?.type];
    if (!route) return;
    const detailsFrame = document.getElementById("game-details-frame");
    if (!detailsFrame) return;
    detailsFrame.src = route;
    detailsFrame.setAttribute("aria-hidden", "false");
    document.getElementById("game-frame")?.setAttribute("aria-hidden", "true");
    document.body.classList.add("game-open");
    document.body.classList.remove("game-playing");
  });

  let loadedUsername = null;
  let currentPlayerCount = 0;
  bindDocument(document);
  bindDetailsFrame();
  setUsername(document, "");
  updateBaseplateStats(document, currentPlayerCount);

  const refreshGameStats = async () => {
    try {
      const response = await fetch("/api/game-stats", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      currentPlayerCount = Number.isFinite(Number(data?.players)) ? Math.max(0, Number(data.players)) : 0;
    } catch {
      currentPlayerCount = 0;
    }
    updateBaseplateStats(document, currentPlayerCount);
    const detailsFrame = document.getElementById("game-details-frame");
    if (detailsFrame?.contentDocument) updateBaseplateStats(detailsFrame.contentDocument, currentPlayerCount);
  };

  const statsTimer = window.setInterval(refreshGameStats, 5000);
  refreshGameStats();

  Promise.resolve(window.websim?.getUser?.()).then((user) => {
    const username = String(user?.username || "").trim();
    loadedUsername = username;
    setUsername(document, username);
    const frame = document.getElementById("game-details-frame");
    if (frame?.contentDocument) setUsername(frame.contentDocument, username);
  }).catch(() => {});
})();
