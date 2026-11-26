import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe, type StripeElementsOptions } from "@stripe/stripe-js";
import { SectionHeading, StatusTag } from "@/components/chips";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { getCredit } from "@/data/credits";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { useAction } from "convex/react";
import { motion } from "framer-motion";
import { CreditCard, Loader2, Lock, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

const FEE_RATE = 0.02;

type Receipt = { reference: string; total: number; paid: boolean };
type Session = {
  clientSecret: string;
  publishableKey: string;
  amountUsd: number;
};

const STRIPE_APPEARANCE: StripeElementsOptions["appearance"] = {
  theme: "night",
  variables: {
    colorPrimary: "#22c55e",
    colorBackground: "#0b0c0e",
    colorText: "#e7e9ea",
    colorDanger: "#f43f5e",
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, "Courier New", monospace',
    borderRadius: "14px",
  },
};

/** Card form rendered inside <Elements> once a PaymentIntent exists. */
function PaymentForm({
  total,
  onPaid,
}: {
  total: number;
  onPaid: (paymentIntentId: string) => Promise<void>;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [paying, setPaying] = useState(false);

  const pay = async () => {
    if (!stripe || !elements) return;
    setPaying(true);
    try {
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: { return_url: window.location.href },
        redirect: "if_required",
      });
      if (result.error) {
        toast.error(result.error.message ?? "Payment could not be processed.");
        return;
      }
      const intent = result.paymentIntent;
      if (!intent) {
        toast.error("Payment could not be confirmed. Please try again.");
        return;
      }
      if (intent.status !== "succeeded") {
        toast.error(`Payment is not complete (status: ${intent.status}).`);
        return;
      }
      await onPaid(intent.id);
    } catch (err) {
      toast.error(errorMessage(err, "Payment could not be completed."));
    } finally {
      setPaying(false);
    }
  };

  return (
    <div>
      <PaymentElement />
      <Button
        onClick={pay}
        disabled={paying || !stripe || !elements}
        className="mt-5 w-full rounded-full bg-[var(--block-lime)] py-5 text-base font-bold text-black hover:bg-[var(--block-lime)]/90"
      >
        {paying ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
        Pay ${total.toFixed(2)}
      </Button>
      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[var(--block-lime)]" />
        Card details are collected by Stripe and never touch CarbonQi servers.
        High-impact purchases are never executed automatically — re-check the
        risk score, evidence, and caveats before committing capital.
      </p>
    </div>
  );
}

export default function Checkout() {
  const { creditId } = useParams();
  const credit = getCredit(creditId);
  const checkStatus = useAction(api.checkout.status);
  const prepareCheckout = useAction(api.checkout.prepare);
  const finalizeCheckout = useAction(api.checkout.finalize);

  const [quantity, setQuantity] = useState(10);
  const [stripeReady, setStripeReady] = useState<boolean | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [stage, setStage] = useState<"review" | "payment">("review");
  const [working, setWorking] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    let cancelled = false;
    checkStatus()
      .then((s) => {
        if (!cancelled) setStripeReady(s.ready);
      })
      .catch(() => {
        if (!cancelled) setStripeReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, [checkStatus]);

  const qty = Math.max(1, Math.min(100000, Math.round(quantity || 1)));
  const pricing = useMemo(() => {
    if (!credit) return null;
    const subtotal = Math.round(credit.quotedPrice * qty * 100) / 100;
    const fee = Math.round(subtotal * FEE_RATE * 100) / 100;
    return { subtotal, fee, total: Math.round((subtotal + fee) * 100) / 100 };
  }, [credit, qty]);

  const stripePromise = useMemo(
    () => (session ? loadStripe(session.publishableKey) : null),
    [session],
  );

  if (!credit || !pricing) {
    return (
      <AppShell>
        <div className="mx-auto w-full max-w-3xl px-4 py-24 text-center">
          <p className="font-mono text-6xl font-bold">404</p>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            Nothing to check out
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The credit <span className="font-mono">{creditId}</span> could not
            be found in the catalog.
          </p>
          <Link
            to="/catalog"
            className="mt-6 inline-block rounded-full bg-[var(--block-lime)] px-4 py-2 font-semibold text-black"
          >
            Back to catalog
          </Link>
        </div>
      </AppShell>
    );
  }

  const startPayment = async () => {
    setWorking(true);
    try {
      const prepared = await prepareCheckout({
        creditId: credit.id,
        quantityT: qty,
      });
      if (!prepared.configured) {
        // Stripe keys are not present in this deployment: record the order
        // as pending instead of collecting a card.
        setStripeReady(false);
        const result = await finalizeCheckout({
          creditId: credit.id,
          quantityT: qty,
        });
        setReceipt({ ...result, paid: false });
        toast.success("Order recorded.", {
          description: `Reference ${result.reference} — awaiting payment.`,
        });
        return;
      }
      setStripeReady(true);
      setSession({
        clientSecret: prepared.clientSecret,
        publishableKey: prepared.publishableKey,
        amountUsd: prepared.amountUsd,
      });
      setStage("payment");
    } catch (err) {
      toast.error(errorMessage(err, "Could not start checkout."));
    } finally {
      setWorking(false);
    }
  };

  const handlePaid = async (paymentIntentId: string) => {
    const result = await finalizeCheckout({
      creditId: credit.id,
      quantityT: qty,
      paymentIntentId,
    });
    setReceipt({ ...result, paid: true });
    toast.success("Payment confirmed.", {
      description: `Receipt ${result.reference} is on your dashboard.`,
    });
  };

  if (receipt) {
    return (
      <AppShell>
        <div className="mx-auto w-full max-w-2xl px-4 py-16">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border bg-card hard-lime"
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <span className="mono-label text-muted-foreground">
                ORDER CONFIRMED
              </span>
              {receipt.paid ? (
                <StatusTag label="PAID" tone="positive" />
              ) : (
                <StatusTag label="AWAITING PAYMENT" tone="warn" />
              )}
            </div>
            <div className="p-6">
              <h1 className="text-2xl font-bold tracking-tight">
                {receipt.paid
                  ? "Your order is confirmed."
                  : "Your order has been recorded."}
              </h1>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border p-3">
                  <p className="mono-label text-muted-foreground">Reference</p>
                  <p className="mt-1 font-mono text-sm font-bold">
                    {receipt.reference}
                  </p>
                </div>
                <div className="rounded-xl border border-border p-3">
                  <p className="mono-label text-muted-foreground">Quantity</p>
                  <p className="mt-1 font-mono text-sm font-bold">
                    {qty} tCO2e
                  </p>
                </div>
                <div className="rounded-xl border border-border p-3">
                  <p className="mono-label text-muted-foreground">Total</p>
                  <p className="mt-1 font-mono text-sm font-bold">
                    ${receipt.total.toFixed(2)}
                  </p>
                </div>
              </div>
              <p className="mt-5 text-sm leading-6 text-muted-foreground">
                {receipt.paid
                  ? "Payment was processed by Stripe. The order is stored in your Convex database and visible under “Your orders”."
                  : "No card was charged — Stripe keys are not configured in this deployment yet, so the order is stored as pending. Add your Stripe keys to enable card payments."}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/dashboard"
                  className="rounded-full bg-[var(--block-lime)] px-4 py-2.5 font-semibold text-black"
                >
                  Go to dashboard
                </Link>
                <Link
                  to="/catalog"
                  className="rounded-full border border-border px-4 py-2.5 font-semibold hover:border-[var(--block-lime)] hover:text-[var(--block-lime)]"
                >
                  Keep browsing
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </AppShell>
    );
  }

  if (stage === "payment" && session) {
    return (
      <AppShell>
        <div className="mx-auto w-full max-w-5xl px-4 py-10">
          <SectionHeading
            kicker="CHECKOUT"
            title="Complete your payment"
            action={<StatusTag label="SECURE · STRIPE" tone="positive" />}
          />
          <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="mono-label text-muted-foreground">Order summary</p>
              <h2 className="mt-2 text-xl font-bold tracking-tight">
                {credit.name}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {credit.operator} · {credit.projectType} · vintage{" "}
                {credit.vintage} · {credit.registry}
              </p>
              <dl className="mt-5 space-y-2 border-t-2 border-border pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">
                    {qty} × ${credit.quotedPrice.toFixed(2)}
                  </dt>
                  <dd className="font-mono">${pricing.subtotal.toFixed(2)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Platform fee (2%)</dt>
                  <dd className="font-mono">${pricing.fee.toFixed(2)}</dd>
                </div>
                <div className="flex justify-between border-t-2 border-border pt-3 text-base font-bold">
                  <dt>Total</dt>
                  <dd className="font-mono">${pricing.total.toFixed(2)}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => {
                  setStage("review");
                  setSession(null);
                }}
                className="mono-label mt-5 text-muted-foreground underline-offset-4 hover:text-[var(--block-lime)] hover:underline"
              >
                ← CHANGE QUANTITY
              </button>
            </div>

            <div className="rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <span className="mono-label inline-flex items-center gap-1.5">
                  <CreditCard className="size-3.5" /> PAYMENT
                </span>
                <StatusTag label="STRIPE" tone="positive" />
              </div>
              <div className="p-5">
                {stripePromise ? (
                  <Elements
                    stripe={stripePromise}
                    options={{
                      clientSecret: session.clientSecret,
                      appearance: STRIPE_APPEARANCE,
                    }}
                  >
                    <PaymentForm
                      total={pricing.total}
                      onPaid={handlePaid}
                    />
                  </Elements>
                ) : (
                  <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> Loading secure
                    payment form…
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <SectionHeading
          kicker="CHECKOUT"
          title="Review and place your order"
          action={
            stripeReady === true ? (
              <StatusTag label="SECURE · STRIPE" tone="positive" />
            ) : stripeReady === false ? (
              <StatusTag label="AWAITING STRIPE KEYS" tone="warn" />
            ) : null
          }
        />

        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          {/* order panel */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <p className="mono-label text-muted-foreground">Order summary</p>
            <Link to={`/credits/${credit.id}`} className="mt-2 block">
              <h2 className="text-xl font-bold tracking-tight hover:text-[var(--block-lime)]">
                {credit.name}
              </h2>
            </Link>
            <p className="mt-1 text-sm text-muted-foreground">
              {credit.operator} · {credit.projectType} · vintage{" "}
              {credit.vintage} · {credit.registry}
            </p>

            <div className="mt-5">
              <label htmlFor="cq-qty" className="mono-label text-muted-foreground">
                Quantity (tCO2e)
              </label>
              <input
                id="cq-qty"
                type="number"
                min={1}
                max={100000}
                value={qty}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="mt-2 h-11 w-40 rounded-xl border border-border bg-background px-3 font-mono outline-none focus:border-[var(--block-lime)]"
              />
            </div>

            <dl className="mt-5 space-y-2 border-t-2 border-border pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">
                  {qty} × ${credit.quotedPrice.toFixed(2)}
                </dt>
                <dd className="font-mono">${pricing.subtotal.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Platform fee (2%)</dt>
                <dd className="font-mono">${pricing.fee.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between border-t-2 border-border pt-3 text-base font-bold">
                <dt>Total</dt>
                <dd className="font-mono">${pricing.total.toFixed(2)}</dd>
              </div>
            </dl>

            <p className="mono-label mt-4 text-muted-foreground">
              PRICE IS DERIVED SERVER-SIDE FROM THE CATALOG
            </p>
          </div>

          {/* payment panel */}
          <div className="rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <span className="mono-label inline-flex items-center gap-1.5">
                <CreditCard className="size-3.5" /> PAYMENT
              </span>
              {stripeReady === true ? (
                <StatusTag label="STRIPE" tone="positive" />
              ) : stripeReady === false ? (
                <StatusTag label="KEYS REQUIRED" tone="warn" />
              ) : (
                <StatusTag label="CHECKING…" tone="neutral" />
              )}
            </div>
            <div className="p-5">
              {stripeReady === false ? (
                <div className="rounded-2xl border border-[var(--block-amber)]/50 bg-[var(--block-amber)]/10 p-4 text-sm leading-6">
                  <strong className="text-[var(--block-amber)]">
                    Card payments are not enabled yet.
                  </strong>{" "}
                  Add <span className="font-mono text-xs">STRIPE_SECRET_KEY</span>{" "}
                  and{" "}
                  <span className="font-mono text-xs">
                    STRIPE_PUBLISHABLE_KEY
                  </span>{" "}
                  to your Convex deployment to take live payments. Until then,
                  orders are recorded as pending — no card is charged.
                </div>
              ) : (
                <div className="rounded-2xl border border-[var(--block-lime)]/40 bg-[var(--block-lime)]/10 p-4 text-sm leading-6">
                  <strong className="text-[var(--block-lime)]">
                    Payments are processed by Stripe.
                  </strong>{" "}
                  You will enter card details on the next step. The order total
                  is computed and verified on our server before any charge is
                  confirmed.
                </div>
              )}

              <Button
                onClick={startPayment}
                disabled={working || stripeReady === null}
                className="mt-5 w-full rounded-full bg-[var(--block-lime)] py-5 text-base font-bold text-black hover:bg-[var(--block-lime)]/90"
              >
                {working ? <Loader2 className="size-4 animate-spin" /> : null}
                {stripeReady === false
                  ? "Record order — "
                  : "Continue to payment — "}
                ${pricing.total.toFixed(2)}
              </Button>

              <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[var(--block-lime)]" />
                High-impact purchases are never executed automatically. CarbonQi
                is decision support: re-check the risk score, evidence, and
                caveats before committing capital on a live market.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
