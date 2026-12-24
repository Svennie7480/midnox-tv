"use strict";

// Keep the remote on an enabled button in the current view, even after a DOM rebuild.
const AbyssNav = (() => {
  const app = document.querySelector("#app");
  const modal = document.querySelector("#modal");
  const selector = "button:not(:disabled)";
  const valid = (b) =>
    b &&
    b.matches(selector) &&
    b.getClientRects().length > 0 &&
    getComputedStyle(b).visibility === "visible" &&
    (modal.hidden ? !modal.contains(b) : modal.contains(b));
  const buttons = () => [...(modal.hidden ? document : modal).querySelectorAll(selector)].filter(valid);
  function primary() {
    if (!modal.hidden) return buttons()[0];
    if (app.querySelector(".horror-view")) {
      const first = [...app.querySelectorAll('[data-action="horror-answer"], [data-action="horror-next"]')].find(valid);
      if (first) return first;
    }
    if (app.querySelector(".station-view")) {
      for (const selector of [
        '[data-action="station-choice"]', '[data-action="station-puzzle"]',
        '[data-action="station-action"][data-id="search"]', '[data-action="station-action"][data-id="puzzle"]',
        '[data-action="station-move"]', '[data-action="station-return"]',
      ]) {
        const b = [...app.querySelectorAll(selector)].find(valid);
        if (b) return b;
      }
    }
    for (const action of ["start", "task", "epilogue-next", "next", "choose", "restart"]) {
      const b = [...app.querySelectorAll('[data-action="' + action + '"]')].find(valid);
      if (b) return b;
    }
    return [...app.querySelectorAll(selector)].find(valid) || buttons()[0];
  }
  function focus(b) {
    if (!valid(b)) return false;
    b.focus({ preventScroll: true });
    const r = b.getBoundingClientRect();
    if (r.top < 4 || r.bottom > innerHeight - 4 || r.left < 4 || r.right > innerWidth - 4) {
      b.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    return true;
  }
  function restore(old) {
    const b = old && buttons().find((x) => x.dataset.action === old.a && x.dataset.id === old.id);
    focus(b || primary());
  }
  function ensure() {
    if (document.activeElement && document.activeElement.tagName === "INPUT" && !modal.hidden) return;
    if (!valid(document.activeElement)) focus(primary());
  }
  function neighbor(act, key) {
    const r = act.getBoundingClientRect();
    const vertical = key === "ArrowUp" || key === "ArrowDown";
    const sign = key === "ArrowDown" || key === "ArrowRight" ? 1 : -1;
    const axis = (q) => (vertical ? (q.top + q.bottom) / 2 : (q.left + q.right) / 2);
    const cross = (q) => (vertical ? (q.left + q.right) / 2 : (q.top + q.bottom) / 2);
    const candidates = buttons()
      .filter((b) => b !== act)
      .map((b) => {
        const q = b.getBoundingClientRect();
        let forward = sign * (axis(q) - axis(r));
        let offset = Math.abs(cross(q) - cross(r));
        let overlap = vertical
          ? Math.min(r.right, q.right) - Math.max(r.left, q.left)
          : Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
        return { b, forward, offset, overlap };
      })
      .filter((o) => o.forward > 6 && (vertical || o.overlap > 0));
    // Vertical moves prefer the next visual row, horizontal moves stay in the same row.
    candidates.sort((a, b) => a.forward + a.offset * 0.45 - (b.forward + b.offset * 0.45));
    return candidates[0] && candidates[0].b;
  }
  function init(back) {
    document.addEventListener("keydown", (e) => {
      if (["Escape", "BrowserBack", "GoBack"].includes(e.key) || e.keyCode === 4) {
        e.preventDefault();
        back();
        return;
      }
      if (document.activeElement && document.activeElement.tagName === "INPUT") return;
      if (e.key === "Enter" || e.key === "Select" || e.keyCode === 23) {
        e.preventDefault();
        ensure();
        if (!e.repeat && valid(document.activeElement)) document.activeElement.click();
        return;
      }
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      ensure();
      const act = document.activeElement;
      if (!valid(act)) return;
      // The title page's entry points are a vertical stack; header is up only.
      if (app.querySelector(".home") && modal.hidden) {
        if (act.dataset.action === "start" && e.key === "ArrowDown") {
          focus(app.querySelector('[data-action="coop"]'));
          return;
        }
        if (act.dataset.action === "coop" && e.key === "ArrowUp") {
          focus(app.querySelector('[data-action="start"]'));
          return;
        }
      }
      focus(neighbor(act, e.key));
    });
    document.addEventListener("focusout", () => Promise.resolve().then(ensure));
    window.addEventListener("focus", ensure);
    // Re-rendering can remove a focused button without firing focusout.
    new MutationObserver(ensure).observe(app, { childList: true, subtree: true });
    new MutationObserver(ensure).observe(modal, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden"],
    });
  }
  return { init, focus, primary, restore, ensure };
})();
