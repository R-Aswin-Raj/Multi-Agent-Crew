"""Multi-agent research crew: Researcher -> Writer -> Reviewer.

Run:
    python -m src.app "your topic here"

Written without a framework on purpose so you can see the hand-off
pattern before reaching for CrewAI or LangGraph (see README roadmap).
"""
import sys
from rich import print as rprint
from src.llm import ask


def researcher(topic: str) -> str:
    return ask(
        f"List 5 key, factual points about: {topic}. One line each, no preamble.",
        system="You are a meticulous research assistant. Be accurate and concise.",
    )


def writer(topic: str, notes: str) -> str:
    return ask(
        f"Using these notes:\n{notes}\n\nWrite a clear 3-paragraph briefing on '{topic}'.",
        system="You are a professional writer who explains things simply.",
    )


def reviewer(draft: str) -> str:
    return ask(
        f"Improve this draft for clarity, flow, and accuracy. Return ONLY the improved text:\n\n{draft}",
        system="You are a sharp editor.",
    )


def run(topic: str) -> str:
    rprint("[bold cyan]Researcher[/bold cyan] gathering facts...")
    notes = researcher(topic)
    rprint("[bold green]Writer[/bold green] drafting...")
    draft = writer(topic, notes)
    rprint("[bold magenta]Reviewer[/bold magenta] polishing...")
    final = reviewer(draft)
    rprint("\n[bold yellow]==== FINAL BRIEFING ====[/bold yellow]\n")
    print(final)
    return final


if __name__ == "__main__":
    topic = " ".join(sys.argv[1:]) or "How retrieval-augmented generation helps enterprises"
    run(topic)
