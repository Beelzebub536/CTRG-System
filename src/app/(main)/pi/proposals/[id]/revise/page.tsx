"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function ReviseProposalPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [proposalData, setProposalData] = useState<any>(null);
  const [revised, setRevised] = useState<File | null>(null);
  const [response, setResponse] = useState<File | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch(`/api/pi/proposals/${id}`)
      .then((r) => r.json())
      .then(setProposalData);
  }, [id]);

  const submit = async () => {
    const fd = new FormData();
    if (!revised) return setMsg("Revised proposal file is required");
    fd.append("revisedProposal", revised);
    if (response) fd.append("responseToReviewers", response);

    const res = await fetch(`/api/pi/proposals/${id}/revise`, {
      method: "POST",
      body: fd,
    });
    const d = await res.json();
    if (res.ok) {
      setMsg("Revision submitted!");
      setTimeout(() => router.push("/pi/dashboard"), 1500);
    } else setMsg(d.error ?? "Error");
  };

  const p = proposalData?.proposal;
  return (
    <main className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-bold">Submit Revision</h1>
      {p && <p className="text-muted-foreground">{p.title}</p>}
      {proposalData?.daysUntilDeadline != null && (
        <div
          className={`rounded border p-3 text-sm ${proposalData.daysUntilDeadline <= 2 ? "border-red-300 bg-red-50" : "border-yellow-300 bg-yellow-50"}`}
        >
          Revision deadline: <b>{proposalData.daysUntilDeadline} day(s)</b>{" "}
          remaining
        </div>
      )}
      {msg && (
        <div className="rounded border border-green-300 bg-green-100 p-3 text-sm">
          {msg}
        </div>
      )}

      <div>
        <label className="text-sm font-medium">Revised Proposal (PDF) *</label>
        <input
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => setRevised(e.target.files?.[0] ?? null)}
          className="mt-1 w-full rounded border px-3 py-1 text-sm"
        />
      </div>
      <div>
        <label className="text-sm font-medium">
          Response to Reviewers (optional)
        </label>
        <input
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => setResponse(e.target.files?.[0] ?? null)}
          className="mt-1 w-full rounded border px-3 py-1 text-sm"
        />
      </div>
      <button
        onClick={submit}
        className="bg-primary text-primary-foreground w-full rounded py-2 text-sm"
      >
        Submit Revision
      </button>
    </main>
  );
}
