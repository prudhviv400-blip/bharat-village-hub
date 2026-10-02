import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Download, Mic, Send, Square } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useI18n, useT } from "@/lib/i18n";
import { speechLocale } from "@/lib/config";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Chatbot — Rural Roots" },
      { name: "description", content: "Ask for simple help with farming, health, education, schemes or selling." },
      { property: "og:title", content: "Chatbot — Rural Roots" },
      { property: "og:description", content: "Ask for simple help with farming, health, education, schemes or selling." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatPage,
});

type Msg = { role: "user" | "assistant"; content: string };

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function ChatPage() {
  const t = useT();
  const { language } = useI18n();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setCanSpeak(!!(w["SpeechRecognition"] || w["webkitSpeechRecognition"]));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    setError(null);
    const history: Msg[] = [...messages, { role: "user", content }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      const res = await fetch("/api/chat", {
        method: "POST",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ language, messages: history.slice(-20) }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? t("chat.error"));
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: reply }]);
      }
      if (!reply.trim()) throw new Error(t("chat.error"));
    } catch (e) {
      if (ctrl.signal.aborted) {
        setMessages((m) => (m.at(-1)?.content ? m : m.slice(0, -1)));
      } else {
        setMessages((m) => (m.at(-1)?.role === "assistant" && !m.at(-1)?.content ? m.slice(0, -1) : m));
        setError(e instanceof Error ? e.message : t("chat.error"));
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  function toggleVoice() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const w = window as unknown as Record<string, new () => SpeechRec>;
    const Ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = speechLocale[language] ?? "en-IN";
    rec.interimResults = true;
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i]![0]!.transcript;
      setInput(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  function download() {
    const text = messages
      .filter((m) => m.content)
      .map((m) => `${m.role === "user" ? "You" : "Assistant"}: ${m.content.replace(/\n+/g, " ")}`)
      .join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `rural-roots-chat-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const starters = [t("chat.starter1"), t("chat.starter2"), t("chat.starter3")];

  return (
    <AppShell>
      <PageHeader title={t("chat.title")} subtitle={t("chat.subtitle")} />

      {messages.length > 0 && (
        <button type="button" className="btn-outline mb-4 w-full" onClick={download} disabled={busy}>
          <Download strokeWidth={1.5} className="size-5 text-sage" /> {t("chat.download")}
        </button>
      )}

      <div className="space-y-5" aria-live="polite">
        {messages.length === 0 && <p className="text-muted-foreground">{t("chat.empty")}</p>}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ms-10 whitespace-pre-wrap rounded-[2px] bg-primary px-4 py-3 text-primary-foreground">
              {m.content}
            </div>
          ) : (
            <div key={i} className="me-6 whitespace-pre-wrap border-s-2 border-sand ps-4">
              {m.content || <span className="text-muted-foreground">{t("chat.thinking")}…</span>}
            </div>
          ),
        )}
        {error && <p className="text-muted-foreground">{error}</p>}
        <div ref={endRef} />
      </div>

      {messages.length === 0 && (
        <ul className="mt-6">
          {starters.map((s) => (
            <li key={s}>
              <button type="button" className="row w-full text-start" onClick={() => void send(s)}>
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="mt-6 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <input
          className="field min-w-0 flex-1"
          placeholder={listening ? `${t("chat.listening")}…` : t("chat.placeholder")}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          dir="auto"
        />
        {canSpeak && (
          <button
            type="button"
            className={listening ? "btn-primary px-3" : "btn-outline px-3"}
            onClick={toggleVoice}
            aria-label={t("chat.voice")}
          >
            <Mic strokeWidth={1.5} className="size-5" />
          </button>
        )}
        {busy ? (
          <button type="button" className="btn-outline px-3" onClick={() => abortRef.current?.abort()} aria-label={t("chat.stop")}>
            <Square strokeWidth={1.5} className="size-5" />
          </button>
        ) : (
          <button type="submit" className="btn-primary px-3" disabled={!input.trim()} aria-label={t("chat.send")}>
            <Send strokeWidth={1.5} className="size-5 rtl:rotate-180" />
          </button>
        )}
      </form>
      <p className="mt-4 text-sm text-muted-foreground">{t("chat.note")}</p>
    </AppShell>
  );
}
