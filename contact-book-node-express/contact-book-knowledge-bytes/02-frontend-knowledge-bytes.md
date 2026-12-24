# Frontend Knowledge Bytes — `index.html`, `script.js`, and `style.css`

Assumed background: you know basic JavaScript but are new to browser DOM programming and the Fetch API.

---

### Byte 20: HTML defines the page structure
**Builds on:** Backend Byte 3

**In plain terms:** HTML describes what elements exist on the page. JavaScript later finds these elements and changes what the user sees.

**The code:**
```html
<section id="auth-section">
  <!-- login and registration forms -->
</section>

<section id="app-section" class="hidden">
  <!-- contact form and contact list -->
</section>

<script src="script.js"></script>
```

**What's happening:** The page has separate authentication and contact-app sections. The `hidden` class initially hides the app section. The script file is loaded so it can attach event listeners and make API calls.

**Why it matters:** Keeping the page structure in HTML and behavior in JavaScript makes the frontend easier to understand and maintain.

---

### Byte 21: Login and registration forms collect user input
**Builds on:** Byte 20

**In plain terms:** The HTML contains two forms: one for existing users and one for new users. Each input has an ID so JavaScript can read its value.

**The code:**
```html
<form id="login-form">
  <input type="email" id="login-email" required />
  <input type="password" id="login-password" required />
  <button type="submit">Log In</button>
</form>

<form id="register-form" class="hidden">
  <input type="text" id="register-name" required />
  <input type="email" id="register-email" required />
  <input type="password" id="register-password" required />
  <button type="submit">Create Account</button>
</form>
```

**What's happening:** The browser groups inputs inside forms. When the submit button is activated, JavaScript listens for the form's `submit` event and sends the values to Express.

**Why it matters:** Forms provide a familiar interface and a single event to handle submission. Server-side validation is still required because browser checks can be bypassed.

---

### Byte 22: JavaScript connects to HTML through the DOM
**Builds on:** Byte 20

**In plain terms:** The DOM (Document Object Model) is the browser's live, programmable representation of the HTML page. JavaScript uses it to find elements and update the interface.

**The code:**
```js
const loginForm = document.getElementById('login-form');
const contactsContainer = document.getElementById('contacts-container');
const logoutBtn = document.getElementById('logout-btn');
let currentUser = null;
```

**What's happening:** `getElementById()` returns a reference to an HTML element. `currentUser` holds the profile of the user currently shown in the browser.

**Why it matters:** Without DOM references, the script could not read form values, listen for clicks, or render contact cards.

---

### Byte 23: localStorage remembers the token in the browser
**Builds on:** Backend Bytes 7 and 13

**In plain terms:** The backend returns a session token after login. The frontend saves it so it can send it again when the user loads contacts or refreshes the page.

**The code:**
```js
const TOKEN_KEY = 'contact_book_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}
```

**What's happening:** `localStorage` is browser storage that survives page refreshes. These helper functions centralize reading, saving, and removing the token.

**Why it matters:** The browser can restore a session after refresh. Important security note: JavaScript-accessible storage can be read by injected scripts, so HTTP-only cookies are generally safer for production sessions.

---

### Byte 24: Build the Authorization header
**Builds on:** Frontend Byte 23 and Backend Byte 9

**In plain terms:** Protected backend routes expect the session token in the request's `Authorization` header. This helper adds it when a token exists.

**The code:**
```js
function authHeaders(extra = {}) {
  const headers = { ...extra };
  const token = getToken();

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
}
```

**What's happening:** The spread syntax copies any headers supplied by the caller. The function then adds `Authorization: Bearer <token>` if the browser has a token.

**Why it matters:** Every protected API call can use the same helper instead of rebuilding the authentication header manually.

---

### Byte 25: A shared fetch wrapper handles API errors
**Builds on:** Frontend Bytes 23–24 and Backend Byte 10

**In plain terms:** Several frontend actions call the server. A shared wrapper makes those calls easier to handle consistently, especially when the server says the session is invalid.

**The code:**
```js
async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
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
```

**What's happening:** `fetch()` sends the HTTP request and returns a Promise. `await` waits for the response. The wrapper parses JSON, handles `401 Unauthorized` by clearing local login state, and throws an error for other unsuccessful HTTP responses.

**Why it matters:** Without a common wrapper, every API call would need to repeat response parsing and error handling. A `401` also returns the user to the login screen.

---

### Byte 26: Switch between login and app views
**Builds on:** Frontend Bytes 20 and 22

**In plain terms:** The interface should show login/register forms when logged out and show contacts when logged in.

**The code:**
```js
function showAuthView() {
  authSection.classList.remove('hidden');
  appSection.classList.add('hidden');
}

function showAppView() {
  authSection.classList.add('hidden');
  appSection.classList.remove('hidden');
}
```

**What's happening:** `classList.add()` and `classList.remove()` change CSS classes on the elements. The `.hidden` CSS class controls whether a section is displayed.

**Why it matters:** One page can represent both logged-out and logged-in states without navigating to separate HTML pages.

---

### Byte 27: Login and registration functions send JSON
**Builds on:** Frontend Bytes 24–25 and Backend Bytes 12–13

**In plain terms:** These functions package form values into JSON and send them to the matching authentication endpoint.

**The code:**
```js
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
```

**What's happening:** `method: 'POST'` tells the server this request submits data. The content type says the body is JSON. `JSON.stringify()` converts a JavaScript object into JSON text for transmission.

**Why it matters:** This is the bridge between browser forms and Express authentication routes.

---

### Byte 28: Restore a session after refresh
**Builds on:** Frontend Bytes 23–27 and Backend Byte 14

**In plain terms:** A saved token alone does not prove the session is still valid. The frontend asks the backend to verify it and return the current user.

**The code:**
```js
async function fetchCurrentUser() {
  const token = getToken();
  if (!token) return null;

  const response = await fetch('/auth/me', {
    headers: authHeaders(),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    clearToken();
    return null;
  }

  return data.user;
}
```

**What's happening:** If no token exists, there is no session to restore. If one exists, the function calls `/auth/me`. An unsuccessful response clears the stale token; a successful response returns the user profile.

**Why it matters:** This keeps the browser UI aligned with the server's actual session state.

---

### Byte 29: Logout clears both server and browser session state
**Builds on:** Frontend Byte 23 and Backend Byte 15

**In plain terms:** Logout asks the server to invalidate the token, then removes the token from the browser and switches back to the login view.

**The code:**
```js
async function logout() {
  try {
    await fetch('/auth/logout', {
      method: 'POST',
      headers: authHeaders(),
    });
  } finally {
    clearToken();
    currentUser = null;
    showAuthView();
  }
}
```

**What's happening:** The `try` attempts the server request. The `finally` block runs whether the request succeeds or fails, ensuring the browser clears its local state.

**Why it matters:** The server-side invalidation prevents reuse of the old token; local cleanup removes it from the current browser.

---

### Byte 30: Render contact data into the page
**Builds on:** Frontend Bytes 20 and 22

**In plain terms:** The backend returns an array of contact objects. The frontend turns each object into visible HTML elements.

**The code:**
```js
function renderContacts(contacts) {
  contactsContainer.innerHTML = '';

  contacts.forEach((contact) => {
    const card = document.createElement('div');
    card.className = 'contact-card';

    const nameEl = document.createElement('h3');
    nameEl.textContent = contact.name;

    card.appendChild(nameEl);
    contactsContainer.appendChild(card);
  });
}
```

**What's happening:** The container is cleared first to avoid duplicating old cards. `forEach()` visits each contact. `createElement()` creates DOM nodes, and `appendChild()` places them into the page. The actual project also adds email, phone, and a delete button.

**Why it matters:** The list is generated from live API data rather than being hard-coded into HTML. Using `textContent` for user-provided values avoids interpreting those values as HTML.

---

### Byte 31: Load contacts from the backend
**Builds on:** Frontend Bytes 24–25 and Backend Byte 16

**In plain terms:** After login, the browser requests the current user's contacts and passes the token so Express can identify the owner.

**The code:**
```js
async function loadContacts() {
  const contacts = await apiRequest('/contacts', {
    headers: authHeaders(),
  });

  renderContacts(contacts);
}
```

**What's happening:** The function makes a GET request, includes the authorization header, waits for the JSON array, and passes it to the rendering function.

**Why it matters:** This separates data retrieval from UI rendering. The same load function can run after login, after adding a contact, or after deleting one.

---

### Byte 32: Add a contact from the browser
**Builds on:** Frontend Bytes 24–25 and Backend Byte 17

**In plain terms:** The frontend sends the form values to the POST endpoint. After success, the page reloads the list so the new contact appears.

**The code:**
```js
async function addContact(contactData) {
  return apiRequest('/contacts', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(contactData),
  });
}
```

**What's happening:** The helper sends JSON and includes the user's token. The form event handler builds `contactData` from the three input fields, checks they are not empty, calls this helper, resets the form, and reloads the contacts.

**Why it matters:** The browser does not directly edit the server's array. It asks the backend to create the record, keeping the backend as the source of truth.

---

### Byte 33: Delete a contact from the browser
**Builds on:** Frontend Bytes 24–25 and Backend Byte 18

**In plain terms:** Clicking a contact's Delete button asks the user to confirm, sends a DELETE request, and refreshes the list after success.

**The code:**
```js
async function deleteContact(id) {
  const confirmed = window.confirm('Delete this contact?');
  if (!confirmed) return;

  await apiRequest(`/contacts/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });

  await loadContacts();
}
```

**What's happening:** The contact ID is inserted into the URL path. The request includes the token. If the user cancels, the function exits without making a request.

**Why it matters:** Confirmation reduces accidental deletion. The backend still checks ownership; hiding a delete button or confirming in the browser is not a security boundary.

---

### Byte 34: Event listeners connect user actions to functions
**Builds on:** Frontend Bytes 21, 27, 30, 32, and 33

**In plain terms:** Event listeners tell JavaScript what to do when someone submits a form or clicks a button.

**The code:**
```js
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  const data = await login(email, password);
  setToken(data.token);
  currentUser = data.user;
  showAppView();
  await loadContacts();
});
```

**What's happening:** `addEventListener()` registers a callback. `preventDefault()` stops the browser's normal form submission/reload. The handler reads values, calls the login function, saves the returned token, updates the current user, shows the app, and loads contacts. The actual file also catches errors and displays messages.

**Why it matters:** Without event listeners, the buttons and forms would be visible but would not trigger the application's behavior.

---

### Byte 35: Initialize the app on page load
**Builds on:** Frontend Bytes 26, 28, and 31

**In plain terms:** When the script starts, it checks whether a valid session can be restored. It then chooses the correct screen.

**The code:**
```js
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
```

**What's happening:** The initialization function checks the token with the backend. If the session is valid, it displays the contact app and loads the user's data. Otherwise, it displays the authentication forms.

**Why it matters:** This is the entry point for the frontend's runtime behavior. It prevents the page from assuming a user is logged in merely because a token string exists in browser storage.

---

### Byte 36: CSS controls appearance and responsive layout
**Builds on:** Frontend Byte 20

**In plain terms:** CSS controls colors, spacing, cards, buttons, and how the page rearranges on smaller screens. It does not perform authentication or contact storage.

**The code:**
```css
.hidden {
  display: none !important;
}

.main {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 24px;
}

@media (max-width: 800px) {
  .main {
    grid-template-columns: 1fr;
  }
}
```

**What's happening:** `.hidden` hides a section. CSS Grid creates two columns on wider screens. The media query changes the layout to one column when the viewport is narrower than 800 pixels.

**Why it matters:** Separating presentation from application logic makes the UI easier to change and helps the page work on phones and desktops.
