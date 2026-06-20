"""Central configuration. Reads .env and decides which backend to use.

The whole point of this file: change ONE value (LLM_PROVIDER) and every
project switches between your local model and the cloud model.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env from the project root (one level up from src/)
load_dotenv(Path(__file__).resolve().parent.parent / ".env")


class Settings:
    # Which backend powers chat: "local" (Ollama / Qwen3) or "gemini" (Google free API)
    provider = os.getenv("LLM_PROVIDER", "local").lower()

    # Embeddings can use a different backend than chat. Defaults to the same one.
    # Tip: keeping this on "local" (Ollama) is free, fast, and avoids cloud quotas.
    embed_provider = os.getenv("EMBED_PROVIDER", provider).lower()

    # ---- Local (Ollama) model names ----
    local_model = os.getenv("LOCAL_MODEL", "qwen3:8b")
    local_embed_model = os.getenv("LOCAL_EMBED_MODEL", "nomic-embed-text")
    ollama_base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1")

    # ---- Cloud (Google Gemini) model names ----
    gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    gemini_embed_model = os.getenv("GEMINI_EMBED_MODEL", "text-embedding-004")
    gemini_api_key = os.getenv("GEMINI_API_KEY", "")
    gemini_base_url = os.getenv(
        "GEMINI_BASE_URL",
        "https://generativelanguage.googleapis.com/v1beta/openai/",
    )

    @property
    def chat_model(self) -> str:
        return self.local_model if self.provider == "local" else self.gemini_model

    @property
    def embed_model(self) -> str:
        return self.local_embed_model if self.embed_provider == "local" else self.gemini_embed_model


settings = Settings()
