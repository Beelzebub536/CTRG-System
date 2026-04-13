"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Save } from "lucide-react";

export default function Stage2ReviewPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const router = useRouter();

  const [form, setForm] = useState({
    concernsAddressed: "YES",
    recommendation: "ACCEPT",
    revisedScore: "",
    comments: "",
  });

  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [proposalId, setProposalId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/reviewer/stage2-review?assignmentId=${assignmentId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.proposalId) setProposalId(d.proposalId);
        if (d.review) {
          setForm({
            concernsAddressed: d.review.concernsAddressed ?? "YES",
            recommendation: d.review.recommendation ?? "ACCEPT",
            revisedScore: d.review.revisedScore?.toString() ?? "",
            comments: d.review.comments ?? "",
          });

          if (d.review.status === "SUBMITTED") setLocked(true);
        }
      })
      .finally(() => setLoading(false));
  }, [assignmentId]);

  const submit = async (isDraft: boolean) => {
    setSubmitting(true);
    setMsg("");
    setIsError(false);

    const res = await fetch("/api/reviewer/stage2-review", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        assignmentId,
        isDraft,
        concernsAddressed: form.concernsAddressed,
        recommendation: form.recommendation,
        revisedScore: form.revisedScore
          ? Math.min(100, Math.max(0, parseFloat(form.revisedScore)))
          : undefined,
        comments: form.comments,
      }),
    });

    const d = await res.json();

    if (res.ok) {
      setMsg(d.message ?? "Saved");
      if (!isDraft) router.push("/reviewer/dashboard");
    } else {
      setMsg(d.error ?? "Something went wrong");
      setIsError(true);
    }

    setSubmitting(false);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl p-8">
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
          Loading Stage 2 review...
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* HEADER */}
      <div className="space-y-2">
        <Link
          href="/reviewer/dashboard"
          className="text-sm text-muted-foreground hover:underline"
        >
          ← Back to dashboard
        </Link>

        <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
          Stage 2 Review
        </h1>

        <p className="text-sm text-muted-foreground">
          Evaluate the revised submission and provide your final recommendation.
        </p>

        {proposalId && (
          <a
            href={`/api/proposals/${proposalId}/files-zip`}
            className="inline-flex text-sm font-medium text-[#061742] underline underline-offset-4 dark:text-blue-300"
          >
            Download all proposal files (ZIP)
          </a>
        )}
      </div>

      {/* STATUS */}
      {locked && (
        <div className="rounded-md border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800 dark:border-yellow-500/30 dark:bg-yellow-500/10 dark:text-yellow-300">
          This review has already been submitted and is locked.
        </div>
      )}

      {msg && (
        <div
          className={`rounded-md px-4 py-3 text-sm ${
            isError
              ? "border border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
              : "border border-green-200 bg-green-50 text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300"
          }`}
        >
          {msg}
        </div>
      )}

      {/* FORM */}
      <section className="rounded-xl border bg-card shadow-sm">
        <div className="border-b px-6 py-5">
          <h2 className="text-lg font-semibold text-foreground">
            Revision Assessment
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Evaluate whether earlier concerns were addressed and finalize your recommendation.
          </p>
        </div>

        <div className="space-y-5 p-6">
          {/* CONCERNS */}
          <div>
            <label className="text-sm font-medium">
              Have the reviewers' concerns been addressed?
            </label>
            <select
              value={form.concernsAddressed}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  concernsAddressed: e.target.value,
                }))
              }
              disabled={locked}
              className="border-input bg-background mt-1 h-11 w-full rounded-md border px-3 text-sm text-foreground"
            >
              <option value="YES">Yes — fully addressed</option>
              <option value="PARTIALLY">Partially addressed</option>
              <option value="NO">No — not addressed</option>
            </select>
          </div>

          {/* RECOMMENDATION */}
          <div>
            <label className="text-sm font-medium">
              Final Recommendation
            </label>
            <select
              value={form.recommendation}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  recommendation: e.target.value,
                }))
              }
              disabled={locked}
              className="border-input bg-background mt-1 h-11 w-full rounded-md border px-3 text-sm text-foreground"
            >
              <option value="ACCEPT">Accept</option>
              <option value="REJECT">Reject</option>
            </select>
          </div>

          {/* SCORE */}
          <div>
            <label className="text-sm font-medium">
              Revised Score (optional, 0–100)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.revisedScore}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  revisedScore: e.target.value,
                }))
              }
              disabled={locked}
              placeholder="Leave blank to keep original score"
              className="border-input bg-background mt-1 h-11 w-full rounded-md border px-3 text-sm text-foreground"
            />
          </div>

          {/* COMMENTS */}
          <div>
            <label className="text-sm font-medium">
              Comments (optional)
            </label>
            <textarea
              value={form.comments}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  comments: e.target.value,
                }))
              }
              disabled={locked}
              rows={6}
              placeholder="Additional comments on the revision..."
              className="border-input bg-background mt-1 w-full rounded-md border px-3 py-3 text-sm text-foreground"
            />
          </div>
        </div>
      </section>

      {/* ACTIONS */}
      {!locked && (
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => submit(true)}
            disabled={submitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-background px-5 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
          >
            <Save className="size-4" />
            {submitting ? "Saving..." : "Save Draft"}
          </button>

          <button
            onClick={() => submit(false)}
            disabled={submitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
          >
            <CheckCircle2 className="size-4" />
            {submitting ? "Submitting..." : "Submit Final Review"}
          </button>
        </div>
      )}
    </main>
  );
}