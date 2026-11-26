import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { internalMutation, query, type QueryCtx } from "./_generated/server";
import { getCredit } from "../data/credits";

async function requireUser(ctx: QueryCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) throw new ConvexError("Sign in required.");
  const user = await ctx.db.get(userId);
  if (!user) throw new ConvexError("Sign in required.");
  return { userId, user };
}

async function requireAdmin(ctx: QueryCtx) {
  const { userId, user } = await requireUser(ctx);
  if (user.role !== "admin") throw new ConvexError("Admin access required.");
  return { userId, user };
}

const FEE_RATE = 0.02;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Money is always re-derived on the server from the catalog price. */
export function orderTotals(creditId: string, quantityT: number) {
  const credit = getCredit(creditId);
  if (!credit) throw new ConvexError("Unknown credit in catalog.");
  const qty = Math.round(quantityT);
  if (!Number.isFinite(qty) || qty < 1 || qty > 100_000) {
    throw new ConvexError("Quantity must be between 1 and 100,000 tCO2e.");
  }
  const pricePerT = credit.quotedPrice;
  const subtotal = round2(pricePerT * qty);
  const fee = round2(subtotal * FEE_RATE);
  return { credit, qty, pricePerT, subtotal, fee, total: round2(subtotal + fee) };
}

/**
 * Internal: inserts a finalized order. Only reachable through the Stripe
 * checkout action, which verifies payment before calling with status "paid".
 */
export const record = internalMutation({
  args: {
    userId: v.id("users"),
    creditId: v.string(),
    quantityT: v.number(),
    paymentMode: v.union(v.literal("stripe"), v.literal("manual")),
    status: v.union(v.literal("paid"), v.literal("pending"), v.literal("canceled")),
    paymentIntentId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new ConvexError("Account not found.");
    const { credit, qty, pricePerT, subtotal, fee, total } = orderTotals(
      args.creditId,
      args.quantityT,
    );
    const reference = `CQ-${Date.now().toString(36).toUpperCase()}`;

    await ctx.db.insert("orders", {
      userId: args.userId,
      userName: user.name ?? user.email ?? "Customer",
      creditId: credit.id,
      creditName: credit.name,
      quantityT: qty,
      pricePerT,
      subtotal,
      fee,
      total,
      paymentMode: args.paymentMode,
      status: args.status,
      paymentIntentId: args.paymentIntentId,
      reference,
      createdAt: Date.now(),
    });
    return { reference, total };
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    return await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
  },
});

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("orders").order("desc").take(200);
  },
});
