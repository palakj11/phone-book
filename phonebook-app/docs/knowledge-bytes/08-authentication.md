# 08 — Authentication state

## Byte 1: Authentication versus navigation
**Builds on:** 04 — Frontend.

**In plain terms:** Authentication proves who the user is. Navigating to a contacts page does not prove that the user is authenticated.

**The code:**
```text
Login form -> login API -> token -> authenticated profile
```
**What's happening:** The backend verifies credentials and issues a token. The frontend should only show the authenticated profile after it has established the current identity.

**Why it matters:** A redirect alone is not proof that protected API calls are authorized.

## Byte 2: JWT subject
**Builds on:** Byte 1.

**In plain terms:** A JWT is a signed token. Its `sub` claim commonly identifies the user. Its payload is readable and is not encrypted by default.

**The code:**
```json
{"sub": "user-id", "exp": 1790000000}
```
**What's happening:** The backend verifies the signature and expiry, then resolves the subject to a user record.

**Why it matters:** The server should derive identity from a verified token, not trust an old browser profile object.

## Byte 3: Restore profile from `/auth/me`
**Builds on:** Bytes 1–2.

**In plain terms:** After refresh, the frontend can send its stored token to a current-user endpoint and receive the profile associated with that token.

**The code:**
```text
Stored token -> GET /auth/me -> current profile -> reactive UI
```
**What's happening:** On startup, the app sends the stored JWT to `/auth/me` and places the returned profile in shared reactive state. The frontend no longer persists a separate user profile; it removes the legacy `phonebook_user` value when auth state initializes.

**Why it matters:** The profile is derived from the token's authenticated identity, reducing stale cached-profile problems.

## Byte 4: Synchronize login and logout
**Builds on:** Byte 3.

**In plain terms:** Login should update token and reactive profile consistently. Logout should clear both.

**The code:**
```text
Login: save token and returned profile -> update reactive state
Logout: remove token -> clear profile -> navigate to login
```
**What's happening:** Login stores the JWT and returned profile in the shared auth service. Logout clears both. Cross-tab token changes clear and reload profile state, and Axios reads the current token for each request.

**Why it matters:** This prevents a previous user's sidebar details from lingering after account changes or logout.

## Byte 5: Required end-to-end checks
**Builds on:** Bytes 1–4.

**In plain terms:** Frontend unit tests alone do not prove the complete authentication flow works against the real backend and database.

**The code:**
```text
Account A login -> refresh -> logout
Account B login -> refresh -> logout
Unauthenticated request -> rejected
```
**What's happening:** Frontend tests cover account switching, sidebar state, route guards, and API headers. Backend tests cover mapping separate account tokens to their own `/auth/me` profiles. Run the backend suite in an environment with the test dependencies installed.

**Why it matters:** Verify that each token resolves to the correct user and protected endpoints reject missing, invalid, or expired tokens.

## PUTTING IT TOGETHER
The backend verifies credentials and issues a JWT. The frontend uses that token for authenticated requests and restores the profile through `/auth/me`. A shared reactive state drives the sidebar. Logout removes the token and profile. Backend authorization remains the real security boundary.

## Check your understanding
1. Why is a cached profile not proof of identity?
2. How does `/auth/me` know which user to return?
3. Why must the backend protect endpoints even if Vue hides them?
4. Which two-account tests are still required?
