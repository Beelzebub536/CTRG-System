"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  FileText,
  Mail,
  Trash2,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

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
  finalRemarks?: string | null;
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

const STATUS_LABELS: Record<string, string> = {
  SUBMITTED: "Submitted",
  UNDER_STAGE_1_REVIEW: "Under Stage 1 Review",
  STAGE_1_REJECTED: "Stage 1 Rejected",
  ACCEPTED__NO_CORRECTIONS: "Accepted (No Corrections)",
  // TENTATIVELY_ACCEPTED: "Tentatively Accepted",
  REVISION_REQUESTED: "Revision Requested",
  REVISED_PROPOSAL_SUBMITTED: "Revised Proposal Submitted",
  UNDER_STAGE_2_REVIEW: "Under Stage 2 Review",
  FINAL_ACCEPTED: "Final Accepted",
  FINAL_REJECTED: "Final Rejected",
};

const STATUS_CLASSNAMES: Record<string, string> = {
  SUBMITTED: "bg-blue-50 text-blue-700 border-blue-200",
  UNDER_STAGE_1_REVIEW: "bg-yellow-50 text-yellow-700 border-yellow-200",
  STAGE_1_REJECTED: "bg-red-50 text-red-700 border-red-200",
  ACCEPTED__NO_CORRECTIONS: "bg-green-50 text-green-700 border-green-200",
  // TENTATIVELY_ACCEPTED: "bg-orange-50 text-orange-700 border-orange-200",
  REVISION_REQUESTED: "bg-orange-50 text-orange-700 border-orange-200",
  REVISED_PROPOSAL_SUBMITTED: "bg-purple-50 text-purple-700 border-purple-200",
  UNDER_STAGE_2_REVIEW: "bg-indigo-50 text-indigo-700 border-indigo-200",
  FINAL_ACCEPTED: "bg-green-50 text-green-700 border-green-200",
  FINAL_REJECTED: "bg-red-50 text-red-700 border-red-200",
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
] as const;

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

function formatMoney(value?: string | number | null) {
  if (value == null || value === "") return "—";
  return `BDT ${Number(value).toLocaleString()}`;
}

function getStatusLabel(status: string) {
  return STATUS_LABELS[status] ?? status;
}

export default function AdminProposalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [avgScore, setAvgScore] = useState<number | null>(null);
  const [allReviewers, setAllReviewers] = useState<Reviewer[]>([]);
  const [loading, setLoading] = useState(true);

  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [s1Decision, setS1Decision] = useState("TENTATIVE_ACCEPT");
  const [s1Comments, setS1Comments] = useState("");

  const [finalDecision, setFinalDecision] = useState("ACCEPT");
  const [finalAmount, setFinalAmount] = useState("");
  const [finalRemarks, setFinalRemarks] = useState("");

  const [emailTo, setEmailTo] = useState<"assigned" | "all">("assigned");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [showEmail, setShowEmail] = useState(false);

  const load = async () => {
    setLoading(true);
    setErrMsg("");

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
        setErrMsg(d.error ?? "Failed to load proposal");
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const post = async (url: string, body: object) => {
    setMsg("");
    setErrMsg("");

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const d = await res.json();

    if (res.ok) {
      setMsg(d.message ?? "Done");
      await load();
      return true;
    }

    setErrMsg(d.error ?? "Something went wrong");
    return false;
  };

  const handleAssign = async () => {
    if (selectedIds.length === 0) {
      setErrMsg("Select at least one reviewer.");
      return;
    }

    const ok = await post("/api/admin/assign-reviewer", {
      proposalId: id,
      reviewerIds: selectedIds,
    });

    if (ok) setSelectedIds([]);
  };

  const handleS1Decision = async () => {
    await post("/api/admin/stage1-decision", {
      proposalId: id,
      decision: s1Decision,
      chairComments: s1Comments || undefined,
    });
  };

  const handleMoveToStage2 = async () => {
    await post("/api/admin/stage2-decision", { proposalId: id });
  };

  const handleFinalDecision = async () => {
    await post("/api/admin/final-decision", {
      proposalId: id,
      decision: finalDecision,
      finalGrantAmount: finalAmount ? parseFloat(finalAmount) : undefined,
      finalRemarks: finalRemarks || undefined,
    });
  };

  const handleSendEmail = async () => {
    if (!proposal) return;

    if (!emailSubject.trim() || !emailBody.trim()) {
      setErrMsg("Subject and body are required.");
      return;
    }

    let to: string | string[];

    if (emailTo === "all") {
      to = "all_reviewers";
    } else {
      to = proposal.assignments.map((a) => a.reviewer.user.email);
      if (to.length === 0) {
        setErrMsg("No reviewers assigned yet.");
        return;
      }
    }

    const ok = await post("/api/admin/send-email", {
      to,
      subject: emailSubject,
      body: emailBody,
      proposalId: id,
    });

    if (ok) {
      setShowEmail(false);
      setEmailSubject("");
      setEmailBody("");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this proposal? This cannot be undone.")) return;

    const ok = await post("/api/admin/delete", { proposalId: id });
    if (ok) router.push("/admin/proposals");
  };

  const derived = useMemo(() => {
    if (!proposal) return null;

    const isLocked = [
      "FINAL_ACCEPTED",
      "FINAL_REJECTED",
      "STAGE_1_REJECTED",
    ].includes(proposal.status);

    const assignedIds = proposal.assignments.map((a) => a.reviewerProfileId);

    const canAssignMore =
      !isLocked &&
      ["SUBMITTED", "UNDER_STAGE_1_REVIEW"].includes(proposal.status) &&
      proposal.assignments.length < (proposal.cycle?.maxReviewers ?? 4);

    const availableReviewers = allReviewers.filter(
      (r) => !assignedIds.includes(r.userId) && r.isCurrentlyActive,
    );

    const submittedS1Reviews = proposal.assignments.filter(
      (a) => a.stage1Review?.status === "SUBMITTED",
    );

    const allS1Submitted =
      proposal.assignments.length > 0 &&
      submittedS1Reviews.length === proposal.assignments.length;

    return {
      isLocked,
      assignedIds,
      canAssignMore,
      availableReviewers,
      submittedS1Reviews,
      allS1Submitted,
    };
  }, [proposal, allReviewers]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl p-8">
        <p className="text-sm text-muted-foreground">Loading proposal...</p>
      </main>
    );
  }

  if (!proposal || !derived) {
    return (
      <main className="mx-auto max-w-7xl space-y-4 p-8">
        <p className="text-sm text-red-600">{errMsg || "Proposal not found."}</p>
        <Link href="/admin/proposals" className="text-sm underline">
          ← Back to proposals
        </Link>
      </main>
    );
  }

  const p = proposal;
  const {
    isLocked,
    canAssignMore,
    availableReviewers,
    submittedS1Reviews,
    allS1Submitted,
  } = derived;

  const revisedFiles = p.files.filter((f) =>
    ["REVISED_PROPOSAL", "RESPONSE_TO_REVIEWERS"].includes(f.type),
  );

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/admin/proposals"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
            Back to proposals
          </Link>

          <div>
            <h1 className="text-3xl font-bold tracking-tight">{p.title}</h1>
            <p className="font-mono text-xs text-muted-foreground">
              {p.proposalCode}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <Badge
            variant="outline"
            className={STATUS_CLASSNAMES[p.status] ?? ""}
          >
            {getStatusLabel(p.status)}
          </Badge>

          {!isLocked && (
            <Button
              variant="ghost"
              size="sm"
              className="text-red-600 hover:text-red-700"
              onClick={handleDelete}
            >
              <Trash2 className="mr-2 size-4" />
              Delete Proposal
            </Button>
          )}
        </div>
      </div>

      {msg && (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {msg}
        </div>
      )}

      {errMsg && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errMsg}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Proposal details</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <InfoItem label="PI Name" value={p.piName} />
              <InfoItem label="Department" value={p.piDepartment} />
              <InfoItem label="PI Email" value={p.piEmail} />
              <InfoItem
                label="Fund Requested"
                value={formatMoney(p.fundRequested)}
              />
              <InfoItem label="Grant Cycle" value={p.cycle?.title} />
              <InfoItem
                label="Reviewers"
                value={`${p.assignments.length} / ${p.cycle?.maxReviewers}`}
              />

              {p.coInvestigators?.length > 0 && (
                <div className="sm:col-span-2">
                  <InfoItem
                    label="Co-Investigators"
                    value={p.coInvestigators.join(", ")}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle>Files</CardTitle>
              {p.files.length > 0 && (
                <a
                  href={`/api/proposals/${p.id}/files-zip`}
                  className="text-sm font-medium text-[#061742] underline underline-offset-4 dark:text-blue-300"
                >
                  Download all (ZIP)
                </a>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {p.files.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No files uploaded.
                </p>
              ) : (
                p.files.map((f) => (
                  <div
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <FileText className="size-4 text-muted-foreground" />
                        <span className="truncate font-medium">{f.name}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {f.type.replace(/_/g, " ")} • {Math.ceil(f.size / 1024)} KB
                      </p>
                    </div>

                    <a
                      href={`/api/files/${f.id}`}
                      target="_blank"
                      className="text-sm font-medium text-blue-600 underline underline-offset-4"
                    >
                      Download
                    </a>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>Reviewer assignments</CardTitle>

              {p.assignments.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowEmail((v) => !v)}
                >
                  <Mail className="mr-2 size-4" />
                  {showEmail ? "Hide email panel" : "Email reviewers"}
                </Button>
              )}
            </CardHeader>

            <CardContent className="space-y-4">
              {p.assignments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No reviewers assigned yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {p.assignments.map((a) => (
                    <div key={a.id} className="rounded-lg border p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{a.reviewer.user.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {a.reviewer.user.email}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {a.stage1Review ? (
                            <Badge
                              variant="outline"
                              className={
                                a.stage1Review.status === "SUBMITTED"
                                  ? "border-green-200 bg-green-50 text-green-700"
                                  : "border-yellow-200 bg-yellow-50 text-yellow-700"
                              }
                            >
                              S1: {a.stage1Review.status}
                              {a.stage1Review.totalScore != null
                                ? ` · ${a.stage1Review.totalScore}/100`
                                : ""}
                            </Badge>
                          ) : (
                            <Badge variant="outline">S1: Not started</Badge>
                          )}

                          {a.stage2Review && (
                            <Badge
                              variant="outline"
                              className={
                                a.stage2Review.status === "SUBMITTED"
                                  ? "border-green-200 bg-green-50 text-green-700"
                                  : "border-yellow-200 bg-yellow-50 text-yellow-700"
                              }
                            >
                              S2: {a.stage2Review.status}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {canAssignMore && availableReviewers.length > 0 && (
                <div className="space-y-3 rounded-lg border border-dashed p-4">
                  <div className="flex items-center gap-2">
                    <Users className="size-4 text-muted-foreground" />
                    <p className="font-medium">
                      Add reviewers
                    </p>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    You can add up to{" "}
                    {p.cycle.maxReviewers - p.assignments.length} more reviewer
                    {p.cycle.maxReviewers - p.assignments.length === 1 ? "" : "s"}.
                  </p>

                  <div className="space-y-2">
                    {availableReviewers.map((r) => (
                      <label
                        key={r.userId}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                          selectedIds.includes(r.userId)
                            ? "border-blue-300 bg-blue-50"
                            : "hover:bg-muted/30"
                        }`}
                      >
                        <Checkbox
                          checked={selectedIds.includes(r.userId)}
                          onCheckedChange={(checked) => {
                            setSelectedIds((prev) =>
                              checked
                                ? [...prev, r.userId]
                                : prev.filter((x) => x !== r.userId),
                            );
                          }}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{r.name}</span>
                            {r.department && (
                              <span className="text-xs text-muted-foreground">
                                {r.department}
                              </span>
                            )}
                          </div>

                          {r.expertise.length > 0 && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {r.expertise.join(", ")}
                            </p>
                          )}
                        </div>

                        <div className="text-right text-xs text-muted-foreground">
                          <div>{r.workload.totalAssigned} assigned</div>
                          <div>
                            {r.workload.availableSlots <= 0
                              ? "FULL"
                              : `${r.workload.availableSlots} slots left`}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>

                  <Button
                    onClick={handleAssign}
                    disabled={selectedIds.length === 0}
                  >
                    Assign selected ({selectedIds.length})
                  </Button>
                </div>
              )}

              {canAssignMore && availableReviewers.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No active reviewers available.{" "}
                  <Link href="/admin/reviewers" className="underline">
                    Manage reviewers
                  </Link>
                </p>
              )}

              {showEmail && p.assignments.length > 0 && (
                <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/50 p-4">
                  <p className="font-medium">Send email</p>

                  <div className="flex flex-wrap gap-6 text-sm">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="emailTo"
                        checked={emailTo === "assigned"}
                        onChange={() => setEmailTo("assigned")}
                      />
                      Assigned reviewers only
                    </label>

                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="emailTo"
                        checked={emailTo === "all"}
                        onChange={() => setEmailTo("all")}
                      />
                      All active reviewers
                    </label>
                  </div>

                  <Input
                    placeholder="Subject"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                  />

                  <textarea
                    placeholder={`Hi,\n\nYou have been assigned to review proposal "${p.title}".\n\nPlease log in to the CTRG portal to complete your review.\n\nRegards,\nSRC Chair`}
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    rows={6}
                    className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
                  />

                  <div className="flex gap-2">
                    <Button onClick={handleSendEmail}>Send</Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowEmail(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {p.assignments.some((a) => a.stage1Review) && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle>Stage 1 reviews</CardTitle>

                {avgScore != null && (
                  <Badge
                    variant="outline"
                    className={
                      avgScore >= (p.cycle?.acceptanceThreshold ?? 70)
                        ? "border-green-200 bg-green-50 text-green-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }
                  >
                    Avg: {avgScore.toFixed(1)}/100 · Threshold:{" "}
                    {p.cycle?.acceptanceThreshold}%
                  </Badge>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                {p.assignments
                  .filter((a) => a.stage1Review)
                  .map((a) => {
                    const r = a.stage1Review!;
                    return (
                      <div key={a.id} className="rounded-lg border p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium">{a.reviewer.user.name}</p>
                          <Badge
                            variant="outline"
                            className={
                              r.status === "SUBMITTED"
                                ? "border-green-200 bg-green-50 text-green-700"
                                : "border-yellow-200 bg-yellow-50 text-yellow-700"
                            }
                          >
                            {r.status}
                            {r.submittedAt
                              ? ` · ${formatDate(r.submittedAt)}`
                              : ""}
                          </Badge>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                          {SCORE_CRITERIA.map(({ key, label, max }) => (
                            <div
                              key={key}
                              className="rounded-md border bg-muted/20 px-3 py-2 text-sm"
                            >
                              <p className="text-xs text-muted-foreground">
                                {label}
                              </p>
                              <p className="mt-1 font-semibold">
                                {(r as unknown as Record<string, number | null>)[key] ?? 0}/{max}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 text-sm font-medium">
                          Total: {r.totalScore ?? 0}/100
                        </div>

                        {r.comments && (
                          <div className="mt-3 rounded-md border bg-background p-3 text-sm">
                            <p className="mb-1 text-xs font-medium text-muted-foreground">
                              Narrative comments
                            </p>
                            <p className="whitespace-pre-wrap">{r.comments}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </CardContent>
            </Card>
          )}

          {p.assignments.some((a) => a.stage2Review) && (
            <Card>
              <CardHeader>
                <CardTitle>Stage 2 reviews</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                {p.assignments
                  .filter((a) => a.stage2Review)
                  .map((a) => {
                    const r = a.stage2Review!;
                    return (
                      <div key={a.id} className="rounded-lg border p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium">{a.reviewer.user.name}</p>
                          <Badge
                            variant="outline"
                            className={
                              r.status === "SUBMITTED"
                                ? "border-green-200 bg-green-50 text-green-700"
                                : "border-yellow-200 bg-yellow-50 text-yellow-700"
                            }
                          >
                            {r.status}
                          </Badge>
                        </div>

                        {r.concernsAddressed && (
                          <p className="mt-3">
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
                            <span className="font-medium">Revised score: </span>
                            {r.revisedScore}/100
                          </p>
                        )}

                        {r.comments && (
                          <div className="mt-3 rounded-md border bg-background p-3">
                            <p className="mb-1 text-xs font-medium text-muted-foreground">
                              Comments
                            </p>
                            <p className="whitespace-pre-wrap">{r.comments}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Workflow status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <StatusRow
                icon={<Clock3 className="size-4" />}
                label="Stage 1 reviews submitted"
                value={`${submittedS1Reviews.length}/${p.assignments.length}`}
              />
              <StatusRow
                icon={<CheckCircle2 className="size-4" />}
                label="Stage 1 decision"
                value={p.stage1Decision ? p.stage1Decision.replace(/_/g, " ") : "Pending"}
              />
              <StatusRow
                icon={<AlertTriangle className="size-4" />}
                label="Revision deadline"
                value={formatDate(p.revisionDeadline)}
              />
              <StatusRow
                icon={<CheckCircle2 className="size-4" />}
                label="Final decision"
                value={p.finalDecision ?? "Pending"}
              />
            </CardContent>
          </Card>

          {p.status === "UNDER_STAGE_1_REVIEW" && !p.stage1Decision && (
            <Card className="border-blue-200">
              <CardHeader>
                <CardTitle>Stage 1 decision</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!allS1Submitted && (
                  <div className="rounded-md border border-yellow-200 bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
                    {submittedS1Reviews.length}/{p.assignments.length} reviews submitted.
                    You can still decide before all reviews are in.
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-sm font-medium">Decision</label>
                  <select
                    value={s1Decision}
                    onChange={(e) => setS1Decision(e.target.value)}
                    className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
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

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Chair comments
                  </label>
                  <textarea
                    value={s1Comments}
                    onChange={(e) => setS1Comments(e.target.value)}
                    rows={4}
                    className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
                    placeholder="Optional notes for the stored decision"
                  />
                </div>

                <Button onClick={handleS1Decision}>
                  Submit Stage 1 decision
                </Button>
              </CardContent>
            </Card>
          )}

          {p.stage1Decision && (
            <Card>
              <CardHeader>
                <CardTitle>Stage 1 decision result</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <InfoLine
                  label="Decision"
                  value={p.stage1Decision.replace(/_/g, " ")}
                />
                <InfoLine
                  label="Date"
                  value={formatDate(p.stage1DecisionDate)}
                />
                {p.chairRemarks && (
                  <InfoLine label="Chair comments" value={p.chairRemarks} />
                )}
              </CardContent>
            </Card>
          )}

          {/* {p.status === "TENTATIVELY_ACCEPTED" && ( */}
          {p.status === "REVISION_REQUESTED" && (
            <Card className="border-orange-200 bg-orange-50/40">
              <CardHeader>
                <CardTitle>Request revision from PI</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-muted-foreground">
                  This will formally request a revision and start the revision
                  countdown window of {p.cycle?.revisionWindowDays ?? 7} days.
                </p>

                <Button
                  className="bg-orange-600 hover:bg-orange-700"
                  onClick={() =>
                    post("/api/admin/request-revision", { proposalId: id })
                  }
                >
                  Request revision
                </Button>
              </CardContent>
            </Card>
          )}

          {p.revisionDeadline && (
            <Card>
              <CardHeader>
                <CardTitle>Revision details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-medium">Deadline:</span>
                  <span>{formatDate(p.revisionDeadline)}</span>
                  {new Date() > new Date(p.revisionDeadline) &&
                    !p.revisionSubmittedAt && (
                      <Badge
                        variant="outline"
                        className="border-red-200 bg-red-50 text-red-700"
                      >
                        Overdue
                      </Badge>
                    )}
                </div>

                {p.revisionSubmittedAt && (
                  <InfoLine
                    label="Submitted At"
                    value={formatDate(p.revisionSubmittedAt)}
                  />
                )}

                {revisedFiles.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-md border p-3"
                  >
                    <div>
                      <p className="font-medium">{f.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {f.type.replace(/_/g, " ")}
                      </p>
                    </div>

                    <a
                      href={`/api/files/${f.id}`}
                      target="_blank"
                      className="text-sm font-medium text-blue-600 underline"
                    >
                      Download
                    </a>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {p.status === "REVISED_PROPOSAL_SUBMITTED" && (
            <Card className="border-purple-200 bg-purple-50/40">
              <CardHeader>
                <CardTitle>Start Stage 2 review</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-muted-foreground">
                  The PI has submitted the revision. Move to Stage 2 so reviewers
                  can evaluate the revised submission.
                </p>

                <Button onClick={handleMoveToStage2}>
                  Start Stage 2 review
                </Button>
              </CardContent>
            </Card>
          )}

          {["UNDER_STAGE_2_REVIEW", "ACCEPTED__NO_CORRECTIONS"].includes(
            p.status,
          ) &&
            !p.finalDecision && (
              <Card className="border-green-200">
                <CardHeader>
                  <CardTitle>Final decision</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Decision</label>
                    <select
                      value={finalDecision}
                      onChange={(e) => setFinalDecision(e.target.value)}
                      className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                    >
                      <option value="ACCEPT">Final Accept</option>
                      <option value="REJECT">Final Reject</option>
                    </select>
                  </div>

                  {finalDecision === "ACCEPT" && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Approved Grant Amount (BDT)
                      </label>
                      <Input
                        type="number"
                        value={finalAmount}
                        onChange={(e) => setFinalAmount(e.target.value)}
                        placeholder="e.g. 150000"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Final remarks</label>
                    <textarea
                      value={finalRemarks}
                      onChange={(e) => setFinalRemarks(e.target.value)}
                      rows={4}
                      className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
                    />
                  </div>

                  <Button onClick={handleFinalDecision}>
                    Submit final decision
                  </Button>
                </CardContent>
              </Card>
            )}

          {p.finalDecision && (
            <Card
              className={
                p.finalDecision === "ACCEPT"
                  ? "border-green-200 bg-green-50/40"
                  : "border-red-200 bg-red-50/40"
              }
            >
              <CardHeader>
                <CardTitle>
                  Final decision:{" "}
                  {p.finalDecision === "ACCEPT" ? "Accepted" : "Rejected"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {p.finalGrantAmount && (
                  <InfoLine
                    label="Approved Amount"
                    value={formatMoney(p.finalGrantAmount)}
                  />
                )}
                {p.finalRemarks && (
                  <InfoLine label="Remarks" value={p.finalRemarks} />
                )}
                <InfoLine
                  label="Date"
                  value={formatDate(p.finalDecisionDate)}
                />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </main>
  );
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-sm">{value || "—"}</p>
    </div>
  );
}

function InfoLine({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <p>
      <span className="font-medium">{label}: </span>
      {value || "—"}
    </p>
  );
}

function StatusRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}