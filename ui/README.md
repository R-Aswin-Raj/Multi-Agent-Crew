# 🎨 Frontend Documentation — `ui/`

> **Multi-Agent Research Crew UI** — A premium React interface that lets you watch
> three AI agents collaborate in real time on any research topic.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [Architecture & Components](#-architecture--components)
  - [App.jsx — Main Orchestrator](#1-appjsx--main-orchestrator)
  - [Header.jsx — Navigation Bar](#2-headerjsx--navigation-bar)
  - [TopicInput.jsx — Search Input](#3-topicinputjsx--search-input)
  - [AgentPipeline.jsx — Pipeline Visualizer](#4-agentpipelinejsx--pipeline-visualizer)
  - [AgentCard.jsx — Individual Agent](#5-agentcardjsx--individual-agent)
  - [ResultPanel.jsx — Final Output](#6-resultpaneljsx--final-output)
- [Design System](#-design-system)
- [How Real-Time Streaming Works](#-how-real-time-streaming-works)
- [How to Use the UI](#-how-to-use-the-ui)
- [Component State Machine](#-component-state-machine)
- [File Structure](#-file-structure)
- [Improvements & Ideas](#-improvements--ideas)

---

## Overview

This is a **React + Vite** single-page application that provides a visual interface to the Multi-Agent Research Crew backend. Instead of reading terminal output, you can:

- **Watch agents work in real time** — see each agent's status change from Waiting → Processing → Complete
- **Read each agent's output** — expand any agent card to see what it produced
- **Copy the final briefing** — one-click copy of the polished result
- **See your LLM provider** — the header shows whether you're using local Ollama or cloud Gemini

The UI communicates with the Flask backend via **Server-Sent Events (SSE)**, so updates appear instantly without page refreshes.

---

## 📸 Screenshots

### Landing Page — Empty State
*The initial view when you first open the app. Clean, minimal, with an inviting input field.*

![Landing Page](docs/images/landing_page.png)

### Topic Entered — Ready to Run
*After typing a research topic. The gradient "Run Crew" button activates.*

![Input Filled](docs/images/input_filled.png)

### Pipeline Running — Agents Working
*The 3-agent pipeline in action. The Researcher is done, the Writer is processing, and the Reviewer is waiting.*

![Pipeline Running](docs/images/pipeline_running.png)

### Result Complete — Final Briefing
*All three agents have finished. The polished final briefing appears with a rainbow gradient border and copy button.*

![Result Complete](docs/images/result_complete.png)

---

## 🛠️ Tech Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| **React** | 19.x | UI component framework |
| **Vite** | 8.x | Lightning-fast dev server & bundler |
| **JavaScript (JSX)** | ES2024 | Component language |
| **Vanilla CSS** | — | All styling — no Tailwind, no CSS-in-JS |
| **Google Fonts** | — | Inter (UI text) + JetBrains Mono (code/output) |
| **Fetch API + ReadableStream** | — | SSE streaming from Flask backend |

### Why Vite?

Vite provides **instant hot-module replacement (HMR)** — when you edit a component, the browser updates in under 100ms without a full page reload. It's the fastest React dev experience available.

### Why Vanilla CSS?

No build-time CSS processing needed. Full control over the design system. Each component has its own `.css` file, keeping styles co-located and easy to modify.

---

## 🏗️ Architecture & Components

```
App.jsx ─── orchestrates everything
  ├── Header.jsx ─── logo, title, provider badge
  ├── TopicInput.jsx ─── input field + submit button
  ├── AgentPipeline.jsx ─── 3 cards with connectors
  │   ├── AgentCard.jsx ─── Researcher
  │   ├── AgentCard.jsx ─── Writer
  │   └── AgentCard.jsx ─── Reviewer
  └── ResultPanel.jsx ─── final briefing + copy button
```

---

### 1. `App.jsx` — Main Orchestrator

**What it does:** The root component that manages all application state and handles communication with the Flask backend.

#### State Variables:

| State | Type | What it tracks |
|-------|------|----------------|
| `provider` | `string \| null` | Current LLM provider (`"local"` or `"gemini"`) |
| `model` | `string \| null` | Current model name (e.g., `"qwen3:8b"`) |
| `isRunning` | `boolean` | Whether the agent pipeline is currently executing |
| `currentTopic` | `string` | The topic the user submitted |
| `agentStates` | `object` | Status of each agent: `{ researcher: {status, output, message}, ... }` |
| `finalText` | `string` | The completed final briefing text |
| `error` | `string` | Error message if something went wrong |

#### Key Functions:

| Function | What it does |
|----------|-------------|
| `useEffect` (on mount) | Fetches `/api/config` to learn which LLM provider is active |
| `runCrew(topic)` | Resets state, POSTs to `/api/run`, and reads the SSE stream |
| `handleSSEEvent(eventType, data)` | Updates component state based on incoming SSE events |

#### How `runCrew` works:

1. Resets all state (clears previous results, sets `isRunning = true`)
2. Sends a `POST /api/run` request with `{ topic }` in the body
3. Uses `response.body.getReader()` to read the response as a stream
4. Parses each SSE chunk (splits on `\n\n`, extracts `event:` and `data:` lines)
5. Calls `handleSSEEvent` for each parsed event
6. Sets `isRunning = false` when the stream ends

---

### 2. `Header.jsx` — Navigation Bar

**What it does:** Sticky header at the top of the page showing the app branding and current LLM configuration.

#### Props:

| Prop | Type | What it shows |
|------|------|--------------|
| `provider` | `string` | `"local"` → shows 🖥️ Ollama; `"gemini"` → shows ☁️ Gemini |
| `model` | `string` | The model name displayed next to the provider |

#### Visual Features:

- **Glassmorphism** — semi-transparent background with backdrop blur
- **Gradient text** — the title "Multi-Agent Research Crew" has a subtle purple gradient
- **Provider badge** — shows the current LLM backend with an icon
- **Sticky positioning** — stays visible when you scroll down

---

### 3. `TopicInput.jsx` — Search Input

**What it does:** A form with a text input and submit button for entering research topics.

#### Props:

| Prop | Type | What it does |
|------|------|-------------|
| `onSubmit` | `function(topic)` | Called when the user submits a topic |
| `isRunning` | `boolean` | Disables the input and button while agents are working |

#### Visual Features:

- **Gradient submit button** — blue-to-purple gradient that shifts on hover
- **Focus ring** — purple glow outline when the input is focused
- **Loading state** — button shows ⏳ "Running..." with animated gradient while agents work
- **Responsive** — stacks vertically on mobile screens
- **Hint text** — "💡 Enter any topic and watch three AI agents collaborate in real time"

#### User Interaction Flow:

```
1. User types a topic → input value updates
2. User presses Enter or clicks "→ Run Crew"
3. Form validates (non-empty, not already running)
4. Calls onSubmit(topic) → triggers runCrew in App.jsx
5. Input + button become disabled during execution
```

---

### 4. `AgentPipeline.jsx` — Pipeline Visualizer

**What it does:** Renders the three agent cards with animated connector arrows between them.

#### Props:

| Prop | Type | What it contains |
|------|------|-----------------|
| `agentStates` | `object` | `{ researcher: {status, output, message}, writer: {...}, reviewer: {...} }` |

#### Agent Definitions (hardcoded):

| Agent | Icon | Color | Role Description |
|-------|------|-------|-----------------|
| 🔍 Researcher | Blue (`hsl(200, 90%, 60%)`) | "Gathers key facts & data points" |
| ✍️ Writer | Green (`hsl(150, 80%, 55%)`) | "Drafts a clear briefing" |
| 🔎 Reviewer | Purple (`hsl(280, 80%, 65%)`) | "Polishes for clarity & accuracy" |

#### Connector Arrows:

Between each card is a vertical connector line with an arrow tip. When an agent completes:
- The line fills with a gradient animation (flows downward)
- The arrow tip changes to accent purple
- This visually shows the data "flowing" from one agent to the next

---

### 5. `AgentCard.jsx` — Individual Agent

**What it does:** Displays a single agent's status, name, role, and output. This is the most visually dynamic component.

#### Props:

| Prop | Type | What it does |
|------|------|-------------|
| `agent` | `object` | `{ name, role, icon, colorVar, bgVar }` |
| `status` | `string` | `"idle"`, `"working"`, or `"done"` |
| `output` | `string` | The agent's completed output text |
| `message` | `string` | Status message shown while working (e.g., "Gathering key facts...") |

#### Three Visual States:

| State | Appearance | What's shown |
|-------|-----------|-------------|
| **Idle** (`idle`) | Dimmed card (50% opacity) | Agent name + role, status "Waiting" |
| **Working** (`working`) | Glowing border in agent's color, icon pulsing | Animated typing dots (●●●), status message in italics |
| **Done** (`done`) | Full opacity, colored top accent bar | ✓ Complete badge, output text in monospace font |

#### Design Details:

- **Top accent bar** — 2px colored line at the top of each card; glows brighter when working
- **Agent icon** — breathes (subtle scale pulse) while working
- **Typing dots** — three dots that animate in sequence (like a chat typing indicator)
- **Output area** — dark monospace text area with scroll, capped at 200px height
- **CSS custom properties** — each card receives `--agent-color` and `--agent-bg` as CSS variables for theming

---

### 6. `ResultPanel.jsx` — Final Output

**What it does:** Shows the polished final briefing after all three agents complete. Also handles error display.

#### Props:

| Prop | Type | What it does |
|------|------|-------------|
| `topic` | `string` | The original research topic (shown as subtitle) |
| `finalText` | `string` | The reviewer's polished output |
| `error` | `string` | Error message (if the pipeline failed) |

#### Visual Features:

- **Rainbow gradient border** — a 3px top border that blends from blue (Researcher) → green (Writer) → purple (Reviewer), representing the full pipeline
- **"✓ Complete" badge** — green pill badge confirming success
- **Copy button** — 📋 Copy button that changes to "✓ Copied!" for 2 seconds after clicking
- **Error state** — red-tinted card with ⚠️ icon for error messages
- **Entrance animation** — fades in and slides up when appearing

---

## 🎨 Design System

All styles are defined in `index.css` using **CSS custom properties** (variables). This makes it easy to customize the entire look by changing a few values.

### Color Palette

| Variable | Value | Used for |
|----------|-------|---------|
| `--bg-primary` | `#0a0a0f` | Page background |
| `--bg-secondary` | `#111118` | Secondary surfaces |
| `--bg-card` | `rgba(22, 22, 35, 0.7)` | Card backgrounds (semi-transparent) |
| `--bg-glass` | `rgba(255, 255, 255, 0.03)` | Glassmorphism elements |
| `--text-primary` | `#f0f0f5` | Main text |
| `--text-secondary` | `#9090a8` | Secondary text |
| `--text-tertiary` | `#5a5a72` | Dim labels |
| `--accent-primary` | `hsl(260, 80%, 65%)` | Purple accent |

### Agent Colors (HSL-tuned)

| Agent | Color Variable | HSL Value |
|-------|---------------|-----------|
| Researcher | `--researcher-color` | `hsl(200, 90%, 60%)` — bright blue |
| Writer | `--writer-color` | `hsl(150, 80%, 55%)` — vibrant green |
| Reviewer | `--reviewer-color` | `hsl(280, 80%, 65%)` — rich purple |

### Typography

| Font | Used for |
|------|---------|
| **Inter** (Google Fonts) | All UI text — labels, buttons, body text |
| **JetBrains Mono** (Google Fonts) | Agent output, code-like text, provider badge |

### Animations

| Animation | Where it's used | Duration |
|-----------|----------------|----------|
| `fadeInUp` | Sections appearing on the page | 0.5s |
| `breathe` | Agent icon while working | 2s (infinite loop) |
| `typingDot` | Three-dot typing indicator | 1.4s (staggered) |
| `flowDown` | Connector line filling between agents | 0.6s |
| `gradientShift` | "Running..." button gradient | 3s (infinite loop) |
| `shimmer` | Loading skeleton effects | continuous |

### Background

The page has a **gradient mesh** made of three overlapping radial gradients (purple, blue, green) that create a subtle atmospheric effect behind all content.

---

## 📡 How Real-Time Streaming Works

The UI uses **Server-Sent Events (SSE)** over a regular HTTP POST request. Here's the flow:

```
React (port 5173)                    Flask (port 5000)
       │                                    │
       │──── POST /api/run ────────────────▶│
       │     { "topic": "..." }             │
       │                                    │
       │◀─── event: agent_start ────────────│ (Researcher begins)
       │     data: { agent: "researcher" }  │
       │                                    │ ... LLM processes ...
       │◀─── event: agent_done ─────────────│ (Researcher done)
       │     data: { output: "..." }        │
       │                                    │
       │◀─── event: agent_start ────────────│ (Writer begins)
       │     ... and so on ...              │
       │                                    │
       │◀─── event: complete ───────────────│ (All done)
       │     data: { final: "..." }         │
       │                                    │
       │     [connection closes]            │
```

### Why SSE instead of WebSocket?

- **Simpler** — SSE is one-way (server → client), which is all we need
- **Works over regular HTTP** — no special protocol upgrade needed
- **Auto-reconnect** — browsers can auto-reconnect if the connection drops
- **Sufficient for this use case** — we only need server-to-client updates

### How the frontend parses SSE:

```javascript
// 1. Send POST request
const response = await fetch('/api/run', { method: 'POST', body: ... });

// 2. Get a readable stream from the response
const reader = response.body.getReader();

// 3. Read chunks as they arrive
while (true) {
  const { done, value } = await reader.read();
  if (done) break;

  // 4. Decode and split on "\n\n" (SSE boundary)
  const text = new TextDecoder().decode(value);

  // 5. Parse "event: xxx\ndata: {...}" format
  // 6. Call handleSSEEvent(eventType, data)
}
```

---

## 📖 How to Use the UI

### Step 1: Start both servers

```bash
# Terminal 1 — Backend (Flask on port 5000)
cd "Multi Agent Crew"
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux
python -m src.server

# Terminal 2 — Frontend (Vite on port 5173)
cd "Multi Agent Crew/ui"
npm run dev
```

### Step 2: Open the app

Navigate to **http://localhost:5173** in your browser.

### Step 3: Enter a topic

Type any research topic in the input field. Examples:
- "the impact of vector databases on enterprise AI"
- "quantum computing for beginners"
- "how climate change affects ocean biodiversity"
- "the future of remote work in 2025"

### Step 4: Watch the agents work

Click **"→ Run Crew"** and watch:
1. 🔍 **Researcher** card lights up blue, shows "Gathering key facts..."
2. When done, its output appears and the connector arrow fills in
3. ✍️ **Writer** card lights up green, shows "Drafting briefing..."
4. When done, the connector fills to the reviewer
5. 🔎 **Reviewer** card lights up purple, shows "Polishing final draft..."
6. When done, the **Final Briefing** panel slides in below

### Step 5: Copy the result

Click **"📋 Copy"** to copy the polished briefing to your clipboard.

---

## 🔄 Component State Machine

Each agent card follows this state machine:

```
              ┌──────────┐
              │   IDLE    │ ← initial state (dimmed, "Waiting")
              └─────┬────┘
                    │ SSE: agent_start
                    ▼
              ┌──────────┐
              │ WORKING  │ ← glowing, typing dots, "Processing"
              └─────┬────┘
                    │ SSE: agent_done
                    ▼
              ┌──────────┐
              │   DONE   │ ← output shown, "✓ Complete"
              └──────────┘
```

The whole app follows this lifecycle:

```
READY → RUNNING → COMPLETE (or ERROR)
  │        │          │
  │        │          └── Shows ResultPanel with final text (or error)
  │        └── Shows AgentPipeline with live status updates
  └── Shows TopicInput ready for input
```

---

## 📁 File Structure

```
ui/
├── index.html                    ← HTML shell (title, meta, root div)
├── package.json                  ← npm dependencies and scripts
├── vite.config.js                ← Vite configuration
├── docs/
│   └── images/                   ← Screenshots for this README
│       ├── landing_page.png
│       ├── input_filled.png
│       ├── pipeline_running.png
│       └── result_complete.png
└── src/
    ├── main.jsx                  ← React entry point (renders App into #root)
    ├── index.css                 ← Global design system (variables, animations, reset)
    ├── App.jsx                   ← Root component (state, SSE, layout)
    ├── App.css                   ← App layout styles
    └── components/
        ├── Header.jsx            ← Sticky header with brand + provider badge
        ├── Header.css
        ├── TopicInput.jsx        ← Input form with gradient submit button
        ├── TopicInput.css
        ├── AgentPipeline.jsx     ← 3-card pipeline with connector arrows
        ├── AgentPipeline.css
        ├── AgentCard.jsx         ← Individual agent with 3 visual states
        ├── AgentCard.css
        ├── ResultPanel.jsx       ← Final briefing display + copy button
        └── ResultPanel.css
```

---

## 🛣️ Improvements & Ideas

### UI Enhancements:

| Improvement | Difficulty | Description |
|-------------|-----------|-------------|
| **Dark/Light theme toggle** | 🟢 Easy | Add a toggle switch in the header to swap CSS variables |
| **Topic history** | 🟢 Easy | Save past topics to localStorage and show as a dropdown |
| **Markdown rendering** | 🟢 Easy | Parse agent output as Markdown for bold, lists, headings |
| **Export to PDF** | 🟡 Medium | Add a "Download as PDF" button for the final briefing |
| **Sound effects** | 🟢 Easy | Play subtle sounds when agents complete |
| **Keyboard shortcuts** | 🟢 Easy | Ctrl+Enter to submit, Escape to cancel |

### Streaming Improvements:

| Improvement | Difficulty | Description |
|-------------|-----------|-------------|
| **Token-by-token streaming** | 🟡 Medium | Show each word as it's generated (typewriter effect) |
| **Progress bar** | 🟢 Easy | Show estimated time remaining per agent |
| **Cancel button** | 🟡 Medium | Abort the pipeline mid-run |
| **Retry individual agents** | 🟡 Medium | Re-run just the researcher or writer if output is poor |

### Visual Polish:

| Improvement | Difficulty | Description |
|-------------|-----------|-------------|
| **Particle background** | 🟡 Medium | Animated particle/star field behind the gradient mesh |
| **Agent avatars** | 🟢 Easy | Replace emoji with custom SVG illustrations |
| **Transition between states** | 🟢 Easy | Smoother CSS transitions when cards change state |
| **Skeleton loading** | 🟢 Easy | Show placeholder shimmer cards before pipeline starts |
| **Confetti on completion** | 🟢 Easy | Celebration animation when all agents finish |

### Feature Additions:

| Improvement | Difficulty | Description |
|-------------|-----------|-------------|
| **Multiple pipelines** | 🟡 Medium | Run several topics at once in tabs |
| **Custom agents** | 🔴 Hard | Let users create their own agents with custom system prompts |
| **Settings panel** | 🟡 Medium | UI to switch between local/gemini, change models, adjust temperature |
| **Share results** | 🟡 Medium | Generate a shareable link to a completed briefing |
| **Mobile PWA** | 🟡 Medium | Make it installable as a Progressive Web App |
| **Accessibility** | 🟡 Medium | Full ARIA labels, keyboard navigation, screen reader support |

---

## 🧪 Development

### Start dev server:
```bash
cd ui
npm run dev
# → http://localhost:5173 with hot reload
```

### Build for production:
```bash
npm run build
# → Output in ui/dist/
```

### Preview production build:
```bash
npm run preview
# → Serves the built files locally
```

---

*Designed with a premium dark aesthetic — glassmorphism, gradient accents, and micro-animations that make the AI pipeline feel alive.* ✨
