"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { WithdrawButton } from "./[id]/withdraw-button";

type Proposal = {
  id: string;
  title: string;
  status: string;
  proposalCode?: string;
  revisionDeadline?: string | null;
  updatedAt?: string | null;
  createdAt?: string | null;
  cycle?: {
    title?: string | null;
  } | null;
};

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "UNDER_STAGE_1_REVIEW", label: "Under Stage 1 Review" },
  { value: "STAGE_1_REJECTED", label: "Stage 1 Rejected" },
  { value: "ACCEPTED__NO_CORRECTIONS", label: "Accepted (No Corrections)" },
  { value: "TENTATIVELY_ACCEPTED", label: "Tentatively Accepted" },
  { value: "REVISION_REQUESTED", label: "Revision Requested" },
  { value: "REVISED_PROPOSAL_SUBMITTED", label: "Revised Proposal Submitted" },
  { value: "UNDER_STAGE_2_REVIEW", label: "Under Stage 2 Review" },
  { value: "FINAL_ACCEPTED", label: "Final Accepted" },
  { value: "FINAL_REJECTED", label: "Final Rejected" },
];

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700 dark:bg-gray-500/15 dark:text-gray-300",
  SUBMITTED: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  UNDER_STAGE_1_REVIEW:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  STAGE_1_REJECTED:
    "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  ACCEPTED__NO_CORRECTIONS:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  TENTATIVELY_ACCEPTED:
    "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  REVISION_REQUESTED:
    "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  REVISED_PROPOSAL_SUBMITTED:
    "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
  UNDER_STAGE_2_REVIEW:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  FINAL_ACCEPTED:
    "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300",
  FINAL_REJECTED:
    "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
};

function getStatusLabel(status: string) {
  return status.replace(/__/g, " / ").replace(/_/g, " ");
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

function getDaysLeft(deadline?: string | null) {
  if (!deadline) return null;
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / 86400000);
}

export default function PIProposalsPage() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    fetch("/api/pi/proposals")
      .then((r) => r.json())
      .then((d) => setProposals(d.proposals ?? []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!status) return proposals;
    return proposals.filter((p) => p.status === status);
  }, [proposals, status]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
            My Proposals
          </h1>
          <p className="text-muted-foreground text-sm">
            View all your submissions, monitor status, and respond to revision
            requests.
          </p>
        </div>

        <Link
          href="/pi/proposals/new"
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-medium shadow-sm transition"
        >
          + New Proposal
        </Link>
      </div>

      <div className="bg-card rounded-xl border shadow-sm">
        <div className="flex flex-wrap items-end gap-4 p-4 sm:p-5">
          <div className="min-w-[280px] space-y-1.5">
            <label className="text-sm font-medium">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setStatus("")}
            className="border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-medium transition"
          >
            Reset
          </button>

          <span className="text-muted-foreground ml-auto text-sm">
            {filtered.length} proposal(s) found
          </span>
        </div>
      </div>

      {loading ? (
        <div className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm shadow-sm">
          Loading proposals...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm shadow-sm">
          No proposals found.
        </div>
      ) : (
        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full min-w-[1100px] text-sm">
            <thead className="bg-muted/50">
              <tr className="border-b">
                {["Code", "Title", "Cycle", "Status", "Updated", "Action"].map(
                  (h) => (
                    <th
                      key={h}
                      className="text-foreground px-4 py-4 text-left text-sm font-semibold"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>

            <tbody>
              {filtered.map((p) => {
                const daysLeft = getDaysLeft(p.revisionDeadline);

                return (
                  <tr
                    key={p.id}
                    className="hover:bg-accent/30 border-b transition-colors"
                  >
                    <td className="text-foreground px-4 py-4 font-mono text-xs font-medium">
                      {p.proposalCode?.slice(0, 8) || p.id.slice(0, 8)}
                    </td>

                    <td className="px-4 py-4">
                      <div className="text-foreground font-medium">
                        {p.title}
                      </div>
                      {p.status === "REVISION_REQUESTED" &&
                        daysLeft !== null && (
                          <div
                            className={`mt-1 text-xs font-medium ${
                              daysLeft <= 2
                                ? "text-red-600 dark:text-red-300"
                                : "text-yellow-700 dark:text-yellow-300"
                            }`}
                          >
                            Revision deadline: {daysLeft} day(s) remaining
                          </div>
                        )}
                    </td>

                    <td className="text-muted-foreground px-4 py-4 text-sm">
                      {p.cycle?.title || "—"}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          STATUS_STYLES[p.status] ??
                          "bg-secondary text-secondary-foreground"
                        }`}
                      >
                        {getStatusLabel(p.status)}
                      </span>
                    </td>

                    <td className="text-muted-foreground px-4 py-4 text-sm">
                      {formatDate(p.updatedAt || p.createdAt)}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/pi/proposals/${p.id}`}
                          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center rounded-md px-4 py-2 text-xs font-medium shadow-sm transition"
                        >
                          View Details
                        </Link>

                        {/* {(p.status === "DRAFT" || p.status === "SUBMITTED") && ( */}
                        {p.status === "DRAFT" && (
                          <Link
                            href={`/pi/proposals/${p.id}/edit`}
                            className="border-border bg-background hover:bg-accent inline-flex items-center justify-center rounded-md border px-4 py-2 text-xs font-medium transition"
                          >
                            Edit
                          </Link>
                        )}

                        {(p.status === "DRAFT" || p.status === "SUBMITTED") && (
                          <WithdrawButton proposalId={p.id} />
                        )}

                        {(p.status === "REVISION_REQUESTED" ||
                          p.status === "TENTATIVELY_ACCEPTED") && (
                          <Link
                            href={`/pi/proposals/${p.id}/revise`}
                            className="inline-flex items-center justify-center rounded-md border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-medium text-orange-700 transition hover:bg-orange-100 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-300 dark:hover:bg-orange-500/20"
                          >
                            Submit Revision
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
