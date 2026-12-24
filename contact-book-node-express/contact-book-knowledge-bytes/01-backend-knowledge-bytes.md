# Backend Knowledge Bytes — `server.js`

Assumed background: you know basic programming and have seen Python/Flask or FastAPI, but are new to Node.js and Express.

---

### Byte 1: The backend's job
**Builds on:** None — starting point

**In plain terms:** The backend is the part of the application that receives requests, checks them, manages data, and sends responses. In this project, Express runs the backend and the browser talks to it using HTTP.

**The code:**
```js
const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
```

**What's happening:** `require()` loads Node modules. Express provides the web-server framework; `path` safely builds file paths; `crypto` provides random values and password-hashing tools. `app` is the Express application. The port comes from the environment when available, otherwise it uses 3000.

**Why it matters:** These imports and the app object are the foundation for every route and middleware in the file.

---

### Byte 2: Middleware parses incoming JSON
**Builds on:** Byte 1

**In plain terms:** The browser sends contact and login details as JSON. Express needs to parse that request body so route handlers can read values such as `req.body.email`.

**The code:**
```js
app.use(express.json());
```

**What's happening:** `express.json()` creates middleware. Middleware is code that runs during the request/response journey, before the route handler. It reads JSON request bodies and makes the parsed object available as `req.body`.

**Why it matters:** Without this middleware, `req.body` may be undefined for JSON requests, so registration, login, and adding contacts would not receive their submitted fields correctly.

---

### Byte 3: Serve the frontend from Express
**Builds on:** Bytes 1–2

**In plain terms:** The same server can deliver the web page files as well as API responses. The `public` folder contains the HTML, CSS, and browser JavaScript.

**The code:**
```js
app.use(express.static(path.join(__dirname, 'public')));
```

**What's happening:** `__dirname` is the directory containing `server.js`. `path.join()` builds the path to `public`, and `express.static()` makes files in that folder available to the browser.

**Why it matters:** You can run one server for both the frontend and backend. Visiting the local server address can load `index.html`, while API routes handle data operations.

---

### Byte 4: In-memory arrays are the temporary data store
**Builds on:** Byte 1

**In plain terms:** The app stores users, contacts, and active sessions in JavaScript arrays rather than a database.

**The code:**
```js
let users = [];
let contacts = [];
let sessions = [];

let nextUserId = 1;
let nextContactId = 1;
```

**What's happening:** Each array holds objects. The counters provide IDs for newly created users and contacts. `let` is used because the variables can be reassigned or updated.

**Why it matters:** This satisfies the assignment's in-memory storage requirement and keeps the project simple. The trade-off is that all data disappears when Node restarts.

---

### Byte 5: Password hashing protects stored passwords
**Builds on:** Byte 4

**In plain terms:** The server should not store a user's actual password. It stores a derived value called a password hash, so the original password is not kept as readable text.

**The code:**
```js
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hashed = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hashed}`;
}
```

**What's happening:** A fresh random salt is generated for the password. `scryptSync()` derives a hash using the password and salt. The function stores both salt and hash together, separated by a colon. A salt makes identical passwords produce different stored hashes.

**Why it matters:** If the user array is inspected, it does not contain the plain password. For a production system, use an asynchronous password-hashing function and persistent, carefully protected storage.

---

### Byte 6: Verify a password during login
**Builds on:** Byte 5

**In plain terms:** During login, the server hashes the password the user just entered using the saved salt, then compares the result with the stored hash.

**The code:**
```js
function verifyPassword(password, stored) {
  const [salt, originalHash] = stored.split(':');
  if (!salt || !originalHash) return false;

  const hashed = crypto.scryptSync(password, salt, 64).toString('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(hashed, 'hex'),
      Buffer.from(originalHash, 'hex')
    );
  } catch {
    return false;
  }
}
```

**What's happening:** `split(':')` separates the salt and original hash. The submitted password is hashed again with that salt. `timingSafeEqual()` compares the byte buffers in a way designed to reduce timing-leakage risks. The `try/catch` handles malformed or mismatched buffers.

**Why it matters:** The server can check credentials without storing or retrieving the original password. The stored hash format must remain consistent with `hashPassword()`.

---

### Byte 7: Create a random session token
**Builds on:** Bytes 4–6

**In plain terms:** After a successful login, the server gives the browser a hard-to-guess token. The browser sends this token with later requests to prove which session it is using.

**The code:**
```js
function createToken() {
  return crypto.randomBytes(32).toString('hex');
}
```

**What's happening:** Node's crypto module generates 32 random bytes and converts them to hexadecimal text. The server stores the token in the `sessions` array alongside the user's ID.

**Why it matters:** The user does not need to send their password with every contact request. This project uses an opaque server-side session token; it is not a JWT.

---

### Byte 8: Never send password hashes to the browser
**Builds on:** Byte 5

**In plain terms:** A user record contains private authentication data. The browser only needs the user's public profile details.

**The code:**
```js
function sanitizeUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}
```

**What's happening:** The function creates a new object containing only the fields safe for the UI. It deliberately leaves out `passwordHash`.

**Why it matters:** Returning the entire user object could expose password hashes to clients. This helper creates a clear boundary between internal server data and public response data.

---

### Byte 9: Read the Bearer token from a request
**Builds on:** Byte 7

**In plain terms:** Protected API requests include the token in an HTTP header. This helper extracts the token from that standard header format.

**The code:**
```js
function getTokenFromRequest(req) {
  const authHeader = req.headers.authorization || '';

  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}
```

**What's happening:** The function reads the `Authorization` header, checks that it begins with `Bearer `, and returns the text after that prefix. If the header is missing or has the wrong format, it returns `null`.

**Why it matters:** It gives all protected routes one consistent way to retrieve the presented token.

---

### Byte 10: Authentication middleware protects routes
**Builds on:** Bytes 7 and 9

**In plain terms:** Authentication middleware checks whether a request belongs to a valid logged-in user before allowing the route to continue.

**The code:**
```js
function requireAuth(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  const session = sessions.find((s) => s.token === token);
  if (!session) {
    return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
  }

  const user = users.find((u) => u.id === session.userId);
  if (!user) {
    return res.status(401).json({ error: 'User not found for this session.' });
  }

  req.user = user;
  req.token = token;
  next();
}
```

**What's happening:** The middleware extracts the token, finds its session, and finds the matching user. It attaches the user and token to the request object. `next()` tells Express to continue to the next middleware or route handler. `401` means the request is not authenticated.

**Why it matters:** The same security check can be reused by `/auth/me`, `/auth/logout`, and every contacts route. Without it, anyone could call protected endpoints.

---

### Byte 11: Seed a demo account
**Builds on:** Bytes 4–5

**In plain terms:** The server creates a ready-made account so someone can test the app without registering first.

**The code:**
```js
function seedDemoUser() {
  const demoEmail = 'demo@example.com';

  if (!users.some((u) => u.email.toLowerCase() === demoEmail)) {
    users.push({
      id: nextUserId++,
      name: 'Demo User',
      email: demoEmail,
      passwordHash: hashPassword('password123'),
    });
  }
}

seedDemoUser();
```

**What's happening:** `.some()` checks whether a matching email already exists. If not, the code pushes a user object into the array and hashes the demo password before storing it.

**Why it matters:** A predictable demo account makes testing easier. The credentials are public in the project, so they must never be treated as a real secret.

---

### Byte 12: Register a new user
**Builds on:** Bytes 4–8 and 11

**In plain terms:** Registration validates the submitted fields, prevents duplicate email addresses, stores a new user, and immediately logs that user in.

**The code:**
```js
app.post('/auth/register', (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const trimmedName = String(name).trim();
  const plainPassword = String(password);

  if (plainPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const newUser = {
    id: nextUserId++,
    name: trimmedName,
    email: normalizedEmail,
    passwordHash: hashPassword(plainPassword),
  };

  users.push(newUser);
  const token = createToken();
  sessions.push({ token, userId: newUser.id, createdAt: new Date().toISOString() });

  res.status(201).json({
    message: 'Account created successfully.',
    token,
    user: sanitizeUser(newUser),
  });
});
```

**What's happening:** `req.body` contains the JSON submitted by the frontend. The code checks required fields, normalizes the email, checks the minimum password length and duplicate email, then creates the user. It also creates a session token and returns a safe user object.

**Why it matters:** `201 Created` signals successful resource creation. Email normalization helps avoid treating `USER@EXAMPLE.COM` and `user@example.com` as different accounts.

---

### Byte 13: Log in an existing user
**Builds on:** Bytes 5–10

**In plain terms:** Login finds the account by email and verifies the entered password. If both checks pass, it creates a new session.

**The code:**
```js
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!user || !verifyPassword(String(password), user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = createToken();
  sessions.push({ token, userId: user.id, createdAt: new Date().toISOString() });

  res.json({
    message: 'Login successful.',
    token,
    user: sanitizeUser(user),
  });
});
```

**What's happening:** The route returns the same generic error if the email or password is wrong. If credentials are valid, it stores a session and returns its token plus the sanitized user profile.

**Why it matters:** A generic error avoids telling an attacker whether a particular email address has an account. The token is what the frontend uses for later protected requests.

---

### Byte 14: Restore the current user
**Builds on:** Byte 10

**In plain terms:** When the browser reloads, it can ask the server whether its saved token still represents a valid session.

**The code:**
```js
app.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});
```

**What's happening:** `requireAuth` runs before the handler. If it succeeds, the authenticated user is available as `req.user`, and the route returns only the safe profile fields.

**Why it matters:** The frontend can restore the logged-in view after a page refresh without asking the user to type their password again.

---

### Byte 15: Log out by invalidating the token
**Builds on:** Bytes 7 and 10

**In plain terms:** Logging out removes the current session from the server, so the old token can no longer authorize requests.

**The code:**
```js
app.post('/auth/logout', requireAuth, (req, res) => {
  sessions = sessions.filter((s) => s.token !== req.token);
  res.json({ message: 'Logged out successfully.' });
});
```

**What's happening:** The middleware first validates the token. `.filter()` creates a new array containing every session except the current one.

**Why it matters:** Clearing a token only in the browser is not enough: a copied token could still be used. Removing it from the server's session list invalidates it server-side.

---

### Byte 16: Fetch only the logged-in user's contacts
**Builds on:** Byte 10

**In plain terms:** Each contact is linked to the account that created it. The GET route returns only contacts owned by the authenticated user.

**The code:**
```js
app.get('/contacts', requireAuth, (req, res) => {
  const userContacts = contacts.filter((c) => c.userId === req.user.id);
  res.json(userContacts);
});
```

**What's happening:** `requireAuth` identifies the user. `.filter()` keeps only contact objects whose `userId` matches that user's ID. Express serializes the array as JSON.

**Why it matters:** Without filtering by `userId`, one account could see another account's contacts. Authentication identifies the user; ownership filtering enforces data separation.

---

### Byte 17: Add a contact and associate its owner
**Builds on:** Bytes 10 and 16

**In plain terms:** The POST route checks the submitted contact fields, creates an ID, attaches the logged-in user's ID, and stores the new contact.

**The code:**
```js
app.post('/contacts', requireAuth, (req, res) => {
  const { name, email, phone } = req.body;

  if (!name || !email || !phone) {
    return res.status(400).json({ error: 'Name, email, and phone are required.' });
  }

  const newContact = {
    id: nextContactId++,
    userId: req.user.id,
    name: String(name).trim(),
    email: String(email).trim(),
    phone: String(phone).trim(),
  };

  contacts.push(newContact);
  res.status(201).json(newContact);
});
```

**What's happening:** The route uses the authenticated user from middleware rather than trusting the browser to tell it who owns the contact. The new object is pushed into the contacts array.

**Why it matters:** Setting `userId` on the server prevents a client from claiming another user's identity. `201 Created` confirms a new contact was added.

---

### Byte 18: Delete only a contact owned by the user
**Builds on:** Bytes 10 and 16–17

**In plain terms:** The route finds a contact using both its ID and the logged-in user's ID. It will not delete another user's contact.

**The code:**
```js
app.delete('/contacts/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const index = contacts.findIndex(
    (c) => c.id === id && c.userId === req.user.id
  );

  if (index === -1) {
    return res.status(404).json({ error: 'Contact not found.' });
  }

  const [deleted] = contacts.splice(index, 1);
  res.json({ message: 'Contact deleted.', contact: deleted });
});
```

**What's happening:** `:id` is a route parameter, available through `req.params`. It arrives as text, so the code converts it to a number. `findIndex()` searches for a matching ID and owner. `splice()` removes the matching array item.

**Why it matters:** Checking ownership in the delete query prevents one user from deleting another user's contact by guessing an ID.

---

### Byte 19: Fallback route and starting the server
**Builds on:** Bytes 1–3 and 12–18

**In plain terms:** The fallback sends the main page for unmatched browser paths, and `listen()` starts the server so it can accept requests.

**The code:**
```js
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Contact Book server running at http://localhost:${PORT}`);
});
```

**What's happening:** The fallback responds with the frontend entry page for paths not matched by earlier routes. `app.listen()` binds the application to the selected port and runs its callback once the server is ready.

**Why it matters:** Without `listen()`, the server never starts accepting requests. The fallback is useful for browser navigation, but API routes should be declared before it so API requests are handled by their intended endpoints.
