import { PANEL, SectionHeading, StatusTag } from "@/components/chips";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";
import { CREDITS } from "@/data/credits";
import { errorMessage } from "@/lib/errors";
import { analyzeCredit } from "@/lib/risk";
import { useAction } from "convex/react";
import { Loader2, SendHorizontal, SquareTerminal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

type Role = "user" | "assistant";

interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  meta?: string;
}

const newId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

const SUGGESTIONS = [
  "Compare the two cheapest credits",
  "Which credit is most mispriced vs peers?",
  "Stress-test cq-borneo-peat-23",
  "Build a three-credit low-risk basket",
];

/** Deterministic fallback so the terminal still answers without a model key. */
function offlineAnswer(text: string): string {
  const q = text.toLowerCase();
  const hit = CREDITS.find(
    (c) => q.includes(c.id.toLowerCase()) || q.includes(c.name.toLowerCase()),
  );
  if (hit) {
    const a = analyzeCredit(hit, CREDITS);
    return [
      `${hit.name} (${hit.id})`,
      `Risk ${a.riskScore}/100 — ${a.band} band · verdict ${a.recommendation} (confidence ${a.recommendationConfidence}).`,
      `Quoted $${hit.quotedPrice.toFixed(2)}/t · fair range $${a.fairValue.low.toFixed(2)}–$${a.fairValue.high.toFixed(2)} (mid $${a.fairValue.mid.toFixed(2)}).`,
      `Top driver: ${a.drivers[0]?.label ?? "n/a"} · evidence ${a.evidence.total} items (${a.evidence.confidence} confidence).`,
      `Caveat: ${a.caveats[0] ?? "none recorded"}`,
    ].join("\n");
  }
  if (q.includes("compare") || q.includes("best") || q.includes("rank") || q.includes("cheap")) {
    const lines = CREDITS.map((c) => ({ c, a: analyzeCredit(c, CREDITS) }))
      .sort((x, y) => x.a.riskScore - y.a.riskScore)
      .map(
        ({ c, a }) =>
          `${String(a.riskScore).padStart(3, " ")}  ${a.band.padEnd(8)}  ${a.recommendation.padEnd(9)}  $${c.quotedPrice
            .toFixed(2)
            .padStart(6)}  ${c.name}`,
      );
    return ["RISK  BAND      VERDICT    QUOTE    CREDIT", ...lines].join("\n");
  }
  return "Local engine online. Ask about a credit by name or id (for example cq-borneo-peat-23), or ask to compare the catalog. Full conversational analysis switches on once the model key is configured on this deployment.";
}

export default function Terminal() {
  const chat = useAction(api.terminal.chat);
  const probe = useAction(api.terminal.status);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [status, setStatus] = useState<{ configured: boolean; model: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let alive = true;
    probe()
      .then((s) => {
        if (alive) setStatus(s);
      })
      .catch(() => {
        if (alive) setStatus({ configured: false, model: "local engine" });
      });
    return () => {
      alive = false;
    };
  }, [probe]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  const digest = useMemo(() => {
    const blocks = CREDITS.map((c) => {
      const a = analyzeCredit(c, CREDITS);
      return [
        `- ${c.id} — ${c.name} (${c.country}, ${c.projectType}, vintage ${c.vintage}, ${c.registry} ${c.registryId})`,
        `  quote $${c.quotedPrice.toFixed(2)}/t | risk ${a.riskScore}/100 ${a.band} | fair low $${a.fairValue.low.toFixed(2)} mid $${a.fairValue.mid.toFixed(2)} high $${a.fairValue.high.toFixed(2)} | modeled gap ${a.fairValue.discountPct.toFixed(1)}% | verdict ${a.recommendation} (${a.recommendationConfidence})`,
        `  peer premium ${a.premiumVsMedianPct >= 0 ? "+" : ""}${a.premiumVsMedianPct.toFixed(1)}% vs peers | evidence ${a.evidence.total} items, coverage ${(a.evidence.coverage * 100).toFixed(0)}%, confidence ${a.evidence.confidence} | negotiation open $${a.negotiation.open.toFixed(2)} target $${a.negotiation.target.toFixed(2)} ceiling $${a.negotiation.ceiling.toFixed(2)}`,
        `  drivers: ${a.drivers
          .slice(0, 3)
          .map((d) => `${d.label} (${d.contribution >= 0 ? "+" : ""}${d.contribution.toFixed(1)})`)
          .join("; ")}`,
        `  caveat: ${a.caveats[0] ?? "none recorded"}`,
      ].join("\n");
    });
    return `As-of epoch 2026-10-04 · catalog ${CREDITS.length} credits\n\n${blocks.join("\n\n")}`;
  }, []);

  async function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    const userMessage: ChatMessage = { id: newId(), role: "user", content: trimmed };
    const next = [...messages, userMessage];
    setMessages(next);
    setInput("");
    setNotice(null);
    setPending(true);
    try {
      const res = await chat({
        messages: next.map((m) => ({ role: m.role, content: m.content })),
        marketDigest: digest,
      });
      setMessages((prev) => [
        ...prev,
        { id: newId(), role: "assistant", content: res.content, meta: res.model },
      ]);
    } catch (err) {
      const reason = errorMessage(err, "Terminal request failed.");
      setMessages((prev) => [
        ...prev,
        { id: newId(), role: "assistant", content: offlineAnswer(trimmed), meta: "local engine" },
      ]);
      setNotice(`${reason} — answered locally instead.`);
    } finally {
      setPending(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <div className="border-b-2 border-border pb-5">
          <p className="mono-label text-muted-foreground">LLM INTERFACE</p>
          <h1 className="mt-2 flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
            <SquareTerminal className="size-7 text-[var(--block-lime)]" />
            Analyst terminal
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            Ask the analyst about any credit, position or scenario. Requests are
            relayed through the backend together with the deterministic engine's
            digest, so answers quote the same numbers the rest of CarbonQi shows.
          </p>
        </div>

        <section className="mt-8">
          <SectionHeading
            kicker="SESSION"
            title="CarbonQi analyst"
            action={
              status === null ? (
                <StatusTag label="PROBING…" tone="neutral" />
              ) : status.configured ? (
                <StatusTag label={`MODEL ${status.model}`} tone="positive" />
              ) : (
                <StatusTag label="LOCAL ENGINE" tone="warn" />
              )
            }
          />

          <div className={PANEL + " overflow-hidden"}>
            <div className="flex items-center gap-2 border-b border-border bg-[var(--sidebar)] px-4 py-2.5">
              <span className="size-2.5 rounded-full bg-[var(--block-coral)]/70" />
              <span className="size-2.5 rounded-full bg-[var(--block-amber)]/70" />
              <span className="size-2.5 rounded-full bg-[var(--block-lime)]/70" />
              <span className="mono-label ml-2 text-muted-foreground">
                carbonqi-analyst — read-only decision support
              </span>
            </div>

            <div ref={scrollRef} className="h-[52vh] overflow-y-auto px-4 py-4">
              <div className="space-y-4 font-mono text-sm">
                <div className="flex gap-3">
                  <span className="mono-label shrink-0 pt-0.5 text-[var(--block-lime)]">
                    analyst
                  </span>
                  <p className="whitespace-pre-wrap text-muted-foreground">
                    {`Terminal online. ${CREDITS.length} credits in the market digest, engine method carbonqi-risk-v1.0.0. Ask a question or pick a prompt below.`}
                  </p>
                </div>

                {messages.map((m) => (
                  <div key={m.id} className="flex gap-3">
                    <span
                      className={
                        "mono-label shrink-0 pt-0.5 " +
                        (m.role === "user"
                          ? "text-[var(--block-cyan)]"
                          : "text-[var(--block-lime)]")
                      }
                    >
                      {m.role === "user" ? "you" : "analyst"}
                    </span>
                    <div className="min-w-0">
                      <p className="whitespace-pre-wrap">{m.content}</p>
                      {m.meta ? (
                        <p className="mono-label mt-1.5 text-[9px] text-muted-foreground">
                          {m.meta}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}

                {pending ? (
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span className="mono-label shrink-0 text-[var(--block-lime)]">
                      analyst
                    </span>
                    <span className="flex items-center gap-2">
                      <Loader2 className="size-3.5 animate-spin" /> thinking…
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="border-t border-border px-4 py-3">
              <div className="mb-2 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => submit(s)}
                    disabled={pending}
                    className="rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-[var(--block-lime)]/50 hover:text-foreground disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="flex items-end gap-2">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void submit(input);
                    }
                  }}
                  placeholder="Ask about a credit, a position or a scenario… (Enter to send, Shift+Enter for a new line)"
                  className="min-h-[52px] resize-none rounded-2xl border-border bg-background font-mono text-sm"
                  rows={2}
                />
                <Button
                  onClick={() => void submit(input)}
                  disabled={pending || input.trim() === ""}
                  className="h-[52px] rounded-2xl px-5 font-semibold"
                >
                  {pending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <SendHorizontal className="size-4" />
                  )}
                  Send
                </Button>
              </div>
              {notice ? (
                <p className="mono-label mt-2 text-[10px] text-[var(--block-amber)]">
                  {notice}
                </p>
              ) : status && !status.configured ? (
                <p className="mono-label mt-2 text-[10px] text-muted-foreground">
                  MODEL KEY NOT SET ON THIS DEPLOYMENT — REPLIES COME FROM THE LOCAL ENGINE.
                  ADD THE PROVIDER KEY IN THE PROJECT KEYS TAB TO ENABLE FULL ANALYSIS.
                </p>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
