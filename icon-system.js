/* Consistent, dependency-free Lucide-style icons for dashboard navigation. */
(() => {
  "use strict";
  const paths = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    brain: '<path d="M12 18V5"/><path d="M15 13a4 4 0 0 1-3-4 4 4 0 0 1-3 4"/><path d="M18 7a3 3 0 0 0-6-2 3 3 0 0 0-6 2 3 3 0 0 0-1 5 3 3 0 0 0 2 5 3 3 0 0 0 5 2 3 3 0 0 0 5-2 3 3 0 0 0 2-5 3 3 0 0 0-1-5Z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5V22M8 7h8M8 11h8"/>',
    chart: '<path d="M3 3v18h18"/><path d="M8 16v-4M13 16V7M18 16v-7"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    messages: '<path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    language: '<path d="M4 5h10M9 3v2c0 5-2 8-5 10M6 9c1 2 3 4 6 5M14 20l4-10 4 10M15.5 16h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    trend: '<path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/>',
    memory: '<path d="M12 3a4 4 0 0 0-7 3 4 4 0 0 0-1 7 4 4 0 0 0 4 7h4V3Z"/><path d="M12 3a4 4 0 0 1 7 3 4 4 0 0 1 1 7 4 4 0 0 1-4 7h-4"/>',
    university: '<path d="m2 9 10-6 10 6-10 6L2 9Z"/><path d="M6 11v6c4 3 8 3 12 0v-6M22 9v7"/>',
    signout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    theme: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
    notification: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    quiz: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h5M8 16h3"/>',
    planner: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>',
    focus: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    attach: '<path d="M8 12.5 14.8 5.7a3.2 3.2 0 0 1 4.5 4.5l-8.1 8.1a5 5 0 0 1-7.1-7.1l8.2-8.1"/>',
    send: '<path d="m4 4 16 8-16 8 3-8-3-8Z"/><path d="M7 12h13"/>',
    microphone: '<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    close: '<path d="m18 6-12 12M6 6l12 12"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    spark: '<path d="m12 3 2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1L12 3Z"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    trophy: '<path d="M8 4h8v4a4 4 0 0 1-8 0V4Z"/><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 12v5M8 21h8M9 17h6"/>',
    install: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 7v8m-3-3 3 3 3-3M8 17h8"/>'
  };
  const byLabel = (label) => {
    const value = String(label || "").toLowerCase();
    if (/dashboard|overview|home/.test(value)) return "dashboard";
    if (/ai|tutor|quiz|memory|revision/.test(value)) return "brain";
    if (/english|language/.test(value)) return "language";
    if (/exam|semester|period/.test(value)) return "clock";
    if (/level|progress|report|analytics/.test(value)) return "trend";
    if (/video|watch/.test(value)) return "video";
    if (/notification/.test(value)) return "notification";
    if (/focus|timer/.test(value)) return "focus";
    if (/planner|calendar|schedule/.test(value)) return "planner";
    if (/note/.test(value)) return "notes";
    if (/menu|more/.test(value)) return "menu";
    if (/theme|appearance/.test(value)) return "theme";
    if (/attach|file/.test(value)) return "attach";
    if (/send/.test(value)) return "send";
    if (/microphone|voice|dictat/.test(value)) return "microphone";
    if (/course|subject|score|result/.test(value)) return "book";
    if (/setting|backup|profile/.test(value)) return "settings";
    if (/sign out|logout/.test(value)) return "signout";
    if (/university|institution/.test(value)) return "university";
    return "book";
  };
  const render = (slot, name, size = 20) => {
    const key = paths[name] ? name : byLabel(slot.dataset.icon || slot.getAttribute("aria-label") || slot.textContent);
    const iconSize = [16,20,24].includes(Number(size)) ? Number(size) : 20;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    Object.entries({viewBox:"0 0 24 24",width:String(iconSize),height:String(iconSize),fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true","focusable":"false","data-icon-system":key}).forEach(([attr,value])=>svg.setAttribute(attr,value));
    svg.innerHTML = paths[key];
    slot.replaceChildren(svg);
  };
  document.querySelectorAll("[data-icon]").forEach(slot => render(slot, slot.dataset.icon, Number(slot.dataset.iconSize) || 20));
  document.querySelectorAll(".nav-link").forEach(link => {
    const slot = link.querySelector(".sidebar-icon");
    if (slot) render(slot, slot.dataset.icon || byLabel(link.getAttribute("aria-label") || link.textContent));
  });
  window.StudyTracerIcons = Object.freeze({ paths, render, byLabel });
})();
