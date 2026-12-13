"use client";

import {
  ArrowUp,
  LoaderCircle,
  MessageCircle,
  Mic,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";

// The farmer assistant: talk or type, it answers aloud and can change the page.
// Two engines, both free:
//   - an open-source model (e.g. Qwen3 on Ollama) behind apps/assistant, used when the
//     site is built with NEXT_PUBLIC_ASSISTANT_URL and the phone is online;
//   - otherwise, or if the model fails, the offline helper in localHelper.ts.
// The tools run here, on the page the farmer sees, so "show me Rangpur" really
// changes the page.
import { localReply } from "./localHelper";

const URL = process.env.NEXT_PUBLIC_ASSISTANT_URL;
/** Most model ↔ page round trips in one answer (read, change, read again, reply). */
const MAX_STEPS = 6;

export type ToolFn = (input: Record<string, unknown>) => unknown;
export type Tools = Record<string, ToolFn>;

type ToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};
type Msg =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };
/** What the farmer sees: their words, the helper's words, a quiet line per action. */
type Line = { who: "me" | "it" | "did"; text: string };

const C = {
  en: {
    ask: "Ask",
    title: "Ask MonsoonSense",
    hint: "Ask by voice or text, in Bangla or English. It can change the page for you, and simple questions work without internet.",
    chips: [
      "Should I plant this week?",
      "Show me Rangpur",
      "My land is upland, seedbed sown 1 June",
    ],
    placeholder: "Type a question",
    listen: "Speak",
    send: "Send",
    voiceOn: "Read answers aloud",
    voiceOff: "Don't read answers aloud",
    error: "Sorry, something went wrong. Please try again.",
    busy: "The smart helper is busy, so the quick helper answered.",
    did: {
      read_advice: "Read your page",
      set_district: "Changed the district",
      set_week: "Changed the week",
      set_field: "Saved your field",
      set_reminder: "Added a reminder",
      call_helpline: "Calling 16123",
    } as Record<string, string>,
  },
  bn: {
    ask: "জিজ্ঞেস করুন",
    title: "মনসুনসেন্সকে জিজ্ঞেস করুন",
    hint: "বাংলা বা ইংরেজিতে বলুন বা লিখুন। এটি আপনার হয়ে পাতাটি বদলে দিতে পারে, আর সহজ প্রশ্ন ইন্টারনেট ছাড়াও চলে।",
    chips: [
      "এই সপ্তাহে কি রোপণ করব?",
      "রংপুর দেখান",
      "আমার জমি উঁচু, ১ জুন বীজতলা করেছি",
    ],
    placeholder: "প্রশ্ন লিখুন",
    listen: "বলুন",
    send: "পাঠান",
    voiceOn: "উত্তর পড়ে শোনান",
    voiceOff: "উত্তর পড়ে শোনাবেন না",
    error: "দুঃখিত, কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।",
    busy: "স্মার্ট সাহায্যকারী ব্যস্ত, তাই দ্রুত সাহায্যকারী উত্তর দিল।",
    did: {
      read_advice: "আপনার পাতা দেখা হলো",
      set_district: "জেলা বদলানো হলো",
      set_week: "সপ্তাহ বদলানো হলো",
      set_field: "জমির তথ্য রাখা হলো",
      set_reminder: "রিমাইন্ডার যোগ হলো",
      call_helpline: "১৬১২৩-এ ফোন হচ্ছে",
    } as Record<string, string>,
  },
};

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: { 0: { transcript: string } }[] }) => void;
  onend: () => void;
  onerror: () => void;
  start: () => void;
  stop: () => void;
};
const recognitionCtor = () =>
  typeof window === "undefined"
    ? undefined
    : (((window as unknown as Record<string, unknown>).SpeechRecognition ??
        (window as unknown as Record<string, unknown>)
          .webkitSpeechRecognition) as (new () => Recognition) | undefined);

const tick = () => new Promise((r) => setTimeout(r, 60));
/** Floating "Ask" button and the chat sheet. `tools` must read the page fresh on every call. */
export function Assistant({ tools }: { tools: React.RefObject<Tools> }) {
  const { lang } = useLang();
  const c = C[lang];
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    on();
    addEventListener("online", on);
    addEventListener("offline", on);
    return () => {
      removeEventListener("online", on);
      removeEventListener("offline", on);
    };
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-[6.5rem] z-30 flex items-center gap-2 rounded-full bg-fg py-3 pr-5 pl-4 font-semibold text-[16px] text-white shadow-[0_10px_30px_-10px_rgb(17_17_17/0.6)] transition-[scale,background-color] hover:bg-rain active:scale-95 lg:right-8 lg:bottom-8"
      >
        <MessageCircle size={20} aria-hidden />
        {c.ask}
      </button>
      {open && (
        <Sheet
          tools={tools}
          model={!!URL && online}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function Sheet({
  tools,
  model,
  onClose,
}: {
  tools: React.RefObject<Tools>;
  /** An open-source model server is configured and the phone is online. */
  model: boolean;
  onClose: () => void;
}) {
  const { lang } = useLang();
  const c = C[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  /** The model's history (OpenAI-compatible chat format) and what the farmer sees. */
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [voice, setVoice] = useState(true);
  const [hearing, setHearing] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const Ctor = recognitionCtor();

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => {
      d?.close();
      speechSynthesis?.cancel();
      rec.current?.stop();
    };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll on every new message.
  useEffect(() => {
    list.current?.scrollTo({
      top: list.current.scrollHeight,
      behavior: "smooth",
    });
  }, [lines, busy]);

  const say = (text: string) => {
    if (!voice || !("speechSynthesis" in window) || !text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "bn" ? "bn-BD" : "en-GB";
    const v = speechSynthesis
      .getVoices()
      .find((x) => x.lang.toLowerCase().startsWith(lang));
    if (v) u.voice = v;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  };

  const runTool = async (name: string, input: Record<string, unknown>) => {
    const fn = tools.current?.[name];
    if (!fn) throw new Error(`unknown tool ${name}`);
    const out = await fn(input);
    await tick(); // let the page re-render so the next read sees the change
    return out;
  };

  /** The open-source model, through apps/assistant. Returns the reply and the actions taken. */
  const askModel = async (history: Msg[]) => {
    const did: string[] = [];
    for (let step = 0; step < MAX_STEPS; step++) {
      const res = await fetch(URL as string, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (res.status === 429) throw new Error("busy");
      if (!res.ok) throw new Error(String(res.status));
      const r = (await res.json()) as {
        message: { content?: string | null; tool_calls?: ToolCall[] };
      };
      const calls = r.message.tool_calls ?? [];
      history = [
        ...history,
        {
          role: "assistant",
          content: r.message.content ?? "",
          ...(calls.length ? { tool_calls: calls } : {}),
        },
      ];
      if (!calls.length)
        return { history, reply: r.message.content ?? "", did };
      for (const call of calls) {
        let out: unknown;
        try {
          // Open models sometimes send malformed arguments: report it back, don't crash.
          const args = JSON.parse(call.function.arguments || "{}") as Record<
            string,
            unknown
          >;
          out = await runTool(call.function.name, args);
          if (call.function.name !== "read_advice")
            did.push(call.function.name);
        } catch (e) {
          out = `error: ${e instanceof Error ? e.message : String(e)}`;
        }
        history = [
          ...history,
          {
            role: "tool",
            tool_call_id: call.id,
            content: typeof out === "string" ? out : JSON.stringify(out),
          },
        ];
      }
    }
    throw new Error("too many steps");
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    setNote(null);
    setLines((l) => [...l, { who: "me", text: q }]);
    setBusy(true);
    let reply = "";
    let did: string[] = [];
    try {
      if (!model) throw new Error("offline");
      const r = await askModel([...msgs, { role: "user", content: q }]);
      setMsgs(r.history);
      reply = r.reply;
      did = r.did;
    } catch (e) {
      // No model, no internet, or the model failed: the free offline helper answers.
      if (String(e).includes("busy")) setNote(c.busy);
      try {
        const r = await localReply(q, tools, lang);
        reply = r.reply;
        did = r.did;
      } catch {
        reply = c.error;
      }
    } finally {
      setBusy(false);
    }
    setLines((l) => [
      ...l,
      ...did.map((n) => ({ who: "did" as const, text: c.did[n] ?? n })),
      ...(reply ? [{ who: "it" as const, text: reply }] : []),
    ]);
    say(reply);
  };

  const listen = () => {
    if (!Ctor) return;
    if (hearing) return rec.current?.stop();
    const r = new Ctor();
    r.lang = lang === "bn" ? "bn-BD" : "en-IN";
    r.interimResults = false;
    r.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? "";
      if (said) void send(said);
    };
    r.onend = () => setHearing(false);
    r.onerror = () => setHearing(false);
    speechSynthesis?.cancel();
    rec.current = r;
    setHearing(true);
    r.start();
  };

  const shown = lines.map((l, i) => ({ ...l, key: String(i) }));

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click to close; Esc closes a modal dialog natively.
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="ask-title"
      className="m-0 mt-auto h-[85svh] max-h-none w-full max-w-none rounded-t-[28px] border-0 bg-ink-900 p-0 text-fg backdrop:bg-black/45 backdrop:backdrop-blur-sm sm:m-auto sm:h-[78vh] sm:w-[min(30rem,calc(100%-2rem))] sm:rounded-[28px]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-2 border-rule border-b px-5 py-4">
          <h2 id="ask-title" className="font-display font-bold text-[20px]">
            {c.title}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (voice) speechSynthesis?.cancel();
                setVoice(!voice);
              }}
              aria-pressed={voice}
              aria-label={voice ? c.voiceOff : c.voiceOn}
              className="grid size-10 place-items-center rounded-full bg-ink-800 text-fg-muted hover:bg-ink-700"
            >
              {voice ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-10 place-items-center rounded-full bg-ink-800 text-fg-muted hover:bg-ink-700"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div
          ref={list}
          aria-live="polite"
          className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4"
          data-lenis-prevent
        >
          {shown.length === 0 && (
            <div>
              <p className="text-[16px] text-fg-muted leading-snug">{c.hint}</p>
              <div className="mt-4 flex flex-col items-start gap-2">
                {c.chips.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="rounded-2xl border border-rule bg-ink-850 px-4 py-2.5 text-left text-[16px] hover:border-rain"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {shown.map((m) =>
            m.who === "did" ? (
              <p key={m.key} className="text-center text-[13px] text-fg-subtle">
                ✓ {m.text}
              </p>
            ) : (
              <p
                key={m.key}
                className={`max-w-[85%] whitespace-pre-wrap rounded-[20px] px-4 py-2.5 text-[17px] leading-snug ${m.who === "me" ? "ml-auto rounded-br-md bg-rain text-white" : "rounded-bl-md bg-ink-850 text-fg shadow-[0_1px_2px_rgb(17_17_17/0.08)]"}`}
              >
                {m.text}
              </p>
            ),
          )}
          {busy && (
            <p className="flex items-center gap-2 text-[14px] text-fg-subtle">
              <LoaderCircle size={16} className="animate-spin" aria-hidden />…
            </p>
          )}
          {note && (
            <p
              role="alert"
              className="rounded-2xl bg-[#f8e9e1] px-4 py-2.5 text-[15px] text-dry"
            >
              {note}
            </p>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          className="flex items-center gap-2 border-rule border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          {Ctor && (
            <button
              type="button"
              onClick={listen}
              aria-pressed={hearing}
              aria-label={c.listen}
              className={`grid size-12 shrink-0 place-items-center rounded-full ${hearing ? "animate-pulse bg-risk text-white" : "bg-sea text-rain hover:bg-[#cde6f4]"}`}
            >
              <Mic size={22} />
            </button>
          )}
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={c.placeholder}
            aria-label={c.placeholder}
            className="h-12 min-w-0 flex-1 rounded-full border border-rule bg-ink-850 px-4 text-[17px] outline-none focus:border-rain"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label={c.send}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-fg text-white disabled:opacity-40"
          >
            <ArrowUp size={22} />
          </button>
        </form>
      </div>
    </dialog>
  );
}
