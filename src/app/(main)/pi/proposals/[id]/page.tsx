"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { WithdrawButton } from "./withdraw-button";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700 dark:bg-gray-500/15 dark:text-gray-300",
  SUBMITTED: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  REVISION_REQUESTED:
    "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  FINAL_ACCEPTED:
    "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  FINAL_REJECTED: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
};

export default function PIProposalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/pi/proposals/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found or unauthorized");
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <main className="text-muted-foreground p-8 text-center">
        Loading proposal...
      </main>
    );

  if (error)
    return <main className="p-8 text-center text-red-600">{error}</main>;

  const p = data?.proposal;
  if (!p) return <main className="p-8 text-center">Proposal not found.</main>;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/pi/proposals"
          className="text-muted-foreground text-sm hover:underline"
        >
          ← Back to proposals
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {(p.status === "DRAFT") && (
              <Link
                href={`/pi/proposals/${p.id}/edit`}
                // className="border-border bg-background hover:bg-accent rounded-md border px-3 py-1.5 text-xs font-medium"
                className="border-border bg-background hover:bg-accent rounded-md border px-3 py-1.5 text-xs font-medium"
              >
                Edit proposal
              </Link>
          )}
          {(p.status === "DRAFT" || p.status === "SUBMITTED") && (
              <WithdrawButton proposalId={p.id} />
          )}
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              STATUS_STYLES[p.status] ??
              "bg-secondary text-secondary-foreground"
            }`}
          >
            {p.status.replace(/_/g, " ")}
          </span>
        </div>
      </div>

      {/* TITLE */}
      <div>
        <h1 className="text-3xl font-bold text-[#061742] dark:text-white">
          {p.title}
        </h1>
        <p className="text-muted-foreground mt-1 font-mono text-xs">
          Code: {p.proposalCode}
        </p>
      </div>

      {/* INFO CARD */}
      <div className="bg-card grid grid-cols-2 gap-4 rounded-xl border p-6 text-sm shadow-sm">
        <Info label="PI Name" value={p.piName} />
        <Info label="Department" value={p.piDepartment} />
        <Info label="Email" value={p.piEmail} />
        <Info
          label="Fund Requested"
          value={
            p.fundRequested
              ? `BDT ${Number(p.fundRequested).toLocaleString()}`
              : "N/A"
          }
        />
        <Info label="Cycle" value={p.cycle?.title || "—"} />

        {p.coInvestigators?.length > 0 && (
          <div className="col-span-2">
            <span className="font-medium">Co-Investigators:</span>{" "}
            {p.coInvestigators.join(", ")}
          </div>
        )}
      </div>

      {/* REVISION ALERT */}
      {p.revisionDeadline && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            new Date() > new Date(p.revisionDeadline)
              ? "border-red-300 bg-red-50 dark:bg-red-500/10"
              : "border-yellow-300 bg-yellow-50 dark:bg-yellow-500/10"
          }`}
        >
          <p>
            Revision deadline:{" "}
            <b>{new Date(p.revisionDeadline).toLocaleDateString()}</b>
            {data.daysUntilDeadline != null && (
              <span className="ml-2">
                (
                {data.daysUntilDeadline > 0
                  ? `${data.daysUntilDeadline} day(s) remaining`
                  : "OVERDUE"}
                )
              </span>
            )}
          </p>

          {p.status === "REVISION_REQUESTED" && (
            <Link
              href={`/pi/proposals/${p.id}/revise`}
              className="mt-3 inline-flex items-center justify-center rounded-md bg-orange-600 px-4 py-2 text-sm text-white hover:bg-orange-700"
            >
              Submit Revision →
            </Link>
          )}
        </div>
      )}

      {/* FILES */}
      {p.files?.length > 0 && (
        <div className="bg-card rounded-xl border p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-foreground font-semibold">Uploaded Files</h2>
            <a
              href={`/api/proposals/${p.id}/files-zip`}
              className="text-xs font-medium text-[#061742] underline underline-offset-4 dark:text-blue-300"
            >
              Download all (ZIP)
            </a>
          </div>

          <div className="space-y-2">
            {p.files.map((f: any) => (
              <div
                key={f.id}
                className="flex items-center justify-between rounded-md border p-3 text-sm"
              >
                <div>
                  <span className="font-medium">{f.name}</span>
                  <span className="text-muted-foreground ml-2 text-xs">
                    ({f.type.replace(/_/g, " ")})
                  </span>
                </div>

                <a
                  href={`/api/files/${f.id}`}
                  target="_blank"
                  className="hover:bg-accent inline-flex items-center justify-center rounded-md border px-3 py-1 text-xs"
                >
                  Download
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STAGE 1 */}
      {p.stage1Decision && (
        <div className="bg-card rounded-xl border p-5 shadow-sm">
          <h2 className="mb-2 font-semibold">Stage 1 Decision</h2>

          <Info label="Decision" value={p.stage1Decision.replace(/_/g, " ")} />

          {p.stage1DecisionDate && (
            <Info
              label="Date"
              value={new Date(p.stage1DecisionDate).toLocaleDateString()}
            />
          )}

          {p.chairRemarks && <Info label="Comments" value={p.chairRemarks} />}
        </div>
      )}

      {/* FINAL */}
      {p.finalDecision && (
        <div
          className={`rounded-xl border p-5 shadow-sm ${
            p.finalDecision === "ACCEPT"
              ? "border-green-300 bg-green-50 dark:bg-green-500/10"
              : "border-red-300 bg-red-50 dark:bg-red-500/10"
          }`}
        >
          <h2 className="mb-2 font-semibold">Final Decision</h2>

          <p className="font-medium">
            {p.finalDecision === "ACCEPT" ? "✓ Accepted" : "✗ Rejected"}
          </p>

          {p.finalGrantAmount && (
            <Info
              label="Approved Amount"
              value={`BDT ${Number(p.finalGrantAmount).toLocaleString()}`}
            />
          )}

          {p.chairRemarks && <Info label="Remarks" value={p.chairRemarks} />}
        </div>
      )}
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="font-medium">{label}:</span> {value}
    </div>
  );
}
