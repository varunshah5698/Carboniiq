"use node";

import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import Stripe from "stripe";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { orderTotals } from "./orders";

function stripeConfigured() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const publishableKey =
    process.env.STRIPE_PUBLISHABLE_KEY ?? process.env.VITE_STRIPE_PUBLISHABLE_KEY;
  return { secretKey, publishableKey, ready: Boolean(secretKey && publishableKey) };
}

/** Cheap probe: are Stripe keys configured in this deployment? */
export const status = action({
  args: {},
  handler: async (): Promise<{ ready: boolean }> => {
    return { ready: stripeConfigured().ready };
  },
});

/**
 * Step 1 — called when the buyer proceeds to payment. Creates a Stripe
 * PaymentIntent for the server-computed order total and returns everything the
 * client needs to mount Stripe Elements. When Stripe keys are not configured,
 * returns `configured: false` so the UI can fall back to recording a pending
 * order instead of charging a card.
 */
export const prepare = action({
  args: { creditId: v.string(), quantityT: v.number() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new ConvexError("Sign in required.");
    const { qty, total } = orderTotals(args.creditId, args.quantityT);
    const { secretKey, publishableKey, ready } = stripeConfigured();
    if (!ready || !secretKey || !publishableKey) {
      return { configured: false as const, amountUsd: total };
    }
    const stripe = new Stripe(secretKey);
    const intent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100),
      currency: "usd",
      automatic_payment_methods: { enabled: true },
      metadata: {
        creditId: args.creditId,
        quantityT: String(qty),
        userId,
        source: "carbonqi-checkout",
      },
    });
    return {
      configured: true as const,
      amountUsd: total,
      publishableKey,
      clientSecret: intent.client_secret ?? "",
    };
  },
});

/**
 * Step 2 — records the order. If Stripe is configured, the payment intent is
 * re-fetched server-side and must be succeeded with an amount matching the
 * server-computed total before the order is stored as paid. If Stripe keys are
 * absent, the order is recorded as pending (no card is collected).
 */
export const finalize = action({
  args: {
    creditId: v.string(),
    quantityT: v.number(),
    paymentIntentId: v.optional(v.string()),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{ reference: string; total: number }> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new ConvexError("Sign in required.");
    const { total } = orderTotals(args.creditId, args.quantityT);
    const { secretKey, ready } = stripeConfigured();

    let paymentMode: "stripe" | "manual" = "manual";
    let status: "paid" | "pending" = "pending";

    if (ready && secretKey) {
      if (!args.paymentIntentId) {
        throw new ConvexError("Payment confirmation is required.");
      }
      const stripe = new Stripe(secretKey);
      const intent = await stripe.paymentIntents.retrieve(args.paymentIntentId);
      if (intent.status !== "succeeded") {
        throw new ConvexError(
          `Payment is not complete (status: ${intent.status}).`,
        );
      }
      if (intent.amount !== Math.round(total * 100)) {
        throw new ConvexError("Payment amount does not match the order total.");
      }
      paymentMode = "stripe";
      status = "paid";
    }

    return await ctx.runMutation(internal.orders.record, {
      userId,
      creditId: args.creditId,
      quantityT: args.quantityT,
      paymentMode,
      status,
      paymentIntentId: args.paymentIntentId,
    });
  },
});
