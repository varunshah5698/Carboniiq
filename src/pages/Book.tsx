import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { SectionHeading, StatusTag } from "@/components/chips";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import { CalendarClock, Loader2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

const SLOTS = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
const TOPICS = [
  "Risk score walkthrough",
  "Fair-value & negotiation range",
  "Portfolio & procurement review",
  "Data, API & integration questions",
];

export default function Book() {
  const bookings = useQuery(api.bookings.listMine);
  const createBooking = useMutation(api.bookings.create);
  const cancelBooking = useMutation(api.bookings.cancel);

  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [slot, setSlot] = useState("14:00");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createBooking({ date, slot, topic, note: note || undefined });
      toast.success("Call booked.", {
        description: `${date} at ${slot} — ${topic}. Track it under “Upcoming calls” on your dashboard.`,
      });
      setNote("");
    } catch (err) {
      toast.error(errorMessage(err, "Could not book that slot."));
    } finally {
      setSaving(false);
    }
  };

  const upcoming = (bookings ?? []).filter((b) => b.status === "confirmed");

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <SectionHeading
          kicker="SCHEDULE · 30-MIN SESSION"
          title="Book time with a CarbonQi analyst"
          description="Pick a date and slot for a 30-minute session. Bookings are recorded in your workspace database — no external calendar or video provider is connected."
          action={<StatusTag label="ANALYST CALENDAR" tone="neutral" />}
        />

        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <motion.form
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            onSubmit={submit}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cq-date" className="mono-label text-muted-foreground">
                  Date
                </label>
                <input
                  id="cq-date"
                  type="date"
                  min={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 font-mono text-sm outline-none focus:border-[var(--block-lime)]"
                />
              </div>
              <div>
                <label className="mono-label text-muted-foreground">Duration</label>
                <div className="mt-2 flex h-11 items-center rounded-xl border border-border bg-secondary px-3 font-mono text-sm">
                  30 minutes
                </div>
              </div>
            </div>

            <fieldset className="mt-5">
              <legend className="mono-label mb-2 text-muted-foreground">Slot</legend>
              <div className="flex flex-wrap gap-2">
                {SLOTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSlot(s)}
                    className={`rounded-full border px-3 py-2 font-mono text-sm transition-colors ${
                      slot === s
                        ? "border-transparent bg-[var(--block-lime)] font-bold text-black"
                        : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="mono-label mb-2 text-muted-foreground">Topic</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTopic(t)}
                    className={`rounded-2xl border p-3 text-left text-sm transition-colors ${
                      topic === t
                        ? "border-[var(--block-lime)] bg-[var(--block-lime)]/15 font-semibold text-foreground"
                        : "border-border hover:border-foreground"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-5">
              <label htmlFor="cq-book-note" className="mono-label text-muted-foreground">
                Anything we should read first? (optional)
              </label>
              <textarea
                id="cq-book-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                maxLength={600}
                placeholder="e.g. Walk through the Borneo peatland score before our procurement committee meets."
                className="mt-2 w-full resize-y rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-[var(--block-lime)]"
              />
            </div>

            <Button
              type="submit"
              disabled={saving}
              className="mt-5 w-full rounded-full bg-[var(--block-lime)] py-5 font-semibold text-black hover:bg-[var(--block-lime)]/90"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <CalendarClock className="size-4" />}
              Book {date} · {slot}
            </Button>
          </motion.form>

          <div>
            <h2 className="mb-3 border-b-2 border-border pb-2 text-lg font-bold tracking-tight">
              Your bookings
            </h2>
            {bookings === undefined ? (
              <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Loading…
              </div>
            ) : bookings.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
                No bookings yet. Confirmed and canceled sessions will be listed here
                so you always know what you have on the calendar.
              </div>
            ) : (
              <ul className="space-y-3">
                {bookings.map((b) => (
                  <li key={b._id} className="rounded-2xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-lg font-bold">
                        {b.date} · {b.slot}
                      </span>
                      <StatusTag
                        label={b.status}
                        tone={b.status === "confirmed" ? "positive" : "negative"}
                      />
                    </div>
                    <p className="mt-1 text-sm">{b.topic}</p>
                    {b.note && (
                      <p className="mt-1 text-xs text-muted-foreground">{b.note}</p>
                    )}
                    {b.status === "confirmed" && (
                      <button
                        onClick={async () => {
                          try {
                            await cancelBooking({ id: b._id });
                            toast.success("Booking canceled.");
                          } catch (err) {
                            toast.error(
                              errorMessage(err, "Could not cancel."),
                            );
                          }
                        }}
                        className="mono-label mt-3 inline-flex items-center gap-1 text-muted-foreground hover:text-[var(--block-coral)]"
                      >
                        <X className="size-3" /> CANCEL BOOKING
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="mono-label mt-4 text-muted-foreground">
              UPCOMING: {upcoming.length} · NO EXTERNAL CALENDAR
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
