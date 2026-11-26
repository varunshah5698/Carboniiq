import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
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

const MAX_FILE_BYTES = 5 * 1024 * 1024;

/**
 * Short-lived URL the browser POSTs a file to (Convex mutation storage flow).
 * Returns `{ storageId }` from the POST response; pass it to `create`.
 */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Post content (a note or an optional uploaded file) to CarbonQi. */
export const create = mutation({
  args: {
    kind: v.union(
      v.literal("project-document"),
      v.literal("listing-tip"),
      v.literal("market-note"),
    ),
    title: v.string(),
    note: v.string(),
    fileName: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const { userId, user } = await requireUser(ctx);
    const title = args.title.trim();
    const note = args.note.trim();
    if (title.length < 3) throw new ConvexError("Give the post a title of at least 3 characters.");
    if (title.length > 140) throw new ConvexError("Title is too long (140 character limit).");
    if (note.length < 10) throw new ConvexError("Add at least a sentence of context (10 characters).");
    if (note.length > 4000) throw new ConvexError("Note is too long (4000 character limit).");

    if (args.storageId) {
      const meta = await ctx.db.system.get("_storage", args.storageId);
      if (!meta) throw new ConvexError("Uploaded file was not found in storage.");
      if (meta.size > MAX_FILE_BYTES) {
        throw new ConvexError("File is larger than the 5 MB limit.");
      }
    }

    await ctx.db.insert("submissions", {
      ownerId: userId,
      ownerName: user.name ?? user.email ?? "Customer",
      kind: args.kind,
      title,
      note,
      fileName: args.fileName,
      storageId: args.storageId,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireUser(ctx);
    return await ctx.db
      .query("submissions")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .order("desc")
      .take(50);
  },
});

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("submissions").order("desc").take(200);
  },
});

export const review = mutation({
  args: {
    id: v.id("submissions"),
    status: v.union(v.literal("approved"), v.literal("rejected")),
    reviewNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const doc = await ctx.db.get(args.id);
    if (!doc) throw new ConvexError("Submission not found.");
    await ctx.db.patch(args.id, {
      status: args.status,
      reviewNote: args.reviewNote?.trim() || undefined,
      reviewedAt: Date.now(),
    });
  },
});

/** Signed URL for an uploaded file, if one was attached. */
export const fileUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    return await ctx.storage.getUrl(storageId);
  },
});
