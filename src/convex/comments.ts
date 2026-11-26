import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** Comments attached to a credit detail page. */
export const list = query({
  args: { creditId: v.string() },
  handler: async (ctx, { creditId }) => {
    const rows = await ctx.db
      .query("comments")
      .withIndex("by_credit", (q) => q.eq("creditId", creditId))
      .order("desc")
      .take(100);
    return rows.reverse();
  },
});

/** Admin: all comments across the catalog, newest first. */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new ConvexError("Sign in required.");
    const user = await ctx.db.get(userId);
    if (user?.role !== "admin") throw new ConvexError("Admin access required.");
    return await ctx.db.query("comments").order("desc").take(200);
  },
});

export const create = mutation({
  args: { creditId: v.string(), body: v.string() },
  handler: async (ctx, { creditId, body }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new ConvexError("Sign in to post a comment.");
    const trimmed = body.trim();
    if (trimmed.length < 2) throw new ConvexError("Comment is too short.");
    if (trimmed.length > 1000) {
      throw new ConvexError("Comment is too long (1000 character limit).");
    }
    const user = await ctx.db.get(userId);
    await ctx.db.insert("comments", {
      creditId,
      authorId: userId,
      authorName: user?.name ?? user?.email ?? "Customer",
      body: trimmed,
      createdAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("comments") },
  handler: async (ctx, { id }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new ConvexError("Sign in required.");
    const doc = await ctx.db.get(id);
    if (!doc) throw new ConvexError("Comment not found.");
    const user = await ctx.db.get(userId);
    const isAdmin = user?.role === "admin";
    if (doc.authorId !== userId && !isAdmin) {
      throw new ConvexError("You can only remove your own comments.");
    }
    await ctx.db.delete(id);
  },
});
