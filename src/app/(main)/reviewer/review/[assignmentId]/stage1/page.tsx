"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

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
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    fetch(`/api/reviewer/stage1-review?assignmentId=${assignmentId}`)
      .then((r) => r.json())
      .then((d) => {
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
      });
  }, [assignmentId]);

  const total = Object.values(scores).reduce((s, v) => s + v, 0);

  const submit = async (isDraft: boolean) => {
    const res = await fetch("/api/reviewer/stage1-review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId, isDraft, ...scores, comments }),
    });
    const d = await res.json();
    setMsg(d.message ?? d.error);
    if (!isDraft && res.ok) router.push("/reviewer/dashboard");
  };

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <h1 className="text-2xl font-bold">Stage 1 Review</h1>
      {locked && (
        <div className="rounded border border-yellow-300 bg-yellow-100 p-3 text-sm">
          This review is submitted and locked.
        </div>
      )}
      {msg && (
        <div className="rounded border border-green-300 bg-green-100 p-3 text-sm">
          {msg}
        </div>
      )}

      <div className="space-y-3">
        {CRITERIA.map(({ key, label, max }) => (
          <div key={key} className="flex items-center gap-3">
            <label className="flex-1 text-sm">
              {label} (0–{max})
            </label>
            <input
              type="number"
              min={0}
              max={max}
              value={scores[key]}
              disabled={locked}
              onChange={(e) =>
                setScores((s) => ({
                  ...s,
                  [key]: Math.min(
                    max,
                    Math.max(0, parseInt(e.target.value) || 0),
                  ),
                }))
              }
              className="w-16 rounded border px-2 py-1 text-center text-sm"
            />
          </div>
        ))}
      </div>

      <div className="text-lg font-semibold">Total Score: {total}/100</div>

      <div>
        <label className="text-sm font-medium">Narrative Comments</label>
        <textarea
          value={comments}
          onChange={(e) => setComments(e.target.value)}
          disabled={locked}
          rows={5}
          className="mt-1 w-full rounded border px-3 py-2 text-sm"
          placeholder="Add your comments..."
        />
      </div>

      {!locked && (
        <div className="flex gap-3">
          <button
            onClick={() => submit(true)}
            className="rounded border px-4 py-2 text-sm"
          >
            Save Draft
          </button>
          <button
            onClick={() => submit(false)}
            className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm"
          >
            Submit Final Review
          </button>
        </div>
      )}
    </main>
  );
}
