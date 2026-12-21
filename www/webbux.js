(() => {
  // Webbux — an in-game currency funded by websim credit tips.
  // 1 credit = 0.5 webbux, so webbux = credits / 2. Both the "Robux" pill in
  // the navbar and the settings icon right next to it open the Buy Webbux
  // panel. Works on every page that loads this script.
  const CREDIT_WEBBUX_RATE = 0.5;
  const MIN_CREDITS = 10;
  let me = null;
  let balance = 0;
  let modalEl = null;
  let canGive = false;
  let activeBuy = null; // { status, buy, nonce } — matches the pending tip
  const reconciledTipIds = new Set(); // tip ids already credited this session

  const robuxSelectors = [
    ".robuxText-0-2-106",
    ".robuxText-0-2-102",
    ".robuxText-0-2-121",
    ".robuxText-0-2-97",
    ".robuxText-0-2-86",
  ].join(", ");


  async function getUser() {
    try { return (await window.websim?.getUser?.()) || null; } catch { return null; }
  }

  async function fetchBalance() {
    try {
      const res = await fetch("/api/webbux/balance");
      if (res.ok) {
        const json = await res.json();
        balance = Number(json.webbux) || 0;
      }
    } catch { /* keep last balance */ }
    updateDisplay();
  }

  function updateDisplay() {
    const value = Math.floor(balance);
    window.__webbuxBalance = value;
    const shopFrame = document.getElementById("game-details-frame");
    if (shopFrame?.contentWindow && window.parent === window) {
      shopFrame.contentWindow.postMessage({ type: "webblox:webbux-balance", balance: value }, "*");
    }
    document.querySelectorAll(robuxSelectors).forEach((el) => {
      el.title = String(value);
      const span = el.querySelector("span");
      if (span) span.textContent = String(value);
    });
    document.querySelectorAll(".websim-robux-balance-label").forEach((el) => {
      el.textContent = `${value} Robux`;
    });
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window.parent || event.data?.type !== "webblox:webbux-balance") return;
    const sharedBalance = Number(event.data.balance);
    if (!Number.isFinite(sharedBalance)) return;
    balance = Math.max(0, Math.floor(sharedBalance));
    updateDisplay();
  });

  function openPanel() {
    closePanel();
    // Re-check for any tips from an earlier page load that were never credited.
    void reconcileTips();
    const overlay = document.createElement("div");
    overlay.id = "webbux-modal";
    // No font-family override here: inherit the page's fonts (Source Sans /
    // Gotham / baseplate) instead of forcing a generic sans-serif stack.
    overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;";
    overlay.innerHTML = `
      <div style="background:#fff;border-radius:0;padding:22px 24px;width:300px;max-width:92vw;box-shadow:0 10px 40px rgba(0,0,0,0.35);color:#1a1a2e;text-align:center;">
        <h3 style="margin:0 0 10px;font-size:20px;font-weight:700;">Buy Webbux</h3>
        <p style="margin:0 0 14px;color:#666;font-size:13px;">Fund Webbux by tipping credits to the owner.<br>1 credit = 0.5 webbux</p>
        <p style="margin:0 0 12px;font-size:14px;">Your balance: <b style="color:#00a2ff;">${Math.floor(balance)}</b> webbux</p>
        <input id="webbux-credits" type="number" min="${MIN_CREDITS}" step="1" value="100"
          placeholder="Credits to tip"
          style="width:100%;box-sizing:border-box;padding:9px 12px;font-size:15px;border:1px solid #1a1a2e;border-radius:0;text-align:center;margin-bottom:10px;color:#1a1a2e;">
        <div id="webbux-eq" style="font-size:26px;line-height:1;font-weight:700;color:#1a1a2e;margin:0 0 4px;">=</div>
        <p id="webbux-preview" style="margin:0 0 16px;font-size:15px;font-weight:600;color:#00a2ff;min-height:20px;"></p>
        <button id="webbux-buy" style="width:100%;padding:11px;font-size:15px;font-weight:700;color:#fff;background:#1a1a2e;border:none;border-radius:0;cursor:pointer;">Confirm with a websim tip</button>
        <p id="webbux-status" style="margin:10px 0 0;font-size:12px;color:#e11;min-height:16px;"></p>
        ${canGive ? `
        <div id="webbux-lookup" style="margin-top:16px;border-top:1px solid #e4e4e8;padding-top:14px;">
          <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#1a1a2e;">Check someone's Webbux (hardcore only)</p>
          <div style="display:flex;gap:8px;">
            <input id="webbux-lookup-user" type="text" placeholder="Target username"
              style="flex:1;min-width:0;box-sizing:border-box;padding:9px 12px;font-size:14px;border:1px solid #1a1a2e;border-radius:0;color:#1a1a2e;">
            <button id="webbux-lookup-btn" style="padding:9px 14px;font-size:14px;font-weight:700;color:#fff;background:#00a2ff;border:none;border-radius:0;cursor:pointer;">Check</button>
          </div>
          <p id="webbux-lookup-status" style="margin:8px 0 0;font-size:12px;color:#00a2ff;min-height:14px;"></p>
        </div>
        <div id="webbux-give" style="margin-top:16px;border-top:1px solid #e4e4e8;padding-top:14px;">
          <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#1a1a2e;">Give Webbux (hardcore only)</p>
          <input id="webbux-give-to" type="text" placeholder="Target username"
            style="width:100%;box-sizing:border-box;padding:9px 12px;font-size:14px;border:1px solid #1a1a2e;border-radius:0;margin-bottom:8px;color:#1a1a2e;">
          <div style="display:flex;gap:8px;">
            <input id="webbux-give-amount" type="number" min="-1000000" step="1" value="1000" placeholder="Amount (negative to deduct)"
              style="flex:1;min-width:0;box-sizing:border-box;padding:9px 12px;font-size:14px;border:1px solid #1a1a2e;border-radius:0;color:#1a1a2e;">
            <button id="webbux-give-btn" style="padding:9px 14px;font-size:14px;font-weight:700;color:#fff;background:#1a7f37;border:none;border-radius:0;cursor:pointer;">Give</button>
          </div>
          <p id="webbux-give-status" style="margin:8px 0 0;font-size:12px;color:#1a7f37;min-height:14px;"></p>
        </div>` : ""}
      </div>`;
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closePanel(); });
    document.body.appendChild(overlay);
    modalEl = overlay;

    const input = overlay.querySelector("#webbux-credits");
    const preview = overlay.querySelector("#webbux-preview");
    const status = overlay.querySelector("#webbux-status");
    const buy = overlay.querySelector("#webbux-buy");

    const updatePreview = () => {
      const credits = Math.max(0, Math.floor(Number(input.value) || 0));
      // Under the "=" we tell you exactly how many webbux you'll gain: half of
      // what you donate.
      preview.textContent = `You'll get ${(credits * CREDIT_WEBBUX_RATE).toFixed(1)} webbux`;
    };
    input.addEventListener("input", updatePreview);
    updatePreview();

    buy.addEventListener("click", async () => {
      status.textContent = "";
      const credits = Math.max(0, Math.floor(Number(input.value) || 0));
      if (credits < MIN_CREDITS) {
        status.textContent = `Minimum tip is ${MIN_CREDITS} credits.`;
        return;
      }
      buy.disabled = true;
      // Tipping opens the websim composer for the user to confirm the spend;
      // the comment only exists once they press Post. We wait for it via the
      // real `comment:created` event and only then credit the balance.
      const nonce = `wb${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      activeBuy = { status, buy, nonce, requested: credits };
      const statusText = "Confirm the credit tip in the window that just opened…";
      status.textContent = statusText;
      status.style.color = "#1a7f37";
      // Safety: if the composer is closed without posting, let the user try
      // again after a bit instead of leaving the button disabled forever.
      const resetTimer = setTimeout(() => {
        if (activeBuy?.nonce === nonce) { activeBuy = null; buy.disabled = false; }
      }, 120000);
      let res = null;
      try {
        res = await window.websim.postComment({
          content: `Buy Webbux [${nonce}] tipping ${credits} credits (${(credits * CREDIT_WEBBUX_RATE).toFixed(1)} webbux)`,
          credits,
        });
      } catch (error) {
        clearTimeout(resetTimer);
        activeBuy = null;
        status.style.color = "#e11";
        status.textContent = error?.message || "Could not open the tip window.";
        buy.disabled = false;
        return;
      }
      if (res && res.error) {
        clearTimeout(resetTimer);
        activeBuy = null;
        status.style.color = "#e11";
        status.textContent = res.error;
        buy.disabled = false;
        return;
      }
      // Composer opened — comment:created will credit once the user posts.
    });

    const giveBtn = overlay.querySelector("#webbux-give-btn");
    if (giveBtn) {
      const giveto = overlay.querySelector("#webbux-give-to");
      const givAmt = overlay.querySelector("#webbux-give-amount");
      const givStatus = overlay.querySelector("#webbux-give-status");
      giveBtn.addEventListener("click", async () => {
        givStatus.textContent = "";
        const username = (giveto.value || "").trim();
        const amount = Math.floor(Number(givAmt.value) || 0);
        if (!username) { givStatus.style.color = "#e11"; givStatus.textContent = "Enter a target username."; return; }
        if (amount === 0) { givStatus.style.color = "#e11"; givStatus.textContent = "Enter a nonzero amount."; return; }
        giveBtn.disabled = true;
        try {
          const res = await fetch("/api/webbux/give", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ username, amount }),
          });
          const body = res.ok ? await res.json().catch(() => null) : null;
          if (!res.ok) {
            givStatus.style.color = "#e11";
            givStatus.textContent = (body?.error) || "Could not give webbux.";
            giveBtn.disabled = false;
            return;
          }
          givStatus.style.color = "#1a7f37";
          givStatus.textContent = `${amount >= 0 ? "Gave" : "Deducted"} ${Math.abs(amount)} webbux ${amount >= 0 ? "to" : "from"} ${body.username} (now ${Math.floor(body.webbux)}).`;
        } catch (err) {
          givStatus.style.color = "#e11";
          givStatus.textContent = err?.message || "Could not give webbux.";
        }
        giveBtn.disabled = false;
      });
    }
    const lookupBtn = overlay.querySelector("#webbux-lookup-btn");
    if (lookupBtn) {
      const lkUser = overlay.querySelector("#webbux-lookup-user");
      const lkStatus = overlay.querySelector("#webbux-lookup-status");
      lookupBtn.addEventListener("click", async () => {
        lkStatus.textContent = "";
        const username = (lkUser.value || "").trim();
        if (!username) { lkStatus.style.color = "#e11"; lkStatus.textContent = "Enter a username."; return; }
        lookupBtn.disabled = true;
        try {
          const res = await fetch(`/api/webbux/lookup?username=${encodeURIComponent(username)}`);
          const body = res.ok ? await res.json().catch(() => null) : null;
          if (!res.ok) {
            lkStatus.style.color = "#e11";
            lkStatus.textContent = (body?.error) || "Could not check webbux.";
            lookupBtn.disabled = false;
            return;
          }
          lkStatus.style.color = "#00a2ff";
          lkStatus.textContent = `${body.username} has ${Math.floor(body.webbux)} webbux.`;
        } catch (err) {
          lkStatus.style.color = "#e11";
          lkStatus.textContent = err?.message || "Could not check webbux.";
        }
        lookupBtn.disabled = false;
      });
    }
  }

  function closePanel() {
    if (modalEl) { modalEl.remove(); modalEl = null; }
  }

  function bindRobuxIcons() {
    // The amount and coin icon are separate nodes in the archived navbar.
    document.querySelectorAll(robuxSelectors).forEach((el) => {
      if (el.dataset.webbuxBound) return;
      el.dataset.webbuxBound = "1";
      el.style.cursor = "pointer";
      activateElement(el);
      el.addEventListener("click", (e) => {
        e.preventDefault(); e.stopPropagation();
        window.location.href = "/buy-robux.html";
      });
    });
    document.querySelectorAll(".icon-nav-robux").forEach((icon) => {
      const link = icon.closest("a");
      if (!link) return;
      link.classList.add("websim-buy-robux");
      link.href = "/buy-robux.html";
      link.removeAttribute("data-savepage-href");
      activateElement(link);
      if (link.dataset.webbuxBound) return;
      link.dataset.webbuxBound = "1";
      link.style.cursor = "pointer";
      link.addEventListener("click", (e) => {
        e.preventDefault(); e.stopPropagation();
        window.location.href = "/buy-robux.html";
      });
    });
    // The navbar's Robux item opens the dedicated purchase page.
    document.querySelectorAll(".navbar-wrapper-main a, nav a").forEach((el) => {
      if (el.dataset.webbuxBound) return;
      if ((el.textContent || "").trim() !== "Robux") return;
      el.dataset.webbuxBound = "1";
      el.style.cursor = "pointer";
      activateElement(el);
      el.classList.add("websim-buy-robux");
      el.href = "/buy-robux.html";
      el.removeAttribute("data-savepage-href");
      el.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); window.location.href = "/buy-robux.html"; });
    });
  }

  function activateElement(el) {
    const link = el.matches?.("a") ? el : el.closest?.("a");
    link?.classList?.remove?.("home-disabled-link");
    link?.removeAttribute?.("disabled");
    if (link) link.style.pointerEvents = "auto";
    el.style.pointerEvents = "auto";
  }

  // -------------------------------------------------------------------------
  // Crediting a real tip. The server only counts a tip once (deduped by
  // tip_id), so it's safe to credit from the event and to re-run on boot.
  // "Buy Webbux ... tipping N credits" is the marker; the real credit spend
  // (card_data.credits_spent) is the authoritative amount.
  // Any real credit tip (≥ MIN_CREDITS) on the project earns the tipper webbux
  // automatically. The server dedupes by tip_id, so it's safe to credit from
  // the comment:created event and to re-run (reconcile) whenever this loads.
  function extractBuyInfo(comment) {
    if (!comment || !comment.id) return null;
    const raw = String(comment.raw_content || comment.content || "");
    const isTip = comment.card_data?.type === "tip_comment";
    // The real-time comment:created event carries no card_data, so we can't
    // tell a tip from a normal comment there. Only credit event comments that
    // carry our "Buy Webbux" marker; the reconcile path (which has card_data)
    // still credits every real tip >= MIN_CREDITS.
    if (!isTip && !/Buy Webbux/i.test(raw)) return null;
    let credits = Number(comment.card_data?.credits_spent);
    if (!Number.isFinite(credits) || credits <= 0) {
      const m = raw.match(/tipping\s+(\d+)\s+credits/i);
      credits = m ? Number(m[1]) : 0;
    }
    credits = Math.floor(credits);
    if (credits < MIN_CREDITS) return null;
    return { tipId: String(comment.id), credits };
  }

  async function creditBuyTip(tipId, credits) {
    let body = null;
    try {
      const res = await fetch("/api/webbux/credit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ credits, tip_id: tipId }),
      });
      body = res.ok ? await res.json().catch(() => null) : await res.json().catch(() => null);
      if (res.ok) await fetchBalance();
    } catch { body = null; }
    return body;
  }

  function authorMatches(c, user) {
    if (!user || !c) return false;
    if (user.id && String(c.user_id || (c.author && c.author.id) || "") === String(user.id)) return true;
    const myName = String(user.username || "").toLowerCase();
    if (!myName) return false;
    const names = [c.author?.username, c.author_username, c.username].filter(Boolean).map((n) => String(n).toLowerCase());
    return names.includes(myName);
  }

  // Reconcile: credit THIS user for every tip they made in the project's
  // comments that isn't credited yet. The comment:created event can be missed
  // (modal closed, reload, composer delayed), so this runs on boot, when the
  // panel opens, and on a live interval — every tip lands within seconds.
  // Safe to re-run: the server ignores a tip_id it already counted.
  async function reconcileTips() {
    const user = me;
    if (!user || user.is_guest) return;
    // Fetch ONLY this user's tip comments via author_id instead of pulling every
    // tip on the project and matching by username. That's exact, so a tip can
    // never be missed (or credited to the wrong account) because a username
    // didn't line up.
    const authorId = user.id;
    if (!authorId) return;
    try {
      let page = await window.websim?.getComments?.({ only_tips: true, author_id: authorId, first: 100 });
      if (!page || !Array.isArray(page.comments)) return;
      let credited = false;
      let guard = 0; // hard cap so we never loop forever
      while (page && Array.isArray(page.comments) && guard < 20) {
        guard++;
        for (const c of page.comments) {
          const info = extractBuyInfo(c);
          if (!info || reconciledTipIds.has(info.tipId)) continue;
          const res = await creditBuyTip(info.tipId, info.credits);
          if (res && !res.error) {
            credited = true;
            reconciledTipIds.add(info.tipId);
          }
        }
        if (!page.next || page.comments.length === 0) break;
        page = await page.next();
      }
      if (credited) await fetchBalance();
    } catch { /* reconcile is best-effort; never blocks the UI */ }
  }

  // The websim host composer posts a tip comment only once the user confirms
// and presses Post. That's the moment real credits were spent. Credit here,
// and fall back to reconcileTips on boot/open so nothing slips through.
window.websim?.addEventListener?.("comment:created", async (e) => {
  const info = extractBuyInfo(e?.comment);
  if (!info) return;
  // Decide whether this tip is ours. The realtime event often drops the author
  // info, so while a Buy Webbux is pending we accept the exact nonce we sent
  // (it's our own random marker). Otherwise fall back to matching by author.
  const comment = e?.comment;
  const raw = String(comment?.raw_content || comment?.content || "");
  const activeNonce = activeBuy?.nonce;
  const ours = activeNonce
    ? raw.includes(`[${activeNonce}]`)
    : (me ? authorMatches(comment, me) : false);
  if (!ours) return;
  const credit = await creditBuyTip(info.tipId, info.credits);
  if (activeBuy) {
    const { status, buy } = activeBuy;
    activeBuy = null;
    buy.disabled = false;
    const ok = !!(credit && !credit.error);
    if (!ok) {
      status.style.color = "#e11";
      status.textContent = (credit?.error) || "Could not credit your webbux.";
    } else {
      status.style.color = "#1a7f37";
      const text = credit.already
        ? `Already credited — balance is now ${Math.floor(balance)} webbux.`
        : `Confirmed! +${Math.floor(info.credits * CREDIT_WEBBUX_RATE)} webbux — balance is now ${Math.floor(balance)}.`;
      status.textContent = text;
    }
  }
});

// Other surfaces (shop purchases, in-game spend, admin give) call this after a
// spend/deposit so the navbar counter reflects the new balance instantly.
window.addEventListener("webbux:changed", () => void fetchBalance());

  const boot = async () => {
    // Identity can remain pending inside an embedded page. Start it in the
    // background so it can never hold the navbar balance on "Loading".
    void getUser().then((user) => { me = user; });
    bindRobuxIcons();
    void fetchBalance();
    if (window.parent !== window) {
      window.parent.postMessage({ type: "webblox:request-webbux-balance" }, "*");
    }
    void fetch("/api/catalog/who-am-i")
      .then((response) => response.json())
      .then((role) => { canGive = Boolean(role?.isAdmin); })
      .catch(() => { canGive = false; });
    // Every tip the user made gets credited automatically, including ones
    // whose comment:created event was missed. Check on load and keep sweeping
    // so a fresh tip credits within seconds without the buyer doing anything.
    void reconcileTips();
    setInterval(() => void reconcileTips(), 20000);
    // Some pages inject the navbar after this runs; keep the pills clickable.
    new MutationObserver(() => bindRobuxIcons()).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else void boot();
})();
