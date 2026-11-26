import { motion } from "framer-motion";
import { Link } from "react-router";

export default function NotFound() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="grid-bg flex min-h-screen flex-col items-center justify-center px-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center hard-lime">
        <p className="font-mono text-7xl font-bold leading-none">404</p>
        <p className="mono-label mt-4 text-muted-foreground">
          ROUTE NOT FOUND · NO SUCH RECORD
        </p>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          This page isn’t in the catalog.
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The link may be stale, or the asset was never part of the catalog.
          CarbonQi stores nothing here — everything else lives one hop away.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-full bg-[var(--block-lime)] px-4 py-2.5 font-semibold text-black"
          >
            Home
          </Link>
          <Link
            to="/catalog"
            className="rounded-full border border-border px-4 py-2.5 font-semibold hover:border-[var(--block-lime)] hover:text-[var(--block-lime)]"
          >
            Browse the catalog
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
