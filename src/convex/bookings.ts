import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";

const SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

export const TOPICS = [
  "Risk score walkthrough",
  "Fair-value & negotiation range",
  "Portfolio & procurement review",
  "Data, API & integration questions",
];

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

/** Book an analyst consultation slot (scheduling — no calendar feed). */
export const create = mutation({
  args: {
    date: v.string(),
    slot: v.string(),
    topic: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, user } = await requireUser(ctx);
    const today = new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(args.date)) {
      throw new ConvexError("Pick a valid date.");
    }
    if (args.date < today) throw new ConvexError("Pick a date from today onwards.");
    if (!SLOTS.includes(args.slot)) throw new ConvexError("Pick an available slot.");
    if (!TOPICS.includes(args.topic)) throw new ConvexError("Pick a topic.");
    const note = args.note?.trim();
    if (note && note.length > 600) throw new ConvexError("Note is too long (600 character limit).");

    const email = user.email ?? "";
    await ctx.db.insert("bookings", {
      userId,
      userName: user.name ?? email ?? "Customer",
      email,
      date: args.date,
      slot: args.slot,
      topic: args.topic,
      note: note || undefined,
      status: "confirmed",
      createdAt: Date.now(),
    });
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    return await ctx.db
      .query("bookings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
  },
});

export const cancel = mutation({
  args: { id: v.id("bookings") },
  handler: async (ctx, { id }) => {
    const { userId, user } = await requireUser(ctx);
    const doc = await ctx.db.get(id);
    if (!doc) throw new ConvexError("Booking not found.");
    if (doc.userId !== userId && user.role !== "admin") {
      throw new ConvexError("You can only cancel your own bookings.");
    }
    await ctx.db.patch(id, { status: "canceled" });
  },
});

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("bookings").order("desc").take(200);
  },
});
