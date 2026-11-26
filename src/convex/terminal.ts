"use node";

import { ConvexError, v } from "convex/values";
import { action } from "./_generated/server";

/**
 * CarbonQi analyst terminal — server-side LLM bridge.
 *
 * The browser never sees the model key: messages are relayed through this
 * Convex Node action, which calls the OpenAI chat completions endpoint. The
 * frontend attaches a compact market digest it computed with the deterministic
 * CarbonQi engine, so the model reasons over the same numbers the rest of the
 * app shows.
 *
 * Env: OPENAI_API_KEY (required to answer), OPENAI_MODEL (optional override).
 */

const DEFAULT_MODEL = "gpt-4o-mini";
const MAX_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 4000;
const MAX_DIGEST_CHARS = 8000;
const MAX_OUTPUT_TOKENS = 900;

const SYSTEM_PROMPT = `You are the CarbonQi analyst terminal — a decision-support assistant for buyers and sellers of carbon credits.

Ground rules:
- The MARKET DIGEST below is the only source of truth for catalog facts. Prefer it over your own recall; if something is not in it, say the digest does not cover it.
- Cite credits by their id (e.g. cq-borneo-peat-23) and quote the engine's numbers when you use them.
- CarbonQi output is decision support only: it is not accredited verification, certification, legal, or investment advice, and it never guarantees returns.
- Be direct and concrete. Lead with the answer, then the reasoning. Keep replies under ~200 words unless the user asks for depth.
- Plain text only: no markdown tables, no headers, no bullet glyphs beyond simple dashes.
- When you give a BUY / HOLD / AVOID / NEGOTIATE-style view, note it is conditional on the digest's evidence and assumptions.

MARKET DIGEST (computed by the CarbonQi engine):
`;

export const status = action({
  args: {},
  handler: async (): Promise<{ configured: boolean; model: string }> => {
    return {
      configured: Boolean(process.env.OPENAI_API_KEY),
      model: process.env.OPENAI_MODEL ?? DEFAULT_MODEL,
    };
  },
});

export const chat = action({
  args: {
    messages: v.array(
      v.object({
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
      }),
    ),
    marketDigest: v.optional(v.string()),
  },
  handler: async (
    ctx,
    args,
  ): Promise<{ content: string; model: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError("Sign in to use the analyst terminal.");
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new ConvexError(
        "The terminal LLM key is not configured on this deployment yet.",
      );
    }

    const model = process.env.OPENAI_MODEL ?? DEFAULT_MODEL;
    const history = args.messages.slice(-MAX_MESSAGES).map((m) => ({
      role: m.role,
      content: m.content.slice(0, MAX_MESSAGE_CHARS),
    }));
    const digest = (args.marketDigest ?? "").slice(0, MAX_DIGEST_CHARS);

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: MAX_OUTPUT_TOKENS,
        messages: [
          { role: "system", content: SYSTEM_PROMPT + digest },
          ...history,
        ],
      }),
    });

    if (!response.ok) {
      const detail = (await response.text()).slice(0, 240);
      throw new ConvexError(
        `LLM request failed (${response.status}). ${detail}`,
      );
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = payload.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new ConvexError("The model returned an empty reply. Try again.");
    }
    return { content, model };
  },
});
