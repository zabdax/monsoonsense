/**
 * Local server for the assistant: http://localhost:8787/api/chat
 *
 *   ollama pull qwen3:8b      # free, open-source model, runs on your own computer
 *   ALLOWED_ORIGINS=http://localhost:4173 npm run dev -w @monsoonsense/assistant
 *
 * MOCK=1 answers with a fixed script instead of calling a model (no model needed):
 * "show me <district>" changes the district; anything else reads the page and
 * replies with the advice it got back. Used to test the page's tool loop.
 */
import { createServer } from "node:http";
import { OPTIONS, POST } from "./api/chat.ts";

const PORT = Number(process.env.PORT ?? 8787);
process.env.ALLOWED_ORIGINS ??= "http://localhost:4173,http://localhost:3000";

type Msg = { role: string; content?: string | null; tool_call_id?: string };
const call = (name: string, args: object) => ({
  message: {
    role: "assistant",
    content: "",
    tool_calls: [
      {
        id: `call_${Date.now()}`,
        type: "function",
        function: { name, arguments: JSON.stringify(args) },
      },
    ],
  },
  finish_reason: "tool_calls",
});
const say = (text: string) => ({
  message: { role: "assistant", content: `(mock) ${text}` },
  finish_reason: "stop",
});

function mock(messages: Msg[]) {
  const last = messages.at(-1);
  if (last?.role === "tool") {
    const out = last.content ?? "";
    if (!out.startsWith("{")) return say(out);
    const a = JSON.parse(out) as Record<string, string>;
    return say(`${a.district}: ${a.advice}. ${a.why}`);
  }
  const place = /show me (\S+)/i.exec(last?.content ?? "")?.[1];
  return place
    ? call("set_district", { name: place })
    : call("read_advice", {});
}

createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const body = Buffer.concat(chunks).toString();
  const request = new Request(`http://localhost:${PORT}${req.url}`, {
    method: req.method,
    headers: req.headers as Record<string, string>,
    body: req.method === "POST" ? body : undefined,
  });
  let response: Response;
  if (req.method === "OPTIONS") response = OPTIONS(request);
  else if (process.env.MOCK === "1")
    response = new Response(
      JSON.stringify(mock((JSON.parse(body) as { messages: Msg[] }).messages)),
      {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": req.headers.origin ?? "*",
        },
      },
    );
  else response = await POST(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(await response.text());
}).listen(PORT, () =>
  console.log(
    `assistant on http://localhost:${PORT}/api/chat${process.env.MOCK === "1" ? " (MOCK)" : ""}`,
  ),
);
