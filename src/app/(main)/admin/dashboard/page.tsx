"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  BarChart3,
  CalendarRange,
  CheckCircle2,
  Clock3,
  FileText,
  Layers3,
  MailPlus,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type DashboardData = {
  activeCycle: { id: string; title: string } | null;
  proposals: {
    total: number;
    drafts: number;
    submitted: number;
    underStage1: number;
    stage1Rejected: number;
    acceptedNoCorrections: number;
    revisionRequested: number;
    revisedSubmitted: number;
    underStage2: number;
    finalAccepted: number;
    finalRejected: number;
  };
  pendingReviews: number;
  proposalsAwaitingDecision: number;
  tentativeAwaitingRevision: number;
  overdueRevisions: number;
};

const STATUS_BREAKDOWN = [
  { key: "submitted", label: "Submitted", href: "?status=SUBMITTED" },
  {
    key: "underStage1",
    label: "Under Stage 1 Review",
    href: "?status=UNDER_STAGE_1_REVIEW",
  },
  {
    key: "stage1Rejected",
    label: "Stage 1 Rejected",
    href: "?status=STAGE_1_REJECTED",
  },
  {
    key: "acceptedNoCorrections",
    label: "Accepted (No Corrections)",
    href: "?status=ACCEPTED__NO_CORRECTIONS",
  },
  {
    key: "revisionRequested",
    label: "Revision Requested",
    href: "?status=REVISION_REQUESTED",
  },
  {
    key: "revisedSubmitted",
    label: "Revised Proposal Submitted",
    href: "?status=REVISED_PROPOSAL_SUBMITTED",
  },
  {
    key: "underStage2",
    label: "Under Stage 2 Review",
    href: "?status=UNDER_STAGE_2_REVIEW",
  },
  {
    key: "finalAccepted",
    label: "Final Accepted",
    href: "?status=FINAL_ACCEPTED",
  },
  {
    key: "finalRejected",
    label: "Final Rejected",
    href: "?status=FINAL_REJECTED",
  },
] as const;

type CardTone = "navy" | "orange" | "purple" | "red" | "green";

const CARD_STYLES: Record<CardTone, { border: string; icon: string }> = {
  navy: { border: "border-l-[#061742]", icon: "text-[#061742]" },
  orange: { border: "border-l-yellow-500", icon: "text-yellow-600" },
  purple: { border: "border-l-purple-600", icon: "text-purple-700" },
  red: { border: "border-l-red-600", icon: "text-red-700" },
  green: { border: "border-l-green-600", icon: "text-green-700" },
};

function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  href,
  tone,
}: {
  title: string;
  value: number;
  sub?: string;
  icon: React.ElementType;
  href: string;
  tone: CardTone;
}) {
  const style = CARD_STYLES[tone];
  return (
    <Link href={href}>
      <Card
        className={`group relative overflow-hidden border-l-4 transition hover:-translate-y-0.5 hover:shadow-md ${style.border}`}
      >
        <CardContent className="flex items-start justify-between p-6">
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
        </CardContent>
      </Card>
    </Link>
  );
}

function SummaryRow({
  label,
  value,
  href,
  danger,
  success,
}: {
  label: string;
  value: number;
  href?: string;
  danger?: boolean;
  success?: boolean;
}) {
  const content = (
    <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={
          danger
            ? "font-semibold text-red-600"
            : success
              ? "font-semibold text-green-600"
              : "font-semibold"
        }
      >
        {value}
      </span>
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {content}
    </Link>
  ) : (
    content
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
          SRC Chair Dashboard
        </h1>
        <p className="text-muted-foreground text-sm">
          {loading
            ? "Loading…"
            : data?.activeCycle
              ? `Active cycle: ${data.activeCycle.title}`
              : "No active grant cycle."}
        </p>
      </section>

      {/* No active cycle banner */}
      {!loading && !data?.activeCycle && (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-10 text-center shadow-sm dark:border-amber-500/30 dark:bg-amber-500/10">
          <CalendarRange className="size-12 text-amber-500" />
          <h2 className="text-xl font-semibold text-amber-800 dark:text-amber-300">
            No Active Grant Cycle
          </h2>
          <p className="max-w-md text-sm text-amber-700 dark:text-amber-400">
            Create or activate a grant cycle to start managing proposals,
            reviewers, and invitations. Pages like Proposals, Reviewers, and
            Invite will become available once a cycle is active.
          </p>
          <Link
            href="/admin/grant-cycles"
            className="inline-flex items-center gap-2 rounded-md bg-[#061742] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#0c2160]"
          >
            <CalendarRange className="size-4" />
            Manage Grant Cycles
          </Link>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="space-y-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-16" />
              </CardHeader>
            </Card>
          ))}
        </section>
      )}

      {/* Main stats — only shown when active cycle */}
      {!loading && data?.activeCycle && (
        <>
          {/* 4 top stat cards */}
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Proposals"
              value={data.proposals.total}
              sub={
                data.proposals.drafts > 0
                  ? `${data.proposals.drafts} draft(s)`
                  : undefined
              }
              icon={FileText}
              href="/admin/proposals"
              tone="navy"
            />
            <StatCard
              title="Pending Reviews"
              value={data.pendingReviews}
              icon={Clock3}
              href="/admin/proposals?status=UNDER_STAGE_1_REVIEW"
              tone="orange"
            />
            <StatCard
              title="Awaiting Decision"
              value={data.proposalsAwaitingDecision}
              icon={Layers3}
              href="/admin/proposals?status=UNDER_STAGE_2_REVIEW"
              tone="purple"
            />
            <StatCard
              title="Awaiting Revision"
              value={data.tentativeAwaitingRevision}
              sub={
                data.overdueRevisions > 0
                  ? `${data.overdueRevisions} overdue!`
                  : undefined
              }
              icon={data.overdueRevisions > 0 ? AlertTriangle : CheckCircle2}
              href="/admin/proposals?status=REVISION_REQUESTED"
              tone={data.overdueRevisions > 0 ? "red" : "green"}
            />
          </section>

          <section className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
            {/* Status breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Proposals in Each Status</CardTitle>
                <p className="text-muted-foreground text-sm">
                  All proposals in the active cycle by current status
                </p>
              </CardHeader>
              <CardContent className="space-y-2">
                {STATUS_BREAKDOWN.map(({ key, label, href }) => {
                  const count = data.proposals[
                    key as keyof typeof data.proposals
                  ] as number;
                  const pct =
                    data.proposals.total > 0
                      ? Math.round((count / data.proposals.total) * 100)
                      : 0;
                  return (
                    <Link
                      key={key}
                      href={`/admin/proposals${href}`}
                      className="block"
                    >
                      <div className="hover:bg-accent/30 flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition">
                        <span className="text-muted-foreground w-52 truncate">
                          {label}
                        </span>
                        <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                          <div
                            className="h-full rounded-full bg-[#061742]/30 transition-all dark:bg-white/20"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-foreground w-8 text-right font-semibold">
                          {count}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </CardContent>
            </Card>

            {/* Queue summary + quick actions */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Queue Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <SummaryRow
                    label="Pending Stage 1 reviews"
                    value={data.pendingReviews}
                    href="/admin/proposals?status=UNDER_STAGE_1_REVIEW"
                  />
                  <SummaryRow
                    label="Revision requested"
                    value={data.proposals.revisionRequested}
                    href="/admin/proposals?status=REVISION_REQUESTED"
                  />
                  <SummaryRow
                    label="Overdue revisions"
                    value={data.overdueRevisions}
                    danger
                  />
                  <SummaryRow
                    label="Final accepted"
                    value={data.proposals.finalAccepted}
                    href="/admin/proposals?status=FINAL_ACCEPTED"
                    success
                  />
                  <SummaryRow
                    label="Final rejected"
                    value={data.proposals.finalRejected}
                    href="/admin/proposals?status=FINAL_REJECTED"
                    danger
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  {[
                    {
                      href: "/admin/proposals",
                      label: "Manage Proposals",
                      icon: FileText,
                    },
                    {
                      href: "/admin/reviewers",
                      label: "Manage Reviewers",
                      icon: Users,
                    },
                    {
                      href: "/admin/invite",
                      label: "Invite Reviewer",
                      icon: MailPlus,
                    },
                    {
                      href: "/admin/reports",
                      label: "Reports",
                      icon: BarChart3,
                    },
                    {
                      href: "/admin/grant-cycles",
                      label: "Grant Cycles",
                      icon: CalendarRange,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="hover:bg-accent dark:bg-background inline-flex items-center gap-2 rounded-md border bg-white px-4 py-2 text-sm font-medium shadow-sm transition"
                      >
                        <Icon className="size-4" />
                        {item.label}
                      </Link>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

// "use client";

// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Skeleton } from "@/components/ui/skeleton";
// import {
//   BarChart3,
//   CalendarRange,
//   CheckCircle2,
//   Clock3,
//   FileText,
//   Layers3,
//   MailPlus,
//   Users,
// } from "lucide-react";
// import Link from "next/link";
// import { useEffect, useState } from "react";

// type DashboardData = {
//   proposals: {
//     total: number;
//     drafts: number;
//     submitted: number;
//     underStage1: number;
//     stage1Rejected: number;
//     acceptedNoCorrections: number;
//     revisionRequested: number;
//     revisedSubmitted: number;
//     underStage2: number;
//     finalAccepted: number;
//     finalRejected: number;
//   };
//   pendingStage1Reviews: number;
//   overdueRevisions: number;
//   totalCycles: number;
// };

// const cardStyles = [
//   {
//     tone: "border-l-[#061742]",
//     tint: "bg-[#061742]/[0.05]",
//     icon: "text-[#061742]",
//   },
//   {
//     tone: "border-l-yellow-500",
//     tint: "bg-yellow-500/[0.08]",
//     icon: "text-yellow-600",
//   },
//   {
//     tone: "border-l-green-600",
//     tint: "bg-green-600/[0.08]",
//     icon: "text-green-700",
//   },
//   {
//     tone: "border-l-[#183f78]",
//     tint: "bg-[#183f78]/[0.06]",
//     icon: "text-[#183f78]",
//   },
// ] as const;

// export default function AdminDashboardPage() {
//   const [data, setData] = useState<DashboardData | null>(null);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     fetch("/api/admin/dashboard")
//       .then((r) => r.json())
//       .then((d) => setData(d))
//       .finally(() => setLoading(false));
//   }, []);

//   const quickLinks = [
//     {
//       href: "/admin/proposals",
//       label: "Manage proposals",
//       icon: FileText,
//     },
//     {
//       href: "/admin/reviewers",
//       label: "Manage reviewers",
//       icon: Users,
//     },
//     {
//       href: "/admin/grant-cycles",
//       label: "Grant cycles",
//       icon: CalendarRange,
//     },
//     {
//       href: "/admin/reports",
//       label: "Reports",
//       icon: BarChart3,
//     },
//     {
//       href: "/admin/invite",
//       label: "Invite users",
//       icon: MailPlus,
//     },
//   ];

//   const statCards = data
//     ? [
//         {
//           title: "Total proposals",
//           value: data.proposals.total,
//           icon: FileText,
//           href: "/admin/proposals",
//         },
//         {
//           title: "Under stage 1",
//           value: data.proposals.underStage1,
//           icon: Clock3,
//           href: "/admin/proposals?status=UNDER_STAGE_1_REVIEW",
//         },
//         {
//           title: "Under stage 2",
//           value: data.proposals.underStage2,
//           icon: Layers3,
//           href: "/admin/proposals?status=UNDER_STAGE_2_REVIEW",
//         },
//         {
//           title: "Final accepted",
//           value: data.proposals.finalAccepted,
//           icon: CheckCircle2,
//           href: "/admin/proposals?status=FINAL_ACCEPTED",
//         },
//       ]
//     : [];

//   return (
//     <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
//       <section className="space-y-2">
//         <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
//           SRC Chair Dashboard
//         </h1>
//         <p className="text-muted-foreground">
//           Overview of proposal volume, review progress, and decision pipeline.
//         </p>
//       </section>

//       {loading ? (
//         <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
//           {Array.from({ length: 4 }).map((_, i) => (
//             <Card key={i}>
//               <CardHeader className="space-y-3">
//                 <Skeleton className="h-4 w-28" />
//                 <Skeleton className="h-8 w-16" />
//               </CardHeader>
//             </Card>
//           ))}
//         </section>
//       ) : (
//         <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
//           {statCards.map((card, index) => {
//             const Icon = card.icon;
//             const style = cardStyles[index];

//             return (
//               <Link key={card.title} href={card.href}>
//                 <Card
//                   className={`group relative overflow-hidden border-l-4 transition hover:-translate-y-0.5 hover:shadow-md ${style.tone}`}
//                 >
//                   <div
//                     className={`pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100 ${style.tint}`}
//                   />
//                   <CardContent className="relative flex items-start justify-between p-6">
//                     <div>
//                       <p className="text-muted-foreground text-sm font-medium">
//                         {card.title}
//                       </p>
//                       <p className="mt-2 text-4xl font-bold text-[#061742] dark:text-white">
//                         {card.value}
//                       </p>
//                       {card.title === "Total proposals" &&
//                         data &&
//                         data.proposals.drafts > 0 && (
//                           <p className="text-muted-foreground mt-1 text-xs">
//                             {data.proposals.drafts} draft
//                             {data.proposals.drafts === 1 ? "" : "s"}
//                           </p>
//                         )}
//                     </div>
//                     <div className="rounded-lg border bg-white p-3 shadow-sm dark:bg-background">
//                       <Icon className={`size-5 ${style.icon}`} />
//                     </div>
//                   </CardContent>
//                 </Card>
//               </Link>
//             );
//           })}
//         </section>
//       )}

//       <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
//         <Card>
//           <CardHeader>
//             <CardTitle>Quick actions</CardTitle>
//           </CardHeader>
//           <CardContent className="flex flex-wrap gap-3">
//             {quickLinks.map((item) => {
//               const Icon = item.icon;
//               return (
//                 <Link
//                   key={item.href}
//                   href={item.href}
//                   className="inline-flex items-center gap-2 rounded-md border bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:bg-accent dark:bg-background"
//                 >
//                   <Icon className="size-4" />
//                   {item.label}
//                 </Link>
//               );
//             })}
//           </CardContent>
//         </Card>

//         <Card>
//           <CardHeader>
//             <CardTitle>Queue summary</CardTitle>
//           </CardHeader>
//           <CardContent className="space-y-4 text-sm">
//             <SummaryRow
//               label="Pending stage 1 reviews"
//               value={data?.pendingStage1Reviews ?? 0}
//             />
//             <SummaryRow
//               label="Revision requested"
//               value={data?.proposals.revisionRequested ?? 0}
//             />
//             <SummaryRow
//               label="Overdue revisions"
//               value={data?.overdueRevisions ?? 0}
//               danger
//             />
//             <SummaryRow
//               label="Total grant cycles"
//               value={data?.totalCycles ?? 0}
//             />
//           </CardContent>
//         </Card>
//       </section>
//     </main>
//   );
// }

// function SummaryRow({
//   label,
//   value,
//   danger = false,
// }: {
//   label: string;
//   value: number;
//   danger?: boolean;
// }) {
//   return (
//     <div className="flex items-center justify-between rounded-md border px-3 py-2">
//       <span className="text-muted-foreground">{label}</span>
//       <span className={danger ? "font-semibold text-red-600" : "font-semibold"}>
//         {value}
//       </span>
//     </div>
//   );
// }
