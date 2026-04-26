"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  Layers3,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";

type Assignment = {
  id: string;
  proposal?: {
    id: string;
    title: string;
    status: string;
    piName?: string | null;
    piDepartment?: string | null;
    cycle?: { title?: string | null } | null;
  } | null;
  stage1Review?: {
    status: string;
    totalScore?: number | null;
    submittedAt?: string | null;
  } | null;
  stage2Review?: {
    status: string;
    submittedAt?: string | null;
  } | null;
};

type ReviewerDashboardData = {
  summary?: {
    total?: number;
    stage1Pending?: number;
    stage1Submitted?: number;
    stage2Pending?: number;
    stage2Submitted?: number;
    allCycles?: {
      totalSubmitted?: number;
      totalMissed?: number;
    };
  };
  assignments?: Assignment[];
};

const STATUS_STYLES: Record<string, string> = {
  SUBMITTED: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  UNDER_STAGE_1_REVIEW:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  STAGE_1_REJECTED:
    "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  ACCEPTED__NO_CORRECTIONS:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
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

type CardTone = "navy" | "orange" | "green" | "purple";

const CARD_STYLES: Record<CardTone, { border: string; icon: string }> = {
  navy: { border: "border-l-[#061742]", icon: "text-[#061742]" },
  orange: { border: "border-l-yellow-500", icon: "text-yellow-600" },
  green: { border: "border-l-green-600", icon: "text-green-700" },
  purple: { border: "border-l-purple-600", icon: "text-purple-700" },
};

function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  tone,
}: {
  title: string;
  value: number;
  sub?: string;
  icon: React.ElementType;
  tone: CardTone;
}) {
  const style = CARD_STYLES[tone];
  return (
    <div
      className={`bg-card relative overflow-hidden rounded-xl border border-l-4 p-6 shadow-sm ${style.border}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-muted-foreground text-sm font-medium">{title}</p>
          <p className="mt-2 text-4xl font-bold text-[#061742] dark:text-white">
            {value}
          </p>
          {sub && <p className="text-muted-foreground mt-1 text-xs">{sub}</p>}
        </div>
        <div className="dark:bg-background rounded-lg border bg-white p-3 shadow-sm">
          <Icon className={`size-5 ${style.icon}`} />
        </div>
      </div>
    </div>
  );
}

export default function ReviewerDashboardPage() {
  const [data, setData] = useState<ReviewerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reviewer/assignments")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const assignments = data?.assignments ?? [];

  const stats = useMemo(() => {
    return {
      assigned: data?.summary?.total ?? assignments.length,
      pendingReviews:
        (data?.summary?.stage1Pending ?? 0) +
        (data?.summary?.stage2Pending ?? 0),
      submittedReviews:
        (data?.summary?.stage1Submitted ?? 0) +
        (data?.summary?.stage2Submitted ?? 0),
      allCyclesSubmitted: data?.summary?.allCycles?.totalSubmitted ?? 0,
      allCyclesMissed: data?.summary?.allCycles?.totalMissed ?? 0,
    };
  }, [data, assignments]);

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
          Reviewer Dashboard
        </h1>
        <p className="text-muted-foreground text-sm">
          View your assigned proposals and submit pending reviews.
        </p>
      </section>

      {loading ? (
        <div className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm shadow-sm">
          Loading dashboard...
        </div>
      ) : (
        <>
          {/* 4 stat cards */}
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Assigned Proposals"
              value={stats.assigned}
              icon={ClipboardList}
              tone="navy"
            />
            <StatCard
              title="Pending Reviews"
              value={stats.pendingReviews}
              sub="Stage 1 + Stage 2 combined"
              icon={Clock3}
              tone="orange"
            />
            <StatCard
              title="Submitted Reviews"
              value={stats.submittedReviews}
              sub="Current cycle"
              icon={CheckCircle2}
              tone="green"
            />
            <StatCard
              title="All Cycles"
              value={stats.allCyclesSubmitted}
              sub={
                stats.allCyclesMissed > 0
                  ? `${stats.allCyclesMissed} missed`
                  : "No missed reviews"
              }
              icon={stats.allCyclesMissed > 0 ? AlertTriangle : Layers3}
              tone={stats.allCyclesMissed > 0 ? "orange" : "purple"}
            />
          </section>

          {/* Assignment table */}
          <section className="bg-card rounded-xl border shadow-sm">
            <div className="border-b px-6 py-5">
              <h2 className="text-foreground text-lg font-semibold">
                My Assignments
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Open a review task, continue a draft, or check completed work.
              </p>
            </div>

            {assignments.length === 0 ? (
              <div className="text-muted-foreground p-10 text-center text-sm">
                No assignments yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-sm">
                  <thead className="bg-muted/50">
                    <tr className="border-b">
                      {[
                        "Proposal",
                        "Cycle / PI",
                        "Proposal Status",
                        "Stage 1",
                        "Stage 2",
                        "Action",
                      ].map((h) => (
                        <th
                          key={h}
                          className="text-foreground px-4 py-4 text-left text-sm font-semibold"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.map((a) => {
                      const stage1Open =
                        !a.stage1Review ||
                        a.stage1Review.status !== "SUBMITTED";
                      const stage2Open =
                        !!a.stage2Review &&
                        a.stage2Review.status !== "SUBMITTED";

                      return (
                        <tr
                          key={a.id}
                          className="hover:bg-accent/30 border-b transition-colors"
                        >
                          <td className="px-4 py-4">
                            <div className="flex items-start gap-3">
                              <div className="bg-background rounded-md border p-2">
                                <FileText className="text-muted-foreground size-4" />
                              </div>
                              <div>
                                <div className="text-foreground font-medium">
                                  {a.proposal?.title ?? "—"}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="text-muted-foreground px-4 py-4 text-sm">
                            <div>{a.proposal?.cycle?.title ?? "—"}</div>
                            <div className="text-xs">
                              {a.proposal?.piName ?? ""}
                              {a.proposal?.piDepartment
                                ? ` · ${a.proposal.piDepartment}`
                                : ""}
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            {a.proposal?.status ? (
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                  STATUS_STYLES[a.proposal.status] ??
                                  "bg-secondary text-secondary-foreground"
                                }`}
                              >
                                {getStatusLabel(a.proposal.status)}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>

                          <td className="px-4 py-4 text-sm">
                            {a.stage1Review ? (
                              <span
                                className={
                                  a.stage1Review.status === "SUBMITTED"
                                    ? "text-green-600 dark:text-green-400"
                                    : a.stage1Review.status === "LATE"
                                      ? "text-red-600 dark:text-red-400"
                                      : "text-amber-600 dark:text-amber-400"
                                }
                              >
                                {a.stage1Review.status === "SUBMITTED"
                                  ? `Submitted (${a.stage1Review.totalScore ?? 0}/100)`
                                  : a.stage1Review.status === "LATE"
                                    ? "Missed"
                                    : "Pending"}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">
                                Pending
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-4 text-sm">
                            {a.stage2Review ? (
                              <span
                                className={
                                  a.stage2Review.status === "SUBMITTED"
                                    ? "text-green-600 dark:text-green-400"
                                    : "text-amber-600 dark:text-amber-400"
                                }
                              >
                                {a.stage2Review.status === "SUBMITTED"
                                  ? "Submitted"
                                  : "Pending"}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">N/A</span>
                            )}
                          </td>

                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              {stage1Open &&
                                a.proposal?.status ===
                                  "UNDER_STAGE_1_REVIEW" && (
                                  <Link
                                    href={`/reviewer/review/${a.id}/stage1`}
                                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium shadow-sm transition"
                                  >
                                    Stage 1
                                    <ArrowRight className="size-3" />
                                  </Link>
                                )}
                              {stage2Open && (
                                <Link
                                  href={`/reviewer/review/${a.id}/stage2`}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300"
                                >
                                  Stage 2
                                  <ArrowRight className="size-3" />
                                </Link>
                              )}
                              {!stage1Open && !stage2Open && (
                                <span className="text-muted-foreground text-xs">
                                  Done
                                </span>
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

// "use client";

// import { useEffect, useMemo, useState } from "react";
// import Link from "next/link";
// import {
//   CheckCircle2,
//   ClipboardList,
//   Clock3,
//   FileText,
//   Layers3,
//   ArrowRight,
// } from "lucide-react";

// type Assignment = {
//   id: string;
//   proposal?: {
//     id: string;
//     title: string;
//     status: string;
//     piName?: string | null;
//     piDepartment?: string | null;
//     cycle?: {
//       title?: string | null;
//     } | null;
//   } | null;
//   stage1Review?: {
//     status: string;
//     totalScore?: number | null;
//     submittedAt?: string | null;
//   } | null;
//   stage2Review?: {
//     status: string;
//     submittedAt?: string | null;
//   } | null;
// };

// type ReviewerDashboardData = {
//   summary?: {
//     total?: number;
//     stage1Pending?: number;
//     stage1Submitted?: number;
//     stage2Pending?: number;
//     stage2Submitted?: number;
//   };
//   assignments?: Assignment[];
// };

// const STATUS_STYLES: Record<string, string> = {
//   SUBMITTED: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
//   UNDER_STAGE_1_REVIEW:
//     "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
//   STAGE_1_REJECTED:
//     "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
//   ACCEPTED__NO_CORRECTIONS:
//     "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
//   TENTATIVELY_ACCEPTED:
//     "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
//   REVISION_REQUESTED:
//     "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
//   REVISED_PROPOSAL_SUBMITTED:
//     "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300",
//   UNDER_STAGE_2_REVIEW:
//     "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
//   FINAL_ACCEPTED:
//     "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300",
//   FINAL_REJECTED:
//     "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
// };

// function getStatusLabel(status: string) {
//   return status.replace(/__/g, " / ").replace(/_/g, " ");
// }

// type CardTone = "navy" | "orange" | "green" | "purple";

// const CARD_STYLES: Record<
//   CardTone,
//   { border: string; tint: string; icon: string }
// > = {
//   navy: {
//     border: "border-l-[#061742]",
//     tint: "bg-[#061742]/[0.05]",
//     icon: "text-[#061742]",
//   },
//   orange: {
//     border: "border-l-yellow-500",
//     tint: "bg-yellow-500/[0.08]",
//     icon: "text-yellow-600",
//   },
//   green: {
//     border: "border-l-green-600",
//     tint: "bg-green-600/[0.08]",
//     icon: "text-green-700",
//   },
//   purple: {
//     border: "border-l-purple-600",
//     tint: "bg-purple-600/[0.08]",
//     icon: "text-purple-700",
//   },
// };

// export default function ReviewerDashboardPage() {
//   const [data, setData] = useState<ReviewerDashboardData | null>(null);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     fetch("/api/reviewer/assignments")
//       .then((r) => r.json())
//       .then(setData)
//       .finally(() => setLoading(false));
//   }, []);

//   const assignments = data?.assignments ?? [];

//   const stats = useMemo(() => {
//     return {
//       total: data?.summary?.total ?? assignments.length,
//       stage1Pending: data?.summary?.stage1Pending ?? 0,
//       stage1Submitted: data?.summary?.stage1Submitted ?? 0,
//       stage2Pending:
//         data?.summary?.stage2Pending ??
//         assignments.filter(
//           (a) => a.stage2Review && a.stage2Review.status !== "SUBMITTED",
//         ).length,
//       stage2Submitted: data?.summary?.stage2Submitted ?? 0,
//     };
//   }, [data, assignments]);

//   return (
//     <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
//       <section className="space-y-2">
//         <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
//           Reviewer Dashboard
//         </h1>
//         <p className="text-sm text-muted-foreground">
//           View your assigned proposals and continue pending review tasks.
//         </p>
//       </section>

//       {loading ? (
//         <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
//           Loading dashboard...
//         </div>
//       ) : (
//         <>
//           <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
//             <StatCard
//               title="Total assigned"
//               value={stats.total}
//               tone="navy"
//               icon={ClipboardList}
//             />
//             <StatCard
//               title="Stage 1 pending"
//               value={stats.stage1Pending}
//               tone="orange"
//               icon={Clock3}
//             />
//             <StatCard
//               title="Stage 1 submitted"
//               value={stats.stage1Submitted}
//               tone="green"
//               icon={CheckCircle2}
//             />
//             <StatCard
//               title="Stage 2 pending"
//               value={stats.stage2Pending}
//               tone="purple"
//               icon={Layers3}
//             />
//           </section>

//           <section className="rounded-xl border bg-card shadow-sm">
//             <div className="border-b px-6 py-5">
//               <h2 className="text-lg font-semibold text-foreground">
//                 My Assignments
//               </h2>
//               <p className="mt-1 text-sm text-muted-foreground">
//                 Open a review task, continue a draft, or check completed work.
//               </p>
//             </div>

//             {assignments.length === 0 ? (
//               <div className="p-10 text-center text-sm text-muted-foreground">
//                 No assignments yet.
//               </div>
//             ) : (
//               <div className="overflow-x-auto">
//                 <table className="w-full min-w-[1100px] text-sm">
//                   <thead className="bg-muted/50">
//                     <tr className="border-b">
//                       {[
//                         "Proposal",
//                         "Cycle / PI",
//                         "Proposal Status",
//                         "Stage 1",
//                         "Stage 2",
//                         "Action",
//                       ].map((h) => (
//                         <th
//                           key={h}
//                           className="px-4 py-4 text-left text-sm font-semibold text-foreground"
//                         >
//                           {h}
//                         </th>
//                       ))}
//                     </tr>
//                   </thead>

//                   <tbody>
//                     {assignments.map((a) => {
//                       const stage1Open =
//                         !a.stage1Review || a.stage1Review.status !== "SUBMITTED";

//                       const stage2Open =
//                         !!a.stage2Review &&
//                         a.stage2Review.status !== "SUBMITTED";

//                       return (
//                         <tr
//                           key={a.id}
//                           className="border-b transition-colors hover:bg-accent/30"
//                         >
//                           <td className="px-4 py-4">
//                             <div className="flex items-start gap-3">
//                               <div className="rounded-md border bg-background p-2">
//                                 <FileText className="size-4 text-muted-foreground" />
//                               </div>
//                               <div>
//                                 <div className="font-medium text-foreground">
//                                   {a.proposal?.title ?? "Untitled Proposal"}
//                                 </div>
//                                 <div className="mt-1 text-xs text-muted-foreground">
//                                   Assignment ID: {a.id}
//                                 </div>
//                               </div>
//                             </div>
//                           </td>

//                           <td className="px-4 py-4">
//                             <div className="text-foreground">
//                               {a.proposal?.cycle?.title ?? "—"}
//                             </div>
//                             <div className="mt-1 text-xs text-muted-foreground">
//                               PI: {a.proposal?.piName ?? "—"}
//                               {a.proposal?.piDepartment
//                                 ? ` • ${a.proposal.piDepartment}`
//                                 : ""}
//                             </div>
//                           </td>

//                           <td className="px-4 py-4">
//                             <span
//                               className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
//                                 STATUS_STYLES[a.proposal?.status ?? ""] ??
//                                 "bg-secondary text-secondary-foreground"
//                               }`}
//                             >
//                               {getStatusLabel(a.proposal?.status ?? "UNKNOWN")}
//                             </span>
//                           </td>

//                           <td className="px-4 py-4">
//                             {a.stage1Review ? (
//                               <div className="space-y-1">
//                                 <span
//                                   className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
//                                     a.stage1Review.status === "SUBMITTED"
//                                       ? "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300"
//                                       : "bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300"
//                                   }`}
//                                 >
//                                   {a.stage1Review.status}
//                                 </span>
//                                 {a.stage1Review.totalScore != null && (
//                                   <div className="text-xs text-muted-foreground">
//                                     Score: {a.stage1Review.totalScore}/100
//                                   </div>
//                                 )}
//                               </div>
//                             ) : (
//                               <span className="text-sm text-muted-foreground">
//                                 Not started
//                               </span>
//                             )}
//                           </td>

//                           <td className="px-4 py-4">
//                             {a.stage2Review ? (
//                               <span
//                                 className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
//                                   a.stage2Review.status === "SUBMITTED"
//                                     ? "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300"
//                                     : "bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300"
//                                 }`}
//                               >
//                                 {a.stage2Review.status}
//                               </span>
//                             ) : (
//                               <span className="text-sm text-muted-foreground">
//                                 Not opened
//                               </span>
//                             )}
//                           </td>

//                           <td className="px-4 py-4">
//                             <div className="flex flex-wrap gap-2">
//                               {stage1Open && (
//                                 <Link
//                                   href={`/reviewer/review/${a.id}/stage1`}
//                                   className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
//                                 >
//                                   {a.stage1Review?.status === "DRAFT"
//                                     ? "Continue Stage 1"
//                                     : "Start Stage 1"}
//                                 </Link>
//                               )}

//                               {stage2Open && (
//                                 <Link
//                                   href={`/reviewer/review/${a.id}/stage2`}
//                                   className="inline-flex items-center justify-center rounded-md border border-border bg-background px-4 py-2 text-xs font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
//                                 >
//                                   {a.stage2Review?.status === "DRAFT"
//                                     ? "Continue Stage 2"
//                                     : "Start Stage 2"}
//                                 </Link>
//                               )}

//                               {!stage1Open && !stage2Open && (
//                                 <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 dark:text-green-300">
//                                   Completed
//                                   <ArrowRight className="size-3" />
//                                 </span>
//                               )}
//                             </div>
//                           </td>
//                         </tr>
//                       );
//                     })}
//                   </tbody>
//                 </table>
//               </div>
//             )}
//           </section>
//         </>
//       )}
//     </main>
//   );
// }

// function StatCard({
//   title,
//   value,
//   tone,
//   icon: Icon,
// }: {
//   title: string;
//   value: number;
//   tone: CardTone;
//   icon: React.ElementType;
// }) {
//   const style = CARD_STYLES[tone];

//   return (
//     <div
//       className={`group relative overflow-hidden rounded-xl border border-l-4 bg-card shadow-sm ${style.border}`}
//     >
//       <div
//         className={`pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100 ${style.tint}`}
//       />
//       <div className="relative flex items-start justify-between gap-4 p-6">
//         <div>
//           <p className="text-sm font-medium text-muted-foreground">{title}</p>
//           <p className="mt-2 text-4xl font-bold text-[#061742] dark:text-white">
//             {value}
//           </p>
//         </div>

//         <div className="rounded-lg border bg-background p-3 shadow-sm">
//           <Icon className={`size-5 ${style.icon}`} />
//         </div>
//       </div>
//     </div>
//   );
// }
