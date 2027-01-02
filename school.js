(() => {
  "use strict";
  const ready = window.AT_DASHBOARD_AUTH_READY;
  if (!ready) return;
  ready.then(result => {
    if (!result?.authorized) return;
    const user = result.user || {};
    const role = String(user.role || "").toUpperCase();
    const admin = user.isAdmin === true || ["ADMIN", "DEVELOPER", "DEV"].includes(role);
    if (admin) window.location.replace("admin-dashboard.html");
    const back = document.querySelector(".school-button");
    if (back && String(user.educationTrack || "").toUpperCase() === "HIGHER") back.href = "university-dashboard.html";
  });
})();
