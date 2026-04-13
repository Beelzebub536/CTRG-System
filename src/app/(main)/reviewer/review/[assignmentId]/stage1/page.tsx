"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ClipboardList, Save } from "lucide-react";

const CRITERIA = [
  { key: "originality", label: "Originality", max: 15 },
  { key: "clarity", label: "Clarity of Research Question", max: 15 },
  { key: "litReview", label: "Literature Review", max: 15 },
  { key: "methodology", label: "Methodology", max: 15 },
  { key: "impact", label: "Impact / Policy Implication", max: 15 },
  { key: "publication", label: "Publication Potential", max: 10 },
  { key: "budgetApprop", label: "Budget Appropriateness", max: 10 },
  { key: "timeframe", label: "Practicality of Timeframe", max: 5 },
] as const;

type ScoreKey = (typeof CRITERIA)[number]["key"];

export default function Stage1ReviewPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const router = useRouter();

  const [scores, setScores] = useState<Record<ScoreKey, number>>({
    originality: 0,
    clarity: 0,
    litReview: 0,
    methodology: 0,
    impact: 0,
    publication: 0,
    budgetApprop: 0,
    timeframe: 0,
  });

  const [comments, setComments] = useState("");
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [proposalId, setProposalId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/reviewer/stage1-review?assignmentId=${assignmentId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.proposalId) setProposalId(d.proposalId);
        if (d.review) {
          const {
            originality,
            clarity,
            litReview,
            methodology,
            impact,
            publication,
            budgetApprop,
            timeframe,
            comments: c,
            status,
          } = d.review;

          setScores({
            originality,
            clarity,
            litReview,
            methodology,
            impact,
            publication,
            budgetApprop,
            timeframe,
          });

          setComments(c ?? "");
          if (status === "SUBMITTED") setLocked(true);
        }
      })
      .finally(() => setLoading(false));
  }, [assignmentId]);

  const total = useMemo(
    () => Object.values(scores).reduce((sum, value) => sum + value, 0),
    [scores],
  );

  const submit = async (isDraft: boolean) => {
    setSubmitting(true);
    setMsg("");
    setIsError(false);

    const res = await fetch("/api/reviewer/stage1-review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId, isDraft, ...scores, comments }),
    });

    const d = await res.json();

    setMsg(d.message ?? d.error ?? "Something went wrong");
    setIsError(!res.ok);

    if (!isDraft && res.ok) {
      router.push("/reviewer/dashboard");
    }

    setSubmitting(false);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl p-8">
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
          Loading Stage 1 review...
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/reviewer/dashboard"
            className="text-sm text-muted-foreground hover:underline"
          >
            ← Back to dashboard
          </Link>

          {proposalId && (
            <a
              href={`/api/proposals/${proposalId}/files-zip`}
              className="inline-flex text-sm font-medium text-[#061742] underline underline-offset-4 dark:text-blue-300"
            >
              Download all proposal files (ZIP)
            </a>
          )}

          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
              Stage 1 Review
            </h1>
            <p className="text-sm text-muted-foreground">
              Evaluate the assigned proposal using the Stage 1 scoring rubric.
            </p>
          </div>
        </div>

        <div className="rounded-xl border bg-card px-5 py-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Total Score</p>
          <p className="mt-1 text-3xl font-bold text-[#061742] dark:text-white">
            {total}/100
          </p>
        </div>
      </div>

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

      <section className="rounded-xl border bg-card shadow-sm">
        <div className="border-b px-6 py-5">
          <div className="flex items-center gap-2">
            <ClipboardList className="size-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold text-foreground">
              Scoring Criteria
            </h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter scores within the allowed range for each criterion.
          </p>
        </div>

        <div className="space-y-4 p-6">
          {CRITERIA.map(({ key, label, max }) => (
            <div
              key={key}
              className="flex flex-col gap-3 rounded-lg border p-4 md:flex-row md:items-center md:justify-between"
            >
              <div className="max-w-2xl">
                <p className="font-medium text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground">
                  Allowed range: 0 to {max}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">Score</span>
                <input
                  type="number"
                  min={0}
                  max={max}
                  value={scores[key]}
                  disabled={locked}
                  onChange={(e) =>
                    setScores((prev) => ({
                      ...prev,
                      [key]: Math.min(
                        max,
                        Math.max(0, parseInt(e.target.value) || 0),
                      ),
                    }))
                  }
                  className="border-input bg-background h-10 w-20 rounded-md border px-3 text-center text-sm text-foreground"
                />
                <span className="text-sm text-muted-foreground">/ {max}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border bg-card shadow-sm">
        <div className="border-b px-6 py-5">
          <h2 className="text-lg font-semibold text-foreground">
            Narrative Comments
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Summarize the proposal’s strengths, weaknesses, and review rationale.
          </p>
        </div>

        <div className="p-6">
          <textarea
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            disabled={locked}
            rows={7}
            placeholder="Add your review comments here..."
            className="border-input bg-background min-h-[180px] w-full rounded-md border px-3 py-3 text-sm text-foreground"
          />
        </div>
      </section>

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