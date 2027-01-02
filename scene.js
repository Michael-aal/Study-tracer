(() => {
  "use strict";
  const scenes = new Map();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const pageReady = new Promise(resolve => {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", resolve, { once: true });
  }).then(() => document.fonts?.ready).catch(() => undefined);
  const fallbackRoad = document.querySelector(".st-road-fallback");
  const fallbackProgress = fallbackRoad?.querySelector(".st-road-fallback-progress");
  const sceneHost = fallbackRoad?.closest("[data-scene]");
  const roadSections = [...document.querySelectorAll("[data-road-destination]")];
  const updateFallbackRoad = () => {
    if (!fallbackRoad || !fallbackProgress) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const progress = Math.max(0, Math.min(1, scrollY / maxScroll));
    fallbackProgress.style.strokeDashoffset = String(100 * (1 - progress));
    fallbackRoad.style.setProperty("--fallback-road-shift", `${(0.5 - progress) * 8}vh`);
    if (sceneHost?.dataset.sceneState === "ready") return;
    let nearest = null;
    let nearestDistance = Infinity;
    roadSections.forEach(section => {
      const stop = Math.max(0, Math.min(1, (section.getBoundingClientRect().top + scrollY + section.offsetHeight / 2 - innerHeight / 2) / maxScroll));
      const distance = Math.abs(progress - stop);
      if (distance < nearestDistance) { nearest = section; nearestDistance = distance; }
    });
    roadSections.forEach(section => section.classList.toggle("is-road-current", section === nearest && nearestDistance < .023));
  };
  updateFallbackRoad();
  window.addEventListener("scroll", updateFallbackRoad, { passive: true });
  window.addEventListener("resize", updateFallbackRoad, { passive: true });

  const unsupported = () => reducedMotion.matches || connection?.saveData === true
    || !("WebGLRenderingContext" in window);

  async function load(record) {
    if (record.loading || record.instance || unsupported()) return;
    record.loading = true;
    try {
      await pageReady;
      if (!record.visible || document.hidden || unsupported()) return;
      const module = await import(new URL(record.element.dataset.sceneModule, document.baseURI).href);
      if (typeof module.mount !== "function") throw new Error("Scene module must export mount().");
      const lowMemory=Number(navigator.deviceMemory)>0&&Number(navigator.deviceMemory)<4;
      record.instance = await module.mount(record.element, { pixelRatio: Math.min(devicePixelRatio || 1, lowMemory?1:1.5), lowMemory });
      record.element.dataset.sceneState = "ready";
      if (record.visible && !document.hidden) record.instance.resume();
    } catch (error) {
      record.element.dataset.sceneState = "fallback";
      console.warn("Study Tracer grid scene is using its static fallback.", error);
    } finally {
      record.loading = false;
    }
  }

  function mount(element) {
    if (scenes.has(element)) return;
    const record = { element, instance: null, loading: false, visible: false };
    scenes.set(element, record);
    element.dataset.sceneState = "fallback";
    const observer = new IntersectionObserver(entries => {
      record.visible = entries.some(entry => entry.isIntersecting);
      if (record.visible) load(record);
      else record.instance?.pause();
    }, { rootMargin: "120px" });
    observer.observe(element);
    record.observer = observer;
  }

  function refresh() {
    scenes.forEach(record => {
      if (document.hidden || unsupported() || !record.visible) record.instance?.pause();
      else load(record);
    });
  }

  document.querySelectorAll("[data-scene]").forEach(mount);
  document.addEventListener("visibilitychange", refresh);
  reducedMotion.addEventListener?.("change", refresh);
  window.addEventListener("pagehide", () => scenes.forEach(record => {
    record.observer?.disconnect();
    record.instance?.dispose();
  }), { once: true });
})();
