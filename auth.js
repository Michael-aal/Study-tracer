(() => {
  const API_BASE = (window.AT_API_BASE || (["localhost", "127.0.0.1"].includes(window.location.hostname) ? window.location.origin : "https://academic-tracker-0b2q.onrender.com")).replace(/\/$/, '');
  const form = document.getElementById('auth-form');
  if (!form) return;
  const mode = document.body.dataset.mode;
  const errorBox = document.getElementById('form-error');
  const successBox = document.getElementById('form-success');
  const submit = document.getElementById('submit-button');
  const password = document.getElementById('password');
  const toggle = document.getElementById('toggle-password');
  const confirm = document.getElementById('confirm-password');
  const trackInputs = [...document.querySelectorAll('input[name="educationTrack"]')];
  const higherFields = document.getElementById('higher-fields');
  const secondaryFields = document.getElementById('secondary-fields');
  const institutionName = document.getElementById('institution-name');
  const secondaryDepartment = document.getElementById('secondary-department');
  const secondaryDepartmentOther = document.getElementById('secondary-department-other');
  const secondaryDepartmentOtherField = document.getElementById('secondary-department-other-field');
  const higherDepartment = document.getElementById('higher-department');
  const higherDepartmentOther = document.getElementById('higher-department-other');
  const higherDepartmentOtherField = document.getElementById('higher-department-other-field');
  const studyLevel = document.getElementById('study-level');
  const safeReturnTo = (() => {
    try {
      const raw = new URLSearchParams(window.location.search).get('returnTo');
      if (!raw) return '';
      const target = new URL(raw, window.location.origin);
      if (target.origin !== window.location.origin || target.pathname.split('/').pop() !== 'challenge.html') return '';
      const invite = target.searchParams.get('invite') || '';
      if (!/^[A-F0-9]{16}$/i.test(invite)) return '';
      return 'challenge.html?invite=' + encodeURIComponent(invite);
    } catch { return ''; }
  })();
  if (safeReturnTo) {
    document.querySelectorAll('a[href="login.html"], a[href="register.html"]').forEach(link => {
      const file = link.getAttribute('href');
      link.href = file + '?returnTo=' + encodeURIComponent(safeReturnTo);
    });
  }
  const showMessage = (box, message) => { errorBox.classList.remove('show'); successBox.classList.remove('show'); box.textContent = message; box.classList.add('show'); };
  const selectedTrack = () => trackInputs.find(input => input.checked)?.value || 'SECONDARY';
  const syncDepartmentOther = () => {
    const higher = selectedTrack() === 'HIGHER';
    const input = higher ? higherDepartment : secondaryDepartment;
    const other = higher ? higherDepartmentOther : secondaryDepartmentOther;
    const field = higher ? higherDepartmentOtherField : secondaryDepartmentOtherField;
    const show = String(input?.value || '').trim().toLowerCase() === 'other';
    if (field) field.hidden = !show;
    if (other) other.required = show;
  };
  const syncTrackFields = () => {
    const higher = selectedTrack() === 'HIGHER';
    if (higherFields) higherFields.hidden = !higher;
    if (secondaryFields) secondaryFields.hidden = higher;
    [institutionName, higherDepartment, studyLevel].forEach(input => { if (input) input.required = higher; });
    if (secondaryDepartment) secondaryDepartment.required = !higher;
    syncDepartmentOther();
  };
  [secondaryDepartment, higherDepartment].forEach(input => input?.addEventListener('input', syncDepartmentOther));
  trackInputs.forEach(input => input.addEventListener('change', syncTrackFields));
  syncTrackFields();
  toggle?.addEventListener('click', () => {
    const visible = password.type === 'password'; password.type = visible ? 'text' : 'password';
    if (confirm) confirm.type = visible ? 'text' : 'password';
    toggle.textContent = visible ? 'Hide' : 'Show';
  });
  const adminToggle = document.getElementById('admin-setup-toggle');
  const adminFields = document.getElementById('admin-setup-fields');
  const adminPin = document.getElementById('admin-setup-pin');
  const adminSetupSection = document.querySelector('.admin-setup-option');
  const sendAdminPin = document.getElementById('send-admin-pin');
  const adminPinStatus = document.getElementById('admin-pin-status');
  let adminPinSent = false;

  if (mode === 'register' && adminSetupSection) {
    adminSetupSection.hidden = true;
    fetch(API_BASE + '/api/auth/admin/bootstrap-status', {
      method: 'GET', headers: { 'Accept': 'application/json' }, cache: 'no-store'
    }).then(async response => {
      if (!response.ok) return;
      const status = await response.json().catch(() => ({}));
      if (status.available === true) adminSetupSection.hidden = false;
    }).catch(() => {});
  }

  adminToggle?.addEventListener('change', () => {
    if (adminFields) adminFields.hidden = !adminToggle.checked;
    if (adminPin) adminPin.required = adminToggle.checked;
    adminPinSent = false;
    if (adminPinStatus) adminPinStatus.textContent = '';
  });

  sendAdminPin?.addEventListener('click', async () => {
    const email = document.getElementById('email').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return showMessage(errorBox, 'Enter the configured administrator email first.');
    }
    sendAdminPin.disabled = true;
    sendAdminPin.textContent = 'Sending PIN…';
    adminPinSent = false;
    try {
      const response = await fetch(API_BASE + '/api/auth/admin/send-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok !== true) throw new Error(data.error || 'Could not send the administrator PIN.');
      adminPinSent = true;
      if (adminPinStatus) adminPinStatus.textContent = data.message || 'PIN sent. Check your inbox.';
      if (adminPin) adminPin.focus();
      showMessage(successBox, data.message || 'PIN sent. Check your administrator email.');
    } catch (error) {
      showMessage(errorBox, error instanceof TypeError ? 'Could not reach the API. Check your connection.' : error.message);
    } finally {
      sendAdminPin.disabled = false;
      sendAdminPin.textContent = 'Resend one-time PIN';
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault(); errorBox.classList.remove('show'); successBox.classList.remove('show');
    const name = document.getElementById('name')?.value.trim();
    const email = document.getElementById('email').value.trim().toLowerCase();
    const pass = password.value;
    const adminSetup = mode === 'register' && adminToggle?.checked === true;
    const higher = mode === 'register' && selectedTrack() === 'HIGHER';
    if (mode === 'register' && pass !== confirm.value) return showMessage(errorBox, 'Your passwords do not match.');
    if (mode === 'register' && pass.length < 10) return showMessage(errorBox, 'Use at least 10 characters for your password.');
    const departmentInput = higher ? higherDepartment : secondaryDepartment;
    const departmentOther = higher ? higherDepartmentOther : secondaryDepartmentOther;
    const department = String(departmentInput?.value || '').trim().toLowerCase() === 'other'
      ? String(departmentOther?.value || '').trim()
      : String(departmentInput?.value || '').trim();
    if (mode === 'register' && !department) return showMessage(errorBox, 'Choose your department or academic track.');
    if (higher && (!institutionName.value.trim() || !studyLevel.value)) return showMessage(errorBox, 'Enter your institution, department or course, and current level.');
    if (adminSetup && (!adminPinSent || !/^\d{6}$/.test(adminPin?.value.trim() || ''))) return showMessage(errorBox, 'Request a PIN and enter the 6-digit code sent to your administrator email.');
    const body = mode === 'register' ? { name, email, password: pass, educationTrack: selectedTrack(), institutionName: institutionName?.value.trim(), department, studyLevel: studyLevel?.value, referralCode: (() => { try { return sessionStorage.getItem("academic-tracker-referral") || new URLSearchParams(location.search).get("ref") || ""; } catch (_) { return ""; } })() } : { email, password: pass };
    submit.disabled = true; submit.textContent = adminSetup ? 'Verifying PIN and creating administrator…' : mode === 'register' ? 'Creating your account…' : 'Signing you in…';
    try {
      let response;
      let data;
      if (adminSetup) {
        response = await fetch(API_BASE + '/api/auth/admin/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password: pass, pin: adminPin.value.trim() })
        });
        data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok || !data.user || !data.token) throw new Error(data.error || 'Administrator setup could not be completed.');
      } else {
        response = await fetch(API_BASE + '/api/auth/' + (mode === 'register' ? 'register' : 'login'), {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        data = await response.json().catch(() => ({}));
      }
      if (!response.ok) throw new Error(data.error || (adminSetup ? 'Administrator was set up, but sign-in could not be completed.' : 'We could not complete that request. Please try again.'));
      if (!data.token || !data.user) throw new Error('The server response was incomplete. Please try again.');
      localStorage.setItem('academic-tracker-token', data.token);
      localStorage.setItem('academic-tracker-user', JSON.stringify(data.user));
      try { sessionStorage.removeItem('academic-tracker-referral'); } catch (_) {}
      password.value = '';
      if (confirm) confirm.value = '';
      if (adminPin) adminPin.value = '';
      showMessage(successBox, adminSetup ? 'Administrator created. Opening the admin dashboard…' : mode === 'register' ? 'Account created. Opening your study space…' : 'Welcome back. Opening your study space…');
      const role = String(data.user.role || '').trim().toUpperCase();
      const isAdmin = ['ADMIN', 'DEVELOPER', 'DEV'].includes(role) || data.user.isAdmin === true;
      const destination = isAdmin ? 'admin-dashboard.html' : String(data.user.educationTrack || 'SECONDARY').toUpperCase() === 'HIGHER' ? 'university-dashboard.html' : 'dashboard.html';
      window.location.replace(safeReturnTo || destination);
    } catch (error) {
      const message = error instanceof TypeError ? 'Could not reach the API. Check your connection and confirm the Render API allows this website in its CORS settings.' : error.message;
      showMessage(errorBox, message);
    } finally {
      submit.disabled = false;
      submit.textContent = mode === 'register' ? 'Create my account →' : 'Log in to my tracker →';
    }
  });
})();