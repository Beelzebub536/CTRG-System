"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Cycle = { id: string; title: string; isActive: boolean };

type ReportSummary = {
  totalProposals: number;
  statusBreakdown: Record<string, number>;
  stage1AcceptanceRate: string;
  finalAcceptanceRate: string;
  finalAccepted: number;
  finalRejected: number;
  totalFundingApproved: number;
  reviewerWorkloads: Array<{ name: string; total: number; completed: number }>;
};

type ProposalSummary = {
  id: string;
  proposalCode: string;
  title: string;
  piName: string;
  piDepartment: string;
  status: string;
  stage1Decision: string | null;
  finalDecision: string | null;
  finalGrantAmount: string | null;
  averageScore: string | null;
};

type ReportData = {
  cycle: { id: string; title: string };
  report: ReportSummary;
  proposals: ProposalSummary[];
};

const STATUS_LABELS: Record<string, string> = {
  SUBMITTED: "Submitted",
  UNDER_STAGE_1_REVIEW: "Under Stage 1 Review",
  STAGE_1_REJECTED: "Stage 1 Rejected",
  ACCEPTED__NO_CORRECTIONS: "Accepted (No Corrections)",
  TENTATIVELY_ACCEPTED: "Tentatively Accepted",
  REVISION_REQUESTED: "Revision Requested",
  REVISED_PROPOSAL_SUBMITTED: "Revised Submitted",
  UNDER_STAGE_2_REVIEW: "Under Stage 2 Review",
  FINAL_ACCEPTED: "Final Accepted",
  FINAL_REJECTED: "Final Rejected",
};

export default function AdminReportsPage() {
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [selectedCycle, setSelectedCycle] = useState("");
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [deadlineMsg, setDeadlineMsg] = useState("");
  const [search, setSearch] = useState("");

  // Load cycles on mount
  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => {
        const list: Cycle[] = d.cycles ?? [];
        setCycles(list);
        // Auto-select active cycle
        const active = list.find((c) => c.isActive);
        if (active) setSelectedCycle(active.id);
      });
  }, []);

  const loadReport = async () => {
    if (!selectedCycle) return;
    setLoading(true);
    setReport(null);
    const res = await fetch(`/api/admin/reports/${selectedCycle}`);
    const d = await res.json();
    if (res.ok) setReport(d);
    setLoading(false);
  };

  const enforceDeadlines = async () => {
    const res = await fetch("/api/admin/cron/enforce-deadlines", {
      method: "POST",
    });
    const d = await res.json();
    setDeadlineMsg(d.message ?? "Done");
    setTimeout(() => setDeadlineMsg(""), 5000);
  };

  const filteredProposals = report?.proposals.filter(
    (p) =>
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.piName.toLowerCase().includes(search.toLowerCase()) ||
      p.proposalCode.includes(search),
  );

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/dashboard" className="text-sm underline">
            ← Dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Reports</h1>
        </div>
        <button
          onClick={() => window.print()}
          className="rounded border px-4 py-1.5 text-sm"
        >
          🖨 Print / Export PDF
        </button>
      </div>

      {/* Cycle Selector */}
      <section className="flex flex-wrap items-end gap-3 rounded border p-4">
        <div className="min-w-[200px] flex-1">
          <label className="mb-1 block text-xs font-medium">
            Select Grant Cycle
          </label>
          <select
            value={selectedCycle}
            onChange={(e) => setSelectedCycle(e.target.value)}
            className="w-full rounded border px-3 py-1.5 text-sm"
          >
            <option value="">— Select a cycle —</option>
            {cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} {c.isActive ? "(Active)" : ""}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={loadReport}
          disabled={!selectedCycle || loading}
          className="bg-primary text-primary-foreground rounded px-4 py-1.5 text-sm disabled:opacity-50"
        >
          {loading ? "Generating..." : "Generate Report"}
        </button>
      </section>

      {/* Deadline Enforcement */}
      <section className="rounded border p-4">
        <h2 className="font-semibold">Deadline Enforcement</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Auto-reject proposals that missed their revision deadline (runs
          automatically via cron, or trigger manually).
        </p>
        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={enforceDeadlines}
            className="rounded bg-red-600 px-4 py-1.5 text-sm text-white"
          >
            Run Deadline Check Now
          </button>
          {deadlineMsg && (
            <span className="text-sm text-green-700">✓ {deadlineMsg}</span>
          )}
        </div>
      </section>

      {/* Report Content */}
      {report && (
        <>
          {/* Summary Cards */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">
              {report.cycle.title} — Summary
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: "Total Proposals",
                  value: report.report.totalProposals,
                  color: "bg-blue-50 text-blue-800",
                },
                {
                  label: "Final Accepted",
                  value: report.report.finalAccepted,
                  color: "bg-green-50 text-green-800",
                },
                {
                  label: "Final Rejected",
                  value: report.report.finalRejected,
                  color: "bg-red-50 text-red-800",
                },
                {
                  label: "Stage 1 Acceptance Rate",
                  value: report.report.stage1AcceptanceRate,
                  color: "bg-yellow-50 text-yellow-800",
                },
                {
                  label: "Final Acceptance Rate",
                  value: report.report.finalAcceptanceRate,
                  color: "bg-purple-50 text-purple-800",
                },
                {
                  label: "Total Funding Approved (BDT)",
                  value: Number(
                    report.report.totalFundingApproved,
                  ).toLocaleString(),
                  color: "bg-teal-50 text-teal-800",
                },
              ].map(({ label, value, color }) => (
                <div key={label} className={`rounded border p-3 ${color}`}>
                  <p className="text-xs font-medium opacity-70">{label}</p>
                  <p className="mt-1 text-xl font-bold">{value}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Status Breakdown */}
          <section className="rounded border p-4">
            <h2 className="mb-3 font-semibold">Status Breakdown</h2>
            <div className="space-y-1.5">
              {Object.entries(report.report.statusBreakdown).map(
                ([status, count]) => {
                  const pct =
                    report.report.totalProposals > 0
                      ? ((count / report.report.totalProposals) * 100).toFixed(
                          0,
                        )
                      : 0;
                  return (
                    <div
                      key={status}
                      className="flex items-center gap-3 text-sm"
                    >
                      <span className="text-muted-foreground w-52">
                        {STATUS_LABELS[status] ?? status}
                      </span>
                      <div className="flex flex-1 items-center gap-2">
                        <div className="bg-muted h-2 flex-1 rounded-full">
                          <div
                            className="bg-primary h-2 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right font-medium">
                          {count}
                        </span>
                        <span className="text-muted-foreground w-8 text-right text-xs">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          </section>

          {/* Reviewer Workloads */}
          {report.report.reviewerWorkloads.length > 0 && (
            <section className="rounded border p-4">
              <h2 className="mb-3 font-semibold">Reviewer Workloads</h2>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-1.5 text-left font-medium">Reviewer</th>
                    <th className="py-1.5 text-right font-medium">
                      Total Assigned
                    </th>
                    <th className="py-1.5 text-right font-medium">Completed</th>
                    <th className="py-1.5 text-right font-medium">
                      Completion %
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.report.reviewerWorkloads.map((rw, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-1.5">{rw.name}</td>
                      <td className="py-1.5 text-right">{rw.total}</td>
                      <td className="py-1.5 text-right">{rw.completed}</td>
                      <td className="text-muted-foreground py-1.5 text-right">
                        {rw.total > 0
                          ? Math.round((rw.completed / rw.total) * 100) + "%"
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Per-Proposal Table */}
          <section className="space-y-3 rounded border p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                All Proposals ({filteredProposals?.length ?? 0})
              </h2>
              <input
                placeholder="Search title, PI, code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-56 rounded border px-3 py-1 text-sm"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border text-sm">
                <thead className="bg-muted">
                  <tr>
                    {[
                      "Code",
                      "Title",
                      "PI",
                      "Department",
                      "Status",
                      "Avg Score",
                      "S1 Decision",
                      "Final Decision",
                      "Grant (BDT)",
                      "Detail",
                    ].map((h) => (
                      <th
                        key={h}
                        className="border px-2 py-1.5 text-left text-xs font-medium"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredProposals?.map((p) => (
                    <tr key={p.id} className="hover:bg-accent/20 border-b">
                      <td className="px-2 py-1.5 font-mono text-xs">
                        {p.proposalCode.slice(0, 8)}
                      </td>
                      <td
                        className="max-w-[180px] truncate px-2 py-1.5"
                        title={p.title}
                      >
                        {p.title}
                      </td>
                      <td className="px-2 py-1.5">{p.piName}</td>
                      <td className="text-muted-foreground px-2 py-1.5 text-xs">
                        {p.piDepartment}
                      </td>
                      <td className="px-2 py-1.5">
                        <span className="bg-secondary rounded px-1.5 py-0.5 text-xs">
                          {STATUS_LABELS[p.status] ?? p.status}
                        </span>
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        {p.averageScore ? `${p.averageScore}/100` : "—"}
                      </td>
                      <td className="px-2 py-1.5 text-xs">
                        {p.stage1Decision
                          ? p.stage1Decision.replace(/_/g, " ")
                          : "—"}
                      </td>
                      <td className="px-2 py-1.5 text-xs">
                        {p.finalDecision ? (
                          <span
                            className={
                              p.finalDecision === "ACCEPT"
                                ? "text-green-700"
                                : "text-red-700"
                            }
                          >
                            {p.finalDecision}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        {p.finalGrantAmount
                          ? Number(p.finalGrantAmount).toLocaleString()
                          : "—"}
                      </td>
                      <td className="px-2 py-1.5">
                        <Link
                          href={`/admin/proposals/${p.id}`}
                          className="text-xs text-blue-600 underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {!report && !loading && selectedCycle && (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Click "Generate Report" to load data for the selected cycle.
        </p>
      )}
    </main>
  );
}

// "use client";
// import { useEffect, useState } from "react";
// import Link from "next/link";

// export default function AdminReportsPage() {
//   const [cycles, setCycles] = useState<any[]>([]);
//   const [report, setReport] = useState<any>(null);
//   const [selectedCycle, setSelectedCycle] = useState("");

//   useEffect(() => {
//     fetch("/api/admin/grant-cycle")
//       .then((r) => r.json())
//       .then((d) => setCycles(d.cycles ?? []));
//   }, []);

//   const loadReport = () => {
//     if (!selectedCycle) return;
//     fetch(`/api/admin/reports/${selectedCycle}`)
//       .then((r) => r.json())
//       .then(setReport);
//   };

//   const enforceDeadlines = async () => {
//     const res = await fetch("/api/admin/cron/enforce-deadlines", {
//       method: "POST",
//     });
//     const d = await res.json();
//     alert(d.message);
//   };

//   return (
//     <main className="mx-auto max-w-4xl space-y-6 p-8">
//       <div className="flex justify-between">
//         <h1 className="text-2xl font-bold">Reports</h1>
//         <Link href="/admin/dashboard" className="text-sm underline">
//           ← Dashboard
//         </Link>
//       </div>

//       <div className="space-y-3 rounded border p-4">
//         <h2 className="font-semibold">Cycle Summary Report</h2>
//         <div className="flex gap-2">
//           <select
//             value={selectedCycle}
//             onChange={(e) => setSelectedCycle(e.target.value)}
//             className="flex-1 rounded border px-3 py-1 text-sm"
//           >
//             <option value="">Select a cycle</option>
//             {cycles.map((c: any) => (
//               <option key={c.id} value={c.id}>
//                 {c.title}
//               </option>
//             ))}
//           </select>
//           <button
//             onClick={loadReport}
//             className="bg-primary text-primary-foreground rounded px-4 py-1 text-sm"
//           >
//             Generate
//           </button>
//         </div>
//       </div>

//       <div className="rounded border p-4">
//         <h2 className="mb-2 font-semibold">Revision Deadline Enforcement</h2>
//         <p className="text-muted-foreground mb-2 text-sm">
//           Auto-rejects proposals that missed their revision deadline.
//         </p>
//         <button
//           onClick={enforceDeadlines}
//           className="rounded bg-red-600 px-4 py-1 text-sm text-white"
//         >
//           Run Deadline Check Now
//         </button>
//       </div>

//       {report && (
//         <div className="space-y-4">
//           <div className="grid grid-cols-2 gap-3 rounded border p-4 text-sm">
//             <div>
//               <b>Total Proposals:</b> {report.report.totalProposals}
//             </div>
//             <div>
//               <b>Stage 1 Acceptance Rate:</b>{" "}
//               {report.report.stage1AcceptanceRate}
//             </div>
//             <div>
//               <b>Final Acceptance Rate:</b> {report.report.finalAcceptanceRate}
//             </div>
//             <div>
//               <b>Final Accepted:</b> {report.report.finalAccepted}
//             </div>
//             <div>
//               <b>Final Rejected:</b> {report.report.finalRejected}
//             </div>
//             <div>
//               <b>Total Funding:</b> {report.report.totalFundingApproved}
//             </div>
//           </div>

//           <div className="rounded border p-4">
//             <h3 className="mb-2 font-semibold">Status Breakdown</h3>
//             <table className="w-full border text-sm">
//               <thead>
//                 <tr>
//                   <th className="border px-2 py-1 text-left">Status</th>
//                   <th className="border px-2 py-1">Count</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {Object.entries(report.report.statusBreakdown).map(([s, c]) => (
//                   <tr key={s}>
//                     <td className="border px-2 py-1">{s}</td>
//                     <td className="border px-2 py-1 text-center">
//                       {c as number}
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>

//           <div className="rounded border p-4">
//             <h3 className="mb-2 font-semibold">Reviewer Workloads</h3>
//             <table className="w-full border text-sm">
//               <thead>
//                 <tr>
//                   {["Name", "Total", "Completed"].map((h) => (
//                     <th key={h} className="border px-2 py-1 text-left">
//                       {h}
//                     </th>
//                   ))}
//                 </tr>
//               </thead>
//               <tbody>
//                 {report.report.reviewerWorkloads.map((r: any, i: number) => (
//                   <tr key={i}>
//                     <td className="border px-2 py-1">{r.name}</td>
//                     <td className="border px-2 py-1">{r.total}</td>
//                     <td className="border px-2 py-1">{r.completed}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </div>
//       )}
//     </main>
//   );
// }
