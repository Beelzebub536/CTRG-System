"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type DashboardData = {
  proposals: {
    total: number;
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
  pendingStage1Reviews: number;
  overdueRevisions: number;
  totalCycles: number;
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const p = data?.proposals;

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-8">
      <div>
        <h1 className="text-2xl font-bold">SRC Chair Dashboard</h1>
        <p className="text-muted-foreground text-sm">
          CTRG Grant Review Management System
        </p>
      </div>

      {/* Navigation Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { href: "/admin/grant-cycles", label: "Grant Cycles", icon: "🗓" },
          { href: "/admin/proposals", label: "All Proposals", icon: "📄" },
          { href: "/admin/reviewers", label: "Reviewers", icon: "👥" },
          { href: "/admin/reports", label: "Reports", icon: "📊" },
          { href: "/admin/invite", label: "Invite Users", icon: "✉" },
        ].map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            className="hover:bg-accent flex items-center gap-2 rounded-lg border p-4 font-medium transition-colors"
          >
            <span className="text-xl">{icon}</span>
            <span>{label}</span>
          </Link>
        ))}
      </div>

      {/* Alerts */}
      {data && (
        <div className="space-y-2">
          {data.overdueRevisions > 0 && (
            <div className="flex items-center justify-between rounded border border-red-300 bg-red-50 px-4 py-3 text-sm">
              <span className="text-red-800">
                ⚠ <b>{data.overdueRevisions}</b> proposal(s) have missed their
                revision deadline.
              </span>
              <Link
                href="/admin/reports"
                className="text-xs text-red-700 underline"
              >
                Enforce deadlines →
              </Link>
            </div>
          )}
          {data.pendingStage1Reviews > 0 && (
            <div className="rounded border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
              📋 <b>{data.pendingStage1Reviews}</b> Stage 1 review(s) still
              pending submission from reviewers.
            </div>
          )}
        </div>
      )}

      {/* Status Pipeline */}
      {loading ? (
        <div className="text-muted-foreground rounded border p-6 text-center text-sm">
          Loading stats...
        </div>
      ) : (
        p && (
          <div className="space-y-3">
            <h2 className="font-semibold">Proposal Pipeline</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                {
                  label: "Total",
                  value: p.total,
                  color: "bg-blue-50 text-blue-900",
                },
                {
                  label: "Submitted",
                  value: p.submitted,
                  color: "bg-slate-50 text-slate-900",
                },
                {
                  label: "Under Review (S1)",
                  value: p.underStage1,
                  color: "bg-yellow-50 text-yellow-900",
                },
                {
                  label: "Revision Requested",
                  value: p.revisionRequested,
                  color: "bg-orange-50 text-orange-900",
                },
                {
                  label: "Under Review (S2)",
                  value: p.underStage2,
                  color: "bg-purple-50 text-purple-900",
                },
              ].map(({ label, value, color }) => (
                <div key={label} className={`rounded border p-3 ${color}`}>
                  <p className="text-xs opacity-70">{label}</p>
                  <p className="text-2xl font-bold">{value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  label: "Stage 1 Rejected",
                  value: p.stage1Rejected,
                  color: "bg-red-50 text-red-900",
                },
                {
                  label: "Accepted (No Corrections)",
                  value: p.acceptedNoCorrections,
                  color: "bg-teal-50 text-teal-900",
                },
                {
                  label: "Revised Submitted",
                  value: p.revisedSubmitted,
                  color: "bg-violet-50 text-violet-900",
                },
                {
                  label: "Final Accepted",
                  value: p.finalAccepted,
                  color: "bg-green-50 text-green-900",
                },
              ].map(({ label, value, color }) => (
                <div key={label} className={`rounded border p-3 ${color}`}>
                  <p className="text-xs opacity-70">{label}</p>
                  <p className="text-2xl font-bold">{value}</p>
                </div>
              ))}
            </div>

            {/* Quick Links to Filtered Views */}
            <div className="bg-muted/30 rounded border p-3 text-sm">
              <p className="mb-2 font-medium">Quick filters</p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/admin/proposals?status=SUBMITTED"
                  className="text-blue-600 underline"
                >
                  Needs reviewer assignment ({p.submitted})
                </Link>
                <Link
                  href="/admin/proposals?status=UNDER_STAGE_1_REVIEW"
                  className="text-yellow-700 underline"
                >
                  Awaiting Stage 1 decision ({p.underStage1})
                </Link>
                <Link
                  href="/admin/proposals?status=REVISED_PROPOSAL_SUBMITTED"
                  className="text-purple-600 underline"
                >
                  Ready for Stage 2 ({p.revisedSubmitted})
                </Link>
                <Link
                  href="/admin/proposals?status=UNDER_STAGE_2_REVIEW"
                  className="text-purple-700 underline"
                >
                  Awaiting final decision ({p.underStage2})
                </Link>
              </div>
            </div>
          </div>
        )
      )}

      <div className="text-muted-foreground text-xs">
        Total cycles: {data?.totalCycles ?? "—"} ·{" "}
        <Link href="/admin/grant-cycles" className="underline">
          Manage cycles
        </Link>
      </div>
    </main>
  );
}
// import { getServerSession } from "@/lib/get-session";
// import { unauthorized } from "next/navigation";
// import Link from "next/link";
// import prisma from "@/lib/prisma";

// export default async function AdminDashboardPage() {
//   const session = await getServerSession();
//   if (!session) unauthorized();

//   return (
//     <main className="mx-auto max-w-4xl space-y-6 p-8">
//       <h1 className="text-2xl font-bold">Admin Dashboard</h1>
//       <p className="text-muted-foreground">
//         Logged in as: {session.user.email}
//       </p>

//       <div className="grid grid-cols-2 gap-4">
//         {[
//           { href: "/admin/grant-cycles", label: "Grant Cycles" },
//           { href: "/admin/proposals", label: "Proposals" },
//           { href: "/admin/reviewers", label: "Reviewers" },
//           { href: "/admin/reports", label: "Reports" },
//         ].map(({ href, label }) => (
//           <Link
//             key={href}
//             href={href}
//             className="hover:bg-accent rounded-lg border p-4 text-center font-medium transition-colors"
//           >
//             {label}
//           </Link>
//         ))}
//       </div>

//       <DashboardStats />
//     </main>
//   );
// }

// async function DashboardStats() {
//   const [
//     total,
//     submitted,
//     underStage1,
//     finalAccepted,
//   ] = await Promise.all([
//     prisma.proposal.count({ where: { isDeleted: false } }),
//     prisma.proposal.count({ where: { status: "SUBMITTED", isDeleted: false } }),
//     prisma.proposal.count({ where: { status: "UNDER_STAGE_1_REVIEW", isDeleted: false } }),
//     prisma.proposal.count({ where: { status: "FINAL_ACCEPTED", isDeleted: false } }),
//   ]);

//   return (
//     <div className="space-y-2 rounded-lg border p-4">
//       <h2 className="font-semibold">Dashboard Stats</h2>

//       <div className="space-y-1 text-sm">
//         <p>Total Proposals: {total}</p>
//         <p>Submitted: {submitted}</p>
//         <p>Under Stage 1: {underStage1}</p>
//         <p>Final Accepted: {finalAccepted}</p>
//       </div>
//     </div>
//   );
// }
