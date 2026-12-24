# Contact Book

A simple full-stack Contact Book application built with **Node.js + Express** on the backend and **vanilla HTML/CSS/JavaScript** on the frontend. It includes **simple login authentication** (session token). Data is stored in memory (no database), so users/contacts/sessions reset when the server restarts.

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript (no frameworks)
- **Backend:** Node.js, Express
- **Data Storage:** In-memory arrays (users, sessions, contacts)

## Project Structure

```text
contact-book-node-express/
├── public/
│   ├── index.html      # Frontend markup (auth UI + contact form/list)
│   ├── style.css       # Styling
│   └── script.js       # Frontend logic (auth + fetch API calls + DOM rendering)
├── server.js           # Express server, auth, and contacts API endpoints
├── package.json        # Project metadata and dependencies
└── README.md           # Setup instructions and reflections
```

## Features

- Register a new account
- Login / logout
- Session restore on page refresh (`/auth/me` + token in `localStorage`)
- Add a contact (name, email, phone number)
- View your contacts (per logged-in user)
- Delete a contact
- Basic client-side and server-side validation
- Protected contacts API (requires authentication)

## Demo Account

A demo user is seeded on server start:

- **Email:** `demo@example.com`
- **Password:** `password123`

## API Endpoints

### Auth

| Method | Endpoint         | Description |
|--------|------------------|-------------|
| POST   | `/auth/register` | Register a new user and return a session token |
| POST   | `/auth/login`    | Log in and return a session token |
| GET    | `/auth/me`       | Get current logged-in user (requires token) |
| POST   | `/auth/logout`   | Log out/invalidate current token (requires token) |

### Contacts (protected)

| Method | Endpoint            | Description |
|--------|---------------------|-------------|
| GET    | `/contacts`         | Return all contacts for the logged-in user |
| POST   | `/contacts`         | Add a new contact for the logged-in user |
| DELETE | `/contacts/:id`     | Delete a contact by ID (owned by logged-in user) |

Protected routes require this header:

```http
Authorization: Bearer <token>
```

### Contact object shape

```json
{
  "id": 1,
  "userId": 1,
  "name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+1 555 123 4567"
}
```

## Setup & Run Instructions

### Prerequisites

- [Node.js](https://nodejs.org/) installed (includes `npm`)

### 1. Install dependencies

From the `contact-book` directory:

```bash
npm install
```

### 2. Start the server

```bash
npm start
```

The server runs at: `http://localhost:3000`

### 3. Open the app

Open your browser and go to:

```text
http://localhost:3000
```

Log in with the demo account or register a new one.

## Testing

### Frontend (Browser DevTools)

1. Open `http://localhost:3000` in a browser.
2. Open DevTools (`F12` or `Ctrl+Shift+I` / `Cmd+Option+I`).
3. Use the **Network** tab to confirm:
   - `POST /auth/login` (or `/auth/register`) returns a token
   - `GET /auth/me` runs on refresh when a token exists
   - `GET /contacts` runs after login
   - `POST /contacts` runs when adding a contact
   - `DELETE /contacts/:id` runs when deleting a contact
4. Use the **Application/Storage** tab to inspect `localStorage` key `contact_book_token`.
5. Use the **Console** tab to check for JavaScript errors.

### Backend (curl)

Make sure the server is running (`npm start`) before testing.

#### 1) Log in and capture token

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"password123"}' \
  | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); process.stdout.write(d.token)")
echo "$TOKEN"
```

#### 2) Get contacts (authorized)

```bash
curl -s http://localhost:3000/contacts \
  -H "Authorization: Bearer $TOKEN"
```

#### 3) Add a contact

```bash
curl -s -X POST http://localhost:3000/contacts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Jane Doe","email":"jane@example.com","phone":"555-123-4567"}'
```

#### 4) Delete a contact (replace `1` with an actual ID)

```bash
curl -s -X DELETE http://localhost:3000/contacts/1 \
  -H "Authorization: Bearer $TOKEN"
```

#### 5) Auth check (should fail without token)

```bash
curl -s http://localhost:3000/contacts
```

Expected response: `401` with an authentication error.

## Notes / Key Differences from Python (Reflections)

- **Runtime model:** Node.js/Express is event-driven and non-blocking by default. In many simple Python Flask examples, request handling is written in a synchronous style.
- **Package management:** Node uses `npm` with `package.json` (similar to Python's `pip` + `requirements.txt` / `pyproject.toml`).
- **Imports/modules:** This project uses CommonJS (`require`) in Node, while Python uses `import`.
- **Request parsing:** Express needs middleware like `express.json()` to parse JSON bodies. In Flask, `request.get_json()` is commonly used.
- **Auth implementation:** This project uses a simple token-based session stored in memory (sent via `Authorization: Bearer ...`). In Python, you might use Flask-Login, server sessions, or JWT libraries. Password hashing here uses Node's built-in `crypto.scryptSync` (no extra dependency).
- **Frontend-backend split:** Browser JavaScript uses `fetch()` and DOM APIs to call the API and update the UI dynamically. Python is often used on the server side, while this project uses JavaScript on both ends (browser + Node).
- **Data storage:** All users, sessions, and contacts are in-memory and reset on server restart (as required for this assignment).

## Possible Improvements (Future)

- Persist users/contacts to a database (SQLite/PostgreSQL/MongoDB)
- Use secure HTTP-only cookies for sessions
- Add password reset and stronger password/email validation
- Add edit/update contact functionality (`PUT /contacts/:id`)
- Add automated tests (Jest/Supertest)
