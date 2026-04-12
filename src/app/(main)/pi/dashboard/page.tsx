"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Pencil,
  Send,
} from "lucide-react";

type Proposal = {
  id: string;
  title: string;
  status: string;
  revisionDeadline?: string | null;
  cycle?: {
    title?: string | null;
  } | null;
  updatedAt?: string | null;
  createdAt?: string | null;
};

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

type CardTone = "navy" | "orange" | "green" | "red";

const CARD_STYLES: Record<
  CardTone,
  { border: string; tint: string; icon: string }
> = {
  navy: {
    border: "border-l-[#061742]",
    tint: "bg-[#061742]/[0.05]",
    icon: "text-[#061742]",
  },
  orange: {
    border: "border-l-yellow-500",
    tint: "bg-yellow-500/[0.08]",
    icon: "text-yellow-600",
  },
  green: {
    border: "border-l-green-600",
    tint: "bg-green-600/[0.08]",
    icon: "text-green-700",
  },
  red: {
    border: "border-l-red-600",
    tint: "bg-red-600/[0.08]",
    icon: "text-red-700",
  },
};

export default function PIDashboardPage() {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/pi/proposals")
      .then((r) => r.json())
      .then((d) => setProposals(d.proposals ?? []))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const total = proposals.length;
    const drafts = proposals.filter((p) => p.status === "DRAFT").length;
    const submitted = proposals.filter((p) => p.status === "SUBMITTED").length;
    const revisionsRequested = proposals.filter(
      (p) => p.status === "REVISION_REQUESTED",
    ).length;
    const underReview = proposals.filter((p) =>
      ["UNDER_STAGE_1_REVIEW", "UNDER_STAGE_2_REVIEW"].includes(p.status),
    ).length;
    const finalAccepted = proposals.filter(
      (p) => p.status === "FINAL_ACCEPTED",
    ).length;
    const finalRejected = proposals.filter(
      (p) => p.status === "FINAL_REJECTED",
    ).length;

    return {
      total,
      drafts,
      submitted,
      revisionsRequested,
      underReview,
      finalAccepted,
      finalRejected,
    };
  }, [proposals]);

  const urgentRevisions = useMemo(() => {
    return proposals
      .filter((p) => p.status === "REVISION_REQUESTED" && p.revisionDeadline)
      .map((p) => ({
        ...p,
        daysLeft: getDaysLeft(p.revisionDeadline),
      }))
      .sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999));
  }, [proposals]);

  const recentProposals = useMemo(() => {
    return [...proposals]
      .sort((a, b) => {
        const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
        const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
        return bTime - aTime;
      })
      .slice(0, 8);
  }, [proposals]);

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
            PI Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Track proposal progress, revisions, and final outcomes.
          </p>
        </div>

        <Link
          href="/pi/proposals/new"
          className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
        >
          + New Proposal
        </Link>
      </section>

      {loading ? (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
          Loading dashboard...
        </div>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total proposals"
              value={stats.total}
              tone="navy"
              icon={FileText}
              href="/pi/proposals"
              hint="View all proposals"
            />
            <StatCard
              title="Drafts"
              value={stats.drafts}
              tone="orange"
              icon={Pencil}
              href="/pi/proposals"
              hint="Continue unfinished work"
            />
            <StatCard
              title="Submitted"
              value={stats.submitted}
              tone="green"
              icon={Send}
              href="/pi/proposals"
              hint="Track submitted proposals"
            />
            <StatCard
              title="Revision requested"
              value={stats.revisionsRequested}
              tone="red"
              icon={AlertTriangle}
              href="/pi/proposals"
              hint="Action may be required"
            />
          </section>

          <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-xl border bg-card p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-foreground">
                Notifications
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Important updates that may need your attention.
              </p>

              <div className="mt-4 space-y-3">
                {urgentRevisions.length === 0 ? (
                  <div className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                    No urgent revision deadlines right now.
                  </div>
                ) : (
                  urgentRevisions.slice(0, 3).map((p) => (
                    <div
                      key={p.id}
                      className="rounded-lg border border-orange-200 bg-orange-50/60 p-4 dark:border-orange-500/20 dark:bg-orange-500/10"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-foreground">{p.title}</p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {p.cycle?.title || "No cycle assigned"}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            (p.daysLeft ?? 99) <= 2
                              ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                              : "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300"
                          }`}
                        >
                          {p.daysLeft != null
                            ? `${p.daysLeft} day(s) left`
                            : "Deadline set"}
                        </span>
                      </div>

                      <div className="mt-3">
                        <Link
                          href={`/pi/proposals/${p.id}/revise`}
                          className="inline-flex items-center gap-2 text-sm font-medium text-orange-700 underline underline-offset-4 dark:text-orange-300"
                        >
                          Submit revision
                          <ArrowRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border bg-card p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-foreground">
                Status summary
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Snapshot of your current proposal outcomes.
              </p>

              <div className="mt-4 space-y-3">
                <SummaryRow label="Under review" value={stats.underReview} />
                <SummaryRow
                  label="Final accepted"
                  value={stats.finalAccepted}
                  success
                />
                <SummaryRow
                  label="Final rejected"
                  value={stats.finalRejected}
                  danger
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Recent proposals
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your most recent submissions and updates.
                </p>
              </div>

              <Link
                href="/pi/proposals"
                className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
              >
                View all
                <ArrowRight className="size-4" />
              </Link>
            </div>

            {recentProposals.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                No proposals yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-sm">
                  <thead className="bg-muted/50">
                    <tr className="border-b">
                      {["Title", "Cycle", "Status", "Updated", "Action"].map(
                        (h) => (
                          <th
                            key={h}
                            className="px-4 py-4 text-left text-sm font-semibold text-foreground"
                          >
                            {h}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>

                  <tbody>
                    {recentProposals.map((p) => {
                      const daysLeft = getDaysLeft(p.revisionDeadline);

                      return (
                        <tr
                          key={p.id}
                          className="border-b transition-colors hover:bg-accent/30"
                        >
                          <td className="px-4 py-4">
                            <div className="font-medium text-foreground">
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

                          <td className="px-4 py-4 text-sm text-muted-foreground">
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

                          <td className="px-4 py-4 text-sm text-muted-foreground">
                            {formatDate(p.updatedAt || p.createdAt)}
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex gap-2">
                              <Link
                                href={`/pi/proposals/${p.id}`}
                                className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
                              >
                                View Details
                              </Link>

                              {p.status === "REVISION_REQUESTED" && (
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
          </section>
        </>
      )}
    </main>
  );
}

function StatCard({
  title,
  value,
  tone,
  icon: Icon,
  href,
  hint,
}: {
  title: string;
  value: number;
  tone: CardTone;
  icon: React.ElementType;
  href: string;
  hint: string;
}) {
  const style = CARD_STYLES[tone];

  return (
    <Link
      href={href}
      className={`group relative overflow-hidden rounded-xl border border-l-4 bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${style.border}`}
    >
      <div
        className={`pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100 ${style.tint}`}
      />
      <div className="relative flex items-start justify-between gap-4 p-6">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="mt-2 text-4xl font-bold text-[#061742] dark:text-white">
            {value}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
        </div>

        <div className="rounded-lg border bg-background p-3 shadow-sm">
          <Icon className={`size-5 ${style.icon}`} />
        </div>
      </div>
    </Link>
  );
}

function SummaryRow({
  label,
  value,
  success = false,
  danger = false,
}: {
  label: string;
  value: number;
  success?: boolean;
  danger?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={`font-semibold ${
          success
            ? "text-green-700 dark:text-green-300"
            : danger
              ? "text-red-700 dark:text-red-300"
              : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}