import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import type { Id } from "@/convex/_generated/dataModel";
import { SectionHeading, StatusTag } from "@/components/chips";
import { AppShell } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { useMutation, useQuery } from "convex/react";
import { motion } from "framer-motion";
import { Loader2, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

type Kind = "project-document" | "listing-tip" | "market-note";

const KINDS: { value: Kind; label: string; hint: string }[] = [
  {
    value: "project-document",
    label: "Project document",
    hint: "Validation reports, monitoring notes, registry extracts",
  },
  {
    value: "listing-tip",
    label: "Listing tip",
    hint: "Context on a credit you think is mispriced or under-covered",
  },
  {
    value: "market-note",
    label: "Market note",
    hint: "Observations on pricing, liquidity, or policy shifts",
  },
];

const MAX_BYTES = 5 * 1024 * 1024;

export default function Submit() {
  const submissions = useQuery(api.submissions.listMine);
  const createSubmission = useMutation(api.submissions.create);
  const generateUploadUrl = useMutation(api.submissions.generateUploadUrl);

  const [kind, setKind] = useState<Kind>("market-note");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [posting, setPosting] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setPosting(true);
    try {
      let storageId: Id<"_storage"> | undefined;
      let fileName: string | undefined;

      if (file) {
        if (file.size > MAX_BYTES) {
          throw new Error("File is larger than the 5 MB limit.");
        }
        const uploadUrl = await generateUploadUrl({});
        const res = await fetch(uploadUrl, { method: "POST", body: file });
        if (!res.ok) throw new Error("File upload failed — please try again.");
        const result = (await res.json()) as { storageId?: string };
        if (!result.storageId) throw new Error("Upload did not return a storage id.");
        storageId = result.storageId as Id<"_storage">;
        fileName = file.name;
      }

      await createSubmission({ kind, title, note, fileName, storageId });
      toast.success("Posted to your workspace.", {
        description: "An admin will review it; you can track the status below.",
      });
      setTitle("");
      setNote("");
      setFile(null);
      const input = document.getElementById("cq-file-input") as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (err) {
      toast.error(errorMessage(err, "Could not post."));
    } finally {
      setPosting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <SectionHeading
          kicker="POST & UPLOAD CONTENT"
          title="Share diligence material with CarbonQi"
          description="Notes are stored in your workspace database; optional files (up to 5 MB) are stored in Convex file storage. Everything here is customer-generated content, not verified registry evidence."
          action={<StatusTag label="CUSTOMER-GENERATED" tone="neutral" />}
        />

        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <motion.form
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            onSubmit={submit}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <fieldset>
              <legend className="mono-label mb-3 text-muted-foreground">
                What are you posting?
              </legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {KINDS.map((k) => (
                  <button
                    key={k.value}
                    type="button"
                    onClick={() => setKind(k.value)}
                    className={`rounded-2xl border p-3 text-left transition-colors ${
                      kind === k.value
                        ? "border-[var(--block-lime)] bg-[var(--block-lime)]/15 text-foreground"
                        : "border-border hover:border-foreground"
                    }`}
                  >
                    <span className="block text-sm font-bold">{k.label}</span>
                    <span
                      className={`mt-1 block text-xs leading-4 ${
                        kind === k.value ? "text-foreground/70" : "text-muted-foreground"
                      }`}
                    >
                      {k.hint}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="cq-title" className="mono-label text-muted-foreground">
                  Title
                </label>
                <input
                  id="cq-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={140}
                  required
                  placeholder="e.g. Verification lag on 2022 methane units"
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-[var(--block-lime)]"
                />
              </div>
              <div>
                <label htmlFor="cq-note" className="mono-label text-muted-foreground">
                  Context
                </label>
                <textarea
                  id="cq-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={5}
                  maxLength={4000}
                  required
                  placeholder="What should the CarbonQi team know? Link the asset, describe the signal, cite what you saw…"
                  className="mt-2 w-full resize-y rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-[var(--block-lime)]"
                />
                <p className="mono-label mt-1 text-muted-foreground">
                  {note.length}/4000
                </p>
              </div>
              <div>
                <label htmlFor="cq-file-input" className="mono-label text-muted-foreground">
                  Optional attachment (≤ 5 MB)
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-border bg-background p-3">
                  <Upload className="size-4 text-muted-foreground" />
                  <input
                    id="cq-file-input"
                    type="file"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="text-sm text-muted-foreground file:mr-3 file:border-2 file:border-foreground file:bg-transparent file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-foreground"
                  />
                </div>
                {file && (
                  <p className="mono-label mt-2 text-muted-foreground">
                    SELECTED: {file.name} · {(file.size / 1024).toFixed(0)} KB
                  </p>
                )}
              </div>
            </div>

            <Button
              type="submit"
              disabled={posting || title.trim().length < 3 || note.trim().length < 10}
              className="mt-5 w-full rounded-full bg-[var(--block-lime)] py-5 font-semibold text-black hover:bg-[var(--block-lime)]/90"
            >
              {posting ? <Loader2 className="size-4 animate-spin" /> : null}
              {posting ? "Posting…" : "Post to CarbonQi"}
            </Button>
          </motion.form>

          <div>
            <h2 className="mb-3 border-b-2 border-border pb-2 text-lg font-bold tracking-tight">
              Your posts
            </h2>
            {submissions === undefined ? (
              <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Loading…
              </div>
            ) : submissions.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
                Nothing posted yet. Your submissions will appear here with their
                review status — pending, approved, or rejected.
              </div>
            ) : (
              <ul className="space-y-3">
                {submissions.map((s) => (
                  <li key={s._id} className="rounded-2xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{s.title}</span>
                      <StatusTag
                        label={s.status}
                        tone={
                          s.status === "approved"
                            ? "positive"
                            : s.status === "rejected"
                              ? "negative"
                              : "warn"
                        }
                      />
                    </div>
                    <p className="mono-label mt-1.5 text-muted-foreground">
                      {s.kind.replace("-", " ")} ·{" "}
                      {new Date(s.createdAt).toLocaleDateString()}
                    </p>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                      {s.note}
                    </p>
                    {s.fileName && (
                      <p className="mono-label mt-2 text-muted-foreground">
                        ATTACHMENT: {s.fileName}
                      </p>
                    )}
                    {s.reviewNote && (
                      <p className="mt-2 border-t-2 border-border pt-2 text-xs text-muted-foreground">
                        Review note: {s.reviewNote}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
