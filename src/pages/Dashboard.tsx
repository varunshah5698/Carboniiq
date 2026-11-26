import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { SectionHeading, StatusTag } from "@/components/chips";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import {
  CalendarClock,
  FileUp,
  LayoutGrid,
  Loader2,
  Plus,
  ShieldCheck,
  ShoppingCart,
  X,
} from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";

function toneForStatus(status: string) {
  if (status === "approved" || status === "paid") return "positive" as const;
  if (status === "rejected" || status === "canceled") return "negative" as const;
  if (status === "pending") return "warn" as const;
  return "neutral" as const;
}

export default function Dashboard() {
  const { user } = useAuth();
  const orders = useQuery(api.orders.listMine);
  const bookings = useQuery(api.bookings.listMine);
  const submissions = useQuery(api.submissions.listMine);
  const cancelBooking = useMutation(api.bookings.cancel);
  const isAdmin = user?.role === "admin";

  const loading = orders === undefined || bookings === undefined || submissions === undefined;

  const totalTonnes = (orders ?? []).reduce((s, o) => s + o.quantityT, 0);
  const totalSpend = (orders ?? []).reduce((s, o) => s + o.total, 0);
  const upcoming = (bookings ?? []).filter(
    (b) => b.status === "confirmed" && b.date >= new Date().toISOString().slice(0, 10),
  );
  const pending = (submissions ?? []).filter((s) => s.status === "pending");

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-border pb-5">
          <div>
            <p className="mono-label text-muted-foreground">CUSTOMER DASHBOARD</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome{user?.name ? `, ${user.name}` : ""}.
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Your orders, booked analyst time, and posted content in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              className="rounded-full bg-[var(--block-lime)] font-semibold text-black hover:bg-[var(--block-lime)]/90"
            >
              <Link to="/catalog">
                <LayoutGrid className="size-4" /> Browse catalog
              </Link>
            </Button>
            <Button asChild variant="secondary" className="border border-border font-semibold">
              <Link to="/submit">
                <FileUp className="size-4" /> Post content
              </Link>
            </Button>
            <Button asChild variant="secondary" className="border border-border font-semibold">
              <Link to="/book">
                <CalendarClock className="size-4" /> Book a call
              </Link>
            </Button>
            {isAdmin && (
              <Button
                asChild
                variant="secondary"
                className="border border-[var(--block-cyan)] font-semibold text-[var(--block-cyan)]"
              >
                <Link to="/admin">
                  <ShieldCheck className="size-4" /> Admin area
                </Link>
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" /> Loading your workspace…
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {/* stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Orders", value: String(orders.length), note: "placed to date" },
                { label: "Tonnes booked", value: totalTonnes.toLocaleString(), note: "tCO2e across orders" },
                { label: "Total spend", value: `$${totalSpend.toFixed(2)}`, note: "across all orders" },
                { label: "Upcoming calls", value: String(upcoming.length), note: `${pending.length} post(s) in review` },
              ].map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06, duration: 0.3 }}
                  className="rounded-2xl border border-border bg-card p-4"
                >
                  <p className="mono-label text-muted-foreground">{s.label}</p>
                  <p className="mt-1.5 font-mono text-3xl font-bold">{s.value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{s.note}</p>
                </motion.div>
              ))}
            </div>

            {/* orders */}
            <section>
              <SectionHeading
                kicker="CHECKOUT"
                title="Your orders"
                action={<StatusTag label="STRIPE PAYMENTS" tone="positive" />}
              />
              {orders.length === 0 ? (
                <EmptyState
                  title="No orders yet."
                  body="When you check out from a credit's detail page, the order lands here with its reference and payment status."
                  cta={{ to: "/catalog", label: "Browse the catalog" }}
                />
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border">
                  <table className="w-full min-w-[680px] text-sm">
                    <thead>
                      <tr className="mono-label border-b-2 border-border text-muted-foreground">
                        <th className="px-4 py-3 text-left">Reference</th>
                        <th className="px-4 py-3 text-left">Credit</th>
                        <th className="px-4 py-3 text-right">Qty (t)</th>
                        <th className="px-4 py-3 text-right">$/t</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o._id} className="border-b border-border last:border-b-0">
                          <td className="px-4 py-3 font-mono text-xs">{o.reference}</td>
                          <td className="px-4 py-3">
                            <Link to={`/credits/${o.creditId}`} className="underline-offset-4 hover:underline">
                              {o.creditName}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-right font-mono">{o.quantityT}</td>
                          <td className="px-4 py-3 text-right font-mono">${o.pricePerT.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold">
                            ${o.total.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <StatusTag label={o.status} tone={toneForStatus(o.status)} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* bookings */}
            <section>
              <SectionHeading
                kicker="SCHEDULE"
                title="Your booked calls"
                action={
                  <Button asChild size="sm" variant="secondary" className="border border-border">
                    <Link to="/book">
                      <Plus className="size-4" /> New booking
                    </Link>
                  </Button>
                }
              />
              {bookings.length === 0 ? (
                <EmptyState
                  title="No calls booked."
                  body="Book a 30-minute session with a CarbonQi analyst to walk through a score, a fair-value range, or a procurement shortlist."
                  cta={{ to: "/book", label: "Book a call" }}
                />
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {bookings.map((b) => (
                    <div key={b._id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-lg font-bold">
                            {b.date} · {b.slot}
                          </p>
                          <p className="mt-1 text-sm">{b.topic}</p>
                          {b.note && (
                            <p className="mt-1 text-xs text-muted-foreground">{b.note}</p>
                          )}
                        </div>
                        <StatusTag
                          label={b.status}
                          tone={b.status === "confirmed" ? "positive" : "negative"}
                        />
                      </div>
                      {b.status === "confirmed" && (
                        <button
                          onClick={async () => {
                            try {
                              await cancelBooking({ id: b._id });
                              toast.success("Booking canceled.");
                            } catch (err) {
                              toast.error(errorMessage(err, "Could not cancel."));
                            }
                          }}
                          className="mono-label mt-3 inline-flex items-center gap-1 text-muted-foreground hover:text-[var(--block-coral)]"
                        >
                          <X className="size-3" /> CANCEL BOOKING
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* submissions */}
            <section>
              <SectionHeading
                kicker="YOUR CONTENT"
                title="Posted & uploaded"
                action={
                  <Button asChild size="sm" className="rounded-full bg-[var(--block-lime)] font-semibold text-black">
                    <Link to="/submit">
                      <FileUp className="size-4" /> Post something
                    </Link>
                  </Button>
                }
              />
              {submissions.length === 0 ? (
                <EmptyState
                  title="You haven't posted anything yet."
                  body="Share project documents, listing tips, or market notes. Posts are stored in your workspace and reviewed by an admin."
                  cta={{ to: "/submit", label: "Post content" }}
                />
              ) : (
                <ul className="space-y-3">
                  {submissions.map((s) => (
                    <li key={s._id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mono-label border border-border px-1.5 py-0.5 text-muted-foreground">
                            {s.kind.replace("-", " ")}
                          </span>
                          <span className="font-semibold">{s.title}</span>
                        </div>
                        <StatusTag label={s.status} tone={toneForStatus(s.status)} />
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{s.note}</p>
                      {s.fileName && (
                        <p className="mono-label mt-2 text-muted-foreground">
                          FILE: {s.fileName}
                        </p>
                      )}
                      {s.reviewNote && (
                        <p className="mt-2 border-t-2 border-border pt-2 text-xs text-muted-foreground">
                          Review note: {s.reviewNote}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function EmptyState({
  title,
  body,
  cta,
}: {
  title: string;
  body: string;
  cta: { to: string; label: string };
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-8 text-center">
      <ShoppingCart className="mx-auto size-5 text-muted-foreground" />
      <p className="mt-3 font-bold tracking-tight">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">{body}</p>
      <Link
        to={cta.to}
        className="mt-5 inline-block rounded-full bg-[var(--block-lime)] px-4 py-2 text-sm font-semibold text-black"
      >
        {cta.label}
      </Link>
    </div>
  );
}
