/* Shared navigation for all Academic Tracker app routes. */
(() => {
  "use strict";
  if (!document.querySelector('link[data-motion-system]')) {
    const motionStyle=document.createElement('link');
    motionStyle.rel='stylesheet'; motionStyle.href='motion.css'; motionStyle.dataset.motionSystem='';
    document.head.append(motionStyle);
  }
  if (!document.querySelector('script[data-motion-system]')) {
    const motionScript=document.createElement('script');
    motionScript.src='motion.js'; motionScript.dataset.motionSystem='';
    document.head.append(motionScript);
  }
  if (document.body.classList.contains("at-has-global-navigation")) return;
  const initialFile = location.pathname.split("/").pop() || "dashboard.html";
  if (["index.html","login.html","register.html","admin-login.html","reset-password.html"].includes(initialFile)) return;
  if (!document.querySelector('link[data-dashboard-cleanup]')) {
    const cleanupStyle = document.createElement("link");
    cleanupStyle.rel = "stylesheet";
    cleanupStyle.href = "dashboard-cleanup.css";
    cleanupStyle.dataset.dashboardCleanup = "true";
    document.head.append(cleanupStyle);
  }
  const aiLearningThemeFiles = new Set(["ai-learning.html","ai-3d-learning.html","ai-tutor.html","ai-quiz-setup.html","english-studio.html","level-up.html","notes-summary.html","study-plan.html","memory-mastery.html","educational-videos.html","educational-video-watch.html","quiz.html"]);
  if ((aiLearningThemeFiles.has(initialFile) || document.body.classList.contains("ai-hub-page") || document.body.classList.contains("ai-tool-page")) && !document.querySelector('link[data-ai-learning-theme]')) {
    const aiThemeStyle = document.createElement("link");
    aiThemeStyle.rel = "stylesheet";
    aiThemeStyle.href = "ai-learning-theme.css";
    aiThemeStyle.dataset.aiLearningTheme = "true";
    document.head.append(aiThemeStyle);
  }
  document.body.classList.add("at-has-global-navigation");

  const routes = [
    ["Dashboard","dashboard.html","home"],
    ["3D Learning","ai-3d-learning.html","learn"],
    ["Subjects","subjects.html","subjects"],
    ["Study Planner","study-plan.html","planner"],
    ["My Notes","notes.html","notes"],
    ["Focus","focus.html","focus"],
    ["AI Tutor","ai-tutor.html","tutor"],
    ["Only Quiz","ai-quiz-setup.html","quiz"],
    ["Challenge","challenge.html","challenge"],
    ["English Studio","english-studio.html","learn"],
    ["Memory Mastery","memory-mastery.html","memory"],
    ["Educational Videos","educational-videos.html","videos"],
    ["Notes Summary","notes-summary.html","notes"],
    ["Level Up","level-up.html","more"],
    ["Score Entry","dashboard.html?view=scores","scores"],
    ["Reports","dashboard.html?view=reports","reports"],
    ["Profile","profile.html","profile"],
    ["Settings","dashboard.html?view=settings","settings"],
    ["University Dashboard","university-dashboard.html","university"],
    ["Notifications","notifications.html?source=tracker","notifications"],
    ["Support & Messages","support.html","support"]
  ];
  const account = (() => { try { return JSON.parse(localStorage.getItem("academic-tracker-user") || "{}"); } catch { return {}; } })();
  const accountRole = String(account?.role || "").toUpperCase();
  const isAdminAccount = initialFile.startsWith("admin-") || account?.isAdmin === true || ["ADMIN", "DEVELOPER", "DEV"].includes(accountRole);
  const hasStudentIdentity = Boolean(account?.id || account?.email || account?.name);
  const isStudentAccount = hasStudentIdentity && !isAdminAccount;
  const isHigherTrack = account.educationTrack === "HIGHER";
  if (isStudentAccount) {
    const dashboardIndex = routes.findIndex(route => route[1] === "dashboard.html");
    routes.splice(dashboardIndex >= 0 ? dashboardIndex + 1 : 1, 0, ["School", "school.html", "school"]);
  }
  if (isHigherTrack) {
    const dashboardIndex = routes.findIndex(route => route[1] === "dashboard.html");
    if (dashboardIndex >= 0) routes.splice(dashboardIndex, 1, ["University Dashboard", "university-dashboard.html", "university"]);
    for (let i = routes.length - 1; i >= 0; i--) {
      if (["Subjects", "Score Entry", "Reports"].includes(routes[i][0]) || (routes[i][0] === "University Dashboard" && i !== dashboardIndex)) routes.splice(i, 1);
    }
  } else {
    for (let i = routes.length - 1; i >= 0; i--) if (routes[i][0] === "University Dashboard") routes.splice(i, 1);
  }

  const iconAliases = { home:"home", focus:"focus", menu:"menu", theme:"theme", learn:"brain", challenge:"trophy", quiz:"quiz", subjects:"book", scores:"chart", reports:"chart", tutor:"brain", videos:"video", memory:"memory", planner:"planner", notes:"notes", university:"university", school:"university", notifications:"notification", support:"messages", settings:"settings", profile:"user", install:"install", more:"more" };
  const icon = name => `<span class="at-nav-icon" data-icon="${iconAliases[name] || "more"}" aria-hidden="true"></span>`;
  const file = location.pathname.split("/").pop() || "dashboard.html";
  document.body.classList.add("at-dashboard-route");
  if (file.startsWith("admin-")) routes.push(["Admin AI","admin-ai.html","more"],["Admin setup","admin-setup.html","more"],["Admin support","admin-support.html","more"]);
  const brandMarkSvg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16 9.5 10.5 13.5 13 20 6.5"/><circle cx="20" cy="6.5" r="1.4" fill="currentColor" stroke="none"/></svg>';
  const homeHref = file.startsWith("admin-") ? "admin-dashboard.html" : isHigherTrack ? "university-dashboard.html" : "dashboard.html";
  const themeControlMarkup = () => '<div class="at-theme-segmented" role="group" aria-label="Color theme">' +
    '<button class="at-theme-segment" type="button" data-theme-value="light" aria-label="Use light theme" aria-pressed="false" title="Light mode"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg></button>' +
    '<button class="at-theme-segment" type="button" data-theme-value="dark" aria-label="Use dark theme" aria-pressed="false" title="Dark mode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z"/></svg></button>' +
    '</div>';
  const header = document.createElement("header");
  header.className = "at-global-header";
  header.setAttribute("aria-label", "Dashboard header");
  const headerIdentity = `<div class="at-dashboard-heading"><h1>Dashboard</h1><time class="at-dashboard-date" data-dashboard-date></time></div>`;
  const headerActions = `<div class="at-nav-actions at-dashboard-actions">
        <button class="at-nav-icon-button at-nav-sidebar-toggle" id="at-nav-menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="at-app-sidebar">${icon("menu")}</button>
        <button class="at-nav-icon-button at-nav-notification-button" id="at-nav-notifications" type="button" data-at-notification-toggle aria-label="Notifications" title="Notifications"><span class="at-nav-notification-icon">${icon("notifications")}</span><span class="at-nav-notification-dot" data-at-notification-dot hidden></span></button>
        ${themeControlMarkup()}
        <a class="at-dashboard-profile" href="profile.html" aria-label="Open your profile">
          <span class="at-dashboard-profile-avatar" data-dashboard-profile-avatar aria-hidden="true"></span>
          <span class="at-dashboard-profile-copy">
            <strong class="at-dashboard-profile-name" data-dashboard-profile-name></strong>
            <small class="at-dashboard-profile-role" data-dashboard-profile-role></small>
          </span>
          <span class="at-dashboard-profile-chevron" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></span>
        </a>
      </div>`;
  header.innerHTML = `
    ${headerIdentity}
    ${headerActions}
    <div class="at-nav-popover at-nav-menu" id="at-nav-menu" hidden>
      <div class="at-nav-menu-heading">Your workspace</div>
      ${routes.map(([label,href,key]) => `<a href="${href}" data-at-route="${href}">${icon(key)}<span>${label}</span></a>`).join("")}
      <div class="at-nav-menu-separator"></div>
      <div class="at-nav-menu-heading">App</div>
      <button type="button" id="at-nav-install-app" data-at-install-app>${icon("install")}<span>Install as App</span></button>
      <div class="at-nav-menu-separator"></div>
      <a href="index.html">Website home</a>
    </div>
`;
  document.body.insertBefore(header, document.body.firstChild);
  const roleBar = document.createElement("div");
  roleBar.className = "at-dashboard-rolebar";
  roleBar.innerHTML = '<h2 class="at-account-type-heading" data-account-type-heading></h2>';
  header.after(roleBar);
  const avatars = () => [...document.querySelectorAll("[data-dashboard-profile-avatar]")];
  const nameNodes = () => [...document.querySelectorAll("[data-dashboard-profile-name]")];
  const roleNodes = () => [...document.querySelectorAll("[data-dashboard-profile-role]")];
  const dateNode = header.querySelector("[data-dashboard-date]");
  const initialsFor = name => name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toUpperCase() || "A";
  const roleFor = user => {
    const role = String(user?.role || "").toUpperCase();
    if (user?.isAdmin || ["ADMIN", "DEVELOPER", "DEV"].includes(role)) return "Developer";
    return user?.department || user?.programme || "General";
  };
  const readStoredAccount = () => {
    try { return JSON.parse(localStorage.getItem("academic-tracker-user") || "{}"); } catch { return {}; }
  };
  const renderProfile = user => {
    const name = typeof user?.name === "string" && user.name.trim() ? user.name.trim() : "Student";
    const category = roleFor(user || {});
    const initials = initialsFor(name);
    const isUniversity = String(user?.educationTrack || "").toUpperCase() === "HIGHER";
    nameNodes().forEach(node => node.textContent = name);
    roleNodes().forEach(node => node.textContent = category);
    avatars().forEach(avatar => avatar.replaceChildren());
    const avatarUrl = user?.socialProfile?.avatarUrl;
    if (typeof avatarUrl === "string" && /^https:\/\//i.test(avatarUrl)) {
      avatars().forEach(avatar => {
        const image = document.createElement("img");
        image.src = avatarUrl;
        image.alt = "";
        image.addEventListener("error", () => { avatar.textContent = initials; }, { once: true });
        avatar.append(image);
      });
    } else {
      avatars().forEach(avatar => avatar.textContent = initials);
    }
    header.querySelector(".at-dashboard-profile").setAttribute("aria-label", "Open " + name + "'s profile");
    const accountTypeHeading = roleBar.querySelector("[data-account-type-heading]");
    const isAdmin = user?.isAdmin === true || ["ADMIN", "DEVELOPER", "DEV"].includes(String(user?.role || "").toUpperCase());
    if (accountTypeHeading) accountTypeHeading.textContent = isUniversity ? "University" : "";
    roleBar.hidden = isAdmin || !isUniversity;
  };
  const renderLocalDate = () => {
    const now = new Date();
    const day = now.getDate();
    const ordinal = day % 100 >= 11 && day % 100 <= 13 ? "th" : ({ 1:"st", 2:"nd", 3:"rd" }[day % 10] || "th");
    const month = new Intl.DateTimeFormat("en", { month: "long" }).format(now);
    dateNode.textContent = day + ordinal + " " + month + " " + now.getFullYear();
    dateNode.dateTime = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    const nextLocalMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    window.setTimeout(renderLocalDate, nextLocalMidnight.getTime() - now.getTime() + 50);
  };
  const refreshAuthenticatedAccount = async () => {
    const token = localStorage.getItem("academic-tracker-token") || "";
    if (!token) return;
    const apiBase = (window.AT_API_BASE || "https://academic-tracker-0b2q.onrender.com").replace(/\/$/, "");
    try {
      const response = await fetch(apiBase + "/api/auth/me", {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store"
      });
      if (response.status === 401) return;
      if (!response.ok) throw new Error("Account details could not be refreshed (" + response.status + ").");
      const data = await response.json();
      if (!data.user) throw new Error("The account response did not include a user.");
      localStorage.setItem("academic-tracker-user", JSON.stringify(data.user));
      renderProfile(data.user);
    } catch (error) {
      console.warn("The dashboard header is using the last saved account details.", error);
    }
  };
  renderProfile(account);
  renderLocalDate();
  refreshAuthenticatedAccount();
  window.addEventListener("academic-tracker-user-updated", event => renderProfile(event.detail || readStoredAccount()));
  window.addEventListener("storage", event => {
    if (event.key === "academic-tracker-user") renderProfile(readStoredAccount());
  });
  const renderNavigationIcons = () => document.querySelectorAll(".at-nav-icon[data-icon]").forEach(slot => window.StudyTracerIcons?.render(slot, slot.dataset.icon, 20));
  if (window.StudyTracerIcons) {
    renderNavigationIcons();
  } else {
    const iconScript = document.querySelector('script[src$="icon-system.js"]');
    if (iconScript) {
      iconScript.addEventListener("load", renderNavigationIcons, { once: true });
    } else {
      const script = document.createElement("script");
      script.src = "icon-system.js";
      script.addEventListener("load", renderNavigationIcons, { once: true });
      script.addEventListener("error", () => console.error("Study Tracer navigation icons could not be loaded."), { once: true });
      document.head.appendChild(script);
    }
  }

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
    <a href="${isHigherTrack ? "university-dashboard.html" : "subjects.html"}" data-at-bottom="subjects">${icon(isHigherTrack ? "university" : "subjects")}<span class="at-nav-label">${isHigherTrack ? "Courses" : "Subjects"}</span></a>
    <a href="study-plan.html" data-at-bottom="planner">${icon("planner")}<span class="at-nav-label">Planner</span></a>
    <a href="ai-learning.html" data-at-bottom="learn">${icon("learn")}<span class="at-nav-label">AI Learn</span></a>
    <button type="button" id="at-nav-more-toggle" data-at-bottom="more" aria-label="Open more pages" aria-expanded="false" aria-controls="at-nav-menu">${icon("more")}<span class="at-nav-label">More</span></button>`;
  document.body.appendChild(bottom);
  bottom.querySelectorAll("[data-icon]").forEach(slot => window.StudyTracerIcons?.render(slot, slot.dataset.icon, 20));

  // Universal notes access is available on every authenticated app page.
  const notesScript = document.createElement("script");
  notesScript.src = "universal-notes.js";
  notesScript.defer = true;
  document.body.appendChild(notesScript);

  const menuToggle = header.querySelector("#at-nav-menu-toggle");
  const menu = header.querySelector("#at-nav-menu");
  const moreToggle = bottom.querySelector("#at-nav-more-toggle");
  const notificationToggles = () => [...document.querySelectorAll("[data-at-notification-toggle]")];
  if (!localStorage.getItem("academic-tracker-token")) notificationToggles().forEach(toggle => toggle.hidden = true);
  notificationToggles().forEach(toggle => toggle.addEventListener("click", () => { window.location.href = "notifications.html?source=tracker"; }));
  const installButton = menu.querySelector("#at-nav-install-app");

  // In-app notification badge + lightweight live polling. No browser/OS notifications are used.
  const notificationDots = () => [...document.querySelectorAll("[data-at-notification-dot]")];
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
    if (!token || notificationPollBusy) { if (!token) notificationDots().forEach(dot => dot.hidden = true); return; }
    notificationPollBusy = true;
    try {
      const response = await fetch(notificationApiBase + "/api/notifications?limit=5&unread=true&context=tracker", {
        headers: { Authorization: "Bearer " + token, "Cache-Control": "no-store" },
        cache: "no-store"
      });
      if (response.status === 401) { notificationDots().forEach(dot => dot.hidden = true); return; }
      if (!response.ok) return;
      const data = await response.json();
      const unreadTotal = Number(data.unreadCount) || 0;
      notificationDots().forEach(dot => dot.hidden = unreadTotal === 0);
      notificationToggles().forEach(toggle => {
        toggle.setAttribute("aria-label", unreadTotal ? "Notifications, " + unreadTotal + " unread" : "Notifications");
        toggle.title = unreadTotal ? unreadTotal + " unread notification" + (unreadTotal === 1 ? "" : "s") : "Notifications";
      });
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
    if (trigger) trigger.setAttribute("aria-expanded", String(open));
    if (target === menu) document.body.classList.toggle("at-nav-menu-open", open);
  };
  const closeAll = () => {
    document.body.classList.remove("at-nav-menu-open");
    setOpen(menu,menuToggle,false);
    moreToggle.setAttribute("aria-expanded","false");
    lastMenuTrigger = null;
  };
  menuToggle?.addEventListener("click", () => {
    const open = menu.hidden;
    closeAll();
    setOpen(menu,menuToggle,open);
    moreToggle.setAttribute("aria-expanded",String(open));
    if (open) lastMenuTrigger = menuToggle;
  });
  moreToggle.addEventListener("click", () => {
    const open = menu.hidden;
    closeAll();
    setOpen(menu,moreToggle,open);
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
    (!isHigherTrack && (normalizedFile === "subjects.html" || normalizedFile === "subject.html")) ? "subjects" :
    normalizedFile === "study-plan.html" ? "planner" :
    normalizedFile === "ai-learning.html" ? "learn" :
    normalizedFile === "ai-quiz-setup.html" ? "quiz" : "more";
  bottom.querySelectorAll("[data-at-bottom]").forEach(el => {
    const active = el.dataset.atBottom === bottomTarget;
    if (active) { el.classList.add("at-nav-active"); el.setAttribute("aria-current","page"); }
  });
  menu.querySelectorAll("[data-at-route]").forEach(a => {
    const target = a.getAttribute("data-at-route");
    const targetFile = target.split("?")[0];
    const matchesPage = targetFile === file || (file === "subject.html" && targetFile === "subjects.html");
    const active = matchesPage && (!target.includes("?") || target.endsWith("view=" + currentView));
    if (active) a.setAttribute("aria-current","page");
  });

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
  // Reuse the original student/university dashboard sidebar. Generate a shared
  // sidebar only on app pages that do not already provide their own navigation.
  const sidebarNative = document.querySelector('#student-sidebar, #uni-sidebar');
  const sidebarToggle = header.querySelector('#at-nav-menu-toggle');
  const sidebarDesktop = window.matchMedia('(min-width: 1024px)');
  let appSidebar = sidebarNative;
  let appScrim = sidebarNative ? document.querySelector('#dashboard-sidebar-scrim, #uni-sidebar-scrim') : null;
  if (!appSidebar) {
    appSidebar = document.createElement('aside');
    appSidebar.id = 'at-app-sidebar';
    appSidebar.className = 'at-app-sidebar';
    appSidebar.setAttribute('aria-label', file.startsWith('admin-') ? 'Administrator navigation' : 'Academic Tracker navigation');
    const sidebarBrand = document.createElement('a');
    sidebarBrand.className = 'at-app-sidebar-brand';
    sidebarBrand.href = isHigherTrack ? 'university-dashboard.html' : 'dashboard.html';
    sidebarBrand.setAttribute('aria-label', 'Study Tracer home');
    sidebarBrand.innerHTML = '<span class="at-nav-brand-mark" aria-hidden="true">' + brandMarkSvg + '</span><span>Study <b>Tracer</b></span>';
    const links = [...menu.querySelectorAll('a[data-at-route]')].filter(a => !file.startsWith('admin-') || a.getAttribute('href').startsWith('admin-'));
    const nav = document.createElement('nav');
    nav.className = 'at-app-sidebar-nav';
    nav.setAttribute('aria-label', 'Workspace pages');
    const aiToolLabels = new Set(['3D Learning','AI Tutor','Only Quiz','English Studio','Level Up','Notes Summary','Study Planner','Memory Mastery','Educational Videos']);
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
      const label = item.lastElementChild?.tagName === 'SPAN' ? item.lastElementChild : null;
      if (!label) { const text = document.createElement('span'); text.textContent = link.textContent.trim(); item.append(text); }
      const itemLabel = label?.textContent.trim() || link.textContent.trim();
      item.title = itemLabel;
      item.setAttribute('aria-label', itemLabel);
      const targetRoute = new URL(link.getAttribute('href'), location.href);
      const currentView = new URLSearchParams(location.search).get('view') || '';
      const targetView = targetRoute.searchParams.get('view') || '';
      const targetFile = targetRoute.pathname.split('/').pop() || 'dashboard.html';
      const targetMode = targetRoute.searchParams.get('mode') || '';
      const currentMode = new URLSearchParams(location.search).get('mode') || '';
      if ((targetFile === file || (file === 'subject.html' && targetFile === 'subjects.html')) && targetView === currentView && targetMode === currentMode) {
        item.classList.add('is-active');
        item.setAttribute('aria-current', 'page');
        return { item, active: true };
      }
      return { item, active: false };
    };
    links.forEach(link => {
      const label = link.lastElementChild?.textContent.trim() || link.textContent.trim();
      if (aiToolLabels.has(label)) {
        const { item, active } = makeSidebarItem(link);
        aiSubnav.append(item);
        aiGroupActive = aiGroupActive || active;
      } else {
        nav.append(makeSidebarItem(link).item);
      }
    });
    aiGroup.classList.toggle('is-expanded', aiGroupActive);
    aiToggle.classList.toggle('is-active', aiGroupActive);
    aiToggle.setAttribute('aria-expanded', String(aiGroupActive));
    aiSubnav.hidden = !aiGroupActive;
    aiGroup.append(aiToggle, aiSubnav);
    if (aiSubnav.children.length) {
      const focusLink = [...nav.children].find(node => ['Focus','Focus Shield'].includes(node.lastElementChild?.textContent.trim()));
      if (focusLink) focusLink.after(aiGroup);
      else nav.prepend(aiGroup);
      aiToggle.addEventListener('click', () => {
        const expanded = aiToggle.getAttribute('aria-expanded') === 'true';
        aiToggle.setAttribute('aria-expanded', String(!expanded));
        aiGroup.classList.toggle('is-expanded', !expanded);
        aiSubnav.hidden = expanded;
      });
    }
    const footer = document.createElement('div');
    footer.className = 'at-app-sidebar-footer';
    footer.innerHTML = '<a href="profile.html">' + icon('profile') + '<span>Profile</span></a><a href="dashboard.html?view=settings">' + icon('settings') + '<span>Settings</span></a><a href="index.html">' + icon('home') + '<span>Website home</span></a>';
    appSidebar.append(sidebarBrand, nav, footer);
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
    const nativeNav = appSidebar.querySelector('.side-nav,.uni-nav');
    if (isStudentAccount && nativeNav && !nativeNav.querySelector('a[href="school.html"]')) {
      const schoolLink = document.createElement('a');
      schoolLink.href = 'school.html';
      schoolLink.innerHTML = icon('school') + '<span>School</span>';
      const firstLink = nativeNav.querySelector('a');
      if (firstLink) firstLink.after(schoolLink);
      else nativeNav.prepend(schoolLink);
      if (file === 'school.html') {
        schoolLink.classList.add('active', 'uni-nav-active');
        schoolLink.setAttribute('aria-current', 'page');
      }
      const schoolIcon = schoolLink.querySelector('[data-icon]');
      if (schoolIcon) window.StudyTracerIcons?.render(schoolIcon, 'university', 20);
    }
    const nativeBrand = appSidebar.querySelector('.brand');
    if (nativeBrand) {
      nativeBrand.href = isHigherTrack ? 'university-dashboard.html' : 'dashboard.html';
      nativeBrand.setAttribute('aria-label', 'Study Tracer home');
      nativeBrand.innerHTML = '<span class="brand-mark" aria-hidden="true">' + brandMarkSvg + '</span><span>Study<span class="muted"> Tracer</span></span>';
    }
  }
  const drawerControls = document.createElement('div');
  drawerControls.className = 'at-drawer-controls';
  drawerControls.innerHTML = '<div class="at-drawer-controls-head"><strong>Quick controls</strong><button type="button" class="at-drawer-close" data-at-drawer-close aria-label="Close navigation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
    '<button type="button" class="at-drawer-notification" data-at-notification-toggle aria-label="Notifications"><span class="at-drawer-notification-icon">' + icon("notifications") + '</span><span>Notifications</span><span class="at-nav-notification-dot" data-at-notification-dot hidden></span></button>' +
    themeControlMarkup().replace('class="at-theme-segmented"', 'class="at-theme-segmented at-drawer-theme"') +
    '<a class="at-drawer-profile" href="profile.html" data-at-profile-link aria-label="Open your profile">' +
      '<span class="at-dashboard-profile-avatar" data-dashboard-profile-avatar aria-hidden="true"></span>' +
      '<span class="at-drawer-profile-copy"><strong data-dashboard-profile-name></strong><small data-dashboard-profile-role></small></span>' +
      '<span class="at-drawer-profile-chevron" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg></span>' +
    '</a>';
  appSidebar.insertBefore(drawerControls, appSidebar.querySelector('.at-app-sidebar-footer') || appSidebar.querySelector('.sidebar-note') || null);
  drawerControls.querySelector('[data-at-drawer-close]').addEventListener('click', () => closeAppSidebar(true));
  drawerControls.querySelectorAll('[data-at-notification-toggle]').forEach(toggle => toggle.addEventListener('click', () => { window.location.href = 'notifications.html?source=tracker'; }));
  drawerControls.querySelectorAll('[data-at-profile-link]').forEach(link => link.addEventListener('click', () => closeAppSidebar(false)));
  renderProfile(readStoredAccount());
  const sidebarFocusables = () => [...appSidebar.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true' && element.getClientRects().length > 0);
  const closeAppSidebar = (restore) => {
    if (sidebarDesktop.matches) return;
    appSidebar.classList.remove('is-drawer-open');
    appScrim && appScrim.classList.remove('is-visible');
    appSidebar.setAttribute('aria-hidden', 'true');
    appSidebar.inert = true;
    document.body.classList.remove('at-app-sidebar-open', 'dashboard-drawer-open');
    if (sidebarToggle) {
      sidebarToggle.setAttribute('aria-expanded', 'false');
      sidebarToggle.setAttribute('aria-label', 'Open navigation');
      if (restore) sidebarToggle.focus();
    }
  };
  const syncAppSidebar = () => {
    if (sidebarToggle) {
      sidebarToggle.innerHTML = sidebarDesktop.matches
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M13 9h4M13 13h4"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    }
    if (sidebarDesktop.matches) {
      if (sidebarNative) sidebarNative.closest('.app-shell, .uni-shell')?.classList.remove('is-sidebar-collapsed');
      else appSidebar.classList.remove('is-collapsed');
      appSidebar.classList.remove('is-drawer-open');
      appScrim && appScrim.classList.remove('is-visible');
      appSidebar.setAttribute('aria-hidden', 'false');
      appSidebar.inert = false;
      document.body.classList.remove('at-app-sidebar-open', 'dashboard-drawer-open');
      if (sidebarToggle) {
        sidebarToggle.setAttribute('aria-expanded', 'false');
        sidebarToggle.setAttribute('aria-label', 'Open navigation');
      }
    } else {
      if (!appSidebar.classList.contains('is-drawer-open')) { appSidebar.setAttribute('aria-hidden', 'true'); appSidebar.inert = true; }
      if (sidebarToggle) {
        sidebarToggle.setAttribute('aria-expanded', String(appSidebar.classList.contains('is-drawer-open')));
        sidebarToggle.setAttribute('aria-label', appSidebar.classList.contains('is-drawer-open') ? 'Close navigation' : 'Open navigation');
      }
    }
  };
  sidebarToggle?.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (sidebarDesktop.matches) return;
    if (appSidebar.classList.contains('is-drawer-open')) closeAppSidebar(false);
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
  appSidebar.addEventListener('click', event => {
    if (!sidebarDesktop.matches && event.target.closest('a[href]')) closeAppSidebar(false);
  });
  document.addEventListener('keydown', event => {
    if (sidebarDesktop.matches || !appSidebar.classList.contains('is-drawer-open')) return;
    if (event.key === 'Escape') { closeAppSidebar(true); return; }
    if (event.key !== 'Tab') return;
    const items = sidebarFocusables();
    if (!items.length) { event.preventDefault(); appSidebar.focus(); return; }
    const first = items[0], last = items[items.length - 1];
    if (document.activeElement === sidebarToggle) {
      event.preventDefault(); (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); (sidebarToggle || last).focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); (sidebarToggle || first).focus();
    } else if (!appSidebar.contains(document.activeElement)) {
      event.preventDefault(); (event.shiftKey ? (sidebarToggle || last) : first).focus();
    }
  });
  sidebarDesktop.addEventListener?.('change', syncAppSidebar);
  window.addEventListener('resize', syncAppSidebar, { passive: true });
  syncAppSidebar();
  const activeInstall = appSidebar.querySelector('#at-nav-install-app');
  if (activeInstall) activeInstall.addEventListener('click', () => window.ATInstallApp?.());
  if (sidebarToggle) {
    sidebarToggle.classList.add('at-sidebar-toggle');
    sidebarToggle.setAttribute('aria-controls', appSidebar.id);
  }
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
