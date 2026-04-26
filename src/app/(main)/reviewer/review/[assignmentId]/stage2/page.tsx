"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

type Stage2Data = {
  assignment: {
    id: string;
    proposal: {
      id: string;
      title: string;
      piName: string;
      piDepartment: string;
      status: string;
      chairRemarks?: string;
      files: { id: string; name: string; type: string }[];
    };
    stage1Review: {
      totalScore: number | null;
      comments: string | null;
      originality: number;
      clarity: number;
      litReview: number;
      methodology: number;
      impact: number;
      publication: number;
      budgetApprop: number;
      timeframe: number;
    } | null;
    stage2Review: {
      id: string;
      status: string;
      concernsAddressed: string | null;
      recommendation: string | null;
      revisedScore: number | null;
      originalScore: number | null;
      comments: string | null;
    } | null;
  };
};

export default function Stage2ReviewPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const router = useRouter();

  const [data, setData] = useState<Stage2Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");

  const [form, setForm] = useState({
    concernsAddressed: "" as "YES" | "PARTIALLY" | "NO" | "",
    recommendation: "" as "ACCEPT" | "REJECT" | "",
    revisedScore: "",
    comments: "",
  });

  useEffect(() => {
    fetch(`/api/reviewer/assignments?assignmentId=${assignmentId}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        const s2 = d?.assignment?.stage2Review;
        if (s2) {
          setForm({
            concernsAddressed: s2.concernsAddressed ?? "",
            recommendation: s2.recommendation ?? "",
            revisedScore:
              s2.revisedScore != null ? String(s2.revisedScore) : "",
            comments: s2.comments ?? "",
          });
        }
      })
      .catch(() => setError("Failed to load assignment"))
      .finally(() => setLoading(false));
  }, [assignmentId]);

  const handleSave = async (submit: boolean) => {
    if (submit && (!form.concernsAddressed || !form.recommendation)) {
      setError("Please fill in all required fields before submitting.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/reviewer/stage2-review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        assignmentId,
        concernsAddressed: form.concernsAddressed || undefined,
        recommendation: form.recommendation || undefined,
        revisedScore: form.revisedScore ? Number(form.revisedScore) : undefined,
        comments: form.comments || undefined,
        submit,
      }),
    });
    const d = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(d.error ?? "Error");
      return;
    }
    setMsg(submit ? "Review submitted!" : "Draft saved.");
    if (submit) setTimeout(() => router.push("/reviewer/dashboard"), 1200);
  };

  if (loading)
    return (
      <main className="text-muted-foreground p-8 text-center">Loading…</main>
    );
  if (error && !data)
    return <main className="p-8 text-center text-red-600">{error}</main>;

  const proposal = data?.assignment?.proposal;
  const s1 = data?.assignment?.stage1Review;
  const s2 = data?.assignment?.stage2Review;
  const originalFiles =
    proposal?.files?.filter(
      (f) => f.type === "FULL_PROPOSAL" || f.type === "GRANT_TEMPLATE",
    ) ?? [];
  const revisedFiles =
    proposal?.files?.filter((f) => f.type === "REVISED_PROPOSAL") ?? [];
  const responseFiles =
    proposal?.files?.filter((f) => f.type === "RESPONSE_TO_REVIEWERS") ?? [];
  const alreadySubmitted = s2?.status === "SUBMITTED";

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#061742] dark:text-white">
          Stage 2 Review
        </h1>
        <Link
          href="/reviewer/dashboard"
          className="text-muted-foreground text-sm hover:underline"
        >
          ← Back
        </Link>
      </div>

      {msg && (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {alreadySubmitted && (
        <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          You have already submitted this Stage 2 review.
        </div>
      )}

      {/* Proposal Info */}
      <section className="bg-card rounded-xl border p-5 shadow-sm">
        <h2 className="mb-3 font-semibold">Proposal</h2>
        <p>
          <span className="font-medium">Title:</span> {proposal?.title}
        </p>
        <p>
          <span className="font-medium">PI:</span> {proposal?.piName} —{" "}
          {proposal?.piDepartment}
        </p>
        {proposal?.chairRemarks && (
          <p className="mt-2 rounded bg-yellow-50 p-2 text-sm">
            <span className="font-medium">Chair comments to PI:</span>{" "}
            {proposal.chairRemarks}
          </p>
        )}
      </section>

      {/* Original Files */}
      {originalFiles.length > 0 && (
        <section className="bg-card rounded-xl border p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">Original Proposal Files</h2>
          {originalFiles.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between border-b py-2 last:border-0"
            >
              <span className="text-sm">
                {f.name}{" "}
                <span className="text-muted-foreground text-xs">
                  ({f.type.replace(/_/g, " ")})
                </span>
              </span>
              <a
                href={`/api/files/${f.id}`}
                className="text-primary text-xs underline"
                target="_blank"
              >
                Download
              </a>
            </div>
          ))}
        </section>
      )}

      {/* Revised Proposal Files */}
      {revisedFiles.length > 0 && (
        <section className="bg-card rounded-xl border p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">Revised Proposal</h2>
          {revisedFiles.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between border-b py-2 last:border-0"
            >
              <span className="text-sm">{f.name}</span>
              <a
                href={`/api/files/${f.id}`}
                className="text-primary text-xs underline"
                target="_blank"
              >
                Download
              </a>
            </div>
          ))}
        </section>
      )}

      {/* PI Response to Reviewers */}
      {responseFiles.length > 0 && (
        <section className="bg-card rounded-xl border p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">PI Response to Reviewers</h2>
          {responseFiles.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between border-b py-2 last:border-0"
            >
              <span className="text-sm">{f.name}</span>
              <a
                href={`/api/files/${f.id}`}
                className="text-primary text-xs underline"
                target="_blank"
              >
                Download
              </a>
            </div>
          ))}
        </section>
      )}

      {/* Original Stage 1 Review */}
      {s1 && (
        <section className="bg-card rounded-xl border p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">Your Original Stage 1 Review</h2>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {[
              ["Originality", s1.originality],
              ["Clarity", s1.clarity],
              ["Lit. Review", s1.litReview],
              ["Methodology", s1.methodology],
              ["Impact", s1.impact],
              ["Publication", s1.publication],
              ["Budget", s1.budgetApprop],
              ["Timeframe", s1.timeframe],
            ].map(([label, score]) => (
              <div
                key={label as string}
                className="rounded border p-2 text-center"
              >
                <div className="text-muted-foreground text-xs">{label}</div>
                <div className="font-semibold">{score}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-sm">
            <span className="font-medium">Original Total:</span>{" "}
            {s2?.originalScore ?? s1.totalScore ?? "—"}
          </p>
          {s1.comments && (
            <p className="mt-2 text-sm">
              <span className="font-medium">Your Comments:</span> {s1.comments}
            </p>
          )}
        </section>
      )}

      {/* Stage 2 Review Form */}
      <section className="bg-card rounded-xl border p-5 shadow-sm">
        <h2 className="mb-4 font-semibold">Review Form (Stage 2)</h2>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Have concerns been addressed? *
            </label>
            <div className="flex gap-4">
              {(["YES", "PARTIALLY", "NO"] as const).map((v) => (
                <label
                  key={v}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <input
                    type="radio"
                    name="concerns"
                    value={v}
                    checked={form.concernsAddressed === v}
                    onChange={() =>
                      setForm((f) => ({ ...f, concernsAddressed: v }))
                    }
                    disabled={alreadySubmitted}
                  />
                  {v === "YES" ? "Yes" : v === "PARTIALLY" ? "Partially" : "No"}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Revised Recommendation *
            </label>
            <div className="flex gap-4">
              {(["ACCEPT", "REJECT"] as const).map((v) => (
                <label
                  key={v}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <input
                    type="radio"
                    name="recommendation"
                    value={v}
                    checked={form.recommendation === v}
                    onChange={() =>
                      setForm((f) => ({ ...f, recommendation: v }))
                    }
                    disabled={alreadySubmitted}
                  />
                  {v === "ACCEPT" ? "Accept" : "Reject"}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Updated Total Score (0–100){" "}
              <span className="text-muted-foreground text-xs">
                — optional, leave blank to keep original
              </span>
            </label>
            <p className="text-muted-foreground mb-1 text-xs">
              Original score:{" "}
              <strong>{s2?.originalScore ?? s1?.totalScore ?? "—"}</strong>
            </p>
            <input
              type="number"
              min={0}
              max={100}
              value={form.revisedScore}
              onChange={(e) =>
                setForm((f) => ({ ...f, revisedScore: e.target.value }))
              }
              disabled={alreadySubmitted}
              className="border-input bg-background h-10 w-36 rounded-md border px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Comments</label>
            <textarea
              rows={4}
              value={form.comments}
              onChange={(e) =>
                setForm((f) => ({ ...f, comments: e.target.value }))
              }
              disabled={alreadySubmitted}
              className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {!alreadySubmitted && (
        <div className="flex gap-3">
          <button
            onClick={() => handleSave(false)}
            disabled={submitting}
            className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium disabled:opacity-50"
          >
            {submitting ? "Saving…" : "Save Draft"}
          </button>
          <button
            onClick={() => handleSave(true)}
            disabled={submitting}
            className="bg-primary text-primary-foreground inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 text-sm font-medium disabled:opacity-50"
          >
            <CheckCircle2 className="size-4" />
            {submitting ? "Submitting…" : "Submit Final Review"}
          </button>
        </div>
      )}
    </main>
  );
}

// "use client";

// import { useEffect, useState } from "react";
// import { useParams, useRouter } from "next/navigation";
// import Link from "next/link";
// import { CheckCircle2, Save } from "lucide-react";

// export default function Stage2ReviewPage() {
//   const { assignmentId } = useParams<{ assignmentId: string }>();
//   const router = useRouter();

//   const [form, setForm] = useState({
//     concernsAddressed: "YES",
//     recommendation: "ACCEPT",
//     revisedScore: "",
//     comments: "",
//   });

//   const [msg, setMsg] = useState("");
//   const [isError, setIsError] = useState(false);
//   const [locked, setLocked] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [submitting, setSubmitting] = useState(false);
//   const [proposalId, setProposalId] = useState<string | null>(null);

//   useEffect(() => {
//     fetch(`/api/reviewer/stage2-review?assignmentId=${assignmentId}`)
//       .then((r) => r.json())
//       .then((d) => {
//         if (d.proposalId) setProposalId(d.proposalId);
//         if (d.review) {
//           setForm({
//             concernsAddressed: d.review.concernsAddressed ?? "YES",
//             recommendation: d.review.recommendation ?? "ACCEPT",
//             revisedScore: d.review.revisedScore?.toString() ?? "",
//             comments: d.review.comments ?? "",
//           });

//           if (d.review.status === "SUBMITTED") setLocked(true);
//         }
//       })
//       .finally(() => setLoading(false));
//   }, [assignmentId]);

//   const submit = async (isDraft: boolean) => {
//     setSubmitting(true);
//     setMsg("");
//     setIsError(false);

//     const res = await fetch("/api/reviewer/stage2-review", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//       },
//       body: JSON.stringify({
//         assignmentId,
//         isDraft,
//         concernsAddressed: form.concernsAddressed,
//         recommendation: form.recommendation,
//         revisedScore: form.revisedScore
//           ? Math.min(100, Math.max(0, parseFloat(form.revisedScore)))
//           : undefined,
//         comments: form.comments,
//       }),
//     });

//     const d = await res.json();

//     if (res.ok) {
//       setMsg(d.message ?? "Saved");
//       if (!isDraft) router.push("/reviewer/dashboard");
//     } else {
//       setMsg(d.error ?? "Something went wrong");
//       setIsError(true);
//     }

//     setSubmitting(false);
//   };

//   if (loading) {
//     return (
//       <main className="mx-auto max-w-5xl p-8">
//         <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
//           Loading Stage 2 review...
//         </div>
//       </main>
//     );
//   }

//   return (
//     <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
//       {/* HEADER */}
//       <div className="space-y-2">
//         <Link
//           href="/reviewer/dashboard"
//           className="text-sm text-muted-foreground hover:underline"
//         >
//           ← Back to dashboard
//         </Link>

//         <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
//           Stage 2 Review
//         </h1>

//         <p className="text-sm text-muted-foreground">
//           Evaluate the revised submission and provide your final recommendation.
//         </p>

//         {proposalId && (
//           <a
//             href={`/api/proposals/${proposalId}/files-zip`}
//             className="inline-flex text-sm font-medium text-[#061742] underline underline-offset-4 dark:text-blue-300"
//           >
//             Download all proposal files (ZIP)
//           </a>
//         )}
//       </div>

//       {/* STATUS */}
//       {locked && (
//         <div className="rounded-md border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-800 dark:border-yellow-500/30 dark:bg-yellow-500/10 dark:text-yellow-300">
//           This review has already been submitted and is locked.
//         </div>
//       )}

//       {msg && (
//         <div
//           className={`rounded-md px-4 py-3 text-sm ${
//             isError
//               ? "border border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
//               : "border border-green-200 bg-green-50 text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300"
//           }`}
//         >
//           {msg}
//         </div>
//       )}

//       {/* FORM */}
//       <section className="rounded-xl border bg-card shadow-sm">
//         <div className="border-b px-6 py-5">
//           <h2 className="text-lg font-semibold text-foreground">
//             Revision Assessment
//           </h2>
//           <p className="mt-1 text-sm text-muted-foreground">
//             Evaluate whether earlier concerns were addressed and finalize your recommendation.
//           </p>
//         </div>

//         <div className="space-y-5 p-6">
//           {/* CONCERNS */}
//           <div>
//             <label className="text-sm font-medium">
//               Have the reviewers' concerns been addressed?
//             </label>
//             <select
//               value={form.concernsAddressed}
//               onChange={(e) =>
//                 setForm((f) => ({
//                   ...f,
//                   concernsAddressed: e.target.value,
//                 }))
//               }
//               disabled={locked}
//               className="border-input bg-background mt-1 h-11 w-full rounded-md border px-3 text-sm text-foreground"
//             >
//               <option value="YES">Yes — fully addressed</option>
//               <option value="PARTIALLY">Partially addressed</option>
//               <option value="NO">No — not addressed</option>
//             </select>
//           </div>

//           {/* RECOMMENDATION */}
//           <div>
//             <label className="text-sm font-medium">
//               Final Recommendation
//             </label>
//             <select
//               value={form.recommendation}
//               onChange={(e) =>
//                 setForm((f) => ({
//                   ...f,
//                   recommendation: e.target.value,
//                 }))
//               }
//               disabled={locked}
//               className="border-input bg-background mt-1 h-11 w-full rounded-md border px-3 text-sm text-foreground"
//             >
//               <option value="ACCEPT">Accept</option>
//               <option value="REJECT">Reject</option>
//             </select>
//           </div>

//           {/* SCORE */}
//           <div>
//             <label className="text-sm font-medium">
//               Revised Score (optional, 0–100)
//             </label>
//             <input
//               type="number"
//               min={0}
//               max={100}
//               value={form.revisedScore}
//               onChange={(e) =>
//                 setForm((f) => ({
//                   ...f,
//                   revisedScore: e.target.value,
//                 }))
//               }
//               disabled={locked}
//               placeholder="Leave blank to keep original score"
//               className="border-input bg-background mt-1 h-11 w-full rounded-md border px-3 text-sm text-foreground"
//             />
//           </div>

//           {/* COMMENTS */}
//           <div>
//             <label className="text-sm font-medium">
//               Comments (optional)
//             </label>
//             <textarea
//               value={form.comments}
//               onChange={(e) =>
//                 setForm((f) => ({
//                   ...f,
//                   comments: e.target.value,
//                 }))
//               }
//               disabled={locked}
//               rows={6}
//               placeholder="Additional comments on the revision..."
//               className="border-input bg-background mt-1 w-full rounded-md border px-3 py-3 text-sm text-foreground"
//             />
//           </div>
//         </div>
//       </section>

//       {/* ACTIONS */}
//       {!locked && (
//         <div className="flex flex-wrap gap-3">
//           <button
//             onClick={() => submit(true)}
//             disabled={submitting}
//             className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-background px-5 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
//           >
//             <Save className="size-4" />
//             {submitting ? "Saving..." : "Save Draft"}
//           </button>

//           <button
//             onClick={() => submit(false)}
//             disabled={submitting}
//             className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
//           >
//             <CheckCircle2 className="size-4" />
//             {submitting ? "Submitting..." : "Submit Final Review"}
//           </button>
//         </div>
//       )}
//     </main>
//   );
// }
