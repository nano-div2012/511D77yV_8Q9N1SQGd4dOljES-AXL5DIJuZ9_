(() => {
  const DISCORD_URL = "https://discord.gg/fksKkFvmgU";

  // The catalog template is fetched and mounted asynchronously. If that script
  // fails to arrive, leave a useful recovery path instead of a blank viewport.
  window.setTimeout(() => {
    const host = document.getElementById("catalog-reference-host");
    const root = host?.shadowRoot;
    const stillLoading = root
      ? Boolean(root.querySelector(".catalog-template-loading, .catalog-host-loading, .webblox-catalog-load-state:not([hidden])"))
      : Boolean(host?.querySelector(".catalog-host-loading"));
    if (!host || !stillLoading) return;
    // The reference template is optional. The regular shop runtime already
    // loads the same catalog data and can take over if the template mount gets
    // stuck, which keeps the page useful without reloading the Home shell.
    const runtime = document.getElementById("catalog-shop-runtime");
    const runtimeItems = runtime?.querySelectorAll(".shop-item-card").length || 0;
    if (runtime && runtimeItems > 0) {
      runtime.hidden = false;
      runtime.removeAttribute("aria-hidden");
      runtime.classList.add("catalog-runtime-fallback");
      host.replaceWith(runtime);
      return;
    }
    const status = document.createElement("div");
    status.className = "catalog-template-error";
    status.setAttribute("role", "alert");
    status.style.cssText = "min-height:320px;display:grid;place-content:center;gap:12px;color:#60666a;font:600 16px Arial,sans-serif;text-align:center;padding:24px";
    status.append(document.createTextNode("The catalog is taking too long to load."));
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Try again";
    retry.style.cssText = "justify-self:center;border:0;border-radius:4px;padding:8px 14px;background:#00a2ff;color:#fff;font:600 14px Arial,sans-serif;cursor:pointer";
    retry.addEventListener("click", () => window.location.reload());
    status.append(retry);
    (root || host).replaceChildren(status);
  }, 20000);

  // Same announcement as the home page: a server invite banner.
  document.querySelectorAll(".alertText-0-2-39").forEach((announcement) => {
    let link = announcement.querySelector(".alertLink-0-2-40, .alertLink-d2-0-2-44");
    if (!link) {
      link = document.createElement("a");
      link.className = "alertLink-0-2-40 alertLink-d2-0-2-44";
      announcement.textContent = "";
      announcement.appendChild(link);
    }
    // Text is filled by announcement.js from the server; keep the HTML
    // "Loading…" placeholder until then.
  });

  const navLinks = () => document.querySelectorAll(".navbar-wrapper-main nav a");

  // Only the top navigation is touched here. The rest of the catalog page
  // (items, filters, search) is left fully functional.
  navLinks().forEach((link) => {
    const label = link.textContent.trim();
    if (label === "Discover") {
      link.href = "/games-webblox.html";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
      link.classList.add("websim-nav-enabled");
      link.removeAttribute("aria-disabled");
      link.style.pointerEvents = "auto";
      return;
    }
    if (label === "Avatar Shop") {
      link.href = "/webblox-catalog.html";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
      link.classList.add("websim-nav-enabled");
      link.removeAttribute("aria-disabled");
      link.style.pointerEvents = "auto";
      return;
    }
    if (label === "Create") {
      link.href = "/creator-dashboard.html";
      link.removeAttribute("data-savepage-href");
      link.classList.remove("home-disabled-link");
      link.classList.add("websim-nav-enabled");
      link.removeAttribute("aria-disabled");
      link.style.pointerEvents = "auto";
      return;
    }
    if (link.classList.contains("websim-user-chip")) {
      link.classList.remove("home-disabled-link");
      return;
    }
    if (label === "Robux" || link.querySelector(".icon-nav-robux")) {
      link.href = "/buy-robux.html";
      link.removeAttribute("data-savepage-href");
      link.classList.add("websim-buy-robux", "websim-nav-enabled");
      link.classList.remove("home-disabled-link");
      link.removeAttribute("aria-disabled");
      link.style.pointerEvents = "auto";
      if (!link.dataset.webbloxRobuxBound) {
        link.dataset.webbloxRobuxBound = "true";
        link.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          window.location.assign("/buy-robux.html");
        });
      }
      return;
    }
    if (link.querySelector(".icon-nav-settings, .icon-nav-notification-stream")) {
      link.classList.remove("home-disabled-link");
      link.classList.add("websim-nav-enabled");
      return;
    }
    if (link.matches(".websim-tix-chip a, .notification-navbar-control a")
      || link.querySelector(".icon-nav-tix")) {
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

  // Footer Discord button -> the real server.
  document.querySelectorAll(".footer-0-2-94 a, .footer a, footer a").forEach((link) => {
    if (link.textContent.trim() !== "Discord") return;
    link.href = DISCORD_URL;
    link.removeAttribute("data-savepage-href");
    link.target = "_blank";
    link.rel = "noopener";
  });

  document.querySelectorAll(".robuxText-0-2-121, .robuxText-0-2-106, .robuxText-0-2-102").forEach((element) => {
    // Leave the static HTML "Loading" placeholder in place; webbux.js fills the
    // real balance once it loads.
  });

  // Mobile menu: the same sidebar as the home page, toggled by the hamburger.
  const wrapper = document.querySelector(".navbar-wrapper-main");
  const menuButton = wrapper?.querySelector(".openSideNavMobile-0-2-15");
  if (!wrapper || !menuButton) return;
  // home-navbar.js owns the shared hamburger and sidebar on this page.
  // Avoid installing a second toggle handler that would immediately close it.
  if (menuButton.dataset.sidebarBound) return;

  const sidebarCardMarkup = () => `
    <div class="card-0-2-89 card-d0-0-2-96">
      <p class="username-0-2-93 username-d2-0-2-98"></p>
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

  let sidebar = wrapper.querySelector(".home-mobile-sidebar");
  if (!sidebar) {
    sidebar = document.createElement("div");
    sidebar.className = "container-0-2-88 home-mobile-sidebar";
    sidebar.setAttribute("aria-hidden", "true");
    sidebar.hidden = true;
    wrapper.appendChild(sidebar);
  }
  sidebar.innerHTML = sidebarCardMarkup();
  sidebar.id = sidebar.id || "home-mobile-sidebar";

  menuButton.setAttribute("role", "button");
  menuButton.setAttribute("tabindex", "0");
  menuButton.setAttribute("aria-controls", sidebar.id);
  menuButton.setAttribute("aria-expanded", "false");

  const toggle = () => {
    const open = sidebar.hidden;
    sidebar.hidden = !open;
    sidebar.setAttribute("aria-hidden", String(!open));
    menuButton.setAttribute("aria-expanded", String(open));
  };
  menuButton.addEventListener("click", (event) => {
    event.stopPropagation();
    toggle();
  });
  document.addEventListener("click", (event) => {
    if (!sidebar.hidden && !sidebar.contains(event.target)) {
      sidebar.hidden = true;
      sidebar.setAttribute("aria-hidden", "true");
      menuButton.setAttribute("aria-expanded", "false");
    }
  });

  Promise.resolve(window.websim?.getUser?.()).then((user) => {
    const username = String(user?.username || "").trim();
    const el = sidebar.querySelector(".username-0-2-93");
    if (el) el.textContent = username;
  }).catch(() => {});
})();

// Keep the purchase/upload runtime in its hidden host. The reference catalog
// itself is mounted inline in a shadow root, without a nested browsing frame.
(function injectShopRuntime() {
  if (window.__webbloxShopBooted) return;
  if (!document.body) { setTimeout(injectShopRuntime, 60); return; }
  window.__webbloxShopBooted = true;
  const tag = document.createElement("script");
  tag.src = "/webblox-shop.js";
  tag.defer = true;
  document.body.appendChild(tag);
})();
