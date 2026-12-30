(() => {
  "use strict";
  const root = document.querySelector("[data-challenge-app]");
  const content = document.getElementById("challenge-content");
  if (!root || !content) return;

  const API_BASE = (window.AT_API_BASE || "https://academic-tracker-0b2q.onrender.com").replace(/\/$/, "");
  const readToken = () => {
    try { return localStorage.getItem("academic-tracker-token") || ""; } catch { return ""; }
  };
  const urlParams = new URLSearchParams(location.search);
  const inviteCodeFromUrl = (urlParams.get("invite") || "").trim().toUpperCase();
  const redirectToLogin = () => {
    const returnTo = inviteCodeFromUrl ? "challenge.html?invite=" + encodeURIComponent(inviteCodeFromUrl) : "challenge.html";
    location.replace("login.html?returnTo=" + encodeURIComponent(returnTo));
  };
  if (!readToken()) { redirectToLogin(); return; }

  const toast = document.getElementById("challenge-toast");
  const tabs = [...document.querySelectorAll("[data-mode]")];
  let activeMode = "quick";
  let currentChallenge = null;
  let pollingTimer = null;
  let questionTimer = null;
  let questionSecondsLeft = 0;
  let subjectOptions = [];
  let gameSubmitting = false;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }
  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => { toast.hidden = true; }, 4200);
  }
  async function api(path, options) {
    const token = readToken();
    if (!token) { redirectToLogin(); throw new Error("Please log in to continue."); }
    const response = await fetch(API_BASE + path, {
      ...options,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: "Bearer " + token,
        ...(options?.body ? { "Content-Type": "application/json" } : {}),
        ...(options?.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      try { localStorage.removeItem("academic-tracker-token"); localStorage.removeItem("academic-tracker-user"); } catch {}
      redirectToLogin();
      throw new Error("Your session has expired. Please log in again.");
    }
    if (!response.ok) throw new Error(data.error || "The request could not be completed.");
    return data;
  }
  function stopPolling() {
    if (pollingTimer) clearInterval(pollingTimer);
    pollingTimer = null;
    if (questionTimer) clearInterval(questionTimer);
    questionTimer = null;
  }
  function selectMode(mode) {
    const pendingQuickMatch = currentChallenge &&
      currentChallenge.mode === "QUICK_MATCH" &&
      currentChallenge.isHost &&
      ["MATCHMAKING", "LOBBY"].includes(currentChallenge.status)
        ? currentChallenge.id : null;
    activeMode = mode;
    tabs.forEach(tab => {
      const selected = tab.dataset.mode === mode;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-pressed", String(selected));
    });
    stopPolling();
    currentChallenge = null;
    if (pendingQuickMatch) {
      api("/api/challenges/quick-match/" + encodeURIComponent(pendingQuickMatch), { method: "DELETE" })
        .catch(error => console.warn("Could not cancel the previous matchmaking room:", error.message));
    }
    renderSetup(mode);
  }
  function renderSetup(mode) {
    const isQuick = mode === "quick";
    const isFriends = mode === "friends";
    const isAi = mode === "ai";
    const title = isQuick ? "Find someone to challenge" : isFriends ? "Challenge a friend" : "Create an AI Challenge";
    const description = isQuick
      ? "Choose what you want to practise. We will look for another student searching with the same subject and topic."
      : isFriends
        ? "Set the topic first, then create a private invitation link for one friend."
        : "Build a team competition. AI writes the questions from your chosen subject and topic.";
    const note = isQuick
      ? "Quick Match is 1v1. Your opponent must be searching for the same subject, topic, difficulty and question settings."
      : isFriends
        ? "Friends is 1v1. Your invitation link takes your friend to this exact room after they log in or create an account."
        : "AI Challenge supports 2v2, 3v3, 4v4 or 5v5. You join as a player, and AI generates every question.";
    content.innerHTML =
      '<section class="challenge-panel">' +
        '<div class="challenge-panel-heading"><div><h2>' + title + '</h2><p>' + description + '</p></div><span class="challenge-mode-tag">' + (isAi ? "2–5 per team" : "1 versus 1") + '</span></div>' +
        '<form id="challenge-setup-form">' +
          '<div class="challenge-form-grid">' +
            '<label class="challenge-field">Subject<input name="subject" list="challenge-subject-options" maxlength="100" placeholder="e.g. Mathematics" required autocomplete="off"></label>' +
            '<label class="challenge-field">Topic<input name="topic" maxlength="160" placeholder="e.g. Quadratic equations" required autocomplete="off"></label>' +
            '<label class="challenge-field">Difficulty<select name="difficulty"><option value="easy">Easy</option><option value="medium" selected>Medium</option><option value="hard">Hard</option></select></label>' +
            '<label class="challenge-field">Number of questions<select name="questionCount"><option value="5">5 questions</option><option value="10" selected>10 questions</option></select></label>' +
            '<label class="challenge-field">Time per question<select name="timePerQuestionSeconds"><option value="15">15 seconds</option><option value="20">20 seconds</option><option value="30" selected>30 seconds</option><option value="60">60 seconds</option></select></label>' +
            (isAi ? '<label class="challenge-field">Players on each team<select name="teamSize"><option value="2">2 vs 2 · 4 students</option><option value="3">3 vs 3 · 6 students</option><option value="4">4 vs 4 · 8 students</option><option value="5">5 vs 5 · 10 students</option></select></label>' : '') +
          '</div>' +
          '<datalist id="challenge-subject-options">' + subjectOptions.map(item => '<option value="' + escapeHtml(item) + '"></option>').join("") + '</datalist>' +
          '<div class="challenge-form-note"><span data-icon="sparkles" aria-hidden="true"></span><span>' + note + '</span></div>' +
          '<div class="challenge-actions"><button class="challenge-button" type="submit">' + (isQuick ? "Find an opponent" : isFriends ? "Create invitation link" : "Create AI Challenge") + ' <span data-icon="arrow" aria-hidden="true"></span></button></div>' +
        '</form>' +
      '</section>';
    const form = document.getElementById("challenge-setup-form");
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const submit = form.querySelector('[type="submit"]');
      if (submit.disabled) return;
      const formData = new FormData(form);
      const payload = {
        subject: String(formData.get("subject") || "").trim(),
        topic: String(formData.get("topic") || "").trim(),
        difficulty: formData.get("difficulty"),
        questionCount: Number(formData.get("questionCount")),
        timePerQuestionSeconds: Number(formData.get("timePerQuestionSeconds"))
      };
      if (!payload.subject || !payload.topic) return showToast("Add both a subject and a topic.");
      submit.disabled = true;
      submit.textContent = isQuick ? "Finding an opponent…" : "Creating your room…";
      try {
        if (isQuick) {
          const result = await api("/api/challenges/quick-match", { method: "POST", body: JSON.stringify(payload) });
          await openRoom(result.challenge.id);
        } else {
          const body = { ...payload, mode: isFriends ? "FRIENDS" : "AI_GROUP" };
          if (isAi) body.teamSize = Number(formData.get("teamSize"));
          const result = await api("/api/challenges", { method: "POST", body: JSON.stringify(body) });
          showInviteCreated(result.challenge);
        }
      } catch (error) {
        showToast(error.message || "Could not create the challenge.");
        submit.disabled = false;
        submit.textContent = isQuick ? "Find an opponent →" : isFriends ? "Create invitation link →" : "Create AI Challenge →";
      }
    });
  }
  function inviteUrl(challenge) {
    return new URL("challenge.html?invite=" + encodeURIComponent(challenge.inviteCode), location.href).toString();
  }
  function showInviteCreated(challenge) {
    content.innerHTML =
      '<section class="challenge-panel">' +
        '<div class="challenge-panel-heading"><div><h2>' + (challenge.mode === "AI_GROUP" ? "Your AI Challenge room is ready" : "Your invitation link is ready") + '</h2><p>Share this link with the person or teammates you want to challenge. They will land in this room after signing in.</p></div><span class="challenge-mode-tag">' + (challenge.mode === "AI_GROUP" ? escapeHtml(challenge.settings.teamSize) + "v" + escapeHtml(challenge.settings.teamSize) : "1v1") + '</span></div>' +
        '<div class="challenge-status is-success"><strong>Room created.</strong> You are already in the participant list.</div>' +
        '<div class="challenge-share"><input id="challenge-invite-url" readonly value="' + escapeHtml(inviteUrl(challenge)) + '"><button class="challenge-button secondary" type="button" id="copy-challenge-link">Copy link</button></div>' +
        '<div class="challenge-actions"><button class="challenge-button" type="button" id="open-challenge-room">Open challenge room →</button><button class="challenge-button secondary" type="button" id="create-another-challenge">Back to Challenge</button></div>' +
      '</section>';
    document.getElementById("copy-challenge-link").addEventListener("click", async () => {
      const input = document.getElementById("challenge-invite-url");
      try { await navigator.clipboard.writeText(input.value); showToast("Invitation link copied."); }
      catch { input.focus(); input.select(); showToast("Copy the selected invitation link."); }
    });
    document.getElementById("open-challenge-room").addEventListener("click", () => {
      location.href = "challenge.html?invite=" + encodeURIComponent(challenge.inviteCode);
    });
    document.getElementById("create-another-challenge").addEventListener("click", () => {
      history.replaceState(null, "", "challenge.html");
      selectMode("quick");
    });
  }
  async function openRoom(challengeId) {
    stopPolling();
    const data = await api("/api/challenges/" + encodeURIComponent(challengeId), {});
    renderRoom(data.challenge);
    startPolling(challengeId);
  }
  async function enterInviteRoom(code) {
    content.innerHTML = '<div class="challenge-loading"><span class="challenge-spinner"></span><span>Opening your challenge invitation…</span></div>';
    try {
      const result = await api("/api/challenges/invite/" + encodeURIComponent(code) + "/join", { method: "POST", body: JSON.stringify({}) });
      currentChallenge = result.challenge;
      tabs.forEach(tab => {
        const selected = tab.dataset.mode === (currentChallenge.mode === "AI_GROUP" ? "ai" : "friends");
        tab.classList.toggle("is-active", selected);
        tab.setAttribute("aria-pressed", String(selected));
      });
      renderRoom(currentChallenge);
      startPolling(currentChallenge.id);
    } catch (error) {
      content.innerHTML = '<section class="challenge-panel"><div class="challenge-panel-heading"><div><h2>Invitation unavailable</h2><p>' + escapeHtml(error.message) + '</p></div></div><div class="challenge-actions"><button class="challenge-button secondary" type="button" id="return-challenge-home">Back to Challenge</button></div></section>';
      document.getElementById("return-challenge-home").addEventListener("click", () => {
        history.replaceState(null, "", "challenge.html");
        selectMode("quick");
      });
    }
  }
  function renderRoom(challenge) {
    currentChallenge = challenge;
    if (challenge.status === "IN_PROGRESS") return renderGame(challenge);
    if (challenge.status === "COMPLETED") return renderResults(challenge);
    const isGroup = challenge.mode === "AI_GROUP";
    const count = challenge.participantCount;
    const needed = challenge.requiredPlayers;
    const waitingSearch = challenge.status === "MATCHMAKING";
    const statusCopy = waitingSearch
      ? "Searching for another student with the same challenge settings. Keep this page open."
      : challenge.status === "GENERATING"
        ? "AI is preparing the questions for everyone. This may take a moment."
        : challenge.canStart
          ? "Everyone is here. The creator can start the challenge."
          : "Waiting for " + Math.max(0, needed - count) + " more " + (needed - count === 1 ? "student" : "students") + ".";
    const players = challenge.participants.map(player =>
      '<div class="challenge-player"><span class="challenge-avatar">' + escapeHtml((player.name || "S").trim().charAt(0).toUpperCase()) + '</span><span class="challenge-player-copy"><strong>' + escapeHtml(player.name) + (player.role === "HOST" ? " · Creator" : "") + '</strong><small>' + (isGroup ? "Team " + escapeHtml(player.teamKey || "—") : player.hasFinished ? "Ready" : "Joined") + '</small></span></div>'
    ).join("");
    const linkHtml = isGroup || challenge.mode === "FRIENDS"
      ? '<div class="challenge-share"><input id="challenge-room-link" readonly value="' + escapeHtml(inviteUrl(challenge)) + '"><button class="challenge-button secondary" type="button" id="copy-room-link">Copy link</button></div>'
      : "";
    const startButton = challenge.canStart
      ? '<button class="challenge-button" id="start-challenge" type="button">Start challenge →</button>'
      : "";
    const cancelButton = challenge.mode === "QUICK_MATCH" && challenge.isHost && ["MATCHMAKING", "LOBBY"].includes(challenge.status)
      ? '<button class="challenge-button danger" id="cancel-matchmaking" type="button">' + (waitingSearch ? "Cancel search" : "Cancel match") + '</button>'
      : "";
    const hostHint = challenge.isHost && !challenge.canStart && !waitingSearch
      ? '<p class="challenge-form-note">The challenge starts when every player has joined.</p>'
      : !challenge.isHost && challenge.status === "LOBBY"
        ? '<p class="challenge-form-note">You are in. The creator will start the challenge when everyone is ready.</p>'
        : "";
    const title = waitingSearch ? "Looking for an opponent…" : isGroup ? "AI Challenge lobby" : "Challenge lobby";
    const subjectTopic = escapeHtml(challenge.settings.subject) + " · " + escapeHtml(challenge.settings.topic);
    content.innerHTML =
      '<section class="challenge-panel">' +
        '<div class="challenge-room-top"><div><h2>' + title + '</h2><p>' + subjectTopic + ' · ' + escapeHtml(challenge.settings.difficulty) + ' difficulty</p></div><span class="challenge-room-code">' + (isGroup ? challenge.settings.teamSize + "v" + challenge.settings.teamSize : "1v1") + '</span></div>' +
        '<div class="challenge-room-stats"><div class="challenge-stat"><strong>' + count + '/' + needed + '</strong><span>Players joined</span></div><div class="challenge-stat"><strong>' + escapeHtml(challenge.settings.questionCount) + '</strong><span>Questions</span></div><div class="challenge-stat"><strong>' + escapeHtml(challenge.settings.timePerQuestionSeconds) + 's</strong><span>Per question</span></div></div>' +
        '<div class="challenge-status ' + (challenge.canStart ? "is-success" : "") + '">' + (waitingSearch || challenge.status === "GENERATING" ? '<span class="challenge-spinner"></span>' : '') + '<span>' + statusCopy + '</span></div>' +
        '<div class="challenge-progress"><span style="width:' + Math.min(100, count / Math.max(1, needed) * 100) + '%"></span></div>' +
        '<div class="challenge-player-list">' + players + '</div>' +
        linkHtml + hostHint +
        '<div class="challenge-actions">' + startButton + cancelButton + '<button class="challenge-button secondary" id="leave-challenge-view" type="button">Back to Challenge</button></div>' +
      '</section>';
    document.getElementById("copy-room-link")?.addEventListener("click", async () => {
      const input = document.getElementById("challenge-room-link");
      try { await navigator.clipboard.writeText(input.value); showToast("Invitation link copied."); }
      catch { input.focus(); input.select(); showToast("Copy the selected invitation link."); }
    });
    document.getElementById("start-challenge")?.addEventListener("click", startChallenge);
    document.getElementById("cancel-matchmaking")?.addEventListener("click", cancelMatchmaking);
    document.getElementById("leave-challenge-view")?.addEventListener("click", () => {
      stopPolling();
      history.replaceState(null, "", "challenge.html");
      selectMode("quick");
    });
  }
  async function startChallenge() {
    if (!currentChallenge || !currentChallenge.canStart) return;
    const button = document.getElementById("start-challenge");
    if (button) { button.disabled = true; button.innerHTML = '<span class="challenge-spinner"></span> AI is preparing questions…'; }
    try {
      const result = await api("/api/challenges/" + encodeURIComponent(currentChallenge.id) + "/start", { method: "POST", body: JSON.stringify({}) });
      renderRoom(result.challenge);
      startPolling(currentChallenge.id);
    } catch (error) {
      showToast(error.message || "The challenge could not start.");
      await refreshRoom(currentChallenge.id);
    }
  }
  async function cancelMatchmaking() {
    if (!currentChallenge) return;
    try {
      await api("/api/challenges/quick-match/" + encodeURIComponent(currentChallenge.id), { method: "DELETE" });
      stopPolling();
      showToast("Matchmaking cancelled.");
      history.replaceState(null, "", "challenge.html");
      selectMode("quick");
    } catch (error) { showToast(error.message); }
  }
  async function refreshRoom(challengeId) {
    try {
      const result = await api("/api/challenges/" + encodeURIComponent(challengeId), {});
      const challenge = result.challenge;
      if (challenge.status === "COMPLETED") {
        renderResults(challenge);
      } else if (challenge.status === "IN_PROGRESS" && (content.querySelector(".challenge-question") || content.querySelector("[data-challenge-waiting]"))) {
        currentChallenge = challenge;
        const progress = content.querySelector("[data-finish-progress]");
        if (progress) progress.textContent = challenge.progress.answeredPlayers + "/" + challenge.progress.totalPlayers + " players have finished";
        const finished = content.querySelector("[data-finish-count]");
        if (finished) finished.textContent = challenge.progress.answeredPlayers + "/" + challenge.progress.totalPlayers;
      } else {
        renderRoom(challenge);
      }
      return challenge;
    } catch (error) {
      showToast(error.message || "Could not refresh the challenge.");
      return null;
    }
  }
  function startPolling(challengeId) {
    if (pollingTimer) clearInterval(pollingTimer);
    pollingTimer = setInterval(async () => {
      const result = await refreshRoom(challengeId);
      if (result && ["COMPLETED", "CANCELLED"].includes(result.status)) stopPolling();
    }, 2600);
  }
  function renderGame(challenge) {
    if (questionTimer) clearInterval(questionTimer);
    questionTimer = null;
    currentChallenge = challenge;
    const questions = challenge.questions || [];
    const answered = new Set(challenge.myAnsweredQuestionIndexes || []);
    const questionIndex = questions.findIndex((question, index) => !answered.has(index));
    if (questionIndex < 0 || !questions.length) {
      content.innerHTML =
        '<section class="challenge-panel" data-challenge-waiting>' +
          '<div class="challenge-panel-heading"><div><h2>You have finished your questions</h2><p>Your answers have been saved. The results will appear when everyone else has finished.</p></div><span class="challenge-mode-tag">WAITING</span></div>' +
          '<div class="challenge-status"><span class="challenge-spinner"></span><span data-finish-progress>' + challenge.progress.answeredPlayers + '/' + challenge.progress.totalPlayers + ' players have finished</span></div>' +
          '<div class="challenge-room-stats"><div class="challenge-stat"><strong>' + challenge.progress.totalPlayers + '</strong><span>Players</span></div><div class="challenge-stat"><strong>' + challenge.settings.questionCount + '</strong><span>Questions</span></div><div class="challenge-stat"><strong data-finish-count>' + challenge.progress.answeredPlayers + '/' + challenge.progress.totalPlayers + '</strong><span>Finished</span></div></div>' +
        '</section>';
      return;
    }
    const question = questions[questionIndex];
    const total = questions.length;
    const questionNo = questionIndex + 1;
    const ownPlayer = challenge.participants.find(player => player.userId === challenge.hostUserId && challenge.isHost) ||
      challenge.participants.find(player => player.userId === (challenge.myUserId || ""));
    const progress = answered.size;
    content.innerHTML =
      '<section class="challenge-panel">' +
        '<div class="challenge-room-top"><div><h2>' + escapeHtml(challenge.settings.subject) + ' challenge</h2><p>' + escapeHtml(challenge.settings.topic) + ' · ' + (challenge.mode === "AI_GROUP" ? "Team competition" : "1v1") + '</p></div><span class="challenge-mode-tag">LIVE</span></div>' +
        '<div class="challenge-room-stats"><div class="challenge-stat"><strong>' + questionNo + '/' + total + '</strong><span>Question</span></div><div class="challenge-stat"><strong>' + progress + '/' + total + '</strong><span>Your progress</span></div><div class="challenge-stat"><strong>' + challenge.progress.answeredPlayers + '/' + challenge.progress.totalPlayers + '</strong><span>Players finished</span></div></div>' +
        '<div class="challenge-question"><div class="challenge-question-meta"><span>QUESTION ' + questionNo + ' OF ' + total + '</span><span class="challenge-timer" id="challenge-question-timer">' + escapeHtml(challenge.settings.timePerQuestionSeconds) + 's</span></div>' +
          '<h2>' + escapeHtml(question.question) + '</h2>' +
          '<div class="challenge-options">' + question.options.map(option =>
            '<button class="challenge-option" type="button" data-option="' + escapeHtml(option.id) + '"><span class="challenge-option-key">' + escapeHtml(option.id) + '</span><span>' + escapeHtml(option.text) + '</span></button>'
          ).join("") + '</div>' +
          '<div class="challenge-actions"><button class="challenge-button secondary" id="skip-challenge-question" type="button">Skip question</button></div>' +
        '</div>' +
      '</section>';
    const submitChoice = async optionId => {
      if (gameSubmitting) return;
      gameSubmitting = true;
      if (questionTimer) clearInterval(questionTimer);
      content.querySelectorAll("[data-option],#skip-challenge-question").forEach(button => { button.disabled = true; });
      try {
        const result = await api("/api/challenges/" + encodeURIComponent(challenge.id) + "/answer", {
          method: "POST",
          body: JSON.stringify({ questionIndex, optionId })
        });
        renderRoom(result.challenge);
        if (result.challenge.status === "IN_PROGRESS" && (result.challenge.myAnsweredQuestionIndexes || []).length >= total) {
          const finished = await api("/api/challenges/" + encodeURIComponent(challenge.id) + "/finish", { method: "POST", body: JSON.stringify({}) });
          renderRoom(finished.challenge);
        }
      } catch (error) {
        showToast(error.message || "Your answer could not be saved.");
        await refreshRoom(challenge.id);
      } finally { gameSubmitting = false; }
    };
    content.querySelectorAll("[data-option]").forEach(button => button.addEventListener("click", () => submitChoice(button.dataset.option)));
    document.getElementById("skip-challenge-question").addEventListener("click", () => submitChoice(null));
    questionSecondsLeft = challenge.settings.timePerQuestionSeconds || 30;
    const timerLabel = document.getElementById("challenge-question-timer");
    questionTimer = setInterval(() => {
      questionSecondsLeft -= 1;
      if (timerLabel) timerLabel.textContent = questionSecondsLeft + "s";
      if (questionSecondsLeft <= 0) submitChoice(null);
    }, 1000);
  }
  function renderResults(challenge) {
    stopPolling();
    currentChallenge = challenge;
    const results = challenge.results || { leaderboard: [], teams: [] };
    const teamHtml = challenge.mode === "AI_GROUP" && results.teams.length
      ? '<div class="challenge-panel"><div class="challenge-panel-heading"><div><h2>Team standings</h2><p>Combined correct answers decide the winning team.</p></div></div>' + results.teams.map((team,index) =>
          '<div class="challenge-result-row"><span class="challenge-result-name"><span class="challenge-avatar">' + (index + 1) + '</span>' + team.label + ' · ' + team.players + ' players</span><strong class="challenge-result-score">' + team.score + '</strong></div>'
        ).join("") + '</div>'
      : "";
    const players = results.leaderboard.map((player,index) =>
      '<div class="challenge-result-row"><span class="challenge-result-name"><span class="challenge-avatar">' + (index + 1) + '</span>' + escapeHtml(player.name) + (player.teamKey ? " · Team " + escapeHtml(player.teamKey) : "") + '</span><strong class="challenge-result-score">' + player.score + '/' + challenge.settings.questionCount + '</strong></div>'
    ).join("");
    const review = challenge.questions.map((question,index) =>
      '<div class="challenge-review-item"><strong>' + (index + 1) + '. ' + escapeHtml(question.question) + '</strong><p>Correct answer: ' + escapeHtml(question.correctAnswer) + ' · ' + escapeHtml(question.explanation || "") + '</p></div>'
    ).join("");
    content.innerHTML =
      '<section class="challenge-panel"><div class="challenge-panel-heading"><div><h2>Challenge complete</h2><p>The final scores are in. Good work taking part.</p></div><span class="challenge-mode-tag">RESULTS</span></div>' +
        '<div class="challenge-results-grid"><div class="challenge-panel"><div class="challenge-panel-heading"><div><h2>Player leaderboard</h2></div></div>' + (players || '<p>No score data yet.</p>') + '</div>' + teamHtml + '</div>' +
        '<div class="challenge-result-review"><h2>Answer review</h2>' + review + '</div>' +
        '<div class="challenge-actions"><button class="challenge-button" id="back-to-challenge" type="button">Back to Challenge</button></div>' +
      '</section>';
    document.getElementById("back-to-challenge").addEventListener("click", () => {
      history.replaceState(null, "", "challenge.html");
      currentChallenge = null;
      selectMode("quick");
    });
  }
  async function loadSubjects() {
    try {
      const result = await api("/api/challenges/subjects", {});
      subjectOptions = Array.isArray(result.subjects) ? result.subjects : [];
    } catch { subjectOptions = []; }
  }

  tabs.forEach(tab => tab.addEventListener("click", () => {
    history.replaceState(null, "", "challenge.html");
    selectMode(tab.dataset.mode);
  }));
  (async () => {
    await loadSubjects();
    if (inviteCodeFromUrl) {
      await enterInviteRoom(inviteCodeFromUrl);
    } else {
      selectMode("quick");
    }
  })();
})();
