"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Cycle = { id: string; title: string; isActive: boolean };

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "UNDER_STAGE_1_REVIEW", label: "Under Stage 1 Review" },
  { value: "STAGE_1_REJECTED", label: "Stage 1 Rejected" },
  { value: "ACCEPTED__NO_CORRECTIONS", label: "Accepted (No Corrections)" },
  { value: "REVISION_REQUESTED", label: "Revision Requested" },
  { value: "REVISED_PROPOSAL_SUBMITTED", label: "Revised Submitted" },
  { value: "UNDER_STAGE_2_REVIEW", label: "Under Stage 2 Review" },
  { value: "FINAL_ACCEPTED", label: "Final Accepted" },
  { value: "FINAL_REJECTED", label: "Final Rejected" },
];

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

export default function AdminProposalsPage() {
  const [proposals, setProposals] = useState<any[]>([]);
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [cycleId, setCycleId] = useState("");
  const [status, setStatus] = useState("");
  const [activeCycleId, setActiveCycleId] = useState("");

  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => {
        const list: Cycle[] = d.cycles ?? [];
        setCycles(list);
        const active = list.find((c) => c.isActive);
        if (active) {
          setActiveCycleId(active.id);
          // Pre-select active cycle but allow override from URL
          const params = new URLSearchParams(window.location.search);
          const s = params.get("status") ?? "";
          const cId = params.get("cycleId") ?? active.id;
          setCycleId(cId);
          setStatus(s);
          load(cId, s);
        } else {
          const params = new URLSearchParams(window.location.search);
          const s = params.get("status") ?? "";
          const cId = params.get("cycleId") ?? "";
          setCycleId(cId);
          setStatus(s);
          load(cId, s);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = async (cId = cycleId, s = status) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (cId) params.set("cycleId", cId);
    if (s) params.set("status", s);

    const res = await fetch(`/api/admin/proposals?${params}`);
    const data = await res.json();
    setProposals(data.proposals ?? []);
    setLoading(false);
  };

  const handleFilter = () => load(cycleId, status);

  const handleReset = () => {
    setCycleId(activeCycleId);
    setStatus("");
    load(activeCycleId, "");
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
          Proposals
        </h1>
        <p className="text-muted-foreground text-sm">
          Review submissions, track status, and open proposal details.
          {activeCycleId && cycleId === activeCycleId && (
            <span className="ml-1 text-green-600 dark:text-green-400">
              Showing active cycle.
            </span>
          )}
        </p>
      </div>

      <div className="bg-card rounded-xl border shadow-sm">
        <div className="flex flex-wrap items-end gap-4 p-4 sm:p-5">
          <div className="min-w-[200px] space-y-1.5">
            <label className="text-sm font-medium">Cycle</label>
            <select
              value={cycleId}
              onChange={(e) => setCycleId(e.target.value)}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            >
              <option value="">All Cycles</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                  {c.isActive ? " (active)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-[280px] space-y-1.5">
            <label className="text-sm font-medium">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleFilter}
            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-medium shadow-sm transition"
          >
            Filter
          </button>

          <button
            onClick={handleReset}
            className="border-border bg-background hover:bg-accent inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-medium transition"
          >
            Reset
          </button>

          <span className="text-muted-foreground ml-auto text-sm">
            {proposals.length} proposal(s) found
          </span>
        </div>
      </div>

      {loading ? (
        <div className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm shadow-sm">
          Loading proposals...
        </div>
      ) : proposals.length === 0 ? (
        <div className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm shadow-sm">
          No proposals found.
        </div>
      ) : (
        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full min-w-[1100px] text-sm">
            <thead className="bg-muted/50">
              <tr className="border-b">
                {[
                  "Code",
                  "Title",
                  "Cycle",
                  "PI",
                  "Status",
                  "Updated",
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
              {proposals.map((p) => (
                <tr
                  key={p.id}
                  className="hover:bg-accent/30 border-b transition-colors"
                >
                  <td className="text-foreground px-4 py-4 font-mono text-xs font-medium">
                    {p.proposalCode?.slice(0, 8) || p.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-foreground font-medium">{p.title}</div>
                  </td>
                  <td className="text-muted-foreground px-4 py-4 text-sm">
                    {p.cycle?.title || "—"}
                  </td>
                  <td className="text-muted-foreground px-4 py-4 text-sm">
                    {p.piProfile?.user?.name || p.piName || "—"}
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
                    {p.updatedAt
                      ? new Date(p.updatedAt).toLocaleDateString()
                      : "—"}
                  </td>
                  <td className="px-4 py-4">
                    <Link
                      href={`/admin/proposals/${p.id}`}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center rounded-md px-4 py-2 text-xs font-medium shadow-sm transition"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

// "use client";

// import { useEffect, useState } from "react";
// import Link from "next/link";

// type Cycle = { id: string; title: string };

// const STATUS_OPTIONS = [
//   { value: "", label: "All Statuses" },
//   { value: "SUBMITTED", label: "Submitted" },
//   { value: "UNDER_STAGE_1_REVIEW", label: "Under Stage 1 Review" },
//   { value: "STAGE_1_REJECTED", label: "Stage 1 Rejected" },
//   { value: "ACCEPTED__NO_CORRECTIONS", label: "Accepted (No Corrections)" },
//   { value: "REVISION_REQUESTED", label: "Revision Requested" },
//   { value: "REVISED_PROPOSAL_SUBMITTED", label: "Revised Submitted" },
//   { value: "UNDER_STAGE_2_REVIEW", label: "Under Stage 2 Review" },
//   { value: "FINAL_ACCEPTED", label: "Final Accepted" },
//   { value: "FINAL_REJECTED", label: "Final Rejected" },
// ];

// const STATUS_STYLES: Record<string, string> = {
//   SUBMITTED: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
//   UNDER_STAGE_1_REVIEW:
//     "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
//   STAGE_1_REJECTED:
//     "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
//   ACCEPTED__NO_CORRECTIONS:
//     "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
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

// export default function AdminProposalsPage() {
//   const [proposals, setProposals] = useState<any[]>([]);
//   const [cycles, setCycles] = useState<Cycle[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [cycleId, setCycleId] = useState("");
//   const [status, setStatus] = useState("");

//   useEffect(() => {
//     fetch("/api/admin/grant-cycle")
//       .then((r) => r.json())
//       .then((d) => setCycles(d.cycles ?? []));
//   }, []);

//   useEffect(() => {
//     const params = new URLSearchParams(window.location.search);
//     const s = params.get("status") ?? "";
//     setStatus(s);
//     load(undefined, s);
//   }, []);

//   const load = async (cId = cycleId, s = status) => {
//     setLoading(true);
//     const params = new URLSearchParams();
//     if (cId) params.set("cycleId", cId);
//     if (s) params.set("status", s);

//     const res = await fetch(`/api/admin/proposals?${params}`);
//     const data = await res.json();
//     setProposals(data.proposals ?? []);
//     setLoading(false);
//   };

//   const handleFilter = () => load(cycleId, status);

//   const handleReset = () => {
//     setCycleId("");
//     setStatus("");
//     load("", "");
//   };

//   return (
//     <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
//       <div className="space-y-1">
//         <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
//           Proposals
//         </h1>
//         <p className="text-sm text-muted-foreground">
//           Review submissions, track status, and open proposal details.
//         </p>
//       </div>

//       <div className="rounded-xl border bg-card shadow-sm">
//         <div className="flex flex-wrap items-end gap-4 p-4 sm:p-5">
//           <div className="min-w-[170px] space-y-1.5">
//             <label className="text-sm font-medium">Cycle</label>
//             <select
//               value={cycleId}
//               onChange={(e) => setCycleId(e.target.value)}
//               className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
//             >
//               <option value="">All Cycles</option>
//               {cycles.map((c) => (
//                 <option key={c.id} value={c.id}>
//                   {c.title}
//                 </option>
//               ))}
//             </select>
//           </div>

//           <div className="min-w-[280px] space-y-1.5">
//             <label className="text-sm font-medium">Status</label>
//             <select
//               value={status}
//               onChange={(e) => setStatus(e.target.value)}
//               className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
//             >
//               {STATUS_OPTIONS.map((o) => (
//                 <option key={o.value} value={o.value}>
//                   {o.label}
//                 </option>
//               ))}
//             </select>
//           </div>

//           <button
//             onClick={handleFilter}
//             className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
//           >
//             Filter
//           </button>

//           <button
//             onClick={handleReset}
//             className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-background px-5 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
//           >
//             Reset
//           </button>

//           <span className="ml-auto text-sm text-muted-foreground">
//             {proposals.length} proposal(s) found
//           </span>
//         </div>
//       </div>

//       {loading ? (
//         <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
//           Loading proposals...
//         </div>
//       ) : proposals.length === 0 ? (
//         <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
//           No proposals match the current filter.
//         </div>
//       ) : (
//         <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
//           <table className="w-full min-w-[1100px] text-sm">
//             <thead className="bg-muted/50">
//               <tr className="border-b">
//                 {[
//                   "Code",
//                   "Title",
//                   "PI",
//                   "Cycle",
//                   "Status",
//                   "Reviewers",
//                   "Avg Score",
//                   "View",
//                 ].map((h) => (
//                   <th
//                     key={h}
//                     className="px-4 py-4 text-left text-sm font-semibold text-foreground"
//                   >
//                     {h}
//                   </th>
//                 ))}
//               </tr>
//             </thead>

//             <tbody>
//               {proposals.map((p) => {
//                 const submittedReviews =
//                   p.assignments?.filter(
//                     (a: any) => a.stage1Review?.status === "SUBMITTED",
//                   ) ?? [];

//                 const avg = submittedReviews.length
//                   ? (
//                       submittedReviews.reduce(
//                         (s: number, a: any) => s + (a.stage1Review?.totalScore ?? 0),
//                         0,
//                       ) / submittedReviews.length
//                     ).toFixed(1)
//                   : "—";

//                 return (
//                   <tr
//                     key={p.id}
//                     className="border-b transition-colors hover:bg-accent/30"
//                   >
//                     <td className="px-4 py-4 font-mono text-xs font-medium text-foreground">
//                       {p.proposalCode?.slice(0, 8)}
//                     </td>

//                     <td
//                       className="max-w-[260px] px-4 py-4 font-medium text-foreground"
//                       title={p.title}
//                     >
//                       <div className="truncate">{p.title}</div>
//                     </td>

//                     <td className="px-4 py-4 text-foreground">
//                       {p.piProfile?.user?.name ?? p.piName}
//                     </td>

//                     <td className="px-4 py-4 text-sm text-muted-foreground">
//                       {p.cycle?.title}
//                     </td>

//                     <td className="px-4 py-4">
//                       <span
//                         className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[p.status] ?? "bg-secondary text-secondary-foreground"}`}
//                       >
//                         {getStatusLabel(p.status)}
//                       </span>
//                     </td>

//                     <td className="px-4 py-4 text-center font-medium text-foreground">
//                       {p.assignments?.length ?? 0}
//                     </td>

//                     <td className="px-4 py-4 text-center font-medium text-foreground">
//                       {avg}
//                     </td>

//                     <td className="px-4 py-4 text-center">
//                       <Link
//                         href={`/admin/proposals/${p.id}`}
//                         className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
//                       >
//                         View Details
//                       </Link>
//                     </td>
//                   </tr>
//                 );
//               })}
//             </tbody>
//           </table>
//         </div>
//       )}
//     </main>
//   );
// }
