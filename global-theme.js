/* Shared theme preference control and PWA bootstrap. */
(() => {
  "use strict";
  const THEME_KEY = "study-tracer-theme";
  const root = document.documentElement;
  const validThemes = new Set(["light", "dark", "system"]);

  const themeIcons = {
    light: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
    dark: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/></svg>',
    system: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'
  };

  const getPreference = () => {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return validThemes.has(value) ? value : "system";
    } catch (_) {
      return "system";
    }
  };

  const resolveTheme = preference => (
    preference === "system"
      ? (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : preference
  );

  const updateControl = (control, preference, resolved) => {
    if (!control) return;
    const readable = preference[0].toUpperCase() + preference.slice(1);
    const nextOrder = ["light", "dark", "system"];
    const nextPref = nextOrder[(nextOrder.indexOf(preference) + 1) % nextOrder.length];
    const nextLabel = nextPref[0].toUpperCase() + nextPref.slice(1);
    const iconSvg = themeIcons[preference] || themeIcons[resolved] || themeIcons.system;
    const existingLabel = control.querySelector(".at-nav-theme-label");

    if (control.dataset.themeControlIconOnly === "true" || !existingLabel) {
      control.innerHTML = iconSvg;
    } else {
      const existingSvg = control.querySelector("svg");
      if (existingSvg) existingSvg.outerHTML = iconSvg;
      else control.insertAdjacentHTML("afterbegin", iconSvg);
      existingLabel.textContent = readable;
    }

    const description = `Color theme: ${readable}. Click to switch to ${nextLabel}.`;
    control.setAttribute("aria-label", description);
    control.setAttribute("title", `Theme: ${readable} (switch to ${nextLabel})`);
    control.dataset.themeState = resolved;
  };

  const applyTheme = preference => {
    const resolved = resolveTheme(preference);
    root.dataset.theme = resolved;
    root.dataset.themePreference = preference;
    root.style.colorScheme = resolved;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = resolved === "dark" ? "#101010" : "#F1EFE8";
    document.querySelectorAll(".st-theme-control").forEach(control => {
      updateControl(control, preference, resolved);
    });
  };

  let preference = getPreference();
  applyTheme(preference);

  const installThemeControl = () => {
    if (!document.body) return;
    let control = document.querySelector(".st-theme-control");
    if (!control) {
      control = document.createElement("button");
      control.type = "button";
      control.className = "st-theme-control st-theme-control--floating";
      control.dataset.themeControlIconOnly = "true";
      const targetActions = document.querySelector(".st-nav-actions, .at-nav-actions");
      if (targetActions) {
        control.className = "st-theme-control at-nav-icon-button";
        targetActions.insertBefore(control, targetActions.querySelector("#menu-toggle, .st-menu-toggle") || null);
      } else {
        document.body.append(control);
      }
    }
    if (control.dataset.themeBound !== "true") {
      control.dataset.themeBound = "true";
      control.addEventListener("click", () => {
        const order = ["light", "dark", "system"];
        preference = order[(order.indexOf(preference) + 1) % order.length];
        try { localStorage.setItem(THEME_KEY, preference); } catch (_) {}
        applyTheme(preference);
      });
    }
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
  if (!document.querySelector("link[data-motion-system]")) {
    const motionStyles = document.createElement("link");
    motionStyles.rel = "stylesheet";
    motionStyles.href = "./motion-system.css";
    motionStyles.dataset.motionSystem = "true";
    document.head.append(motionStyles);
  }
  if (!document.querySelector("script[data-motion-system]")) {
    const motionScript = document.createElement("script");
    motionScript.src = "./motion-system.js";
    motionScript.dataset.motionSystem = "true";
    motionScript.defer = true;
    document.head.append(motionScript);
  }
})();
