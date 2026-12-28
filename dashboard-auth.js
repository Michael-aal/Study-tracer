(() => {
  const readToken = () => { try { return localStorage.getItem('academic-tracker-token') || ''; } catch { return ''; } };
  const clearSession = () => {
    try { localStorage.removeItem('academic-tracker-token'); localStorage.removeItem('academic-tracker-user'); } catch {}
    window.location.replace('login.html');
  };
  const token = readToken();
  if (!token) { window.AT_DASHBOARD_AUTH_READY = Promise.resolve({ authorized: false }); window.location.replace('login.html'); return; }
  let cachedUser = null;
  try {
    cachedUser = JSON.parse(localStorage.getItem('academic-tracker-user') || 'null');
    const title = document.getElementById('page-title');
    if (title && cachedUser?.name) title.textContent = 'Welcome, ' + cachedUser.name.split(/\s+/)[0];
  } catch {}
  const supportLink = document.getElementById('support-link');
  const applyRole = (user) => {
    if (!supportLink || !user) return;
    supportLink.href = user.isAdmin ? 'admin-support.html' : 'support.html';
    supportLink.textContent = user.isAdmin ? 'Admin messages' : 'Messages';
  };
  applyRole(cachedUser);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  window.AT_DASHBOARD_AUTH_READY = fetch((window.AT_API_BASE || 'https://academic-tracker-0b2q.onrender.com').replace(/\/$/, '') + '/api/auth/me', {
    headers: { Authorization: 'Bearer ' + token },
    signal: controller.signal
  }).then(async response => {
    if (response.status === 401) { clearSession(); return { authorized: false }; }
    if (!response.ok) throw new Error('The account service could not verify your session.');
    const data = await response.json().catch(() => ({}));
    if (!data.user) { clearSession(); return { authorized: false }; }
    try { localStorage.setItem('academic-tracker-user', JSON.stringify(data.user)); } catch {}
    applyRole(data.user);
    return { authorized: true, user: data.user };
  }).catch(error => {
    const app = document.getElementById('app');
    if (app && readToken()) {
      const notice = document.createElement('section');
      notice.className = 'dashboard-load-error';
      notice.setAttribute('role', 'alert');
      const heading = document.createElement('h2');
      heading.textContent = 'We could not verify your session.';
      const message = document.createElement('p');
      message.textContent = error.name === 'AbortError'
        ? 'The account service did not respond in time. Check your connection and try again.'
        : 'The account service is temporarily unavailable. Check your connection and try again.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'button primary';
      retry.textContent = 'Try again';
      retry.addEventListener('click', () => window.location.reload());
      notice.append(heading, message, retry);
      app.replaceChildren(notice);
    }
    console.warn('Dashboard session verification failed', error);
    return { authorized: false, unavailable: true };
  }).finally(() => clearTimeout(timeout));
  document.getElementById('logout-button')?.addEventListener('click', () => {
    try { localStorage.removeItem('academic-tracker-token'); localStorage.removeItem('academic-tracker-user'); } catch {}
    window.location.replace('index.html');
  });
})();
