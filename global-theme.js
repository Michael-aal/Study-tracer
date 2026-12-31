/* Study Tracer shared theme controller. Theme is initialized by theme-init.js before styles. */
(() => {
  "use strict";
  const root = document.documentElement;
  const KEY = "study-tracer-theme";
  const valid = new Set(["light", "dark", "system"]);
  const getPreference = () => {
    try {
      const value = localStorage.getItem(KEY);
      return valid.has(value) ? value : "system";
    } catch (_) { return "system"; }
  };
  const resolve = preference => preference === "system"
    ? (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : preference;
  const applyTheme = preference => {
    const theme = resolve(preference);
    root.dataset.theme = theme;
    root.dataset.themePreference = preference;
    root.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "dark" ? "#000000" : "#F1EFE8";
    document.querySelectorAll(".at-theme-select").forEach(control => {
      if (control.value !== preference) control.value = preference;
    });
  };

  let preference = getPreference();
  applyTheme(preference);

  // The central token stylesheet must load after page-specific CSS so its
  // semantic tokens and contrast rules are authoritative on every route.
  if (!document.querySelector('link[data-study-tracer-tokens]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("tokens.css", document.baseURI).href;
    link.dataset.studyTracerTokens = "true";
    document.head.appendChild(link);
  }

  const installThemeControl = () => {
    const target = document.querySelector(".at-nav-actions, .st-nav-actions, .ad-topbar-right");
    if (!target || target.querySelector(".at-theme-select")) return;
    const select = document.createElement("select");
    select.className = "at-theme-select";
    select.setAttribute("aria-label", "Choose colour theme");
    select.innerHTML = '<option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>';
    select.value = preference;
    select.addEventListener("change", () => {
      preference = valid.has(select.value) ? select.value : "system";
      try { localStorage.setItem(KEY, preference); } catch (_) {}
      applyTheme(preference);
    });
    target.insertBefore(select, target.firstChild);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installThemeControl, { once: true });
  } else installThemeControl();

  if ("MutationObserver" in window && document.body) {
    const observer = new MutationObserver(() => {
      const target = document.querySelector(".at-nav-actions, .st-nav-actions, .ad-topbar-right");
      if (target && !target.querySelector(".at-theme-select")) installThemeControl();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  const media = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
  if (media && media.addEventListener) media.addEventListener("change", () => {
    if (preference === "system") applyTheme(preference);
  });
  window.addEventListener("storage", event => {
    if (event.key !== KEY) return;
    preference = valid.has(event.newValue) ? event.newValue : "system";
    applyTheme(preference);
  });

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    window.__AT_DEFERRED_INSTALL_PROMPT = event;
  });
  if (!document.querySelector('link[rel="manifest"]')) {
    const manifest = document.createElement("link");
    manifest.rel = "manifest";
    manifest.href = "manifest.webmanifest";
    document.head.appendChild(manifest);
  }
  if (!document.querySelector('link[data-pwa-install-styles]')) {
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "pwa-install.css";
    style.dataset.pwaInstallStyles = "true";
    document.head.appendChild(style);
  }
  if (!document.querySelector('script[data-pwa-install]')) {
    const script = document.createElement("script");
    script.src = "pwa-install.js";
    script.dataset.pwaInstall = "true";
    script.defer = true;
    document.head.appendChild(script);
  }
})();