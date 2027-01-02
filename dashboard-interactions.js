(() => {
  "use strict";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const HOLD_MS = 1500;
  let busy = new WeakSet();

  const setState = (button, state, label) => {
    button.dataset.interactionState = state;
    const status = button.querySelector(".dashboard-interaction-status");
    if (status) status.textContent = label || "";
    button.setAttribute("aria-busy", state === "loading" ? "true" : "false");
  };

  const runAction = async (button, action, successLabel, errorLabel) => {
    if (busy.has(button)) return;
    busy.add(button);
    setState(button, "loading", "Loading…");
    try {
      await action();
      setState(button, "success", successLabel || "Done");
      button.classList.add("is-success");
      setTimeout(() => {
        button.classList.remove("is-success");
        setState(button, "idle", "");
      }, 1200);
    } catch (error) {
      if (error?.name === "Cancelled") {
        setState(button, "idle", "");
        return;
      }
      setState(button, "error", errorLabel || error?.message || "Could not complete");
      setTimeout(() => setState(button, "idle", ""), 1800);
    } finally {
      busy.delete(button);
    }
  };

  const awaitEvent = (target, action) => new Promise((resolve, reject) => {
    const success = () => { cleanup(); resolve(); };
    const error = event => { cleanup(); reject(new Error(event.detail?.message || "Action failed")); };
    const cancel = () => { cleanup(); const error = new Error("Cancelled"); error.name = "Cancelled"; reject(error); };
    const cleanup = () => {
      target.removeEventListener("at-dashboard-action-success", success);
      target.removeEventListener("at-dashboard-action-error", error);
      target.removeEventListener("at-dashboard-action-cancel", cancel);
    };
    target.addEventListener("at-dashboard-action-success", success, { once: true });
    target.addEventListener("at-dashboard-action-error", error, { once: true });
    target.addEventListener("at-dashboard-action-cancel", cancel, { once: true });
    action();
  });

  const clickExisting = button => awaitEvent(button, () => {
    button.dataset.interactionExecuting = "true";
    button.click();
    delete button.dataset.interactionExecuting;
  });

  function enhanceHold(button, action, options = {}) {
    if (!button || button.dataset.holdEnhanced === "true") return;
    button.dataset.holdEnhanced = "true";
    button.classList.add("dashboard-hold-button");
    const original = button.innerHTML;
    button.innerHTML = '<span class="dashboard-hold-label">' + original + '</span><span class="dashboard-hold-progress" aria-hidden="true"></span><span class="dashboard-interaction-status" aria-live="polite"></span>';
    let start = 0;
    let frame = 0;
    let holding = false;
    const reset = () => {
      if (!holding && busy.has(button)) return;
      holding = false;
      cancelAnimationFrame(frame);
      button.style.setProperty("--hold-progress", "0%");
      button.dataset.interactionState = "idle";
    };
    const tick = now => {
      if (!holding) return;
      const progress = Math.min(1, (now - start) / HOLD_MS);
      button.style.setProperty("--hold-progress", (progress * 100) + "%");
      if (progress >= 1) {
        holding = false;
        cancelAnimationFrame(frame);
        runAction(button, action, options.successLabel, options.errorLabel);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    const begin = () => {
      if (busy.has(button) || holding) return;
      holding = true;
      start = performance.now();
      button.dataset.interactionState = "progress";
      frame = requestAnimationFrame(tick);
    };
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      event.preventDefault();
      begin();
    });
    window.addEventListener("pointerup", reset);
    window.addEventListener("pointercancel", reset);
    button.addEventListener("keydown", event => {
      if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
        event.preventDefault();
        begin();
      }
    });
    button.addEventListener("keyup", event => {
      if (event.key === "Enter" || event.key === " ") reset();
    });
    button.addEventListener("blur", reset);
    button.addEventListener("click", event => {
      if (button.dataset.interactionExecuting === "true") {
        delete button.dataset.interactionExecuting;
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    });
  }

  function enhanceDrag(button, action, options = {}) {
    if (!button || button.dataset.dragEnhanced === "true") return;
    button.dataset.dragEnhanced = "true";
    button.classList.add("dashboard-drag-button");
    const original = button.innerHTML;
    button.innerHTML = '<span class="dashboard-drag-label">' + original + '</span><span class="dashboard-drag-track" aria-hidden="true"><span class="dashboard-drag-fill"></span><span class="dashboard-drag-handle">›</span></span><span class="dashboard-interaction-status" aria-live="polite"></span>';
    const handle = button.querySelector(".dashboard-drag-handle");
    const track = button.querySelector(".dashboard-drag-track");
    let dragging = false;
    let startX = 0;
    let confirmOpen = false;
    const setProgress = progress => {
      const value = Math.max(0, Math.min(1, progress));
      button.style.setProperty("--drag-progress", (value * 100) + "%");
      track.dataset.progress = String(value);
      const rect = track.getBoundingClientRect();
      handle.style.left = (value * Math.max(0, rect.width - 28)) + "px";
    };
    const reset = () => {
      dragging = false;
      delete button.dataset.dragging;
      setProgress(0);
      button.dataset.interactionState = "idle";
    };
    const pointerStart = event => {
      if (event.button !== 0 || busy.has(button)) return;
      dragging = true;
      button.dataset.dragging = "true";
      startX = event.clientX;
      handle.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    };
    const pointerMove = event => {
      if (!dragging) return;
      const rect = track.getBoundingClientRect();
      const delta = event.clientX - startX;
      if (Math.abs(delta) < 5) return;
      event.preventDefault();
      setProgress(delta / Math.max(1, rect.width - 28));
    };
    const pointerEnd = () => {
      if (!dragging) return;
      dragging = false;
      delete button.dataset.dragging;
      const progress = Number(track.dataset.progress || 0);
      if (progress >= .9) runAction(button, action, options.successLabel, options.errorLabel);
      else reset();
    };
    handle.addEventListener("pointerdown", pointerStart);
    handle.addEventListener("pointermove", pointerMove);
    handle.addEventListener("pointerup", pointerEnd);
    handle.addEventListener("pointercancel", reset);
    button.addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      if (confirmOpen) {
        confirmOpen = false;
        runAction(button, action, options.successLabel, options.errorLabel);
      } else {
        confirmOpen = true;
        setState(button, "confirm", "Press Enter to confirm");
      }
    });
    button.addEventListener("click", event => {
      if (button.dataset.interactionExecuting === "true") {
        delete button.dataset.interactionExecuting;
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    });
  }

  const countUp = (node, duration = 300) => {
    if (!node || node.dataset.counted === "true") return;
    node.dataset.counted = "true";
    const text = node.textContent.trim();
    const match = text.match(/^(\d+)(%)?$/);
    if (!match) return;
    const target = Number(match[1]);
    const suffix = match[2] || "";
    if (reducedMotion.matches) { node.textContent = text; return; }
    const start = performance.now();
    const tick = now => {
      const progress = Math.min(1, (now - start) / duration);
      node.textContent = Math.round(target * progress) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  window.DashboardInteractions = Object.freeze({
    enhanceHold,
    enhanceDrag,
    countUp,
    clickExisting,
    awaitEvent
  });
})();
