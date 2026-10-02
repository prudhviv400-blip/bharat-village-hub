import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AudioLines, Download, Mic, Send, Square } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useI18n, useT } from "@/lib/i18n";
import { LIVE_MODEL, liveChatInstructions } from "@/lib/live-chat";
import { speechLocale } from "@/lib/config";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Chatbot — Rural Roots" },
      {
        name: "description",
        content: "Ask for simple help with farming, health, education, schemes or selling.",
      },
      { property: "og:title", content: "Chatbot — Rural Roots" },
      {
        property: "og:description",
        content: "Ask for simple help with farming, health, education, schemes or selling.",
      },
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
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type LiveServerMessage = {
  setupComplete?: unknown;
  serverContent?: {
    inputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    interrupted?: boolean;
    turnComplete?: boolean;
    modelTurn?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> };
  };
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
  const [canVoiceChat, setCanVoiceChat] = useState(false);
  const [voiceChat, setVoiceChat] = useState(false);
  const [voiceConnecting, setVoiceConnecting] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const voiceChatRef = useRef(false);
  const busyRef = useRef(false);
  const messagesRef = useRef<Msg[]>([]);
  const liveSocketRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const muteGainRef = useRef<GainNode | null>(null);
  const playbackNodesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextPlaybackTimeRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setCanSpeak(!!(w["SpeechRecognition"] || w["webkitSpeechRecognition"]));
    setCanVoiceChat(
      !!navigator.mediaDevices?.getUserMedia && "WebSocket" in window && "AudioContext" in window,
    );
    return () => {
      voiceChatRef.current = false;
      recRef.current?.stop();
      liveSocketRef.current?.close();
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      processorRef.current?.disconnect();
      audioSourceRef.current?.disconnect();
      muteGainRef.current?.disconnect();
      void audioContextRef.current?.close();
      playbackNodesRef.current.forEach((node) => node.stop());
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  function toggleDictation() {
    if (recRef.current) {
      recRef.current.stop();
      return;
    }
    const w = window as unknown as Record<string, new () => SpeechRec>;
    const Ctor = w["SpeechRecognition"] ?? w["webkitSpeechRecognition"];
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = speechLocale[language] ?? "en-IN";
    rec.interimResults = true;
    rec.onresult = (e) => {
      let transcript = "";
      for (let i = 0; i < e.results.length; i++) transcript += e.results[i]![0]!.transcript;
      setInput(transcript);
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
    };
    rec.onerror = () => {
      recRef.current = null;
      setListening(false);
      setError("Microphone listening stopped. Check microphone permission and try again.");
    };
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setListening(false);
      setError("Could not start the microphone. Check microphone permission and try again.");
    }
  }

  function appendLiveTranscript(role: Msg["role"], text: string) {
    if (!text) return;
    const previous = messagesRef.current;
    const last = previous.at(-1);
    const updated: Msg[] =
      last?.role === role
        ? [...previous.slice(0, -1), { role, content: last.content + text }]
        : [...previous, { role, content: text }];
    messagesRef.current = updated;
    setMessages(updated);
  }

  function stopLiveVoice() {
    voiceChatRef.current = false;
    setVoiceChat(false);
    setVoiceConnecting(false);
    processorRef.current?.disconnect();
    audioSourceRef.current?.disconnect();
    muteGainRef.current?.disconnect();
    processorRef.current = null;
    audioSourceRef.current = null;
    muteGainRef.current = null;
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    playbackNodesRef.current.forEach((node) => {
      try {
        node.stop();
      } catch {
        /* already stopped */
      }
    });
    playbackNodesRef.current.clear();
    nextPlaybackTimeRef.current = 0;
    liveSocketRef.current?.close();
    liveSocketRef.current = null;
    void audioContextRef.current?.close();
    audioContextRef.current = null;
    setListening(false);
  }

  function downsample(input: Float32Array, inputRate: number, outputRate = 16_000) {
    if (inputRate === outputRate) return input;
    const ratio = inputRate / outputRate;
    const output = new Float32Array(Math.floor(input.length / ratio));
    for (let i = 0; i < output.length; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(Math.floor((i + 1) * ratio), input.length);
      let sum = 0;
      for (let j = start; j < end; j++) sum += input[j]!;
      output[i] = end > start ? sum / (end - start) : 0;
    }
    return output;
  }

  function sendAudioChunk(samples: Float32Array) {
    const socket = liveSocketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const pcm = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      const value = Math.max(-1, Math.min(1, samples[i]!));
      pcm[i] = value < 0 ? value * 0x8000 : value * 0x7fff;
    }
    const bytes = new Uint8Array(pcm.buffer);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
    }
    socket.send(
      JSON.stringify({
        realtimeInput: { audio: { data: btoa(binary), mimeType: "audio/pcm;rate=16000" } },
      }),
    );
  }

  function playAudioChunk(encoded: string, sampleRate = 24_000) {
    const context = audioContextRef.current;
    if (!context) return;
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const samples = new Float32Array(Math.floor(bytes.byteLength / 2));
    if (!samples.length) return;
    for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(i * 2, true) / 32768;
    const buffer = context.createBuffer(1, samples.length, sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => playbackNodesRef.current.delete(source);
    const startAt = Math.max(context.currentTime + 0.02, nextPlaybackTimeRef.current);
    source.start(startAt);
    nextPlaybackTimeRef.current = startAt + buffer.duration;
    playbackNodesRef.current.add(source);
  }

  async function startLiveVoice() {
    if (voiceChatRef.current) {
      stopLiveVoice();
      return;
    }
    voiceChatRef.current = true;
    setVoiceChat(true);
    setVoiceConnecting(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (!voiceChatRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      mediaStreamRef.current = stream;
      const tokenResponse = await fetch("/api/live-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language }),
      });
      const tokenBody = (await tokenResponse.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
      };
      if (!tokenResponse.ok || !tokenBody.token)
        throw new Error(tokenBody.error ?? "Could not start voice chat.");
      if (!voiceChatRef.current) return;

      const context = new AudioContext();
      audioContextRef.current = context;
      await context.resume();
      const socket = new WebSocket(
        `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(tokenBody.token)}`,
      );
      liveSocketRef.current = socket;
      socket.onopen = () => {
        socket.send(
          JSON.stringify({
            setup: {
              model: `models/${LIVE_MODEL}`,
              responseModalities: ["AUDIO"],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction: {
                parts: [{ text: liveChatInstructions(language) }],
              },
            },
          }),
        );
      };
      socket.onmessage = (event) => {
        let message: LiveServerMessage;
        try {
          message = JSON.parse(event.data as string) as LiveServerMessage;
        } catch {
          return;
        }
        if (message.setupComplete) {
          setVoiceConnecting(false);
          setListening(true);
          const source = context.createMediaStreamSource(stream);
          const processor = context.createScriptProcessor(4096, 1, 1);
          const mute = context.createGain();
          mute.gain.value = 0;
          processor.onaudioprocess = (audioEvent) =>
            sendAudioChunk(
              downsample(audioEvent.inputBuffer.getChannelData(0), context.sampleRate),
            );
          source.connect(processor);
          processor.connect(mute);
          mute.connect(context.destination);
          audioSourceRef.current = source;
          processorRef.current = processor;
          muteGainRef.current = mute;
        }
        const content = message.serverContent;
        if (!content) return;
        if (content.interrupted) {
          playbackNodesRef.current.forEach((node) => {
            try {
              node.stop();
            } catch {
              /* already stopped */
            }
          });
          playbackNodesRef.current.clear();
          nextPlaybackTimeRef.current = 0;
        }
        if (content.inputTranscription?.text)
          appendLiveTranscript("user", content.inputTranscription.text);
        if (content.outputTranscription?.text)
          appendLiveTranscript("assistant", content.outputTranscription.text);
        for (const part of content.modelTurn?.parts ?? []) {
          if (part.inlineData?.data) {
            const rate = Number(part.inlineData.mimeType?.match(/rate=(\d+)/)?.[1] ?? 24_000);
            playAudioChunk(part.inlineData.data, rate);
          }
        }
        if (content.turnComplete) setBusy(false);
      };
      socket.onerror = () => {
        if (voiceChatRef.current) setError("The live voice connection failed. Please try again.");
      };
      socket.onclose = () => {
        if (voiceChatRef.current) {
          setError("The voice session ended. Start a new session to continue.");
          stopLiveVoice();
        }
      };
    } catch (e) {
      stopLiveVoice();
      setError(e instanceof Error ? e.message : "Could not start voice chat.");
    }
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || busyRef.current || voiceChatRef.current) return;
    busyRef.current = true;
    setError(null);
    const history: Msg[] = [...messagesRef.current, { role: "user", content }];
    const pending: Msg[] = [...history, { role: "assistant", content: "" }];
    messagesRef.current = pending;
    setMessages(pending);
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
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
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
        const updated: Msg[] = [...history, { role: "assistant", content: reply }];
        messagesRef.current = updated;
        setMessages(updated);
      }
      if (!reply.trim()) throw new Error(t("chat.error"));
    } catch (e) {
      if (ctrl.signal.aborted) {
        if (!messagesRef.current.at(-1)?.content)
          messagesRef.current = messagesRef.current.slice(0, -1);
        setMessages(messagesRef.current);
      } else {
        if (
          messagesRef.current.at(-1)?.role === "assistant" &&
          !messagesRef.current.at(-1)?.content
        ) {
          messagesRef.current = messagesRef.current.slice(0, -1);
        }
        setMessages(messagesRef.current);
        setError(e instanceof Error ? e.message : t("chat.error"));
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
      abortRef.current = null;
    }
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
        <button
          type="button"
          className="btn-outline mb-4 w-full"
          onClick={download}
          disabled={busy}
        >
          <Download strokeWidth={1.5} className="size-5 text-sage" /> {t("chat.download")}
        </button>
      )}

      <div className="space-y-5" aria-live="polite">
        {messages.length === 0 && <p className="text-muted-foreground">{t("chat.empty")}</p>}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div
              key={i}
              className="ms-10 whitespace-pre-wrap rounded-[2px] bg-primary px-4 py-3 text-primary-foreground"
            >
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
          disabled={voiceChat}
        />
        {canSpeak && !voiceChat && (
          <button
            type="button"
            className={listening ? "btn-primary px-3" : "btn-outline px-3"}
            onClick={toggleDictation}
            aria-label={t("chat.voice")}
          >
            <Mic strokeWidth={1.5} className="size-5" />
          </button>
        )}
        {canVoiceChat && (
          <button
            type="button"
            className={voiceChat ? "btn-primary px-3" : "btn-outline px-3"}
            onClick={() => void startLiveVoice()}
            aria-label={voiceChat ? "End voice conversation" : "Start voice conversation"}
            aria-pressed={voiceChat}
            title={voiceChat ? "End voice conversation" : "Start voice conversation"}
          >
            <AudioLines strokeWidth={1.5} className="size-5" />
          </button>
        )}
        {busy ? (
          <button
            type="button"
            className="btn-outline px-3"
            onClick={() => abortRef.current?.abort()}
            aria-label={t("chat.stop")}
          >
            <Square strokeWidth={1.5} className="size-5" />
          </button>
        ) : (
          <button
            type="submit"
            className="btn-primary px-3"
            disabled={!input.trim() || voiceChat}
            aria-label={t("chat.send")}
          >
            <Send strokeWidth={1.5} className="size-5 rtl:rotate-180" />
          </button>
        )}
      </form>
      <p className="mt-4 text-sm text-muted-foreground">{t("chat.note")}</p>
    </AppShell>
  );
}
