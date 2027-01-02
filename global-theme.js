/* Shared saved theme control and PWA install prompt handling. */
(() => {
  "use strict";
  const THEME_KEY = "study-tracer-theme";
  const themes = ["light", "dark", "system"];
  const themeNames = { light: "Light", dark: "Dark", system: "System" };
  const root = document.documentElement;
  const systemQuery = window.matchMedia?.("(prefers-color-scheme: dark)");

  function preference() {
    const value = root.dataset.themePreference;
    return themes.includes(value) ? value : "system";
  }

  function apply(value) {
    const selected = themes.includes(value) ? value : "system";
    const resolved = selected === "system" ? (systemQuery?.matches ? "dark" : "light") : selected;
    root.dataset.themePreference = selected;
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
    try { localStorage.setItem(THEME_KEY, selected); } catch (_) {}
    const color = document.querySelector('meta[name="theme-color"]');
    if (color) color.content = resolved === "dark" ? "#101010" : "#F1EFE8";
    document.querySelectorAll(".st-theme-control").forEach(control => {
      const label = themeNames[selected];
      const labelNode = control.querySelector(".at-nav-theme-label, .st-theme-label");
      if (labelNode) labelNode.textContent = label;
      control.setAttribute("aria-label", `Color theme: ${label}. Activate to change theme.`);
      control.title = `Color theme: ${label}`;
      control.setAttribute("aria-live", "polite");
    });
    document.querySelectorAll(".at-theme-segmented [data-theme-value]").forEach(segment => {
      segment.setAttribute("aria-pressed", String(segment.dataset.themeValue === resolved));
    });
  }

  function bindControl(control) {
    if (!control || control.dataset.themeControlBound === "true") return;
    control.dataset.themeControlBound = "true";
    control.addEventListener("click", () => {
      const current = preference();
      apply(themes[(themes.indexOf(current) + 1) % themes.length]);
    });
  }

  function bindThemeSegment(segment) {
    if (!segment || segment.dataset.themeSegmentBound === "true") return;
    segment.dataset.themeSegmentBound = "true";
    segment.addEventListener("click", () => {
      const selected = segment.dataset.themeValue;
      if (selected === "light" || selected === "dark") apply(selected);
    });
  }

  function addThemeControl() {
    const segmentedControls = document.querySelectorAll(".at-theme-segmented");
    if (segmentedControls.length) {
      segmentedControls.forEach(control => control.querySelectorAll('[data-theme-value="light"], [data-theme-value="dark"]').forEach(bindThemeSegment));
      apply(preference());
      return;
    }
    const existing = document.querySelector(".st-theme-control");
    if (existing) {
      bindControl(existing);
      apply(preference());
      return;
    }
    const actions = document.querySelector("body.st-landing .st-nav-action-links") || document.querySelector(".st-nav-actions");
    const button = document.createElement("button");
    button.type = "button";
    button.className = `st-theme-control${actions ? "" : " st-theme-control--floating"}`;
    button.innerHTML = '<span class="st-theme-icon" aria-hidden="true"></span><span class="st-theme-label"></span>';
    bindControl(button);
    if (actions) actions.append(button);
    else document.body.append(button);
    window.StudyTracerIcons?.render(button.querySelector(".st-theme-icon"), "theme", 20);
    apply(preference());
  }

  function ensurePwaAssets() {
    if (!document.querySelector('link[rel="manifest"]')) {
      const link = document.createElement("link");
      link.rel = "manifest";
      link.href = "./manifest.webmanifest";
      document.head.append(link);
    }
    if (!document.querySelector('link[rel="icon"]')) {
      const link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/svg+xml";
      link.href = "./assets/icon.svg";
      document.head.append(link);
    }
    if (!document.querySelector("[data-pwa-install-styles]")) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "./pwa-install.css";
      link.dataset.pwaInstallStyles = "true";
      document.head.append(link);
    }
    if (!document.querySelector("[data-pwa-install]")) {
      const script = document.createElement("script");
      script.src = "./pwa-install.js";
      script.dataset.pwaInstall = "true";
      document.head.append(script);
    }
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    window.__AT_DEFERRED_INSTALL_PROMPT = event;
  });
  ensurePwaAssets();
  document.addEventListener("DOMContentLoaded", addThemeControl, { once: true });
  document.querySelectorAll(".st-theme-control").forEach(bindControl);
  systemQuery?.addEventListener?.("change", () => { if (preference() === "system") apply("system"); });
  apply(preference());
})();
