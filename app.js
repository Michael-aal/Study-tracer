(() => {
  "use strict";
  const DB_NAME = "academic-tracker-db";
  const STORE = "state";
  const KEY = "main";
  const defaults = () => ({version:2, accountUserId:null, academicYear:"2026–2027", term:"Term 1", subjects:[], scores:{}, targets:{}, assessments:{}, updatedAt:new Date().toISOString()});
  let state = defaults();
  const pageFile = location.pathname.split("/").pop() || "dashboard.html";
  const pageView = pageFile === "subjects.html" ? "subjects" : pageFile === "focus.html" ? "focus" : pageFile === "subject.html" ? "subject" : "";
  const validViews = new Set(["dashboard","subjects","scores","reports","settings","focus"]);
  const queryView = new URLSearchParams(location.search).get("view");
  let view = pageView || (validViews.has(queryView) ? queryView : "dashboard");
  let focusHistory = [];
  let focusAccountId = null;
  let focusSyncMessage = "Focus-session sync status will appear here.";
  let dashboardSessionVerified = false;
  let dashboardDataLoading = true;
  let dashboardLoadError = "";
  let termOverviewTerm = null;
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const dispatchActionEvent = (target,type,message="") => target?.dispatchEvent(new CustomEvent(type,{detail:{message}}));
  const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
  const dbOpen = () => new Promise((resolve,reject) => {
    if (!("indexedDB" in window)) return resolve(null);
    const req = indexedDB.open(DB_NAME,1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const API_BASE = (window.AT_API_BASE || (["localhost", "127.0.0.1"].includes(window.location.hostname) ? window.location.origin : "https://academic-tracker-0b2q.onrender.com")).replace(/\/$/, "");
  const apiToken = () => localStorage.getItem("academic-tracker-token") || "";
  const accountUserId = () => { try { return JSON.parse(localStorage.getItem("academic-tracker-user") || "null")?.id || null; } catch { return null; } };
  async function apiRequest(path, options = {}) {
    const token = apiToken();
    if (!token) throw new Error("Your session is missing. Please log in again.");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let response;
    try {
      response = await fetch(API_BASE + path, {
        ...options,
        signal: controller.signal,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, ...(options.headers || {}) }
      });
    } catch (error) {
      if (error.name === "AbortError") throw new Error("The account service did not respond in time. Your saved dashboard data is still available; syncing can be retried.");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
    document.addEventListener("change", event => {
      if (event.target.matches("[data-term-overview-term]")) {
        termOverviewTerm = event.target.value;
        render();
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) {
        try { localStorage.removeItem("academic-tracker-token"); localStorage.removeItem("academic-tracker-user"); } catch {}
        window.location.replace("login.html");
      }
      const error = new Error(data.error || "Could not sync your subjects. Please try again.");
      error.status = response.status;
      throw error;
    }
    return data;
  }
  function remapSubjectId(oldId, newId) {
    if (!oldId || !newId || oldId === newId) return;
    if (state.targets[oldId] !== undefined && state.targets[newId] === undefined) state.targets[newId] = state.targets[oldId];
    delete state.targets[oldId];
    if (state.assessments[oldId] && !state.assessments[newId]) state.assessments[newId] = state.assessments[oldId];
    delete state.assessments[oldId];
    for (const key of Object.keys(state.scores)) {
      if (!key.endsWith("|" + oldId)) continue;
      const nextKey = key.slice(0, -oldId.length) + newId;
      state.scores[nextKey] = { ...(state.scores[key] || {}), ...(state.scores[nextKey] || {}) };
      delete state.scores[key];
    }
    const focus = focusSession();
    if (focus?.subjectId === oldId) saveFocusSession({ ...focus, subjectId: newId });
  }
  async function syncSubjectsFromServer() {
    if (!apiToken()) return;
    const [data, trackerData] = await Promise.all([
      apiRequest("/api/subjects?academicYear=" + encodeURIComponent(state.academicYear) + "&term=" + encodeURIComponent(state.term)),
      apiRequest("/api/user-data/secondary-tracker")
    ]);
    const savedTracker = trackerData.records?.find(record => record.recordId === "main")?.data;
    if (savedTracker) {
      state.scores = { ...state.scores, ...(savedTracker.scores || {}) };
      state.assessments = { ...state.assessments, ...(savedTracker.assessments || {}) };
      state.targets = { ...state.targets, ...(savedTracker.targets || {}) };
      state.academicYear = savedTracker.academicYear || state.academicYear;
      state.term = savedTracker.term || state.term;
    }
    const remoteSubjects = Array.isArray(data.subjects) ? data.subjects : [];
    const previous = [...state.subjects];
    const synced = [];
    for (const remote of remoteSubjects) {
      const local = previous.find(subject => subject.serverId === remote.id || subject.name.trim().toLocaleLowerCase("en") === remote.name.trim().toLocaleLowerCase("en"));
      if (local) remapSubjectId(local.id, remote.id);
      synced.push({ ...(local || {}), id: remote.id, serverId: remote.id, name: remote.name, createdAt: remote.createdAt || local?.createdAt || new Date().toISOString() });
      state.targets[remote.id] = remote.targetPercentage;
    }
    const deletedSubjectIds = new Set(Array.isArray(data.deletedSubjectIds) ? data.deletedSubjectIds : []);
    for (const local of previous) {
      const oldServerId = local.serverId || local.id;
      if (deletedSubjectIds.has(oldServerId)) {
        delete state.targets[local.id];
        delete state.assessments[local.id];
        delete state.targets[oldServerId];
        delete state.assessments[oldServerId];
        for (const key of Object.keys(state.scores)) if (key.endsWith("|" + local.id) || key.endsWith("|" + oldServerId)) delete state.scores[key];
        continue;
      }
      if (synced.some(subject => subject.serverId === local.serverId || subject.name.trim().toLocaleLowerCase("en") === local.name.trim().toLocaleLowerCase("en"))) continue;
      const created = await apiRequest("/api/subjects", { method: "POST", body: JSON.stringify({ name: local.name, targetPercentage: targetFor(local.id) }) });
      remapSubjectId(local.id, created.subject.id);
      synced.push({ ...local, id: created.subject.id, serverId: created.subject.id });
    }
    state.subjects = synced;
    state.accountUserId = accountUserId();
    if (!savedTracker) {
      await apiRequest("/api/user-data/secondary-tracker/main", {
        method: "PUT",
        body: JSON.stringify({ data: { scores: state.scores, assessments: state.assessments, targets: state.targets, academicYear: state.academicYear, term: state.term } })
      });
    }
    await save(false, false);
  }
  async function archiveLegacyState(userId) {
    const backupKey = "legacy-backup-" + userId;
    const legacyFocus = (() => { try { return JSON.parse(localStorage.getItem("academic-tracker-focus-session") || "null"); } catch { return null; } })();
    const backupData = { ...state, legacyFocusSession: legacyFocus };
    try {
      const db = await dbOpen();
      if (db) {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, "readwrite");
          tx.objectStore(STORE).put(backupData, backupKey);
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      } else {
        localStorage.setItem("academic-tracker-legacy-backup:" + userId, JSON.stringify(backupData));
      }
    } catch (error) {
      console.error("Could not archive legacy local records", error);
      throw new Error("Your previous browser records could not be safely archived. Please export a backup before continuing.");
    }
  }
  async function load() {
    if (!window.AT_DASHBOARD_AUTH_READY) throw new Error("Dashboard session verification did not start. Please reload the page.");
    // Paint the dashboard shell before IndexedDB or the account service responds.
    // It contains no account-specific cached data at this point.
    dashboardDataLoading = false;
    render();

    // Load the local snapshot while session verification is in flight. This
    // avoids making the dashboard wait for a potentially sleeping API before
    // showing data already saved on this device.
    try {
      const db = await dbOpen();
      if (db) {
        const value = await new Promise((resolve,reject) => { const tx=db.transaction(STORE,"readonly"); const r=tx.objectStore(STORE).get(KEY); r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error); });
        db.close(); if (value) state = {...defaults(),...value};
      } else { const raw=localStorage.getItem(KEY); if(raw) state={...defaults(),...JSON.parse(raw)}; }
    } catch(e) { console.warn("Could not load saved records",e); }

    // Never preview another account's cached records. Keep a private in-memory
    // copy so it can be restored only after the matching session is verified.
    let withheldState = null;
    const cachedUserId = accountUserId();
    if (state.accountUserId && cachedUserId && state.accountUserId !== cachedUserId) state = defaults();
    const hasCachedRecords = state.subjects.length > 0 || Object.keys(state.scores).length > 0 || Object.keys(state.assessments).length > 0;
    const safeToPreview = !hasCachedRecords || Boolean(state.accountUserId && cachedUserId && state.accountUserId === cachedUserId);
    if (safeToPreview) {
      render();
    } else {
      withheldState = state;
      state = defaults();
      render();
    }

    const auth = await window.AT_DASHBOARD_AUTH_READY;
    if (!auth?.authorized) return;
    dashboardSessionVerified = true;
    const signedInUserId = accountUserId();
    focusAccountId = signedInUserId;
    if (withheldState) {
      state = !withheldState.accountUserId || withheldState.accountUserId === signedInUserId
        ? withheldState
        : defaults();
    }
    const legacyFocus = (() => { try { return JSON.parse(localStorage.getItem("academic-tracker-focus-session") || "null"); } catch { return null; } })();
    const hasUnownedLegacyData = !state.accountUserId && signedInUserId && (state.subjects.length > 0 || Object.keys(state.scores).length > 0 || Boolean(legacyFocus));
    if (hasUnownedLegacyData) {
      const importLegacy = window.confirm("We found academic records saved in this browser. Import them into the account you just signed into? Only choose OK if these records belong to you. Choose Cancel to keep them separate from this account.");
      if (!importLegacy) {
        await archiveLegacyState(signedInUserId);
        state = defaults();
        localStorage.removeItem("academic-tracker-focus-session");
        alert("Your previous browser records were kept in a separate local backup and were not added to this account.");
      } else if (legacyFocus) {
        localStorage.setItem(focusStorageKey(), JSON.stringify(legacyFocus));
        localStorage.removeItem("academic-tracker-focus-session");
      }
    }
    if (state.accountUserId && signedInUserId && state.accountUserId !== signedInUserId) state = defaults();
    if (signedInUserId) state.accountUserId = signedInUserId;
    render();
    let loadNotice = "";
    // These reads are independent; run them together instead of making the
    // dashboard wait for each API round trip in sequence.
    const [syncResult, focusResult] = await Promise.allSettled([
      syncSubjectsFromServer(),
      apiRequest("/api/user-data/focus-sessions")
    ]);
    if (syncResult.status === "rejected") {
      const e = syncResult.reason;
      console.error("Could not sync academic tracker data with the account database", e);
      if (e.status === 401) return;
      if (apiToken()) loadNotice = "Your academic records could not sync with your account. Your saved dashboard data is still available on this device. " + e.message;
      dashboardLoadError = e.message || "Your academic records could not be loaded.";
    }
    if (focusResult.status === "fulfilled") {
      try {
        const focusData = focusResult.value;
        focusHistory = (focusData.records || []).filter(record => record.recordId !== "active" && record.data?.status === "completed").map(record => ({ ...record.data, savedAt: record.updatedAt })).slice(0, 20);
        const remoteFocus = focusData.records?.find(record => record.recordId === "active")?.data;
        if (remoteFocus) localStorage.setItem(focusStorageKey(), JSON.stringify(remoteFocus));
        const localFocus = focusSession();
        if (localFocus?.status === "completed") {
          rememberFocusSession(localFocus);
          await saveFocusSession(localFocus);
        } else if (!remoteFocus && localFocus) {
          await saveFocusSession(localFocus);
        } else {
          focusSyncMessage = "Focus sessions are connected to your account.";
        }
      } catch (e) {
        console.warn("Could not sync focus history with the account database", e);
        if (e.status === 401) return;
        if (!loadNotice && apiToken()) loadNotice = "Learning activity could not sync right now. " + e.message;
      }
    } else {
      const e = focusResult.reason;
      console.warn("Could not sync focus history with the account database", e);
      if (e.status === 401) return;
      if (!loadNotice && apiToken()) loadNotice = "Learning activity could not sync right now. " + e.message;
    }
    render();
    if (loadNotice) {
      const notice = document.createElement("p");
      notice.className = "notice";
      notice.setAttribute("role", "status");
      notice.textContent = loadNotice;
      $("#app")?.prepend(notice);
    }
  }
  async function save(renderAfter = true, syncRemote = true) {
    state.updatedAt = new Date().toISOString();
    try {
      const db = await dbOpen();
      if (db) { await new Promise((resolve,reject) => { const tx=db.transaction(STORE,"readwrite"); tx.objectStore(STORE).put(state,KEY); tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); }); db.close(); }
      else localStorage.setItem(KEY,JSON.stringify(state));
    } catch(e) { alert("Could not save your changes on this device. Please check available storage and export a backup."); console.error(e); }
    if (syncRemote && apiToken()) {
      try {
        await apiRequest("/api/user-data/secondary-tracker/main", {
          method: "PUT",
          body: JSON.stringify({ data: { scores: state.scores, assessments: state.assessments, targets: state.targets, academicYear: state.academicYear, term: state.term } })
        });
      } catch (error) {
        console.error("Account data sync failed", error);
        if (renderAfter) alert("Your changes are saved on this device, but could not sync to your account. Please check your connection before switching devices.");
      }
    }
    if (renderAfter) render();
  }
  const id = () => (crypto.randomUUID ? crypto.randomUUID() : "s"+Date.now()+Math.random().toString(16).slice(2));
  const defaultAssessments = (sid) => { const old= sid ? subjectScore(sid) : {}; return [
    {id:"CA1",name:"Test 1",type:"TEST",max:num(old.CA1Max??10)},
    {id:"CA2",name:"Test 2",type:"TEST",max:num(old.CA2Max??10)},
    {id:"CA3",name:"Test 3",type:"TEST",max:num(old.CA3Max??10)},
    {id:"Exam",name:"Final exam",type:"EXAM",max:num(old.ExamMax??70)}
  ]; };
  const scoreKey = sid => state.academicYear+"|"+state.term+"|"+sid;
  function subjectScore(sid) { return state.scores[scoreKey(sid)] || {}; }
  function itemsFor(sid) {
    if (!Array.isArray(state.assessments[sid]) || !state.assessments[sid].length) state.assessments[sid] = defaultAssessments(sid);
    return state.assessments[sid];
  }
  function getActual(sid,item) { const v=subjectScore(sid)[item.id]; return v===undefined||v===null||v===""?null:num(v); }
  function getTotal(sid) { return itemsFor(sid).reduce((a,item)=>a+(getActual(sid,item)??0),0); }
  function getMaxTotal(sid) { return itemsFor(sid).reduce((a,item)=>a+num(item.max),0); }
  function getEntered(sid) { return itemsFor(sid).filter(item=>getActual(sid,item)!==null).length; }
  function isComplete(sid) { return itemsFor(sid).length>0 && getEntered(sid)===itemsFor(sid).length; }
  function pct(sid) { const m=getMaxTotal(sid);return m?Math.round(getTotal(sid)/m*100):0; }
  const targetFor = sid => {
    const value = state.targets[sid];
    return value === undefined || value === null || value === "" ? null : num(value);
  };
  const targetLabel = sid => {
    const target = targetFor(sid);
    return target === null ? "No goal" : target + "%";
  };
  function average() { const list=state.subjects.filter(s=>getEntered(s.id)>0); return list.length?Math.round(list.reduce((a,s)=>a+pct(s.id),0)/list.length):0; }
  const focusStorageKey = () => "academic-tracker-focus-session:" + (focusAccountId || "legacy");
  const focusSession = () => { try { return JSON.parse(localStorage.getItem(focusStorageKey()) || "null"); } catch { return null; } };
  const focusRecordId = session => "session-" + String(session.startedAt || session.completedAt || Date.now()).replace(/[^a-zA-Z0-9_-]/g, "-");
  function rememberFocusSession(session) {
    if (!session || session.status !== "completed") return;
    const recordId = focusRecordId(session);
    const existingIndex = focusHistory.findIndex(item => focusRecordId(item) === recordId);
    const entry = { ...session, savedAt: session.completedAt || new Date().toISOString() };
    if (existingIndex >= 0) focusHistory[existingIndex] = entry;
    else focusHistory.unshift(entry);
    focusHistory = focusHistory.slice(0, 20);
  }
  function updateFocusSyncStatus() {
    const status = $("#focus-sync-status");
    if (!status) return;
    status.textContent = focusSyncMessage;
    status.classList.toggle("is-error", focusSyncMessage.includes("failed"));
  }
  async function saveFocusSession(session) {
    if (session) {
      localStorage.setItem(focusStorageKey(), JSON.stringify(session));
      rememberFocusSession(session);
    } else {
      localStorage.removeItem(focusStorageKey());
    }
    if (!apiToken()) {
      focusSyncMessage = "Saved on this device only. Sign in to sync focus history to your account.";
      updateFocusSyncStatus();
      return false;
    }
    focusSyncMessage = "Saving focus session to your account…";
    updateFocusSyncStatus();
    try {
      const requests = [session
        ? apiRequest("/api/user-data/focus-sessions/active", { method: "PUT", body: JSON.stringify({ data: session }) })
        : apiRequest("/api/user-data/focus-sessions/active", { method: "DELETE" })];
      if (session?.status === "completed") {
        requests.push(apiRequest("/api/user-data/focus-sessions/" + encodeURIComponent(focusRecordId(session)), {
          method: "PUT",
          body: JSON.stringify({ data: session })
        }));
      }
      await Promise.all(requests);
      focusSyncMessage = "Focus session and history saved to your account.";
      return true;
    } catch (error) {
      console.warn("Could not sync focus session with the account database", error);
      focusSyncMessage = "Saved on this device, but account sync failed: " + error.message;
      return false;
    } finally {
      updateFocusSyncStatus();
    }
  }
  const formatFocusTime = ms => { const seconds=Math.max(0,Math.ceil(ms/1000)); return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0"); };
  function setView(next) {
    if (!validViews.has(next)) return;
    view=next;
    if (pageFile === "dashboard.html") {
      const url = new URL(location.href);
      if (next === "dashboard") url.searchParams.delete("view");
      else url.searchParams.set("view", next);
      history.pushState({view:next}, "", url);
    }
    document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
    render();
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function syncViewFromLocation() {
    const file = location.pathname.split("/").pop() || "dashboard.html";
    const directView = file === "subjects.html" ? "subjects" : file === "focus.html" ? "focus" : file === "subject.html" ? "subject" : "";
    const requestedView = new URLSearchParams(location.search).get("view");
    view = directView || (validViews.has(requestedView) ? requestedView : "dashboard");
    render();
  }
  window.addEventListener("popstate", syncViewFromLocation);
  function heading(title,subtitle,action="") { return '<div class="section-heading"><div><h2>'+title+'</h2><p>'+subtitle+'</p></div>'+action+'</div>'; }
  function stat(label,value,foot) { return '<article class="card"><div class="stat-label">'+label+'</div><div class="stat-value">'+value+'</div><div class="stat-foot">'+foot+'</div></article>'; }
  function dashboardStatCard(icon,title,value,foot,href) {
    return '<article class="card dashboard-stat-card"><div class="dashboard-stat-top"><span class="dashboard-stat-icon" data-icon="'+icon+'" aria-hidden="true"></span><strong>'+title+'</strong></div><div class="dashboard-stat-bottom"><strong>'+value+'</strong><a href="'+href+'">See Details <span aria-hidden="true">›</span></a></div><div class="dashboard-stat-foot">'+foot+'</div></article>';
  }
  function renderDashboardIcons() {
    const slots = document.querySelectorAll(".dashboard-stat-icon[data-icon], .dashboard-welcome [data-icon]");
    if (window.StudyTracerIcons) {
      slots.forEach(slot => window.StudyTracerIcons.render(slot, slot.dataset.icon, 18));
      return;
    }
    const iconScript = document.querySelector('script[src$="icon-system.js"]');
    if (iconScript) {
      iconScript.addEventListener("load", renderDashboardIcons, { once: true });
    } else {
      const script = document.createElement("script");
      script.src = "icon-system.js";
      script.addEventListener("load", renderDashboardIcons, { once: true });
      document.head.appendChild(script);
    }
  }
  function subjectRows() {
    if(!state.subjects.length) return '<div class="empty"><strong>Your tracker starts with one subject.</strong>Add the subjects you study, then record targets and scores.<br><br><button class="button primary" data-action="add-subject"><span data-icon="add" aria-hidden="true"></span> Add a subject</button></div>';
    return state.subjects.map(s=>{const n=getEntered(s.id),p=pct(s.id);return '<div class="subject-row"><div class="subject-icon">'+esc(s.name.trim().slice(0,1).toUpperCase())+'</div><div class="subject-info"><strong>'+esc(s.name)+'</strong><small>'+n+'/'+itemsFor(s.id).length+' assessments entered · Target '+targetLabel(s.id)+'</small><div class="progress-track" style="margin-top:9px"><div class="progress-fill" style="width:'+p+'%"></div></div></div><div class="subject-score">'+(n?p+'%':'—')+'<small>'+(n?getTotal(s.id)+'/'+getMaxTotal(s.id):"No scores")+'</small></div></div>';}).join("");
  }
  function dashboardFeatureCard(icon, eyebrow, title, description, href, actionLabel) {
    return '<a class="dashboard-feature-card" href="'+href+'"><span class="dashboard-feature-icon" aria-hidden="true">'+icon+'</span><span class="dashboard-feature-eyebrow">'+eyebrow+'</span><strong>'+title+'</strong><p>'+description+'</p><span class="dashboard-feature-action">'+actionLabel+' <span data-icon="arrow" aria-hidden="true"></span></span></a>';
  }
  function termOverviewCard() {
    const selectedTerm = termOverviewTerm || state.term;
    const termOptions = ["Term 1","Term 2","Term 3"].map(term => '<option '+(selectedTerm===term?'selected':'')+'>'+term+'</option>').join("");
    if (dashboardDataLoading) return '<article class="dashboard-snapshot-card dashboard-term-overview-card"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">ACADEMIC OVERVIEW</span><h2>Term Overview</h2><p>Loading your term goals and actual scores…</p></div></div><div class="term-overview-state" role="status">Loading term overview…</div></article>';
    if (dashboardLoadError) return '<article class="dashboard-snapshot-card dashboard-term-overview-card"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">ACADEMIC OVERVIEW</span><h2>Term Overview</h2><p>Your saved term data could not be loaded.</p></div></div><div class="term-overview-state is-error" role="alert">'+esc(dashboardLoadError)+'</div></article>';
    if (!state.subjects.length) return '<article class="dashboard-snapshot-card dashboard-term-overview-card"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">ACADEMIC OVERVIEW</span><h2>Term Overview</h2><p>Compare subject goals with actual term scores.</p></div></div><div class="term-overview-state"><strong>No subjects yet</strong><span>Add subjects to see term goals and actual scores.</span></div></article>';
    const scoreKeyFor = (sid,term) => state.academicYear+"|"+term+"|"+sid;
    const actualFor = (sid,item,term) => {
      const value = state.scores[scoreKeyFor(sid,term)]?.[item.id];
      return value===undefined||value===null||value===""?null:num(value);
    };
    const enteredFor = (sid,term) => itemsFor(sid).filter(item => actualFor(sid,item,term)!==null).length;
    const totalFor = (sid,term) => itemsFor(sid).reduce((sum,item) => sum+(actualFor(sid,item,term)??0),0);
    const maxFor = sid => itemsFor(sid).reduce((sum,item) => sum+num(item.max),0);
    const pctFor = (sid,term) => {
      const max=maxFor(sid);
      return max?Math.round(totalFor(sid,term)/max*100):0;
    };
    const rows = state.subjects.map(subject => {
      const items=itemsFor(subject.id), entered=enteredFor(subject.id,selectedTerm), complete=items.length>0&&entered===items.length;
      const goal=targetFor(subject.id), actual=entered?pctFor(subject.id,selectedTerm):null;
      const difference=complete&&goal!==null&&actual!==null?actual-goal:null;
      const status=!goal&&goal!==0?"No goal":entered===0?"No scores":!complete?"In progress":difference!==null&&difference<0?"Goal missed":"Goal met";
      const breakdown=items.map(item => {
        const score=actualFor(subject.id,item,selectedTerm);
        const label=item.type==="EXAM"?"Exam":"CA";
        return '<span>'+label+' · '+esc(item.name)+': '+(score===null?'—':score+'/'+num(item.max))+'</span>';
      }).join("");
      return '<div class="term-overview-course"><div class="term-overview-course-head"><strong>'+esc(subject.name)+'</strong><span class="term-overview-status '+(status==="Goal missed"?"is-missed":status==="Goal met"?"is-met":"")+'">'+status+'</span></div><div class="term-overview-metrics"><span><small>Goal</small><b>'+ (goal===null?"No goal":goal+"%") +'</b></span><span><small>Actual</small><b>'+ (entered===0?"No scores":!complete?"In progress":actual+"%") +'</b></span><span><small>Difference</small><b>'+ (difference===null?"—":(difference>0?"+":"")+difference+" pts") +'</b></span></div><div class="term-overview-breakdown">'+breakdown+'</div></div>';
    }).join("");
    const scored = state.subjects.filter(subject => enteredFor(subject.id,selectedTerm)>0);
    const overall = scored.length ? Math.round(scored.reduce((sum,subject)=>sum+pctFor(subject.id,selectedTerm),0)/scored.length) : null;
    const completeAll = state.subjects.every(subject => enteredFor(subject.id,selectedTerm)===itemsFor(subject.id).length);
    let met=0,notMet=0,awaiting=0;
    state.subjects.forEach(subject=>{
      const entered=enteredFor(subject.id,selectedTerm), complete=itemsFor(subject.id).length>0&&entered===itemsFor(subject.id).length, goal=targetFor(subject.id), actual=complete?pctFor(subject.id,selectedTerm):null;
      if(!complete||entered===0||goal===null) awaiting++;
      else if(actual>=goal) met++;
      else notMet++;
    });
    const total=state.subjects.length;
    const metPct=total?met/total*100:0, notMetPct=total?notMet/total*100:0, awaitingPct=total?awaiting/total*100:0;
    const gradient='conic-gradient(var(--st-green) 0 '+metPct+'%, var(--st-accent) '+metPct+'% '+(metPct+notMetPct)+'%, var(--st-text-muted) '+(metPct+notMetPct)+'% '+(metPct+notMetPct+awaitingPct)+'%, var(--st-interactive) '+(metPct+notMetPct+awaitingPct)+'% 100%)';
    return '<article class="dashboard-snapshot-card dashboard-term-overview-card"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">ACADEMIC OVERVIEW</span><h2>Term Overview</h2><p>Compare subject goals with actual scores for the selected term.</p></div><label class="term-overview-select">Term<select data-term-overview-term>'+termOptions+'</select></label></div><div class="term-overview-chart-wrap"><div class="term-overview-donut" style="background:'+gradient+'" role="img" aria-label="'+met+' goals met, '+notMet+' goals not met, '+awaiting+' awaiting results or no goal"><div><strong>'+ (overall===null?"—":overall+"%") +'</strong><small>'+ (overall===null?"No scores":completeAll?"Overall actual":"In progress") +'</small></div></div><div class="term-overview-legend"><span><i class="is-met"></i>Goals met <b>'+met+'</b></span><span><i class="is-missed"></i>Goals not met <b>'+notMet+'</b></span><span><i class="is-awaiting"></i>Awaiting results / no goal <b>'+awaiting+'</b></span></div></div><div class="term-overview-courses">'+rows+'</div></article>';
  }
  function dashboard() {
    const total=state.subjects.length, withScores=state.subjects.filter(s=>getEntered(s.id)>0).length, completeSubjects=state.subjects.filter(s=>isComplete(s.id)).length;
    const pending=state.subjects.reduce((a,s)=>a+itemsFor(s.id).length-getEntered(s.id),0);
    const assessmentCount=state.subjects.reduce((a,s)=>a+itemsFor(s.id).length,0);
    const enteredCount=state.subjects.reduce((a,s)=>a+getEntered(s.id),0);
    const coverage=assessmentCount?Math.round(enteredCount/assessmentCount*100):0;
    const subjectQuery=state.subjects[0]?.name||"secondary school lessons";
    return '<section class="dashboard-welcome"><div><span class="dashboard-kicker">YOUR PERSONAL LEARNING SPACE</span><h2>Make today a learning day.</h2><p>Your academic progress, study tools and learning activities — all in one place.</p><div class="dashboard-welcome-actions"><a class="button primary" href="study-plan.html">Open study planner <span data-icon="arrow" aria-hidden="true"></span></a><a class="button secondary" href="ai-learning.html">Explore AI learning <span data-icon="arrow" aria-hidden="true"></span></a></div></div></section>'+
    '<div class="grid stats-grid">'+dashboardStatCard("book","SUBJECTS",total,"In your current tracker","subjects.html")+dashboardStatCard("chart","CURRENT AVERAGE",withScores?average()+"%":"—",withScores?"Across subjects with scores":"Enter scores to calculate","dashboard.html?view=reports")+dashboardStatCard("check","ASSESSMENTS ENTERED",enteredCount,"of "+assessmentCount+" possible entries","dashboard.html?view=scores")+dashboardStatCard("clock","MISSING SCORES",pending,pending?"Missing scores are not treated as zero":"All subject assessments entered","dashboard.html?view=scores")+'</div>'+
    '<section class="dashboard-streak-row" aria-label="Learning streak and weekly activity"><article class="dashboard-streak-card"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">BUILD A ROUTINE</span><h2>Learning streak</h2><p>Consistency grows through real learning activity.</p></div><span class="dashboard-streak-flame" data-icon="sparkles" aria-hidden="true"></span></div><div class="dashboard-streak-metrics"><div><strong id="dashboard-current-streak">—</strong><span>Current streak</span></div><div><strong id="dashboard-longest-streak">—</strong><span>Longest streak</span></div><div><strong id="dashboard-total-xp">—</strong><span>Total XP</span></div></div><div class="dashboard-activity-summary"><strong>Learning activity</strong><span id="dashboard-activity-total">Loading activity…</span></div><div class="dashboard-heatmap-scroll"><div class="dashboard-heatmap-months" id="dashboard-heatmap-months" aria-hidden="true"></div><div class="dashboard-heatmap-layout"><div class="dashboard-heatmap-weekdays" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span></div><div class="dashboard-heatmap" id="dashboard-heatmap" role="group" aria-label="Learning activity over the last 12 months"></div></div></div><div class="dashboard-heatmap-legend"><span>Less</span><i class="level-0"></i><i class="level-1"></i><i class="level-2"></i><i class="level-3"></i><i class="level-4"></i><span>More</span></div><p class="dashboard-streak-note" id="dashboard-streak-note" role="status">Loading your learning activity…</p><a class="dashboard-inline-link" href="level-up.html">View achievements and activity <span data-icon="arrow" aria-hidden="true"></span></a></article>'+
    termOverviewCard()+'</section>'+
    '<section class="dashboard-video-section"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">WATCH · LEARN · UNDERSTAND</span><h2>Educational videos</h2><p>Explore lesson videos selected for your learning level and subjects.</p></div><a class="dashboard-view-all" href="educational-videos.html">Browse all videos <span data-icon="arrow" aria-hidden="true"></span></a></div><div class="dashboard-video-grid" id="dashboard-video-grid" data-query="'+esc(subjectQuery)+'"><article class="dashboard-video-placeholder"><div class="dashboard-video-placeholder-art"></div><div><strong>Finding lessons for you…</strong><span>Educational videos will appear here.</span></div></article></div><p class="dashboard-video-status" id="dashboard-video-status" role="status">Loading recommended lessons…</p></section>'+
    '<section class="dashboard-subject-section"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">YOUR ACADEMIC RECORDS</span><h2>Your subjects</h2><p>Track assessment marks and see how each subject is progressing.</p></div><button class="button primary" data-action="add-subject"><span data-icon="add" aria-hidden="true"></span> Add subject</button></div><article class="card">'+subjectRows()+'</article></section>';
  }
  async function loadDashboardPreviews() {
    const requestId=++dashboardPreviewRequest;
    const token=apiToken();
    if(!token)return;
    const API=API_BASE;
    try {
      const response=await fetch(API+"/api/learning/progress",{headers:{Authorization:"Bearer "+token}});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"Learning activity is unavailable.");
      if(requestId!==dashboardPreviewRequest||view!=="dashboard")return;
      const progress=data.progress||{}, events=Array.isArray(progress.events)?progress.events:[];
      const dateKey=value=>{const date=new Date(value);if(Number.isNaN(date.getTime()))return null;return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");};
      const dayXp=new Map((Array.isArray(progress.dailyActivity)?progress.dailyActivity:[]).map(item=>[String(item.date),Number(item.xp)||0]));
      const today=new Date();today.setHours(0,0,0,0);
      const activeDates=[...dayXp.keys()].sort(),active=new Set(activeDates);
      const stampForKey=key=>{const parts=key.split("-").map(Number);return new Date(parts[0],parts[1]-1,parts[2]).getTime();};
      const todayKey=dateKey(today.toISOString()),yesterday=new Date(today);yesterday.setDate(yesterday.getDate()-1);
      let streak=0,cursor=active.has(todayKey)?new Date(today):yesterday;
      while(active.has(dateKey(cursor.toISOString()))){streak++;cursor.setDate(cursor.getDate()-1);}
      let longest=0,run=0,previous=null;
      for(const key of activeDates){const stamp=stampForKey(key);if(previous!==null){const diff=Math.round((stamp-previous)/86400000);run=diff===1?run+1:1;}else run=1;longest=Math.max(longest,run);previous=stamp;}
      const current=$("#dashboard-current-streak"),best=$("#dashboard-longest-streak"),xp=$("#dashboard-total-xp"),heatmap=$("#dashboard-heatmap"),months=$("#dashboard-heatmap-months"),note=$("#dashboard-streak-note"),activityTotal=$("#dashboard-activity-total");
      if(current)current.textContent=streak+" "+(streak===1?"day":"days");
      if(best)best.textContent=longest+" "+(longest===1?"day":"days");
      if(xp)xp.textContent=(Number(progress.totalXp)||0).toLocaleString()+" XP";
      if(activityTotal)activityTotal.textContent=(Number(progress.totalXp)||0).toLocaleString()+" XP earned · "+activeDates.length+" active days";
      if(heatmap){
        const endDate=new Date(today),startDate=new Date(today);startDate.setDate(startDate.getDate()-364);startDate.setDate(startDate.getDate()-((startDate.getDay()+6)%7));
        const cells=[],monthLabels=[];let previousMonth="";
        for(let weekIndex=0;weekIndex<53;weekIndex++){
          const weekDate=new Date(startDate);weekDate.setDate(startDate.getDate()+weekIndex*7);
          const monthKey=weekDate.getFullYear()+"-"+weekDate.getMonth();
          if(monthKey!==previousMonth){monthLabels.push({week:weekIndex,label:weekDate.toLocaleDateString(undefined,{month:"short"})});previousMonth=monthKey;}
          for(let dayIndex=0;dayIndex<7;dayIndex++){
            const date=new Date(weekDate);date.setDate(weekDate.getDate()+dayIndex);
            const key=dateKey(date.toISOString()),amount=dayXp.get(key)||0,level=amount<=0?0:amount<10?1:amount<20?2:amount<40?3:4;
            const future=date>endDate,title=date.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"})+" · "+amount+" XP";
            cells.push('<span class="dashboard-heatmap-day level-'+level+(future?' is-future':'')+'" role="img" aria-label="'+title+'" title="'+title+'"></span>');
          }
        }
        heatmap.innerHTML=cells.join("");
        if(months)months.innerHTML=monthLabels.map(item=>'<span style="grid-column:'+(item.week+1)+'">'+item.label+'</span>').join("");
      }
      if(note)note.textContent=streak?"You have recorded learning activity on "+streak+" consecutive "+(streak===1?"day":"days")+". Keep your routine manageable.":"Your streak starts when you complete a learning activity. Your history will appear here.";
    } catch(error) {
      if(requestId!==dashboardPreviewRequest)return;
      const note=$("#dashboard-streak-note");if(note)note.textContent="Learning activity could not be loaded right now.";
      console.warn("Dashboard learning activity unavailable",error);
    }
    try {
      const host=$("#dashboard-video-grid"),status=$("#dashboard-video-status");
      if(!host)return;
      const query=state.subjects[0]?.name||"secondary school lessons";
      const response=await fetch(API+"/api/videos/search?q="+encodeURIComponent(query+" lesson"),{headers:{Authorization:"Bearer "+token}});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"Could not load educational videos.");
      if(requestId!==dashboardPreviewRequest||view!=="dashboard")return;
      const videos=Array.isArray(data.items)?data.items.slice(0,3):[];
      if(!videos.length){host.innerHTML='<article class="dashboard-video-empty"><strong>No lesson previews yet</strong><p>Search for a subject or topic in Educational Videos to find lessons.</p><a href="educational-videos.html">Find educational videos <span data-icon="arrow" aria-hidden="true"></span></a></article>';if(status)status.textContent="Video suggestions are based on your first subject when available.";return;}
      host.innerHTML=videos.map(video=>'<a class="dashboard-video-card" href="educational-videos.html?search='+encodeURIComponent(video.title||query)+'"><span class="dashboard-video-thumb"><img src="'+esc(video.thumbnail||"")+'" alt="" loading="lazy"><span class="dashboard-play" data-icon="play" aria-hidden="true"></span></span><span class="dashboard-video-copy"><strong>'+esc(video.title||"Educational lesson")+'</strong><small>'+esc(video.channelTitle||"Educational video")+'</small><span>Open in Educational Videos →</span></span></a>').join("");
      if(status)status.textContent="Select a lesson to open it in your Educational Videos workspace.";
    } catch(error) {
      if(requestId!==dashboardPreviewRequest)return;
      const host=$("#dashboard-video-grid"),status=$("#dashboard-video-status");
      if(host)host.innerHTML='<article class="dashboard-video-empty"><strong>Videos are temporarily unavailable</strong><p>You can still browse and search the full lesson library.</p><a href="educational-videos.html">Open Educational Videos <span data-icon="arrow" aria-hidden="true"></span></a></article>';
      if(status)status.textContent="The video preview could not be loaded.";
      console.warn("Dashboard video preview unavailable",error);
    }
  }
  function scoresView() {
    if(!state.subjects.length) return '<article class="card">'+subjectRows()+'</article>';
    const cards=state.subjects.map(subject=>{
      const items=itemsFor(subject.id);
      const fields=items.map(item=>'<div class="assessment-field"><label>Assessment name<input maxlength="50" value="'+esc(item.name)+'" data-assessment-name="'+esc(subject.id)+'" data-assessment-id="'+esc(item.id)+'"></label><label>Maximum mark<input type="number" min="1" max="100" step="0.5" value="'+num(item.max)+'" data-assessment-max="'+esc(subject.id)+'" data-assessment-id="'+esc(item.id)+'"></label><label>Your score<input aria-label="'+esc(subject.name)+' '+esc(item.name)+' score" type="number" min="0" max="'+num(item.max)+'" step="0.5" value="'+(getActual(subject.id,item)??'')+'" placeholder="Not entered" data-score="'+esc(subject.id)+'" data-component="'+esc(item.id)+'"></label><button class="button danger" type="button" data-action="remove-assessment" data-id="'+esc(subject.id)+'" data-assessment-id="'+esc(item.id)+'" '+(item.type==="EXAM"?'disabled aria-label="The final exam cannot be removed; edit its name if needed':'')+'>Remove</button></div>').join("");
      return '<section class="card assessment-subject"><div class="section-heading"><div><h3>'+esc(subject.name)+'</h3><p>Target '+targetLabel(subject.id)+' · '+getTotal(subject.id)+' / '+getMaxTotal(subject.id)+' marks · '+(getEntered(subject.id)===items.length?'All marks entered':getEntered(subject.id)+' of '+items.length+' marks entered')+'</p></div><span class="badge">'+pct(subject.id)+'%</span></div>'+fields+'<div class="button-row"><button class="button secondary" data-action="add-assessment" data-kind="TEST" data-id="'+esc(subject.id)+'"><span data-icon="add" aria-hidden="true"></span> Add test</button><button class="button secondary" data-action="add-assessment" data-kind="ASSIGNMENT" data-id="'+esc(subject.id)+'"><span data-icon="add" aria-hidden="true"></span> Add assignment</button>'+(items.some(i=>i.type==="EXAM")?'':'<button class="button secondary" data-action="add-assessment" data-kind="EXAM" data-id="'+esc(subject.id)+'"><span data-icon="add" aria-hidden="true"></span> Add exam</button>')+'<button class="button primary" data-action="apply-assessment-all" data-id="'+esc(subject.id)+'">Apply this setup to all subjects</button></div></section>';
    }).join("");
    return '<p class="notice">Default secondary-school setup: three tests and one final exam. Customize each subject independently. Scores and assessment setups are synced to your account database. Assessment maximums should match your teacher’s marking scheme.</p><div class="button-row" style="margin:14px 0"><button class="button secondary" data-action="add-subject"><span data-icon="add" aria-hidden="true"></span> Add subject</button></div><div class="grid">'+cards+'</div><p class="notice">For each subject, add as many tests or assignments as needed. Only one final exam is allowed in a subject setup. “Apply this setup to all subjects” copies the selected subject’s assessment structure to every subject.</p>';
  }
  function subjectsView() {
    return '<article class="card">'+heading("Your subjects","Open a subject to review its progress, or manage your subject list.",'<button class="button primary" data-action="add-subject"><span data-icon="add" aria-hidden="true"></span> Add subject</button>')+(state.subjects.length?state.subjects.map(s=>'<div class="subject-row"><span class="subject-icon">'+esc(s.name.trim().slice(0,1).toUpperCase())+'</span><div class="subject-info"><a href="subject.html?id='+encodeURIComponent(s.id)+'"><strong>'+esc(s.name)+'</strong></a><small>Target: '+targetLabel(s.id)+' · '+getEntered(s.id)+' scores entered</small></div><a class="button secondary" href="subject.html?id='+encodeURIComponent(s.id)+'">Open</a><button class="button secondary" data-action="rename-subject" data-id="'+esc(s.id)+'">Rename</button><button class="button danger" data-action="delete-subject" data-id="'+esc(s.id)+'">Remove</button></div>').join(""):'<div class="empty"><strong>No subjects yet</strong>Add the subjects you want to track.</div>')+'</article><p class="notice">Removing a subject also removes its saved scores. Subjects, targets, scores, and assessment setups are synced to your account.</p>';
  }
  function subjectDetailView() {
    const id = new URLSearchParams(location.search).get("id");
    const subject = state.subjects.find(item => item.id === id || item.serverId === id);
    if (!subject) return '<article class="card"><div class="empty"><strong>Subject not found</strong>This subject may have been removed or may belong to a different account.<br><br><a class="button secondary" href="subjects.html">Back to subjects</a></div></article>';
    const assessments = itemsFor(subject.id).map(item => {
      const score = getActual(subject.id,item);
      return '<div class="subject-row"><span class="subject-icon" aria-hidden="true">'+esc(item.name.trim().slice(0,1).toUpperCase())+'</span><div class="subject-info"><strong>'+esc(item.name)+'</strong><small>'+esc(item.type||"Assessment")+' · Maximum '+num(item.max)+'</small></div><strong class="subject-score">'+(score===null?"Not entered":score+" / "+num(item.max))+'</strong></div>';
    }).join("");
    return '<article class="card">'+heading('<a href="subjects.html">Your subjects</a> / '+esc(subject.name),'Subject progress and saved assessment information.', '<a class="button secondary" href="subjects.html">All subjects</a>')+'<div class="grid stats-grid">'+stat("TARGET",targetLabel(subject.id),"Your saved target")+stat("TOTAL",getTotal(subject.id)+" / "+getMaxTotal(subject.id),"Recorded marks")+stat("ASSESSMENTS",getEntered(subject.id)+" / "+itemsFor(subject.id).length,"Marks entered")+stat("PROGRESS",getEntered(subject.id)?pct(subject.id)+"%":"—",getEntered(subject.id)?"Based on entered marks":"No marks entered")+'</div><div class="section-heading"><div><h2>Assessments</h2><p>Scores stay blank until you enter a confirmed mark.</p></div></div>'+(assessments||'<div class="empty"><strong>No assessments configured</strong></div>')+'<div class="button-row" style="margin-top:18px"><a class="button primary" href="dashboard.html?view=scores">Manage scores</a><button class="button secondary" data-action="rename-subject" data-id="'+esc(subject.id)+'">Rename subject</button><button class="button danger" data-action="delete-subject" data-id="'+esc(subject.id)+'">Remove subject</button></div></article>';
  }
  function reportsView() {
    if(!state.subjects.length) return '<article class="card"><div class="empty"><strong>No report yet</strong>Add subjects and enter assessment marks to build your report.</div></article>';
    const list=state.subjects.filter(subject=>getEntered(subject.id)>0), overall=average(), sorted=[...list].sort((a,b)=>pct(a.id)-pct(b.id));
    const rows=state.subjects.map(subject=>'<tr><td>'+esc(subject.name)+'</td><td>'+itemsFor(subject.id).map(item=>'<div>'+esc(item.name)+': '+(getActual(subject.id,item)===null?'—':getActual(subject.id,item)+'/'+num(item.max))+'</div>').join('')+'</td><td><strong>'+getTotal(subject.id)+'/'+getMaxTotal(subject.id)+'</strong><br><span class="notice">'+(getEntered(subject.id)?pct(subject.id)+'%':'No marks')+'</span></td><td>'+targetLabel(subject.id)+'</td><td><span class="badge '+(getEntered(subject.id)&&targetFor(subject.id)!==null&&pct(subject.id)<targetFor(subject.id)?'warn':'')+'">'+(targetFor(subject.id)===null?'No goal':getEntered(subject.id)?(pct(subject.id)<targetFor(subject.id)?'Below target':'On target'):'Awaiting marks')+'</span></td></tr>').join('');
    const scoredSubjects = list.map(subject => ({ name: subject.name, score: pct(subject.id), target: targetFor(subject.id) }));
    const subjectChart = '<article class="card at-chart-card"><div class="at-chart-heading"><div><p class="eyebrow">SUBJECT PERFORMANCE</p><h3>How each subject is going</h3></div><span class="at-chart-legend"><i class="at-legend-score"></i> Score <i class="at-legend-target"></i> Target</span></div>' +
      (scoredSubjects.length ? scoredSubjects.map(item => '<div class="at-chart-row"><span class="at-chart-label">'+esc(item.name)+'</span><div class="at-chart-track"><span class="at-chart-fill" style="width:'+Math.max(0,Math.min(100,item.score))+'%"></span>'+ (item.target===null?'':'<i class="at-chart-marker" style="left:'+Math.max(0,Math.min(100,item.target))+'%" aria-label="Target '+item.target+' percent"></i>') +'</div><strong>'+item.score+'%</strong></div>').join('') : '<p class="notice">Enter marks to see subject performance.</p>') +
      '<p class="at-chart-caption">The marker shows each subject’s target. Only subjects with entered marks are plotted.</p></article>';
    const assessmentItems = state.subjects.flatMap(subject => itemsFor(subject.id).filter(item => getActual(subject.id,item)!==null).map(item => ({ subject: subject.name, name: item.name, score: getActual(subject.id,item), max: num(item.max), pct: num(item.max) ? Math.round(getActual(subject.id,item)/num(item.max)*100) : 0 })));
    const assessmentChart = '<article class="card at-chart-card"><div class="at-chart-heading"><div><p class="eyebrow">ASSESSMENT BREAKDOWN</p><h3>Marks by assessment</h3></div></div>' +
      (assessmentItems.length ? assessmentItems.map(item => '<div class="at-assessment-chart-row"><div><strong>'+esc(item.subject)+'</strong><small>'+esc(item.name)+' · '+item.score+'/'+item.max+'</small></div><div class="at-chart-track"><span class="at-chart-fill" style="width:'+item.pct+'%"></span></div><b>'+item.pct+'%</b></div>').join('') : '<p class="notice">Assessment charts appear after you enter scores.</p>') +
      '<p class="at-chart-caption">Each bar compares an entered mark with its configured maximum.</p></article>';
    return subjectChart+assessmentChart+'<div class="grid content-grid"><article class="card"><p class="eyebrow">CURRENT TERM REPORT</p><h2>'+esc(state.term)+' · '+esc(state.academicYear)+'</h2><div class="report-total">'+(list.length?overall+'%':'—')+'</div><p class="notice">Average of subjects with at least one entered mark. This remains a progress estimate until all configured assessments are entered.</p><div class="progress-track"><div class="progress-fill" style="width:'+overall+'%"></div></div><div class="progress-row"><span>Subjects with marks</span><strong>'+list.length+'/'+state.subjects.length+'</strong></div><div class="progress-row"><span>Fully entered subjects</span><strong>'+state.subjects.filter(subject=>isComplete(subject.id)).length+'/'+state.subjects.length+'</strong></div></article><article class="card"><h3>What to focus on next</h3>'+(sorted.length?sorted.slice(0,3).map(subject=>'<div class="subject-row"><div class="subject-icon">'+esc(subject.name.slice(0,1).toUpperCase())+'</div><div class="subject-info"><strong>'+esc(subject.name)+'</strong><small>'+pct(subject.id)+'% · target '+targetLabel(subject.id)+'</small></div><span class="badge '+(targetFor(subject.id)!==null&&pct(subject.id)<targetFor(subject.id)?'warn':'')+'">'+(targetFor(subject.id)===null?'No goal':pct(subject.id)<targetFor(subject.id)?'Below target':'On target')+'</span></div>').join(''):'<p class="notice">Enter marks to identify subjects needing attention.</p>')+'<p class="notice">Review returned scripts, topics missed, practice questions and teacher feedback before choosing a study strategy.</p></article></div>'+heading('Subject breakdown','All configured assessments and target comparisons')+'<article class="card"><div class="table-wrap"><table><thead><tr><th>Subject</th><th>Assessment marks</th><th>Total</th><th>Target</th><th>Status</th></tr></thead><tbody>'+rows+'</tbody></table></div></article>';
  }
  function settingsView() {
    return '<div class="grid settings-grid"><article class="card"><h2>Academic period</h2><p class="notice">Choose the current year and term. Your subjects and scores remain saved separately for each period.</p><label class="field">Academic year<input id="academic-year" value="'+esc(state.academicYear)+'" placeholder="2026–2027" maxlength="30"></label><br><label class="field">Current term<select id="current-term">'+["Term 1","Term 2","Term 3"].map(t=>'<option '+(state.term===t?"selected":"")+'>'+t+'</option>').join("")+'</select></label><br><button class="button primary" data-action="save-period">Save period</button></article><article class="card"><h2>Backup & restore</h2><p class="notice">Your subjects, targets, scores, and custom assessment setups are synced to your account. Export backups regularly so you have an independent copy of your academic records.</p><div class="button-row"><button class="button primary" data-action="export">Download JSON backup</button><button class="button secondary" data-action="import">Restore JSON backup</button></div><p class="notice" style="margin-top:15px">Restore replaces the current tracker data. Export a backup first if you want to keep a copy of the current records.</p></article><article class="card"><h2>Score targets</h2><p class="notice">Targets are stored separately from actual marks. Set a target per subject here. Leave blank for no goal.</p>'+state.subjects.map(s=>'<div class="subject-row"><div class="subject-info"><strong>'+esc(s.name)+'</strong><small>Target percentage</small></div><input class="target-input" aria-label="'+esc(s.name)+' target" type="number" min="0" max="100" value="'+(targetFor(s.id)??"")+'" data-target="'+s.id+'">%</div>').join("")+'<button class="button primary" data-action="save-targets" style="margin-top:15px">Save targets</button></article><article class="card"><h2>About your data</h2><p class="notice">Your subjects, targets, scores, and custom assessment setups are saved to your account database. Export backups regularly so you can recover your records if needed.</p><div class="callout">Last saved: '+esc(new Date(state.updatedAt).toLocaleString())+'</div></article></div>';
  }
  function focusView() {
    let session=focusSession();
    if(session && session.status==="running" && Date.now()>=session.endsAt) {
      session={...session,status:"completed",remainingMs:0,endsAt:null,completedAt:new Date().toISOString(),elapsedMs:session.durationMs,endedEarly:false};
      saveFocusSession(session);
    }
    const running=!!session&&session.status==="running";
    const paused=!!session&&session.status==="paused";
    const completed=!!session&&session.status==="completed";
    const remaining=session?(running?Math.max(0,session.endsAt-Date.now()):completed?Math.max(0,Number(session.durationMs)-Number(session.elapsedMs??session.durationMs)):Number(session.remainingMs)||0):25*60*1000;
    const task=esc(session?.task||"");
    const subjectOptions=state.subjects.map(s=>'<option value="'+esc(s.id)+'" '+(session?.subjectId===s.id?'selected':'')+'>'+esc(s.name)+'</option>').join("");
    const timer=formatFocusTime(remaining);
    const status=running?"Focus session active":paused?"Session paused":completed?(session.endedEarly?"Session ended early":"Session complete"):"Ready when you are";
    return '<section class="focus-shell">'+
      '<div class="focus-intro"><span class="focus-kicker"><span class="focus-kicker-dot"></span> FOCUS SHIELD</span><h2>Give one task your attention.</h2><p>Choose a task, set a realistic session, and work without distractions inside your study space.</p></div>'+
      '<article class="card focus-panel">'+
        '<div class="focus-panel-top"><div><span class="stat-label">YOUR SESSION</span><h3>'+status+'</h3></div><span class="focus-status '+(running?'is-running':paused?'is-paused':completed?'is-complete':'')+'">'+(running?'ACTIVE':paused?'PAUSED':completed?(session.endedEarly?'ENDED EARLY':'COMPLETE'):'READY')+'</span></div>'+
        '<div class="focus-clock" id="focus-clock" aria-live="off">'+timer+'</div>'+
        '<p class="focus-task-current">'+(task||"Your next focused session starts here.")+'</p>'+
        '<div class="focus-progress-track" aria-hidden="true"><span id="focus-progress" style="width:'+(session&&session.durationMs?Math.max(0,Math.min(100,((session.durationMs-remaining)/session.durationMs)*100)):0)+'%"></span></div>'+
        '<div class="focus-controls">'+
          (running?'<button class="button secondary" type="button" data-focus-action="pause">Pause</button>':'')+
          (paused?'<button class="button primary" type="button" data-focus-action="resume">Resume focus</button>':'')+
          (completed?'<button class="button primary" type="button" data-focus-action="new">Start another</button>':'')+
          (!running&&!paused&&!completed?'<button class="button primary" type="button" data-focus-action="start">Start focus</button>':'')+
          ((running||paused)?'<button class="button secondary" type="button" data-focus-action="end">End session</button>':'')+
        '</div>'+
        '<p class="focus-sync-status" id="focus-sync-status" role="status" aria-live="polite">'+esc(focusSyncMessage)+'</p>'+
        '<p class="focus-disclaimer">This timer manages your study session on this website. It cannot detect or silence notifications from other apps.</p>'+
      '</article>'+
      '<div class="grid focus-setup-grid">'+
        '<article class="card focus-setup-card"><div class="focus-card-icon" data-icon="target" aria-hidden="true"></div><h3>Set up your focus</h3><p class="notice">Choose a subject or enter one clear task. You can change the duration for each session.</p>'+
          '<label for="focus-subject">Subject (optional)</label><select id="focus-subject" '+(running||paused?'disabled':'')+'><option value="">Choose a subject</option>'+subjectOptions+'</select>'+
          '<label for="focus-task">What will you work on?</label><input id="focus-task" maxlength="120" value="'+task+'" placeholder="e.g. Understand Newton’s second law" '+(running||paused?'disabled':'')+'>'+
          '<label for="focus-duration">Session length</label><select id="focus-duration" '+(running||paused?'disabled':'')+'><option value="15" '+(session?.durationMinutes===15?'selected':'')+'>15 minutes</option><option value="25" '+(!session||session.durationMinutes===25?'selected':'')+'>25 minutes</option><option value="45" '+(session?.durationMinutes===45?'selected':'')+'>45 minutes</option><option value="60" '+(session?.durationMinutes===60?'selected':'')+'>60 minutes</option></select>'+
          '<button class="button secondary focus-apply" type="button" data-focus-action="apply" '+(running||paused?'disabled':'')+'>Apply session setup</button>'+
        '</article>'+
        '<article class="card focus-setup-card focus-notifications"><div class="focus-card-icon" data-icon="shield" aria-hidden="true"></div><h3>Reduce phone interruptions</h3><p class="notice">For notifications from other apps, use your phone’s built-in Do Not Disturb control. Focus Shield cannot switch it on or verify its current state.</p>'+
          '<details><summary>How to enable Do Not Disturb</summary><ol><li>Swipe down from the top of your phone to open Quick Settings.</li><li>Find <strong>Do not disturb</strong>. You may need to swipe down again or edit the tiles.</li><li>Turn it on for your study session. Your phone may still allow alarms or selected calls.</li><li>When you finish studying, turn it off if you enabled it manually.</li></ol></details>'+
          '<div class="focus-honesty"><span data-icon="info" aria-hidden="true"></span><span>Notification settings stay under your control. Ending a website session does not change your phone settings.</span></div>'+
        '</article>'+
      '</div>'+
      '<article class="card focus-reset-card"><div><h3>One distraction doesn’t ruin a session.</h3><p class="notice">If you lose focus, return to your task and continue. Progress is about learning—not a perfect timer streak.</p></div><button class="button secondary" type="button" data-focus-action="reset">Reset session</button></article>'+
      '<article class="card focus-history-card"><div class="section-heading"><div><h3>Recent focus sessions</h3><p>Completed sessions are listed here; account-sync status appears above.</p></div><span class="badge">'+focusHistory.length+' saved</span></div>'+
        (focusHistory.length?focusHistory.map(item=>'<div class="subject-row"><div class="subject-icon" data-icon="target" aria-hidden="true"></div><div class="subject-info"><strong>'+esc(item.task||"Study session")+'</strong><small>'+esc(new Date(item.completedAt||item.savedAt).toLocaleString())+' · '+(item.endedEarly?Math.floor(num(item.elapsedMs)/60000)+' of '+num(item.durationMinutes)+' minutes':num(item.durationMinutes)+' minutes')+'</small></div><span class="badge">'+(item.endedEarly?'Ended early':'Complete')+'</span></div>').join(""):'<div class="empty"><strong>No completed sessions yet</strong>Finish a focus session and it will appear here.</div>')+
      '</article>'+
    '</section>';
  }
  let dashboardPreviewRequest=0;
  let focusWidgetDismissed = false;
  function renderFloatingFocusTimer() {
    let widget = document.getElementById("focus-floating-timer");
    if (!dashboardSessionVerified) { if (widget) widget.hidden = true; return; }
    const session = focusSession();
    const active = !!session && (session.status === "running" || session.status === "paused");
    if (!active) { focusWidgetDismissed = false; if (widget) widget.hidden = true; return; }
    if (view === "focus" || focusWidgetDismissed) { if (widget) widget.hidden = true; return; }
    if (!widget) {
      widget = document.createElement("aside");
      widget.id = "focus-floating-timer";
      widget.className = "focus-floating-timer";
      widget.setAttribute("aria-label", "Active Focus Shield timer");
      document.body.append(widget);
    }
    const remaining = session.status === "running" ? Math.max(0, session.endsAt - Date.now()) : Math.max(0, Number(session.remainingMs) || 0);
    const paused = session.status === "paused";
    widget.hidden = false;
    widget.innerHTML = '<div class="focus-floating-top"><span><i></i> FOCUS SHIELD</span><button type="button" class="focus-floating-close" data-focus-widget-hide aria-label="Hide timer"><span data-icon="close" aria-hidden="true"></span></button></div>' +
      '<strong class="focus-floating-clock">' + formatFocusTime(remaining) + '</strong>' +
      '<span class="focus-floating-task">' + esc(session.task || "Study session") + '</span>' +
      '<div class="focus-floating-actions">' +
        (paused ? '<button type="button" class="button primary" data-focus-action="resume">Resume</button>' : '<button type="button" class="button secondary" data-focus-action="pause">Pause</button>') +
        '<button type="button" class="button secondary" data-focus-action="end">End</button>' +
      '</div>';
  }
  function render() {
    const titles={dashboard:"Dashboard",scores:"Score entry",subjects:"Subjects",subject:"Subject details",reports:"Reports",settings:"Backup & settings",focus:"Focus Shield"};
    const titleNode=$("#page-title") || document.querySelector(".at-nav-page-title");
    if (titleNode) titleNode.textContent=titles[view]||"Dashboard";
    const yearLabel=$("#year-label");
    if (yearLabel) yearLabel.textContent=state.academicYear+" · "+state.term;
    const appRoot=$("#app");
    if (!appRoot) return;
    appRoot.innerHTML=({dashboard,scores:scoresView,subjects:subjectsView,subject:subjectDetailView,reports:reportsView,settings:settingsView,focus:focusView}[view]||dashboard)();
    if (view==="dashboard") renderDashboardIcons();
    renderFloatingFocusTimer();
    enhanceDashboardInteractions();
    document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
    if(view==="dashboard" && dashboardSessionVerified) loadDashboardPreviews();
  }
  function openSubjectDialog() { $("#subject-name").value=""; $("#subject-target").value=""; $("#subject-dialog").showModal(); }
  function enhanceDashboardInteractions() {
    const interactions = window.DashboardInteractions;
    if (!interactions) return;
    const form = $("#subject-form");
    const submit = $("#save-subject");
    if (form && submit) interactions.enhanceHold(submit, () => interactions.awaitEvent(form, () => form.requestSubmit()), { successLabel:"Added", errorLabel:"Could not add" });
    document.querySelectorAll('[data-action="apply-assessment-all"]').forEach(button => interactions.enhanceHold(button, () => interactions.clickExisting(button), { successLabel:"Applied", errorLabel:"Could not apply" }));
    document.querySelectorAll('[data-action="save-targets"]').forEach(button => interactions.enhanceHold(button, () => interactions.clickExisting(button), { successLabel:"Saved", errorLabel:"Could not save" }));
    document.querySelectorAll('[data-action="delete-subject"]').forEach(button => interactions.enhanceHold(button, () => interactions.clickExisting(button), { successLabel:"Removed", errorLabel:"Could not remove" }));
    document.querySelectorAll('[data-focus-action="end"]').forEach(button => interactions.enhanceDrag(button, () => interactions.clickExisting(button), { successLabel:"Session ended", errorLabel:"Could not end" }));
    document.querySelectorAll(".dashboard-stat-bottom>strong").forEach(node => interactions.countUp(node));
  }
  async function addSubject() {
    const name=$("#subject-name").value.trim(), targetRaw=$("#subject-target").value.trim(), target=targetRaw===""?null:Number(targetRaw);
    if(!name) { dispatchActionEvent($("#subject-form"),"at-dashboard-action-error","Enter a subject name."); alert("Enter a subject name."); return; }
    if(target!==null&&(!Number.isFinite(target)||target<0||target>100)) { dispatchActionEvent($("#subject-form"),"at-dashboard-action-error","Target must be blank or between 0 and 100."); alert("Target must be blank or between 0 and 100."); return; }
    if(state.subjects.some(s=>s.name.toLowerCase()===name.toLowerCase())) { dispatchActionEvent($("#subject-form"),"at-dashboard-action-error","That subject already exists."); alert("That subject already exists."); return; }
    const sid=id();
    let serverId = null;
    if (apiToken()) {
      try { const result = await apiRequest("/api/subjects", { method: "POST", body: JSON.stringify({ name, targetPercentage: target }) }); serverId = result.subject.id; }
      catch (error) { dispatchActionEvent($("#subject-form"),"at-dashboard-action-error",error.message); alert(error.message); return; }
    } else { alert("Please log in again before adding a subject so it can be saved to your account."); return; }
    const subjectId = serverId || sid;
    state.subjects.push({id:subjectId,serverId:serverId || null,name,createdAt:new Date().toISOString()});
    state.targets[subjectId]=target; state.assessments[subjectId]=defaultAssessments(); await save(); $("#subject-dialog").close(); dispatchActionEvent($("#subject-form"),"at-dashboard-action-success");
  }
  async function readLegacyBackup() {
    const userId = accountUserId();
    if (!userId) return null;
    const key = "legacy-backup-" + userId;
    try {
      const db = await dbOpen();
      if (db) {
        const value = await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE, "readonly");
          const request = tx.objectStore(STORE).get(key);
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => reject(request.error);
        });
        db.close();
        return value;
      }
      return JSON.parse(localStorage.getItem("academic-tracker-legacy-backup:" + userId) || "null");
    } catch (error) { console.warn("Could not read the archived legacy backup", error); return null; }
  }
  async function exportBackup() {
    try {
      const account = await apiRequest("/api/account/export");
      const legacyDeviceBackup = await readLegacyBackup();
      const backup = { app: "Academic Tracker", schemaVersion: 2, exportedAt: new Date().toISOString(), data: state, account, legacyDeviceBackup };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = "study-tracer-account-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      a.click(); URL.revokeObjectURL(url);
    } catch (error) {
      alert("Could not export your full account backup. Please check your connection and try again. " + error.message);
    }
  }
  async function importBackup(file) {
    if(!file) return;
    try { const parsed=JSON.parse(await file.text()), data=parsed.data||parsed;
      if(!data||!Array.isArray(data.subjects)||typeof data.scores!=="object") throw new Error("This file does not look like a Academic Tracker backup.");
      if(!confirm("Restore this backup into the account you are currently signed into? Existing account subjects with matching names will be matched; other saved subjects and marks will be merged.")) return;
      if (data.accountUserId && accountUserId() && data.accountUserId !== accountUserId() && !confirm("This backup was created under a different account. Import its tracker records into your current account?")) return;
      state={...defaults(),...data,accountUserId:accountUserId()}; await syncSubjectsFromServer(); await save(); alert("Backup restored and synced to your account.");
    } catch(e) { alert("Could not restore backup: "+e.message); }
    finally { $("#import-file").value=""; }
  }
  $("#subject-form").addEventListener("submit",e=>{e.preventDefault();addSubject();});
  $("#close-subject-dialog").addEventListener("click",()=>$("#subject-dialog").close());
  $("#cancel-subject").addEventListener("click",()=>$("#subject-dialog").close());
  $("#quick-add").addEventListener("click",openSubjectDialog);
  document.addEventListener("click",async e=>{
    if(e.target.closest("[data-focus-widget-hide]")) { focusWidgetDismissed=true; const widget=$("#focus-floating-timer"); if(widget) widget.hidden=true; return; }
    const nav=e.target.closest("[data-view]"); if(nav){e.preventDefault();setView(nav.dataset.view);return;}
    const featureLink=e.target.closest(".dashboard-feature-card[href^=\"#\"]"); if(featureLink){e.preventDefault();const target=featureLink.getAttribute("href").slice(1);if(["focus","scores","reports","settings","subjects"].includes(target))setView(target);return;}
    const b=e.target.closest("[data-action]"); if(!b)return;
    const action=b.dataset.action, sid=b.dataset.id;
    if(action==="add-subject") openSubjectDialog();
    if(action==="save-scores") {
      for(const inp of document.querySelectorAll("[data-score]")) {
        const key=scoreKey(inp.dataset.score), c=inp.dataset.component; state.scores[key]=state.scores[key]||{};
        const item=itemsFor(inp.dataset.score).find(x=>x.id===c), m=item?num(item.max):0;
        if(inp.value.trim()==="") delete state.scores[key][c];
        else {const v=Number(inp.value);if(!Number.isFinite(v)||v<0||v>m){alert(inp.getAttribute("aria-label")+" must be between 0 and "+m+".");inp.focus();return;}state.scores[key][c]=v;}
      }
      for(const inp of document.querySelectorAll("[data-assessment-name]")) {
        const list=itemsFor(inp.dataset.assessmentName), item=list.find(x=>x.id===inp.dataset.assessmentId);
        if(item && inp.value.trim()) item.name=inp.value.trim().slice(0,50);
      }
      for(const inp of document.querySelectorAll("[data-assessment-max]")) {
        const list=itemsFor(inp.dataset.assessmentMax), item=list.find(x=>x.id===inp.dataset.assessmentId), m=Number(inp.value);
        if(!Number.isFinite(m)||m<=0||m>100){alert("Assessment maximum must be between 1 and 100.");inp.focus();return;}
        if(item && subjectScore(inp.dataset.assessmentMax)[item.id]!=null && Number(subjectScore(inp.dataset.assessmentMax)[item.id])>m){alert(item.name+" score cannot exceed its maximum.");inp.focus();return;}
        if(item)item.max=m;
      }
      await save(); alert("Assessment setup and scores saved to your account.");
    }
    if(action==="add-assessment") {
      const list=itemsFor(sid),kind=b.dataset.kind;
      if(kind==="EXAM"&&list.some(x=>x.type==="EXAM")){alert("Only one final exam is allowed per subject.");return;}
      if(!state.assessments[sid])state.assessments[sid]=list.map(x=>({...x}));
      const count=list.filter(x=>x.type===kind).length;
      state.assessments[sid].push({id:id(),name:kind==="TEST"?"Test "+(count+1):kind==="ASSIGNMENT"?"Assignment "+(count+1):"Final exam",type:kind,max:kind==="EXAM"?70:10});
      await save();
    }
    if(action==="remove-assessment") {
      const list=itemsFor(sid),item=list.find(x=>x.id===b.dataset.assessmentId);
      if(!item)return;if(item.type==="EXAM"){alert("Keep one final exam in the setup. You can change its name and maximum mark.");return;}
      if(!confirm("Remove "+item.name+" from this subject? Its saved marks for this assessment will also be removed."))return;
      state.assessments[sid]=list.filter(x=>x.id!==item.id);
      Object.keys(state.scores).forEach(key=>{if(key.endsWith("|"+sid))delete state.scores[key][item.id];});
      await save();
    }
    if(action==="apply-assessment-all") {
      const source=itemsFor(sid);
      if(!confirm("Apply "+state.subjects.find(x=>x.id===sid)?.name+"'s assessment setup to all subjects? Existing marks are preserved only where assessment IDs match.")){dispatchActionEvent(b,"at-dashboard-action-cancel");return;}
      state.subjects.forEach(subject=>{if(subject.id!==sid)state.assessments[subject.id]=source.map(item=>({...item}));});
      await save();alert("Assessment setup applied to all subjects."); dispatchActionEvent(b,"at-dashboard-action-success");
    }
    if(action==="complete-check") { const missing=state.subjects.filter(s=>!isComplete(s.id)); if(missing.length){alert("Still missing scores for: "+missing.map(s=>s.name+" ("+(itemsFor(s.id).length-getEntered(s.id))+" missing)").join(", "));}else if(!state.subjects.length){alert("Add subjects first.");}else if(confirm("All assessment marks are entered for every subject. Open the current report?"))setView("reports"); }
    if(action==="rename-subject") {const s=state.subjects.find(x=>x.id===sid);if(!s)return;const name=prompt("Rename subject",s.name);if(name&&name.trim()){try{if(!s.serverId)throw new Error("This subject is not linked to your account yet.");await apiRequest("/api/subjects/"+encodeURIComponent(s.serverId),{method:"PATCH",body:JSON.stringify({name:name.trim()})});s.name=name.trim();await save();}catch(error){alert(error.message);}}}
    if(action==="delete-subject") {const s=state.subjects.find(x=>x.id===sid);if(!s){dispatchActionEvent(b,"at-dashboard-action-error","Subject not found.");return;}if(!confirm("Remove "+s.name+" and its saved scores? Export a backup first if needed.")){dispatchActionEvent(b,"at-dashboard-action-cancel");return;}try{if(!s.serverId)throw new Error("This subject is not linked to your account yet.");await apiRequest("/api/subjects/"+encodeURIComponent(s.serverId),{method:"DELETE"});state.subjects=state.subjects.filter(x=>x.id!==sid);delete state.targets[sid];delete state.assessments[sid];Object.keys(state.scores).forEach(k=>{if(k.endsWith("|"+sid))delete state.scores[k];});await save();dispatchActionEvent(b,"at-dashboard-action-success");}catch(error){dispatchActionEvent(b,"at-dashboard-action-error",error.message);alert(error.message);}}
    if(action==="save-period") {const year=$("#academic-year").value.trim();if(!year){alert("Enter an academic year.");return;}state.academicYear=year;state.term=$("#current-term").value;await save();alert("Academic period saved.");}
    if(action==="export") exportBackup();
    if(action==="import") $("#import-file").click();
    if(action==="save-targets") {const updates=[];for(const inp of document.querySelectorAll("[data-target]")){const raw=inp.value.trim(),v=raw===""?null:Number(raw);if(v!==null&&(!Number.isFinite(v)||v<0||v>100)){dispatchActionEvent(b,"at-dashboard-action-error","Targets must be blank or between 0 and 100.");alert("Targets must be blank or between 0 and 100.");inp.focus();return;}const subject=state.subjects.find(item=>item.id===inp.dataset.target);if(!subject?.serverId){dispatchActionEvent(b,"at-dashboard-action-error","A subject is not linked to your account yet.");alert("A subject is not linked to your account yet. Please refresh and try again.");return;}updates.push(apiRequest("/api/subjects/"+encodeURIComponent(subject.serverId),{method:"PATCH",body:JSON.stringify({targetPercentage:v})}));state.targets[inp.dataset.target]=v;}try{await Promise.all(updates);await save();dispatchActionEvent(b,"at-dashboard-action-success");alert("Targets saved to your account.");}catch(error){dispatchActionEvent(b,"at-dashboard-action-error",error.message);alert("Could not save all targets to your account: "+error.message);}}
    if(action==="print") window.print();
  });
  document.addEventListener("click", async e => {
    const button=e.target.closest("[data-focus-action]");
    if(!button)return;
    if(!dashboardSessionVerified)return;
    const action=button.dataset.focusAction;
    let session=focusSession();
    if(action==="apply" || action==="start") {
      const taskInput=$("#focus-task"), subjectSelect=$("#focus-subject"), durationSelect=$("#focus-duration");
      const subject=state.subjects.find(s=>s.id===subjectSelect?.value) || state.subjects.find(s=>s.id===session?.subjectId);
      const task=(taskInput?.value||"").trim() || subject?.name || "";
      if(!task){alert("Choose a subject or enter one clear study task first.");taskInput?.focus();return;}
      const minutes=Number(durationSelect?.value)||Number(session?.durationMinutes)||25;
      const durationMs=minutes*60*1000;
      if(action==="apply") {
        saveFocusSession({status:"ready",task,subjectId:subject?.id||"",durationMinutes:minutes,durationMs,remainingMs:durationMs,endsAt:null,updatedAt:new Date().toISOString()});
        render();return;
      }
      saveFocusSession({status:"running",task,subjectId:subject?.id||"",durationMinutes:minutes,durationMs,remainingMs:durationMs,endsAt:Date.now()+durationMs,startedAt:new Date().toISOString()});
      render();return;
    }
    if(action==="pause" && session?.status==="running") {
      session={...session,status:"paused",remainingMs:Math.max(0,session.endsAt-Date.now()),endsAt:null,pausedAt:new Date().toISOString()};
      saveFocusSession(session);render();return;
    }
    if(action==="resume" && session?.status==="paused") {
      session={...session,status:"running",endsAt:Date.now()+Math.max(0,session.remainingMs),resumedAt:new Date().toISOString()};
      saveFocusSession(session);render();return;
    }
    if(action==="end" && session) {
      const durationMs=Number(session.durationMs)||Number(session.durationMinutes)*60*1000;
      const remainingMs=session.status==="running"?Math.max(0,Number(session.endsAt)-Date.now()):Math.max(0,Number(session.remainingMs)||0);
      const elapsedMs=Math.min(durationMs,Math.max(0,durationMs-remainingMs));
      const saved=await saveFocusSession({...session,status:"completed",endsAt:null,remainingMs:0,completedAt:new Date().toISOString(),elapsedMs,endedEarly:elapsedMs<durationMs});
      dispatchActionEvent(button,saved?"at-dashboard-action-success":"at-dashboard-action-error",saved?"":"The session could not be saved.");
      render();return;
    }
    if(action==="new" || action==="reset") { saveFocusSession(null);render();return; }
  });
  setInterval(() => {
    const session=focusSession();
    if(!session || session.status!=="running")return;
    const remaining=Math.max(0,session.endsAt-Date.now());
    const clock=$("#focus-clock"),progress=$("#focus-progress");
    if(clock)clock.textContent=formatFocusTime(remaining);
    renderFloatingFocusTimer();
    if(progress&&session.durationMs)progress.style.width=Math.max(0,Math.min(100,((session.durationMs-remaining)/session.durationMs)*100))+"%";
    if(remaining===0) {
      saveFocusSession({...session,status:"completed",remainingMs:0,endsAt:null,completedAt:new Date().toISOString(),elapsedMs:session.durationMs,endedEarly:false});
      if(view==="focus")render();
    }
  },1000);
  $("#import-file").addEventListener("change",e=>importBackup(e.target.files[0]));
  $("#app").addEventListener("change",e=>{
    const t=e.target;
    if(t.matches("[data-score]")) {
      const key=scoreKey(t.dataset.score),c=t.dataset.component;state.scores[key]=state.scores[key]||{};
      if(t.value.trim()==="") delete state.scores[key][c]; else {
        const item=itemsFor(t.dataset.score).find(x=>x.id===c), value=Number(t.value);
        if(item&&(!Number.isFinite(value)||value<0||value>num(item.max))){alert("Score must be between 0 and "+item.max+".");t.value="";return;}
        state.scores[key][c]=value;
      }
      save(false);
    }
    if(t.matches("[data-assessment-name]")) {
      const list=itemsFor(t.dataset.assessmentName),item=list.find(x=>x.id===t.dataset.assessmentId);
      if(item&&t.value.trim())item.name=t.value.trim().slice(0,50);
      save(false);
    }
    if(t.matches("[data-assessment-max]")) {
      const list=itemsFor(t.dataset.assessmentMax),item=list.find(x=>x.id===t.dataset.assessmentId),m=Number(t.value);
      if(!Number.isFinite(m)||m<=0||m>100){alert("Assessment maximum must be between 1 and 100.");return;}
      if(item&&subjectScore(t.dataset.assessmentMax)[item.id]!=null&&Number(subjectScore(t.dataset.assessmentMax)[item.id])>m){alert("Maximum cannot be lower than the saved score.");t.value=item.max;return;}
      if(item)item.max=m;save(false);
    }
    if(t.matches("[data-target]")) {state.targets[t.dataset.target]=Number(t.value)||0;save(false);}
  });
  if("serviceWorker" in navigator && location.protocol!=="file:") window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(e=>console.warn("Offline caching unavailable",e)));
  function showDashboardLoadError(error) {
    console.error("Dashboard initialization failed", error);
    const appRoot = $("#app");
    if (!appRoot) return;
    const notice = document.createElement("section");
    notice.className = "dashboard-load-error";
    notice.setAttribute("role", "alert");
    const heading = document.createElement("h2");
    heading.textContent = "Your dashboard could not load.";
    const message = document.createElement("p");
    message.textContent = "Your account data has not been removed. Try loading the dashboard again.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "button primary";
    retry.textContent = "Try again";
    retry.addEventListener("click", () => window.location.reload());
    notice.append(heading, message, retry);
    appRoot.replaceChildren(notice);
  }
  window.AT_DASHBOARD_RETRY = () => load().catch(showDashboardLoadError);
  load().catch(showDashboardLoadError);
})();
