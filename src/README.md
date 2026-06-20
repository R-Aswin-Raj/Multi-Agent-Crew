# 🧠 Backend Documentation — `src/`

> **Multi-Agent Research Crew** — A Python backend where three AI agents collaborate
> sequentially to research, write, and polish professional briefings on any topic.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [AI Models Used](#-ai-models-used)
- [File-by-File Breakdown](#-file-by-file-breakdown)
  - [config.py — Configuration Hub](#1-configpy--configuration-hub)
  - [llm.py — Chat Client](#2-llmpy--chat-client)
  - [embeddings.py — Embedding Client](#3-embeddingspy--embedding-client)
  - [app.py — CLI Entry Point](#4-apppy--cli-entry-point)
  - [server.py — Flask API Server](#5-serverpy--flask-api-server)
- [Environment Variables](#-environment-variables)
- [How the Agent Pipeline Works](#-how-the-agent-pipeline-works)
- [Python Packages Used](#-python-packages-used)
- [What You Can Do With This](#-what-you-can-do-with-this)
- [Improvements & Roadmap](#-improvements--roadmap)

---

## Overview

This backend is written **without any AI agent framework** (no LangChain, no CrewAI, no LangGraph) on purpose. Every piece of the multi-agent orchestration is visible in plain Python — making it the ideal starting point for understanding how AI agents work together before you add framework complexity.

### Key Idea

```
User enters a topic
        │
        ▼
  ┌─────────────┐       ┌──────────────┐       ┌──────────────┐
  │  Researcher │ ───▶ │    Writer    │ ───▶  │   Reviewer   │
  │  (5 facts)  │       │(3-para draft)│       │  (polished)  │
  └─────────────┘       └──────────────┘       └──────────────┘
                                                      │
                                                      ▼
                                              Final Briefing
```

Each "agent" is just a Python function with its own **system prompt** that tells the AI what role to play. The output of each agent flows into the next one as input.

---

## Architecture

```
src/
├── __init__.py         ← Package marker (makes src/ importable)
├── config.py           ← Reads .env, picks local vs cloud backend
├── llm.py              ← Sends prompts to the chosen LLM, returns text
├── embeddings.py       ← Converts text to numerical vectors (for RAG)
├── app.py              ← CLI entry point — runs the 3-agent pipeline in terminal
├── server.py           ← Flask web server — runs the same pipeline via HTTP/SSE
└── requirements.txt    ← Python package dependencies
```

---

## 🤖 AI Models Used

This project supports **two LLM backends**, switchable with a single environment variable:

### Option 1: Local — Ollama + Qwen3 8B

| Property | Value |
|----------|-------|
| **Chat Model** | `qwen3:8b` (Alibaba's Qwen3, 8 billion parameters) |
| **Embedding Model** | `nomic-embed-text` (Nomic AI's text embedder) |
| **Runtime** | [Ollama](https://ollama.com) — runs models locally on your machine |
| **API Endpoint** | `http://localhost:11434/v1` (OpenAI-compatible) |
| **Cost** | 🟢 **Free** — no API key needed, runs offline |
| **Privacy** | 🟢 All data stays on your machine |
| **Speed** | Depends on your GPU (typically 20-40 tokens/sec on modern GPU) |

**How to set up:**
```bash
# 1. Install Ollama from https://ollama.com
# 2. Pull the models:
ollama pull qwen3:8b
ollama pull nomic-embed-text
# 3. Ollama runs automatically on port 11434
```

### Option 2: Cloud — Google Gemini Flash

| Property | Value |
|----------|-------|
| **Chat Model** | `gemini-2.5-flash` (Google's fast, efficient model) |
| **Embedding Model** | `text-embedding-004` (Google's text embedder) |
| **Runtime** | Google's cloud API |
| **API Endpoint** | `https://generativelanguage.googleapis.com/v1beta/openai/` |
| **Cost** | 🟢 **Free tier** — no credit card required |
| **Privacy** | 🟡 Data sent to Google's servers |
| **Speed** | Very fast (Google's infrastructure) |

**How to set up:**
```bash
# 1. Get a free API key (no card): https://aistudio.google.com/apikey
# 2. In your .env file:
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
```

### Why OpenAI-Compatible?

Both Ollama and Gemini expose an **OpenAI-compatible REST API**, meaning we use the same `openai` Python library to talk to both. The only difference is the URL, API key, and model name — which `config.py` handles automatically.

---

## 📁 File-by-File Breakdown

### 1. `config.py` — Configuration Hub

**Purpose:** Reads your `.env` file and makes all settings available as a single `settings` object that every other module imports.

#### Key Class: `Settings`

```python
class Settings:
    provider = os.getenv("LLM_PROVIDER", "local").lower()
    embed_provider = os.getenv("EMBED_PROVIDER", provider).lower()
    # ... model names, URLs, API keys ...
```

| Attribute | What it does | Default |
|-----------|-------------|---------|
| `provider` | Which backend to use for chat: `"local"` or `"gemini"` | `"local"` |
| `embed_provider` | Which backend to use for embeddings (can differ from chat) | Same as `provider` |
| `local_model` | Ollama chat model name | `"qwen3:8b"` |
| `local_embed_model` | Ollama embedding model name | `"nomic-embed-text"` |
| `ollama_base_url` | Ollama API endpoint | `"http://localhost:11434/v1"` |
| `gemini_model` | Gemini chat model name | `"gemini-2.5-flash"` |
| `gemini_embed_model` | Gemini embedding model name | `"text-embedding-004"` |
| `gemini_api_key` | Your Gemini API key | `""` (empty) |
| `gemini_base_url` | Gemini API endpoint | Google's OpenAI-compatible URL |

#### Properties (computed values):

- **`chat_model`** → Returns the correct model name based on which provider is active
- **`embed_model`** → Same idea, but for the embedding provider

#### How `.env` loading works:

```python
load_dotenv(Path(__file__).resolve().parent.parent / ".env")
```

This line finds the `.env` file in the **project root** (one directory above `src/`), so you never have to worry about where Python is running from.

---

### 2. `llm.py` — Chat Client

**Purpose:** Sends prompts to whichever LLM is configured and returns clean text responses.

#### Functions:

| Function | What it does |
|----------|-------------|
| `_client()` → `OpenAI` | Creates the right OpenAI client pointing at either Ollama or Gemini |
| `_strip_thinking(text)` → `str` | Removes `<think>...</think>` blocks that Qwen3 can emit |
| `chat(messages, ...)` → `str` | Sends a full chat conversation, returns the assistant's reply |
| `ask(prompt, system, ...)` → `str` | Convenience shortcut for single-turn questions |

#### `_client()` — The Backend Switch

```python
def _client() -> OpenAI:
    if settings.provider == "local":
        return OpenAI(base_url=settings.ollama_base_url, api_key="ollama")
    if settings.provider == "gemini":
        return OpenAI(base_url=settings.gemini_base_url, api_key=settings.gemini_api_key)
```

This is the **core trick**: both backends speak the same OpenAI API format, so we use the same library and just change the URL and key.

> **Note:** Ollama ignores the API key but the `openai` library requires a non-empty string, so we pass `"ollama"` as a dummy value.

#### `_strip_thinking(text)` — Cleaning Qwen3 Output

Qwen3 sometimes wraps its reasoning in `<think>...</think>` tags (chain-of-thought). This function strips them out so you only see the final answer:

```python
re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()
```

#### `chat(messages, temperature, max_tokens)` — Full Conversation

Sends a list of messages (with roles like `system`, `user`, `assistant`) to the LLM:

- **`temperature`** (default `0.2`) — Controls randomness. Lower = more deterministic. We keep it low for factual research.
- **`max_tokens`** (default `1024`) — Maximum response length
- **`**kwargs`** — Any extra parameters passed through to the OpenAI API

#### `ask(prompt, system)` — Quick Single-Turn Helper

A convenience wrapper that builds the message list for you:

```python
ask("What is RAG?", system="You are an AI expert.")
# Equivalent to:
chat([
    {"role": "system", "content": "You are an AI expert."},
    {"role": "user", "content": "What is RAG?"}
])
```

---

### 3. `embeddings.py` — Embedding Client

**Purpose:** Converts text into numerical vectors (lists of floats) that represent meaning. Used for similarity search in RAG (Retrieval-Augmented Generation) systems.

#### Functions:

| Function | What it does |
|----------|-------------|
| `_client()` → `OpenAI` | Creates the right client for the embedding provider |
| `embed(texts)` → `list[list[float]]` | Converts one or more text strings into embedding vectors |

#### `embed(texts)` — Convert Text to Vectors

```python
embed("Hello world")           # Returns [[0.012, -0.045, ...]]
embed(["Hello", "Goodbye"])    # Returns [[...], [...]]
```

> ⚠️ **Important:** Embedding vectors are model-specific. You must use the **same model** for storing and querying vectors, or similarity search results will be garbage.

#### When is this used?

The embedding module isn't used by the 3-agent pipeline directly. It's a shared utility for **RAG projects** (retrieval-augmented generation) that might use this backend — like feeding documents into a vector database for semantic search.

---

### 4. `app.py` — CLI Entry Point

**Purpose:** Runs the 3-agent pipeline in your terminal with colorized output.

#### Agent Functions:

| Function | Role | System Prompt | What it receives | What it produces |
|----------|------|---------------|------------------|------------------|
| `researcher(topic)` | 🔍 Researcher | "You are a meticulous research assistant. Be accurate and concise." | The raw topic string | 5 key factual points, one per line |
| `writer(topic, notes)` | ✍️ Writer | "You are a professional writer who explains things simply." | The topic + researcher's notes | A clear 3-paragraph briefing |
| `reviewer(draft)` | 🔎 Reviewer | "You are a sharp editor." | The writer's draft | Improved text with better clarity, flow, and accuracy |

#### `run(topic)` — The Orchestration Loop

This is the heart of the multi-agent system:

```python
def run(topic: str) -> str:
    notes = researcher(topic)     # Step 1: Research
    draft = writer(topic, notes)  # Step 2: Write (using research)
    final = reviewer(draft)       # Step 3: Review (using draft)
    return final
```

Each step uses `rich` for colored terminal output (cyan for researcher, green for writer, magenta for reviewer).

#### Running from command line:

```bash
# With a custom topic:
python -m src.app "the impact of vector databases on enterprise AI"

# With the default topic:
python -m src.app
# → Uses: "How retrieval-augmented generation helps enterprises"
```

---

### 5. `server.py` — Flask API Server

**Purpose:** Exposes the same 3-agent pipeline as a web API with **real-time streaming** via Server-Sent Events (SSE), so the React UI can show each agent's progress live.

#### Routes:

| Method | Endpoint | What it does |
|--------|----------|-------------|
| `GET` | `/api/health` | Returns `{"status": "ok"}` — for checking if the server is alive |
| `GET` | `/api/config` | Returns the current provider, model, and embedding info |
| `POST` | `/api/run` | Runs the 3-agent pipeline and **streams** results via SSE |

#### How SSE Streaming Works:

Instead of waiting for all 3 agents to finish and returning one big JSON response, the server sends **events as they happen**:

```
event: agent_start
data: {"agent": "researcher", "message": "Gathering key facts..."}

event: agent_done
data: {"agent": "researcher", "output": "1. Vector databases store...\n2. ..."}

event: agent_start
data: {"agent": "writer", "message": "Drafting briefing..."}

...and so on until...

event: complete
data: {"topic": "...", "notes": "...", "draft": "...", "final": "..."}
```

The React UI reads this stream and updates each agent card in real time.

#### SSE Event Types:

| Event | When it fires | Data fields |
|-------|--------------|-------------|
| `agent_start` | An agent begins working | `agent`, `label`, `message` |
| `agent_done` | An agent finishes | `agent`, `label`, `output` |
| `complete` | All 3 agents are done | `topic`, `notes`, `draft`, `final` |
| `error` | Something goes wrong | `message`, `traceback` |

#### Key Helper:

```python
def _sse_event(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"
```

This formats data into the SSE protocol (event name + JSON data + double newline).

#### CORS:

The server uses `flask-cors` to allow the React dev server (port 5173) to make requests to the Flask server (port 5000).

---

## 🔧 Environment Variables

All configuration lives in a `.env` file at the project root. Copy `.env.example` to `.env` and customize:

| Variable | Purpose | Values | Default |
|----------|---------|--------|---------|
| `LLM_PROVIDER` | Which AI backend to use for chat | `local` or `gemini` | `local` |
| `EMBED_PROVIDER` | Which AI backend for embeddings | `local` or `gemini` | Same as `LLM_PROVIDER` |
| `LOCAL_MODEL` | Ollama chat model | Any Ollama model name | `qwen3:8b` |
| `LOCAL_EMBED_MODEL` | Ollama embedding model | Any Ollama embed model | `nomic-embed-text` |
| `OLLAMA_BASE_URL` | Ollama API URL | URL | `http://localhost:11434/v1` |
| `GEMINI_API_KEY` | Google AI Studio API key | Your key | *(empty)* |
| `GEMINI_MODEL` | Gemini chat model | Gemini model name | `gemini-2.5-flash` |
| `GEMINI_EMBED_MODEL` | Gemini embedding model | Gemini embed model | `text-embedding-004` |
| `GEMINI_BASE_URL` | Gemini API URL | URL | Google's OpenAI-compat URL |

---

## 🔄 How the Agent Pipeline Works

Here's exactly what happens when you enter a topic:

### Step 1: Researcher Agent

```
System prompt: "You are a meticulous research assistant. Be accurate and concise."
User prompt:   "List 5 key, factual points about: {topic}. One line each, no preamble."
```

**Output:** 5 bullet points of factual information. The system prompt ensures accuracy, and "no preamble" prevents filler text like "Sure! Here are 5 points..."

### Step 2: Writer Agent

```
System prompt: "You are a professional writer who explains things simply."
User prompt:   "Using these notes:\n{researcher_output}\n\nWrite a clear 3-paragraph briefing on '{topic}'."
```

**Output:** A structured 3-paragraph briefing that synthesizes the research into readable prose. The researcher's raw notes are passed directly as context.

### Step 3: Reviewer Agent

```
System prompt: "You are a sharp editor."
User prompt:   "Improve this draft for clarity, flow, and accuracy. Return ONLY the improved text:\n\n{writer_output}"
```

**Output:** The polished final briefing. "Return ONLY the improved text" prevents the reviewer from adding commentary like "Here's the improved version..."

### Why This Pattern Works

- Each agent has a **narrow focus** — research, write, or review — which produces better results than asking one LLM to do everything
- The **system prompt** controls the AI's persona, tone, and behavior
- The **sequential hand-off** ensures each step builds on verified output from the previous step
- This is the same pattern that CrewAI and LangGraph automate — but here you can see every line

---

## 📦 Python Packages Used

| Package | Version | What it does |
|---------|---------|-------------|
| `openai` | ≥ 1.40.0 | Official OpenAI Python client — talks to Ollama and Gemini via their OpenAI-compatible endpoints |
| `python-dotenv` | ≥ 1.0.0 | Reads `.env` files and loads them as environment variables |
| `rich` | ≥ 13.0.0 | Beautiful terminal output — colors, bold text, progress indicators |
| `flask` | ≥ 3.0.0 | Lightweight web framework for the API server |
| `flask-cors` | ≥ 5.0.0 | Adds CORS headers so the React frontend (different port) can call the API |

---

## 🚀 What You Can Do With This

### Out of the box:

- **Research any topic** — Enter any subject and get a polished 3-paragraph briefing
- **Switch AI providers** — Use local Ollama (free, private, offline) or cloud Gemini (fast, free tier)
- **Use the CLI or Web UI** — Terminal for quick use, React UI for a visual experience
- **Modify agent prompts** — Edit the system prompts in `app.py` or `server.py` to change agent behavior
- **Add more agents** — Create new functions following the same pattern

### Extend it:

- **Custom agent chains** — Add a "Translator" agent that translates the final briefing
- **Different output formats** — Make the writer produce slides, emails, or executive summaries
- **Multi-topic research** — Run multiple topics in parallel
- **Context injection** — Feed in your own documents before the researcher step
- **API integration** — Build a Slack bot, Discord bot, or email automation on top of the Flask API

---

## 🛣️ Improvements & Roadmap

### Short-term improvements (easy to implement):

| Improvement | Difficulty | Description |
|-------------|-----------|-------------|
| **Token-by-token streaming** | 🟡 Medium | Stream each agent's output word-by-word instead of waiting for the complete response |
| **Chat history** | 🟢 Easy | Save past briefings to a local SQLite database |
| **Retry logic** | 🟢 Easy | Automatically retry if an LLM call fails (network timeout, rate limit) |
| **Input validation** | 🟢 Easy | Validate topic length, block empty/malicious inputs |
| **Configurable agent count** | 🟡 Medium | Let users pick which agents to run (skip reviewer, add translator, etc.) |
| **Timeout handling** | 🟢 Easy | Set a maximum wait time per agent to prevent hanging |

### Medium-term improvements:

| Improvement | Difficulty | Description |
|-------------|-----------|-------------|
| **Tool use / Function calling** | 🟡 Medium | Give agents tools (web search, calculator, Wikipedia) via OpenAI function calling |
| **Migrate to LangGraph** | 🟡 Medium | Model the crew as a state graph with conditional edges, loops, and checkpointing |
| **Migrate to CrewAI** | 🟡 Medium | Define agents with roles, goals, backstories — let the framework handle orchestration |
| **Tracing with Langfuse** | 🟡 Medium | Add observability to see latency, token usage, and prompt quality for each agent |
| **WebSocket instead of SSE** | 🟡 Medium | Bi-directional communication for richer UI interactions |

### Long-term improvements:

| Improvement | Difficulty | Description |
|-------------|-----------|-------------|
| **GraphRAG layer** | 🔴 Hard | Extract entities and relationships into a knowledge graph (Neo4j) for multi-hop reasoning |
| **Human-in-the-loop** | 🟡 Medium | Let users review and edit each agent's output before passing it to the next |
| **Multi-modal agents** | 🔴 Hard | Agents that can process images, PDFs, and audio alongside text |
| **Parallel agent execution** | 🟡 Medium | Run independent agents concurrently instead of sequentially |
| **Agent memory** | 🔴 Hard | Persistent memory across sessions using vector stores |
| **Authentication & multi-user** | 🟡 Medium | Add user accounts, rate limiting, and session isolation |
| **Deployment** | 🟡 Medium | Docker containerization, cloud deployment (Railway, Render, Fly.io) |

---

## 🧪 Testing & Smoke Tests

```bash
# Test the LLM connection:
python -m src.llm
# → Should print the provider, model, and a short friendly sentence

# Test the full pipeline (CLI):
python -m src.app "quantum computing basics"
# → Should show researcher → writer → reviewer output in color

# Test the API server:
python -m src.server
# → Should start on http://localhost:5000
# Then in another terminal:
curl http://localhost:5000/api/health
# → {"status": "ok", "timestamp": ...}
```

---

*Built with ❤️ as a learning project for understanding multi-agent AI orchestration from scratch.*
