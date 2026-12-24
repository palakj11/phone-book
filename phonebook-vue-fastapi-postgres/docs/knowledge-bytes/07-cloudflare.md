# 07 — Cloudflare Quick Tunnel

## Byte 1: What the tunnel does
**Builds on:** 05 — Docker Compose.

**In plain terms:** A Quick Tunnel gives a temporary public HTTPS URL that forwards to a local service.

**The code:**
```bash
cloudflared tunnel --url http://localhost:8080
```
**What's happening:** Cloudflared forwards public traffic to the local frontend port.

**Why it matters:** You can demo the local app without configuring inbound router access.

## Byte 2: Request path
**Builds on:** Byte 1.

**In plain terms:** The tunnel targets the frontend. Nginx then forwards API requests to FastAPI inside Docker.

**The code:**
```text
Public URL -> Cloudflare -> localhost:8080 -> Nginx -> backend -> db
```
**What's happening:** Only the frontend is the tunnel target; the database is not exposed through the tunnel.

**Why it matters:** Keep the database and backend ports private.

## Byte 3: Updates
**Builds on:** Byte 2.

**In plain terms:** The tunnel forwards to a port; it does not build or deploy code.

**The code:**
```bash
docker compose up --build -d frontend
```
**What's happening:** Rebuilding the frontend changes what is served at port 8080. The existing tunnel shows that updated app as long as it remains connected to that port.

**Why it matters:** A GitHub push alone does not update the local app.

## Byte 4: Temporary link
**Builds on:** Bytes 1–3.

**In plain terms:** Quick Tunnel URLs are temporary and may change after restarting the tunnel.

**The code:**
```bash
pgrep -af cloudflared
```
**What's happening:** This checks whether the tunnel process is running.

**Why it matters:** Keep Docker and cloudflared running during the demo. Use fake data and do not expose real contacts.

## PUTTING IT TOGETHER
Docker serves the app on port 8080. Cloudflare forwards a temporary HTTPS URL to that port. Rebuilding the frontend updates the content served through the tunnel, but GitHub pushes do not deploy the app.

## Check your understanding
1. Does Cloudflare build the Vue app?
2. What happens when the Quick Tunnel process stops?
