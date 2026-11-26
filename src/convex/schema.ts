import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed
export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove
    })
      .index("email", ["email"]) // index for the email. do not remove or modify
      .index("by_role", ["role"]), // used to bootstrap the first admin

    // CarbonQi: customer questions attached to a credit detail page.
    comments: defineTable({
      creditId: v.string(),
      authorId: v.string(),
      authorName: v.string(),
      body: v.string(),
      createdAt: v.number(),
    }).index("by_credit", ["creditId", "createdAt"]),

    // CarbonQi: customer-posted content (project docs, listing tips, market notes).
    submissions: defineTable({
      ownerId: v.id("users"),
      ownerName: v.string(),
      kind: v.union(
        v.literal("project-document"),
        v.literal("listing-tip"),
        v.literal("market-note"),
      ),
      title: v.string(),
      note: v.string(),
      fileName: v.optional(v.string()),
      storageId: v.optional(v.id("_storage")),
      status: v.union(
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected"),
      ),
      reviewNote: v.optional(v.string()),
      createdAt: v.number(),
      reviewedAt: v.optional(v.number()),
    })
      .index("by_owner", ["ownerId", "createdAt"])
      .index("by_status", ["status", "createdAt"]),

    // CarbonQi: analyst consultation bookings (scheduling — no calendar feed).
    bookings: defineTable({
      userId: v.id("users"),
      userName: v.string(),
      email: v.string(),
      date: v.string(), // YYYY-MM-DD
      slot: v.string(), // e.g. "14:00"
      topic: v.string(),
      note: v.optional(v.string()),
      status: v.union(v.literal("confirmed"), v.literal("canceled")),
      createdAt: v.number(),
    })
      .index("by_user", ["userId", "createdAt"])
      .index("by_status", ["status"]),

    // CarbonQi: checkout orders (Stripe — status stays "pending" until paid).
    orders: defineTable({
      userId: v.id("users"),
      userName: v.string(),
      creditId: v.string(),
      creditName: v.string(),
      quantityT: v.number(),
      pricePerT: v.number(),
      subtotal: v.number(),
      fee: v.number(),
      total: v.number(),
      paymentMode: v.union(v.literal("stripe"), v.literal("manual")),
      status: v.union(
        v.literal("paid"),
        v.literal("pending"),
        v.literal("canceled"),
      ),
      paymentIntentId: v.optional(v.string()),
      reference: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_user", ["userId", "createdAt"])
      .index("by_status", ["status"])
  },
  {
    schemaValidation: false,
  },
);

export default schema;
