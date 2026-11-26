import { PANEL, SectionHeading, StatusTag } from "@/components/chips";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { getCredit } from "@/data/credits";
import { useQuery } from "convex/react";
import { ArrowUpRight, Loader2, NotebookText } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router";

const usd = (n: number) =>
  `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const day = (ts: number) => new Date(ts).toISOString().slice(0, 10);

export default function Ledgers() {
  const orders = useQuery(api.orders.listMine);
  const rows = useMemo(() => orders ?? [], [orders]);
  const loading = orders === undefined;

  const { tonnes, gross, fees, net, pendingCount } = useMemo(() => {
    const paid = rows.filter((o) => o.status === "paid");
    const g = paid.reduce((s, o) => s + o.subtotal, 0);
    const f = paid.reduce((s, o) => s + o.fee, 0);
    return {
      tonnes: paid.reduce((s, o) => s + o.quantityT, 0),
      gross: g,
      fees: f,
      net: g + f,
      pendingCount: rows.filter((o) => o.status !== "paid").length,
    };
  }, [rows]);

  const holdings = useMemo(() => {
    const map = new Map<string, { tonnes: number; cost: number }>();
    for (const o of rows) {
      if (o.status !== "paid") continue;
      const cur = map.get(o.creditId) ?? { tonnes: 0, cost: 0 };
      cur.tonnes += o.quantityT;
      cur.cost += o.total;
      map.set(o.creditId, cur);
    }
    return [...map.entries()]
      .map(([creditId, v]) => {
        const credit = getCredit(creditId);
        const market = credit?.quotedPrice ?? 0;
        const avg = v.tonnes > 0 ? v.cost / v.tonnes : 0;
        const value = market * v.tonnes;
        return {
          creditId,
          name: credit?.name ?? creditId,
          tonnes: v.tonnes,
          cost: v.cost,
          avg,
          market,
          value,
          pnl: value - v.cost,
          pnlPct: v.cost > 0 ? ((value - v.cost) / v.cost) * 100 : 0,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [rows]);

  const entries = useMemo(() => {
    const asc = [...rows].sort((a, b) => a.createdAt - b.createdAt);
    const balances = asc.reduce<number[]>(
      (acc, o) => [
        ...acc,
        (acc[acc.length - 1] ?? 0) + (o.status === "paid" ? o.total : 0),
      ],
      [],
    );
    return asc
      .map((order, i) => ({ order, balance: balances[i] }))
      .reverse();
  }, [rows]);

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-border pb-5">
          <div>
            <p className="mono-label text-muted-foreground">ACCOUNTING</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Ledgers
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Every order written to this account, plus the carbon position it
              builds. Entries are appended by checkout and never edited in
              place.
            </p>
          </div>
          <Button
            asChild
            variant="secondary"
            className="rounded-full border border-border font-semibold"
          >
            <Link to="/catalog">
              <ArrowUpRight className="size-4" /> Open a position
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" /> Loading the ledger…
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "tCO2e held",
                  value: tonnes.toLocaleString(),
                  note: `${pendingCount} entr${pendingCount === 1 ? "y" : "ies"} unsettled`,
                },
                {
                  label: "Gross purchases",
                  value: usd(gross),
                  note: "sum of settled subtotals",
                },
                {
                  label: "Platform fees",
                  value: usd(fees),
                  note: "2% of each settled order",
                },
                {
                  label: "Net settled",
                  value: usd(net),
                  note: "charged via Stripe checkout",
                },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-border bg-card p-4">
                  <p className="mono-label text-muted-foreground">{s.label}</p>
                  <p className="mt-1.5 font-mono text-2xl font-bold">{s.value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{s.note}</p>
                </div>
              ))}
            </div>

            <section>
              <SectionHeading
                kicker="POSITIONS"
                title="Carbon holdings"
                description="Marked at the catalog quoted price — an indicative mark, not a tradable bid."
              />
              {holdings.length === 0 ? (
                <div className={PANEL + " flex flex-col items-center gap-3 p-10 text-center"}>
                  <NotebookText className="size-6 text-muted-foreground" />
                  <p className="text-sm font-semibold">No settled positions yet.</p>
                  <p className="max-w-md text-sm text-muted-foreground">
                    Check out a credit and the tonnes, cost basis and mark will
                    be written here automatically.
                  </p>
                  <Button asChild className="mt-1 rounded-full font-semibold">
                    <Link to="/catalog">Browse the catalog</Link>
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead>
                      <tr className="mono-label border-b-2 border-border text-muted-foreground">
                        <th className="px-4 py-3 text-left">Credit</th>
                        <th className="px-4 py-3 text-right">Tonnes</th>
                        <th className="px-4 py-3 text-right">Avg cost</th>
                        <th className="px-4 py-3 text-right">Mark</th>
                        <th className="px-4 py-3 text-right">Cost basis</th>
                        <th className="px-4 py-3 text-right">Market value</th>
                        <th className="px-4 py-3 text-right">Unrealized</th>
                      </tr>
                    </thead>
                    <tbody>
                      {holdings.map((h) => (
                        <tr key={h.creditId} className="border-b border-border last:border-b-0">
                          <td className="px-4 py-3">
                            <Link
                              to={`/credits/${h.creditId}`}
                              className="underline-offset-4 hover:underline"
                            >
                              {h.name}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {h.tonnes.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            ${h.avg.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            ${h.market.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">{usd(h.cost)}</td>
                          <td className="px-4 py-3 text-right font-mono">{usd(h.value)}</td>
                          <td
                            className={
                              "px-4 py-3 text-right font-mono font-semibold " +
                              (h.pnl >= 0
                                ? "text-[var(--block-lime)]"
                                : "text-[var(--block-coral)]")
                            }
                          >
                            {h.pnl >= 0 ? "+" : "−"}
                            {usd(Math.abs(h.pnl))} ({h.pnlPct >= 0 ? "+" : "−"}
                            {Math.abs(h.pnlPct).toFixed(1)}%)
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section>
              <SectionHeading
                kicker="JOURNAL"
                title="Ledger entries"
                description="Append-only journal of every order on this account, newest first."
              />
              {entries.length === 0 ? (
                <div className={PANEL + " p-6 text-sm text-muted-foreground"}>
                  The journal is empty — nothing has been recorded on this
                  account yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-border">
                  <table className="w-full min-w-[820px] text-sm">
                    <thead>
                      <tr className="mono-label border-b-2 border-border text-muted-foreground">
                        <th className="px-4 py-3 text-left">Date</th>
                        <th className="px-4 py-3 text-left">Reference</th>
                        <th className="px-4 py-3 text-left">Memo</th>
                        <th className="px-4 py-3 text-right">Tonnes</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3 text-center">State</th>
                        <th className="px-4 py-3 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map(({ order, balance }) => (
                        <tr key={order._id} className="border-b border-border last:border-b-0">
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                            {day(order.createdAt)}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">
                            {order.reference ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            <Link
                              to={`/credits/${order.creditId}`}
                              className="underline-offset-4 hover:underline"
                            >
                              {order.creditName}
                            </Link>
                            <span className="ml-2 text-xs text-muted-foreground">
                              {order.paymentMode === "stripe" ? "card" : "unpaid"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {order.quantityT.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {usd(order.total)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <StatusTag
                              label={order.status}
                              tone={
                                order.status === "paid"
                                  ? "positive"
                                  : order.status === "pending"
                                    ? "warn"
                                    : "negative"
                              }
                            />
                          </td>
                          <td className="px-4 py-3 text-right font-mono">
                            {usd(balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mono-label mt-3 text-[10px] text-muted-foreground">
                MARK: CATALOG QUOTED PRICE · NOT A TRADABLE BID · DECISION SUPPORT ONLY
              </p>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
