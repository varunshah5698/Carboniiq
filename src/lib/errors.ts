import { ConvexError } from "convex/values";

/**
 * Pull a readable message out of a failed Convex call.
 * Backend validation errors are thrown as ConvexError so their text survives
 * to the client; everything else falls back to a friendly generic.
 */
export function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ConvexError) {
    if (typeof err.data === "string") return err.data;
    if (
      err.data &&
      typeof err.data === "object" &&
      "message" in err.data &&
      typeof (err.data as { message: unknown }).message === "string"
    ) {
      return (err.data as { message: string }).message;
    }
  }
  if (
    err instanceof Error &&
    err.message &&
    !/Uncaught|Server Error|Request ID|ConvexError/.test(err.message)
  ) {
    return err.message;
  }
  return fallback;
}
