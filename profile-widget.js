(() => {
  const link = document.getElementById("profile-shortcut");
  if (!link) return;
  const avatar = document.getElementById("profile-shortcut-avatar");
  const nameEl = document.getElementById("profile-shortcut-name");
  const handleEl = document.getElementById("profile-shortcut-handle");
  function render(user) {
    if (!user) return;
    const name = String(user.name || "Student");
    const email = String(user.email || "");
    const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toUpperCase() || "A";
    const prefix = email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "").replace(/^[._-]+|[._-]+$/g, "") || "student";
    const avatarUrl = user.socialProfile?.avatarUrl;
    avatar.replaceChildren();
    if (typeof avatarUrl === "string" && /^https:\/\//i.test(avatarUrl)) {
      const image = document.createElement("img");
      image.src = avatarUrl;
      image.alt = "";
      image.addEventListener("error", () => { avatar.textContent = initials; }, { once: true });
      avatar.append(image);
    } else avatar.textContent = initials;
    nameEl.textContent = name;
    handleEl.textContent = "@" + prefix;
    link.setAttribute("aria-label", "Open profile for " + name);
  }
  try { render(JSON.parse(localStorage.getItem("academic-tracker-user") || "null")); } catch {}
  window.addEventListener("academic-tracker-user-updated", event => render(event.detail));
})();