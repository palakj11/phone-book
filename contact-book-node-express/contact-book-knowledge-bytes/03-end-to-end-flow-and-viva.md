# Putting It Together — End-to-End Flow and Viva Notes

## The whole application in one picture

```text
Browser: HTML + CSS + script.js
        |
        | fetch() sends HTTP requests
        v
Express server: server.js
        |
        +--> JSON middleware reads request bodies
        |
        +--> Authentication routes
        |       register -> hash password -> create user + session
        |       login    -> verify password -> create session
        |       /auth/me -> validate token -> return user
        |       logout   -> invalidate session
        |
        +--> Authentication middleware
        |       reads Bearer token
        |       finds session and user
        |       attaches req.user
        |
        +--> Protected contact routes
                GET    -> return only this user's contacts
                POST   -> create contact with this user's userId
                DELETE -> remove only this user's contact
        |
        v
In-memory arrays: users, sessions, contacts
```

## Example: What happens when a user logs in?

1. The user enters email and password in the login form.
2. The browser's submit event handler prevents a normal page reload.
3. `login()` sends a POST request to `/auth/login` with JSON.
4. Express reads the JSON through `express.json()`.
5. The login route finds the user and checks the password with `verifyPassword()`.
6. If valid, the server creates a random token and stores it in `sessions`.
7. The server returns the token and a sanitized user object.
8. The browser stores the token in `localStorage`, shows the contact app, and calls `loadContacts()`.
9. `authHeaders()` attaches the token to the GET `/contacts` request.
10. `requireAuth` validates the token and the GET route returns only that user's contacts.

## Example: What happens when a user adds a contact?

1. The browser reads the name, email, and phone fields.
2. `addContact()` sends a POST request with JSON and the Bearer token.
3. `requireAuth` identifies the user.
4. The route validates the required fields and assigns `userId: req.user.id`.
5. The contact is pushed into the in-memory `contacts` array.
6. The server returns status `201` and the new contact.
7. The frontend calls `loadContacts()` and redraws the list.

## Important HTTP concepts

| Concept | Meaning in this project |
|---|---|
| GET | Read data, such as `GET /contacts` |
| POST | Submit/create data, such as `POST /contacts` |
| DELETE | Remove a resource, such as `DELETE /contacts/3` |
| Request body | Data sent by the browser, usually JSON |
| Request header | Metadata sent with a request; here it carries the Bearer token |
| Route parameter | A value embedded in the URL, such as `:id` |
| Middleware | Reusable code that runs before a route handler |
| Status 201 | A resource was created |
| Status 400 | The request data is invalid or incomplete |
| Status 401 | Authentication is missing or invalid |
| Status 404 | The requested contact was not found |
| Status 409 | The email is already registered |

## JavaScript concepts used

- `const`: declares a variable that cannot be reassigned.
- `let`: declares a variable that can be reassigned.
- `require()`: loads a CommonJS module in Node.js.
- Arrow function `() => {}`: compact function syntax.
- Destructuring: `const { name, email } = req.body` extracts object properties.
- Template literal: `` `/contacts/${id}` `` inserts a value into a string.
- Spread syntax: `{ ...extra }` copies properties into a new object.
- `map`, `filter`, `find`, `findIndex`, `some`, `forEach`: array methods for searching, selecting, and iterating.
- Promise: represents a value that may be available later.
- `async` / `await`: syntax for writing Promise-based asynchronous code.
- `try` / `catch` / `finally`: handles errors and cleanup.
- DOM: the browser's object representation of the HTML document.
- `addEventListener()`: registers code to run when an event occurs.
- `fetch()`: sends HTTP requests from browser JavaScript.

## Common viva questions and short answers

**1. What is Node.js?**  
Node.js is a JavaScript runtime that lets JavaScript execute outside the browser, including on a server.

**2. What is Express?**  
Express is a Node.js web framework that simplifies creating HTTP servers, routes, middleware, and APIs.

**3. What is middleware?**  
Middleware is a function that runs during request processing. It can inspect or modify the request/response and either finish the response or call `next()`.

**4. What is REST?**  
REST is an architectural style for designing APIs around resources and standard HTTP methods such as GET, POST, PUT, and DELETE.

**5. What is the difference between authentication and authorization?**  
Authentication checks who the user is. Authorization checks what that user is allowed to access. This app authenticates a user with a session token and uses `userId` checks to restrict contact ownership.

**6. Is this JWT authentication?**  
No. The app creates a random opaque token and stores its matching session on the server. A JWT normally contains signed claims that can be verified without looking up a server-side session record.

**7. Why hash passwords?**  
A password hash means the server does not store the user's plain password. During login, the entered password is hashed again and checked against the stored hash.

**8. Why use a salt?**  
A salt is random data added to password hashing so that users with the same password do not get identical stored hashes.

**9. What is `Authorization: Bearer <token>`?**  
It is an HTTP header format used to send a bearer credential with a request. The server extracts the token and checks whether it represents a valid session.

**10. Why use `requireAuth` on contact routes?**  
It prevents unauthenticated requests from reading, adding, or deleting contacts.

**11. How are contacts separated between users?**  
Each contact stores a `userId`. GET and DELETE operations check that the contact belongs to the authenticated user's ID.

**12. What happens when the server restarts?**  
All arrays are recreated as empty arrays, and the demo user is seeded again. User-created accounts, contacts, and sessions are lost.

**13. Why use `fetch()` and `async/await`?**  
`fetch()` sends HTTP requests from the browser. It returns a Promise; `async/await` makes waiting for the response easier to read.

**14. What does `express.json()` do?**  
It parses incoming JSON request bodies and makes the parsed data available as `req.body`.

**15. Why does the frontend call `/auth/me` on page load?**  
It checks whether the token saved in the browser still maps to a valid server-side session, allowing the app to restore the correct UI after refresh.

**16. What is the difference between localStorage and an in-memory array?**  
`localStorage` is browser-side storage that survives page refreshes. The server arrays exist in Node process memory and disappear when the server stops.

**17. What is one limitation of this authentication design?**  
The token is stored in `localStorage`, which JavaScript can access. A production app should consider secure HTTP-only cookies, CSRF protections, persistent session storage, rate limiting, and stronger operational controls.

**18. Why is the contact ID converted using `Number(req.params.id)`?**  
URL parameters arrive as strings. The contact IDs in the array are numbers, so conversion allows a strict comparison.

## Quick practice checklist

- [ ] Explain the path from browser form to Express route.
- [ ] Explain why `express.json()` is needed.
- [ ] Explain how registration stores a password hash.
- [ ] Explain how login creates a session token.
- [ ] Explain how `requireAuth` protects an endpoint.
- [ ] Explain why each contact stores a `userId`.
- [ ] Explain how GET, POST, and DELETE differ.
- [ ] Explain how the frontend stores and sends the token.
- [ ] Explain why the contacts disappear after a server restart.
- [ ] Explain why this is an opaque session token, not a JWT.

## Final mental model

The HTML creates the forms and page sections. The browser JavaScript listens for user actions and uses `fetch()` to call Express. Express parses requests, authenticates users, applies ownership checks, updates in-memory arrays, and sends JSON responses. The frontend then uses those responses to update the page. CSS controls how that page looks, while the server remains responsible for deciding which data each user can access.
