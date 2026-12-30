(() => {
  "use strict";
  const DB_NAME = "academic-tracker-db";
  const STORE = "state";
  const KEY = "main";
  const defaults = () => ({version:2, accountUserId:null, academicYear:"2026–2027", term:"Term 1", subjects:[], scores:{}, targets:{}, assessments:{}, updatedAt:new Date().toISOString()});
  let state = defaults();
  let view = "dashboard";
  let focusHistory = [];
  let dashboardSessionVerified = false;
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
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
        localStorage.setItem(FOCUS_KEY, JSON.stringify(legacyFocus));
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
    }
    if (focusResult.status === "fulfilled") {
      try {
        const focusData = focusResult.value;
        focusHistory = (focusData.records || []).filter(record => record.recordId !== "active" && record.data?.status === "completed").map(record => ({ ...record.data, savedAt: record.updatedAt })).slice(0, 20);
        const remoteFocus = focusData.records?.find(record => record.recordId === "active")?.data;
        if (remoteFocus) localStorage.setItem(FOCUS_KEY, JSON.stringify(remoteFocus));
        else if (focusSession()) await apiRequest("/api/user-data/focus-sessions/active", { method: "PUT", body: JSON.stringify({ data: focusSession() }) });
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
  const targetFor = sid => num(state.targets[sid] ?? 75);
  function average() { const list=state.subjects.filter(s=>getEntered(s.id)>0); return list.length?Math.round(list.reduce((a,s)=>a+pct(s.id),0)/list.length):0; }
  const FOCUS_KEY = "academic-tracker-focus-session:" + (accountUserId() || "legacy");
  const focusSession = () => { try { return JSON.parse(localStorage.getItem(FOCUS_KEY) || "null"); } catch { return null; } };
  const saveFocusSession = session => {
    if(session) localStorage.setItem(FOCUS_KEY, JSON.stringify(session)); else localStorage.removeItem(FOCUS_KEY);
    if (!session && apiToken()) apiRequest("/api/user-data/focus-sessions/active", { method: "DELETE" }).catch(error => console.warn("Could not clear saved focus session", error));
    if (session && apiToken()) {
      apiRequest("/api/user-data/focus-sessions/active", { method: "PUT", body: JSON.stringify({ data: session }) })
        .catch(error => console.warn("Could not sync focus session", error));
      if (session.status === "completed") {
        const recordId = "session-" + String(session.startedAt || session.completedAt || Date.now()).replace(/[^a-zA-Z0-9_-]/g, "-");
        apiRequest("/api/user-data/focus-sessions/" + encodeURIComponent(recordId), { method: "PUT", body: JSON.stringify({ data: session }) })
          .catch(error => console.warn("Could not save focus session history", error));
      }
    }
  };
  const formatFocusTime = ms => { const seconds=Math.max(0,Math.ceil(ms/1000)); return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0"); };
  function setView(next) { view=next; document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view)); render(); window.scrollTo({top:0,behavior:"smooth"}); }
  function heading(title,subtitle,action="") { return '<div class="section-heading"><div><h2>'+title+'</h2><p>'+subtitle+'</p></div>'+action+'</div>'; }
  function stat(label,value,foot) { return '<article class="card"><div class="stat-label">'+label+'</div><div class="stat-value">'+value+'</div><div class="stat-foot">'+foot+'</div></article>'; }
  function subjectRows() {
    if(!state.subjects.length) return '<div class="empty"><strong>Your tracker starts with one subject.</strong>Add the subjects you study, then record targets and scores.<br><br><button class="button primary" data-action="add-subject">＋ Add a subject</button></div>';
    return state.subjects.map(s=>{const n=getEntered(s.id),p=pct(s.id);return '<div class="subject-row"><div class="subject-icon">'+esc(s.name.trim().slice(0,1).toUpperCase())+'</div><div class="subject-info"><strong>'+esc(s.name)+'</strong><small>'+n+'/'+itemsFor(s.id).length+' assessments entered · Target '+targetFor(s.id)+'%</small><div class="progress-track" style="margin-top:9px"><div class="progress-fill" style="width:'+p+'%"></div></div></div><div class="subject-score">'+(n?p+'%':'—')+'<small>'+(n?getTotal(s.id)+'/'+getMaxTotal(s.id):"No scores")+'</small></div></div>';}).join("");
  }
  function dashboardFeatureCard(icon, eyebrow, title, description, href, actionLabel) {
    return '<a class="dashboard-feature-card" href="'+href+'"><span class="dashboard-feature-icon" aria-hidden="true">'+icon+'</span><span class="dashboard-feature-eyebrow">'+eyebrow+'</span><strong>'+title+'</strong><p>'+description+'</p><span class="dashboard-feature-action">'+actionLabel+' <span aria-hidden="true">→</span></span></a>';
  }
  function dashboardToolTile(icon, category, title, href) {
    const iconByTitle = { "AI Tutor":"brain", "Only Quiz":"quiz", "English Studio":"language", "Notes Summary":"notes", "My Notes":"book", "Study Planner":"planner", "Memory Mastery":"memory", "Level Up":"trend", "Focus Shield":"focus", "Score Entry":"chart", "Academic Reports":"chart", "Backup & Settings":"settings" };
    const graphic = window.StudyTracerIcons?.svg(iconByTitle[title] || "book", { size: 20 }) || "";
    return '<a class="dashboard-tool-tile" href="'+href+'"><span class="dashboard-tool-icon" aria-hidden="true">'+graphic+'</span><span class="dashboard-tool-category">'+category+'</span><strong>'+title+'</strong></a>';
  }
  function dashboard() {
    const total=state.subjects.length, withScores=state.subjects.filter(s=>getEntered(s.id)>0).length, completeSubjects=state.subjects.filter(s=>isComplete(s.id)).length;
    const pending=state.subjects.reduce((a,s)=>a+itemsFor(s.id).length-getEntered(s.id),0);
    const assessmentCount=state.subjects.reduce((a,s)=>a+itemsFor(s.id).length,0);
    const enteredCount=state.subjects.reduce((a,s)=>a+getEntered(s.id),0);
    const coverage=assessmentCount?Math.round(enteredCount/assessmentCount*100):0;
    const subjectQuery=state.subjects[0]?.name||"secondary school lessons";
    let nextTask = null;
    try {
      const user = (() => { try { return JSON.parse(localStorage.getItem("academic-tracker-user") || "{}"); } catch { return {}; } })();
      const key = "academic-tracker-study-sessions:" + String(user.id || user.email || "local");
      const sessions = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(sessions)) {
        nextTask = sessions.filter(session => !session.completed).map(session => {
          const date = new Date(String(session.date || "").slice(0, 10) + "T" + String(session.start || "00:00"));
          return { session, due: Number.isNaN(date.getTime()) ? null : date };
        }).sort((a,b) => {
          if (!a.due && !b.due) return 0;
          if (!a.due) return 1;
          if (!b.due) return -1;
          return a.due - b.due;
        })[0] || null;
      }
    } catch (_) {}
    let greetingName = "";
    try {
      const user = JSON.parse(localStorage.getItem("academic-tracker-user") || "{}");
      greetingName = String(user.name || "").trim().split(/\s+/)[0] || "";
    } catch (_) {}
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    let dueLabel = "No scheduled deadline";
    let taskTitle = "No next task scheduled";
    if (nextTask?.due) {
      const today = new Date(); today.setHours(0,0,0,0);
      const dueDay = new Date(nextTask.due); dueDay.setHours(0,0,0,0);
      const diff = Math.round((dueDay - today) / 86400000);
      dueLabel = diff < 0 ? "Overdue" : diff === 0 ? "Due today" : diff === 1 ? "Next task, due tomorrow" : "Next task, due " + dueDay.toLocaleDateString(undefined,{month:"short",day:"numeric"});
      taskTitle = nextTask.session.title || nextTask.session.subject || "Scheduled study session";
    }
    const nextTaskCard = '<section class="dashboard-redesign-greeting"><h1>'+esc(greeting)+(greetingName?(", "+esc(greetingName)):"")+'</h1></section>'+
      '<section class="dashboard-next-task card"><div><span class="dashboard-next-label">'+esc(dueLabel)+'</span><h2>'+esc(taskTitle)+'</h2></div>'+(
        nextTask ? '<button class="button primary dashboard-start-study" type="button" data-start-next="'+esc(nextTask.session.id)+'" data-task-title="'+esc(taskTitle)+'">Start studying</button>' :
        '<a class="button primary" href="study-plan.html">Open study planner</a>'
      )+'</section>'+
      '<section class="dashboard-weekly card"><div class="dashboard-weekly-heading"><h2>This week</h2><strong>'+enteredCount+' of '+assessmentCount+' done</strong></div><div class="dashboard-weekly-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+coverage+'"><span style="width:'+coverage+'%"></span></div></section>';
    return nextTaskCard+'<section class="dashboard-welcome"><div><span class="dashboard-kicker">YOUR PERSONAL LEARNING SPACE</span><h2>Make today a learning day.</h2><p>Your academic progress, study tools and learning activities — all in one place.</p><div class="dashboard-welcome-actions"><a class="button primary" href="study-plan.html">Open study planner <span aria-hidden="true">→</span></a><a class="dashboard-text-link" href="ai-learning.html">Explore AI learning</a></div></div><div class="dashboard-welcome-mark" aria-hidden="true"><span>ST</span><i></i></div></section>'+
    '<div class="grid stats-grid">'+stat("SUBJECTS",total,"In your current tracker")+stat("CURRENT AVERAGE",withScores?average()+"%":"—",withScores?"Across subjects with scores":"Enter scores to calculate")+stat("ASSESSMENTS ENTERED",enteredCount,"of "+assessmentCount+" possible entries")+stat("MISSING SCORES",pending,pending?"Missing scores are not treated as zero":"All subject assessments entered")+'</div>'+
    '<section class="dashboard-streak-row" aria-label="Learning streak and weekly activity"><article class="dashboard-streak-card"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">BUILD A ROUTINE</span><h2>Learning streak</h2><p>Consistency grows through real learning activity.</p></div><span class="dashboard-streak-flame" aria-hidden="true">✦</span></div><div class="dashboard-streak-metrics"><div><strong id="dashboard-current-streak">—</strong><span>Current streak</span></div><div><strong id="dashboard-longest-streak">—</strong><span>Longest streak</span></div><div><strong id="dashboard-total-xp">—</strong><span>Total XP</span></div></div><div class="dashboard-activity-summary"><strong>Learning activity</strong><span id="dashboard-activity-total">Loading activity…</span></div><div class="dashboard-heatmap-scroll"><div class="dashboard-heatmap-months" id="dashboard-heatmap-months" aria-hidden="true"></div><div class="dashboard-heatmap-layout"><div class="dashboard-heatmap-weekdays" aria-hidden="true"><span>Mon</span><span>Wed</span><span>Fri</span></div><div class="dashboard-heatmap" id="dashboard-heatmap" role="group" aria-label="Learning activity over the last 12 months"></div></div></div><div class="dashboard-heatmap-legend"><span>Less</span><i class="level-0"></i><i class="level-1"></i><i class="level-2"></i><i class="level-3"></i><i class="level-4"></i><span>More</span></div><p class="dashboard-streak-note" id="dashboard-streak-note" role="status">Loading your learning activity…</p><a class="dashboard-inline-link" href="level-up.html">View achievements and activity →</a></article>'+
    '<article class="dashboard-snapshot-card"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">ACADEMIC OVERVIEW</span><h2>Your study snapshot</h2><p>See what is complete and what needs attention.</p></div></div><div class="dashboard-coverage-ring-row"><div class="at-ring-wrap" style="width:76px;height:76px"><svg class="at-ring-svg" width="76" height="76" viewBox="0 0 76 76" role="img" aria-label="'+coverage+' percent assessment coverage" data-percent="'+coverage+'"><circle class="at-ring-track" cx="38" cy="38" r="34" stroke-width="6"/><circle class="at-ring-progress" cx="38" cy="38" r="34" stroke-width="6"/></svg><div class="at-ring-label"><strong>'+coverage+'%</strong><small>done</small></div></div><div class="dashboard-coverage"><div><strong>'+coverage+'%</strong><span>Assessment coverage</span></div><div class="dashboard-coverage-track"><span style="width:'+coverage+'%"></span></div></div></div><div class="dashboard-snapshot-line"><span>Complete subjects</span><strong>'+completeSubjects+' / '+total+'</strong></div><div class="dashboard-snapshot-line"><span>Academic period</span><strong>'+esc(state.term)+' · '+esc(state.academicYear)+'</strong></div><div class="dashboard-snapshot-line"><span>Subjects with marks</span><strong>'+withScores+' / '+total+'</strong></div><div class="dashboard-snapshot-actions"><button class="button secondary" data-view="scores">Enter scores</button><button class="button secondary" data-view="reports">View report</button></div></article></section>'+
    '<section class="dashboard-video-section"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">WATCH · LEARN · UNDERSTAND</span><h2>Educational videos</h2><p>Explore lesson videos selected for your learning level and subjects.</p></div><a class="dashboard-view-all" href="educational-videos.html">Browse all videos <span aria-hidden="true">→</span></a></div><div class="dashboard-video-grid" id="dashboard-video-grid" data-query="'+esc(subjectQuery)+'"><article class="dashboard-video-placeholder"><div class="dashboard-video-placeholder-art"></div><div><strong>Finding lessons for you…</strong><span>Educational videos will appear here.</span></div></article></div><p class="dashboard-video-status" id="dashboard-video-status" role="status">Loading recommended lessons…</p></section>'+
    '<section class="dashboard-tools-section">' +
    '<div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">YOUR LEARNING WORKSPACE</span><h2>Explore Tools</h2><p>Everything you need to learn, practise, plan and track — in one place.</p></div><a class="dashboard-view-all" href="ai-learning.html">View learning hub <span aria-hidden="true">→</span></a></div>' +
    '<div class="dashboard-tools-panel"><div class="dashboard-tool-grid">'+
    dashboardToolTile("✦","AI TOOL","AI Tutor","ai-tutor.html")+
    dashboardToolTile("✓","AI TOOL","Only Quiz","ai-quiz-setup.html")+
    dashboardToolTile("Aa","ENGLISH","English Studio","english-studio.html")+
    dashboardToolTile("≡","STUDY TOOL","Notes Summary","notes-summary.html")+
    dashboardToolTile("▤","STUDY TOOL","My Notes","notes.html")+
    dashboardToolTile("▦","PLANNING","Study Planner","study-plan.html")+
    dashboardToolTile("◇","MEMORY","Memory Mastery","memory-mastery.html")+
    dashboardToolTile("↗","PROGRESS","Level Up","level-up.html")+
    dashboardToolTile("◎","FOCUS","Focus Shield","#focus")+
    dashboardToolTile("▤","ACADEMIC","Score Entry","#scores")+
    dashboardToolTile("▥","ACADEMIC","Academic Reports","#reports")+
    dashboardToolTile("⚙","ACCOUNT","Backup & Settings","#settings")+
    '</div></div></section>' +
    '<section class="dashboard-subject-section"><div class="dashboard-section-heading"><div><span class="dashboard-section-kicker">YOUR ACADEMIC RECORDS</span><h2>Your subjects</h2><p>Track assessment marks and see how each subject is progressing.</p></div><button class="button primary" data-action="add-subject">＋ Add subject</button></div><article class="card">'+subjectRows()+'</article></section>';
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
      const streakText=streak+" "+(streak===1?"day":"days");
      const longestText=longest+" "+(longest===1?"day":"days");
      const xpText=(Number(progress.totalXp)||0).toLocaleString()+" XP";
      const motion=window.StudyTracerMotion;
      if(current){ if(motion?.animateCounter) motion.animateCounter(current,streakText); else current.textContent=streakText; }
      if(best){ if(motion?.animateCounter) motion.animateCounter(best,longestText); else best.textContent=longestText; }
      if(xp){ if(motion?.animateCounter) motion.animateCounter(xp,xpText); else xp.textContent=xpText; }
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
            cells.push('<span class="dashboard-heatmap-day level-'+level+(future?' is-future':'')+'" role="img" tabindex="0" data-chart-tip="'+esc(title)+'" aria-label="'+esc(title)+'"></span>');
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
      if(!videos.length){host.innerHTML='<article class="dashboard-video-empty"><strong>No lesson previews yet</strong><p>Search for a subject or topic in Educational Videos to find lessons.</p><a href="educational-videos.html">Find educational videos →</a></article>';if(status)status.textContent="Video suggestions are based on your first subject when available.";return;}
      host.innerHTML=videos.map(video=>'<a class="dashboard-video-card" href="educational-videos.html?search='+encodeURIComponent(video.title||query)+'"><span class="dashboard-video-thumb"><img src="'+esc(video.thumbnail||"")+'" alt="" loading="lazy"><span class="dashboard-play" aria-hidden="true">▶</span></span><span class="dashboard-video-copy"><strong>'+esc(video.title||"Educational lesson")+'</strong><small>'+esc(video.channelTitle||"Educational video")+'</small><span>Open in Educational Videos →</span></span></a>').join("");
      if(status)status.textContent="Select a lesson to open it in your Educational Videos workspace.";
    } catch(error) {
      if(requestId!==dashboardPreviewRequest)return;
      const host=$("#dashboard-video-grid"),status=$("#dashboard-video-status");
      if(host)host.innerHTML='<article class="dashboard-video-empty"><strong>Videos are temporarily unavailable</strong><p>You can still browse and search the full lesson library.</p><a href="educational-videos.html">Open Educational Videos →</a></article>';
      if(status)status.textContent="The video preview could not be loaded.";
      console.warn("Dashboard video preview unavailable",error);
    }
  }
  function scoresView() {
    if(!state.subjects.length) return '<article class="card">'+subjectRows()+'</article>';
    const cards=state.subjects.map(subject=>{
      const items=itemsFor(subject.id);
      const fields=items.map(item=>'<div class="assessment-field"><label>Assessment name<input maxlength="50" value="'+esc(item.name)+'" data-assessment-name="'+esc(subject.id)+'" data-assessment-id="'+esc(item.id)+'"></label><label>Maximum mark<input type="number" min="1" max="100" step="0.5" value="'+num(item.max)+'" data-assessment-max="'+esc(subject.id)+'" data-assessment-id="'+esc(item.id)+'"></label><label>Your score<input aria-label="'+esc(subject.name)+' '+esc(item.name)+' score" type="number" min="0" max="'+num(item.max)+'" step="0.5" value="'+(getActual(subject.id,item)??'')+'" placeholder="Not entered" data-score="'+esc(subject.id)+'" data-component="'+esc(item.id)+'"></label><button class="button danger" type="button" data-action="remove-assessment" data-id="'+esc(subject.id)+'" data-assessment-id="'+esc(item.id)+'" '+(item.type==="EXAM"?'disabled aria-label="The final exam cannot be removed; edit its name if needed':'')+'>Remove</button></div>').join("");
      return '<section class="card assessment-subject"><div class="section-heading"><div><h3>'+esc(subject.name)+'</h3><p>Target '+targetFor(subject.id)+'% · '+getTotal(subject.id)+' / '+getMaxTotal(subject.id)+' marks · '+(getEntered(subject.id)===items.length?'All marks entered':getEntered(subject.id)+' of '+items.length+' marks entered')+'</p></div><span class="badge">'+pct(subject.id)+'%</span></div>'+fields+'<div class="button-row"><button class="button secondary" data-action="add-assessment" data-kind="TEST" data-id="'+esc(subject.id)+'">＋ Add test</button><button class="button secondary" data-action="add-assessment" data-kind="ASSIGNMENT" data-id="'+esc(subject.id)+'">＋ Add assignment</button>'+(items.some(i=>i.type==="EXAM")?'':'<button class="button secondary" data-action="add-assessment" data-kind="EXAM" data-id="'+esc(subject.id)+'">＋ Add exam</button>')+'<button class="button primary" data-action="apply-assessment-all" data-id="'+esc(subject.id)+'">Apply this setup to all subjects</button></div></section>';
    }).join("");
    return '<p class="notice">Default secondary-school setup: three tests and one final exam. Customize each subject independently. Scores and assessment setups are synced to your account database. Assessment maximums should match your teacher’s marking scheme.</p><div class="button-row" style="margin:14px 0"><button class="button secondary" data-action="add-subject">＋ Add subject</button></div><div class="grid">'+cards+'</div><p class="notice">For each subject, add as many tests or assignments as needed. Only one final exam is allowed in a subject setup. “Apply this setup to all subjects” copies the selected subject’s assessment structure to every subject.</p>';
  }
  function subjectsView() {
    return '<article class="card">'+heading("Your subjects","Add, rename, or remove subjects",'<button class="button primary" data-action="add-subject">＋ Add subject</button>')+(state.subjects.length?state.subjects.map(s=>'<div class="subject-row"><div class="subject-icon">'+esc(s.name.slice(0,1).toUpperCase())+'</div><div class="subject-info"><strong>'+esc(s.name)+'</strong><small>Target: '+targetFor(s.id)+'% · '+getEntered(s.id)+' scores entered</small></div><button class="button secondary" data-action="rename-subject" data-id="'+s.id+'">Rename</button><button class="button danger" data-action="delete-subject" data-id="'+s.id+'">Remove</button></div>').join(""):'<div class="empty"><strong>No subjects yet</strong>Add the subjects you want to track.</div>')+'</article><p class="notice">Removing a subject also removes its saved scores. Subjects, targets, scores, and assessment setups are synced to your account.</p>';
  }
  function reportsView() {
    if(!state.subjects.length) return '<article class="card"><div class="empty"><strong>No report yet</strong>Add subjects and enter assessment marks to build your report.</div></article>';
    const list=state.subjects.filter(subject=>getEntered(subject.id)>0), overall=average(), sorted=[...list].sort((a,b)=>pct(a.id)-pct(b.id));
    const rows=state.subjects.map(subject=>'<tr><td>'+esc(subject.name)+'</td><td>'+itemsFor(subject.id).map(item=>'<div>'+esc(item.name)+': '+(getActual(subject.id,item)===null?'—':getActual(subject.id,item)+'/'+num(item.max))+'</div>').join('')+'</td><td><strong>'+getTotal(subject.id)+'/'+getMaxTotal(subject.id)+'</strong><br><span class="notice">'+(getEntered(subject.id)?pct(subject.id)+'%':'No marks')+'</span></td><td>'+targetFor(subject.id)+'%</td><td><span class="badge '+(getEntered(subject.id)&&pct(subject.id)<targetFor(subject.id)?'warn':'')+'">'+(getEntered(subject.id)?(pct(subject.id)<targetFor(subject.id)?'Below target':'On target'):'Awaiting marks')+'</span></td></tr>').join('');
    const scoredSubjects = list.map(subject => ({ name: subject.name, score: pct(subject.id), target: targetFor(subject.id) }));
    const subjectChart = '<article class="card at-chart-card"><div class="at-chart-heading"><div><p class="eyebrow">SUBJECT PERFORMANCE</p><h3>How each subject is going</h3></div><span class="at-chart-legend"><i class="at-legend-score"></i> Score <i class="at-legend-target"></i> Target</span></div>' +
      (scoredSubjects.length ? scoredSubjects.map(item => '<div class="at-chart-row" tabindex="0" data-chart-tip="'+esc(item.name+': '+item.score+'% (target '+item.target+'%)')+'"><span class="at-chart-label">'+esc(item.name)+'</span><div class="at-chart-track"><span class="at-chart-fill" style="width:'+Math.max(0,Math.min(100,item.score))+'%"></span><i class="at-chart-marker" style="left:'+Math.max(0,Math.min(100,item.target))+'%" aria-label="Target '+item.target+' percent"></i></div><strong>'+item.score+'%</strong></div>').join('') : '<p class="notice">Enter marks to see subject performance.</p>') +
      '<p class="at-chart-caption">The marker shows each subject’s target. Only subjects with entered marks are plotted.</p></article>';
    const assessmentItems = state.subjects.flatMap(subject => itemsFor(subject.id).filter(item => getActual(subject.id,item)!==null).map(item => ({ subject: subject.name, name: item.name, score: getActual(subject.id,item), max: num(item.max), pct: num(item.max) ? Math.round(getActual(subject.id,item)/num(item.max)*100) : 0 })));
    const assessmentChart = '<article class="card at-chart-card"><div class="at-chart-heading"><div><p class="eyebrow">ASSESSMENT BREAKDOWN</p><h3>Marks by assessment</h3></div></div>' +
      (assessmentItems.length ? assessmentItems.map(item => '<div class="at-assessment-chart-row" tabindex="0" data-chart-tip="'+esc(item.subject+' — '+item.name+': '+item.score+'/'+item.max+' ('+item.pct+'%)')+'"><div><strong>'+esc(item.subject)+'</strong><small>'+esc(item.name)+' · '+item.score+'/'+item.max+'</small></div><div class="at-chart-track"><span class="at-chart-fill" style="width:'+item.pct+'%"></span></div><b>'+item.pct+'%</b></div>').join('') : '<p class="notice">Assessment charts appear after you enter scores.</p>') +
      '<p class="at-chart-caption">Each bar compares an entered mark with its configured maximum.</p></article>';
    return subjectChart+assessmentChart+'<div class="grid content-grid"><article class="card"><p class="eyebrow">CURRENT TERM REPORT</p><h2>'+esc(state.term)+' · '+esc(state.academicYear)+'</h2><div class="report-total">'+(list.length?overall+'%':'—')+'</div><p class="notice">Average of subjects with at least one entered mark. This remains a progress estimate until all configured assessments are entered.</p><div class="progress-track"><div class="progress-fill" style="width:'+overall+'%"></div></div><div class="progress-row"><span>Subjects with marks</span><strong>'+list.length+'/'+state.subjects.length+'</strong></div><div class="progress-row"><span>Fully entered subjects</span><strong>'+state.subjects.filter(subject=>isComplete(subject.id)).length+'/'+state.subjects.length+'</strong></div></article><article class="card"><h3>What to focus on next</h3>'+(sorted.length?sorted.slice(0,3).map(subject=>'<div class="subject-row"><div class="subject-icon">'+esc(subject.name.slice(0,1).toUpperCase())+'</div><div class="subject-info"><strong>'+esc(subject.name)+'</strong><small>'+pct(subject.id)+'% · target '+targetFor(subject.id)+'%</small></div><span class="badge '+(pct(subject.id)<targetFor(subject.id)?'warn':'')+'">'+(pct(subject.id)<targetFor(subject.id)?'Below target':'On target')+'</span></div>').join(''):'<p class="notice">Enter marks to identify subjects needing attention.</p>')+'<p class="notice">Review returned scripts, topics missed, practice questions and teacher feedback before choosing a study strategy.</p></article></div>'+heading('Subject breakdown','All configured assessments and target comparisons')+'<article class="card"><div class="table-wrap"><table><thead><tr><th>Subject</th><th>Assessment marks</th><th>Total</th><th>Target</th><th>Status</th></tr></thead><tbody>'+rows+'</tbody></table></div></article>';
  }
  function settingsView() {
    return '<div class="grid settings-grid"><article class="card"><h2>Academic period</h2><p class="notice">Choose the current year and term. Your subjects and scores remain saved separately for each period.</p><label class="field">Academic year<input id="academic-year" value="'+esc(state.academicYear)+'" placeholder="2026–2027" maxlength="30"></label><br><label class="field">Current term<select id="current-term">'+["Term 1","Term 2","Term 3"].map(t=>'<option '+(state.term===t?"selected":"")+'>'+t+'</option>').join("")+'</select></label><br><button class="button primary" data-action="save-period">Save period</button></article><article class="card"><h2>Backup & restore</h2><p class="notice">Your subjects, targets, scores, and custom assessment setups are synced to your account. Export backups regularly so you have an independent copy of your academic records.</p><div class="button-row"><button class="button primary" data-action="export">Download JSON backup</button><button class="button secondary" data-action="import">Restore JSON backup</button></div><p class="notice" style="margin-top:15px">Restore replaces the current tracker data. Export a backup first if you want to keep a copy of the current records.</p></article><article class="card"><h2>Score targets</h2><p class="notice">Targets are stored separately from actual marks. Set a target per subject here.</p>'+state.subjects.map(s=>'<div class="subject-row"><div class="subject-info"><strong>'+esc(s.name)+'</strong><small>Target percentage</small></div><input class="target-input" aria-label="'+esc(s.name)+' target" type="number" min="0" max="100" value="'+targetFor(s.id)+'" data-target="'+s.id+'">%</div>').join("")+'<button class="button primary" data-action="save-targets" style="margin-top:15px">Save targets</button></article><article class="card"><h2>About your data</h2><p class="notice">Your subjects, targets, scores, and custom assessment setups are saved to your account database. Export backups regularly so you can recover your records if needed.</p><div class="callout">Last saved: '+esc(new Date(state.updatedAt).toLocaleString())+'</div></article></div>';
  }
  function focusView() {
    let session=focusSession();
    if(session && session.status==="running" && Date.now()>=session.endsAt) {
      session={...session,status:"completed",remainingMs:0,endsAt:null,completedAt:new Date().toISOString()};
      saveFocusSession(session);
    }
    const running=!!session&&session.status==="running";
    const paused=!!session&&session.status==="paused";
    const completed=!!session&&session.status==="completed";
    const remaining=session?(running?Math.max(0,session.endsAt-Date.now()):Number(session.remainingMs)||0):25*60*1000;
    const task=esc(session?.task||"");
    const subjectOptions=state.subjects.map(s=>'<option value="'+esc(s.id)+'" '+(session?.subjectId===s.id?'selected':'')+'>'+esc(s.name)+'</option>').join("");
    const timer=formatFocusTime(remaining);
    const status=running?"Focus session active":paused?"Session paused":completed?"Session complete":"Ready when you are";
    return '<section class="focus-shell">'+
      '<div class="focus-intro"><span class="focus-kicker"><span class="focus-kicker-dot"></span> FOCUS SHIELD</span><h2>Give one task your attention.</h2><p>Choose a task, set a realistic session, and work without distractions inside your study space.</p></div>'+
      '<article class="card focus-panel">'+
        '<div class="focus-panel-top"><div><span class="stat-label">YOUR SESSION</span><h3>'+status+'</h3></div><span class="focus-status '+(running?'is-running':paused?'is-paused':completed?'is-complete':'')+'">'+(running?'ACTIVE':paused?'PAUSED':completed?'COMPLETE':'READY')+'</span></div>'+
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
        '<p class="focus-disclaimer">This timer manages your study session on this website. It cannot detect or silence notifications from other apps.</p>'+
      '</article>'+
      '<div class="grid focus-setup-grid">'+
        '<article class="card focus-setup-card"><div class="focus-card-icon" aria-hidden="true">◎</div><h3>Set up your focus</h3><p class="notice">Choose a subject or enter one clear task. You can change the duration for each session.</p>'+
          '<label for="focus-subject">Subject (optional)</label><select id="focus-subject" '+(running||paused?'disabled':'')+'><option value="">Choose a subject</option>'+subjectOptions+'</select>'+
          '<label for="focus-task">What will you work on?</label><input id="focus-task" maxlength="120" value="'+task+'" placeholder="e.g. Understand Newton’s second law" '+(running||paused?'disabled':'')+'>'+
          '<label for="focus-duration">Session length</label><select id="focus-duration" '+(running||paused?'disabled':'')+'><option value="15" '+(session?.durationMinutes===15?'selected':'')+'>15 minutes</option><option value="25" '+(!session||session.durationMinutes===25?'selected':'')+'>25 minutes</option><option value="45" '+(session?.durationMinutes===45?'selected':'')+'>45 minutes</option><option value="60" '+(session?.durationMinutes===60?'selected':'')+'>60 minutes</option></select>'+
          '<button class="button secondary focus-apply" type="button" data-focus-action="apply" '+(running||paused?'disabled':'')+'>Apply session setup</button>'+
        '</article>'+
        '<article class="card focus-setup-card focus-notifications"><div class="focus-card-icon" aria-hidden="true">⌁</div><h3>Reduce phone interruptions</h3><p class="notice">For notifications from other apps, use your phone’s built-in Do Not Disturb control. Focus Shield cannot switch it on or verify its current state.</p>'+
          '<details><summary>How to enable Do Not Disturb</summary><ol><li>Swipe down from the top of your phone to open Quick Settings.</li><li>Find <strong>Do not disturb</strong>. You may need to swipe down again or edit the tiles.</li><li>Turn it on for your study session. Your phone may still allow alarms or selected calls.</li><li>When you finish studying, turn it off if you enabled it manually.</li></ol></details>'+
          '<div class="focus-honesty"><span aria-hidden="true">ⓘ</span><span>Notification settings stay under your control. Ending a website session does not change your phone settings.</span></div>'+
        '</article>'+
      '</div>'+
      '<article class="card focus-reset-card"><div><h3>One distraction doesn’t ruin a session.</h3><p class="notice">If you lose focus, return to your task and continue. Progress is about learning—not a perfect timer streak.</p></div><button class="button secondary" type="button" data-focus-action="reset">Reset session</button></article>'+
      '<article class="card focus-history-card"><div class="section-heading"><div><h3>Recent focus sessions</h3><p>Your completed sessions are saved to your account.</p></div><span class="badge">'+focusHistory.length+' saved</span></div>'+
        (focusHistory.length?focusHistory.map(item=>'<div class="subject-row"><div class="subject-icon">◎</div><div class="subject-info"><strong>'+esc(item.task||"Study session")+'</strong><small>'+esc(new Date(item.completedAt||item.savedAt).toLocaleString())+' · '+num(item.durationMinutes)+' minutes</small></div><span class="badge">Complete</span></div>').join(""):'<div class="empty"><strong>No completed sessions yet</strong>Finish a focus session and it will appear here.</div>')+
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
    widget.innerHTML = '<div class="focus-floating-top"><span><i></i> FOCUS SHIELD</span><button type="button" class="focus-floating-close" data-focus-widget-hide aria-label="Hide timer">×</button></div>' +
      '<strong class="focus-floating-clock">' + formatFocusTime(remaining) + '</strong>' +
      '<span class="focus-floating-task">' + esc(session.task || "Study session") + '</span>' +
      '<div class="focus-floating-actions">' +
        (paused ? '<button type="button" class="button primary" data-focus-action="resume">Resume</button>' : '<button type="button" class="button secondary" data-focus-action="pause">Pause</button>') +
        '<button type="button" class="button secondary" data-focus-action="end">End</button>' +
      '</div>';
  }
  function render() {
    const titles={dashboard:"Dashboard",scores:"Score entry",subjects:"Subjects",reports:"Reports",settings:"Backup & settings",focus:"Focus Shield"};
    const titleNode=$("#page-title") || document.querySelector(".at-nav-page-title");
    if (titleNode) titleNode.textContent=titles[view]||"Dashboard";
    const yearLabel=$("#year-label");
    if (yearLabel) yearLabel.textContent=state.academicYear+" · "+state.term;
    const appRoot=$("#app");
    if (!appRoot) return;
    appRoot.innerHTML=({dashboard,scores:scoresView,subjects:subjectsView,reports:reportsView,settings:settingsView,focus:focusView}[view]||dashboard)();
    renderFloatingFocusTimer();
    document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
    window.StudyTracerMotion?.refresh?.();
    if(view==="dashboard" && dashboardSessionVerified) loadDashboardPreviews();
  }
  function openSubjectDialog() { $("#subject-name").value=""; $("#subject-target").value="75"; $("#subject-dialog").showModal(); }
  async function addSubject() {
    const name=$("#subject-name").value.trim(), target=num($("#subject-target").value);
    if(!name) return;
    if(state.subjects.some(s=>s.name.toLowerCase()===name.toLowerCase())) { alert("That subject already exists."); return; }
    const sid=id();
    let serverId = null;
    if (apiToken()) {
      try { const result = await apiRequest("/api/subjects", { method: "POST", body: JSON.stringify({ name, targetPercentage: Math.max(0,Math.min(100,target)) }) }); serverId = result.subject.id; }
      catch (error) { alert(error.message); return; }
    } else { alert("Please log in again before adding a subject so it can be saved to your account."); return; }
    const subjectId = serverId || sid;
    state.subjects.push({id:subjectId,serverId:serverId || null,name,createdAt:new Date().toISOString()});
    state.targets[subjectId]=Math.max(0,Math.min(100,target)); state.assessments[subjectId]=defaultAssessments(); await save(); $("#subject-dialog").close();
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
    const startNext=e.target.closest("[data-start-next]");
    if(startNext){
      e.preventDefault();
      const task=String(startNext.dataset.taskTitle||"").trim();
      const durationMs=25*60*1000;
      saveFocusSession({status:"running",task,subjectId:"",durationMinutes:25,durationMs,remainingMs:durationMs,endsAt:Date.now()+durationMs,startedAt:new Date().toISOString()});
      setView("focus");
      return;
    }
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
      if(!confirm("Apply "+state.subjects.find(x=>x.id===sid)?.name+"'s assessment setup to all subjects? Existing marks are preserved only where assessment IDs match."))return;
      state.subjects.forEach(subject=>{if(subject.id!==sid)state.assessments[subject.id]=source.map(item=>({...item}));});
      await save();alert("Assessment setup applied to all subjects.");
    }
    if(action==="complete-check") { const missing=state.subjects.filter(s=>!isComplete(s.id)); if(missing.length){alert("Still missing scores for: "+missing.map(s=>s.name+" ("+(itemsFor(s.id).length-getEntered(s.id))+" missing)").join(", "));}else if(!state.subjects.length){alert("Add subjects first.");}else if(confirm("All assessment marks are entered for every subject. Open the current report?"))setView("reports"); }
    if(action==="rename-subject") {const s=state.subjects.find(x=>x.id===sid);if(!s)return;const name=prompt("Rename subject",s.name);if(name&&name.trim()){try{if(!s.serverId)throw new Error("This subject is not linked to your account yet.");await apiRequest("/api/subjects/"+encodeURIComponent(s.serverId),{method:"PATCH",body:JSON.stringify({name:name.trim()})});s.name=name.trim();await save();}catch(error){alert(error.message);}}}
    if(action==="delete-subject") {const s=state.subjects.find(x=>x.id===sid);if(!s||!confirm("Remove "+s.name+" and its saved scores? Export a backup first if needed."))return;try{if(!s.serverId)throw new Error("This subject is not linked to your account yet.");await apiRequest("/api/subjects/"+encodeURIComponent(s.serverId),{method:"DELETE"});state.subjects=state.subjects.filter(x=>x.id!==sid);delete state.targets[sid];delete state.assessments[sid];Object.keys(state.scores).forEach(k=>{if(k.endsWith("|"+sid))delete state.scores[k];});await save();}catch(error){alert(error.message);}}
    if(action==="save-period") {const year=$("#academic-year").value.trim();if(!year){alert("Enter an academic year.");return;}state.academicYear=year;state.term=$("#current-term").value;await save();alert("Academic period saved.");}
    if(action==="export") exportBackup();
    if(action==="import") $("#import-file").click();
    if(action==="save-targets") {const updates=[];for(const inp of document.querySelectorAll("[data-target]")){const v=Number(inp.value);if(!Number.isFinite(v)||v<0||v>100){alert("Targets must be between 0 and 100.");inp.focus();return;}const subject=state.subjects.find(item=>item.id===inp.dataset.target);if(!subject?.serverId){alert("A subject is not linked to your account yet. Please refresh and try again.");return;}updates.push(apiRequest("/api/subjects/"+encodeURIComponent(subject.serverId),{method:"PATCH",body:JSON.stringify({targetPercentage:v})}));state.targets[inp.dataset.target]=v;}try{await Promise.all(updates);await save();alert("Targets saved to your account.");}catch(error){alert("Could not save all targets to your account: "+error.message);}}
    if(action==="print") window.print();
  });
  document.addEventListener("click", e => {
    const button=e.target.closest("[data-focus-action]");
    if(!button)return;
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
    if(action==="end" && session) { saveFocusSession({...session,status:"ready",endsAt:null,remainingMs:session.durationMs||25*60*1000,endedAt:new Date().toISOString()});render();return; }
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
      saveFocusSession({...session,status:"completed",remainingMs:0,endsAt:null,completedAt:new Date().toISOString()});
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
