import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";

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

/**
 * Bootstrap: the first customer to claim admin becomes the admin, and only
 * while no admin exists. Later attempts are rejected so the area stays gated.
 */
export const claimAdmin = mutation({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    const existing = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .first();
    if (existing) {
      throw new ConvexError("An admin has already been claimed for this deployment.");
    }
    await ctx.db.patch(userId, { role: "admin" });
    return true;
  },
});

export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").order("desc").take(200);
    return users.map((u) => ({
      id: u._id,
      name: u.name ?? null,
      email: u.email ?? null,
      role: u.role ?? "customer",
      createdAt: u._creationTime,
    }));
  },
});

export const counts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [submissions, bookings, orders, comments] = await Promise.all([
      ctx.db.query("submissions").collect(),
      ctx.db.query("bookings").collect(),
      ctx.db.query("orders").collect(),
      ctx.db.query("comments").collect(),
    ]);
    return {
      submissions: submissions.length,
      pendingSubmissions: submissions.filter((s) => s.status === "pending").length,
      bookings: bookings.filter((b) => b.status === "confirmed").length,
      orders: orders.length,
      comments: comments.length,
    };
  },
});
