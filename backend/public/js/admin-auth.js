function redirectToLogin() {
  const current = `${location.pathname}${location.search}`;
  const from = encodeURIComponent(current);
  location.href = `/admin/login.html?from=${from}`;
}

function ensureAdminAuth() {
  return true;
}

function getAuthHeaders(extraHeaders = {}) {
  return { ...extraHeaders };
}

async function authFetch(url, options = {}) {
  const { headers = {}, ...rest } = options;
  const response = await fetch(url, {
    ...rest,
    headers: getAuthHeaders(headers),
    credentials: 'same-origin'
  });

  if (response.status === 401) {
    redirectToLogin();
  }

  return response;
}

async function logoutAdmin() {
  try {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
  } catch (error) {
    // Ignore network errors during logout.
  } finally {
    redirectToLogin();
  }
}

function bindAdminLogout() {
  const btn = document.getElementById('adminLogoutBtn');
  if (!btn) return;
  btn.addEventListener('click', (event) => {
    event.preventDefault();
    logoutAdmin();
  });
}
