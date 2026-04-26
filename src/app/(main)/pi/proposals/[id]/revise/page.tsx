"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

type ReviewerComment = {
  reviewerName: string;
  comments: string | null;
  totalScore: number | null;
};

type ProposalData = {
  id: string;
  title: string;
  status: string;
  revisionDeadline: string | null;
  chairRemarks: string | null;
  reviewerComments: ReviewerComment[];
};

export default function ReviseProposalPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [proposal, setProposal] = useState<ProposalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [revisedProposal, setRevisedProposal] = useState<File | null>(null);
  const [responseToReviewers, setResponseToReviewers] = useState<File | null>(
    null,
  );
  const [supplementary, setSupplementary] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch(`/api/pi/proposals/${id}`)
      .then((r) => r.json())
      .then((d) => {
        const p = d.proposal;
        if (p.status !== "REVISION_REQUESTED") {
          router.push(`/pi/proposals/${id}`);
          return;
        }
        // Collect reviewer comments from assignments
        const reviewerComments: ReviewerComment[] = (p.assignments ?? [])
          .filter((a: any) => a.stage1Review?.status === "SUBMITTED")
          .map((a: any) => ({
            reviewerName: a.reviewer?.user?.name ?? "Reviewer",
            comments: a.stage1Review?.comments ?? null,
            totalScore: a.stage1Review?.totalScore ?? null,
          }));
        setProposal({
          id: p.id,
          title: p.title,
          status: p.status,
          revisionDeadline: p.revisionDeadline,
          chairRemarks: p.chairRemarks,
          reviewerComments,
        });
      })
      .catch(() => setError("Failed to load proposal"))
      .finally(() => setLoading(false));
  }, [id, router]);

  const handleSubmit = async () => {
    if (!revisedProposal) {
      setError("A revised proposal file is required.");
      return;
    }
    setError("");
    setSubmitting(true);

    const fd = new FormData();
    fd.append("revisedProposal", revisedProposal);
    if (responseToReviewers)
      fd.append("responseToReviewers", responseToReviewers);
    supplementary.forEach((f) => fd.append("supplementary", f));

    const res = await fetch(`/api/pi/proposals/${id}/revise`, {
      method: "POST",
      body: fd,
    });
    const d = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(d.error ?? "Submission failed");
    } else {
      setMsg("Revision submitted successfully!");
      setTimeout(() => router.push(`/pi/proposals/${id}`), 1200);
    }
  };

  if (loading)
    return (
      <main className="text-muted-foreground p-8 text-center">Loading…</main>
    );
  if (!proposal)
    return (
      <main className="p-8 text-center text-red-600">
        {error || "Not found"}
      </main>
    );

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#061742] dark:text-white">
          Submit Revision
        </h1>
        <Link
          href={`/pi/proposals/${id}`}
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

      <section className="bg-card rounded-xl border p-5 shadow-sm">
        <h2 className="mb-2 font-semibold">Proposal: {proposal.title}</h2>
        {proposal.revisionDeadline && (
          <p className="text-muted-foreground text-sm">
            Deadline:{" "}
            <strong>
              {new Date(proposal.revisionDeadline).toLocaleDateString()}
            </strong>
          </p>
        )}
        {proposal.chairRemarks && (
          <div className="mt-3 rounded bg-yellow-50 p-3 text-sm dark:bg-yellow-500/10">
            <p className="font-medium">Chair&apos;s notes to PI:</p>
            <p className="mt-1">{proposal.chairRemarks}</p>
          </div>
        )}
      </section>

      {/* Reviewer Comments */}
      {proposal.reviewerComments.length > 0 && (
        <section className="bg-card rounded-xl border p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">Reviewer Comments</h2>
          <div className="space-y-4">
            {proposal.reviewerComments.map((rc, i) => (
              <div key={i} className="rounded-md border p-4 text-sm">
                <p className="mb-1 font-medium">
                  Reviewer {i + 1}: {rc.reviewerName}
                </p>
                {rc.totalScore != null && (
                  <p className="text-muted-foreground">
                    Score: <strong>{rc.totalScore}/100</strong>
                  </p>
                )}
                {rc.comments ? (
                  <p className="mt-2 whitespace-pre-wrap">{rc.comments}</p>
                ) : (
                  <p className="text-muted-foreground mt-2 italic">
                    No comments provided.
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* File Uploads */}
      <section className="bg-card space-y-4 rounded-xl border p-5 shadow-sm">
        <h2 className="font-semibold">Upload Revision Files</h2>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Revised Proposal * (.pdf/.doc/.docx)
          </label>
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) => setRevisedProposal(e.target.files?.[0] ?? null)}
            className="block w-full text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Response to Reviewers (.pdf/.doc/.docx)
          </label>
          <input
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) =>
              setResponseToReviewers(e.target.files?.[0] ?? null)
            }
            className="block w-full text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Supplementary Files (multiple)
          </label>
          <input
            type="file"
            multiple
            accept=".pdf,.doc,.docx"
            onChange={(e) => setSupplementary(Array.from(e.target.files ?? []))}
            className="block w-full text-sm"
          />
          {supplementary.length > 0 && (
            <ul className="text-muted-foreground mt-1 text-xs">
              {supplementary.map((f) => (
                <li key={f.name}>{f.name}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <button
        onClick={handleSubmit}
        disabled={submitting}
        className="bg-primary text-primary-foreground inline-flex h-11 items-center justify-center rounded-md px-6 text-sm font-medium shadow-sm disabled:opacity-50"
      >
        {submitting ? "Submitting…" : "Submit Revision"}
      </button>
    </main>
  );
}

// "use client";
// import { useEffect, useState } from "react";
// import { useParams, useRouter } from "next/navigation";

// export default function ReviseProposalPage() {
//   const { id } = useParams<{ id: string }>();
//   const router = useRouter();
//   const [proposalData, setProposalData] = useState<any>(null);
//   const [revised, setRevised] = useState<File | null>(null);
//   const [response, setResponse] = useState<File | null>(null);
//   const [msg, setMsg] = useState("");

//   useEffect(() => {
//     fetch(`/api/pi/proposals/${id}`)
//       .then((r) => r.json())
//       .then(setProposalData);
//   }, [id]);

//   const submit = async () => {
//     const fd = new FormData();
//     if (!revised) return setMsg("Revised proposal file is required");
//     fd.append("revisedProposal", revised);
//     if (response) fd.append("responseToReviewers", response);

//     const res = await fetch(`/api/pi/proposals/${id}/revise`, {
//       method: "POST",
//       body: fd,
//     });
//     const d = await res.json();
//     if (res.ok) {
//       setMsg("Revision submitted!");
//       setTimeout(() => router.push("/pi/dashboard"), 1500);
//     } else setMsg(d.error ?? "Error");
//   };

//   const p = proposalData?.proposal;
//   return (
//     <main className="mx-auto max-w-xl space-y-4 p-8">
//       <h1 className="text-2xl font-bold">Submit Revision</h1>
//       {p && <p className="text-muted-foreground">{p.title}</p>}
//       {proposalData?.daysUntilDeadline != null && (
//         <div
//           className={`rounded border p-3 text-sm ${proposalData.daysUntilDeadline <= 2 ? "border-red-300 bg-red-50" : "border-yellow-300 bg-yellow-50"}`}
//         >
//           Revision deadline: <b>{proposalData.daysUntilDeadline} day(s)</b>{" "}
//           remaining
//         </div>
//       )}
//       {msg && (
//         <div className="rounded border border-green-300 bg-green-100 p-3 text-sm">
//           {msg}
//         </div>
//       )}

//       <div>
//         <label className="text-sm font-medium">Revised Proposal (PDF) *</label>
//         <input
//           type="file"
//           accept=".pdf,.doc,.docx"
//           onChange={(e) => setRevised(e.target.files?.[0] ?? null)}
//           className="mt-1 w-full rounded border px-3 py-1 text-sm"
//         />
//       </div>
//       <div>
//         <label className="text-sm font-medium">
//           Response to Reviewers (optional)
//         </label>
//         <input
//           type="file"
//           accept=".pdf,.doc,.docx"
//           onChange={(e) => setResponse(e.target.files?.[0] ?? null)}
//           className="mt-1 w-full rounded border px-3 py-1 text-sm"
//         />
//       </div>
//       <button
//         onClick={submit}
//         className="bg-primary text-primary-foreground w-full rounded py-2 text-sm"
//       >
//         Submit Revision
//       </button>
//     </main>
//   );
// }
