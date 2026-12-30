/* Shared theme preference control and PWA bootstrap. */
(() => {
  "use strict";
  const THEME_KEY = "study-tracer-theme";
  const root = document.documentElement;
  const validThemes = new Set(["light", "dark", "system"]);

  const getPreference = () => {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return validThemes.has(value) ? value : "system";
    } catch (_) {
      return "system";
    }
  };
  const applyTheme = preference => {
    const resolved = preference === "system"
      ? (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : preference;
    root.dataset.theme = resolved;
    root.dataset.themePreference = preference;
    root.style.colorScheme = resolved;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = resolved === "dark" ? "#080808" : "#F8F8F5";
    const control = document.querySelector(".st-theme-control");
    if (control) {
      const readable = preference[0].toUpperCase() + preference.slice(1);
      control.textContent = `Theme: ${readable}`;
      control.setAttribute("aria-label", `Color theme: ${readable}. Activate to switch theme.`);
      control.title = `Color theme: ${readable}`;
    }
  };

  let preference = getPreference();
  applyTheme(preference);

  const installThemeControl = () => {
    if (!document.body || document.querySelector(".st-theme-control")) return;
    const control = document.createElement("button");
    control.type = "button";
    control.className = "st-theme-control";
    control.addEventListener("click", () => {
      const order = ["light", "dark", "system"];
      preference = order[(order.indexOf(preference) + 1) % order.length];
      try { localStorage.setItem(THEME_KEY, preference); } catch (_) {}
      applyTheme(preference);
    });
    document.body.append(control);
    applyTheme(preference);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installThemeControl, { once: true });
  } else {
    installThemeControl();
  }

  const systemTheme = window.matchMedia?.("(prefers-color-scheme: dark)");
  systemTheme?.addEventListener?.("change", () => {
    if (preference === "system") applyTheme(preference);
  });
  window.addEventListener("storage", event => {
    if (event.key !== THEME_KEY) return;
    preference = validThemes.has(event.newValue) ? event.newValue : "system";
    applyTheme(preference);
  });

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    window.__AT_DEFERRED_INSTALL_PROMPT = event;
  });

  if (!document.querySelector('link[rel="manifest"]')) {
    const manifestLink = document.createElement("link");
    manifestLink.rel = "manifest";
    manifestLink.href = "./manifest.webmanifest";
    document.head.append(manifestLink);
  }
  if (!document.querySelector('link[rel="icon"]')) {
    const iconLink = document.createElement("link");
    iconLink.rel = "icon";
    iconLink.type = "image/svg+xml";
    iconLink.href = "./assets/icon.svg";
    document.head.append(iconLink);
  }
  if (!document.querySelector("link[data-pwa-install-styles]")) {
    const installStyles = document.createElement("link");
    installStyles.rel = "stylesheet";
    installStyles.href = "./pwa-install.css";
    installStyles.dataset.pwaInstallStyles = "true";
    document.head.append(installStyles);
  }
  if (!document.querySelector("script[data-pwa-install]")) {
    const installScript = document.createElement("script");
    installScript.src = "./pwa-install.js";
    installScript.dataset.pwaInstall = "true";
    document.head.append(installScript);
  }
})();
