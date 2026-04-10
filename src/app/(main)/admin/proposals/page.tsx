"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Cycle = { id: string; title: string };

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

export default function AdminProposalsPage() {
  const [proposals, setProposals] = useState<any[]>([]);
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [cycleId, setCycleId] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => setCycles(d.cycles ?? []));
  }, []);

  // Parse ?status from URL on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("status") ?? "";
    setStatus(s);
    load(undefined, s);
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

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-8">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/dashboard" className="text-sm underline">
            ← Dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Proposals</h1>
        </div>
      </div>
      // Filters
      <div className="bg-muted/30 flex flex-wrap items-end gap-3 rounded border p-3">
        <div>
          <label className="mb-1 block text-xs font-medium">Cycle</label>
          <select
            value={cycleId}
            onChange={(e) => setCycleId(e.target.value)}
            className="rounded border px-3 py-1.5 text-sm"
          >
            <option value="">All Cycles</option>
            {cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded border px-3 py-1.5 text-sm"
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
          className="bg-primary text-primary-foreground rounded px-4 py-1.5 text-sm"
        >
          Filter
        </button>
        <button
          onClick={() => {
            setCycleId("");
            setStatus("");
            load("", "");
          }}
          className="rounded border px-4 py-1.5 text-sm"
        >
          Reset
        </button>
        <span className="text-muted-foreground text-xs">
          {proposals.length} proposal(s) found
        </span>
      </div>
      {loading ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Loading...
        </p>
      ) : proposals.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          No proposals match the filter.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border text-sm">
            <thead className="bg-muted">
              <tr>
                {[
                  "Code",
                  "Title",
                  "PI",
                  "Cycle",
                  "Status",
                  "Reviewers",
                  "Avg Score",
                  "View",
                ].map((h) => (
                  <th
                    key={h}
                    className="border px-3 py-2 text-left text-xs font-medium"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {proposals.map((p) => {
                const submittedReviews =
                  p.assignments?.filter(
                    (a: any) => a.stage1Review?.status === "SUBMITTED",
                  ) ?? [];
                const avg = submittedReviews.length
                  ? (
                      submittedReviews.reduce(
                        (s: number, a: any) =>
                          s + (a.stage1Review?.totalScore ?? 0),
                        0,
                      ) / submittedReviews.length
                    ).toFixed(1)
                  : "—";
                return (
                  <tr key={p.id} className="hover:bg-accent/20 border-b">
                    <td className="px-3 py-2 font-mono text-xs">
                      {p.proposalCode?.slice(0, 8)}
                    </td>
                    <td
                      className="max-w-[200px] truncate px-3 py-2"
                      title={p.title}
                    >
                      {p.title}
                    </td>
                    <td className="px-3 py-2">
                      {p.piProfile?.user?.name ?? p.piName}
                    </td>
                    <td className="text-muted-foreground px-3 py-2 text-xs">
                      {p.cycle?.title}
                    </td>
                    <td className="px-3 py-2">
                      <span className="bg-secondary rounded px-2 py-0.5 text-xs">
                        {p.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-center">
                      {p.assignments?.length ?? 0}
                    </td>
                    <td className="px-3 py-2 text-center">{avg}</td>
                    <td className="px-3 py-2">
                      <Link
                        href={`/admin/proposals/${p.id}`}
                        className="text-xs text-blue-600 underline"
                      >
                        Open →
                      </Link>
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

// "use client";
// import { useEffect, useState } from "react";
// import Link from "next/link";

// export default function AdminProposalsPage() {
//   const [proposals, setProposals] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [cycleId, setCycleId] = useState("");
//   const [status, setStatus] = useState("");

//   const load = async () => {
//     setLoading(true);
//     const params = new URLSearchParams();
//     if (cycleId) params.set("cycleId", cycleId);
//     if (status) params.set("status", status);
//     const res = await fetch(`/api/admin/proposals?${params}`);
//     const data = await res.json();
//     setProposals(data.proposals ?? []);
//     setLoading(false);
//   };

//   useEffect(() => {
//     load();
//   }, []);

//   const STATUSES = [
//     "SUBMITTED",
//     "UNDER_STAGE_1_REVIEW",
//     "STAGE_1_REJECTED",
//     "ACCEPTED__NO_CORRECTIONS",
//     "REVISION_REQUESTED",
//     "REVISED_PROPOSAL_SUBMITTED",
//     "UNDER_STAGE_2_REVIEW",
//     "FINAL_ACCEPTED",
//     "FINAL_REJECTED",
//   ];

//   return (
//     <main className="mx-auto max-w-5xl space-y-4 p-8">
//       <div className="flex items-center justify-between">
//         <h1 className="text-2xl font-bold">Proposals</h1>
//         <Link href="/admin/dashboard" className="text-sm underline">
//           ← Dashboard
//         </Link>
//       </div>

//       <div className="flex flex-wrap gap-3">
//         <input
//           placeholder="Filter by cycleId"
//           value={cycleId}
//           onChange={(e) => setCycleId(e.target.value)}
//           className="rounded border px-3 py-1 text-sm"
//         />
//         <select
//           value={status}
//           onChange={(e) => setStatus(e.target.value)}
//           className="rounded border px-3 py-1 text-sm"
//         >
//           <option value="">All statuses</option>
//           {STATUSES.map((s) => (
//             <option key={s} value={s}>
//               {s}
//             </option>
//           ))}
//         </select>
//         <button
//           onClick={load}
//           className="bg-primary text-primary-foreground rounded px-4 py-1 text-sm"
//         >
//           Filter
//         </button>
//       </div>

//       {loading ? (
//         <p>Loading...</p>
//       ) : (
//         <table className="w-full border text-sm">
//           <thead className="bg-muted">
//             <tr>
//               {[
//                 "Code",
//                 "Title",
//                 "PI",
//                 "Status",
//                 "Reviewers",
//                 "Avg Score",
//                 "Actions",
//               ].map((h) => (
//                 <th key={h} className="border px-3 py-2 text-left">
//                   {h}
//                 </th>
//               ))}
//             </tr>
//           </thead>
//           <tbody>
//             {proposals.map((p) => {
//               const avg = p.assignments?.length
//                 ? (
//                     p.assignments.reduce(
//                       (s: number, a: any) =>
//                         s + (a.stage1Review?.totalScore ?? 0),
//                       0,
//                     ) / p.assignments.length
//                   ).toFixed(1)
//                 : "-";
//               return (
//                 <tr key={p.id} className="hover:bg-accent/30 border-b">
//                   <td className="px-3 py-2 font-mono text-xs">
//                     {p.proposalCode?.slice(0, 8)}
//                   </td>
//                   <td className="px-3 py-2">{p.title}</td>
//                   <td className="px-3 py-2">{p.piProfile?.user?.name}</td>
//                   <td className="px-3 py-2">
//                     <span className="bg-secondary rounded px-2 py-0.5 text-xs">
//                       {p.status}
//                     </span>
//                   </td>
//                   <td className="px-3 py-2">{p.assignments?.length ?? 0}</td>
//                   <td className="px-3 py-2">{avg}</td>
//                   <td className="px-3 py-2">
//                     <Link
//                       href={`/admin/proposals/${p.id}`}
//                       className="text-blue-600 underline"
//                     >
//                       View
//                     </Link>
//                   </td>
//                 </tr>
//               );
//             })}
//           </tbody>
//         </table>
//       )}
//     </main>
//   );
// }
