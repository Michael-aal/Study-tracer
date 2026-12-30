/* Shared, dependency-free Study Tracer icon set. */
(() => {
  "use strict";
  const paths = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    brain: '<path d="M12 18V5"/><path d="M15 13a4 4 0 0 1-3-4 4 4 0 0 1-3 4"/><path d="M18 7a3 3 0 0 0-6-2 3 3 0 0 0-6 2 3 3 0 0 0-1 5 3 3 0 0 0 2 5 3 3 0 0 0 5 2 3 3 0 0 0 5-2 3 3 0 0 0 2-5 3 3 0 0 0-1-5Z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5V22M8 7h8M8 11h8"/>',
    chart: '<path d="M3 3v18h18"/><path d="M8 16v-4M13 16V7M18 16V9"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    messages: '<path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    play: '<path d="m9 6 10 6-10 6z"/>',
    language: '<path d="M4 5h10M9 3v2c0 5-2 8-5 10M6 9c1 2 3 4 6 5M14 20l4-10 4 10M15.5 16h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    trend: '<path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/>',
    memory: '<path d="M12 3a4 4 0 0 0-7 3 4 4 0 0 0-1 7 4 4 0 0 0 4 7h4V3Z"/><path d="M12 3a4 4 0 0 1 7 3 4 4 0 0 1 1 7 4 4 0 0 1-4 7h-4"/>',
    university: '<path d="m2 9 10-6 10 6-10 6L2 9Z"/><path d="M6 11v6c4 3 8 3 12 0v-6M22 9v7"/>',
    signout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    theme: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    home: '<path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/>',
    focus: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    notification: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    quiz: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h5M8 16h3"/>',
    notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>',
    planner: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    attach: '<path d="M8 12.5 14.8 5.7a3.2 3.2 0 0 1 4.5 4.5l-8.1 8.1a5 5 0 0 1-7.1-7.1l8.2-8.1"/>',
    microphone: '<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/>',
    send: '<path d="m4 4 16 8-16 8 3-8-3-8Z"/><path d="M7 12h13"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m18 6-12 12M6 6l12 12"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
    trophy: '<path d="M8 4h8v4a4 4 0 0 1-8 0V4Z"/><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 12v5M8 21h8M9 17h6"/>',
    spark: '<path d="m12 3 2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1L12 3Z"/>',
    example: '<path d="M4 5h16v14H4z"/><path d="M8 9h8M8 12h8M8 15h5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.2 1.8c-1.1 1-1.8 1.2-1.8 3M12 17h.01"/>',
    install: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 7v8m-3-3 3 3 3-3M8 17h8"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
  };
  const byLabel = label => {
    const value = String(label || "").toLowerCase();
    if (/dashboard|overview|home/.test(value)) return "dashboard";
    if (/user|account/.test(value)) return "user";
    if (/ai|tutor|quiz|memory|revision/.test(value)) return "brain";
    if (/english|language/.test(value)) return "language";
    if (/exam|semester|period|focus|timer/.test(value)) return "clock";
    if (/level|progress|report|analytics|score|audit|activity/.test(value)) return "trend";
    if (/video|watch/.test(value)) return "video";
    if (/course|subject|book|result|notes/.test(value)) return "book";
    if (/setting|backup|profile|recovery|password|security/.test(value)) return "settings";
    if (/sign out|logout/.test(value)) return "signout";
    if (/university|institution/.test(value)) return "university";
    if (/notification/.test(value)) return "notification";
    return "book";
  };
  const textGlyphs = new Map([
    ["✦", "spark"], ["✧", "spark"], ["✴", "spark"], ["✨", "spark"],
    ["★", "star"], ["☆", "star"], ["⭐", "star"],
    ["→", "arrow"], ["➜", "arrow"], ["➝", "arrow"], ["›", "arrow"],
    ["←", "arrowLeft"], ["‹", "arrowLeft"],
    ["×", "close"], ["✕", "close"], ["✖", "close"],
    ["✓", "check"], ["✔", "check"],
    ["⌕", "search"], ["🔎", "search"],
    ["⚙", "settings"], ["⌁", "focus"], ["◎", "focus"], ["◉", "focus"], ["ⓘ", "help"]
  ]);
  const mojibakeGlyphs = new Map([
    ["ï¼‹", "plus"], ["â†’", "arrow"], ["â†", "arrowLeft"],
    ["âœ¦", "spark"], ["âœ“", "check"], ["âœ•", "close"], ["â–¶", "play"],
    ["âŒ•", "search"], ["â§‰", "copy"], ["âŒ«", "trash"], ["â—‡", "shield"], ["â—ˆ", "shield"],
    ["âŒ‘", "lock"]
  ]);
  const accessibleNames = {
    arrow: "Continue",
    arrowLeft: "Back",
    brain: "AI learning",
    book: "Learning resource",
    check: "Complete",
    chart: "View chart",
    close: "Close",
    copy: "Copy",
    dashboard: "Dashboard",
    focus: "Focus",
    help: "Help",
    home: "Home",
    install: "Install app",
    language: "Language",
    lock: "Secure access",
    menu: "Open menu",
    more: "More options",
    notification: "Notifications",
    notes: "Notes",
    plus: "Add",
    planner: "Study planner",
    search: "Search",
    signout: "Sign out",
    settings: "Settings",
    shield: "Security",
    spark: "Highlight",
    star: "Favorite",
    trash: "Delete",
    trophy: "Achievements",
    university: "University",
    user: "User",
    video: "Video"
  };
  const svg = (name, options = {}) => {
    const key = paths[name] ? name : byLabel(name);
    const size = [16, 20, 24].includes(Number(options.size)) ? Number(options.size) : 20;
    const className = options.className ? ` class="${String(options.className).replace(/["<>]/g, "")}"` : "";
    return `<svg${className} viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" data-icon-system="${key}">${paths[key]}</svg>`;
  };
  const createIcon = (name, size = 20) => {
    const template = document.createElement("template");
    template.innerHTML = svg(name, { size, className: "st-inline-icon" });
    return template.content.firstElementChild;
  };
  const replaceBoundaryGlyph = element => {
    if (!element.matches("button, a") || element.querySelector("svg")) return;
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const value = node.textContent;
      const trimmed = value.trimStart();
      const leading = [...mojibakeGlyphs].find(([glyph]) => trimmed.startsWith(glyph));
      if (leading) {
        const start = value.indexOf(trimmed);
        node.textContent = value.slice(0, start) + trimmed.slice(leading[0].length).replace(/^\s+/, "");
        element.insertBefore(createIcon(leading[1], 16), node);
        return;
      }
      const trailing = [...mojibakeGlyphs].find(([glyph]) => value.trimEnd().endsWith(glyph));
      if (trailing) {
        node.textContent = value.trimEnd().slice(0, -trailing[0].length);
        element.append(createIcon(trailing[1], 16));
        return;
      }
    }
  };
  const render = (slot, name, size = 20) => {
    slot.innerHTML = svg(name || slot.dataset.icon || slot.getAttribute("aria-label") || slot.textContent, { size });
  };
  const normalizeIcons = scope => {
    const root = scope || document;
    const query = selector => {
      const matches = root.querySelectorAll(selector);
      return root.nodeType === Node.ELEMENT_NODE && root.matches(selector) ? [root, ...matches] : matches;
    };
    query("[data-icon]").forEach(slot => render(slot, slot.dataset.icon));
    query("svg:not([data-icon-system])").forEach(mark => {
      const current = Number(mark.getAttribute("width") || 20);
      const size = current <= 17 ? 16 : current <= 22 ? 20 : 24;
      mark.setAttribute("width", String(size));
      mark.setAttribute("height", String(size));
      mark.setAttribute("stroke-width", "1.8");
      if (!mark.hasAttribute("aria-hidden") && !mark.closest("button[aria-label],a[aria-label]")) mark.setAttribute("aria-hidden", "true");
      mark.setAttribute("focusable", "false");
    });
    query('button, a, span, i, em, [aria-hidden="true"], [class*="icon"], button > span:first-child, a > span:first-child').forEach(element => {
      if (element.matches("svg") || element.querySelector("svg")) return;
      const glyph = element.textContent.trim();
      const owner = element.closest("button, a");
      const isMojibakeGlyph = /^[âï][^\s]{1,6}$/.test(glyph);
      const canInfer = element.matches('[aria-hidden="true"], [class*="icon"], button > span:first-child, a > span:first-child') && isMojibakeGlyph;
      const name = textGlyphs.get(glyph) || mojibakeGlyphs.get(glyph) || (canInfer
        ? byLabel([owner?.textContent, element.className].filter(Boolean).join(" "))
        : "");
      if (!name) return;
      element.innerHTML = svg(name);
      if (element.matches("button, a") && !element.hasAttribute("aria-label") && !element.hasAttribute("title")) {
        element.setAttribute("aria-label", accessibleNames[name]);
      }
    });
    query("button, a").forEach(replaceBoundaryGlyph);
    query("button, a").forEach(element => {
      if (element.innerText.trim() || element.hasAttribute("aria-label") || element.hasAttribute("title")) return;
      const icon = element.querySelector("svg[data-icon-system]");
      const name = icon && accessibleNames[icon.dataset.iconSystem];
      if (name) element.setAttribute("aria-label", name);
    });
  };
  window.StudyTracerIcons = Object.freeze({ paths, svg, render, byLabel });
  document.querySelectorAll(".nav-link").forEach(link => {
    const slot = link.querySelector(".sidebar-icon");
    if (slot) render(slot, slot.dataset.icon || byLabel(link.getAttribute("aria-label") || link.textContent));
  });
  normalizeIcons(document);
  if (document.body) {
    new MutationObserver(records => records.forEach(record => {
      record.addedNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE) normalizeIcons(node);
      });
    })).observe(document.body, { childList: true, subtree: true });
  }
})();
