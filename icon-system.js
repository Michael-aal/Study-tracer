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
    signout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>'
  };
  const byLabel = (label) => {
    const value = String(label || "").toLowerCase();
    if (/dashboard|overview|home/.test(value)) return "dashboard";
    if (/ai|quiz|memory|revision/.test(value)) return "brain";
    if (/english|language/.test(value)) return "language";
    if (/exam|semester|period/.test(value)) return "clock";
    if (/level|progress|report|analytics/.test(value)) return "trend";
    if (/video|watch/.test(value)) return "video";
    if (/course|subject|score|result/.test(value)) return "book";
    if (/setting|backup|profile/.test(value)) return "settings";
    if (/sign out|logout/.test(value)) return "signout";
    if (/university|institution/.test(value)) return "university";
    return "book";
  };
  const render = (slot, name) => {
    const key = paths[name] ? name : byLabel(slot.getAttribute("aria-label") || slot.textContent);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    Object.entries({viewBox:"0 0 24 24",width:"19",height:"19",fill:"none",stroke:"currentColor","stroke-width":"1.8","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true","focusable":"false","data-icon-system":key}).forEach(([attr,value])=>svg.setAttribute(attr,value));
    svg.innerHTML = paths[key];
    slot.replaceChildren(svg);
  };
  document.querySelectorAll("[data-icon]").forEach(slot => render(slot, slot.dataset.icon));
  document.querySelectorAll(".nav-link").forEach(link => {
    const slot = link.querySelector(".sidebar-icon");
    if (slot) render(slot, slot.dataset.icon || byLabel(link.getAttribute("aria-label") || link.textContent));
  });
})();