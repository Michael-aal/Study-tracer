/* Shared navigation for all Academic Tracker app routes. */
(() => {
  "use strict";
  if (document.body.classList.contains("at-has-global-navigation")) return;
  const initialFile = location.pathname.split("/").pop() || "dashboard.html";
  if (["index.html","login.html","register.html","admin-login.html","reset-password.html"].includes(initialFile)) return;
  document.body.classList.add("at-has-global-navigation");

  const routes = [
    ["Dashboard","dashboard.html","home"],
    ["Subjects","dashboard.html?view=subjects","subjects"],
    ["Scores","dashboard.html?view=scores","scores"],
    ["Reports","dashboard.html?view=reports","reports"],
    ["Focus Shield","dashboard.html?view=focus","focus"],
    ["AI Tutor","ai-tutor.html","tutor"],
    ["Only Quiz","ai-quiz-setup.html","quiz"],
    ["Challenge","challenge.html","challenge"],
    ["English Studio","english-studio.html","learn"],
    ["Memory Mastery","memory-mastery.html","memory"],
    ["Educational Videos","educational-videos.html","videos"],
    ["Study Planner","study-plan.html","planner"],
    ["My Notes","notes.html","notes"],
    ["Notes Summary","notes-summary.html","notes"],
    ["Level Up","level-up.html","more"],
    ["University Dashboard","university-dashboard.html","university"],
    ["Notifications","notifications.html?source=tracker","notifications"],
    ["Support & Messages","support.html","support"]
  ];
  const account = (() => { try { return JSON.parse(localStorage.getItem("academic-tracker-user") || "{}"); } catch { return {}; } })();
  const isHigherTrack = account.educationTrack === "HIGHER";
  if (isHigherTrack) {
    const dashboardIndex = routes.findIndex(route => route[1] === "dashboard.html");
    if (dashboardIndex >= 0) routes.splice(dashboardIndex, 1, ["University Dashboard", "university-dashboard.html", "university"]);
    for (let i = routes.length - 1; i >= 0; i--) {
      if (["Subjects", "Scores", "Reports"].includes(routes[i][0]) || (routes[i][0] === "University Dashboard" && i !== dashboardIndex)) routes.splice(i, 1);
    }
  } else {
    for (let i = routes.length - 1; i >= 0; i--) if (routes[i][0] === "University Dashboard") routes.splice(i, 1);
  }

  const inlineIconPaths = {
    home:'<path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    focus:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    theme:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    brain:'<path d="M12 18V5"/><path d="M15 13a4 4 0 0 1-3-4 4 4 0 0 1-3 4"/><path d="M18 7a3 3 0 0 0-6-2 3 3 0 0 0-6 2 3 3 0 0 0-1 5 3 3 0 0 0 2 5 3 3 0 0 0 5 2 3 3 0 0 0 5-2 3 3 0 0 0 2-5 3 3 0 0 0-1-5Z"/>',
    trophy:'<path d="M8 4h8v4a4 4 0 0 1-8 0V4Z"/><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 12v5M8 21h8M9 17h6"/>',
    quiz:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h5M8 16h3"/>',
    book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5V22M8 7h8M8 11h8"/>',
    chart:'<path d="M3 3v18h18"/><path d="M8 16v-4M13 16V7M18 16V9"/>',
    video:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    memory:'<path d="M12 3a4 4 0 0 0-7 3 4 4 0 0 0-1 7 4 4 0 0 0 4 7h4V3Z"/><path d="M12 3a4 4 0 0 1 7 3 4 4 0 0 1 1 7 4 4 0 0 1-4 7h-4"/>',
    planner:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    notes:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/>',
    university:'<path d="m2 9 10-6 10 6-10 6L2 9Z"/><path d="M6 11v6c4 3 8 3 12 0v-6M22 9v7"/>',
    notification:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    messages:'<path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 0 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 0 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 0 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/>',
    install:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 7v8m-3-3 3 3 3-3M8 17h8"/>',
    more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
  };
  const iconAliases = { home:"home", search:"search", focus:"focus", menu:"menu", theme:"theme", user:"user", learn:"brain", challenge:"trophy", quiz:"quiz", subjects:"book", scores:"chart", reports:"chart", tutor:"brain", videos:"video", memory:"memory", planner:"planner", notes:"notes", university:"university", notifications:"notification", support:"messages", settings:"settings", install:"install", more:"more" };
  const icon = name => {
    const key = iconAliases[name] || "more";
    if (window.StudyTracerIcons?.svg) return window.StudyTracerIcons.svg(key, { size: 20 });
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (inlineIconPaths[key] || inlineIconPaths.more) + '</svg>';
  };
  const file = location.pathname.split("/").pop() || "dashboard.html";
  if (file.startsWith("admin-")) routes.push(["Admin AI","admin-ai.html","more"],["Admin setup","admin-setup.html","more"],["Admin support","admin-support.html","more"]);
  const authPage = file === "login.html" || file === "register.html";
  const brandMarkSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16 9.5 10.5 13.5 13 20 6.5"/><circle cx="20" cy="6.5" r="1.4" fill="currentColor" stroke="none"/></svg>';
  let currentTitle = (document.title || "Academic Tracker").replace(/^(?:Academic Tracker|Academic Tracker)\s*[·|—-]\s*/i, "").replace(/\s*[·|—-]\s*(?:Academic Tracker|Academic Tracker).*$/i, "").trim() || "Workspace";
  if (initialFile === "ai-tutor.html") currentTitle = "AI Tutor";
  const header = document.createElement("header");
  header.className = "at-global-header";
  header.setAttribute("aria-label","Academic Tracker navigation");
  header.innerHTML = `
    <a class="at-nav-brand" href="${isHigherTrack ? "university-dashboard.html" : "dashboard.html"}" aria-label="Academic Tracker home">
      <span class="at-nav-brand-mark" aria-hidden="true">${brandMarkSvg}</span><span class="at-nav-brand-name">Academic <span>Tracker</span></span>
    </a>
    <p class="at-nav-page-title" aria-current="page"></p>
    <form class="at-nav-search" id="at-nav-search" role="search">
      <span class="at-nav-search-icon" aria-hidden="true">${icon("search")}</span>
      <input id="at-nav-search-input" type="search" autocomplete="off" placeholder="Search pages" aria-label="Search existing pages" aria-controls="at-nav-search-results">
      <div class="at-nav-search-results" id="at-nav-search-results" hidden></div>
    </form>
    <div class="at-nav-actions">
      <button class="at-nav-icon-button at-nav-notification-button" id="at-nav-notifications" type="button" aria-label="Notifications" title="Notifications"><span class="at-nav-notification-icon">${icon("notifications")}</span><span class="at-nav-notification-dot" id="at-nav-notification-dot" hidden></span></button>
      <a class="at-nav-icon-button at-nav-profile-link" href="profile.html" aria-label="Profile &amp; settings" title="Profile &amp; settings">${icon("user")}</a>
      <button class="at-nav-icon-button st-theme-control at-nav-theme-toggle" id="at-nav-theme-toggle" type="button" aria-label="Color theme: System. Click to switch theme." title="Color theme: System">${icon("theme")}<span class="at-nav-theme-label">System</span></button>
      <button class="at-nav-icon-button" id="at-nav-menu-toggle" type="button" aria-label="Open page menu" aria-expanded="false" aria-controls="at-nav-menu">${icon("menu")}</button>
    </div>
    <div class="at-nav-popover at-nav-menu" id="at-nav-menu" hidden>
      <div class="at-nav-menu-heading">Your workspace</div>
      ${routes.map(([label,href,key]) => `<a href="${href}" data-at-route="${href}">${icon(key)}<span>${label}</span></a>`).join("")}
      <div class="at-nav-menu-separator"></div>
      <div class="at-nav-menu-heading">App</div>
      <button type="button" id="at-nav-install-app" data-at-install-app>${icon("install")}<span>Install as App</span></button>
      <div class="at-nav-menu-separator"></div>
      <a href="index.html">Website home</a>
      <div class="at-nav-menu-separator"></div>
      <div class="at-nav-menu-heading">Account</div>
      <a href="profile.html">Profile &amp; settings</a>
      <a href="support.html">Help &amp; support</a>
      ${authPage ? '<a href="login.html">Log in</a><a href="register.html">Create account</a>' : '<button type="button" id="at-nav-signout" class="at-nav-danger">Sign out</button>'}
    </div>
    `;
  const titleNode = header.querySelector(".at-nav-page-title");
  titleNode.textContent = currentTitle;
  document.body.insertBefore(header, document.body.firstChild);

  const searchForm = header.querySelector("#at-nav-search");
  const searchInput = header.querySelector("#at-nav-search-input");
  const searchResults = header.querySelector("#at-nav-search-results");
  const searchableRoutes = [
    ["Dashboard","dashboard.html"], ["AI Tutor","ai-tutor.html"], ["Notes","notes.html"],
    ["Quiz","ai-quiz-setup.html"], ["Study Plan","study-plan.html"], ["Videos","educational-videos.html"],
    ["Profile","profile.html"], ["Settings","dashboard.html?view=settings"],
    ["English Studio","english-studio.html"], ["Memory Mastery","memory-mastery.html"],
    ["Notifications","notifications.html"], ["Support","support.html"]
  ];
  const closeSearchResults = () => { searchResults.hidden = true; };
  searchForm?.addEventListener("submit", event => event.preventDefault());
  searchInput?.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    if (!query) { closeSearchResults(); return; }
    const matches = searchableRoutes.filter(([label]) => label.toLowerCase().includes(query)).slice(0, 6);
    searchResults.replaceChildren();
    if (!matches.length) {
      const empty = document.createElement("a");
      empty.href = "#";
      empty.textContent = "No matching existing pages";
      empty.addEventListener("click", event => event.preventDefault());
      searchResults.append(empty);
    } else {
      matches.forEach(([label, href]) => {
        const link = document.createElement("a");
        link.href = href;
        link.textContent = label;
        searchResults.append(link);
      });
    }
    searchResults.hidden = false;
  });
  searchInput?.addEventListener("keydown", event => {
    if (event.key === "Escape") { closeSearchResults(); searchInput.blur(); }
  });
  document.addEventListener("click", event => {
    if (!searchForm?.contains(event.target)) closeSearchResults();
  });
  document.querySelectorAll(".st-theme-control--floating").forEach(node => node.remove());

  // Keep legacy handlers in the DOM, but prevent duplicate headers and navigation.
  document.querySelectorAll("header:not(.at-global-header)").forEach(el => {
    el.classList.add("at-legacy-header");
    el.setAttribute("aria-hidden","true");
  });
  document.querySelectorAll(".mobile-nav, .ai-mobile-menu, .ai-global-nav").forEach(el => {
    el.classList.add("at-legacy-sidebar");
    el.setAttribute("aria-hidden","true");
  });

  const bottom = document.createElement("nav");
  bottom.className = "at-mobile-nav";
  bottom.setAttribute("aria-label","Primary mobile navigation");
  bottom.innerHTML = `
    <a href="${isHigherTrack ? "university-dashboard.html" : "dashboard.html"}" data-at-bottom="home">${icon("home")}<span class="at-nav-label">Home</span></a>
    <a href="ai-learning.html" data-at-bottom="learn">${icon("learn")}<span class="at-nav-label">Learn</span></a>
    <a href="study-plan.html" data-at-bottom="planner">${icon("planner")}<span class="at-nav-label">Plan</span></a>
    <a href="profile.html" data-at-bottom="profile">${icon("user")}<span class="at-nav-label">Profile</span></a>
    <button type="button" id="at-nav-more-toggle" data-at-bottom="more" aria-label="Open more pages" aria-expanded="false" aria-controls="at-nav-menu">${icon("more")}<span class="at-nav-label">More</span></button>`;
  document.body.appendChild(bottom);

  // Universal notes access is available on every authenticated app page.
  const notesScript = document.createElement("script");
  notesScript.src = "universal-notes.js";
  notesScript.defer = true;
  document.body.appendChild(notesScript);

  const menuToggle = header.querySelector("#at-nav-menu-toggle");
  const menu = header.querySelector("#at-nav-menu");
  const moreToggle = bottom.querySelector("#at-nav-more-toggle");
  const notificationToggle = header.querySelector("#at-nav-notifications");
  if (!localStorage.getItem("academic-tracker-token")) notificationToggle.hidden = true;
  notificationToggle.addEventListener("click", () => { window.location.href = "notifications.html?source=tracker"; });
  const installButton = menu.querySelector("#at-nav-install-app");

  // In-app notification badge + lightweight live polling. No browser/OS notifications are used.
  const notificationDot = header.querySelector("#at-nav-notification-dot");
  const notificationApiBase = (window.AT_API_BASE || "https://academic-tracker-0b2q.onrender.com").replace(/\/$/, "");
  const notificationToken = () => localStorage.getItem("academic-tracker-token") || "";
  let notificationBootstrapped = false;
  let latestNotificationId = null;
  let notificationPollBusy = false;
  let notificationToastTimer = null;
  const toast = document.createElement("aside");
  toast.className = "at-notification-toast";
  toast.hidden = true;
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.innerHTML = '<span class="at-notification-toast-mark" aria-hidden="true">✦</span><span class="at-notification-toast-copy"><strong></strong><small></small></span><button type="button" aria-label="Dismiss notification">×</button>';
  document.body.appendChild(toast);
  const showNotificationToast = item => {
    if (!item || file === "notifications.html" || document.visibilityState !== "visible") return;
    toast.querySelector("strong").textContent = item.title || "New notification";
    toast.querySelector("small").textContent = item.body || "Open your notification center to read this update.";
    toast.hidden = false;
    toast.onclick = event => {
      if (event.target.closest("button")) { toast.hidden = true; return; }
      window.location.href = "notifications.html?source=tracker&id=" + encodeURIComponent(item.id);
    };
    clearTimeout(notificationToastTimer);
    notificationToastTimer = setTimeout(() => { toast.hidden = true; }, 9000);
  };
  const pollNotifications = async () => {
    const token = notificationToken();
    if (!token || notificationPollBusy) { if (!token) notificationDot.hidden = true; return; }
    notificationPollBusy = true;
    try {
      const response = await fetch(notificationApiBase + "/api/notifications?limit=5&unread=true&context=tracker", {
        headers: { Authorization: "Bearer " + token, "Cache-Control": "no-store" },
        cache: "no-store"
      });
      if (response.status === 401) { notificationDot.hidden = true; return; }
      if (!response.ok) return;
      const data = await response.json();
      const unreadTotal = Number(data.unreadCount) || 0;
      notificationDot.hidden = unreadTotal === 0;
      notificationToggle.setAttribute("aria-label", unreadTotal ? "Notifications, " + unreadTotal + " unread" : "Notifications");
      notificationToggle.title = unreadTotal ? unreadTotal + " unread notification" + (unreadTotal === 1 ? "" : "s") : "Notifications";
      const newest = Array.isArray(data.notifications) ? data.notifications[0] : null;
      if (!notificationBootstrapped) {
        latestNotificationId = newest?.id || null;
        notificationBootstrapped = true;
      } else if (newest && newest.id !== latestNotificationId) {
        latestNotificationId = newest.id;
      }
      const ageMs = newest?.createdAt ? Date.now() - new Date(newest.createdAt).getTime() : Infinity;
      let alreadyToasted = "";
      try { alreadyToasted = sessionStorage.getItem("at-last-notification-toast") || ""; } catch (_) {}
      if (newest && !newest.readAt && ageMs >= 0 && ageMs < 180000 && alreadyToasted !== newest.id && document.visibilityState === "visible") {
        try { sessionStorage.setItem("at-last-notification-toast", newest.id); } catch (_) {}
        showNotificationToast(newest);
      }
    } catch (_) {
      // Keep the app usable when temporarily offline; the next poll retries.
    } finally {
      notificationPollBusy = false;
    }
  };
  toast.querySelector("button").addEventListener("click", event => { event.stopPropagation(); toast.hidden = true; });
  pollNotifications();
  window.setInterval(pollNotifications, 20000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pollNotifications(); });
  window.addEventListener("focus", pollNotifications);
  window.addEventListener("at-notifications-updated", pollNotifications);

  let lastMenuTrigger = null;
  const setOpen = (target, trigger, open) => {
    target.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (target === menu) document.body.classList.toggle("at-nav-menu-open", open);
  };
  const closeAll = () => {
    document.body.classList.remove("at-nav-menu-open");
    setOpen(menu,menuToggle,false);
    moreToggle.setAttribute("aria-expanded","false");
    lastMenuTrigger = null;
  };
  menuToggle.addEventListener("click", () => {
    const open = menu.hidden;
    closeAll();
    setOpen(menu,menuToggle,open);
    moreToggle.setAttribute("aria-expanded",String(open));
    if (open) lastMenuTrigger = menuToggle;
  });
  moreToggle.addEventListener("click", () => {
    const open = menu.hidden;
    closeAll();
    setOpen(menu,menuToggle,open);
    moreToggle.setAttribute("aria-expanded",String(open));
    if (open) {
      lastMenuTrigger = moreToggle;
      menu.scrollTop = 0;
    }
  });
  installButton.addEventListener("click", () => {
    closeAll();
    if (typeof window.ATInstallApp === "function") {
      window.ATInstallApp();
      return;
    }
    const installScript = document.querySelector('script[data-pwa-install]');
    if (installScript) installScript.addEventListener("load", () => window.ATInstallApp?.(), { once: true });
  });
  window.addEventListener("at-pwa-install-ready", () => window.ATRefreshInstallUI?.());
  document.addEventListener("click", event => {
    if (!header.contains(event.target) && !bottom.contains(event.target)) closeAll();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !menu.hidden) {
      const trigger = lastMenuTrigger;
      closeAll();
      if (trigger && trigger.isConnected) trigger.focus();
    }
  });
  menu.querySelectorAll("a").forEach(a => a.addEventListener("click", closeAll));

  const currentView = new URLSearchParams(location.search).get("view");
  const normalizedFile = file === "ai-tutor.html" ? "ai-learning.html" : file === "quiz.html" ? "ai-quiz-setup.html" : file;
  const bottomTarget = (normalizedFile === "dashboard.html" || (isHigherTrack && normalizedFile === "university-dashboard.html")) ? "home" :
    normalizedFile === "study-plan.html" ? "planner" :
    normalizedFile === "ai-learning.html" ? "learn" :
    normalizedFile === "profile.html" ? "profile" : "more";
  bottom.querySelectorAll("[data-at-bottom]").forEach(el => {
    const active = el.dataset.atBottom === bottomTarget;
    if (active) { el.classList.add("at-nav-active"); el.setAttribute("aria-current","page"); }
  });
  menu.querySelectorAll("[data-at-route]").forEach(a => {
    const target = a.getAttribute("data-at-route");
    const active = target.split("?")[0] === file && (!target.includes("?") || target.endsWith("view=" + currentView));
    if (active) a.setAttribute("aria-current","page");
  });

  // Dashboard section shortcuts use the existing view handlers; preserve their behaviour.
  if (file === "dashboard.html" && currentView) {
    const selectView = () => {
      const control = document.querySelector('[data-view="' + CSS.escape(currentView) + '"]');
      if (control) control.click();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",selectView,{once:true});
    else selectView();
  }

  // Reuse the existing sign-out implementation rather than duplicating auth logic.
  const signOut = header.querySelector("#at-nav-signout");
  if (signOut) {
    const existingSignOut = document.querySelector("#signout, #mobile-signout, #quiz-signout, #profile-signout, #uni-signout, #signout-button, #logout-button, [data-action='signout']");
    if (!existingSignOut) signOut.hidden = true;
    else signOut.addEventListener("click", () => existingSignOut.click());
  }
  // Ensure theme controller is available on all application pages.
  if (!document.querySelector('script[data-global-theme], script[src$="global-theme.js"]')) {
    const themeScript = document.createElement("script");
    themeScript.src = "global-theme.js";
    themeScript.defer = true;
    themeScript.dataset.globalTheme = "true";
    document.head.appendChild(themeScript);
  }

  // Mobile/tablet-only triple-tap navigation visibility control.
  // Gestures are accepted on non-interactive navbar space so normal links and buttons remain reliable.
  const navVisibilityKey = "academic-tracker-nav-hidden";
  const navRestore = document.createElement("button");
  navRestore.type = "button";
  navRestore.id = "at-nav-restore";
  navRestore.className = "at-nav-restore";
  navRestore.setAttribute("aria-label", "Triple-tap to restore navigation");
  navRestore.setAttribute("title", "Triple-tap to restore navigation");
  navRestore.innerHTML = '<span aria-hidden="true">' + icon("menu") + '</span><span class="at-nav-restore-label">Tap 3× to show menu</span>';
  document.body.appendChild(navRestore);

  const compactNavigation = window.matchMedia("(max-width: 1024px)");
  let navHidden = false;
  const applyNavigationVisibility = () => {
    const enabled = compactNavigation.matches;
    let storedHidden = false;
    try { storedHidden = localStorage.getItem(navVisibilityKey) === "true"; } catch (_) {}
    navHidden = enabled && storedHidden;
    document.body.classList.toggle("at-nav-collapsed", navHidden);
    navRestore.hidden = !navHidden;
    if (!enabled) {
      document.body.classList.remove("at-nav-collapsed");
      navRestore.hidden = true;
    }
  };
  const setNavigationHidden = hidden => {
    if (!compactNavigation.matches) return;
    navHidden = Boolean(hidden);
    try { localStorage.setItem(navVisibilityKey, String(navHidden)); } catch (_) {}
    document.body.classList.toggle("at-nav-collapsed", navHidden);
    navRestore.hidden = !navHidden;
    navRestore.setAttribute("aria-label", navHidden ? "Triple-tap to restore navigation" : "Navigation is visible");
  };
  applyNavigationVisibility();
  if (compactNavigation.addEventListener) compactNavigation.addEventListener("change", applyNavigationVisibility);
  else compactNavigation.addListener(applyNavigationVisibility);

  const bindTripleTap = (surface, onTripleTap, isAllowedTarget) => {
    let taps = 0;
    let resetHandle = null;
    surface.addEventListener("click", event => {
      if (!compactNavigation.matches || !isAllowedTarget(event)) return;
      taps += 1;
      if (resetHandle) clearTimeout(resetHandle);
      if (taps >= 3) {
        taps = 0;
        clearTimeout(resetHandle);
        onTripleTap();
        return;
      }
      resetHandle = setTimeout(() => { taps = 0; }, 850);
    });
  };
  const isNavbarBlankSpace = event => !event.target.closest("a, button, input, select, textarea, [role='button']");
  bindTripleTap(header, () => setNavigationHidden(true), isNavbarBlankSpace);
  bindTripleTap(bottom, () => setNavigationHidden(true), event => event.target === bottom);
  bindTripleTap(navRestore, () => setNavigationHidden(false), () => true);

  // Revoke the server-side session before existing page handlers clear local credentials.
  document.addEventListener("click", event => {
    const button = event.target.closest("#signout, #mobile-signout, #quiz-signout, #profile-signout, #uni-signout, #signout-button, #logout-button, [data-action='signout']");
    if (!button) return;
    let token = "";
    try { token = localStorage.getItem("academic-tracker-token") || ""; } catch (_) {}
    if (!token) return;
    const apiBase = (window.AT_API_BASE || "https://academic-tracker-0b2q.onrender.com").replace(/\/$/, "");
    fetch(apiBase + "/api/auth/logout", {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      keepalive: true
    }).catch(error => console.warn("Server-side sign-out could not be confirmed", error));
  }, true);
  // Shared sidebar system: reuse the native dashboard sidebars and provide the same
  // navigation shell on every other authenticated app page.
  // Dashboard routes now use the same generated sidebar as every tool page.
  // Keep the legacy dashboard sidebar in the DOM for compatibility with older
  // dashboard scripts, but remove it from layout and accessibility navigation.
  const legacyDashboardSidebar = document.querySelector('#student-sidebar, #uni-sidebar');
  if (legacyDashboardSidebar) {
    legacyDashboardSidebar.classList.add('at-legacy-sidebar');
    legacyDashboardSidebar.setAttribute('aria-hidden', 'true');
    legacyDashboardSidebar.inert = true;
  }
  const legacySidebarScrim = document.querySelector('#dashboard-sidebar-scrim, #uni-sidebar-scrim');
  if (legacySidebarScrim) legacySidebarScrim.classList.add('at-legacy-sidebar');
  const sidebarNative = null;
  const sidebarToggle = header.querySelector('#at-nav-menu-toggle');
  const sidebarDesktop = window.matchMedia('(min-width: 1200px)');
  let appSidebar = sidebarNative;
  let appScrim = sidebarNative ? document.querySelector('#dashboard-sidebar-scrim, #uni-sidebar-scrim') : null;
  if (!appSidebar) {
    appSidebar = document.createElement('aside');
    appSidebar.id = 'at-app-sidebar';
    appSidebar.className = 'at-app-sidebar';
    appSidebar.setAttribute('aria-label', file.startsWith('admin-') ? 'Administrator navigation' : 'Academic Tracker navigation');
    const links = [...menu.querySelectorAll('a[data-at-route]')].filter(a => !file.startsWith('admin-') || a.getAttribute('href').startsWith('admin-'));
    const nav = document.createElement('nav');
    nav.className = 'at-app-sidebar-nav';
    nav.setAttribute('aria-label', 'Workspace pages');
    const aiToolLabels = new Set(['AI Tutor','Only Quiz','English Studio','Level Up','Notes Summary','Study Planner','Memory Mastery','Educational Videos']);
    const aiGroup = document.createElement('section');
    aiGroup.className = 'at-app-sidebar-group';
    const aiToggle = document.createElement('button');
    aiToggle.type = 'button';
    aiToggle.className = 'at-app-sidebar-link at-app-sidebar-group-toggle';
    aiToggle.setAttribute('aria-expanded', 'false');
    aiToggle.innerHTML = icon('learn') + '<span>AI Learning</span><svg class="at-app-sidebar-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
    const aiSubnav = document.createElement('div');
    aiSubnav.className = 'at-app-sidebar-subnav';
    aiSubnav.id = 'at-ai-learning-subnav';
    aiToggle.setAttribute('aria-controls', aiSubnav.id);
    let aiGroupActive = false;
    const makeSidebarItem = (link) => {
      const item = link.cloneNode(true);
      item.className = 'at-app-sidebar-link';
      item.removeAttribute('data-at-route');
      const label = item.querySelector('span');
      if (!label) { const text = document.createElement('span'); text.textContent = link.textContent.trim(); item.append(text); }
      const itemLabel = item.querySelector('span')?.textContent.trim() || link.textContent.trim();
      item.title = itemLabel;
      item.setAttribute('aria-label', itemLabel);
      const targetRoute = new URL(link.getAttribute('href'), location.href);
      const currentView = new URLSearchParams(location.search).get('view') || '';
      const targetView = targetRoute.searchParams.get('view') || '';
      const targetFile = targetRoute.pathname.split('/').pop() || 'dashboard.html';
      const targetMode = targetRoute.searchParams.get('mode') || '';
      const currentMode = new URLSearchParams(location.search).get('mode') || '';
      if (targetFile === file && targetView === currentView && targetMode === currentMode) {
        item.classList.add('is-active');
        item.setAttribute('aria-current', 'page');
        return { item, active: true };
      }
      return { item, active: false };
    };
    if (!file.startsWith("admin-")) {
      const exactLinks = [
        ["Dashboard", isHigherTrack ? "university-dashboard.html" : "dashboard.html", "home"],
        ["AI Tutor", "ai-tutor.html", "tutor"],
        ["Notes", "notes.html", "notes"],
        ["Quiz", "ai-quiz-setup.html", "quiz"],
        ["Study Plan", "study-plan.html", "planner"],
        ["Videos", "educational-videos.html", "videos"],
        ["Profile", "profile.html", "user"],
        ["Settings", "dashboard.html?view=settings", "settings"]
      ];
      exactLinks.forEach(([label, href, key]) => {
        const link = document.createElement("a");
        link.href = href;
        link.innerHTML = icon(key) + "<span>" + label + "</span>";
        nav.append(makeSidebarItem(link).item);
      });
    } else {
      links.forEach(link => nav.append(makeSidebarItem(link).item));
    }
    aiGroup.classList.toggle('is-expanded', aiGroupActive);
    aiToggle.classList.toggle('is-active', aiGroupActive);
    aiToggle.setAttribute('aria-expanded', String(aiGroupActive));
    aiSubnav.hidden = !aiGroupActive;
    aiGroup.append(aiToggle, aiSubnav);
    if (aiSubnav.children.length) {
      const focusLink = [...nav.children].find(node => node.querySelector('span')?.textContent.trim() === 'Focus Shield');
      if (focusLink) focusLink.after(aiGroup);
      else nav.prepend(aiGroup);
      aiToggle.addEventListener('click', () => {
        const expanded = aiToggle.getAttribute('aria-expanded') === 'true';
        aiToggle.setAttribute('aria-expanded', String(!expanded));
        aiGroup.classList.toggle('is-expanded', !expanded);
        if (expanded) {
          aiSubnav.classList.add('is-closing');
          window.setTimeout(() => {
            aiSubnav.hidden = true;
            aiSubnav.classList.remove('is-closing');
            window.StudyTracerMotion?.updateIndicators?.();
          }, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 180);
        } else {
          aiSubnav.classList.remove('is-closing');
          aiSubnav.hidden = false;
          requestAnimationFrame(() => window.StudyTracerMotion?.updateIndicators?.());
        }
      });
    }
    const brand = document.createElement('a');
    brand.className = 'at-app-sidebar-brand';
    brand.href = file.startsWith('admin-') ? 'admin-dashboard.html' : (isHigherTrack ? 'university-dashboard.html' : 'dashboard.html');
    brand.innerHTML = '<span class="at-nav-brand-mark">A</span><span>Academic <b>Tracker</b></span>';
    const footer = document.createElement('div');
    footer.className = 'at-app-sidebar-footer';
    footer.innerHTML = '<a href="index.html">' + icon('home') + '<span>Website home</span></a>';
    appSidebar.append(brand, nav, footer);
    document.body.insertBefore(appSidebar, document.body.firstChild);
    document.body.classList.add('at-has-generated-sidebar');
    appScrim = document.createElement('button');
    appScrim.type = 'button';
    appScrim.className = 'at-app-sidebar-scrim';
    appScrim.setAttribute('aria-label', 'Close navigation');
    appScrim.tabIndex = -1;
    document.body.append(appScrim);
  } else {
    appSidebar.classList.add('at-app-sidebar-native');
    document.body.classList.add('at-has-native-sidebar');
  }
  const sidebarFocusables = () => [...appSidebar.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true' && element.getClientRects().length > 0);
  const closeAppSidebar = (restore) => {
    if (sidebarDesktop.matches) return;
    appSidebar.classList.remove('is-drawer-open');
    appScrim && appScrim.classList.remove('is-visible');
    appSidebar.setAttribute('aria-hidden', 'true');
    appSidebar.inert = true;
    document.body.classList.remove('at-app-sidebar-open', 'dashboard-drawer-open');
    sidebarToggle.setAttribute('aria-expanded', 'false');
    sidebarToggle.setAttribute('aria-label', 'Open navigation');
    if (restore) sidebarToggle.focus();
  };
  const syncAppSidebar = () => {
    sidebarToggle.innerHTML = sidebarDesktop.matches
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M13 9h4M13 13h4"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    if (sidebarDesktop.matches) {
      appSidebar.classList.remove('is-drawer-open');
      appScrim && appScrim.classList.remove('is-visible');
      appSidebar.setAttribute('aria-hidden', 'false');
      appSidebar.inert = false;
      document.body.classList.remove('at-app-sidebar-open', 'dashboard-drawer-open');
      sidebarToggle.setAttribute('aria-expanded', String(sidebarNative ? !sidebarNative.closest('.app-shell, .uni-shell')?.classList.contains('is-sidebar-collapsed') : !appSidebar.classList.contains('is-collapsed')));
      sidebarToggle.setAttribute('aria-label', 'Collapse or expand sidebar');
    } else {
      if (!appSidebar.classList.contains('is-drawer-open')) { appSidebar.setAttribute('aria-hidden', 'true'); appSidebar.inert = true; }
      sidebarToggle.setAttribute('aria-expanded', String(appSidebar.classList.contains('is-drawer-open')));
      sidebarToggle.setAttribute('aria-label', appSidebar.classList.contains('is-drawer-open') ? 'Close navigation' : 'Open navigation');
    }
  };
  sidebarToggle.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (sidebarDesktop.matches) {
      if (sidebarNative) sidebarNative.closest('.app-shell, .uni-shell')?.classList.toggle('is-sidebar-collapsed');
      else appSidebar.classList.toggle('is-collapsed');
      syncAppSidebar();
      window.setTimeout(() => window.StudyTracerMotion?.updateIndicators?.(), 240);
    } else if (appSidebar.classList.contains('is-drawer-open')) closeAppSidebar(false);
    else {
      appSidebar.classList.add('is-drawer-open');
      appScrim && appScrim.classList.add('is-visible');
      appSidebar.setAttribute('aria-hidden', 'false');
      appSidebar.inert = false;
      document.body.classList.add('at-app-sidebar-open', 'dashboard-drawer-open');
      sidebarToggle.setAttribute('aria-expanded', 'true');
      sidebarToggle.setAttribute('aria-label', 'Close navigation');
      const firstItem = sidebarFocusables()[0];
      if (firstItem) firstItem.focus();
      else { appSidebar.setAttribute('tabindex', '-1'); appSidebar.focus(); }
    }
  }, true);
  appScrim && appScrim.addEventListener('click', () => closeAppSidebar(true));
  if (!sidebarNative) {
    appSidebar.addEventListener('click', event => { if (!sidebarDesktop.matches && (event.target.closest('a[href]') || event.target.closest('button:not(.at-app-sidebar-group-toggle)'))) closeAppSidebar(false); });
  }
  document.addEventListener('keydown', event => {
    if (sidebarDesktop.matches || !appSidebar.classList.contains('is-drawer-open')) return;
    if (event.key === 'Escape') { closeAppSidebar(true); return; }
    if (event.key !== 'Tab') return;
    const items = sidebarFocusables();
    if (!items.length) { event.preventDefault(); appSidebar.focus(); return; }
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !appSidebar.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !appSidebar.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  });
  sidebarDesktop.addEventListener?.('change', syncAppSidebar);
  window.addEventListener('resize', syncAppSidebar, { passive: true });
  syncAppSidebar();
  const activeInstall = appSidebar.querySelector('#at-nav-install-app');
  if (activeInstall) activeInstall.addEventListener('click', () => window.ATInstallApp?.());
  sidebarToggle.classList.add('at-sidebar-toggle');
  sidebarToggle.setAttribute('aria-controls', appSidebar.id);
  // Keep an active Focus Shield countdown visible while a student moves between tool pages.
  if (file !== "dashboard.html") {
    const focusKey = "academic-tracker-focus-session:" + (account.id || "legacy");
    let focusWidgetDismissed = false;
    const readFocus = () => { try { return JSON.parse(localStorage.getItem(focusKey) || "null"); } catch { return null; } };
    const saveFocus = (session) => {
      if (session) localStorage.setItem(focusKey, JSON.stringify(session));
      else localStorage.removeItem(focusKey);
      const token = localStorage.getItem("academic-tracker-token") || "";
      if (!token) return;
      const method = session ? "PUT" : "DELETE";
      fetch((window.AT_API_BASE || "https://academic-tracker-0b2q.onrender.com").replace(/\/$/, "") + "/api/user-data/focus-sessions/active", {
        method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        ...(session ? { body: JSON.stringify({ data: session }) } : {})
      }).catch(error => console.warn("Could not sync Focus Shield timer", error));
    };
    const clockText = milliseconds => {
      const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
      return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
    };
    const updateFocusWidget = () => {
      const session = readFocus();
      const active = session && ["running", "paused"].includes(session.status);
      let widget = document.getElementById("at-global-focus-timer");
      if (!active) {
        focusWidgetDismissed = false;
        if (widget) widget.hidden = true;
        return;
      }
      if (focusWidgetDismissed) { if (widget) widget.hidden = true; return; }
      if (!widget) {
        widget = document.createElement("aside");
        widget.id = "at-global-focus-timer";
        widget.className = "at-global-focus-timer";
        widget.setAttribute("aria-label", "Active Focus Shield timer");
        document.body.append(widget);
      }
      const remaining = session.status === "running" ? Math.max(0, Number(session.endsAt) - Date.now()) : Math.max(0, Number(session.remainingMs) || 0);
      widget.hidden = false;
      widget.innerHTML = '<div class="at-global-focus-top"><span><i></i> FOCUS SHIELD</span><button type="button" data-global-focus-hide aria-label="Hide timer">×</button></div>' +
        '<strong>' + clockText(remaining) + '</strong><span class="at-global-focus-task"></span>' +
        '<div class="at-global-focus-actions">' +
        (session.status === "paused" ? '<button type="button" data-global-focus-action="resume">Resume</button>' : '<button type="button" data-global-focus-action="pause">Pause</button>') +
        '<button type="button" data-global-focus-action="end">End</button></div>';
      widget.querySelector(".at-global-focus-task").textContent = session.task || "Study session";
    };
    document.addEventListener("click", event => {
      if (event.target.closest("[data-global-focus-hide]")) { focusWidgetDismissed = true; const widget = document.getElementById("at-global-focus-timer"); if (widget) widget.hidden = true; return; }
      const actionButton = event.target.closest("[data-global-focus-action]");
      if (!actionButton) return;
      const session = readFocus();
      if (!session) return;
      const action = actionButton.dataset.globalFocusAction;
      if (action === "pause" && session.status === "running") {
        session.status = "paused";
        session.remainingMs = Math.max(0, Number(session.endsAt) - Date.now());
        session.endsAt = null;
        session.pausedAt = new Date().toISOString();
      } else if (action === "resume" && session.status === "paused") {
        session.status = "running";
        session.endsAt = Date.now() + Math.max(0, Number(session.remainingMs) || 0);
        session.resumedAt = new Date().toISOString();
      } else if (action === "end") {
        session.status = "ready";
        session.endsAt = null;
        session.remainingMs = Number(session.durationMs) || 25 * 60 * 1000;
        session.endedAt = new Date().toISOString();
      } else return;
      saveFocus(session);
      updateFocusWidget();
    });
    setInterval(() => {
      const session = readFocus();
      if (session?.status === "running" && Number(session.endsAt) <= Date.now()) {
        session.status = "completed";
        session.remainingMs = 0;
        session.endsAt = null;
        session.completedAt = new Date().toISOString();
        saveFocus(session);
      }
      updateFocusWidget();
    }, 1000);
    updateFocusWidget();
  }
  if (file === 'index.html' || file === 'login.html' || file === 'register.html') document.body.classList.remove('at-has-global-navigation');
})();
