/* Purpose-led, lazy-loaded video backgrounds for Academic Tracker tools. */
(() => {
  "use strict";

  const clips = {
    "ai-learning": { selector: ".ai-hub-hero", id: "5272272", purpose: "Explore digital learning and study tools in one place", poster: "assets/hero-student-study.webp" },
    "ai-quiz-setup": { selector: ".ai-tool-page-hero", id: "6830019", purpose: "Set up a focused quiz and practise answering questions", poster: "assets/tracking-progress.webp" },
    "ai-tutor": { selector: ".tutor-heading", id: "6985427", purpose: "Get a lesson explained with clear teaching and examples", poster: "assets/focused-study.webp" },
    "educational-videos": { selector: ".ev-hero", id: "6324860", purpose: "Learn from a teacher explaining a lesson on a board", poster: "assets/tracking-progress.webp" },
    "english-studio": { selector: ".english-hero", id: "6929053", purpose: "Practise English, grammar and communication skills", poster: "assets/digital-study.webp" },
    "exam-simulator": { selector: ".hero", id: "6672413", purpose: "Practise answering questions in a real exam-room setting", poster: "assets/tracking-progress.webp" },
    "level-up": { selector: ".level-hero", id: "8199326", purpose: "Track your learning milestones and celebrate progress", poster: "assets/hero-student-study.webp" },
    "memory-mastery": { selector: ".mm-hero", id: "8655758", purpose: "Use flashcards to recall and review what you have learned", poster: "assets/focused-study.webp" },
    "notes-summary": { selector: ".study-tool-intro", id: "5962968", purpose: "Identify and highlight the important ideas in study material", poster: "assets/student-collaboration.webp" },
    "notes": { selector: ".notes-hero", id: "8478110", purpose: "Write and organise notes alongside your study materials", poster: "assets/digital-study.webp" },
    "quiz": { selector: ".quiz-page-heading", id: "6672232", purpose: "Work through questions and check your understanding", poster: "assets/tracking-progress.webp" },
    "study-plan": { selector: ".study-tool-intro", id: "7844929", purpose: "Arrange your subjects and study sessions on a schedule", poster: "assets/student-collaboration.webp" }
  };

  const pageKey = document.body?.dataset.toolVideo;
  const clip = clips[pageKey];
  if (!clip) return;

  const hero = document.querySelector(clip.selector);
  if (!hero || hero.dataset.toolVideoReady === "true") return;
  hero.dataset.toolVideoReady = "true";

  const poster = new URL(clip.poster, document.baseURI).href;
  hero.classList.add("tool-video-hero");
  hero.style.backgroundImage = `url("${poster}")`;

  const media = document.createElement("div");
  media.className = "tool-video-media";
  media.setAttribute("aria-hidden", "true");

  const video = document.createElement("video");
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.playsInline = true;
  video.autoplay = false;
  video.preload = "none";
  video.tabIndex = -1;
  video.poster = poster;
  video.setAttribute("disablepictureinpicture", "");
  video.setAttribute("controlslist", "nodownload noplaybackrate");

  const scrim = document.createElement("div");
  scrim.className = "tool-video-scrim";
  media.append(video, scrim);
  hero.prepend(media);

  const context = document.createElement("p");
  context.className = "tool-video-purpose";
  context.textContent = `IN ACTION · ${clip.purpose}`;
  context.setAttribute("aria-label", clip.purpose);
  hero.insertBefore(context, hero.children[1] || null);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = Boolean(navigator.connection?.saveData);
  if (reduceMotion || saveData) {
    hero.classList.add("tool-video-static");
    return;
  }

  let isNearViewport = false;
  let sourceAttached = false;
  let failed = false;

  const markFallback = () => {
    failed = true;
    hero.classList.add("tool-video-fallback");
    hero.classList.remove("tool-video-playing");
    video.pause();
  };

  video.addEventListener("playing", () => {
    hero.classList.add("tool-video-playing");
    hero.classList.remove("tool-video-fallback");
  });
  video.addEventListener("error", markFallback, { once: true });
  video.addEventListener("abort", () => {
    if (sourceAttached && !document.hidden && isNearViewport) markFallback();
  }, { once: true });

  const startVideo = () => {
    if (!isNearViewport || document.hidden || failed) return;
    if (!sourceAttached) {
      sourceAttached = true;
      video.src = `https://www.pexels.com/download/video/${clip.id}/`;
      video.load();
    }
    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(error => {
        if (error?.name === "NotSupportedError" || error?.name === "NetworkError") markFallback();
        // A browser autoplay-policy rejection leaves the poster visible without treating
        // the media URL as broken.
      });
    }
  };

  const pauseVideo = () => {
    if (!video.paused) video.pause();
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseVideo();
    else if (isNearViewport) startVideo();
  });
  window.addEventListener("pagehide", pauseVideo, { passive: true });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target !== hero) continue;
        isNearViewport = entry.isIntersecting;
        if (isNearViewport) startVideo();
        else pauseVideo();
      }
    }, { rootMargin: "80px 0px", threshold: 0.01 });
    observer.observe(hero);
  } else {
    isNearViewport = true;
    startVideo();
  }
})();
