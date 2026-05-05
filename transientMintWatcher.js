/*
 * Transient mint watcher
 *
 * Use:
 * 1. Open the Transient mint page while connected with your wallet.
 * 2. Open DevTools Console.
 * 3. Paste this whole file and press Enter.
 * 4. Leave the tab open and active.
 *
 * This script clicks the site's Purchase buttons as soon as they become enabled.
 * It does not store private keys or seed phrases. Your wallet extension will
 * still ask you to review and confirm the transaction.
 */
(() => {
  'use strict';

  const CONFIG = {
    quantity: 1,
    dryRun: false,
    pollMs: 80,
    modalPollMs: 80,
    maxModalWaitMs: 20_000,
    clickJitterMs: 0,
    preferredNetworkText: 'Ethereum',
    logEveryMs: 1_000,
  };

  const state = {
    armed: true,
    clickedMain: false,
    clickedModal: false,
    startedAt: Date.now(),
    lastLogAt: 0,
  };

  const visible = (el) => {
    if (!el) return false;
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return (
      style.visibility !== 'hidden' &&
      style.display !== 'none' &&
      Number(style.opacity || 1) > 0 &&
      rect.width > 0 &&
      rect.height > 0
    );
  };

  const text = (el) => (el?.innerText || el?.textContent || '').replace(/\s+/g, ' ').trim();

  const isDisabled = (el) =>
    !el ||
    el.disabled ||
    el.getAttribute('aria-disabled') === 'true' ||
    el.classList.contains('disabled') ||
    window.getComputedStyle(el).pointerEvents === 'none';

  const allButtons = () =>
    Array.from(document.querySelectorAll('button, [role="button"]')).filter(visible);

  const purchaseButtons = () =>
    allButtons().filter((el) => /\bpurchase\b/i.test(text(el)));

  const enabledPurchaseButton = () =>
    purchaseButtons().find((el) => !isDisabled(el));

  const setQuantity = () => {
    const inputs = Array.from(document.querySelectorAll('input[type="number"], input[inputmode="numeric"]'));
    for (const input of inputs) {
      if (!visible(input) || isDisabled(input)) continue;
      input.focus();
      input.value = String(CONFIG.quantity);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
    return false;
  };

  const click = async (el, label) => {
    if (!el) return false;
    const delay = Number(CONFIG.clickJitterMs || 0);
    if (delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, Math.floor(Math.random() * delay)));
    }

    console.log(`[mint-watcher] ${CONFIG.dryRun ? 'dry run: would click' : 'clicking'} ${label}`, el);
    if (!CONFIG.dryRun) {
      el.scrollIntoView({ block: 'center', inline: 'center' });
      el.click();
    }
    return true;
  };

  const pickPreferredNetwork = async () => {
    if (!CONFIG.preferredNetworkText) return false;
    const networkButton = allButtons().find((el) =>
      text(el).toLowerCase().includes(CONFIG.preferredNetworkText.toLowerCase())
    );
    if (!networkButton || isDisabled(networkButton)) return false;
    return click(networkButton, `network: ${CONFIG.preferredNetworkText}`);
  };

  const waitForModalAndPurchase = async () => {
    const deadline = Date.now() + CONFIG.maxModalWaitMs;
    while (Date.now() < deadline && state.armed && !state.clickedModal) {
      setQuantity();
      await pickPreferredNetwork();

      const enabled = enabledPurchaseButton();
      if (enabled) {
        state.clickedModal = await click(enabled, 'modal Purchase');
        if (state.clickedModal) return true;
      }

      await new Promise((resolve) => setTimeout(resolve, CONFIG.modalPollMs));
    }
    console.warn('[mint-watcher] modal purchase button was not found before timeout');
    return false;
  };

  const pageStatus = () => {
    const body = document.body.innerText.replace(/\s+/g, ' ');
    const countdown = body.match(/SALE STARTS:\s*([0-9:]+)/i)?.[1];
    const minted = body.match(/([0-9,]+)\s*\/\s*([0-9,]+)\s*MINTED/i)?.[0];
    const sale = body.match(/(PUBLIC SALE LIVE|MINT NOT STARTED|SALE STARTS)/i)?.[1];
    return [sale, countdown && `countdown ${countdown}`, minted].filter(Boolean).join(' | ');
  };

  const tick = async () => {
    if (!state.armed) return;

    const now = Date.now();
    if (now - state.lastLogAt >= CONFIG.logEveryMs) {
      state.lastLogAt = now;
      console.log(`[mint-watcher] watching: ${pageStatus() || 'waiting for page state'}`);
    }

    setQuantity();
    const mainButton = enabledPurchaseButton();
    if (!mainButton || state.clickedMain) return;

    state.clickedMain = await click(mainButton, 'main Purchase');
    if (state.clickedMain) {
      await waitForModalAndPurchase();
      state.armed = false;
      console.log('[mint-watcher] transaction request should now be in your wallet; review and confirm it there');
    }
  };

  const interval = window.setInterval(() => {
    tick().catch((error) => console.error('[mint-watcher] tick failed', error));
  }, CONFIG.pollMs);

  const observer = new MutationObserver(() => {
    tick().catch((error) => console.error('[mint-watcher] mutation tick failed', error));
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });

  window.transientMintWatcher = {
    config: CONFIG,
    state,
    stop() {
      state.armed = false;
      window.clearInterval(interval);
      observer.disconnect();
      console.log('[mint-watcher] stopped');
    },
  };

  console.log('[mint-watcher] armed. Edit transientMintWatcher.config if needed; run transientMintWatcher.stop() to cancel.');
  tick().catch((error) => console.error('[mint-watcher] first tick failed', error));
})();
