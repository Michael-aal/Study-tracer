(() => {
  const API_BASE = (window.AT_API_BASE || "https://academic-tracker-0b2q.onrender.com").replace(/\/$/, "");
  const token = localStorage.getItem("academic-tracker-token");
  const $ = (id) => document.getElementById(id);
  if (!token) { window.location.replace("login.html"); return; }
  const form = $("profile-form");
  const saveButton = $("save-profile");
  const errorBox = $("profile-error");
  const successBox = $("profile-success");
  let currentUser = null;
  let pendingAvatarFile = null;
  let avatarPreviewUrl = "";

  function handleFor(email) {
    const prefix = String(email || "").split("@")[0].toLowerCase();
    const clean = prefix.replace(/[^a-z0-9._-]/g, "").replace(/^[._-]+|[._-]+$/g, "");
    return "@" + (clean || "student");
  }
  function initials(name) {
    return String(name || "A").trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toUpperCase() || "A";
  }
  function message(box, text, success = false) {
    errorBox.classList.remove("show");
    successBox.classList.remove("show");
    box.textContent = text;
    box.classList.add("show");
    if (success) box.classList.add("success");
    else box.classList.remove("success");
  }
  function renderAvatar(src, name) {
    const avatar = $("profile-avatar");
    avatar.replaceChildren();
    if (typeof src === "string" && (/^https:\/\//i.test(src) || /^blob:/i.test(src))) {
      const image = document.createElement("img");
      image.src = src;
      image.alt = "Profile picture for " + (name || "student");
      image.addEventListener("error", () => { avatar.textContent = initials(name); }, { once: true });
      avatar.append(image);
    } else avatar.textContent = initials(name);
  }
  function renderAcademicDetails(user) {
    const host = $("profile-academic-rows");
    const section = host.closest(".profile-academic-details");
    const track = user.educationTrack === "HIGHER" ? "Higher institution" : user.educationTrack === "SECONDARY" ? "Secondary school" : user.educationTrack;
    const details = [
      ["Learning track", track],
      ["School or institution", user.institutionName],
      ["Department / course", user.department || user.programme],
      ["Study level", user.studyLevel]
    ].filter(([, value]) => typeof value === "string" && value.trim());
    host.replaceChildren();
    details.forEach(([label, value]) => {
      const row = document.createElement("div");
      row.className = "profile-info-row";
      const name = document.createElement("span");
      name.textContent = label;
      const detail = document.createElement("strong");
      detail.textContent = value;
      row.append(name, detail);
      host.append(row);
    });
    section.hidden = details.length === 0;
  }
  function paint(user) {
    currentUser = user;
    const name = user.name || "Student";
    const handle = user.socialProfile?.username ? "@" + user.socialProfile.username : handleFor(user.email);
    renderAvatar(user.socialProfile?.avatarUrl, name);
    $("profile-heading").textContent = name;
    $("profile-best-subject").textContent = user.socialProfile?.bestSubject || "No best subject set yet";
    $("profile-bio").textContent = user.socialProfile?.bio || "Your study profile";
    $("profile-handle").textContent = handle;
    $("profile-email").textContent = user.email || "";
    $("profile-name").value = name;
    $("profile-email-input").value = user.email || "";
    $("profile-role").textContent = user.isAdmin ? "Administrator" : (user.department || user.programme || "General");
    $("profile-created").textContent = user.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, {year:"numeric",month:"short",day:"numeric"}) : "—";
    $("profile-handle-small").textContent = handle;
    renderAcademicDetails(user);
    localStorage.setItem("academic-tracker-user", JSON.stringify(user));
    window.dispatchEvent(new CustomEvent("academic-tracker-user-updated", { detail: user }));
  }
  async function loadSocialProfile() {
    const response = await fetch(API_BASE + "/api/community/profile/me", { headers: { Authorization: "Bearer " + token }, cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.profile) throw new Error(data.error || "Could not load your profile photo and study details.");
    paint({ ...(currentUser || {}), socialProfile: data.profile });
  }
  async function loadProfile() {
    try {
      const response = await fetch(API_BASE + "/api/auth/me", {headers:{Authorization:"Bearer " + token}});
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { localStorage.removeItem("academic-tracker-token"); localStorage.removeItem("academic-tracker-user"); window.location.replace("login.html"); return; }
      if (!response.ok || !data.user) throw new Error(data.error || "Could not load your profile. Please try again.");
      paint(data.user);
      try { await loadSocialProfile(); }
      catch (error) { message(errorBox, "Your account loaded, but profile photo and study details could not be refreshed: " + error.message); }
    } catch (error) {
      message(errorBox, error instanceof TypeError ? "Could not connect to your account right now. Check your connection and try again." : error.message);
    }
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentUser) return;
    const name = $("profile-name").value.trim();
    if (name.length < 2) return message(errorBox, "Your display name must contain at least 2 characters.");
    saveButton.disabled = true;
    saveButton.textContent = "Saving…";
    try {
      const response = await fetch(API_BASE + "/api/auth/me", {
        method:"PATCH",
        headers:{"Content-Type":"application/json",Authorization:"Bearer " + token},
        body:JSON.stringify({name})
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { localStorage.removeItem("academic-tracker-token"); localStorage.removeItem("academic-tracker-user"); window.location.replace("login.html"); return; }
      if (!response.ok || !data.user) throw new Error(data.error || "Your profile could not be saved.");
      paint({ ...currentUser, ...data.user, socialProfile: currentUser.socialProfile });
      message(successBox, "Your display name has been updated.", true);
    } catch (error) {
      message(errorBox, error instanceof TypeError ? "Could not connect to the API. Your changes have not been saved." : error.message);
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save changes";
    }
  });
  const avatarInput = $("profile-avatar-file");
  const saveAvatarButton = $("save-profile-photo");
  const cancelAvatarButton = $("cancel-profile-photo");
  const avatarLabel = $("profile-avatar-upload");
  function clearAvatarPreview(restore = true) {
    pendingAvatarFile = null;
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    avatarPreviewUrl = "";
    saveAvatarButton.hidden = true;
    cancelAvatarButton.hidden = true;
    saveAvatarButton.disabled = false;
    saveAvatarButton.textContent = "Save photo";
    avatarLabel.textContent = "Choose photo";
    if (restore) renderAvatar(currentUser?.socialProfile?.avatarUrl, currentUser?.name || "Student");
  }
  avatarInput?.addEventListener("change", () => {
    const file = avatarInput.files?.[0];
    if (!file) return;
    avatarInput.value = "";
    if (!["image/jpeg","image/png","image/webp","image/avif"].includes(file.type.toLowerCase())) {
      clearAvatarPreview();
      message(errorBox, "Choose a JPG, PNG, WebP or AVIF image.");
      return;
    }
    if (file.size === 0 || file.size > 8 * 1024 * 1024) {
      clearAvatarPreview();
      message(errorBox, "Profile pictures must be larger than 0 bytes and no larger than 8 MB.");
      return;
    }
    clearAvatarPreview(false);
    pendingAvatarFile = file;
    avatarPreviewUrl = URL.createObjectURL(file);
    renderAvatar(avatarPreviewUrl, currentUser?.name);
    saveAvatarButton.hidden = false;
    cancelAvatarButton.hidden = false;
    avatarLabel.textContent = "Choose another";
    $("profile-photo-help").textContent = "Previewing your selected photo. Save it to update your account picture.";
  });
  cancelAvatarButton.addEventListener("click", () => {
    clearAvatarPreview();
    $("profile-photo-help").textContent = "Choose an image to preview it before saving. JPG, PNG, WebP or AVIF · 8 MB max.";
    avatarInput.value = "";
  });
  saveAvatarButton.addEventListener("click", async () => {
    const file = pendingAvatarFile;
    if (!file) return;
    saveAvatarButton.disabled = true;
    saveAvatarButton.textContent = "Uploading…";
    avatarLabel.textContent = "Uploading…";
    try {
      const signatureResponse = await fetch(API_BASE + "/api/community/media-upload-signature", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ resourceType: "image" })
      });
      const signature = await signatureResponse.json().catch(() => ({}));
      if (!signatureResponse.ok) throw new Error(signature.error || "Could not prepare image upload. Check that Cloudinary storage is configured on the API.");
      if (!signature.cloudName || !signature.apiKey || !signature.signature || !signature.timestamp || !signature.folder) throw new Error("Image storage is not configured correctly. Please contact the administrator.");
      const formData = new FormData();
      formData.append("file", file); formData.append("api_key", signature.apiKey);
      formData.append("timestamp", String(signature.timestamp)); formData.append("folder", signature.folder);
      formData.append("signature", signature.signature);
      const upload = await fetch("https://api.cloudinary.com/v1_1/" + encodeURIComponent(signature.cloudName) + "/image/upload", { method: "POST", body: formData });
      const result = await upload.json().catch(() => ({}));
      if (!upload.ok || !result.secure_url) throw new Error(result.error?.message || "Profile picture upload failed. Check your connection and image format.");
      const save = await fetch(API_BASE + "/api/community/profile/me", {
        method: "PATCH", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ avatarUrl: result.secure_url })
      });
      const saved = await save.json().catch(() => ({}));
      if (!save.ok || !saved.profile) throw new Error(saved.error || "Could not save your profile picture.");
      currentUser = { ...currentUser, socialProfile: saved.profile };
      clearAvatarPreview(false);
      paint(currentUser);
      $("profile-photo-help").textContent = "Your profile photo is saved and synced to your account.";
      message(successBox, "Profile picture updated.", true);
    } catch (error) {
      saveAvatarButton.disabled = false;
      saveAvatarButton.textContent = "Try upload again";
      avatarLabel.textContent = "Choose another";
      message(errorBox, error.message || "Profile picture upload failed.");
    }
  });
  window.addEventListener("beforeunload", () => { if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl); }, { once: true });
  $("profile-signout").addEventListener("click", () => {
    localStorage.removeItem("academic-tracker-token");
    localStorage.removeItem("academic-tracker-user");
    window.location.replace("index.html");
  });

  const deleteDialog = $("delete-account-dialog");
  const deleteForm = $("delete-account-form");
  const deleteSubmit = $("confirm-delete-account");
  const deleteError = $("delete-account-error");

  function clearLocalAccountData() {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("academic-tracker-") && key !== "academic-tracker-theme") {
        localStorage.removeItem(key);
      }
    }
    sessionStorage.clear();
  }

  function closeDeleteDialog() {
    deleteDialog.close();
    deleteForm.reset();
    deleteError.textContent = "";
    deleteError.classList.remove("show");
  }

  $("open-delete-account").addEventListener("click", () => {
    deleteDialog.showModal();
    $("delete-account-password").focus();
  });
  $("close-delete-account").addEventListener("click", closeDeleteDialog);
  $("cancel-delete-account").addEventListener("click", closeDeleteDialog);
  deleteDialog.addEventListener("click", event => {
    if (event.target === deleteDialog) closeDeleteDialog();
  });

  deleteForm.addEventListener("submit", async event => {
    event.preventDefault();
    const password = $("delete-account-password").value;
    const confirmation = $("delete-account-confirmation").value.trim();
    if (!password) {
      deleteError.textContent = "Enter your current password.";
      deleteError.classList.add("show");
      return;
    }
    if (confirmation !== "DELETE") {
      deleteError.textContent = "Type DELETE exactly to confirm.";
      deleteError.classList.add("show");
      return;
    }

    deleteSubmit.disabled = true;
    deleteSubmit.textContent = "Deleting account…";
    deleteError.classList.remove("show");
    try {
      const response = await fetch(API_BASE + "/api/account/me", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token
        },
        body: JSON.stringify({ password, confirmation })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401 && /session|log in|invalid/i.test(data.error || "")) {
        clearLocalAccountData();
        window.location.replace("login.html");
        return;
      }
      if (!response.ok || data.deleted !== true) {
        throw new Error(data.error || "Your account could not be deleted. Please try again.");
      }
      clearLocalAccountData();
      window.location.replace("index.html?account=deleted");
    } catch (error) {
      deleteError.textContent = error instanceof TypeError
        ? "Could not connect to the API. Your account has not been deleted."
        : error.message;
      deleteError.classList.add("show");
    } finally {
      deleteSubmit.disabled = false;
      deleteSubmit.textContent = "Permanently delete";
    }
  });
  loadProfile();
})();