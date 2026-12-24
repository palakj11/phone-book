// server.js - Express backend for the Contact Book app (with simple login auth)
// Key differences from Python (Flask/Django style):
// - Node.js uses JavaScript and an event-driven, non-blocking I/O model.
//   In Python (Flask), requests are often handled in a synchronous style by default.
// - Dependencies are managed with npm and declared in package.json (similar to pip + requirements.txt).
// - Modules are imported with require() (CommonJS) instead of Python's import syntax.
// - Express middleware (like express.json()) parses request bodies; in Flask you'd use request.get_json().
// - Auth is implemented manually here using tokens; in Python you might use Flask-Login/JWT libraries.

const express = require('express');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware: parse JSON request bodies (Content-Type: application/json).
app.use(express.json());

// Serve static frontend files from the "public" directory.
app.use(express.static(path.join(__dirname, 'public')));

// -----------------------------
// In-memory data stores (reset when the server restarts)
// -----------------------------
let users = [];
let contacts = [];
let sessions = []; // { token, userId, createdAt }
let nextUserId = 1;
let nextContactId = 1;

// --- Helpers ---
function hashPassword(password) {
  // Use Node's built-in scrypt for password hashing (no external dependency needed).
  // In Python you might use werkzeug.security.generate_password_hash or bcrypt.
  const salt = crypto.randomBytes(16).toString('hex');
  const hashed = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hashed}`;
}

function verifyPassword(password, stored) {
  const [salt, originalHash] = stored.split(':');
  if (!salt || !originalHash) return false;
  const hashed = crypto.scryptSync(password, salt, 64).toString('hex');
  // timingSafeEqual prevents timing attacks; both buffers must be same length.
  try {
    return crypto.timingSafeEqual(Buffer.from(hashed, 'hex'), Buffer.from(originalHash, 'hex'));
  } catch {
    return false;
  }
}

function createToken() {
  return crypto.randomBytes(32).toString('hex');
}

function sanitizeUser(user) {
  // Never send password hashes to the client.
  return { id: user.id, name: user.name, email: user.email };
}

function getTokenFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

// Auth middleware: protects routes that require a logged-in user.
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

  // Attach user to request for downstream handlers.
  req.user = user;
  req.token = token;
  next();
}

// Seed a demo user for easy testing.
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

// -----------------------------
// Auth routes
// -----------------------------

// POST /auth/register - Create a new user account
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

  // Auto-login after registration by creating a session token.
  const token = createToken();
  sessions.push({ token, userId: newUser.id, createdAt: new Date().toISOString() });

  res.status(201).json({
    message: 'Account created successfully.',
    token,
    user: sanitizeUser(newUser),
  });
});

// POST /auth/login - Authenticate user and return a session token
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  // Use a generic error message to avoid revealing which field was wrong.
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

// GET /auth/me - Get the currently logged-in user (useful for restoring session on refresh)
app.get('/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// POST /auth/logout - Invalidate the current session token
app.post('/auth/logout', requireAuth, (req, res) => {
  sessions = sessions.filter((s) => s.token !== req.token);
  res.json({ message: 'Logged out successfully.' });
});

// -----------------------------
// Contact routes (protected)
// -----------------------------

// GET /contacts - Return all contacts for the logged-in user
app.get('/contacts', requireAuth, (req, res) => {
  const userContacts = contacts.filter((c) => c.userId === req.user.id);
  res.json(userContacts);
});

// POST /contacts - Add a new contact for the logged-in user
app.post('/contacts', requireAuth, (req, res) => {
  const { name, email, phone } = req.body;

  // Basic validation to avoid empty records.
  if (!name || !email || !phone) {
    return res.status(400).json({ error: 'Name, email, and phone are required.' });
  }

  const newContact = {
    id: nextContactId++,
    userId: req.user.id, // Associate contact with the logged-in user
    name: String(name).trim(),
    email: String(email).trim(),
    phone: String(phone).trim(),
  };

  contacts.push(newContact);

  // 201 Created is the conventional status for a successful POST that creates a resource.
  res.status(201).json(newContact);
});

// DELETE /contacts/:id - Delete a contact by ID (only if it belongs to the logged-in user)
app.delete('/contacts/:id', requireAuth, (req, res) => {
  // req.params values are strings in Express, so we convert to a number.
  const id = Number(req.params.id);

  const index = contacts.findIndex((c) => c.id === id && c.userId === req.user.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Contact not found.' });
  }

  const [deleted] = contacts.splice(index, 1);
  res.json({ message: 'Contact deleted.', contact: deleted });
});

// Fallback: serve the main page for unknown routes (convenience for browser refresh).
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start the server.
app.listen(PORT, () => {
  console.log(`Contact Book server running at http://localhost:${PORT}`);
  console.log('Demo login: demo@example.com / password123');
});
