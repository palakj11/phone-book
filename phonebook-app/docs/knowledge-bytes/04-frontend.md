# 04 — Frontend and API communication

## Byte 1: Vue structure
**Builds on:** 01 — Project overview.

**In plain terms:** Vue renders the interactive browser interface.

**The code:**
```text
frontend/src/
  components/
  views/
  router/
  services/
```
**What's happening:** Components are reusable UI pieces, views are pages, router defines navigation, and services contain shared API code.

**Why it matters:** Separating these concerns keeps the frontend maintainable.

## Byte 2: Vue Router
**Builds on:** Byte 1.

**In plain terms:** Vue Router maps browser paths to views.

**The code:**
```text
frontend/src/router/
```
**What's happening:** Route definitions determine which page appears for a URL. Inspect the current route config to establish which routes require authentication.

**Why it matters:** Navigation and access control must be consistent, but backend authorization remains essential.

## Byte 3: Axios
**Builds on:** Bytes 1–2.

**In plain terms:** Axios sends HTTP requests from Vue to FastAPI.

**The code:**
```text
frontend/src/services/api.js
```
**What's happening:** The README identifies this as the shared Axios client using `VITE_API_BASE_URL`.

**Why it matters:** Shared configuration keeps API base paths and request behavior consistent.

## Byte 4: Nginx proxy
**Builds on:** Byte 3.

**In plain terms:** The browser calls `/api`; Nginx forwards those calls to the backend service.

**The code:**
```text
/api/ -> http://backend:8000/
```
**What's happening:** The browser does not need to know Docker's internal service address.

**Why it matters:** UI and API requests can share one browser origin, including through Cloudflare Tunnel.

## PUTTING IT TOGETHER
Vue renders the UI, Router selects pages, Axios calls APIs, and Nginx serves the production build while proxying `/api` requests to FastAPI.

## Check your understanding
1. What is the difference between a component and a view?
2. Why use one shared Axios client?
