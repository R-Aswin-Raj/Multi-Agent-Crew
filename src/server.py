"""Flask API server for the Multi-Agent Research Crew UI.

Exposes the 3-agent pipeline via Server-Sent Events (SSE) so the
React frontend can show real-time progress as each agent completes.

Run:
    python -m src.server
"""
import sys
from pathlib import Path

# Support two launch styles:
#   • python -m src.server          (recommended)
#   • running this file directly / the IDE ▶ Run button
# A direct run puts src/ on sys.path instead of the project root, which breaks
# the `from src.*` imports below — so add the project root when not run as a package.
if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import json
import time
import traceback
from flask import Flask, request, Response, jsonify
from flask_cors import CORS
from asgiref.wsgi import WsgiToAsgi
from src.config import settings
from src.llm import ask

app = Flask(__name__)
CORS(app)


# ── Agent functions (same logic as app.py) ──────────────────────────────

def _researcher(topic: str) -> str:
    return ask(
        f"List 5 key, factual points about: {topic}. One line each, no preamble.",
        system="You are a meticulous research assistant. Be accurate and concise.",
    )


def _writer(topic: str, notes: str) -> str:
    return ask(
        f"Using these notes:\n{notes}\n\nWrite a clear 3-paragraph briefing on '{topic}'.",
        system="You are a professional writer who explains things simply.",
    )


def _reviewer(draft: str) -> str:
    return ask(
        f"Improve this draft for clarity, flow, and accuracy. Return ONLY the improved text:\n\n{draft}",
        system="You are a sharp editor.",
    )


# ── SSE helper ──────────────────────────────────────────────────────────

def _sse_event(event: str, data: dict) -> str:
    """Format a single SSE event."""
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


# ── Routes ──────────────────────────────────────────────────────────────

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "timestamp": time.time()})


@app.route("/config", methods=["GET"])
def config():
    return jsonify({
        "provider": settings.provider,
        "model": settings.chat_model,
        "embed_provider": settings.embed_provider,
        "embed_model": settings.embed_model,
    })


@app.route("/run", methods=["POST"])
def run_crew():
    """Run the 3-agent pipeline and stream results via SSE."""
    body = request.get_json(silent=True) or {}
    topic = body.get("topic", "").strip()

    if not topic:
        return jsonify({"error": "topic is required"}), 400

    def generate():
        try:
            # ── Stage 1: Researcher ─────────────────────────────────
            yield _sse_event("agent_start", {
                "agent": "researcher",
                "label": "Researcher",
                "message": "Gathering key facts...",
            })

            notes = _researcher(topic)

            yield _sse_event("agent_done", {
                "agent": "researcher",
                "label": "Researcher",
                "output": notes,
            })

            # ── Stage 2: Writer ─────────────────────────────────────
            yield _sse_event("agent_start", {
                "agent": "writer",
                "label": "Writer",
                "message": "Drafting briefing...",
            })

            draft = _writer(topic, notes)

            yield _sse_event("agent_done", {
                "agent": "writer",
                "label": "Writer",
                "output": draft,
            })

            # ── Stage 3: Reviewer ───────────────────────────────────
            yield _sse_event("agent_start", {
                "agent": "reviewer",
                "label": "Reviewer",
                "message": "Polishing final draft...",
            })

            final = _reviewer(draft)

            yield _sse_event("agent_done", {
                "agent": "reviewer",
                "label": "Reviewer",
                "output": final,
            })

            # ── Done ────────────────────────────────────────────────
            yield _sse_event("complete", {
                "topic": topic,
                "notes": notes,
                "draft": draft,
                "final": final,
            })

        except Exception as exc:
            yield _sse_event("error", {
                "message": str(exc),
                "traceback": traceback.format_exc(),
            })

    return Response(
        generate(),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


# ── ASGI entrypoint ──────────────────────────────────────────────────────
# Flask is a WSGI app; WsgiToAsgi adapts it so uvicorn (an ASGI server) can
# serve it — SSE streaming included. `app` stays usable for WSGI servers
# (e.g. gunicorn); `asgi_app` is what uvicorn runs.
asgi_app = WsgiToAsgi(app)


if __name__ == "__main__":
    import uvicorn

    print(f"Server starting | Provider: {settings.provider} | Model: {settings.chat_model}")
    uvicorn.run(asgi_app, host="0.0.0.0", port=5000)
