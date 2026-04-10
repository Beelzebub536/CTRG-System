"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────

type ProposalFile = {
  id: string;
  name: string;
  type: string;
  size: number;
  createdAt: string;
};

type Stage1Review = {
  status: string;
  totalScore: number | null;
  originality: number;
  clarity: number;
  litReview: number;
  methodology: number;
  impact: number;
  publication: number;
  budgetApprop: number;
  timeframe: number;
  comments: string | null;
  submittedAt: string | null;
};

type Stage2Review = {
  status: string;
  concernsAddressed: string | null;
  recommendation: string | null;
  revisedScore: number | null;
  comments: string | null;
};

type Assignment = {
  id: string;
  reviewerProfileId: string;
  assignedAt: string;
  reviewer: { user: { name: string; email: string } };
  stage1Review: Stage1Review | null;
  stage2Review: Stage2Review | null;
};

type Proposal = {
  id: string;
  proposalCode: string;
  title: string;
  status: string;
  piName: string;
  piEmail: string;
  piDepartment: string;
  fundRequested: string | null;
  coInvestigators: string[];
  stage1Decision: string | null;
  stage1DecisionDate: string | null;
  chairRemarks: string | null;
  revisionDeadline: string | null;
  revisionRequestedAt: string | null;
  revisionSubmittedAt: string | null;
  finalDecision: string | null;
  finalDecisionDate: string | null;
  finalGrantAmount: string | null;
  cycle: {
    id: string;
    title: string;
    maxReviewers: number;
    acceptanceThreshold: number;
    revisionWindowDays: number;
  };
  files: ProposalFile[];
  assignments: Assignment[];
};

type Reviewer = {
  userId: string;
  name: string;
  email: string;
  department: string | null;
  expertise: string[];
  isCurrentlyActive: boolean;
  workload: {
    totalAssigned: number;
    availableSlots: number;
    stage1Pending: number;
  };
};

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  SUBMITTED: "Submitted",
  UNDER_STAGE_1_REVIEW: "Under Stage 1 Review",
  STAGE_1_REJECTED: "Stage 1 Rejected",
  ACCEPTED__NO_CORRECTIONS: "Accepted (No Corrections)",
  TENTATIVELY_ACCEPTED: "Tentatively Accepted",
  REVISION_REQUESTED: "Revision Requested",
  REVISED_PROPOSAL_SUBMITTED: "Revised Proposal Submitted",
  UNDER_STAGE_2_REVIEW: "Under Stage 2 Review",
  FINAL_ACCEPTED: "Final Accepted",
  FINAL_REJECTED: "Final Rejected",
};

const STATUS_COLOR: Record<string, string> = {
  SUBMITTED: "bg-blue-100 text-blue-800",
  UNDER_STAGE_1_REVIEW: "bg-yellow-100 text-yellow-800",
  STAGE_1_REJECTED: "bg-red-100 text-red-800",
  ACCEPTED__NO_CORRECTIONS: "bg-green-100 text-green-800",
  TENTATIVELY_ACCEPTED: "bg-orange-100 text-orange-800",
  REVISION_REQUESTED: "bg-orange-100 text-orange-800",
  REVISED_PROPOSAL_SUBMITTED: "bg-purple-100 text-purple-800",
  UNDER_STAGE_2_REVIEW: "bg-yellow-100 text-yellow-800",
  FINAL_ACCEPTED: "bg-green-100 text-green-800",
  FINAL_REJECTED: "bg-red-100 text-red-800",
};

const SCORE_CRITERIA = [
  { key: "originality", label: "Originality", max: 15 },
  { key: "clarity", label: "Clarity of Research Question", max: 15 },
  { key: "litReview", label: "Literature Review", max: 15 },
  { key: "methodology", label: "Methodology", max: 15 },
  { key: "impact", label: "Impact / Policy Implication", max: 15 },
  { key: "publication", label: "Publication Potential", max: 10 },
  { key: "budgetApprop", label: "Budget Appropriateness", max: 10 },
  { key: "timeframe", label: "Practicality of Timeframe", max: 5 },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminProposalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [avgScore, setAvgScore] = useState<number | null>(null);
  const [allReviewers, setAllReviewers] = useState<Reviewer[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  // Assignment
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Stage 1 decision
  const [s1Decision, setS1Decision] = useState("TENTATIVE_ACCEPT");
  const [s1Comments, setS1Comments] = useState("");

  // Final decision
  const [finalDecision, setFinalDecision] = useState("ACCEPT");
  const [finalAmount, setFinalAmount] = useState("");
  const [finalRemarks, setFinalRemarks] = useState("");

  // Email
  const [emailTo, setEmailTo] = useState<"assigned" | "all">("assigned");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [showEmail, setShowEmail] = useState(false);

  // ─── Data Fetching ──────────────────────────────────────────────────────────

  const load = async () => {
    setLoading(true);
    try {
      const [propRes, revRes] = await Promise.all([
        fetch(`/api/admin/proposals/${id}`),
        fetch("/api/admin/reviewers"),
      ]);
      if (propRes.ok) {
        const d = await propRes.json();
        setProposal(d.proposal);
        setAvgScore(d.averageStage1Score);
      } else {
        const d = await propRes.json();
        setErrMsg(d.error ?? "Failed to load");
      }
      if (revRes.ok) {
        const d = await revRes.json();
        setAllReviewers(d.reviewers ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  // ─── Actions ────────────────────────────────────────────────────────────────

  const post = async (url: string, body: object): Promise<boolean> => {
    setMsg("");
    setErrMsg("");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg(d.message ?? "Done!");
      await load();
      return true;
    } else {
      setErrMsg(d.error ?? "Something went wrong");
      return false;
    }
  };

  const handleAssign = () => {
    if (selectedIds.length === 0)
      return setErrMsg("Select at least one reviewer");
    post("/api/admin/assign-reviewer", {
      proposalId: id,
      reviewerIds: selectedIds,
    }).then((ok) => ok && setSelectedIds([]));
  };

  const handleS1Decision = () =>
    post("/api/admin/stage1-decision", {
      proposalId: id,
      decision: s1Decision,
      chairComments: s1Comments || undefined,
    });

  const handleMoveToStage2 = () =>
    post("/api/admin/stage2-decision", { proposalId: id });

  const handleFinalDecision = () =>
    post("/api/admin/final-decision", {
      proposalId: id,
      decision: finalDecision,
      finalGrantAmount: finalAmount ? parseFloat(finalAmount) : undefined,
      finalRemarks: finalRemarks || undefined,
    });

  const handleSendEmail = async () => {
    if (!emailSubject.trim() || !emailBody.trim())
      return setErrMsg("Subject and body are required");
    const p = proposal;
    if (!p) return;
    let to: string | string[];
    if (emailTo === "all") {
      to = "all_reviewers";
    } else {
      to = p.assignments.map((a) => a.reviewer.user.email);
      if (to.length === 0) return setErrMsg("No reviewers assigned yet");
    }
    await post("/api/admin/send-email", {
      to,
      subject: emailSubject,
      body: emailBody,
      proposalId: id,
    });
    setShowEmail(false);
    setEmailSubject("");
    setEmailBody("");
  };

  const handleDelete = async () => {
    if (!confirm("Delete this proposal? This cannot be undone.")) return;
    const ok = await post("/api/admin/delete", { proposalId: id });
    if (ok) router.push("/admin/proposals");
  };

  // ─── Render Guards ──────────────────────────────────────────────────────────

  if (loading) {
    return (
      <main className="text-muted-foreground p-8 text-sm">
        Loading proposal...
      </main>
    );
  }
  if (!proposal) {
    return (
      <main className="p-8">
        <p className="text-red-600">{errMsg || "Proposal not found."}</p>
        <Link href="/admin/proposals" className="mt-4 text-sm underline">
          ← Back to proposals
        </Link>
      </main>
    );
  }

  const p = proposal;
  const isLocked = [
    "FINAL_ACCEPTED",
    "FINAL_REJECTED",
    "STAGE_1_REJECTED",
  ].includes(p.status);
  const assignedIds = p.assignments.map((a) => a.reviewerProfileId);
  const canAssignMore =
    !isLocked &&
    ["SUBMITTED", "UNDER_STAGE_1_REVIEW"].includes(p.status) &&
    p.assignments.length < (p.cycle?.maxReviewers ?? 4);
  const availableReviewers = allReviewers.filter(
    (r) => !assignedIds.includes(r.userId) && r.isCurrentlyActive,
  );
  const submittedS1Reviews = p.assignments.filter(
    (a) => a.stage1Review?.status === "SUBMITTED",
  );
  const allS1Submitted =
    p.assignments.length > 0 &&
    submittedS1Reviews.length === p.assignments.length;

  // ─── JSX ────────────────────────────────────────────────────────────────────

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/proposals" className="text-sm underline">
            ← All Proposals
          </Link>
          <h1 className="mt-2 text-2xl font-bold">{p.title}</h1>
          <p className="text-muted-foreground font-mono text-xs">
            {p.proposalCode}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_COLOR[p.status] ?? "bg-secondary text-secondary-foreground"}`}
          >
            {STATUS_LABELS[p.status] ?? p.status}
          </span>
          {!isLocked && (
            <button
              onClick={handleDelete}
              className="text-xs text-red-500 underline"
            >
              Delete Proposal
            </button>
          )}
        </div>
      </div>

      {/* ── Flash Messages ── */}
      {msg && (
        <div className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          ✓ {msg}
        </div>
      )}
      {errMsg && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          ✗ {errMsg}
        </div>
      )}

      {/* ── Proposal Metadata ── */}
      <section className="space-y-3 rounded border p-4">
        <h2 className="font-semibold">Proposal Details</h2>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <div>
            <span className="text-muted-foreground font-medium">PI Name</span>
            <p>{p.piName}</p>
          </div>
          <div>
            <span className="text-muted-foreground font-medium">
              Department
            </span>
            <p>{p.piDepartment}</p>
          </div>
          <div>
            <span className="text-muted-foreground font-medium">PI Email</span>
            <p>{p.piEmail}</p>
          </div>
          <div>
            <span className="text-muted-foreground font-medium">
              Fund Requested
            </span>
            <p>
              {p.fundRequested
                ? `BDT ${Number(p.fundRequested).toLocaleString()}`
                : "—"}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground font-medium">
              Grant Cycle
            </span>
            <p>{p.cycle?.title}</p>
          </div>
          <div>
            <span className="text-muted-foreground font-medium">
              Max Reviewers
            </span>
            <p>
              {p.assignments.length} / {p.cycle?.maxReviewers} assigned
            </p>
          </div>
          {p.coInvestigators?.length > 0 && (
            <div className="col-span-2">
              <span className="text-muted-foreground font-medium">
                Co-Investigators
              </span>
              <p>{p.coInvestigators.join(", ")}</p>
            </div>
          )}
        </div>
      </section>

      {/* ── Files ── */}
      <section className="space-y-2 rounded border p-4">
        <h2 className="font-semibold">Files</h2>
        {p.files.length === 0 ? (
          <p className="text-muted-foreground text-sm">No files uploaded.</p>
        ) : (
          <div className="space-y-1.5">
            {p.files.map((f) => (
              <div
                key={f.id}
                className="bg-muted/40 flex items-center justify-between rounded px-3 py-2 text-sm"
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
                  className="text-xs text-blue-600 underline"
                >
                  Download
                </a>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Reviewer Assignment ── */}
      <section className="space-y-3 rounded border p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Reviewer Assignments</h2>
          {p.assignments.length > 0 && (
            <button
              onClick={() => setShowEmail(!showEmail)}
              className="text-sm text-blue-600 underline"
            >
              {showEmail ? "Hide Email" : "✉ Email Reviewers"}
            </button>
          )}
        </div>

        {/* Current Assignments */}
        {p.assignments.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No reviewers assigned yet.
          </p>
        ) : (
          <div className="space-y-2">
            {p.assignments.map((a) => (
              <div key={a.id} className="rounded border p-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{a.reviewer.user.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {a.reviewer.user.email}
                    </p>
                  </div>
                  <div className="flex gap-3 text-xs">
                    {a.stage1Review ? (
                      <span
                        className={
                          a.stage1Review.status === "SUBMITTED"
                            ? "rounded bg-green-100 px-2 py-0.5 text-green-800"
                            : "rounded bg-yellow-100 px-2 py-0.5 text-yellow-800"
                        }
                      >
                        S1: {a.stage1Review.status}
                        {a.stage1Review.totalScore != null
                          ? ` · ${a.stage1Review.totalScore}/100`
                          : ""}
                      </span>
                    ) : (
                      <span className="bg-muted text-muted-foreground rounded px-2 py-0.5">
                        S1: Not started
                      </span>
                    )}
                    {a.stage2Review && (
                      <span
                        className={
                          a.stage2Review.status === "SUBMITTED"
                            ? "rounded bg-green-100 px-2 py-0.5 text-green-800"
                            : "rounded bg-yellow-100 px-2 py-0.5 text-yellow-800"
                        }
                      >
                        S2: {a.stage2Review.status}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Reviewers Checkbox List */}
        {canAssignMore && availableReviewers.length > 0 && (
          <div className="space-y-2 border-t pt-3">
            <p className="text-sm font-medium">
              Add Reviewers (up to {p.cycle.maxReviewers - p.assignments.length}{" "}
              more)
            </p>
            <div className="space-y-1.5">
              {availableReviewers.map((r) => (
                <label
                  key={r.userId}
                  className={`flex cursor-pointer items-center gap-3 rounded border px-3 py-2 text-sm transition-colors ${
                    selectedIds.includes(r.userId)
                      ? "border-blue-400 bg-blue-50"
                      : "hover:bg-muted/40"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(r.userId)}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked
                          ? [...prev, r.userId]
                          : prev.filter((x) => x !== r.userId),
                      )
                    }
                  />
                  <div className="flex-1">
                    <span className="font-medium">{r.name}</span>
                    {r.department && (
                      <span className="text-muted-foreground ml-2 text-xs">
                        {r.department}
                      </span>
                    )}
                    {r.expertise.length > 0 && (
                      <p className="text-muted-foreground text-xs">
                        {r.expertise.join(", ")}
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-xs ${r.workload.availableSlots <= 0 ? "text-red-500" : "text-muted-foreground"}`}
                  >
                    {r.workload.totalAssigned} assigned
                    {r.workload.availableSlots <= 0 ? " · FULL" : ""}
                  </span>
                </label>
              ))}
            </div>
            <button
              onClick={handleAssign}
              disabled={selectedIds.length === 0}
              className="bg-primary text-primary-foreground rounded px-4 py-1.5 text-sm disabled:opacity-50"
            >
              Assign Selected ({selectedIds.length})
            </button>
          </div>
        )}

        {canAssignMore && availableReviewers.length === 0 && (
          <p className="text-muted-foreground text-sm">
            No available active reviewers.{" "}
            <Link href="/admin/reviewers" className="underline">
              Manage reviewers →
            </Link>
          </p>
        )}

        {/* Email Panel */}
        {showEmail && p.assignments.length > 0 && (
          <div className="space-y-2 rounded border border-blue-200 bg-blue-50/50 p-3">
            <p className="text-sm font-medium">Send Email</p>
            <div className="flex gap-3 text-sm">
              <label className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="emailTo"
                  checked={emailTo === "assigned"}
                  onChange={() => setEmailTo("assigned")}
                />
                Assigned reviewers only
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="emailTo"
                  checked={emailTo === "all"}
                  onChange={() => setEmailTo("all")}
                />
                All active reviewers
              </label>
            </div>
            <input
              placeholder="Subject"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              className="w-full rounded border px-3 py-1.5 text-sm"
            />
            <textarea
              placeholder={`Hi,\n\nYou have been assigned to review proposal "${p.title}".\n\nPlease log in to the CTRG portal to complete your review by [DEADLINE].\n\nRegards,\nSRC Chair`}
              value={emailBody}
              onChange={(e) => setEmailBody(e.target.value)}
              rows={6}
              className="w-full rounded border px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                onClick={handleSendEmail}
                className="bg-primary text-primary-foreground rounded px-4 py-1.5 text-sm"
              >
                Send
              </button>
              <button
                onClick={() => setShowEmail(false)}
                className="rounded border px-4 py-1.5 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ── Stage 1 Reviews ── */}
      {p.assignments.some((a) => a.stage1Review) && (
        <section className="space-y-3 rounded border p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Stage 1 Reviews</h2>
            {avgScore != null && (
              <span
                className={`rounded px-3 py-1 text-sm font-semibold ${
                  avgScore >= (p.cycle?.acceptanceThreshold ?? 70)
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                Avg: {avgScore.toFixed(1)}/100 · Threshold:{" "}
                {p.cycle?.acceptanceThreshold}%
              </span>
            )}
          </div>

          {p.assignments
            .filter((a) => a.stage1Review)
            .map((a) => {
              const r = a.stage1Review!;
              return (
                <div key={a.id} className="bg-muted/30 rounded p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-medium">
                      {a.reviewer.user.name}
                    </p>
                    <span
                      className={`text-xs ${r.status === "SUBMITTED" ? "text-green-600" : "text-yellow-600"}`}
                    >
                      {r.status}
                      {r.submittedAt
                        ? ` · ${new Date(r.submittedAt).toLocaleDateString()}`
                        : ""}
                    </span>
                  </div>
                  <div className="mb-2 grid grid-cols-4 gap-1.5">
                    {SCORE_CRITERIA.map(({ key, label, max }) => (
                      <div
                        key={key}
                        className="bg-background rounded px-2 py-1.5 text-center text-xs"
                      >
                        <p className="text-muted-foreground leading-tight">
                          {label}
                        </p>
                        <p className="mt-0.5 font-semibold">
                          {(r as any)[key]}/{max}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <p className="font-semibold">
                      Total: {r.totalScore ?? 0}/100
                    </p>
                  </div>
                  {r.comments && (
                    <div className="border-muted bg-background mt-2 rounded border p-2 text-sm">
                      <p className="text-muted-foreground mb-1 text-xs font-medium">
                        Narrative Comments
                      </p>
                      <p className="whitespace-pre-wrap">{r.comments}</p>
                    </div>
                  )}
                </div>
              );
            })}
        </section>
      )}

      {/* ── Stage 1 Decision Form ── */}
      {p.status === "UNDER_STAGE_1_REVIEW" && !p.stage1Decision && (
        <section className="space-y-3 rounded border border-blue-300 p-4">
          <h2 className="font-semibold">Stage 1 Decision</h2>
          {!allS1Submitted && (
            <div className="rounded bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
              ⚠ {submittedS1Reviews.length}/{p.assignments.length} reviews
              submitted. You can still make a decision before all are in.
            </div>
          )}
          <div className="space-y-1 text-sm">
            <label className="font-medium">Decision</label>
            <select
              value={s1Decision}
              onChange={(e) => setS1Decision(e.target.value)}
              className="w-full rounded border px-3 py-1.5"
            >
              <option value="REJECT">Reject</option>
              <option value="ACCEPT_NO_CORRECTIONS">
                Accept (No Corrections Required)
              </option>
              <option value="TENTATIVE_ACCEPT">
                Tentatively Accept (Revision Required)
              </option>
            </select>
          </div>
          <div className="space-y-1 text-sm">
            <label className="font-medium">Chair Comments (optional)</label>
            <textarea
              value={s1Comments}
              onChange={(e) => setS1Comments(e.target.value)}
              rows={3}
              placeholder="These comments will be stored with the decision..."
              className="w-full rounded border px-3 py-2"
            />
          </div>
          <button
            onClick={handleS1Decision}
            className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm"
          >
            Submit Stage 1 Decision
          </button>
        </section>
      )}

      {/* ── Stage 1 Decision Result ── */}
      {p.stage1Decision && (
        <section className="space-y-1 rounded border p-4 text-sm">
          <h2 className="font-semibold">Stage 1 Decision</h2>
          <p>
            <span className="font-medium">Decision: </span>
            {p.stage1Decision.replace(/_/g, " ")}
          </p>
          {p.stage1DecisionDate && (
            <p>
              <span className="font-medium">Date: </span>
              {new Date(p.stage1DecisionDate).toLocaleDateString()}
            </p>
          )}
          {p.chairRemarks && (
            <p>
              <span className="font-medium">Chair Comments: </span>
              {p.chairRemarks}
            </p>
          )}
        </section>
      )}

      {/* ── Request Revision Button (only shown when TENTATIVELY_ACCEPTED) ── */}
      {p.status === "TENTATIVELY_ACCEPTED" && (
        <section className="space-y-3 rounded border border-orange-200 bg-orange-50/30 p-4">
          <h2 className="font-semibold">Request Revision from PI</h2>
          <p className="text-muted-foreground text-sm">
            The proposal is tentatively accepted. Click below to formally
            request a revision from the PI. This will start the revision
            countdown timer ({p.cycle?.revisionWindowDays ?? 7} days).
          </p>
          <button
            onClick={() =>
              post("/api/admin/request-revision", { proposalId: id })
            }
            className="rounded bg-orange-600 px-4 py-2 text-sm text-white hover:bg-orange-700"
          >
            Request Revision from PI
          </button>
        </section>
      )}

      {/* ── Revision Info ── */}
      {p.revisionDeadline && (
        <section className="space-y-2 rounded border p-4 text-sm">
          <h2 className="font-semibold">Revision Details</h2>
          <p>
            <span className="font-medium">Deadline: </span>
            {new Date(p.revisionDeadline).toLocaleDateString()}
            {new Date() > new Date(p.revisionDeadline) &&
              !p.revisionSubmittedAt && (
                <span className="ml-2 rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">
                  OVERDUE
                </span>
              )}
          </p>
          {p.revisionSubmittedAt && (
            <p>
              <span className="font-medium">Submitted At: </span>
              {new Date(p.revisionSubmittedAt).toLocaleDateString()}
            </p>
          )}
          {p.files
            .filter((f) =>
              ["REVISED_PROPOSAL", "RESPONSE_TO_REVIEWERS"].includes(f.type),
            )
            .map((f) => (
              <div
                key={f.id}
                className="bg-muted/40 flex items-center justify-between rounded px-3 py-2"
              >
                <span>
                  {f.name}{" "}
                  <span className="text-muted-foreground text-xs">
                    ({f.type.replace(/_/g, " ")})
                  </span>
                </span>
                <a
                  href={`/api/files/${f.id}`}
                  target="_blank"
                  className="text-xs text-blue-600 underline"
                >
                  Download
                </a>
              </div>
            ))}
        </section>
      )}

      {/* ── Move to Stage 2 ── */}
      {p.status === "REVISED_PROPOSAL_SUBMITTED" && (
        <section className="rounded border border-purple-200 bg-purple-50 p-4">
          <h2 className="font-semibold">Start Stage 2 Review</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            The PI has submitted their revision. Move to Stage 2 so assigned
            reviewers can evaluate the revision.
          </p>
          <button
            onClick={handleMoveToStage2}
            className="bg-primary text-primary-foreground mt-3 rounded px-4 py-2 text-sm"
          >
            Start Stage 2 Review
          </button>
        </section>
      )}

      {/* ── Stage 2 Reviews ── */}
      {p.assignments.some((a) => a.stage2Review) && (
        <section className="space-y-3 rounded border p-4">
          <h2 className="font-semibold">Stage 2 Reviews</h2>
          {p.assignments
            .filter((a) => a.stage2Review)
            .map((a) => {
              const r = a.stage2Review!;
              return (
                <div key={a.id} className="bg-muted/30 rounded p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{a.reviewer.user.name}</p>
                    <span
                      className={`text-xs ${r.status === "SUBMITTED" ? "text-green-600" : "text-yellow-600"}`}
                    >
                      {r.status}
                    </span>
                  </div>
                  {r.concernsAddressed && (
                    <p className="mt-1">
                      <span className="font-medium">Concerns addressed: </span>
                      {r.concernsAddressed}
                    </p>
                  )}
                  {r.recommendation && (
                    <p>
                      <span className="font-medium">Recommendation: </span>
                      <span
                        className={
                          r.recommendation === "ACCEPT"
                            ? "text-green-700"
                            : "text-red-700"
                        }
                      >
                        {r.recommendation}
                      </span>
                    </p>
                  )}
                  {r.revisedScore != null && (
                    <p>
                      <span className="font-medium">Revised Score: </span>
                      {r.revisedScore}/100
                    </p>
                  )}
                  {r.comments && (
                    <div className="border-muted bg-background mt-2 rounded border p-2">
                      <p className="text-muted-foreground mb-1 text-xs font-medium">
                        Comments
                      </p>
                      <p className="text-xs whitespace-pre-wrap">
                        {r.comments}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
        </section>
      )}

      {/* ── Final Decision Form ── */}
      {["UNDER_STAGE_2_REVIEW", "ACCEPTED__NO_CORRECTIONS"].includes(
        p.status,
      ) &&
        !p.finalDecision && (
          <section className="space-y-3 rounded border border-green-300 p-4">
            <h2 className="font-semibold">Final Decision</h2>
            <div className="space-y-3 text-sm">
              <div>
                <label className="font-medium">Decision</label>
                <select
                  value={finalDecision}
                  onChange={(e) => setFinalDecision(e.target.value)}
                  className="mt-1 w-full rounded border px-3 py-1.5"
                >
                  <option value="ACCEPT">Final Accept</option>
                  <option value="REJECT">Final Reject</option>
                </select>
              </div>
              {finalDecision === "ACCEPT" && (
                <div>
                  <label className="font-medium">
                    Approved Grant Amount (BDT)
                  </label>
                  <input
                    type="number"
                    value={finalAmount}
                    onChange={(e) => setFinalAmount(e.target.value)}
                    placeholder="e.g. 150000"
                    className="mt-1 w-full rounded border px-3 py-1.5"
                  />
                </div>
              )}
              <div>
                <label className="font-medium">Final Remarks</label>
                <textarea
                  value={finalRemarks}
                  onChange={(e) => setFinalRemarks(e.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded border px-3 py-2"
                />
              </div>
              <button
                onClick={handleFinalDecision}
                className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm"
              >
                Submit Final Decision
              </button>
            </div>
          </section>
        )}

      {/* ── Final Decision Result ── */}
      {p.finalDecision && (
        <section
          className={`space-y-1.5 rounded border p-4 text-sm ${
            p.finalDecision === "ACCEPT"
              ? "border-green-300 bg-green-50"
              : "border-red-300 bg-red-50"
          }`}
        >
          <h2 className="font-semibold">
            Final Decision:{" "}
            {p.finalDecision === "ACCEPT" ? "✓ Accepted" : "✗ Rejected"}
          </h2>
          {p.finalGrantAmount && (
            <p>
              <span className="font-medium">Approved Amount: </span>
              BDT {Number(p.finalGrantAmount).toLocaleString()}
            </p>
          )}
          {p.chairRemarks && (
            <p>
              <span className="font-medium">Remarks: </span>
              {p.chairRemarks}
            </p>
          )}
          {p.finalDecisionDate && (
            <p>
              <span className="font-medium">Date: </span>
              {new Date(p.finalDecisionDate).toLocaleDateString()}
            </p>
          )}
        </section>
      )}
    </main>
  );
}

// "use client";
// import { useEffect, useState } from "react";
// import { useParams, useRouter } from "next/navigation";
// import Link from "next/link";

// export default function AdminProposalDetailPage() {
//   const { id } = useParams<{ id: string }>();
//   const [data, setData] = useState<any>(null);
//   const [msg, setMsg] = useState("");
//   const [decision, setDecision] = useState("REJECT");
//   const [comments, setComments] = useState("");
//   const [finalAmount, setFinalAmount] = useState("");
//   const [reviewerIds, setReviewerIds] = useState("");

//   useEffect(() => {
//     fetch(`/api/admin/proposals/${id}`)
//       .then((r) => r.json())
//       .then(setData);
//   }, [id]);

//   const propose = data?.proposal;

//   const assignReviewers = async () => {
//     const ids = reviewerIds
//       .split(",")
//       .map((s) => s.trim())
//       .filter(Boolean);
//     const res = await fetch("/api/admin/assign-reviewer", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ proposalId: id, reviewerIds: ids }),
//     });
//     setMsg((await res.json()).message);
//     window.location.reload();
//   };

//   const makeStage1Decision = async () => {
//     const res = await fetch("/api/admin/stage1-decision", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         proposalId: id,
//         decision,
//         chairComments: comments,
//       }),
//     });
//     const d = await res.json();
//     setMsg(d.message || d.error);
//     window.location.reload();
//   };

//   const startStage2 = async () => {
//     const res = await fetch("/api/admin/stage2-decision", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ proposalId: id }),
//     });
//     setMsg((await res.json()).message);
//     window.location.reload();
//   };

//   const makeFinalDecision = async (fd: string) => {
//     const res = await fetch("/api/admin/final-decision", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         proposalId: id,
//         decision: fd,
//         finalGrantAmount: finalAmount ? parseFloat(finalAmount) : undefined,
//       }),
//     });
//     setMsg((await res.json()).message);
//     window.location.reload();
//   };

//   if (!data) return <p className="p-8">Loading...</p>;

//   return (
//     <main className="mx-auto max-w-4xl space-y-6 p-8">
//       <div className="flex justify-between">
//         <h1 className="text-2xl font-bold">{propose?.title}</h1>
//         <Link href="/admin/proposals" className="text-sm underline">
//           ← Back
//         </Link>
//       </div>

//       {msg && (
//         <div className="rounded border border-green-300 bg-green-100 p-3 text-sm">
//           {msg}
//         </div>
//       )}

//       <div className="space-y-1 rounded border p-4 text-sm">
//         <p>
//           <b>Status:</b> {propose?.status}
//         </p>
//         <p>
//           <b>PI:</b> {propose?.piName} — {propose?.piEmail} (
//           {propose?.piDepartment})
//         </p>
//         <p>
//           <b>Cycle:</b> {propose?.cycle?.title}
//         </p>
//         <p>
//           <b>Fund Requested:</b> {propose?.fundRequested ?? "—"}
//         </p>
//         <p>
//           <b>Avg Stage 1 Score:</b> {data.averageStage1Score?.toFixed(1) ?? "—"}
//         </p>
//         {propose?.revisionDeadline && (
//           <p>
//             <b>Revision Deadline:</b>{" "}
//             {new Date(propose.revisionDeadline).toLocaleDateString()}
//           </p>
//         )}
//       </div>

//       {/* Files */}
//       <div className="space-y-2 rounded border p-4">
//         <h2 className="font-semibold">Files</h2>
//         {propose?.files?.length === 0 && (
//           <p className="text-muted-foreground text-sm">No files</p>
//         )}
//         {propose?.files?.map((f: any) => (
//           <div key={f.id} className="flex items-center justify-between text-sm">
//             <span>
//               {f.name}{" "}
//               <span className="text-muted-foreground text-xs">({f.type})</span>
//             </span>
//             <a
//               href={`/api/files/${f.id}`}
//               target="_blank"
//               className="text-blue-600 underline"
//             >
//               Download
//             </a>
//           </div>
//         ))}
//       </div>

//       {/* Assign Reviewers */}
//       {propose?.status === "SUBMITTED" && (
//         <div className="space-y-2 rounded border p-4">
//           <h2 className="font-semibold">Assign Reviewers</h2>
//           <p className="text-muted-foreground text-xs">
//             Comma-separated reviewer userIds
//           </p>
//           <div className="flex gap-2">
//             <input
//               value={reviewerIds}
//               onChange={(e) => setReviewerIds(e.target.value)}
//               placeholder="userId1,userId2"
//               className="flex-1 rounded border px-3 py-1 text-sm"
//             />
//             <button
//               onClick={assignReviewers}
//               className="bg-primary text-primary-foreground rounded px-4 py-1 text-sm"
//             >
//               Assign
//             </button>
//           </div>
//           <p className="text-xs">
//             Available reviewers:{" "}
//             <Link href="/admin/reviewers" className="underline">
//               View all
//             </Link>
//           </p>
//         </div>
//       )}

//       {/* Stage 1 Reviews */}
//       <div className="space-y-3 rounded border p-4">
//         <h2 className="font-semibold">Stage 1 Reviews</h2>
//         {propose?.assignments?.map((a: any) => (
//           <div key={a.id} className="space-y-1 rounded border p-3 text-sm">
//             <p>
//               <b>Reviewer:</b> {a.reviewer?.user?.name} (
//               {a.reviewer?.user?.email})
//             </p>
//             {a.stage1Review ? (
//               <>
//                 <p>
//                   <b>Status:</b> {a.stage1Review.status}
//                 </p>
//                 <p>
//                   <b>Score:</b> {a.stage1Review.totalScore ?? "—"}/100
//                 </p>
//                 <p>
//                   <b>Comments:</b> {a.stage1Review.comments ?? "—"}
//                 </p>
//               </>
//             ) : (
//               <p className="text-muted-foreground">No review yet</p>
//             )}
//           </div>
//         ))}
//       </div>

//       {/* Stage 1 Decision */}
//       {propose?.status === "UNDER_STAGE_1_REVIEW" && (
//         <div className="space-y-2 rounded border p-4">
//           <h2 className="font-semibold">Stage 1 Decision</h2>
//           <select
//             value={decision}
//             onChange={(e) => setDecision(e.target.value)}
//             className="rounded border px-3 py-1 text-sm"
//           >
//             <option value="REJECT">Reject</option>
//             <option value="ACCEPT_NO_CORRECTIONS">
//               Accept (No Corrections)
//             </option>
//             <option value="TENTATIVE_ACCEPT">
//               Tentatively Accept (Revision Required)
//             </option>
//           </select>
//           <textarea
//             value={comments}
//             onChange={(e) => setComments(e.target.value)}
//             placeholder="Chair comments (optional)"
//             className="w-full rounded border px-3 py-1 text-sm"
//             rows={2}
//           />
//           <button
//             onClick={makeStage1Decision}
//             className="bg-primary text-primary-foreground rounded px-4 py-1 text-sm"
//           >
//             Submit Decision
//           </button>
//         </div>
//       )}

//       {/* Start Stage 2 */}
//       {propose?.status === "REVISED_PROPOSAL_SUBMITTED" && (
//         <div className="rounded border p-4">
//           <button
//             onClick={startStage2}
//             className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm"
//           >
//             Start Stage 2 Review
//           </button>
//         </div>
//       )}

//       {/* Final Decision */}
//       {["UNDER_STAGE_2_REVIEW", "ACCEPTED__NO_CORRECTIONS"].includes(
//         propose?.status,
//       ) && (
//         <div className="space-y-2 rounded border p-4">
//           <h2 className="font-semibold">Final Decision</h2>
//           <input
//             value={finalAmount}
//             onChange={(e) => setFinalAmount(e.target.value)}
//             placeholder="Approved grant amount (optional)"
//             type="number"
//             className="w-full rounded border px-3 py-1 text-sm"
//           />
//           <div className="flex gap-2">
//             <button
//               onClick={() => makeFinalDecision("ACCEPT")}
//               className="rounded bg-green-600 px-4 py-1 text-sm text-white"
//             >
//               Final Accept
//             </button>
//             <button
//               onClick={() => makeFinalDecision("REJECT")}
//               className="rounded bg-red-600 px-4 py-1 text-sm text-white"
//             >
//               Final Reject
//             </button>
//           </div>
//         </div>
//       )}
//     </main>
//   );
// }
