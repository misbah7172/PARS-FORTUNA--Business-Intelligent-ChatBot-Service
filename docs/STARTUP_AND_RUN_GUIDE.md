# PARS FORTUNA — Step-by-Step Application Startup & Run Guide

**Product Version:** `v1.0.0 (FORTUNA PUBLICA)`  
**Supported OS:** Windows (PowerShell) · macOS / Linux (Bash)

This guide walks you step by step through configuring, launching, verifying, and troubleshooting the entire **PARS FORTUNA** platform—both for **Local Development** and **Full-Stack Docker**.

---

## 1. Service & Port Overview

| Component | Directory | Default URL / Port | Purpose |
| :--- | :--- | :--- | :--- |
| **FastAPI Backend (`api`)** | `apps/api` | `http://127.0.0.1:8000` | Core RAG engine, LLM gateway, SSE streaming, Auth, Health (`/health`, `/api/v1/health`), Swagger (`/docs`) |
| **Client Web Portal** | `apps/client-portal` | `http://localhost:5173` | Business tenant onboarding, KB uploads, chatbot configuration, billing, and widget embed generator |
| **Chat App & Widget** | `apps/chat` | `http://localhost:5175` | Standalone customer chat UI & embeddable widget loader (`/embed.js`) |
| **Admin Desktop App** | `apps/desktop` | `http://localhost:1420` (Vite) + Native Window | Tauri v2 desktop console for fleet, evaluation, analytics, and multi-tenant management |
| **Qdrant** | Docker (`rag-qdrant`) | `6333` (REST), `6334` (gRPC) | Vector database & L2 semantic cache |
| **Redis** | Docker (`rag-redis`) | `6379` | L1 exact response cache, embedding cache, and rate limiting |
| **MinIO** | Docker (`rag-minio`) | `9000` (S3 API), `9001` (Console) | S3-compatible document object storage |
| **PostgreSQL** | NeonDB (Cloud) or Docker (`rag-postgres`) | `5432` (if local) | Relational metadata, tenants, chatbots, conversations, telemetry, and BM25 search |

---

## 2. Prerequisites

Install the following before starting:

1. **Python `3.11+`** (required for `apps/api`)
2. **Node.js `20+` & `npm`** (required for `apps/client-portal`, `apps/chat`, and `apps/desktop`)
3. **Docker Desktop** with **Docker Compose v2** (required for local containers: Redis, Qdrant, MinIO, and optional local PostgreSQL; *not required if using 100% cloud services*)
4. **Rust (`cargo` / `rustc`) + WebView2** *(only required if running or building the native Tauri window in `apps/desktop`)*

---

## 3. Step 1 — Configure Environment Variables

Before starting any service, create your `.env` files from the provided templates.

### 3.1 Root Environment (`.env`) — Backend & Docker Compose

From the **repository root**:

```powershell
# Windows (PowerShell)
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Open `.env` and configure:

1. **PostgreSQL (`DATABASE_URL` & `DATABASE_URL_SYNC`)**:
   - **Cloud NeonDB (Default)**: Keep/paste your NeonDB connection strings with `?sslmode=require`.
   - **100% Offline Local Docker Postgres**: Uncomment Option A in `.env`:
     ```ini
     DATABASE_URL=postgresql+asyncpg://raguser:ragpassword@localhost:5432/ragdb
     DATABASE_URL_SYNC=postgresql://raguser:ragpassword@localhost:5432/ragdb
     ```
2. **Backing Services (Qdrant, Redis, MinIO)**:
   - Keep the Option A defaults (`QDRANT_HOST=localhost`, `REDIS_URL=redis://localhost:6379/0`, `MINIO_ENDPOINT=localhost:9000`) when using local Docker containers.
   - Or switch to Option B (`QDRANT_URL` + `QDRANT_API_KEY`, Upstash `rediss://...`, AWS S3 / Cloudflare R2) for cloud-only execution.
3. **Security & AI Providers**:
   - Set `SECRET_KEY` to a random secret string.
   - For zero-cost offline testing without API keys, set:
     ```ini
     LLM_PROVIDER=mock
     EMBEDDING_PROVIDER=stub
     ```
   - For live AI responses, set `LLM_PROVIDER` (`gemini`, `openrouter`, `openai`, `anthropic`, or `ollama`) along with the matching API key (`GOOGLE_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`, etc.).

> **Important Working-Directory Rule:** `apps/api/app/config.py` reads `env_file="../../.env"`. Always start the FastAPI backend from inside `apps/api/` so `../../.env` resolves directly to the repository root `.env`.

### 3.2 Client Portal (`apps/client-portal/.env`)

```powershell
# Windows (PowerShell)
Copy-Item apps/client-portal/.env.example apps/client-portal/.env
```

```bash
# macOS / Linux
cp apps/client-portal/.env.example apps/client-portal/.env
```

Update `apps/client-portal/.env` for local development (by default `.env.example` contains a Render placeholder URL):

```ini
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_CHAT_APP_URL=http://localhost:5175
```

Keep the `VITE_FIREBASE_*` keys from `.env.example` (or replace with your own Firebase Web App credentials).

### 3.3 Chat Widget & Standalone Chat (`apps/chat/.env`)

```powershell
# Windows (PowerShell)
Copy-Item apps/chat/.env.example apps/chat/.env
```

```bash
# macOS / Linux
cp apps/chat/.env.example apps/chat/.env
```

Defaults in `apps/chat/.env`:

```ini
VITE_FORTUNA_API_URL=http://localhost:8000/api/v1
VITE_FORTUNA_API_KEY=pf_live_default_dev_key
VITE_FORTUNA_CHATBOT_ID=
VITE_FORTUNA_STREAM=true
```

> You can configure your tenant API key (`VITE_FORTUNA_API_KEY`) in `.env`, edit connection settings inside the Chat UI Credentials modal (`localStorage`), or pass `?bot=<chatbot_id>&key=<api_key>&api=<api_url>` directly via URL query parameters (which is how `embed.js` and the Client Portal preview work automatically).

### 3.4 Desktop App (`apps/desktop`) *(Optional)*

No `.env` file is required for local development—`apps/desktop/src/lib/api.ts` defaults to `http://localhost:8000/api/v1`. You can optionally set `VITE_API_URL` in `apps/desktop/.env` to target a different API host.

---

## 4. Step 2 — Choose Your Startup Mode

You can run the platform using **Mode A (Local Development)** or **Mode B (Full-Stack Docker)**.

---

### Mode A: Local Development Startup (Recommended)

Run backing databases/caches in Docker and start the API and frontends locally with hot-reload.

#### Step A.1 — Start Backing Infrastructure (Docker)

Make sure **Docker Desktop** is running, then from the **repository root**:

- **If using Cloud NeonDB for Postgres** (starts Qdrant, Redis, MinIO):
  ```bash
  docker compose up -d redis qdrant minio
  ```
- **If using Local Docker Postgres** (100% offline, starts Postgres + Qdrant + Redis + MinIO):
  ```bash
  docker compose --profile local-db up -d redis qdrant minio postgres
  ```

Verify all containers are healthy:

```bash
docker compose ps
```

Wait until Redis, Qdrant, and MinIO report `healthy`. *(Skip Step A.1 if you configured 100% cloud services in `.env`.)*

---

#### Step A.2 — Set Up & Start the FastAPI Backend (`apps/api`)

Open **Terminal 1** in `apps/api`:

```powershell
cd apps/api
```

**First-time setup (create virtual environment & install dependencies):**

```powershell
# Windows (PowerShell)
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

```bash
# macOS / Linux
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

**Database schema initialization / migrations:**

`apps/api` automatically creates missing tables on startup via `init_db()` in `app/main.py`. If you are upgrading an existing database or prefer explicit Alembic migrations, run from `apps/api/`:

```powershell
# Windows (PowerShell)
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe migrate_support.py
```

```bash
# macOS / Linux
./.venv/bin/alembic upgrade head
./.venv/bin/python migrate_support.py
```

**Start the API server:**

```powershell
# Windows (PowerShell — from apps/api)
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
```

```bash
# macOS / Linux (from apps/api)
./.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Verify the API is ready:**
1. Liveness check: open `http://127.0.0.1:8000/health` → `{"status":"ok"}`
2. Deep readiness check: open `http://127.0.0.1:8000/api/v1/health` → verify `database`, `qdrant`, `redis`, and `minio` are `"connected"`
3. Interactive Swagger docs: `http://127.0.0.1:8000/docs`
4. *(Optional)* Seed the default development tenant (`default` / `admin@localhost`):
   ```powershell
   # PowerShell
   Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/api/v1/seed
   ```
   ```bash
   # macOS / Linux
   curl -X POST http://127.0.0.1:8000/api/v1/seed
   ```

> **Leave Terminal 1 running.** Closing it stops port `8000` and causes `net::ERR_CONNECTION_REFUSED` in the frontend apps.

---

#### Step A.3 — Start the Client Web Portal (`apps/client-portal`)

Open **Terminal 2**:

```bash
cd apps/client-portal
npm install      # First time only
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

#### Step A.4 — Start the Chat App & Embeddable Widget (`apps/chat`)

Open **Terminal 3**:

```bash
cd apps/chat
npm install      # First time only
npm run dev
```

- Standalone chat interface: **`http://localhost:5175`**
- Embeddable widget loader script: **`http://localhost:5175/embed.js`**

---

#### Step A.5 — Start the Admin Desktop App (`apps/desktop`) *(Optional)*

Open **Terminal 4**:

```bash
cd apps/desktop
npm install      # First time only
```

Choose one launch option:
- **Browser preview only** (`http://localhost:1420`):
  ```bash
  npm run dev
  ```
- **Full Native Tauri Desktop Window** (requires Rust toolchain):
  ```bash
  npm run tauri dev
  ```

---

### Mode B: Full-Stack Docker Startup (All-in-One)

`docker-compose.yml` defines multi-stage production builds and internal networking (`rag-network`) for **Redis**, **Qdrant**, **MinIO**, **API**, **Client Portal**, and **Chat Widget**.

From the **repository root** (with Docker Desktop running and root `.env` configured):

- **Using Cloud NeonDB + Dockerized Apps & Infra:**
  ```bash
  docker compose up -d --build
  ```
- **100% Offline Local Stack (includes PostgreSQL 16 container):**
  Ensure `DATABASE_URL` and `DATABASE_URL_SYNC` in `.env` point to the Docker `postgres` service hostname (`postgresql+asyncpg://raguser:ragpassword@postgres:5432/ragdb` and `postgresql://raguser:ragpassword@postgres:5432/ragdb`), then run:
  ```bash
  docker compose --profile local-db up -d --build
  ```

> **Note on LLM Keys in Docker Mode:** `docker-compose.yml` forwards `DATABASE_URL`, `DATABASE_URL_SYNC`, `LLM_PROVIDER`, `LLM_MODEL`, `EMBEDDING_PROVIDER`, and `EMBEDDING_MODEL` from `.env`. If using non-mock providers (`gemini`, `openai`, `openrouter`, `anthropic`) inside the container, also store provider API keys in your chatbot configs via the Client Portal (encrypted at rest) or add the corresponding key environment variables under `services.api.environment` in `docker-compose.yml`.

**Verify container status & logs:**

```bash
docker compose ps
docker compose logs -f api
```

Once healthy, open:
- API Docs: `http://localhost:8000/docs`
- API Deep Health: `http://localhost:8000/api/v1/health`
- Client Portal: `http://localhost:5173`
- Chat Widget: `http://localhost:5175`

**Stop all containers:**

```bash
docker compose down
```

---

## 5. Step 3 — First-Time End-to-End Walkthrough

Once **Backend API (`:8000`)**, **Client Portal (`:5173`)**, and **Chat App (`:5175`)** are running:

1. **Sign In & Onboard Business**:
   - Open `http://localhost:5173`, sign in (Google SSO or email/password), and complete the Business Setup modal (`POST /api/v1/tenants/onboard`).
   - Copy your tenant's **API Key** (`pf_live_...`) from the **Credentials** view.
2. **Create a Knowledge Base & Upload Documents**:
   - Open **Knowledge Bases** → create a new Knowledge Base → upload a `.pdf`, `.docx`, `.csv`, `.txt`, or `.html` file.
   - Wait for ingestion, chunking, and Qdrant vector indexing to reach `ready`.
3. **Create & Configure a Chatbot**:
   - Open **Chatbots** → create a chatbot, bind your Knowledge Base, choose your LLM provider/model & retrieval strategy (`hybrid` recommended), and save.
4. **Test Live Chat or Embed Widget**:
   - Click **Embed on Website** in the Client Portal to generate your `<script src="http://localhost:5175/embed.js" ...>` snippet or click **Open preview standalone**.
   - Alternatively, put your tenant API key (`VITE_FORTUNA_API_KEY`) into `apps/chat/.env` (or enter it in the Chat UI Credentials modal / pass `?bot=<id>&key=<key>` in the URL), restart `apps/chat`, and chat directly at `http://localhost:5175`.

---

## 6. Verification & Automated Test Commands

Run these checks anytime to confirm codebase health:

| Check | Command | Expected Result |
| :--- | :--- | :--- |
| **Backend Test Suite** | `cd apps/api && .\.venv\Scripts\pytest.exe -v` *(Windows)* / `./.venv/bin/pytest -v` *(Unix)* | All 42 tests pass (`42 passed`) |
| **Client Portal Build** | `cd apps/client-portal && npm run build` | Clean Vite + TypeScript build into `dist/` |
| **Chat Widget Build** | `cd apps/chat && npm run build` | Clean Vite + chunked bundle into `dist/` |
| **Desktop Frontend Build** | `cd apps/desktop && npm run build` | Clean Vite + code-split build into `dist/` |
| **Tauri Rust Check** | `cd apps/desktop/src-tauri && cargo check` | Clean Rust compilation with 0 errors |
| **Docker Compose Config** | `docker compose config` | Validated compose YAML with exit code `0` |

---

## 7. Troubleshooting Common Errors

### `net::ERR_CONNECTION_REFUSED` on `http://127.0.0.1:8000/...`
- **Cause:** The FastAPI backend is not running on port `8000`.
- **Fix:** Start the API server from `apps/api/` (see **Step A.2**) or run `docker compose up -d`. Confirm `http://127.0.0.1:8000/health` returns `{"status":"ok"}`.

### Client Portal calls `https://your-backend-api.onrender.com` instead of `localhost`
- **Cause:** `apps/client-portal/.env` is missing or still uses the `.env.example` placeholder URL.
- **Fix:** Ensure `apps/client-portal/.env` contains `VITE_API_BASE_URL=http://127.0.0.1:8000`, then restart `npm run dev`.

### API starts with fallback `localhost/ragdb` instead of values from `.env`
- **Cause:** `uvicorn` was launched from the repository root instead of `apps/api/`.
- **Fix:** `cd apps/api` first before running `uvicorn app.main:app ...` so `env_file="../../.env"` resolves to the project root `.env`.

### `/api/v1/health` reports `"status": "degraded"`
- **Cause:** One or more backing services (`database`, `qdrant`, `redis`, `minio`) cannot be reached.
- **Fix:** Check `"services"` in the JSON response:
  - Ensure Docker Desktop is running and `docker compose ps` shows `rag-redis`, `rag-qdrant`, and `rag-minio` as `healthy`.
  - Verify `DATABASE_URL` in root `.env` (check NeonDB internet access/SSL, or ensure `rag-postgres` is running if using local Postgres).

### `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`
- **Cause:** Docker Desktop is installed, but the Docker Engine is not started.
- **Fix:** Open **Docker Desktop**, wait until the engine status shows running, and re-run `docker compose up -d ...`.

### Port Already in Use (`8000`, `5173`, `5175`, `1420`, `6333`, `6379`, `9000`)
- **Cause:** An older terminal session or Docker container is already bound to that port.
- **Fix:** Check active containers with `docker ps`, or inspect local listeners:
  - Windows (`pwsh`): `Get-NetTCPConnection -LocalPort 8000`
  - macOS / Linux: `lsof -i :8000`
