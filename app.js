(function () {
  const tabButtons = Array.from(document.querySelectorAll('.tab-button'));
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const toastEl = document.getElementById('toast');

  function showToast(message, type = 'info') {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.className = type === 'error' ? 'show error' : 'show';
    setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // Tabs
  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  function switchTab(tab) {
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    const isLogin = tab === 'login';
    loginForm.hidden = !isLogin;
    signupForm.hidden = isLogin;
    (isLogin ? loginForm : signupForm).focus();
  }

  // Password visibility toggles
  Array.from(document.querySelectorAll('.input-toggle')).forEach((toggleButton) => {
    toggleButton.addEventListener('click', () => {
      const targetId = toggleButton.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      const showing = input.getAttribute('type') === 'text';
      input.setAttribute('type', showing ? 'password' : 'text');
      toggleButton.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
  });

  // Strength meter
  const signupPassword = document.getElementById('signup-password');
  const strengthBar = document.getElementById('password-strength-bar');
  if (signupPassword && strengthBar) {
    signupPassword.addEventListener('input', () => {
      const score = calculatePasswordStrength(signupPassword.value);
      strengthBar.style.width = `${Math.min(100, score)}%`;
    });
  }

  function calculatePasswordStrength(password) {
    let score = 0;
    if (!password) return score;
    const lengthScore = Math.min(40, password.length * 4);
    const varietyScore = [/[a-z]/, /[A-Z]/, /\d/, /[^\w\s]/].reduce((acc, r) => acc + (r.test(password) ? 15 : 0), 0);
    const bonus = password.length >= 12 ? 15 : 0;
    score = lengthScore + varietyScore + bonus;
    return Math.min(score, 100);
  }

  // Demo auth store (localStorage)
  const STORE_KEY = 'demoAuthUsersV1';

  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(password + ':' + salt);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const bytes = Array.from(new Uint8Array(digest));
    return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function setUsers(users) {
    localStorage.setItem(STORE_KEY, JSON.stringify(users));
  }

  function setError(id, message) {
    const el = document.getElementById(id);
    if (el) el.textContent = message || '';
  }

  function validateEmail(email) {
    return /.+@.+\..+/.test(email);
  }

  // Login
  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setError('login-email-error', '');
    setError('login-password-error', '');

    const formData = new FormData(loginForm);
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const password = String(formData.get('password') || '');

    if (!validateEmail(email)) {
      setError('login-email-error', 'Enter a valid email.');
      return;
    }
    if (password.length < 6) {
      setError('login-password-error', 'Enter your password.');
      return;
    }

    const users = getUsers();
    const user = users[email];
    if (!user) {
      showToast('Account not found. Please sign up.', 'error');
      switchTab('signup');
      return;
    }
    const passwordHash = await hashPassword(password, user.salt);
    if (passwordHash !== user.passwordHash) {
      setError('login-password-error', 'Incorrect password.');
      return;
    }

    showToast(`Welcome back, ${user.name || 'friend'}!`);
    // Simple demo session
    sessionStorage.setItem('demoSessionUser', email);
    // Optionally redirect:
    // window.location.href = '/dashboard.html';
  });

  // Sign up
  signupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    setError('signup-name-error', '');
    setError('signup-email-error', '');
    setError('signup-password-error', '');
    setError('signup-confirm-error', '');

    const formData = new FormData(signupForm);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const password = String(formData.get('password') || '');
    const confirm = String(formData.get('confirm') || '');
    const termsAccepted = document.getElementById('signup-terms').checked;

    if (!name) {
      setError('signup-name-error', 'Please enter your name.');
      return;
    }
    if (!validateEmail(email)) {
      setError('signup-email-error', 'Enter a valid email.');
      return;
    }
    if (password.length < 8) {
      setError('signup-password-error', 'Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('signup-confirm-error', 'Passwords do not match.');
      return;
    }
    if (!termsAccepted) {
      showToast('Please accept the terms to continue.', 'error');
      return;
    }

    const users = getUsers();
    if (users[email]) {
      setError('signup-email-error', 'An account with this email already exists.');
      switchTab('login');
      return;
    }

    const salt = crypto.getRandomValues(new Uint32Array(1))[0].toString(16);
    const passwordHash = await hashPassword(password, salt);
    users[email] = { name, email, salt, passwordHash, createdAt: new Date().toISOString() };
    setUsers(users);

    showToast('Account created. You can now log in.');
    switchTab('login');
    // Autofill login form for convenience
    document.getElementById('login-email').value = email;
    document.getElementById('login-password').value = '';
  });

  // Default focus
  loginForm?.querySelector('input')?.focus();
})();