"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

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

  useEffect(() => {
    fetch(`/api/reviewer/stage2-review?assignmentId=${assignmentId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.review) {
          setForm({
            concernsAddressed: d.review.concernsAddressed ?? "YES",
            recommendation: d.review.recommendation ?? "ACCEPT",
            revisedScore: d.review.revisedScore?.toString() ?? "",
            comments: d.review.comments ?? "", // BUG FIX: was hardcoded ""
          });
          if (d.review.status === "SUBMITTED") setLocked(true);
        }
      });
  }, [assignmentId]);

  const submit = async (isDraft: boolean) => {
    setMsg("");
    setIsError(false);
    const res = await fetch("/api/reviewer/stage2-review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        assignmentId,
        isDraft,
        concernsAddressed: form.concernsAddressed,
        recommendation: form.recommendation,
        revisedScore: form.revisedScore
          ? parseFloat(form.revisedScore)
          : undefined,
        comments: form.comments,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg(d.message ?? "Done");
      if (!isDraft) router.push("/reviewer/dashboard");
    } else {
      setMsg(d.error ?? "Something went wrong");
      setIsError(true);
    }
  };

  return (
    <main className="mx-auto max-w-xl space-y-5 p-8">
      <div>
        <Link href="/reviewer/dashboard" className="text-sm underline">
          ← Back to Dashboard
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Stage 2 Review</h1>
      </div>

      {locked && (
        <div className="rounded border border-yellow-300 bg-yellow-100 p-3 text-sm font-medium">
          ✓ This review has been submitted and is locked.
        </div>
      )}
      {msg && (
        <div
          className={`rounded border p-3 text-sm ${isError ? "border-red-300 bg-red-50 text-red-700" : "border-green-300 bg-green-100"}`}
        >
          {msg}
        </div>
      )}

      <div>
        <label className="text-sm font-medium">
          Have the reviewers' concerns been addressed?
        </label>
        <select
          value={form.concernsAddressed}
          onChange={(e) =>
            setForm((f) => ({ ...f, concernsAddressed: e.target.value }))
          }
          disabled={locked}
          className="mt-1 w-full rounded border px-3 py-1.5 text-sm"
        >
          <option value="YES">Yes — fully addressed</option>
          <option value="PARTIALLY">Partially addressed</option>
          <option value="NO">No — not addressed</option>
        </select>
      </div>

      <div>
        <label className="text-sm font-medium">Revised Recommendation</label>
        <select
          value={form.recommendation}
          onChange={(e) =>
            setForm((f) => ({ ...f, recommendation: e.target.value }))
          }
          disabled={locked}
          className="mt-1 w-full rounded border px-3 py-1.5 text-sm"
        >
          <option value="ACCEPT">Accept</option>
          <option value="REJECT">Reject</option>
        </select>
      </div>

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
            setForm((f) => ({ ...f, revisedScore: e.target.value }))
          }
          disabled={locked}
          placeholder="Leave blank to keep original score"
          className="mt-1 w-full rounded border px-3 py-1.5 text-sm"
        />
      </div>

      <div>
        <label className="text-sm font-medium">Comments (optional)</label>
        <textarea
          value={form.comments}
          onChange={(e) => setForm((f) => ({ ...f, comments: e.target.value }))}
          disabled={locked}
          rows={5}
          placeholder="Additional comments on the revision..."
          className="mt-1 w-full rounded border px-3 py-2 text-sm"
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

// "use client";
// import { useEffect, useState } from "react";
// import { useParams, useRouter } from "next/navigation";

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
//   const [locked, setLocked] = useState(false);

//   useEffect(() => {
//     fetch(`/api/reviewer/stage2-review?assignmentId=${assignmentId}`)
//       .then((r) => r.json())
//       .then((d) => {
//         if (d.review) {
//           setForm({
//             concernsAddressed: d.review.concernsAddressed ?? "YES",
//             recommendation: d.review.recommendation ?? "ACCEPT",
//             revisedScore: d.review.revisedScore?.toString() ?? "",
//             comments: "",
//           });
//           if (d.review.status === "SUBMITTED") setLocked(true);
//         }
//       });
//   }, [assignmentId]);

//   const submit = async (isDraft: boolean) => {
//     const res = await fetch("/api/reviewer/stage2-review", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         assignmentId,
//         isDraft,
//         concernsAddressed: form.concernsAddressed,
//         recommendation: form.recommendation,
//         revisedScore: form.revisedScore
//           ? parseFloat(form.revisedScore)
//           : undefined,
//         comments: form.comments,
//       }),
//     });
//     const d = await res.json();
//     setMsg(d.message ?? d.error);
//     if (!isDraft && res.ok) router.push("/reviewer/dashboard");
//   };

//   return (
//     <main className="mx-auto max-w-xl space-y-4 p-8">
//       <h1 className="text-2xl font-bold">Stage 2 Review</h1>
//       {locked && (
//         <div className="rounded border border-yellow-300 bg-yellow-100 p-3 text-sm">
//           Locked.
//         </div>
//       )}
//       {msg && (
//         <div className="rounded border border-green-300 bg-green-100 p-3 text-sm">
//           {msg}
//         </div>
//       )}

//       <div>
//         <label className="text-sm font-medium">
//           Have concerns been addressed?
//         </label>
//         <select
//           value={form.concernsAddressed}
//           onChange={(e) =>
//             setForm((f) => ({ ...f, concernsAddressed: e.target.value }))
//           }
//           disabled={locked}
//           className="mt-1 w-full rounded border px-3 py-1 text-sm"
//         >
//           <option value="YES">Yes</option>
//           <option value="PARTIALLY">Partially</option>
//           <option value="NO">No</option>
//         </select>
//       </div>

//       <div>
//         <label className="text-sm font-medium">Revised Recommendation</label>
//         <select
//           value={form.recommendation}
//           onChange={(e) =>
//             setForm((f) => ({ ...f, recommendation: e.target.value }))
//           }
//           disabled={locked}
//           className="mt-1 w-full rounded border px-3 py-1 text-sm"
//         >
//           <option value="ACCEPT">Accept</option>
//           <option value="REJECT">Reject</option>
//         </select>
//       </div>

//       <div>
//         <label className="text-sm font-medium">
//           Revised Score (optional, 0–100)
//         </label>
//         <input
//           type="number"
//           min={0}
//           max={100}
//           value={form.revisedScore}
//           onChange={(e) =>
//             setForm((f) => ({ ...f, revisedScore: e.target.value }))
//           }
//           disabled={locked}
//           className="mt-1 w-full rounded border px-3 py-1 text-sm"
//         />
//       </div>

//       {!locked && (
//         <div className="flex gap-3">
//           <button
//             onClick={() => submit(true)}
//             className="rounded border px-4 py-2 text-sm"
//           >
//             Save Draft
//           </button>
//           <button
//             onClick={() => submit(false)}
//             className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm"
//           >
//             Submit
//           </button>
//         </div>
//       )}
//     </main>
//   );
// }
