# Multi-Agent Research Crew

Three agents collaborate on a topic: **Researcher → Writer → Reviewer**. Written
without a framework on purpose — so you can see exactly how agent orchestration
works before reaching for a library. Switchable between local and cloud.

## Features
- Three role-specialized agents, each with its own system prompt
- Output of each agent feeds directly into the next
- **React UI** with real-time streaming via Server-Sent Events
- Colorized terminal output showing each stage clearly (CLI mode)
- Runs on local Qwen3 8B or cloud Gemini

---

## 📸 Screenshots

### Landing Page
> Clean, minimal dark UI with a glassmorphism header and gradient "Run Crew" button — ready for any research topic.

![Landing Page — empty state](ui/docs/images/landing_page.png)

### Topic Entered
> After typing a topic, the input highlights and the gradient submit button activates.

![Topic entered — ready to run](ui/docs/images/input_filled.png)

### Agents Working
> The 3-agent pipeline in action — the Researcher is complete, the Writer is processing, and the Reviewer is waiting. Animated connector arrows show data flowing between stages.

![Pipeline running — agents collaborating in real time](ui/docs/images/pipeline_running.png)

### Final Briefing
> All three agents have finished. The polished briefing appears with a rainbow gradient border and a one-click copy button.

![Result complete — final briefing with copy button](ui/docs/images/result_complete.png)

---

## Folder Structure
```
Multi Agent Crew/
├── src/                    ← Python backend
│   ├── __init__.py
│   ├── config.py           ← Switchable LLM configuration
│   ├── llm.py              ← Chat client (Ollama / Gemini)
│   ├── embeddings.py       ← Embedding client
│   ├── app.py              ← CLI entry point
│   └── server.py           ← Flask API with SSE streaming
├── requirements.txt        ← Python dependencies
├── ui/                     ← React frontend (Vite)
│   ├── src/
│   │   ├── components/     ← Header, TopicInput, AgentPipeline, etc.
│   │   ├── App.jsx
│   │   └── index.css
│   ├── index.html
│   └── package.json
├── .venv/                  ← Python virtual environment
├── .env.example
├── .env                    ← Your local config (gitignored)
└── .gitignore
```

## Setup
```bash
# 1. Python backend
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS / Linux
pip install -r requirements.txt
cp .env.example .env

# 2. React UI
cd ui
npm install
```

## Run

### Option A: Web UI (recommended)
```bash
# Terminal 1 — start the Flask API server
.venv\Scripts\activate
python -m src.server

# Terminal 2 — start the React dev server
cd ui
npm run dev
```
Open **http://localhost:5173** in your browser.

### Option B: CLI only
```bash
.venv\Scripts\activate
python -m src.app "your topic here"
```

## How it works
Each "agent" is a Python function with a focused system prompt. The researcher
gathers facts, the writer drafts a briefing, the reviewer sharpens it. That
sequential hand-off *is* multi-agent orchestration in its simplest form — which
makes it the best starting point before adding framework complexity.

The Flask server streams progress via **Server-Sent Events (SSE)**, so the React
UI shows each agent's status and output in real time.

## Tech stack
**Backend:** Python · Flask · rich · OpenAI-compatible client
**Frontend:** React · Vite · Vanilla CSS
*Local: Ollama + Qwen3 8B*
*Cloud: Google Gemini Flash (free tier)*

## Roadmap / Future Plans

Planned upgrades, grouped by theme. Each note points to where the work would live
so the project can grow without rewrites.

### 🔍 Observability & Logging

- **`src/logger.py`** — central, structured logging via Python's `logging`, writing
  to a gitignored **`logs/`** directory (rotating file handler + colorized console).
- Log every agent stage with a per-run **trace ID** so one crew run is greppable end-to-end.
- Track **token usage, latency, and estimated cost** per agent and per run.

### 🔐 Authentication & Security

- **`src/auth.py`** — API-key or JWT auth guarding the Flask endpoints (especially `/api/run`).
- **Rate limiting** (e.g. Flask-Limiter) to protect the LLM backend from abuse.
- **Tighten CORS** — currently open to all origins; restrict to the known UI origin.
- **Input validation** — length caps and sanitization on the `topic` before it hits a prompt.
- Keep secrets strictly in env / a secrets manager, and never log API keys.

### 🗄️ Persistence & History

- Store past runs (topic + each agent's output) in **SQLite** (or the already-gitignored `chroma_db/`).
- A **History** view in the UI to revisit, copy, or re-run previous briefings.

### 🧠 RAG & Smarter Agents

- Wire the existing **`embeddings.py`** into a real retrieval step: ingest documents into a
  Chroma vector store so the Researcher can cite real sources.
- Add a **Fact-Checker / Critic** agent and an optional Writer ↔ Reviewer revision loop.
- **Token-by-token streaming** from the LLM, not just per-stage SSE events.

### 🏗️ Orchestration Upgrade

- Migrate the manual hand-off to **CrewAI or LangGraph** once the framework-free version is
  well understood (graph routing, retries, parallel agents).
- **Retry + timeout + model fallback** (local → cloud) around LLM calls.

### 🧪 Quality & Delivery

- **`tests/`** with pytest (mock the LLM client) + **GitHub Actions** CI.
- **Dockerfile** + `docker-compose` (backend + UI + Ollama) for one-command startup.
- Serve via a production WSGI server (**gunicorn**) instead of the Flask dev server.

### 💅 UI Enhancements

- Provider/model **selector in the UI** (driven by `/api/config`).
- **Editable agent prompts** from the frontend.
- **Export** briefings to Markdown / PDF, copy-to-clipboard, and a dark mode.
