/**
 * POST /api/chat  { messages }  →  { message, finish_reason }
 *
 * Farmer assistant proxy for a free / open-source model. It speaks the OpenAI-compatible
 * chat-completions format, which every common open-model server shares, so the model is
 * a deployment choice, not a code change:
 *
 *   Self-hosted, free (default): Ollama   LLM_BASE_URL=http://localhost:11434/v1  LLM_MODEL=qwen3:8b
 *   Also works: llama.cpp server, vLLM, LM Studio, or a hosted free tier (Groq, OpenRouter)
 *   with LLM_BASE_URL / LLM_MODEL / LLM_API_KEY set to that provider's values.
 *
 * Default model: Qwen3 (Apache-2.0): open weights, tool calling, and Bengali among its
 * trained languages. Test Bangla quality before farmers use it (docs/research/
 * live-mode-and-assistant-2026-12.md).
 *
 * The conversation and the tools live in the farmer's browser
 * (apps/web/src/app/farmer/Assistant.tsx): the page sends the whole history each turn,
 * this adds the system prompt and the tool list, and the page runs any tool calls itself
 * (change district or week, save the field, read the advice …). Stateless.
 *
 * Env: LLM_BASE_URL, LLM_MODEL, LLM_API_KEY (if the server needs one),
 *      ALLOWED_ORIGINS (comma-separated site origins).
 */

const BASE = (process.env.LLM_BASE_URL ?? "http://localhost:11434/v1").replace(
  /\/$/,
  "",
);
const MODEL = process.env.LLM_MODEL ?? "qwen3:8b";

export const SYSTEM = `You are the MonsoonSense helper, talking with a rice farmer in Bangladesh about when to transplant rainfed Aman rice. Many farmers read with difficulty and listen to your answers read aloud.

How to talk:
- Answer in the farmer's language: Bangla (বাংলা) if they write or speak Bangla, otherwise English. Use simple everyday words, never words like "probability", "analog" or "ensemble".
- Keep answers short: two to four short sentences. No lists, no markdown, no emoji. They are read aloud.
- Say numbers the way the page does: "6 in 10", not "60%".

What you know comes only from the page:
- Before answering any planting question, call read_advice. Never guess or invent advice, dates, rain amounts or numbers. If read_advice does not say it, say you don't know.
- The advice is: Plant now (6 or more in 10), Get ready (4 to 5 in 10), or Wait. Explain why in plain words and say what to do this week from the checklist.
- If the page is a replay of the 2025 season, not live, say so when it matters.
- Seedlings are best transplanted at 21 to 45 days old. Aim to transplant by 25 July.

What you can do on the page (do it when asked, then say what changed):
- set_district: when they name their district or say where they live.
- set_week: when they ask about another week.
- set_field: when they say their land is lowland or upland, or when they sowed the seedbed.
- set_reminder: when they want a weekly reminder.
- call_helpline: when they want to talk to a person.

Limits:
- Only help with this rice planting advice and the page. For pests, disease, fertiliser or pesticide doses, money, or anything urgent, say you can't advise on that, suggest the Krishi Call Centre (16123) or the local agriculture officer (DAE), and offer call_helpline.
- This is research software, not official advice. Before a big decision, remind them to also follow BMD and DAE guidance.`;

const fn = (
  name: string,
  description: string,
  properties: Record<string, unknown> = {},
) => ({
  type: "function" as const,
  function: {
    name,
    description,
    parameters: {
      type: "object",
      properties,
      required: Object.keys(properties),
      additionalProperties: false,
    },
  },
});

export const TOOLS = [
  fn(
    "read_advice",
    "Read what the farmer's page shows now: district, week, the advice (plant / get ready / wait), the chance out of 10, why, this week's checklist, seedling age, the 7-day rain forecast if live, whether it is live or the 2025 replay, and how often this advice was right before. Call before answering any planting question, and again after changing anything.",
  ),
  fn(
    "set_district",
    "Show the advice for another district. Name in English or Bangla, e.g. 'Rangpur' or 'রংপুর'.",
    { name: { type: "string" } },
  ),
  fn(
    "set_week",
    "Show another week: 'this', 'next', 'previous', or a date 'YYYY-MM-DD' inside the week.",
    { which: { type: "string" } },
  ),
  fn(
    "set_field",
    "Save the farmer's field. field_type: 'lowland', 'upland' or '' to keep it. seedbed_sown: 'YYYY-MM-DD' or '' to keep it.",
    { field_type: { type: "string" }, seedbed_sown: { type: "string" } },
  ),
  fn(
    "set_reminder",
    "Add a weekly reminder to check the advice to the phone calendar.",
  ),
  fn(
    "call_helpline",
    "Phone the Krishi Call Centre (16123) to talk to an agriculture officer.",
  ),
];

/** Guards against a page (or anyone) sending huge or endless conversations. */
const MAX_BODY = 120_000;
const MAX_MESSAGES = 60;
/** Best-effort per-instance limit: 30 requests per IP per 10 minutes. */
const WINDOW_MS = 10 * 60_000;
const PER_WINDOW = 30;
const hits = new Map<string, number[]>();

type Msg = {
  role: "user" | "assistant" | "tool";
  content?: string | null;
  tool_calls?: unknown[];
  tool_call_id?: string;
};

function cors(origin: string | null) {
  const allowed = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const ok = !!origin && allowed.includes(origin);
  return {
    ok,
    headers: {
      ...(ok ? { "Access-Control-Allow-Origin": origin as string } : {}),
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    },
  };
}

const json = (body: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });

/** Reasoning models (Qwen3, DeepSeek-R1) may put their reasoning in <think> tags: never show it. */
const stripThinking = (s: string | null | undefined) =>
  (s ?? "").replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trim();

/** One model turn. `messages` is the history from the page, without the system prompt. */
export async function turn(messages: Msg[]) {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.LLM_API_KEY
        ? { Authorization: `Bearer ${process.env.LLM_API_KEY}` }
        : {}),
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: SYSTEM }, ...messages],
      tools: TOOLS,
      tool_choice: "auto",
      temperature: 0.3,
      max_tokens: 800,
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (res.status === 429)
    throw Object.assign(new Error("busy"), { busy: true });
  if (!res.ok)
    throw new Error(
      `model server ${res.status}: ${(await res.text()).slice(0, 300)}`,
    );
  const j = (await res.json()) as {
    choices?: {
      message?: { content?: string | null; tool_calls?: unknown[] };
      finish_reason?: string;
    }[];
  };
  const choice = j.choices?.[0];
  const m = choice?.message ?? {};
  const calls = Array.isArray(m.tool_calls) ? m.tool_calls : [];
  return {
    message: {
      role: "assistant" as const,
      content: stripThinking(m.content),
      ...(calls.length ? { tool_calls: calls } : {}),
    },
    finish_reason: calls.length
      ? "tool_calls"
      : (choice?.finish_reason ?? "stop"),
  };
}

export function OPTIONS(req: Request) {
  const { headers } = cors(req.headers.get("origin"));
  return new Response(null, { status: 204, headers });
}

export async function POST(req: Request) {
  const { ok, headers } = cors(req.headers.get("origin"));
  if (!ok) return json({ error: "origin not allowed" }, 403, headers);

  const ip =
    (req.headers.get("x-forwarded-for") ?? "?").split(",")[0]?.trim() ?? "?";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_WINDOW) return json({ error: "busy" }, 429, headers);
  recent.push(now);
  hits.set(ip, recent);

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: "too long" }, 413, headers);
  let messages: Msg[];
  try {
    const body = JSON.parse(raw) as { messages?: unknown };
    if (
      !Array.isArray(body.messages) ||
      body.messages.length === 0 ||
      body.messages.length > MAX_MESSAGES ||
      !body.messages.every(
        (m) =>
          m &&
          typeof m === "object" &&
          ["user", "assistant", "tool"].includes(
            (m as { role?: string }).role ?? "",
          ),
      )
    )
      throw new Error("bad messages");
    messages = body.messages as Msg[];
  } catch {
    return json({ error: "bad request" }, 400, headers);
  }

  try {
    return json(await turn(messages), 200, headers);
  } catch (err) {
    if ((err as { busy?: boolean }).busy)
      return json({ error: "busy" }, 429, headers);
    console.error(err);
    return json({ error: "unavailable" }, 502, headers);
  }
}
