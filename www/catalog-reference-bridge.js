(() => {
  function initCatalog(root) {
    if (!root || root.__webbloxCatalogReady) return;
    const list = root.querySelector("#catalog-content ul.item-cards-stackable");
    const catalogContent = root.querySelector("#catalog-content");
    const template = root.querySelector("#reference-item-card-template");
    const sourceCard = template?.content.querySelector("li.item-card");
    if (!list || !sourceCard) return;
    root.__webbloxCatalogReady = true;

    const search = root.querySelector(".search-container input.search-input");
    const searchButton = root.querySelector(".search-container button.input-addon-btn");
    const heading = root.querySelector(".featured-items-heading");
    const cardCountText = root.querySelector(".section-content-off");
    let loadMessage = root.querySelector(".webblox-catalog-load-state");
    if (!loadMessage) {
      loadMessage = document.createElement("div");
      loadMessage.className = "webblox-catalog-load-state";
      loadMessage.setAttribute("role", "status");
      loadMessage.textContent = "Loading items…";
      // #catalog-content stays hidden until the first API response. Keep the
      // status outside it so visitors see progress (or a retry) instead of an
      // empty page while the catalog request is pending.
      if (catalogContent) catalogContent.before(loadMessage);
      else list.before(loadMessage);
    }
    const state = { items: [], query: "", category: "all", sort: "Relevance", error: null };

    const typeFor = (item) => String(item?.category || "").toLowerCase();
    const categoryFor = (label) => {
      const text = String(label || "").toLowerCase();
      if (text.includes("bundle")) return "bundle";
      if (text.includes("accessor") || text.includes("hair") || text.includes("hat")) return "accessories";
      if (text.includes("face")) return "faces";
      if (text.includes("shirt")) return "shirts";
      if (text.includes("pant")) return "pants";
      if (text.includes("clothing")) return "clothing";
      if (text.includes("body part")) return "bodyparts";
      return "all";
    };

    function filteredItems() {
      let result = state.items.filter((item) => {
        const query = state.query.trim().toLowerCase();
        const matchesQuery = !query || `${item.name || ""} ${item.owner_name || ""}`.toLowerCase().includes(query);
        const type = typeFor(item);
        let matchesCategory = true;
        if (state.category === "accessories") matchesCategory = ["hat", "hair"].includes(type);
        else if (state.category === "shirts") matchesCategory = type === "shirt";
        else if (state.category === "pants") matchesCategory = type === "pants";
        else if (state.category === "faces") matchesCategory = type === "face";
        else if (state.category === "bundle") matchesCategory = type === "bundle";
        else if (state.category === "clothing") matchesCategory = ["shirt", "pants"].includes(type);
        else if (state.category === "bodyparts") matchesCategory = ["face", "bodypart"].includes(type);
        return matchesQuery && matchesCategory;
      });
      const count = (item, key) => Number(item?.[key]) || 0;
      if (state.sort === "Most Favorited") result.sort((a, b) => count(b, "favorite_count") - count(a, "favorite_count"));
      else if (state.sort === "Bestselling" || state.sort === "Best Selling") result.sort((a, b) => count(b, "sale_count") - count(a, "sale_count"));
      else if (state.sort === "Recently Updated") result.sort((a, b) => count(b, "updated_at") - count(a, "updated_at"));
      else if (state.sort === "Price (High to Low)") result.sort((a, b) => count(b, "price") - count(a, "price"));
      else if (state.sort === "Price (Low to High)") result.sort((a, b) => count(a, "price") - count(b, "price"));
      return result;
    }

    function buyItem(itemId) {
      let attempts = 0;
      const attempt = () => {
        if (typeof window.__webbloxOpenItem === "function" && window.__webbloxOpenItem(itemId)) return;
        if (++attempts < 30) setTimeout(attempt, 200);
      };
      attempt();
    }

    const detailPage = document.createElement("section");
    detailPage.className = "webblox-item-detail page-content menu-shown octane-hydrated";
    detailPage.hidden = true;
    detailPage.innerHTML = `
      <button class="webblox-detail-back" type="button">← Back to Catalog</button>
      <div class="webblox-detail-top-section top-section section-content">
        <div class="item-name-container border-bottom">
          <h2 class="font-header-2 webblox-detail-name"></h2>
          <div class="font-body text-label">By <a class="text-name webblox-detail-owner" href="#"></a></div>
        </div>
        <div class="item-thumbnail-container webblox-detail-image">
          <div id="AssetThumbnail" class="asset-thumb-container thumbnail-holder thumbnail-Large three-dee-static">
            <span class="thumbnail-span"><img alt="" draggable="false"></span>
            <span class="equipped-marker" aria-hidden="true"></span>
          </div>
        </div>
        <div class="item-details">
          <div class="clearfix price-container">
            <div class="price-container-text">
              <div class="text-label field-label price-label">Price</div>
              <div class="price-info"><div class="icon-text-wrapper clearfix icon-robux-price-container">
                <span class="icon-robux-16x16 webblox-detail-robux" aria-hidden="true"></span><span class="text-robux-lg webblox-detail-price"></span>
              </div></div>
            </div>
            <div class="action-button"><button type="button" class="btn-fixed-width-lg btn-growth-lg PurchaseButton webblox-detail-buy">Buy</button></div>
          </div>
          <div class="clearfix item-type-field-container"><div class="font-header-1 text-subheader text-label text-overflow field-label">Type</div><span id="type-content" class="font-body text webblox-detail-type"></span></div>
          <div class="clearfix item-field-container webblox-detail-sales-row"><div class="font-header-1 text-subheader text-label text-overflow field-label">Sales</div><div class="field-content text-lead webblox-detail-sales"></div></div>
          <div class="clearfix item-field-container webblox-detail-updated-row"><div class="font-header-1 text-subheader text-label text-overflow field-label">Updated</div><div class="field-content webblox-detail-updated"></div></div>
          <div class="clearfix toggle-target item-field-container webblox-detail-description-row"><div class="font-header-1 text-subheader text-label text-overflow field-label">Description</div><p id="item-details-description" class="field-content font-body text description-content webblox-detail-description"></p></div>
        </div>
        <ul class="item-social-container clearfix include-favorite"><li class="favorite-button-container"><div class="tooltip-container"><span class="icon-favorite" aria-hidden="true"></span><span class="text-favorite favoriteCount webblox-favorite-count"></span></div></li></ul>
      </div>
      <section id="recommendations-container" class="webblox-recommended container-list layer recommendations-container">
        <div class="container-header recommendations-header"><h3>Recommended</h3></div>
        <div class="recommended-items-slider"><ul class="hlist item-cards recommended-items"></ul></div>
      </section>`;
    if (catalogContent) catalogContent.after(detailPage);
    else root.querySelector("#catalog-reference-body")?.append(detailPage);
    let activeDetailId = null;

    function isOwned(item) {
      return Boolean(item?.owned || window.__webbloxIsItemOwned?.(item?.item_id));
    }

    function refreshDetailBuyState(item) {
      if (!item || String(item.item_id) !== activeDetailId) return;
      const button = detailPage.querySelector(".webblox-detail-buy");
      const owned = isOwned(item);
      button.disabled = owned;
      button.textContent = owned ? "Owned" : "Buy";
      button.setAttribute("aria-label", owned ? "You already own this item" : `Buy ${item.name || "item"}`);
      button.classList.toggle("webblox-owned", owned);
    }

    function formatUpdated(value) {
      if (value == null || value === "") return "";
      const numeric = Number(value);
      const date = new Date(Number.isFinite(numeric) && numeric > 0 ? numeric : value);
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    }

    function displayDetail(item, pushHistory = true) {
      if (!item) return;
      activeDetailId = String(item.item_id);
      window.__webbloxActiveCatalogItemId = activeDetailId;
      if (pushHistory) {
        const url = new URL(location.href);
        url.searchParams.set("catalogItem", activeDetailId);
        history.pushState({ webbloxCatalogItem: activeDetailId }, "", url);
      }
      const hero = detailPage.querySelector("#AssetThumbnail .thumbnail-span img");
      const existingImage = root.querySelector(`[data-server-item-id="${CSS.escape(activeDetailId)}"] .item-card-thumb-container img`);
      const fallback = [item.thumbnail_url, item.texture_url].find((value) => typeof value === "string" && value.trim() && !/\.(obj|mtl)(\?|#|$)/i.test(value)) || "";
      hero.src = existingImage?.src || fallback;
      hero.alt = item.name || "Catalog item";
      detailPage.querySelector(".webblox-detail-name").textContent = item.name || "Untitled item";
      const owner = detailPage.querySelector(".webblox-detail-owner");
      owner.textContent = String(item.owner_name || "Webblox").replace(/^@/, "");
      owner.onclick = (event) => event.preventDefault();
      const price = Number(item.price) || 0;
      detailPage.querySelector(".webblox-detail-price").textContent = price > 0 ? String(price) : "Free";
      detailPage.querySelector(".webblox-detail-robux").hidden = price <= 0;
      detailPage.querySelector(".webblox-detail-description").textContent = item.description || "";
      detailPage.querySelector(".webblox-detail-description-row").hidden = !String(item.description || "").trim();
      const category = typeFor(item);
      const typeLabels = { hat: "Accessory | Hat", hair: "Accessory | Hair", shirt: "Clothing | Shirt", pants: "Clothing | Pants", face: "Body Part | Face", bundle: "Bundle" };
      detailPage.querySelector(".webblox-detail-type").textContent = item.asset_type_display_name || typeLabels[category] || String(item.category || "Item").replace(/^./, (c) => c.toUpperCase());
      const salesRow = detailPage.querySelector(".webblox-detail-sales-row");
      salesRow.hidden = item.sale_count == null;
      detailPage.querySelector(".webblox-detail-sales").textContent = item.sale_count == null ? "" : String(Number(item.sale_count) || 0);
      const updatedRow = detailPage.querySelector(".webblox-detail-updated-row");
      updatedRow.hidden = !item.updated_at && !item.created_at;
      detailPage.querySelector(".webblox-detail-updated").textContent = formatUpdated(item.updated_at || item.created_at);
      detailPage.querySelector(".webblox-favorite-count").textContent = String(Number(item.favorite_count) || 0);
      refreshDetailBuyState(item);

      const recommended = state.items
        .filter((candidate) => String(candidate.item_id) !== activeDetailId)
        .sort((a, b) => Number(typeFor(a) !== typeFor(item)) - Number(typeFor(b) !== typeFor(item)))
        .slice(0, 10);
      const recommendedList = detailPage.querySelector(".webblox-recommended ul");
      recommendedList.replaceChildren(...recommended.map(makeCard));
      if (catalogContent) catalogContent.hidden = true;
      detailPage.hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function closeDetail(fromHistory = false) {
      if (!activeDetailId) return;
      activeDetailId = null;
      window.__webbloxActiveCatalogItemId = null;
      detailPage.hidden = true;
      if (catalogContent) catalogContent.hidden = false;
      if (fromHistory) return;
      const url = new URL(location.href);
      url.searchParams.delete("catalogItem");
      history.replaceState({}, "", url);
    }

    detailPage.querySelector(".webblox-detail-back").addEventListener("click", () => {
      if (history.state?.webbloxCatalogItem) history.back();
      else closeDetail();
    });
    detailPage.querySelector(".webblox-detail-buy").addEventListener("click", (event) => {
      if (event.currentTarget.disabled) return;
      buyItem(activeDetailId);
    });
    window.addEventListener("webblox:catalog-ownership-ready", () => {
      const item = state.items.find((candidate) => String(candidate.item_id) === activeDetailId);
      if (item) refreshDetailBuyState(item);
    });
    window.addEventListener("popstate", () => {
      const itemId = new URL(location.href).searchParams.get("catalogItem");
      if (!itemId) { closeDetail(true); return; }
      const item = state.items.find((candidate) => String(candidate.item_id) === itemId);
      if (item) displayDetail(item, false);
    });
    window.__webbloxShowCatalogItem = (itemId) => {
      const item = state.items.find((candidate) => String(candidate.item_id) === String(itemId));
      if (!item) return false;
      displayDetail(item);
      return true;
    };

    function makeCard(item) {
      const card = sourceCard.cloneNode(true);
      card.classList.remove("ng-scope");
      for (const node of [card, ...card.querySelectorAll("*")]) {
        for (const attr of [...node.attributes]) {
          if (attr.name.startsWith("ng-") || attr.name.startsWith("data-ng-") || attr.name === "item-card" || attr.name === "ng-controller" || attr.name === "ng-repeat") node.removeAttribute(attr.name);
        }
      }
      const link = card.querySelector("a.item-card-container");
      if (link) {
        link.href = "#";
        link.removeAttribute("target");
        link.addEventListener("click", (event) => { event.preventDefault(); displayDetail(item); });
      }
      const image = card.querySelector(".item-card-thumb-container img");
      const candidates = [item.thumbnail_url, item.texture_url].filter((value) => {
        if (typeof value !== "string" || !value.trim() || /\.(obj|mtl)(\?|#|$)/i.test(value)) return false;
        return value.startsWith("/") || /^https?:\/\//i.test(value) && (/\.(png|jpe?g|webp|gif)(\?|#|$)/i.test(value) || /\.websim\.com\//i.test(value));
      });
      if (image) {
        image.removeAttribute("data-savepage-src");
        image.removeAttribute("ng-src");
        image.alt = item.name || "Catalog item";
        image.src = candidates[0] || "";
        image.style.objectFit = "contain";
      }
      const name = card.querySelector(".item-card-name");
      if (name) { name.textContent = item.name || "Untitled item"; name.title = name.textContent; }
      const price = card.querySelector(".item-card-price");
      if (price) {
        const amount = Number(item.price) || 0;
        let value = price.querySelector(".text-robux-tile");
        if (!value) {
          value = document.createElement("span");
          value.className = "text-robux-tile";
          price.replaceChildren(value);
        }
        let icon = price.querySelector(".icon-robux-16x16");
        if (!icon) {
          icon = document.createElement("span");
          price.insertBefore(icon, value);
        }
        icon.className = "icon icon-robux-16x16 webblox-catalog-robux-icon";
        icon.setAttribute("role", "img");
        icon.setAttribute("aria-label", "Robux");
        // Match the gray catalog price glyph from the bundled catalog sprite.
        icon.style.cssText = 'display:inline-block;width:16px;height:16px;flex:none;vertical-align:middle;margin:0 4px 0 0;background-image:url("/uploads/catalog-robux-sprite.svg");background-repeat:no-repeat;background-size:32px auto;background-position:0 -64px';
        value.textContent = amount > 0 ? String(amount) : "Free";
      }
      card.dataset.serverItemId = item.item_id || "";
      card.dataset.itemCategory = typeFor(item);
      card.dataset.meshUrl = item.mesh_url || "";
      card.dataset.textureUrl = item.texture_url || "";
      return card;
    }

    function render() {
      const items = filteredItems();
      list.replaceChildren(...items.map(makeCard));
      root.querySelector("#catalog-reference-body")?.classList.add("webblox-catalog-ready");
      if (heading) heading.textContent = "Featured Items on Webblox";
      if (loadMessage) {
        loadMessage.hidden = state.items.length > 0 && items.length > 0;
        if (state.error) {
          loadMessage.replaceChildren(document.createTextNode("Could not load catalog items. "));
          const retry = document.createElement("button");
          retry.type = "button";
          retry.className = "webblox-catalog-retry";
          retry.textContent = "Try again";
          retry.addEventListener("click", retryCatalog);
          loadMessage.append(retry);
        } else {
          loadMessage.textContent = items.length ? "" : state.items.length ? "No items match this filter." : "No items found.";
        }
      }
      if (cardCountText) cardCountText.textContent = "";
    }
    function setMenuLabel(button, label) {
      const target = button?.querySelector(".rbx-selection-label");
      if (target) target.textContent = label;
    }
    root.querySelectorAll(".search-container .category-options, .sort-menus .input-dropdown-btn").forEach((button) => {
      const menu = button.parentElement?.querySelector(".dropdown-menu");
      if (!menu) return;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        menu.style.display = menu.style.display === "block" ? "none" : "block";
      });
      menu.querySelectorAll("a").forEach((option) => option.addEventListener("click", (event) => {
        event.preventDefault();
        const label = option.textContent.trim();
        setMenuLabel(button, label);
        menu.style.display = "none";
        if (button.classList.contains("category-options")) state.category = categoryFor(label);
        else state.sort = label;
        render();
      }));
    });
    if (search) search.addEventListener("input", () => { state.query = search.value; render(); });
    if (searchButton) searchButton.addEventListener("click", (event) => { event.preventDefault(); state.query = search?.value || ""; render(); });

    const fetchCatalog = async () => {
      let lastError;
      // Keep the catalog responsive on a weak connection and surface a retry
      // promptly instead of leaving the visitor staring at a blank page.
      for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        try {
          const response = await fetch("/api/catalog", {
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          });
          if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
          return await response.json();
        } catch (error) {
          lastError = error;
          if (attempt < 1) await new Promise((resolve) => setTimeout(resolve, 500));
        } finally {
          clearTimeout(timeout);
        }
      }
      throw lastError || new Error("Catalog request failed");
    };
    const retryCatalog = () => {
      if (loadMessage) loadMessage.textContent = "Loading items…";
      fetchCatalog().then((body) => {
        state.error = null;
        state.items = Array.isArray(body.items) ? body.items : [];
        render();
      }).catch((retryError) => {
        console.error("Could not load Webblox items into the reference catalog", retryError);
        state.error = retryError;
        state.items = [];
        render();
      });
    };

    fetchCatalog()
      .then((body) => {
        state.error = null;
        state.items = Array.isArray(body.items) ? body.items : [];
        const bootItemId = new URL(location.href).searchParams.get("catalogItem");
        render();
        if (bootItemId) {
          const item = state.items.find((candidate) => String(candidate.item_id) === bootItemId);
          if (item) displayDetail(item, false);
        }
      })
      .catch((error) => {
        console.error("Could not load Webblox items into the reference catalog", error);
        state.error = error;
        state.items = [];
        render();
      });
  }
  window.__webbloxCatalogInit = initCatalog;
  window.addEventListener("webblox:catalog-ready", (event) => initCatalog(event.detail));
  if (window.__webbloxCatalogRoot) initCatalog(window.__webbloxCatalogRoot);
})();
