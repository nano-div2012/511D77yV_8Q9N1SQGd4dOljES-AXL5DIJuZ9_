(() => {
  const RATE = 2;
  const format = (value) => Math.max(0, Math.ceil(Number(value) || 0)).toLocaleString();
  const rows = [...document.querySelectorAll(".robux-table .robux-body .robux-row")];
  const head = document.querySelector(".robux-table .robux-head-group");
  if (head) {
    const cells = [...head.children];
    if (cells[0]) cells[0].textContent = "Price in credits";
    if (cells[1]) cells[1].querySelector(".font-header-1")?.replaceChildren("Robux amount");
    if (cells[2]) cells[2].querySelector(".font-header-1")?.replaceChildren("More Robux");
  }
  rows.forEach((row) => {
    const cells = [...row.children];
    const robux = Number(row.querySelector(".robux-downsell h4")?.textContent.replace(/[^\d]/g, "")) || 0;
    if (cells[0]) cells[0].textContent = `${format(robux * RATE)} credits`;
  });

  const pageContent = document.querySelector(".premium-container > .page-content");
  if (!pageContent) return;
  const custom = document.createElement("section");
  custom.className = "websim-credit-custom";
  custom.innerHTML = `<div class="custom-heading"><span class="custom-robux-icon" aria-hidden="true"></span><div><h2>Choose your Robux amount</h2><p>Custom amount · 2 credits per Robux</p></div></div><div class="custom-controls"><label for="custom-robux">Robux amount</label><div class="custom-input-wrap"><input id="custom-robux" type="number" min="5" max="1000000" step="1" value="400" inputmode="numeric"><span>R$</span></div><div class="credit-summary"><span>Cost</span><strong class="credit-cost" id="custom-price">800 credits</strong></div><button class="btn-control-md custom-buy-button" id="buy-button" type="button">Continue</button></div><p id="buy-status" role="status" aria-live="polite"></p>`;
  pageContent.append(custom);

  const input = custom.querySelector("#custom-robux");
  const price = custom.querySelector("#custom-price");
  const status = custom.querySelector("#buy-status");
  const buyButton = custom.querySelector("#buy-button");
  const updatePrice = () => { price.textContent = `${format((Number(input.value) || 0) * RATE)} credits`; };
  input.addEventListener("input", updatePrice);
  updatePrice();

  async function buy(robux) {
    const amount = Math.floor(Number(robux) || 0);
    const credits = Math.ceil(amount * RATE);
    status.classList.remove("error");
    status.textContent = "";
    if (amount < 5 || amount > 1000000) {
      status.classList.add("error");
      status.textContent = "Choose an amount from 5 to 1,000,000 Robux.";
      return;
    }
    if (!window.websim?.postComment) {
      status.classList.add("error");
      status.textContent = "Websim credit checkout is unavailable on this page.";
      return;
    }
    buyButton.disabled = true;
    status.textContent = "Confirm the credit tip in the Websim window…";
    const nonce = `wb${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    try {
      const result = await window.websim.postComment({
        content: `Buy Webbux [${nonce}] tipping ${credits} credits (${amount} webbux)`,
        credits,
      });
      if (result?.error) throw new Error(result.error);
      status.textContent = "Finish confirming the tip in Websim to receive your Robux.";
      window.setTimeout(() => { buyButton.disabled = false; }, 120000);
    } catch (error) {
      status.classList.add("error");
      status.textContent = error?.message || "Could not open credit checkout.";
      buyButton.disabled = false;
    }
  }
  rows.forEach((row) => {
    const amount = Number(row.querySelector(".robux-downsell h4")?.textContent.replace(/[^\d]/g, "")) || 0;
    const button = row.querySelector(".robux-downsell button");
    button?.addEventListener("click", (event) => {
      event.preventDefault(); event.stopPropagation();
      input.value = String(amount); updatePrice(); buy(amount);
    });
    const monthlyButton = row.querySelector(".robux-upsell button");
    const monthlyLabel = monthlyButton?.querySelector("h4");
    if (monthlyLabel) monthlyLabel.querySelector(".font-small")?.remove();
    monthlyButton?.addEventListener("click", (event) => {
      event.preventDefault(); event.stopPropagation();
      const monthlyAmount = Number(monthlyButton.querySelector("h4")?.textContent.replace(/[^\d]/g, "")) || amount;
      input.value = String(monthlyAmount); updatePrice(); buy(monthlyAmount);
    });
  });
  buyButton.addEventListener("click", () => buy(input.value));
})();
