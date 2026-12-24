# Contact Book — Knowledge Bytes

## What this pack is
A guided walkthrough of the public repository:
`https://github.com/palakj11/contact-book-`

It explains the code in small, independent pieces, moving from the overall architecture to backend setup, authentication, contact APIs, browser JavaScript, and edge cases.

## Repository snapshot covered
- `server.js` — Express server, in-memory data, password hashing, sessions, auth routes, contact routes.
- `public/index.html` — login/register forms and contact-book interface.
- `public/script.js` — browser logic, fetch requests, token handling, rendering, and form events.
- `public/style.css` — visual layout and responsive styling.
- `package.json` — project metadata and Express dependency.

## Suggested reading order
1. Read `01-backend-knowledge-bytes.md`.
2. Read `02-frontend-knowledge-bytes.md`.
3. Read `03-end-to-end-flow-and-viva.md`.
4. Keep your repository open and find each snippet in the original file.

## Important implementation notes
- Data is held in arrays in server memory. Users, contacts, and sessions are lost when the server restarts.
- The frontend stores the session token in `localStorage`. This is convenient for a learning assignment, but an XSS vulnerability could expose it. Production applications commonly prefer secure, HTTP-only cookies with suitable CSRF protection.
- `crypto.scryptSync()` is synchronous. It is simple for this small learning project, but synchronous password hashing can block Node's event loop under heavier load. Production code should use an asynchronous password-hashing approach.
- The demo account is seeded by the server: `demo@example.com` / `password123`. Do not use demo credentials in a real deployment.
- The project uses a simple random opaque session token stored in the server's `sessions` array. It is not a JWT, despite token-based authentication sometimes being casually described that way.
