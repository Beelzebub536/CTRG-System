// DEAD CODE - CAN BE REMOVED

// "use client";

// export default function Actions({ proposal }: any) {
//   const assign = async () => {
//     await fetch("/api/admin/assign-reviewer", {
//       method: "POST",
//       body: JSON.stringify({
//         proposalId: proposal.id,
//         reviewerIds: [], // add manually later
//       }),
//     });

//     alert("Assigned");
//   };

//   const stage1Decision = async () => {
//     await fetch("/api/admin/stage1-decision", {
//       method: "POST",
//       body: JSON.stringify({
//         proposalId: proposal.id,
//         decision: "TENTATIVE_ACCEPT",
//       }),
//     });

//     alert("Stage 1 Done");
//   };

//   const finalDecision = async () => {
//     await fetch("/api/admin/final-decision", {
//       method: "POST",
//       body: JSON.stringify({
//         proposalId: proposal.id,
//         decision: "ACCEPT",
//         amount: 10000,
//       }),
//     });

//     alert("Final Done");
//   };

//   const deleteProposal = async () => {
//     await fetch("/api/admin/delete", {
//       method: "POST",
//       body: JSON.stringify({
//         proposalId: proposal.id,
//       }),
//     });

//     alert("Deleted");
//   };

//   return (
//     <div className="flex gap-2">
//       <button onClick={assign} className="border px-2">
//         Assign
//       </button>

//       <button onClick={stage1Decision} className="border px-2">
//         Stage 1
//       </button>

//       <button onClick={finalDecision} className="border px-2">
//         Final
//       </button>

//       <button onClick={deleteProposal} className="border px-2 text-red-500">
//         Delete
//       </button>
//     </div>
//   );
// }