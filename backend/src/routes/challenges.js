"use strict";

const express = require("express");
const { randomBytes, randomUUID } = require("node:crypto");
const rateLimit = require("express-rate-limit");
const { requireAuth } = require("../middleware/auth");
const { prisma } = require("../prisma");
const { requestChatCompletion, hasConfiguredProvider } = require("../ai-provider");
const { validateQuiz } = require("../quiz-schema");

const router = express.Router();
router.use(requireAuth);

const createLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: req => req.userId,
  message: { error: "You have created several challenges. Please wait before trying again." }
});
const queueLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: req => req.userId,
  message: { error: "Please wait before starting another matchmaking search." }
});
const startLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: req => req.userId,
  message: { error: "Too many challenge starts. Please wait before trying again." }
});

function isStudent(req, res) {
  if (["ADMIN", "DEVELOPER", "DEV"].includes(String(req.userRole || "").toUpperCase())) {
    res.status(403).json({ error: "Challenge rooms are available to student accounts." });
    return false;
  }
  return true;
}
function inviteCode() {
  return randomBytes(8).toString("hex").toUpperCase();
}
function normalizeSettings(body, user) {
  const subject = typeof body?.subject === "string" ? body.subject.trim().slice(0, 100) : "";
  const topic = typeof body?.topic === "string" ? body.topic.trim().slice(0, 160) : "";
  const difficulty = typeof body?.difficulty === "string" ? body.difficulty.toLowerCase() : "medium";
  const questionCount = body?.questionCount === undefined ? 10 : Number(body.questionCount);
  const timePerQuestionSeconds = body?.timePerQuestionSeconds === undefined ? 30 : Number(body.timePerQuestionSeconds);
  if (subject.length < 2) throw Object.assign(new Error("Enter a subject first."), { statusCode: 400 });
  if (topic.length < 2) throw Object.assign(new Error("Enter a topic first."), { statusCode: 400 });
  if (!["easy", "medium", "hard"].includes(difficulty)) throw Object.assign(new Error("Choose easy, medium, or hard difficulty."), { statusCode: 400 });
  if (![5, 10].includes(questionCount)) throw Object.assign(new Error("Choose 5 or 10 questions."), { statusCode: 400 });
  if (![15, 20, 30, 60].includes(timePerQuestionSeconds)) throw Object.assign(new Error("Choose a supported time per question."), { statusCode: 400 });
  const educationTrack = String(user.educationTrack || "SECONDARY").toUpperCase();
  const level = String(user.studyLevel || (educationTrack === "HIGHER" ? "University" : "Secondary school")).slice(0, 80);
  return {
    subject,
    topic,
    subjectKey: subject.toLocaleLowerCase(),
    topicKey: topic.toLocaleLowerCase(),
    difficulty,
    questionCount,
    timePerQuestionSeconds,
    educationTrack,
    level
  };
}
function teamSizeFor(challenge) {
  const configured = Number(challenge?.settings?.teamSize);
  return challenge?.mode === "AI_GROUP" && Number.isInteger(configured) ? Math.min(5, Math.max(2, configured)) : 1;
}
function requiredPlayers(challenge) {
  return challenge?.mode === "AI_GROUP" ? teamSizeFor(challenge) * 2 : 2;
}
function publicQuestions(questionData, revealAnswers) {
  const questions = Array.isArray(questionData?.questions) ? questionData.questions : [];
  return questions.map(question => {
    const base = {
      id: question.id,
      question: question.question,
      options: question.options
    };
    if (revealAnswers) {
      base.correctAnswer = question.correctAnswer;
      base.explanation = question.explanation;
    }
    return base;
  });
}
function buildScoreboard(participants, answers, users) {
  const names = new Map(users.map(user => [user.id, user.name || "Student"]));
  const leaderboard = participants.map(participant => {
    const ownAnswers = answers.filter(answer => answer.competitorKey === participant.userId);
    const score = ownAnswers.filter(answer => answer.isCorrect).length;
    return {
      userId: participant.userId,
      name: names.get(participant.userId) || "Student",
      teamKey: participant.teamKey || null,
      score,
      answeredCount: ownAnswers.length
    };
  }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const teams = ["A", "B"].map(teamKey => {
    const players = leaderboard.filter(player => player.teamKey === teamKey);
    if (!players.length) return null;
    return {
      teamKey,
      label: teamKey === "A" ? "Team A" : "Team B",
      score: players.reduce((total, player) => total + player.score, 0),
      players: players.length
    };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
  return { leaderboard, teams };
}
async function challengeSnapshot(challengeId, userId) {
  const challenge = await prisma.challenge.findUnique({
    where: { id: challengeId },
    include: { participants: { orderBy: { joinedAt: "asc" } } }
  });
  if (!challenge) return null;
  const isParticipant = challenge.participants.some(participant => participant.userId === userId);
  if (!isParticipant) return { forbidden: true };
  const userIds = challenge.participants.map(participant => participant.userId);
  const [users, answers] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } }),
    prisma.challengeAnswer.findMany({ where: { challengeId }, orderBy: { answeredAt: "asc" } })
  ]);
  const names = new Map(users.map(user => [user.id, user.name || "Student"]));
  const count = Number(challenge.settings?.questionCount) || challenge.questions?.questions?.length || 0;
  const scoreboard = buildScoreboard(challenge.participants, answers, users);
  const isHost = challenge.hostUserId === userId;
  const status = String(challenge.status || "LOBBY").toUpperCase();
  const settings = {
    subject: challenge.settings?.subject || "",
    topic: challenge.settings?.topic || "",
    difficulty: challenge.settings?.difficulty || "medium",
    questionCount: count,
    timePerQuestionSeconds: Number(challenge.settings?.timePerQuestionSeconds) || 30,
    teamSize: challenge.mode === "AI_GROUP" ? teamSizeFor(challenge) : null
  };
  const questionData = challenge.questions && typeof challenge.questions === "object" ? challenge.questions : {};
  const answersForMe = answers.filter(answer => answer.competitorKey === userId);
  const doneUsers = new Set();
  const answerCounts = new Map();
  for (const answer of answers) answerCounts.set(answer.competitorKey, (answerCounts.get(answer.competitorKey) || 0) + 1);
  for (const [id, answered] of answerCounts) if (answered >= count) doneUsers.add(id);
  return {
    id: challenge.id,
    inviteCode: challenge.inviteCode,
    title: challenge.title,
    mode: challenge.mode,
    status,
    settings,
    hostUserId: challenge.hostUserId,
    isHost,
    createdAt: challenge.createdAt,
    startedAt: challenge.startedAt,
    finishedAt: challenge.finishedAt,
    participantCount: challenge.participants.length,
    requiredPlayers: requiredPlayers(challenge),
    canStart: isHost && status === "LOBBY" && challenge.participants.length === requiredPlayers(challenge),
    participants: challenge.participants.map(participant => ({
      userId: participant.userId,
      name: names.get(participant.userId) || "Student",
      teamKey: participant.teamKey || null,
      role: participant.role,
      answeredCount: answerCounts.get(participant.userId) || 0,
      hasFinished: doneUsers.has(participant.userId)
    })),
    myAnsweredQuestionIndexes: answersForMe.map(answer => answer.questionIndex),
    myAnswers: answersForMe.map(answer => ({ questionIndex: answer.questionIndex, optionId: answer.optionId })),
    questions: ["IN_PROGRESS", "COMPLETED"].includes(status) ? publicQuestions(questionData, status === "COMPLETED") : [],
    results: status === "COMPLETED" ? scoreboard : null,
    progress: {
      answeredPlayers: doneUsers.size,
      totalPlayers: challenge.participants.length,
      questionCount: count
    }
  };
}
async function createChallengeRecord({ hostUserId, mode, settings, title }) {
  const code = inviteCode();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const challengeSettings = { ...settings, expiresAt };
  const challenge = await prisma.challenge.create({
    data: {
      hostUserId,
      mode,
      title: title.slice(0, 120),
      inviteCode: code,
      status: "LOBBY",
      questions: [],
      settings: challengeSettings,
      participants: {
        create: {
          userId: hostUserId,
          teamKey: mode === "AI_GROUP" ? "A" : null,
          role: "HOST"
        }
      }
    }
  });
  return challenge;
}
async function generateQuestions(challenge) {
  if (!hasConfiguredProvider()) throw Object.assign(new Error("AI question generation is not configured yet. Please contact the administrator."), { statusCode: 503 });
  const user = await prisma.user.findUnique({
    where: { id: challenge.hostUserId },
    select: { educationTrack: true, studyLevel: true }
  });
  const settings = challenge.settings || {};
  const level = String(settings.level || user?.studyLevel || (user?.educationTrack === "HIGHER" ? "university undergraduate" : "secondary school")).slice(0, 100);
  const subject = String(settings.subject || "").slice(0, 100);
  const topic = String(settings.topic || "").slice(0, 160);
  const difficulty = String(settings.difficulty || "medium");
  const questionCount = Number(settings.questionCount) || 10;
  const prompt = [
    "Return exactly one valid JSON object with top-level keys title and questions. Do not return Markdown or any text outside the JSON.",
    "Create exactly " + questionCount + " original multiple-choice questions for a fair academic competition.",
    "Subject: " + subject,
    "Topic: " + topic,
    "Student level: " + level,
    "Difficulty: " + difficulty,
    "Every question must contain id, question, options, correctAnswer, explanation, and hint.",
    "Every question must have exactly four distinct option objects with id and text. Use A, B, C, and D exactly once.",
    "correctAnswer must be A, B, C, or D and must identify the correct option.",
    "Explanations must be accurate and useful for learning. Hints must not reveal the answer.",
    "Write clear, age-appropriate academic questions. Avoid ambiguity, trick wording, duplicate questions, unsupported facts, and references to a live test.",
    "Adapt the content to the specified academic level. For university topics, use appropriate undergraduate depth.",
    "Verify the number of questions and every answer key before returning the JSON."
  ].join("\n\n");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 110000);
  const usageEvents = [];
  try {
    const completion = await requestChatCompletion({
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      response_format: { type: "json_object" },
      max_tokens: Math.min(12000, 3500 + questionCount * 850)
    }, {
      signal: controller.signal,
      onUsage: (usage, provider, model, providerStatus, providerOk) => usageEvents.push({
        usage: usage || {}, provider: provider || "unknown", model: model || "unknown",
        providerStatus: Number.isInteger(providerStatus) ? providerStatus : 0,
        providerOk: Boolean(providerOk)
      })
    });
    const answer = completion?.data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim() || completion?.data?.choices?.[0]?.finish_reason === "length") {
      throw Object.assign(new Error("The AI returned an incomplete question set. Please try again."), { statusCode: 502 });
    }
    const firstBrace = answer.indexOf("{");
    const lastBrace = answer.lastIndexOf("}");
    if (firstBrace < 0 || lastBrace <= firstBrace) throw Object.assign(new Error("The AI returned an invalid question set. Please try again."), { statusCode: 502 });
    let parsed;
    try { parsed = JSON.parse(answer.slice(firstBrace, lastBrace + 1)); }
    catch { throw Object.assign(new Error("The AI returned an invalid question set. Please try again."), { statusCode: 502 }); }
    let quiz;
    try { quiz = validateQuiz(parsed, questionCount); }
    catch { throw Object.assign(new Error("The AI could not produce a complete, valid question set. Please try again."), { statusCode: 502 }); }
    if (usageEvents.length) {
      const requestId = randomUUID();
      await prisma.aiUsageRecord.createMany({
        data: usageEvents.map(event => {
          const input = Number(event.usage.prompt_tokens ?? event.usage.input_tokens ?? 0);
          const output = Number(event.usage.completion_tokens ?? event.usage.output_tokens ?? 0);
          const cached = Number(event.usage.prompt_tokens_details?.cached_tokens ?? event.usage.input_tokens_details?.cached_tokens ?? 0);
          const reasoning = Number(event.usage.completion_tokens_details?.reasoning_tokens ?? event.usage.output_tokens_details?.reasoning_tokens ?? 0);
          const valid = [input, output, cached, reasoning].every(value => Number.isSafeInteger(value) && value >= 0);
          return {
            requestId,
            userId: challenge.hostUserId,
            action: "challenge",
            provider: String(event.provider).slice(0, 30),
            model: String(event.model).slice(0, 120),
            inputTokens: valid ? input : 0,
            outputTokens: valid ? output : 0,
            cachedInputTokens: valid ? cached : 0,
            reasoningTokens: valid ? reasoning : 0,
            usageKnown: valid && (event.usage.prompt_tokens !== undefined || event.usage.input_tokens !== undefined) && (event.usage.completion_tokens !== undefined || event.usage.output_tokens !== undefined),
            status: event.providerOk ? "PROVIDER_OK" : "PROVIDER_FAILED",
            providerStatus: event.providerStatus
          };
        })
      });
    }
    return { title: quiz.title, questions: quiz.questions, timePerQuestionSeconds: Number(settings.timePerQuestionSeconds) || 30 };
  } finally {
    clearTimeout(timeout);
  }
}

router.get("/subjects", async (req, res, next) => {
  try {
    if (!isStudent(req, res)) return;
    const user = await prisma.user.findUnique({ where: { id: req.userId }, select: { educationTrack: true } });
    if (!user) return res.status(401).json({ error: "Account not found. Please sign in again." });
    const names = String(user.educationTrack || "").toUpperCase() === "HIGHER"
      ? (await prisma.universityCourse.findMany({ where: { userId: req.userId }, select: { title: true }, orderBy: { title: "asc" }, take: 100 })).map(item => item.title)
      : (await prisma.subject.findMany({ where: { userId: req.userId }, select: { name: true }, orderBy: { name: "asc" }, take: 100 })).map(item => item.name);
    res.json({ subjects: [...new Set(names.filter(Boolean))] });
  } catch (error) { next(error); }
});

router.post("/quick-match", queueLimiter, async (req, res, next) => {
  try {
    if (!isStudent(req, res)) return;
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { educationTrack: true, studyLevel: true }
    });
    if (!user) return res.status(401).json({ error: "Account not found. Please sign in again." });
    const settings = normalizeSettings(req.body, user);
    const queueKey = [
      settings.educationTrack, settings.subjectKey, settings.topicKey,
      settings.difficulty, settings.questionCount, settings.timePerQuestionSeconds
    ].join("|");
    settings.queueKey = queueKey;
    settings.expiresAt = new Date(Date.now() + 2 * 60 * 1000).toISOString();

    const challenge = await prisma.$transaction(async tx => {
      await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1))", "challenge-user:" + req.userId);
      await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1))", "challenge-queue:" + queueKey);
      const cutoff = new Date(Date.now() - 2 * 60 * 1000);
      const existing = await tx.challengeParticipant.findFirst({
        where: {
          userId: req.userId,
          challenge: {
            mode: "QUICK_MATCH",
            status: { in: ["MATCHMAKING", "LOBBY"] },
            createdAt: { gte: cutoff }
          }
        },
        include: { challenge: true },
        orderBy: { joinedAt: "desc" }
      });
      if (existing) return existing.challenge;

      const waiting = await tx.challenge.findMany({
        where: { mode: "QUICK_MATCH", status: "MATCHMAKING", createdAt: { gte: cutoff }, hostUserId: { not: req.userId } },
        orderBy: { createdAt: "asc" },
        take: 25
      });
      const match = waiting.find(item => item.settings?.queueKey === queueKey);
      if (match) {
        const count = await tx.challengeParticipant.count({ where: { challengeId: match.id } });
        if (count === 1) {
          await tx.challengeParticipant.create({ data: { challengeId: match.id, userId: req.userId, role: "PLAYER" } });
          return tx.challenge.update({ where: { id: match.id }, data: { status: "LOBBY" } });
        }
      }
      return tx.challenge.create({
        data: {
          hostUserId: req.userId,
          mode: "QUICK_MATCH",
          title: settings.subject + " · " + settings.topic,
          inviteCode: inviteCode(),
          status: "MATCHMAKING",
          questions: [],
          settings,
          participants: { create: { userId: req.userId, role: "HOST" } }
        }
      });
    }, { timeout: 12000 });
    const snapshot = await challengeSnapshot(challenge.id, req.userId);
    if (!snapshot || snapshot.forbidden) return res.status(404).json({ error: "Your matchmaking session could not be found." });
    return res.status(200).json({ challenge: snapshot });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : "We could not start matchmaking. Please try again." });
  }
});

router.delete("/quick-match/:challengeId", async (req, res, next) => {
  try {
    const outcome = await prisma.$transaction(async tx => {
      await tx.$queryRawUnsafe('SELECT "id" FROM "challenges" WHERE "id" = $1 FOR UPDATE', req.params.challengeId);
      const challenge = await tx.challenge.findUnique({ where: { id: req.params.challengeId } });
      if (!challenge || challenge.mode !== "QUICK_MATCH" || challenge.hostUserId !== req.userId) return { status: 404 };
      if (!["MATCHMAKING", "LOBBY"].includes(challenge.status)) return { status: 409 };
      await tx.challenge.update({ where: { id: challenge.id }, data: { status: "CANCELLED" } });
      return { status: 200 };
    });
    if (outcome.status !== 200) return res.status(outcome.status).json({ error: outcome.status === 409 ? "That opponent has already joined the match." : "Matchmaking session not found." });
    res.json({ cancelled: true });
  } catch (error) { next(error); }
});

router.post("/", createLimiter, async (req, res, next) => {
  try {
    if (!isStudent(req, res)) return;
    const mode = String(req.body?.mode || "").toUpperCase();
    if (!["FRIENDS", "AI_GROUP"].includes(mode)) return res.status(400).json({ error: "Choose Friends or AI Challenge." });
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { educationTrack: true, studyLevel: true }
    });
    if (!user) return res.status(401).json({ error: "Account not found. Please sign in again." });
    const settings = normalizeSettings(req.body, user);
    if (mode === "AI_GROUP") {
      const teamSize = Number(req.body?.teamSize);
      if (![2, 3, 4, 5].includes(teamSize)) return res.status(400).json({ error: "Choose a team size from 2v2 to 5v5." });
      settings.teamSize = teamSize;
    }
    const title = settings.subject + " · " + settings.topic;
    const challenge = await createChallengeRecord({ hostUserId: req.userId, mode, settings, title });
    const snapshot = await challengeSnapshot(challenge.id, req.userId);
    res.status(201).json({ challenge: snapshot });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
    next(error);
  }
});

router.get("/invite/:inviteCode", async (req, res, next) => {
  try {
    const code = String(req.params.inviteCode || "").toUpperCase();
    const challenge = await prisma.challenge.findUnique({ where: { inviteCode: code }, include: { participants: true } });
    if (!challenge || !["FRIENDS", "AI_GROUP"].includes(challenge.mode)) return res.status(404).json({ error: "That challenge invitation could not be found." });
    const expiresAt = Date.parse(challenge.settings?.expiresAt || "");
    if (Number.isFinite(expiresAt) && expiresAt < Date.now()) return res.status(410).json({ error: "This challenge invitation has expired." });
    if (challenge.status !== "LOBBY") return res.status(409).json({ error: "This challenge is no longer accepting participants." });
    res.json({
      title: challenge.title,
      mode: challenge.mode,
      status: challenge.status,
      participantCount: challenge.participants.length,
      requiredPlayers: requiredPlayers(challenge),
      settings: {
        subject: challenge.settings?.subject || "",
        topic: challenge.settings?.topic || "",
        teamSize: challenge.mode === "AI_GROUP" ? teamSizeFor(challenge) : null
      }
    });
  } catch (error) { next(error); }
});

router.post("/invite/:inviteCode/join", async (req, res, next) => {
  try {
    if (!isStudent(req, res)) return;
    const code = String(req.params.inviteCode || "").toUpperCase();
    const outcome = await prisma.$transaction(async tx => {
      await tx.$queryRawUnsafe('SELECT "id" FROM "challenges" WHERE "invite_code" = $1 FOR UPDATE', code);
      const challenge = await tx.challenge.findUnique({ where: { inviteCode: code }, include: { participants: true } });
      if (!challenge || !["FRIENDS", "AI_GROUP"].includes(challenge.mode)) return { status: 404 };
      const expiresAt = Date.parse(challenge.settings?.expiresAt || "");
      if (Number.isFinite(expiresAt) && expiresAt < Date.now()) return { status: 410 };
      const existing = challenge.participants.find(participant => participant.userId === req.userId);
      if (existing) return { status: 200, challengeId: challenge.id };
      if (challenge.status !== "LOBBY") return { status: 409 };
      const maximum = requiredPlayers(challenge);
      if (challenge.participants.length >= maximum) return { status: 409, full: true };
      let teamKey = null;
      if (challenge.mode === "AI_GROUP") {
        const teamA = challenge.participants.filter(participant => participant.teamKey === "A").length;
        const teamB = challenge.participants.filter(participant => participant.teamKey === "B").length;
        teamKey = teamA <= teamB ? "A" : "B";
      }
      await tx.challengeParticipant.create({
        data: { challengeId: challenge.id, userId: req.userId, teamKey, role: "PLAYER" }
      });
      return { status: 200, challengeId: challenge.id };
    }, { timeout: 12000 });
    if (outcome.status !== 200) {
      const message = outcome.status === 410 ? "This challenge invitation has expired."
        : outcome.status === 409 && outcome.full ? "This challenge room is full."
        : outcome.status === 409 ? "This challenge is no longer accepting participants."
        : "That challenge invitation could not be found.";
      return res.status(outcome.status).json({ error: message });
    }
    const snapshot = await challengeSnapshot(outcome.challengeId, req.userId);
    res.json({ challenge: snapshot });
  } catch (error) {
    if (error.code === "P2002") return res.status(409).json({ error: "You have already joined this challenge." });
    next(error);
  }
});

router.post("/:challengeId/start", startLimiter, async (req, res, next) => {
  let challengeId = req.params.challengeId;
  try {
    if (!isStudent(req, res)) return;
    if (!hasConfiguredProvider()) return res.status(503).json({ error: "AI question generation is not configured yet. Please contact the administrator." });
    const outcome = await prisma.$transaction(async tx => {
      await tx.$queryRawUnsafe('SELECT "id" FROM "challenges" WHERE "id" = $1 FOR UPDATE', challengeId);
      const challenge = await tx.challenge.findUnique({ where: { id: challengeId }, include: { participants: true } });
      if (!challenge) return { status: 404 };
      if (challenge.hostUserId !== req.userId) return { status: 403 };
      if (challenge.status === "IN_PROGRESS") return { status: 200, alreadyStarted: true };
      if (challenge.status !== "LOBBY") return { status: 409 };
      if (challenge.participants.length !== requiredPlayers(challenge)) return { status: 409, notReady: true };
      await tx.challenge.update({ where: { id: challengeId }, data: { status: "GENERATING" } });
      return { status: 202, challenge };
    }, { timeout: 12000 });
    if (outcome.status !== 202) {
      if (outcome.status === 200) {
        const snapshot = await challengeSnapshot(challengeId, req.userId);
        return res.json({ challenge: snapshot });
      }
      const message = outcome.status === 403 ? "Only the challenge creator can start this room."
        : outcome.status === 409 && outcome.notReady ? "The room needs every participant before it can start."
        : outcome.status === 409 ? "This challenge is not ready to start."
        : "Challenge room not found.";
      return res.status(outcome.status).json({ error: message });
    }
    try {
      const questionData = await generateQuestions(outcome.challenge);
      await prisma.challenge.update({
        where: { id: challengeId },
        data: { questions: questionData, status: "IN_PROGRESS", startedAt: new Date() }
      });
    } catch (generationError) {
      await prisma.challenge.updateMany({ where: { id: challengeId, status: "GENERATING" }, data: { status: "LOBBY" } });
      const statusCode = generationError.statusCode || (generationError.name === "AbortError" ? 504 : 502);
      return res.status(statusCode).json({
        error: generationError.name === "AbortError" ? "Question generation took too long. Please try again." : generationError.message || "AI could not prepare this challenge. Please try again."
      });
    }
    const snapshot = await challengeSnapshot(challengeId, req.userId);
    return res.json({ challenge: snapshot });
  } catch (error) { next(error); }
});

router.post("/:challengeId/answer", async (req, res, next) => {
  try {
    if (!isStudent(req, res)) return;
    const questionIndex = Number(req.body?.questionIndex);
    const optionId = req.body?.optionId === null ? null : String(req.body?.optionId || "");
    if (!Number.isInteger(questionIndex) || questionIndex < 0 || (optionId !== null && !["A", "B", "C", "D"].includes(optionId))) {
      return res.status(400).json({ error: "Choose a valid answer for this question." });
    }
    const outcome = await prisma.$transaction(async tx => {
      await tx.$queryRawUnsafe('SELECT "id" FROM "challenges" WHERE "id" = $1 FOR UPDATE', req.params.challengeId);
      const challenge = await tx.challenge.findUnique({ where: { id: req.params.challengeId }, include: { participants: true } });
      if (!challenge) return { status: 404 };
      if (!challenge.participants.some(participant => participant.userId === req.userId)) return { status: 403 };
      if (challenge.status !== "IN_PROGRESS") return { status: 409 };
      const questions = Array.isArray(challenge.questions?.questions) ? challenge.questions.questions : [];
      const question = questions[questionIndex];
      if (!question || (optionId !== null && !question.options.some(option => option.id === optionId))) return { status: 400 };
      const existing = await tx.challengeAnswer.findFirst({
        where: { challengeId: challenge.id, questionIndex, competitorKey: req.userId }
      });
      if (existing) return { status: 409, duplicate: true };
      await tx.challengeAnswer.create({
        data: {
          challengeId: challenge.id,
          questionIndex,
          competitorKey: req.userId,
          optionId,
          isCorrect: optionId !== null && optionId === question.correctAnswer
        }
      });
      const allAnswers = await tx.challengeAnswer.findMany({ where: { challengeId: challenge.id } });
      const completeUsers = new Set();
      const counts = new Map();
      for (const answer of allAnswers) counts.set(answer.competitorKey, (counts.get(answer.competitorKey) || 0) + 1);
      for (const [id, count] of counts) if (count >= questions.length) completeUsers.add(id);
      const allFinished = challenge.participants.every(participant => completeUsers.has(participant.userId));
      if (allFinished) {
        await tx.challenge.update({ where: { id: challenge.id }, data: { status: "COMPLETED", finishedAt: new Date() } });
      }
      return { status: 200, completed: allFinished };
    }, { timeout: 12000 });
    if (outcome.status !== 200) {
      const message = outcome.status === 404 ? "Challenge room not found."
        : outcome.status === 403 ? "You must join this challenge before answering."
        : outcome.status === 409 && outcome.duplicate ? "You have already answered this question."
        : outcome.status === 409 ? "This challenge is not accepting answers."
        : "Choose a valid answer for this question.";
      return res.status(outcome.status).json({ error: message });
    }
    const snapshot = await challengeSnapshot(req.params.challengeId, req.userId);
    res.json({ challenge: snapshot, completed: outcome.completed });
  } catch (error) { next(error); }
});

router.post("/:challengeId/finish", async (req, res, next) => {
  try {
    if (!isStudent(req, res)) return;
    const outcome = await prisma.$transaction(async tx => {
      await tx.$queryRawUnsafe('SELECT "id" FROM "challenges" WHERE "id" = $1 FOR UPDATE', req.params.challengeId);
      const challenge = await tx.challenge.findUnique({ where: { id: req.params.challengeId }, include: { participants: true } });
      if (!challenge) return { status: 404 };
      if (!challenge.participants.some(participant => participant.userId === req.userId)) return { status: 403 };
      if (challenge.status === "COMPLETED") return { status: 200 };
      if (challenge.status !== "IN_PROGRESS") return { status: 409 };
      const questions = Array.isArray(challenge.questions?.questions) ? challenge.questions.questions : [];
      const existing = await tx.challengeAnswer.findMany({
        where: { challengeId: challenge.id, competitorKey: req.userId },
        select: { questionIndex: true }
      });
      const answered = new Set(existing.map(item => item.questionIndex));
      const missing = questions.map((question, index) => ({ question, index })).filter(item => !answered.has(item.index));
      if (missing.length) {
        await tx.challengeAnswer.createMany({
          data: missing.map(item => ({
            challengeId: challenge.id,
            questionIndex: item.index,
            competitorKey: req.userId,
            optionId: null,
            isCorrect: false
          })),
          skipDuplicates: true
        });
      }
      const allAnswers = await tx.challengeAnswer.findMany({ where: { challengeId: challenge.id } });
      const counts = new Map();
      for (const answer of allAnswers) counts.set(answer.competitorKey, (counts.get(answer.competitorKey) || 0) + 1);
      const allFinished = challenge.participants.every(participant => (counts.get(participant.userId) || 0) >= questions.length);
      if (allFinished) {
        await tx.challenge.update({ where: { id: challenge.id }, data: { status: "COMPLETED", finishedAt: new Date() } });
      }
      return { status: 200 };
    }, { timeout: 12000 });
    if (outcome.status !== 200) {
      const message = outcome.status === 404 ? "Challenge room not found." : outcome.status === 403 ? "You must join this challenge first." : "This challenge is not accepting answers.";
      return res.status(outcome.status).json({ error: message });
    }
    const snapshot = await challengeSnapshot(req.params.challengeId, req.userId);
    res.json({ challenge: snapshot });
  } catch (error) { next(error); }
});

router.get("/:challengeId", async (req, res, next) => {
  try {
    const snapshot = await challengeSnapshot(req.params.challengeId, req.userId);
    if (!snapshot) return res.status(404).json({ error: "Challenge room not found." });
    if (snapshot.forbidden) return res.status(403).json({ error: "You must join this challenge to view the room." });
    res.json({ challenge: snapshot });
  } catch (error) { next(error); }
});

module.exports = router;
