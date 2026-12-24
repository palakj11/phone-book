// script.js - Frontend logic for the Contact Book app (with login auth)
// Uses the Fetch API to communicate with the Express backend.
// Key differences from Python:
// - This runs in the browser (client-side); Python backend code runs on the server.
// - fetch() is asynchronous and returns Promises; we use async/await for readability.
// - DOM manipulation has no direct Python equivalent in typical backend scripts.
// - Auth token is stored in localStorage (browser storage) and sent on each API request.

const TOKEN_KEY = 'contact_book_token';

// --- Auth elements ---
const authSection = document.getElementById('auth-section');
const appSection = document.getElementById('app-section');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginMessage = document.getElementById('login-message');
const registerMessage = document.getElementById('register-message');
const logoutBtn = document.getElementById('logout-btn');
const userDisplay = document.getElementById('user-display');
const tabButtons = document.querySelectorAll('.tab-btn');

// --- Contact elements ---
const form = document.getElementById('contact-form');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');
const formMessage = document.getElementById('form-message');
const contactsContainer = document.getElementById('contacts-container');
const emptyState = document.getElementById('empty-state');
const contactCount = document.getElementById('contact-count');

let currentUser = null;

// -----------------------------
// Helpers
// -----------------------------
function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function setMessage(el, text, type = 'error') {
  el.textContent = text;
  el.className = 'form-message' + (type === 'success' ? ' success' : '');
}

function clearMessages() {
  setMessage(loginMessage, '');
  setMessage(registerMessage, '');
  setMessage(formMessage, '');
}

// Build headers for API requests. Includes JSON content type and auth token when available.
function authHeaders(extra = {}) {
  const headers = { ...extra };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// Wrapper around fetch that handles JSON parsing and auth errors consistently.
async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    // Session is missing/expired. Clear local auth state so UI returns to login.
    clearToken();
    currentUser = null;
    showAuthView();
    throw new Error(data.error || 'Session expired. Please log in again.');
  }

  if (!response.ok) {
    throw new Error(data.error || 'Request failed.');
  }

  return data;
}

function showAuthView() {
  authSection.classList.remove('hidden');
  appSection.classList.add('hidden');
  userDisplay.textContent = '';
  contactsContainer.innerHTML = '';
  contactCount.textContent = '0';
  emptyState.classList.remove('visible');
}

function showAppView() {
  authSection.classList.add('hidden');
  appSection.classList.remove('hidden');
  if (currentUser) {
    userDisplay.textContent = `${currentUser.name} (${currentUser.email})`;
  }
}

function switchAuthTab(tabName) {
  tabButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  loginForm.classList.toggle('hidden', tabName !== 'login');
  registerForm.classList.toggle('hidden', tabName !== 'register');
  clearMessages();
}

// -----------------------------
// Auth
// -----------------------------
async function login(email, password) {
  return apiRequest('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

async function register(name, email, password) {
  return apiRequest('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
}

async function fetchCurrentUser() {
  const token = getToken();
  if (!token) return null;

  const response = await fetch('/auth/me', {
    headers: authHeaders(),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Invalid/expired token: clear it silently and show login.
    clearToken();
    return null;
  }
  return data.user;
}

async function logout() {
  try {
    // Tell the server to invalidate the token. If it fails, we still clear local state.
    await fetch('/auth/logout', {
      method: 'POST',
      headers: authHeaders(),
    });
  } catch (error) {
    console.warn('Logout request failed, clearing local session anyway.', error);
  } finally {
    clearToken();
    currentUser = null;
    showAuthView();
    setMessage(loginMessage, 'You have been logged out.', 'success');
  }
}

// -----------------------------
// Contacts
// -----------------------------
function renderContacts(contacts) {
  contactsContainer.innerHTML = '';
  contactCount.textContent = String(contacts.length);

  if (contacts.length === 0) {
    emptyState.classList.add('visible');
    return;
  }

  emptyState.classList.remove('visible');

  contacts.forEach((contact) => {
    const card = document.createElement('div');
    card.className = 'contact-card';

    const info = document.createElement('div');
    info.className = 'contact-info';

    const nameEl = document.createElement('h3');
    nameEl.className = 'contact-name';
    nameEl.textContent = contact.name;

    const emailEl = document.createElement('p');
    emailEl.className = 'contact-detail';
    emailEl.innerHTML = '<span class="label">Email:</span> ';
    const emailValue = document.createElement('span');
    emailValue.textContent = contact.email;
    emailEl.appendChild(emailValue);

    const phoneEl = document.createElement('p');
    phoneEl.className = 'contact-detail';
    phoneEl.innerHTML = '<span class="label">Phone:</span> ';
    const phoneValue = document.createElement('span');
    phoneValue.textContent = contact.phone;
    phoneEl.appendChild(phoneValue);

    info.appendChild(nameEl);
    info.appendChild(emailEl);
    info.appendChild(phoneEl);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-delete';
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteContact(contact.id));

    card.appendChild(info);
    card.appendChild(deleteBtn);
    contactsContainer.appendChild(card);
  });
}

async function loadContacts() {
  try {
    const contacts = await apiRequest('/contacts', {
      headers: authHeaders(),
    });
    renderContacts(contacts);
  } catch (error) {
    // If session expired, apiRequest already switched to auth view.
    if (getToken()) {
      setMessage(formMessage, 'Could not load contacts. Is the server running?');
    }
    console.error('Error loading contacts:', error);
  }
}

async function addContact(contactData) {
  return apiRequest('/contacts', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(contactData),
  });
}

async function deleteContact(id) {
  const confirmed = window.confirm('Delete this contact?');
  if (!confirmed) return;

  try {
    await apiRequest(`/contacts/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    setMessage(formMessage, 'Contact deleted.', 'success');
    await loadContacts();
  } catch (error) {
    setMessage(formMessage, error.message);
    console.error('Error deleting contact:', error);
  }
}

// -----------------------------
// Event handlers
// -----------------------------
tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => switchAuthTab(btn.dataset.tab));
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage(loginMessage, '');

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email || !password) {
    setMessage(loginMessage, 'Please enter your email and password.');
    return;
  }

  try {
    const data = await login(email, password);
    setToken(data.token);
    currentUser = data.user;
    loginForm.reset();
    showAppView();
    setMessage(formMessage, `Welcome, ${currentUser.name}!`, 'success');
    await loadContacts();
  } catch (error) {
    setMessage(loginMessage, error.message);
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage(registerMessage, '');

  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;

  if (!name || !email || !password) {
    setMessage(registerMessage, 'Please fill in all fields.');
    return;
  }
  if (password.length < 6) {
    setMessage(registerMessage, 'Password must be at least 6 characters long.');
    return;
  }

  try {
    const data = await register(name, email, password);
    setToken(data.token);
    currentUser = data.user;
    registerForm.reset();
    showAppView();
    setMessage(formMessage, 'Account created. You are now logged in.', 'success');
    await loadContacts();
  } catch (error) {
    setMessage(registerMessage, error.message);
  }
});

logoutBtn.addEventListener('click', async () => {
  await logout();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  setMessage(formMessage, '');

  const contactData = {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    phone: phoneInput.value.trim(),
  };

  if (!contactData.name || !contactData.email || !contactData.phone) {
    setMessage(formMessage, 'Please fill in all fields.');
    return;
  }

  try {
    await addContact(contactData);
    form.reset();
    setMessage(formMessage, 'Contact added successfully!', 'success');
    await loadContacts();
  } catch (error) {
    setMessage(formMessage, error.message);
    console.error('Error adding contact:', error);
  }
});

// -----------------------------
// Initial load: restore session if token exists
// -----------------------------
async function init() {
  const user = await fetchCurrentUser();
  if (user) {
    currentUser = user;
    showAppView();
    await loadContacts();
  } else {
    showAuthView();
  }
}

init();
