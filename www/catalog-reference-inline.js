(async () => {
  // Remove legacy runtime-baked previews, some of which had white backgrounds.
  // Catalog cards now use their static thumbnail_url directly.
  try { indexedDB.deleteDatabase("webblox-catalog-thumbs-v2"); } catch {}
  const host = document.getElementById("catalog-reference-host");
  if (!host || host.shadowRoot) return;
  const initialStatus = host.querySelector(".catalog-host-loading")?.outerHTML || '<div class="catalog-template-loading">Loading catalog…</div>';
  const removeHomeAd = () => document.querySelectorAll(".top-ad-banner").forEach((banner) => banner.remove());
  removeHomeAd();
  new MutationObserver(removeHomeAd).observe(document.documentElement, { childList: true, subtree: true });
  const root = host.attachShadow({ mode: "open" });
  window.__webbloxCatalogRoot = root;
  root.innerHTML = `<style>:host{display:block;background:#f2f4f5;color:#393b3d}.catalog-template-loading,.catalog-host-loading,.webblox-catalog-load-state{min-height:240px;display:grid;place-items:center;color:#60666a;font:600 16px 'HCo Gotham SSm',Arial,sans-serif}.webblox-catalog-load-state[hidden]{display:none!important}</style>${initialStatus}`;
  // The actual status now lives in the shadow root. Drop the original light
  // DOM placeholder so "Loading catalog…" cannot linger under the mounted view.
  host.replaceChildren();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let response;
    let templateHtml;
    try {
      response = await fetch("/catalog-reference-inline.html", { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error(`Catalog template failed (${response.status})`);
      templateHtml = await response.text();
    } finally {
      clearTimeout(timeout);
    }
    templateHtml = templateHtml.replace(
      /:root\s*\{\s*(--savepage-url-[\s\S]*?)\s*\}/,
      ':host{$1}'
    );
    root.innerHTML = `<style>
      :host{display:block;background:#f2f4f5;color:#393b3d;font-family:'HCo Gotham SSm',Arial,Helvetica,sans-serif}
      #catalog-reference-body{min-height:100vh;background:#f2f4f5}
      #catalog-reference-body,#catalog-reference-body *,#catalog-reference-body *::before,#catalog-reference-body *::after,.webblox-item-detail,.webblox-item-detail *, .webblox-item-detail *::before,.webblox-item-detail *::after{font-family:'HCo Gotham SSm',Arial,Helvetica,sans-serif!important}
      #catalog-reference-body h1,#catalog-reference-body h2,#catalog-reference-body h3,#catalog-reference-body h4,.webblox-item-detail h2,.webblox-item-detail h3{font-family:'HCo Gotham SSm',Arial,sans-serif}
      #catalog-reference-body input::placeholder,#catalog-reference-body textarea::placeholder{font-family:'HCo Gotham SSm',Arial,sans-serif!important}
      #catalog-content{visibility:hidden}
      #catalog-reference-body.webblox-catalog-ready #catalog-content{visibility:visible}
      .webblox-catalog-load-state{min-height:160px;display:grid;place-items:center;color:#60666a;font:600 16px 'HCo Gotham SSm',Arial,sans-serif}
      .webblox-catalog-load-state[hidden]{display:none!important}
      #catalog-content .item-cards-stackable,#catalog-content .item-card,#catalog-content .item-card-container,#catalog-content .item-card-link,#catalog-content .item-card-caption{background:transparent!important}
      #catalog-content .item-card-thumb-container{background:#cdcdcd!important}
      #catalog-content .item-card-thumb-container img{background:transparent!important;background-color:transparent!important}
      .webblox-item-detail{max-width:970px;margin:0 auto;padding:18px 12px 42px;color:#393b3d}
      .webblox-item-detail[hidden]{display:none!important}
      .webblox-detail-back{display:block;border:0;background:none;color:#60666a;padding:4px 0 12px;font-size:14px;font-weight:600;cursor:pointer}
      .webblox-detail-back:hover{color:#00a2ff}
      .webblox-detail-top-section{display:flow-root;padding-bottom:0}
      .webblox-detail-top-section:after,.webblox-detail-top-section .clearfix:after{content:"";display:table;clear:both}
      .webblox-item-detail .item-thumbnail-container{float:left;width:420px;max-width:44%;}
      .webblox-item-detail #AssetThumbnail{width:100%;height:auto;aspect-ratio:1;position:relative;overflow:hidden;background:#fff;border-radius:4px}
      .webblox-item-detail #AssetThumbnail .thumbnail-span,.webblox-item-detail #AssetThumbnail img{display:block;width:100%;height:100%}
      .webblox-item-detail #AssetThumbnail img{object-fit:contain}
      .webblox-detail-name-container{float:right}
      .webblox-item-detail .item-name-container{float:right;width:calc(56% - 12px);margin:0 0 12px 12px;padding:0 0 12px;border-bottom:1px solid #d6d6d6}
      .webblox-item-detail .item-name-container h2{margin:0 0 6px;color:#393b3d;font-size:24px;line-height:1.25;font-weight:700;text-overflow:ellipsis;overflow:hidden}
      .webblox-detail-owner{font-size:14px}
      .webblox-item-detail .item-details{float:right;width:56%;padding-left:12px;box-sizing:border-box}
      .webblox-item-detail .price-container{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}
      .webblox-item-detail .price-container-text{min-width:0;flex:1}
      .webblox-item-detail .price-label{margin-bottom:3px;color:#60666a;font-size:13px}
      .webblox-item-detail .icon-robux-price-container{display:flex;align-items:center;gap:4px}
      .webblox-detail-robux{flex:none}
      .webblox-item-detail .text-robux-lg{font-size:20px;font-weight:700;color:#393b3d}
      .webblox-item-detail .action-button{flex:0 0 160px;max-width:190px}
      .webblox-item-detail .webblox-detail-buy{width:100%;min-height:48px}
      .webblox-item-detail .webblox-detail-buy:disabled{cursor:not-allowed;pointer-events:none;opacity:.55}
      .webblox-item-detail .item-field-container,.webblox-item-detail .item-type-field-container{display:flow-root;margin-top:12px;line-height:1.5}
      .webblox-item-detail .field-label{display:block;float:left;width:120px;padding-right:9px;box-sizing:border-box;color:#60666a;font-size:14px}
      .webblox-item-detail .field-content{display:block;float:left;width:calc(100% - 120px);box-sizing:border-box;color:#393b3d;font-size:14px}
      .webblox-item-detail .description-content{white-space:pre-line;overflow-wrap:anywhere}
      .webblox-item-detail .item-social-container{float:left;width:420px;max-width:44%;list-style:none;margin:12px 0 0;padding:0;border-top:1px solid #e3e3e3}
      .webblox-item-detail .favorite-button-container{height:52px;padding:10px 0;box-sizing:border-box}
      .webblox-item-detail .favorite-button-container .tooltip-container{display:flex;align-items:center;gap:8px}
      .webblox-item-detail .favoriteCount{font-size:16px}
      .webblox-recommended{clear:both;width:100%;padding-top:26px}
      .webblox-recommended .recommendations-header{margin:0 0 10px;padding-bottom:8px;border-bottom:1px solid #d6d6d6}
      .webblox-recommended .recommendations-header h3{margin:0;color:#393b3d;font-size:20px;font-weight:700}
      .webblox-recommended .recommended-items-slider{width:100%;overflow:hidden}
      .webblox-recommended .recommended-items{display:flex;gap:12px;overflow-x:auto;overflow-y:hidden;white-space:nowrap;scrollbar-width:thin;padding:0 0 8px;margin:0;list-style:none}
      .webblox-recommended .recommended-items>.item-card{display:inline-block;float:none;flex:0 0 182px;width:182px;margin:0;white-space:normal;vertical-align:top}
      .webblox-recommended .item-card-thumb-container{background:#cdcdcd!important}
      .webblox-recommended .item-card-thumb-container .item-card-thumb,.webblox-recommended .item-card-thumb-container .thumbnail-2d-container,.webblox-recommended .item-card-thumb-container img{background:transparent!important}
      /* The saved Roblox page keeps its other sprite sheets as inline data,
         but the branded sheet was stripped by the HTML saver. Reuse the
         matching sheet already bundled with this project. */
      .light-theme .icon-robux-16x16,.icon-robux-16x16,.icon-favorite{background-image:url('/uploads/catalog-robux-sprite.svg')!important;background-repeat:no-repeat!important}
      .light-theme .icon-robux-16x16,.icon-robux-16x16{background-size:32px auto!important;width:16px!important;height:16px!important;background-position:0 -64px!important}
      .icon-favorite{background-size:56px 336px!important;width:28px!important;height:28px!important;background-position:0 -84px!important}
      .icon-favorite.favorited,.icon-favorite:hover,button:hover .icon-favorite{background-position:-28px -84px!important}
      @media(max-width:767px){.webblox-item-detail{padding:12px 0 32px}.webblox-item-detail .item-thumbnail-container{float:none;width:100%;max-width:none}.webblox-item-detail .item-name-container{float:none;width:100%;margin:12px 0 0;padding:0 0 12px;border-bottom:0}.webblox-item-detail .item-name-container h2{font-size:22px}.webblox-item-detail .item-details{float:none;width:100%;padding:0;margin:12px 0}.webblox-item-detail .item-social-container{float:none;width:auto;max-width:none;margin:12px 0}.webblox-item-detail .action-button{flex:0 0 44%}.webblox-recommended{padding-top:14px}}
    </style>${templateHtml}`;
    window.__webbloxCatalogInit?.(root);
    window.dispatchEvent(new CustomEvent("webblox:catalog-ready", { detail: root }));
    if (!root.__webbloxCatalogReady) {
      const status = document.createElement("div");
      status.className = "catalog-template-error";
      status.setAttribute("role", "alert");
      status.textContent = "The catalog could not start. Reload to try again.";
      root.replaceChildren(status);
    }
  } catch (error) {
    console.error("Could not mount catalog reference", error);
    root.innerHTML = `<style>:host{display:block;background:#f2f4f5;color:#393b3d}.catalog-template-error{min-height:320px;display:grid;place-items:center;color:#60666a;font:600 16px 'HCo Gotham SSm',Arial,sans-serif;text-align:center;padding:24px}</style><div class="catalog-template-error">Could not load the catalog. Reload to try again.</div>`;
  }
})();
