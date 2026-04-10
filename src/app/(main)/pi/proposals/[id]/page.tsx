"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

export default function PIProposalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/pi/proposals/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found or unauthorized");
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <main className="p-8">Loading...</main>;
  if (error) return <main className="p-8 text-red-600">{error}</main>;

  const p = data?.proposal;
  if (!p) return <main className="p-8">Proposal not found.</main>;

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <div className="flex items-center justify-between">
        <Link href="/pi/dashboard" className="text-sm underline">
          ← Back to My Proposals
        </Link>
        <span className="bg-secondary rounded px-3 py-1 text-xs font-medium">
          {p.status.replace(/_/g, " ")}
        </span>
      </div>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{p.title}</h1>
        <p className="text-muted-foreground font-mono text-xs">
          Code: {p.proposalCode}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 rounded border p-4 text-sm">
        <div>
          <span className="font-medium">PI Name:</span> {p.piName}
        </div>
        <div>
          <span className="font-medium">Department:</span> {p.piDepartment}
        </div>
        <div>
          <span className="font-medium">Email:</span> {p.piEmail}
        </div>
        <div>
          <span className="font-medium">Fund Requested:</span>{" "}
          {p.fundRequested
            ? `BDT ${Number(p.fundRequested).toLocaleString()}`
            : "N/A"}
        </div>
        <div>
          <span className="font-medium">Cycle:</span> {p.cycle?.title}
        </div>
        {p.coInvestigators?.length > 0 && (
          <div className="col-span-2">
            <span className="font-medium">Co-Investigators:</span>{" "}
            {p.coInvestigators.join(", ")}
          </div>
        )}
      </div>

      {p.revisionDeadline && (
        <div
          className={`rounded border p-3 text-sm ${
            new Date() > new Date(p.revisionDeadline)
              ? "border-red-300 bg-red-50 text-red-800"
              : "border-yellow-300 bg-yellow-50 text-yellow-800"
          }`}
        >
          <p>
            Revision deadline:{" "}
            <b>{new Date(p.revisionDeadline).toLocaleDateString()}</b>
            {data.daysUntilDeadline != null && (
              <span className="ml-2">
                (
                {data.daysUntilDeadline > 0
                  ? `${data.daysUntilDeadline} day(s) remaining`
                  : "OVERDUE"}
                )
              </span>
            )}
          </p>
          {p.status === "REVISION_REQUESTED" && (
            <Link
              href={`/pi/proposals/${p.id}/revise`}
              className="mt-2 inline-block rounded bg-orange-600 px-4 py-1.5 text-sm text-white"
            >
              Submit Revision →
            </Link>
          )}
        </div>
      )}

      {p.files?.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-semibold">Uploaded Files</h2>
          {p.files.map((f: any) => (
            <div
              key={f.id}
              className="flex items-center justify-between rounded border p-3 text-sm"
            >
              <div>
                <span className="font-medium">{f.name}</span>
                <span className="text-muted-foreground ml-2 text-xs">
                  ({f.type.replace(/_/g, " ")})
                </span>
              </div>
              <a
                href={`/api/files/${f.id}`}
                className="text-xs text-blue-600 underline"
                target="_blank"
              >
                Download
              </a>
            </div>
          ))}
        </div>
      )}

      {p.stage1Decision && (
        <div className="space-y-1 rounded border p-4 text-sm">
          <h2 className="font-semibold">Stage 1 Decision</h2>
          <p>
            <span className="font-medium">Decision:</span>{" "}
            {p.stage1Decision.replace(/_/g, " ")}
          </p>
          {p.stage1DecisionDate && (
            <p>
              <span className="font-medium">Date:</span>{" "}
              {new Date(p.stage1DecisionDate).toLocaleDateString()}
            </p>
          )}
          {p.chairRemarks && (
            <p>
              <span className="font-medium">Chair Comments:</span>{" "}
              {p.chairRemarks}
            </p>
          )}
        </div>
      )}

      {p.finalDecision && (
        <div
          className={`space-y-1 rounded border p-4 text-sm ${
            p.finalDecision === "ACCEPT"
              ? "border-green-300 bg-green-50"
              : "border-red-300 bg-red-50"
          }`}
        >
          <h2 className="font-semibold">Final Decision</h2>
          <p>
            <span className="font-medium">Decision:</span>{" "}
            {p.finalDecision === "ACCEPT" ? "✓ Accepted" : "✗ Rejected"}
          </p>
          {p.finalGrantAmount && (
            <p>
              <span className="font-medium">Approved Amount:</span> BDT{" "}
              {Number(p.finalGrantAmount).toLocaleString()}
            </p>
          )}
          {p.chairRemarks && (
            <p>
              <span className="font-medium">Remarks:</span> {p.chairRemarks}
            </p>
          )}
        </div>
      )}
    </main>
  );
}

// "use client";
// import { useEffect, useState } from "react";
// import { useParams } from "next/navigation";
// import Link from "next/link";

// export default function PIProposalDetailPage() {
//   const { id } = useParams<{ id: string }>();
//   const [data, setData] = useState<any>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     fetch(`/api/pi/proposals/${id}`)
//       .then((r) => {
//         if (!r.ok) throw new Error("Not found or unauthorized");
//         return r.json();
//       })
//       .then(setData)
//       .catch((e) => setError(e.message))
//       .finally(() => setLoading(false));
//   }, [id]);

//   if (loading) return <main className="p-8">Loading...</main>;
//   if (error) return <main className="p-8 text-red-600">{error}</main>;

//   const p = data?.proposal;
//   if (!p) return <main className="p-8">Proposal not found.</main>;

//   return (
//     <main className="mx-auto max-w-3xl space-y-6 p-8">
//       <div className="flex items-center justify-between">
//         <Link href="/pi/dashboard" className="text-sm underline">
//           ← Back
//         </Link>
//         <span className="bg-secondary rounded px-3 py-1 text-xs font-medium">
//           {p.status}
//         </span>
//       </div>

//       <div className="space-y-1">
//         <h1 className="text-2xl font-bold">{p.title}</h1>
//         <p className="text-muted-foreground text-sm">Code: {p.proposalCode}</p>
//       </div>

//       <div className="grid grid-cols-2 gap-4 rounded border p-4 text-sm">
//         <div>
//           <span className="font-medium">PI Name:</span> {p.piName}
//         </div>
//         <div>
//           <span className="font-medium">Department:</span> {p.piDepartment}
//         </div>
//         <div>
//           <span className="font-medium">Email:</span> {p.piEmail}
//         </div>
//         <div>
//           <span className="font-medium">Fund Requested:</span>{" "}
//           {p.fundRequested ? `BDT ${p.fundRequested}` : "N/A"}
//         </div>
//         <div>
//           <span className="font-medium">Cycle:</span> {p.cycle?.title}
//         </div>
//         {p.coInvestigators?.length > 0 && (
//           <div className="col-span-2">
//             <span className="font-medium">Co-Investigators:</span>{" "}
//             {p.coInvestigators.join(", ")}
//           </div>
//         )}
//       </div>

//       {p.revisionDeadline && (
//         <div className="rounded border border-yellow-300 bg-yellow-50 p-3 text-sm">
//           Revision deadline:{" "}
//           <b>{new Date(p.revisionDeadline).toLocaleDateString()}</b>
//           {p.status === "REVISION_REQUESTED" && (
//             <Link
//               href={`/pi/proposals/${p.id}/revise`}
//               className="ml-4 text-orange-600 underline"
//             >
//               Submit Revision →
//             </Link>
//           )}
//         </div>
//       )}

//       {p.files?.length > 0 && (
//         <div className="space-y-2">
//           <h2 className="font-semibold">Uploaded Files</h2>
//           {p.files.map((f: any) => (
//             <div
//               key={f.id}
//               className="flex items-center justify-between rounded border p-3 text-sm"
//             >
//               <span>
//                 {f.name}{" "}
//                 <span className="text-muted-foreground">({f.type})</span>
//               </span>
//               <a
//                 href={`/api/files/${f.id}`}
//                 className="text-blue-600 underline"
//                 target="_blank"
//               >
//                 Download
//               </a>
//             </div>
//           ))}
//         </div>
//       )}

//       {p.stage1Decision && (
//         <div className="space-y-1 rounded border p-4 text-sm">
//           <h2 className="font-semibold">Stage 1 Decision</h2>
//           <p>
//             <span className="font-medium">Decision:</span> {p.stage1Decision}
//           </p>
//           {p.stage1DecisionDate && (
//             <p>
//               <span className="font-medium">Date:</span>{" "}
//               {new Date(p.stage1DecisionDate).toLocaleDateString()}
//             </p>
//           )}
//         </div>
//       )}

//       {p.finalDecision && (
//         <div className="space-y-1 rounded border border-green-300 bg-green-50 p-4 text-sm">
//           <h2 className="font-semibold">Final Decision</h2>
//           <p>
//             <span className="font-medium">Decision:</span> {p.finalDecision}
//           </p>
//           {p.finalGrantAmount && (
//             <p>
//               <span className="font-medium">Approved Amount:</span> BDT{" "}
//               {p.finalGrantAmount}
//             </p>
//           )}
//           {p.chairRemarks && (
//             <p>
//               <span className="font-medium">Remarks:</span> {p.chairRemarks}
//             </p>
//           )}
//         </div>
//       )}
//     </main>
//   );
// }
