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
    if (themeColor) themeColor.content = resolved === "dark" ? "#000000" : "#F1EFE8";
    document.querySelectorAll(".at-theme-select, .st-theme-control").forEach(control => {
      if (control.matches("select")) control.value = preference;
      else control.setAttribute("aria-label", `Color theme: ${preference[0].toUpperCase() + preference.slice(1)}.`);
    });
    document.querySelectorAll(".at-mobile-nav").forEach(bottom => {
      if (window.matchMedia("(max-width: 760px)").matches) {
        bottom.style.setProperty("display", "grid", "important");
      } else {
        bottom.style.setProperty("display", "none", "important");
      }
    });
  };

  let preference = getPreference();
  applyTheme(preference);

  const installThemeControl = () => {
    if (!document.body) return;
    document.querySelectorAll(".st-theme-control").forEach(control => control.remove());
    const target = document.querySelector(".at-nav-actions, .st-nav-actions, .ad-topbar-right");
    let select = document.querySelector(".at-theme-select");
    if (!select) {
      select = document.createElement("select");
      select.className = "at-theme-select";
      select.setAttribute("aria-label", "Theme: Light, Dark or System");
      select.innerHTML = '<option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>';
      select.addEventListener("change", () => {
        preference = validThemes.has(select.value) ? select.value : "system";
        try { localStorage.setItem(THEME_KEY, preference); } catch (_) {}
        applyTheme(preference);
      });
    }
    select.value = preference;
    if (target) {
      select.classList.remove("at-theme-floating");
      if (select.parentElement !== target) target.insertBefore(select, target.firstChild);
    } else {
      select.classList.add("at-theme-floating");
      if (!select.parentElement) document.body.append(select);
    }
    applyTheme(preference);
  };

  window.ATSyncThemeControl = installThemeControl;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installThemeControl, { once: true });
  } else {
    installThemeControl();
  }
  window.addEventListener("load", installThemeControl, { once: true });

  // Relocate floating control into header if navigation mounts after DOMContentLoaded.
  if ("MutationObserver" in window) {
    const navObserver = new MutationObserver(() => {
      const target = document.querySelector(".at-nav-actions, .st-nav-actions, .ad-topbar-right");
      const floating = document.querySelector(".at-theme-select.at-theme-floating");
      if (target && floating) {
        installThemeControl();
        navObserver.disconnect();
      }
    });
    const startObs = () => {
      if (document.body) navObserver.observe(document.body, { childList: true, subtree: true });
    };
    if (document.body) startObs();
    else document.addEventListener("DOMContentLoaded", startObs, { once: true });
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
