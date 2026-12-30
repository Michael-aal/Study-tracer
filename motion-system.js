/* =========================================================================
   Academic Tracker — Central Motion & Interaction Utilities
   Dependency-free · 60fps rAF-throttled · Touch & reduced-motion aware
   ========================================================================= */
(() => {
  "use strict";

  const reduceQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)") || { matches: false };
  const finePointerQuery = window.matchMedia?.("(hover: hover) and (pointer: fine)") || { matches: false };

  const isReduced = () => Boolean(reduceQuery.matches);
  const canHoverTrack = () => Boolean(!reduceQuery.matches && finePointerQuery.matches);

  document.documentElement.classList.add("at-motion-ready");

  const CARD_SELECTOR = [
    ".st-feature-card",
    ".st-step",
    ".st-preview-card",
    ".dashboard-feature-card",
    ".dashboard-tool-tile",
    ".stats-grid > .card",
    ".ai-tool-card",
    ".planner-create-option",
    ".uni-stat",
    ".ev-video-card",
    ".mm-stat",
    "[data-motion-card]"
  ].join(",");

  const MAGNETIC_SELECTOR = [
    ".st-btn-primary",
    ".button.primary",
    ".submit-button",
    ".tutor-send-button",
    ".notes-create-btn",
    ".notes-save-btn",
    ".primary-tool-button",
    ".quiz-finish-button",
    ".quiz-next-button",
    ".ad-btn-primary",
    "[data-magnetic]"
  ].join(",");

  const REVEAL_SELECTOR = [
    ".st-feature-card",
    ".st-step",
    ".st-pillar",
    ".st-preview-card",
    ".st-photo-card",
    ".uni-stat",
    ".uni-chart-card",
    ".profile-layout > .card",
    ".dashboard-feature-card",
    ".dashboard-tools-panel",
    ".dashboard-streak-card",
    ".dashboard-snapshot-card",
    ".at-chart-card",
    ".tool-card",
    ".learning-card",
    ".resource-card",
    ".support-card",
    ".mm-panel",
    ".ev-video-card"
  ].join(",");

  /* -----------------------------------------------------------------------
     1. Scroll-Reveals & Chart Bar Reveals
     ----------------------------------------------------------------------- */
  let revealObserver = null;
  const ensureRevealObserver = () => {
    if (isReduced() || !("IntersectionObserver" in window)) return null;
    if (revealObserver) return revealObserver;
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add("is-visible");
        el.querySelectorAll(".at-bar-pending").forEach((bar, i) => {
          bar.style.transitionDelay = `${Math.min(i * 45, 270)}ms`;
          bar.classList.remove("at-bar-pending");
        });
        revealObserver.unobserve(el);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    return revealObserver;
  };

  const revealVisibleBars = () => {
    const bars = document.querySelectorAll(".at-chart-fill, .dashboard-coverage-track > span, .st-preview-track > i");
    if (isReduced() || !("IntersectionObserver" in window)) {
      bars.forEach(b => b.classList.remove("at-bar-pending"));
      return;
    }
    bars.forEach(bar => {
      if (bar.dataset.atBarBound === "true") return;
      bar.dataset.atBarBound = "true";
      const rect = bar.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
        bar.classList.remove("at-bar-pending");
      } else {
        bar.classList.add("at-bar-pending");
        const container = bar.closest(".at-chart-card, .dashboard-snapshot-card, .st-preview-card") || bar;
        ensureRevealObserver()?.observe(container);
      }
    });
  };

  const markReveals = () => {
    const obs = ensureRevealObserver();
    const candidates = document.querySelectorAll(REVEAL_SELECTOR);
    candidates.forEach((element, idx) => {
      if (element.dataset.atRevealBound === "true") return;
      element.dataset.atRevealBound = "true";
      if (!element.classList.contains("reveal") && !element.classList.contains("visible")) {
        element.classList.add("at-reveal");
      }
      element.style.setProperty("--at-stagger", `${(idx % 6) * 55}ms`);
      const rect = element.getBoundingClientRect();
      if (!obs || (rect.top < window.innerHeight * 0.96 && rect.bottom > 0)) {
        element.classList.add("is-visible");
        element.classList.add("visible");
      } else {
        obs.observe(element);
      }
    });
    revealVisibleBars();
  };

  /* -----------------------------------------------------------------------
     2. Delegated rAF-Throttled Pointer Engine (3D Tilt, Spotlight & Magnetic)
     ----------------------------------------------------------------------- */
  let activeCard = null;
  let activeMagnetic = null;
  let pointerRaf = 0;
  let lastPointer = null;

  const resetCard = card => {
    if (!card) return;
    card.classList.remove("is-tilting");
    card.style.setProperty("--at-tilt-x", "0deg");
    card.style.setProperty("--at-tilt-y", "0deg");
    card.style.setProperty("--at-spot-x", "50%");
    card.style.setProperty("--at-spot-y", "50%");
  };

  const resetMagnetic = btn => {
    if (!btn) return;
    btn.classList.remove("is-magnetized");
    btn.style.setProperty("--mx-btn", "0px");
    btn.style.setProperty("--my-btn", "0px");
  };

  const flushPointerFrame = () => {
    pointerRaf = 0;
    if (!lastPointer || !canHoverTrack()) return;
    const { target, x, y } = lastPointer;
    const nextCard = target?.closest?.(CARD_SELECTOR) || null;
    const nextBtn = target?.closest?.(MAGNETIC_SELECTOR) || null;

    if (activeCard && activeCard !== nextCard) resetCard(activeCard);
    if (nextCard) {
      const rect = nextCard.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const px = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
        const py = Math.max(0, Math.min(1, (y - rect.top) / rect.height));
        const maxTilt = nextCard.matches(".dashboard-tool-tile, .stats-grid > .card") ? 3.8 : 2.6;
        nextCard.classList.add("is-tilting");
        nextCard.style.setProperty("--at-spot-x", `${(px * 100).toFixed(1)}%`);
        nextCard.style.setProperty("--at-spot-y", `${(py * 100).toFixed(1)}%`);
        nextCard.style.setProperty("--at-tilt-x", `${((0.5 - py) * maxTilt).toFixed(2)}deg`);
        nextCard.style.setProperty("--at-tilt-y", `${((px - 0.5) * maxTilt).toFixed(2)}deg`);
        activeCard = nextCard;
      }
    } else {
      activeCard = null;
    }

    if (activeMagnetic && activeMagnetic !== nextBtn) resetMagnetic(activeMagnetic);
    if (nextBtn && !nextBtn.disabled) {
      const rect = nextBtn.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dx = Math.max(-5, Math.min(5, (x - (rect.left + rect.width / 2)) * 0.14));
        const dy = Math.max(-4, Math.min(4, (y - (rect.top + rect.height / 2)) * 0.18));
        nextBtn.dataset.atMagnetic = "true";
        nextBtn.classList.add("is-magnetized");
        nextBtn.style.setProperty("--mx-btn", `${dx.toFixed(2)}px`);
        nextBtn.style.setProperty("--my-btn", `${dy.toFixed(2)}px`);
        activeMagnetic = nextBtn;
      }
    } else {
      activeMagnetic = null;
    }
  };

  document.addEventListener("pointermove", event => {
    if (!canHoverTrack() || (event.pointerType && event.pointerType !== "mouse")) return;
    lastPointer = { target: event.target, x: event.clientX, y: event.clientY };
    if (!pointerRaf) pointerRaf = requestAnimationFrame(flushPointerFrame);
  }, { passive: true });

  document.addEventListener("pointerleave", () => {
    resetCard(activeCard); activeCard = null;
    resetMagnetic(activeMagnetic); activeMagnetic = null;
  });
  window.addEventListener("blur", () => {
    resetCard(activeCard); activeCard = null;
    resetMagnetic(activeMagnetic); activeMagnetic = null;
  });

  /* -----------------------------------------------------------------------
     3. Animated Numerical Counters (preserves commas, %, XP, days, units)
     ----------------------------------------------------------------------- */
  const parseNumeric = raw => {
    const text = String(raw || "").trim();
    const match = text.match(/^([^\d\-+]*)(\-?[\d,]+(?:\.\d+)?)(.*)$/);
    if (!match) return null;
    const prefix = match[1];
    const numStr = match[2];
    const suffix = match[3];
    const value = Number(numStr.replace(/,/g, ""));
    if (!Number.isFinite(value)) return null;
    const decimals = (numStr.split(".")[1] || "").length;
    const hasCommas = numStr.includes(",");
    return { prefix, value, suffix, decimals, hasCommas, raw: text };
  };

  const formatNumeric = (parsed, val) => {
    const fixed = parsed.decimals > 0 ? val.toFixed(parsed.decimals) : String(Math.round(val));
    const display = parsed.hasCommas
      ? Number(fixed).toLocaleString(undefined, { minimumFractionDigits: parsed.decimals, maximumFractionDigits: parsed.decimals })
      : fixed;
    return `${parsed.prefix}${display}${parsed.suffix}`;
  };

  const animateCounter = (element, targetText = null, opts = {}) => {
    if (!element) return;
    const raw = targetText !== null ? String(targetText) : element.textContent;
    const parsed = parseNumeric(raw);
    if (!parsed) {
      if (targetText !== null) element.textContent = raw;
      return;
    }
    if (isReduced() || opts.immediate) {
      element.textContent = parsed.raw;
      return;
    }
    const duration = opts.duration || 680;
    const fromVal = Number.isFinite(opts.from) ? opts.from : 0;
    const started = performance.now();
    element.dataset.atCounterTarget = parsed.raw;
    const tick = now => {
      if (element.dataset.atCounterTarget !== parsed.raw) return;
      const p = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      element.textContent = p < 1 ? formatNumeric(parsed, fromVal + (parsed.value - fromVal) * eased) : parsed.raw;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const bindCounters = () => {
    document.querySelectorAll(".stat-value, .uni-stat strong, .report-total, [data-motion-counter]").forEach(el => {
      const current = el.textContent.trim();
      if (!current || current === "—" || current === "--" || el.dataset.atCounterValue === current) return;
      const parsed = parseNumeric(current);
      if (!parsed || el.querySelector("*")) return;
      el.dataset.atCounterValue = current;
      if (isReduced()) return;
      if ("IntersectionObserver" in window) {
        const obs = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            obs.disconnect();
            animateCounter(el, current);
          });
        }, { threshold: 0.2 });
        obs.observe(el);
      } else {
        animateCounter(el, current);
      }
    });
  };

  /* -----------------------------------------------------------------------
     4. Explicit Progress Rings (NEVER alters icon <circle> elements!)
     ----------------------------------------------------------------------- */
  const drawProgressRing = svgEl => {
    if (!svgEl) return;
    const circle = svgEl.querySelector(".at-ring-progress");
    if (!circle) return;
    const r = Number(circle.getAttribute("r") || 0);
    const pct = Math.max(0, Math.min(100, Number(svgEl.dataset.percent || 0)));
    const circumference = 2 * Math.PI * r;
    const targetOffset = circumference * (1 - pct / 100);
    circle.style.strokeDasharray = `${circumference}`;
    if (isReduced()) {
      circle.style.strokeDashoffset = `${targetOffset}`;
      return;
    }
    circle.style.strokeDashoffset = `${circumference}`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        circle.style.strokeDashoffset = `${targetOffset}`;
      });
    });
  };

  const createProgressRing = ({ percent = 0, size = 76, strokeWidth = 6, label = null, sublabel = "" } = {}) => {
    const safePct = Math.max(0, Math.min(100, Number(percent) || 0));
    const r = (size - strokeWidth) / 2;
    const wrap = document.createElement("div");
    wrap.className = "at-ring-wrap";
    wrap.style.width = `${size}px`;
    wrap.style.height = `${size}px`;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "at-ring-svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `${label ?? `${safePct}%`}${sublabel ? ` ${sublabel}` : ""}`);
    svg.dataset.percent = String(safePct);
    const track = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    track.setAttribute("class", "at-ring-track");
    track.setAttribute("cx", String(size / 2));
    track.setAttribute("cy", String(size / 2));
    track.setAttribute("r", String(r));
    track.setAttribute("stroke-width", String(strokeWidth));
    const prog = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    prog.setAttribute("class", "at-ring-progress");
    prog.setAttribute("cx", String(size / 2));
    prog.setAttribute("cy", String(size / 2));
    prog.setAttribute("r", String(r));
    prog.setAttribute("stroke-width", String(strokeWidth));
    svg.append(track, prog);
    const center = document.createElement("div");
    center.className = "at-ring-label";
    const strong = document.createElement("strong");
    strong.textContent = label !== null ? String(label) : `${Math.round(safePct)}%`;
    center.append(strong);
    if (sublabel) {
      const small = document.createElement("small");
      small.textContent = sublabel;
      center.append(small);
    }
    wrap.append(svg, center);
    drawProgressRing(svg);
    return wrap;
  };

  /* -----------------------------------------------------------------------
     5. Sliding Sidebar Active Indicator & Segmented Control Pill Indicator
     ----------------------------------------------------------------------- */
  let indicatorResizeObs = null;

  const updateSidebarIndicator = () => {
    const nav = document.querySelector("#at-app-sidebar .at-app-sidebar-nav");
    if (!nav) return;
    let indicator = nav.querySelector(".at-sidebar-indicator");
    if (!indicator) {
      indicator = document.createElement("span");
      indicator.className = "at-sidebar-indicator";
      indicator.setAttribute("aria-hidden", "true");
      nav.append(indicator);
    }
    const active = nav.querySelector(".at-app-sidebar-link.is-active, .at-app-sidebar-link[aria-current='page']");
    if (!active || active.offsetParent === null) {
      indicator.classList.remove("is-visible");
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const itemRect = active.getBoundingClientRect();
    const y = itemRect.top - navRect.top + nav.scrollTop + Math.max(6, (itemRect.height - 26) / 2);
    const h = Math.max(18, itemRect.height - 14);
    indicator.style.height = `${h.toFixed(1)}px`;
    indicator.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    indicator.classList.add("is-visible");
  };

  const updateTabIndicators = () => {
    document.querySelectorAll(".st-pathway-tabs, .planner-filters, [data-tab-group]").forEach(group => {
      const active = group.querySelector(".active, [aria-selected='true'], [aria-pressed='true']");
      if (!active) return;
      group.classList.add("at-has-tab-indicator");
      let pill = group.querySelector(":scope > .at-tab-indicator");
      if (!pill) {
        pill = document.createElement("span");
        pill.className = "at-tab-indicator";
        pill.setAttribute("aria-hidden", "true");
        group.prepend(pill);
      }
      const groupRect = group.getBoundingClientRect();
      const itemRect = active.getBoundingClientRect();
      if (itemRect.width <= 0 || itemRect.height <= 0) {
        pill.style.opacity = "0";
        return;
      }
      const x = itemRect.left - groupRect.left;
      const y = itemRect.top - groupRect.top;
      pill.style.width = `${itemRect.width.toFixed(1)}px`;
      pill.style.height = `${itemRect.height.toFixed(1)}px`;
      pill.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      pill.style.opacity = "1";
      group.classList.add("is-indicator-ready");
      if (!group.dataset.atTabBound) {
        group.dataset.atTabBound = "true";
        group.addEventListener("click", () => requestAnimationFrame(updateTabIndicators));
      }
    });
  };

  const updateIndicators = () => {
    updateSidebarIndicator();
    updateTabIndicators();
  };

  /* -----------------------------------------------------------------------
     6. Scroll-Aware Header Blur & Elevation
     ----------------------------------------------------------------------- */
  let scrollRaf = 0;
  const syncHeaderScroll = () => {
    scrollRaf = 0;
    const scrolled = window.scrollY > 12;
    document.querySelectorAll(".at-global-header, .st-header").forEach(header => {
      if (scrolled) header.dataset.scrolled = "true";
      else delete header.dataset.scrolled;
    });
  };
  window.addEventListener("scroll", () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(syncHeaderScroll);
  }, { passive: true });

  /* -----------------------------------------------------------------------
     7. Shared Interactive Chart Tooltip (mouse + keyboard focus)
     ----------------------------------------------------------------------- */
  let tooltipEl = null;
  const getTooltip = () => {
    if (tooltipEl) return tooltipEl;
    tooltipEl = document.createElement("div");
    tooltipEl.className = "at-chart-tooltip";
    tooltipEl.setAttribute("role", "tooltip");
    document.body.append(tooltipEl);
    return tooltipEl;
  };
  const showTooltip = (target, text, clientX, clientY) => {
    if (!text) return;
    const tip = getTooltip();
    tip.textContent = text;
    tip.classList.add("is-visible");
    const rect = target.getBoundingClientRect();
    const x = Number.isFinite(clientX) ? clientX : rect.left + rect.width / 2;
    const y = Number.isFinite(clientY) ? clientY : rect.top;
    const tipW = tip.offsetWidth || 160;
    const left = Math.max(12, Math.min(window.innerWidth - tipW - 12, x - tipW / 2));
    const top = Math.max(12, y - (tip.offsetHeight || 34) - 12);
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  };
  const hideTooltip = () => tooltipEl?.classList.remove("is-visible");

  const TOOLTIP_SELECTOR = ".dashboard-heatmap-day, .at-chart-row, .at-assessment-chart-row, .uni-chart-row, [data-chart-tip]";
  document.addEventListener("pointerover", event => {
    const el = event.target.closest?.(TOOLTIP_SELECTOR);
    if (!el) return;
    const text = el.dataset.chartTip || el.getAttribute("aria-label") || el.getAttribute("title");
    if (!text) return;
    if (el.getAttribute("title")) { el.dataset.atOrigTitle = el.getAttribute("title"); el.removeAttribute("title"); }
    showTooltip(el, text, event.clientX, event.clientY);
  }, { passive: true });
  document.addEventListener("pointerout", event => {
    if (event.target.closest?.(TOOLTIP_SELECTOR)) hideTooltip();
  }, { passive: true });
  document.addEventListener("focusin", event => {
    const el = event.target.closest?.(TOOLTIP_SELECTOR);
    if (!el) return;
    const text = el.dataset.chartTip || el.getAttribute("aria-label") || el.dataset.atOrigTitle;
    if (text) showTooltip(el, text);
  });
  document.addEventListener("focusout", event => {
    if (event.target.closest?.(TOOLTIP_SELECTOR)) hideTooltip();
  });

  /* -----------------------------------------------------------------------
     8. Expanding Search, Toast Stack, Dialog Polish & Theme Toggle Pop
     ----------------------------------------------------------------------- */
  const enhanceSearch = () => {
    document.querySelectorAll(".notes-search, .ev-search-row, [data-expanding-search]").forEach(el => {
      el.classList.add("at-search-expand");
    });
  };

  let toastStack = null;
  const toast = (message, type = "accent", duration = 3200) => {
    if (!message) return;
    if (!toastStack) {
      toastStack = document.createElement("div");
      toastStack.className = "at-toast-stack";
      toastStack.setAttribute("aria-live", "polite");
      toastStack.setAttribute("aria-atomic", "true");
      document.body.append(toastStack);
    }
    const item = document.createElement("div");
    item.className = `at-toast is-${type}`;
    const dot = document.createElement("span");
    dot.className = "at-toast-dot";
    dot.setAttribute("aria-hidden", "true");
    const copy = document.createElement("span");
    copy.textContent = String(message);
    item.append(dot, copy);
    toastStack.append(item);
    window.setTimeout(() => {
      item.classList.add("is-leaving");
      window.setTimeout(() => item.remove(), 200);
    }, duration);
  };

  /* Progressive word reveal ONLY for live newly received AI Tutor responses */
  let activeStreamCancel = null;
  const streamText = (container, renderMarkdownFn, fullText, onDone) => {
    if (activeStreamCancel) { activeStreamCancel(); activeStreamCancel = null; }
    const text = String(fullText || "");
    if (!container || isReduced() || text.length < 40) {
      renderMarkdownFn(container, text);
      onDone?.();
      return;
    }
    const words = text.split(/(\s+)/);
    const total = words.length;
    const step = Math.max(2, Math.ceil(total / 42));
    let idx = 0;
    let cancelled = false;
    const finish = () => {
      if (cancelled) return;
      cancelled = true;
      activeStreamCancel = null;
      container.removeEventListener("click", finish);
      renderMarkdownFn(container, text);
      onDone?.();
    };
    activeStreamCancel = finish;
    container.addEventListener("click", finish, { once: true });
    const tick = () => {
      if (cancelled) return;
      idx = Math.min(total, idx + step);
      const partial = words.slice(0, idx).join("");
      renderMarkdownFn(container, partial);
      if (idx < total) {
        const cursor = document.createElement("span");
        cursor.className = "at-streaming-cursor";
        cursor.setAttribute("aria-hidden", "true");
        const last = container.lastElementChild || container;
        last.append(cursor);
        window.setTimeout(() => requestAnimationFrame(tick), 26);
      } else {
        finish();
      }
    };
    tick();
  };

  const swapClass = (el, className) => {
    if (!el || isReduced()) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  };

  /* Theme toggle icon pop */
  document.addEventListener("click", event => {
    const toggle = event.target.closest?.(".st-theme-control, .at-nav-theme-toggle");
    if (!toggle || isReduced()) return;
    requestAnimationFrame(() => {
      const svg = toggle.querySelector("svg");
      if (svg) swapClass(svg, "at-icon-swap");
    });
  });

  /* Subtle same-origin page exit fallback when View Transitions API is unavailable */
  const supportsVT = "startViewTransition" in document && CSS.supports?.("view-transition-name: none");
  if (!supportsVT) {
    document.addEventListener("click", event => {
      if (isReduced() || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href]");
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const href = link.getAttribute("href") || "";
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) return;
      let targetUrl;
      try { targetUrl = new URL(link.href, location.href); } catch { return; }
      if (targetUrl.origin !== location.origin) return;
      if (targetUrl.pathname === location.pathname && targetUrl.search === location.search) return;
      event.preventDefault();
      document.documentElement.classList.add("at-page-leaving");
      window.setTimeout(() => { location.href = targetUrl.href; }, 140);
    });
    window.addEventListener("pageshow", () => {
      document.documentElement.classList.remove("at-page-leaving");
    });
  }

  /* Tutor message entrance & quiz answer tactile pop */
  const enhanceDynamicNodes = () => {
    document.querySelectorAll(".tutor-chat-messages .tutor-message").forEach(message => {
      if (message.dataset.atEntered === "true") return;
      message.dataset.atEntered = "true";
      message.classList.add("at-tutor-message-enter");
      if (message.classList.contains("tutor-message-student")) message.classList.add("at-student");
    });
    document.querySelectorAll(".quiz-answer-option, .answer-option").forEach(option => {
      if (option.dataset.atAnswerBound === "true") return;
      option.dataset.atAnswerBound = "true";
      option.addEventListener("click", () => swapClass(option, "at-answer-selected"));
    });
    document.querySelectorAll(".at-ring-svg[data-percent]").forEach(svg => {
      if (svg.dataset.atRingDrawn === "true") return;
      svg.dataset.atRingDrawn = "true";
      drawProgressRing(svg);
    });
  };

  /* -----------------------------------------------------------------------
     9. Controlled Refresh (NO attribute-observing infinite loop!)
     ----------------------------------------------------------------------- */
  let refreshQueued = false;
  const refresh = () => {
    if (refreshQueued) return;
    refreshQueued = true;
    requestAnimationFrame(() => {
      refreshQueued = false;
      markReveals();
      bindCounters();
      enhanceSearch();
      enhanceDynamicNodes();
      updateIndicators();
      syncHeaderScroll();
    });
  };

  const attachObservers = () => {
    if ("ResizeObserver" in window && !indicatorResizeObs) {
      indicatorResizeObs = new ResizeObserver(() => requestAnimationFrame(updateIndicators));
      const sidebar = document.querySelector("#at-app-sidebar");
      if (sidebar) indicatorResizeObs.observe(sidebar);
      document.querySelectorAll(".st-pathway-tabs, .planner-filters").forEach(g => indicatorResizeObs.observe(g));
    }
    if ("MutationObserver" in window && document.body) {
      const domObserver = new MutationObserver(mutations => {
        const hasNewElement = mutations.some(m => m.addedNodes.length > 0);
        if (hasNewElement) refresh();
      });
      domObserver.observe(document.body, { childList: true, subtree: true });
    }
  };

  const init = () => {
    refresh();
    attachObservers();
    window.addEventListener("resize", () => requestAnimationFrame(updateIndicators), { passive: true });
    window.addEventListener("load", () => {
      updateIndicators();
      refresh();
    }, { once: true });
    reduceQuery.addEventListener?.("change", () => {
      if (isReduced()) {
        resetCard(activeCard); activeCard = null;
        resetMagnetic(activeMagnetic); activeMagnetic = null;
      }
      refresh();
    });
  };

  window.StudyTracerMotion = {
    animateCounter,
    createProgressRing,
    drawProgressRing,
    toast,
    streamText,
    refresh,
    updateIndicators,
    swapClass,
    isReducedMotion: isReduced
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
