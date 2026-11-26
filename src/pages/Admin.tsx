import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { SectionHeading, StatusTag } from "@/components/chips";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import { Check, Loader2, ShieldCheck, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

function toneForStatus(status: string) {
  if (status === "approved" || status === "paid") return "positive" as const;
  if (status === "rejected" || status === "canceled") return "negative" as const;
  if (status === "pending") return "warn" as const;
  return "neutral" as const;
}

export default function Admin() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const claimAdmin = useMutation(api.admin.claimAdmin);
  const reviewSubmission = useMutation(api.submissions.review);
  const removeComment = useMutation(api.comments.remove);
  const cancelBooking = useMutation(api.bookings.cancel);

  const counts = useQuery(api.admin.counts, isAdmin ? {} : "skip");
  const users = useQuery(api.admin.listUsers, isAdmin ? {} : "skip");
  const submissions = useQuery(api.submissions.listAll, isAdmin ? {} : "skip");
  const bookings = useQuery(api.bookings.listAll, isAdmin ? {} : "skip");
  const orders = useQuery(api.orders.listAll, isAdmin ? {} : "skip");
  const comments = useQuery(api.comments.listAll, isAdmin ? {} : "skip");

  const [claiming, setClaiming] = useState(false);

  const claim = async () => {
    setClaiming(true);
    try {
      await claimAdmin({});
      toast.success("You are now the admin for this deployment.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not claim admin."));
    } finally {
      setClaiming(false);
    }
  };

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="mx-auto w-full max-w-2xl px-4 py-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border bg-card hard-cyan"
          >
            <div className="flex items-center justify-between border-b-2 border-border px-5 py-3">
              <span className="mono-label inline-flex items-center gap-1.5 text-muted-foreground">
                <ShieldCheck className="size-3.5" /> ADMIN AREA
              </span>
              <StatusTag label="GATED" tone="warn" />
            </div>
            <div className="p-6">
              <h1 className="text-xl font-bold tracking-tight">
                No admin is claimed yet.
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                This deployment boots with an open admin slot: the first signed-in
                customer to claim it becomes the admin, and once claimed, nobody else
                can take it. The admin area manages posted content, bookings, orders,
                comments, and users — it cannot change risk scores, which are
                deterministic outputs of the published method.
              </p>
              <Button
                onClick={claim}
                disabled={claiming}
                className="mt-5 rounded-full bg-[var(--block-lime)] font-semibold text-black hover:bg-[var(--block-lime)]/90"
              >
                {claiming ? <Loader2 className="size-4 animate-spin" /> : null}
                Claim admin for this deployment
              </Button>
              <p className="mono-label mt-4 text-muted-foreground">
                SIGNED IN AS {user?.email ?? "unknown"}
              </p>
            </div>
          </motion.div>
        </div>
      </AppShell>
    );
  }

  const loading =
    counts === undefined ||
    users === undefined ||
    submissions === undefined ||
    bookings === undefined ||
    orders === undefined ||
    comments === undefined;

  const pendingSubs = (submissions ?? []).filter((s) => s.status === "pending");
  const otherSubs = (submissions ?? []).filter((s) => s.status !== "pending");

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <SectionHeading
          kicker="ADMIN AREA"
          title="Manage the workspace"
          description="Review customer posts, inspect bookings and orders, moderate comments, and see who has an account."
          action={<StatusTag label="ADMIN" tone="neutral" />}
        />

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" /> Loading admin data…
          </div>
        ) : (
          <div className="space-y-10">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Pending posts", value: counts.pendingSubmissions },
                { label: "Confirmed calls", value: counts.bookings },
                { label: "Orders", value: counts.orders },
                { label: "Comments", value: counts.comments },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-border bg-card p-4">
                  <p className="mono-label text-muted-foreground">{s.label}</p>
                  <p className="mt-1.5 font-mono text-3xl font-bold">{s.value}</p>
                </div>
              ))}
            </div>

            {/* submissions review */}
            <section>
              <SectionHeading
                kicker="CONTENT REVIEW"
                title="Customer posts"
                description="Approve or reject posts and leave a note the customer will see on their dashboard."
              />
              {pendingSubs.length === 0 && otherSubs.length === 0 ? (
                <EmptyRow text="No submissions yet." />
              ) : (
                <ul className="space-y-3">
                  {[...pendingSubs, ...otherSubs].map((s) => (
                    <li key={s._id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mono-label border border-border px-1.5 py-0.5 text-muted-foreground">
                            {s.kind.replace("-", " ")}
                          </span>
                          <span className="font-semibold">{s.title}</span>
                          <span className="mono-label text-muted-foreground">
                            BY {s.ownerName}
                          </span>
                        </div>
                        <StatusTag label={s.status} tone={toneForStatus(s.status)} />
                      </div>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{s.note}</p>
                      {s.fileName && (
                        <p className="mono-label mt-2 text-muted-foreground">
                          FILE: {s.fileName}
                        </p>
                      )}
                      {s.reviewNote && (
                        <p className="mono-label mt-1 text-muted-foreground">
                          REVIEW NOTE: {s.reviewNote}
                        </p>
                      )}
                      {s.status === "pending" && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            onClick={async () => {
                              try {
                                await reviewSubmission({ id: s._id, status: "approved" });
                                toast.success("Submission approved.");
                              } catch (err) {
                                toast.error(errorMessage(err, "Action failed — try again."));
                              }
                            }}
                            className="rounded-full bg-[var(--block-lime)] font-semibold text-black"
                          >
                            <Check className="size-4" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () => {
                              try {
                                await reviewSubmission({ id: s._id, status: "rejected" });
                                toast.success("Submission rejected.");
                              } catch (err) {
                                toast.error(errorMessage(err, "Action failed — try again."));
                              }
                            }}
                            className="border border-border font-semibold"
                          >
                            <X className="size-4" /> Reject
                          </Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* orders */}
            <section>
              <SectionHeading title="Orders" kicker="CHECKOUT" />
              {orders.length === 0 ? (
                <EmptyRow text="No orders yet." />
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border">
                  <table className="w-full min-w-[720px] text-sm">
                    <thead>
                      <tr className="mono-label border-b-2 border-border text-muted-foreground">
                        <th className="px-4 py-3 text-left">Reference</th>
                        <th className="px-4 py-3 text-left">Customer</th>
                        <th className="px-4 py-3 text-left">Credit</th>
                        <th className="px-4 py-3 text-right">Qty</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o._id} className="border-b border-border last:border-b-0">
                          <td className="px-4 py-3 font-mono text-xs">{o.reference}</td>
                          <td className="px-4 py-3">{o.userName}</td>
                          <td className="px-4 py-3">{o.creditName}</td>
                          <td className="px-4 py-3 text-right font-mono">{o.quantityT}</td>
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
              <SectionHeading title="Bookings" kicker="SCHEDULE" />
              {bookings.length === 0 ? (
                <EmptyRow text="No bookings yet." />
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
                          <p className="mono-label mt-1 text-muted-foreground">
                            {b.userName} {b.email ? `· ${b.email}` : ""}
                          </p>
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
                              toast.error(errorMessage(err, "Action failed — try again."));
                            }
                          }}
                          className="mono-label mt-3 inline-flex items-center gap-1 text-muted-foreground hover:text-[var(--block-coral)]"
                        >
                          <X className="size-3" /> CANCEL
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* comments */}
            <section>
              <SectionHeading title="Comments" kicker="MODERATION" />
              {comments.length === 0 ? (
                <EmptyRow text="No comments yet." />
              ) : (
                <ul className="space-y-3">
                  {comments.map((c) => (
                    <li key={c._id} className="rounded-2xl border border-border bg-card p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="mono-label text-muted-foreground">
                          {c.authorName} · {c.creditId} ·{" "}
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                        <button
                          onClick={async () => {
                            try {
                              await removeComment({ id: c._id });
                              toast.success("Comment removed.");
                            } catch (err) {
                              toast.error(errorMessage(err, "Action failed — try again."));
                            }
                          }}
                          className="mono-label inline-flex items-center gap-1 text-muted-foreground hover:text-[var(--block-coral)]"
                        >
                          <Trash2 className="size-3" /> REMOVE
                        </button>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                        {c.body}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* users */}
            <section>
              <SectionHeading title="Users" kicker="ACCOUNTS" />
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="mono-label border-b-2 border-border text-muted-foreground">
                      <th className="px-4 py-3 text-left">Name</th>
                      <th className="px-4 py-3 text-left">Email</th>
                      <th className="px-4 py-3 text-center">Role</th>
                      <th className="px-4 py-3 text-right">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-b border-border last:border-b-0">
                        <td className="px-4 py-3">{u.name ?? "—"}</td>
                        <td className="px-4 py-3 font-mono text-xs">{u.email ?? "—"}</td>
                        <td className="px-4 py-3 text-center">
                          <StatusTag
                            label={u.role}
                            tone={u.role === "admin" ? "positive" : "neutral"}
                          />
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}

function EmptyRow({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
