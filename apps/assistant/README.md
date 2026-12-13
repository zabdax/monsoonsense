# Farmer assistant proxy (free / open-source model)

One small function, `api/chat.ts`, between the farmer page and an **open-source model** served in the OpenAI-compatible chat format: Ollama (default), llama.cpp server, vLLM, LM Studio, or a hosted free tier (Groq, OpenRouter).
The farmer page (`apps/web/src/app/farmer/Assistant.tsx`) holds the conversation and runs the tools (change district, week, field; read the advice; reminder; call 16123) itself.
Without this proxy, the page's free offline helper (`localHelper.ts`) answers instead.

Local run:

    ollama pull qwen3:8b                 # Qwen3 8B, Apache-2.0, runs on your own machine
    ALLOWED_ORIGINS=http://localhost:4173 npm run dev -w @monsoonsense/assistant
    MOCK=1 npm run dev -w @monsoonsense/assistant   # scripted replies, no model needed

Build the site against it with `NEXT_PUBLIC_ASSISTANT_URL=http://localhost:8787/api/chat npm run build -w web`.

Settings (env): `LLM_BASE_URL` (default `http://localhost:11434/v1`), `LLM_MODEL` (default `qwen3:8b`), `LLM_API_KEY` (only if the server needs one), `ALLOWED_ORIGINS` (site origins, comma-separated).

Design, the open-model choice and the evaluation still needed: `docs/research/live-mode-and-assistant-2026-12.md`.
