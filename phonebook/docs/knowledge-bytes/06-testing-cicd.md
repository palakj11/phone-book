# 06 — Testing and CI/CD

## Byte 1: Backend tests
**Builds on:** 02 — Backend.

**In plain terms:** Backend tests verify API behavior using an isolated test database.

**The code:**
```bash
cd backend
.venv/bin/pytest -q
```
**What's happening:** The README says tests use in-memory SQLite and cover contact CRUD, validation, duplicates, and not-found cases.

**Why it matters:** Tests can run without altering the developer's PostgreSQL database.

## Byte 2: Frontend tests
**Builds on:** 04 — Frontend.

**In plain terms:** Frontend tests check Vue components and interactions.

**The code:**
```bash
cd frontend
npm ci
npm run test
npm run build
```
**What's happening:** The repository uses Vitest, Vue Test Utils, and jsdom.

**Why it matters:** Tests check behavior; the build checks whether a production bundle can be generated.

## Byte 3: Continuous Integration
**Builds on:** Bytes 1–2.

**In plain terms:** CI automatically runs checks after pushes and pull requests.

**The code:**
```text
.github/workflows/ci.yml
```
**What's happening:** The README documents backend tests, frontend tests/build, and Docker image builds.

**Why it matters:** Broken changes can be detected automatically.

## Byte 4: Publishing images
**Builds on:** Byte 3.

**In plain terms:** The workflow can publish images to GitHub Container Registry after required jobs pass.

**The code:**
```text
ghcr.io/<owner>/<repo>/backend:latest
ghcr.io/<owner>/<repo>/frontend:latest
```
**What's happening:** Image publishing is not the same as deploying the app to the laptop or Cloudflare.

**Why it matters:** CI, publishing, and deployment are separate stages.

## PUTTING IT TOGETHER
Tests validate backend and frontend behavior. GitHub Actions runs those checks on pushes and pull requests. Successful jobs can build and optionally publish images. A separate deployment process is required to run the images remotely.

## Check your understanding
1. Why isolate backend tests from the development database?
2. Does pushing to GitHub automatically update the local Cloudflare tunnel?
