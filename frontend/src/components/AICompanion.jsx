import { useState, useRef, useEffect } from "react";
import { ArrowRight, BrainCircuit, Loader2, MapPinned, Route, Send, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Reveal, Overline } from "@/components/Reveal";
import { SUGGESTED_QUESTIONS, MEDIA } from "@/data/content";
import { streamCompanion } from "@/lib/api";

const sessionId = `vh-${Math.random().toString(36).slice(2, 10)}`;

const fallbackReplies = [
  {
    match: ["platform", "available", "release", "today"],
    text: "Grand Theft Auto VI released worldwide on November 19, 2026 for PlayStation 5 and Xbox Series X|S. I can help with official launch information, but I will label anything that is not confirmed by Rockstar.",
  },
  {
    match: ["jason", "lucia", "character"],
    text: "Jason Duval and Lucia Caminos are GTA VI's central pair. Rockstar describes them as being pulled into a criminal conspiracy across Leonida after an easy score goes wrong. I will keep the story spoiler-free unless you clearly ask otherwise.",
  },
  {
    match: ["region", "leonida", "map", "place"],
    text: "Rockstar's official showcase regions are Vice City, Leonida Keys, Grassrivers, Port Gellhorn, Ambrosia, and Mount Kalaga National Park. Open the ViceHub map to inspect the official launch-day atlas.",
  },
  {
    match: ["spoiler", "checklist", "start"],
    text: "For a spoiler-free start: finish the install, check your display and audio settings, avoid public story feeds, and use the official map only when you want orientation. Tell me your platform and I can tailor the checklist.",
  },
];

const companionHighlights = [
  { icon: Zap, label: "Fast answers", meta: "Launch-day ready" },
  { icon: ShieldCheck, label: "Spoiler-aware", meta: "Opt-in story detail" },
  { icon: Sparkles, label: "Source-conscious", meta: "Facts before rumors" },
];

const companionContext = [
  { icon: MapPinned, label: "Area", value: "Vice City" },
  { icon: Route, label: "Atlas", value: "Official map" },
  { icon: BrainCircuit, label: "Mode", value: "Spoiler-free" },
];

const fallbackReply = (question) => {
  const q = question.toLowerCase();
  return (
    fallbackReplies.find((reply) => reply.match.some((word) => q.includes(word)))?.text ||
    "The live companion is temporarily unavailable. I can still help with verified launch information, but I will not invent mission, vehicle, price, or location details. Try asking about platforms, official regions, Jason and Lucia, or a spoiler-free launch checklist."
  );
};

const typeFallbackReply = (text, onDelta) =>
  new Promise((resolve) => {
    const words = text.split(" ");
    let i = 0;
    const tick = () => {
      if (i >= words.length) {
        resolve();
        return;
      }
      onDelta(`${i === 0 ? "" : " "}${words[i]}`);
      i += 1;
      window.setTimeout(tick, 24);
    };
    tick();
  });

export const AICompanion = () => {
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "Welcome to launch day. Ask me about GTA VI platforms, official Leonida regions, characters, media, or a spoiler-free way to begin. I will separate confirmed information from player discoveries.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [replyMode, setReplyMode] = useState("ready");
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const appendToLastAiMessage = (delta) => {
    setMessages((current) => {
      const copy = [...current];
      copy[copy.length - 1] = { role: "ai", text: copy[copy.length - 1].text + delta };
      return copy;
    });
  };

  const send = async (text) => {
    const q = (text || "").trim();
    if (!q || busy) return;

    setInput("");
    setMessages((current) => [...current, { role: "user", text: q }, { role: "ai", text: "" }]);
    setBusy(true);
    setReplyMode("thinking");

    try {
      await streamCompanion(q, sessionId, (delta) => {
        setReplyMode("live");
        appendToLastAiMessage(delta);
      });
    } catch {
      setReplyMode("preview");
      await typeFallbackReply(fallbackReply(q), appendToLastAiMessage);
    } finally {
      setBusy(false);
      setReplyMode((mode) => (mode === "thinking" ? "ready" : mode));
    }
  };

  const statusLabel = busy
    ? replyMode === "preview"
      ? "Local fallback"
      : "Thinking"
    : replyMode === "live"
      ? "Live response ready"
      : replyMode === "preview"
        ? "Local fallback ready"
        : "Ready";

  return (
    <section id="ai-companion" className="relative overflow-hidden py-20 md:py-32">
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.34] sm:opacity-[0.42]"
        style={{
          backgroundImage: `linear-gradient(90deg, #09050C 0%, rgba(9,5,12,0.78) 45%, rgba(9,5,12,0.34) 100%), linear-gradient(180deg, #09050C 0%, rgba(9,5,12,0.14) 42%, #09050C 100%), url(${MEDIA.gtaGrassriversChase})`,
          backgroundPosition: "center 48%",
          backgroundSize: "cover",
        }}
      />
      <div className="pointer-events-none absolute inset-0 -z-10 sm:hidden" style={{ background: "linear-gradient(180deg, #09050C 0%, rgba(9,5,12,0.62) 34%, #09050C 100%)" }} />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12 lg:px-8">
        <Reveal>
          <Overline>AI Companion - Live</Overline>
          <h2 className="mt-4 font-heading text-3xl font-medium tracking-tight text-tprimary md:text-4xl lg:text-5xl">
            Verified help without spoiling the story.
          </h2>
          <p className="mt-4 max-w-md text-base text-tsec md:text-lg">
            Ask about official launch facts, Leonida, characters, or your first session. ViceHub defaults to
            spoiler-free answers and calls out uncertainty instead of presenting guesses as facts.
          </p>

          <div className="mt-7 grid max-w-lg gap-3 sm:grid-cols-3">
            {companionHighlights.map(({ icon: Icon, label, meta }) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-vice-card/[0.58] px-4 py-3 shadow-[0_18px_42px_-32px_rgba(0,0,0,0.8)] backdrop-blur-md">
                <Icon className="h-4 w-4 text-sunset" strokeWidth={1.7} />
                <p className="mt-2 text-sm font-medium text-tprimary">{label}</p>
                <p className="mt-1 text-[11px] text-tsec/50">{meta}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid max-w-lg gap-2 rounded-3xl border border-white/10 bg-vice-bg/[0.58] p-3 backdrop-blur-md sm:grid-cols-3">
            {companionContext.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl bg-white/[0.035] px-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
                  <Icon className="h-4 w-4 text-coral" strokeWidth={1.6} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10px] uppercase tracking-[0.18em] text-tsec/45">{label}</span>
                  <span className="block truncate text-xs font-semibold text-tprimary">{value}</span>
                </span>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-2.5">
            {SUGGESTED_QUESTIONS.map((question) => (
              <button
                key={question}
                data-testid={`suggested-question-${question.slice(0, 10).replace(/\s/g, "-").toLowerCase()}`}
                disabled={busy}
                onClick={() => send(question)}
                className="group inline-flex items-center gap-2 rounded-full border border-white/10 bg-vice-card/[0.78] px-4 py-2 text-sm text-tsec shadow-[0_14px_34px_-30px_rgba(0,0,0,0.8)] backdrop-blur-sm transition-colors hover:border-sunset/40 hover:bg-white/[0.06] hover:text-tprimary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{question}</span>
                <ArrowRight className="h-3.5 w-3.5 text-sunset/80 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="relative overflow-hidden rounded-[1.35rem] border border-white/10 bg-vice-card/[0.88] shadow-[0_34px_95px_-42px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:rounded-[1.75rem]">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-[0.72]"
              style={{ background: "linear-gradient(120deg, rgba(255,107,74,0.18), rgba(244,107,180,0.1), rgba(54,183,216,0.12))" }}
            />
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/5 bg-vice-bg2/[0.76] px-4 py-4 sm:px-5">
              <div className="flex items-center gap-3">
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-sunset/25 via-vicepink/20 to-ocean/20 shadow-[0_0_28px_rgba(255,107,74,0.18)]">
                  <Sparkles className="h-5 w-5 text-coral" strokeWidth={1.7} />
                  <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border border-vice-bg bg-emerald-400" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5 font-heading text-sm font-medium text-tprimary">
                    ViceHub AI <Sparkles className="h-3.5 w-3.5 text-sunset" />
                  </div>
                  <div className="text-[11px] text-tsec/60">Live AI companion</div>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.055] px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-tsec backdrop-blur-md">
                <span className={`h-2 w-2 rounded-full ${busy ? "animate-pulse bg-sunset" : "bg-emerald-400"}`} />
                {statusLabel}
              </div>
            </div>

            <div className="relative grid grid-cols-3 border-b border-white/5 bg-vice-bg/[0.42] px-3 py-3 text-center sm:px-5">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-tsec/40">Memory</div>
                <div className="mt-1 font-heading text-sm text-tprimary">Session</div>
              </div>
              <div className="border-x border-white/5">
                <div className="text-[10px] uppercase tracking-[0.18em] text-tsec/40">Tone</div>
                <div className="mt-1 font-heading text-sm text-tprimary">No spoilers</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-tsec/40">Speed</div>
                <div className="mt-1 font-heading text-sm text-tprimary">Fast</div>
              </div>
            </div>

            <div
              ref={scrollRef}
              data-testid="ai-chat-messages"
              className="relative h-[23rem] overflow-y-auto bg-gradient-to-b from-white/[0.025] to-transparent px-3 py-4 sm:h-[26rem] sm:px-5 sm:py-5"
            >
              {messages.map((message, index) => (
                <div key={`${message.role}-${index}`} className={`mb-4 flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-[0_12px_30px_rgba(0,0,0,0.22)] sm:max-w-[86%] ${
                      message.role === "user"
                        ? "rounded-br-sm bg-gradient-to-br from-coral to-sunset text-vice-bg"
                        : "rounded-bl-sm border border-white/10 bg-vice-bg2/[0.86] text-tprimary/90 backdrop-blur-sm"
                    }`}
                  >
                    {message.text || (busy && index === messages.length - 1 ? (
                      <span className="inline-flex items-center gap-2 text-tsec">
                        <Loader2 className="h-4 w-4 animate-spin text-sunset" />
                        Thinking through your route...
                      </span>
                    ) : "")}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                send(input);
              }}
              className="relative flex items-center gap-2 border-t border-white/5 bg-vice-bg2/[0.66] px-3 py-3 sm:gap-3 sm:px-4"
            >
              <input
                data-testid="ai-chat-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask the companion anything..."
                className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.045] px-4 py-3 text-sm text-tprimary placeholder:text-tsec/40 transition-colors focus:border-sunset/40 focus:bg-white/[0.065] focus:outline-none"
              />
              <button
                type="submit"
                data-testid="ai-chat-send-btn"
                aria-label="Send AI companion message"
                disabled={busy || !input.trim()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sunset text-vice-bg shadow-[0_14px_34px_-18px_rgba(255,107,74,0.9)] transition-colors hover:bg-coral disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
