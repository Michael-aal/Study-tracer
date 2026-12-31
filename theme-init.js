/* Runs before page styles so the saved appearance does not flash on navigation. */
(() => {
  const key = "study-tracer-theme";
  let preference = "system";
  try {
    const saved = localStorage.getItem(key);
    if (saved === "light" || saved === "dark" || saved === "system") preference = saved;
  } catch (_) {}
  const resolved = preference === "system"
    ? (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : preference;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themePreference = preference;
  document.documentElement.style.colorScheme = resolved;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = resolved === "dark" ? "#101010" : "#F1EFE8";
  else {
    const observeMeta = new MutationObserver(() => {
      const target = document.querySelector('meta[name="theme-color"]');
      if (!target) return;
      target.content = resolved === "dark" ? "#101010" : "#F1EFE8";
      observeMeta.disconnect();
    });
    observeMeta.observe(document.head, { childList: true });
  }
})();
