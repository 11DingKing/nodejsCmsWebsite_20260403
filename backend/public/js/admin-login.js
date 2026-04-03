document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');
  const errorEl = document.getElementById('loginError');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorEl.style.display = 'none';

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ username, password })
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || '登录失败');
      }

      redirectAfterLogin();
    } catch (error) {
      errorEl.textContent = error.message || '登录失败';
      errorEl.style.display = 'block';
    }
  });
});

function redirectAfterLogin() {
  const params = new URLSearchParams(location.search);
  const from = params.get('from');
  if (from && from.startsWith('/admin')) {
    location.href = from;
  } else {
    location.href = '/admin';
  }
}
