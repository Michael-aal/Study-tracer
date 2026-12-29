(() => {
  const API_BASE = (window.AT_API_BASE || 'https://academic-tracker-0b2q.onrender.com').replace(/\/$/, '');
  const SESSION_KEY = 'academic-tracker-token';
  const readToken = () => { try { return localStorage.getItem(SESSION_KEY) || ''; } catch { return ''; } };
  const clearSession = () => {
    try { localStorage.removeItem(SESSION_KEY); localStorage.removeItem('academic-tracker-user'); } catch {}
    window.location.replace('login.html');
  };
  const token = readToken();
  if (!token) {
    window.AT_DASHBOARD_AUTH_READY = Promise.resolve({ authorized: false });
    window.location.replace('login.html');
    return;
  }

  const supportLink = document.getElementById('support-link');
  const applyRole = (user) => {
    if (!supportLink || !user) return;
    supportLink.href = user.isAdmin ? 'admin-support.html' : 'support.html';
    supportLink.textContent = user.isAdmin ? 'Admin messages' : 'Messages';
  };
  try {
    const cachedUser = JSON.parse(localStorage.getItem('academic-tracker-user') || 'null');
    const title = document.getElementById('page-title');
    if (title && cachedUser?.name) title.textContent = 'Welcome, ' + cachedUser.name.split(/\s+/)[0];
    applyRole(cachedUser);
  } catch {}

  let failureNotice = null;
  let checking = false;
  function showFailure(titleText, messageText) {
    let app = document.getElementById('app');
    if (!app) return null;
    if (!failureNotice) {
      failureNotice = document.createElement('section');
      failureNotice.className = 'dashboard-load-error';
      failureNotice.setAttribute('role', 'alert');
      const heading = document.createElement('h2');
      heading.dataset.authHeading = '';
      const message = document.createElement('p');
      message.dataset.authMessage = '';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'button primary';
      retry.dataset.authRetry = '';
      retry.textContent = 'Try again';
      retry.addEventListener('click', retryVerification);
      failureNotice.append(heading, message, retry);
      app.replaceChildren(failureNotice);
    }
    if (failureNotice.parentNode !== app) app.replaceChildren(failureNotice);
    failureNotice.querySelector('[data-auth-heading]').textContent = titleText;
    failureNotice.querySelector('[data-auth-message]').textContent = messageText;
    const retry = failureNotice.querySelector('[data-auth-retry]');
    retry.hidden = titleText === 'Your account cannot access this page.';
    retry.disabled = checking;
    return failureNotice;
  }

  async function verifySession() {
    if (checking) return { authorized: false, unavailable: true };
    checking = true;
    showFailure('Checking your session…', 'Contacting the account service. If it has been idle, it may need a little time to start.');
    const button = failureNotice?.querySelector('[data-auth-retry]');
    if (button) { button.disabled = true; button.textContent = 'Checking…'; }
    const controller = new AbortController();
    // Render free instances can take about a minute to wake after idling.
    const timeout = setTimeout(() => controller.abort(), 75000);
    try {
      const response = await fetch(API_BASE + '/api/auth/me', {
        headers: { Accept: 'application/json', Authorization: 'Bearer ' + token },
        cache: 'no-store',
        signal: controller.signal
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        clearSession();
        return { authorized: false, expired: true };
      }
      if (response.status === 403) {
        const message = data.error || 'Your account does not have access to this page.';
        showFailure('Your account cannot access this page.', message);
        return { authorized: false, forbidden: true };
      }
      if (!response.ok) {
        const message = response.status >= 500
          ? 'The account service is having trouble. ' + (data.error || 'Please try again shortly.')
          : data.error || 'The account service could not verify your session.';
        showFailure('We could not verify your session.', message);
        return { authorized: false, unavailable: response.status >= 500 };
      }
      if (!data.user) {
        showFailure('We could not verify your session.', 'The account service returned an incomplete response. Please try again.');
        return { authorized: false, unavailable: true };
      }
      try { localStorage.setItem('academic-tracker-user', JSON.stringify(data.user)); } catch {}
      applyRole(data.user);
      failureNotice?.remove();
      failureNotice = null;
      return { authorized: true, user: data.user };
    } catch (error) {
      if (error.name === 'AbortError') {
        showFailure('The account service is taking longer than expected.', 'It may still be starting. Check your connection and try verification again.');
      } else {
        showFailure('We could not reach the account service.', 'Check your connection and try verification again. Your session has not been cleared.');
      }
      console.warn('Dashboard session verification failed', error.name || 'Error');
      return { authorized: false, unavailable: true };
    } finally {
      clearTimeout(timeout);
      checking = false;
      const retry = failureNotice?.querySelector('[data-auth-retry]');
      if (retry) { retry.disabled = false; retry.textContent = 'Try again'; }
    }
  }

  async function retryVerification() {
    window.AT_DASHBOARD_AUTH_READY = verifySession();
    const result = await window.AT_DASHBOARD_AUTH_READY;
    if (result.authorized && typeof window.AT_DASHBOARD_RETRY === 'function') {
      window.AT_DASHBOARD_RETRY();
    }
  }

  window.AT_DASHBOARD_AUTH_READY = verifySession();
  document.getElementById('logout-button')?.addEventListener('click', async (event) => {
    const button = event.currentTarget;
    if (button) button.disabled = true;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        await fetch(API_BASE + '/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token },
          cache: 'no-store',
          signal: controller.signal
        });
      } finally { clearTimeout(timeout); }
    } catch (error) {
      console.warn('Server-side sign-out could not be confirmed', error.name || 'Error');
    } finally {
      try { localStorage.removeItem(SESSION_KEY); localStorage.removeItem('academic-tracker-user'); } catch {}
      window.location.replace('index.html');
    }
  });
})();
