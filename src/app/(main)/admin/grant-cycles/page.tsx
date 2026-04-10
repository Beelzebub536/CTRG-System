"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const EMPTY = {
  id: "",
  title: "",
  description: "",
  submissionOpen: "",
  submissionClose: "",
  stage1Start: "",
  stage1End: "",
  stage2Start: "",
  stage2End: "",
  revisionWindowDays: 7,
  acceptanceThreshold: 70,
  maxReviewers: 2,
  isActive: false,
};

export default function GrantCyclesPage() {
  const [cycles, setCycles] = useState<any[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState("");
  const [showForm, setShowForm] = useState(false);

  const load = () =>
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => setCycles(d.cycles ?? []));

  useEffect(() => {
    load();
  }, []);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    const body: any = {
      title: form.title,
      description: form.description || undefined,
      revisionWindowDays: form.revisionWindowDays,
      acceptanceThreshold: form.acceptanceThreshold,
      maxReviewers: form.maxReviewers,
      isActive: form.isActive,
    };
    if (form.id) body.id = form.id;
    // Only send dates if filled in
    for (const k of [
      "submissionOpen",
      "submissionClose",
      "stage1Start",
      "stage1End",
      "stage2Start",
      "stage2End",
    ]) {
      if ((form as any)[k]) body[k] = new Date((form as any)[k]).toISOString();
    }
    const res = await fetch("/api/admin/grant-cycle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    setMsg(d.message ?? d.error);
    if (res.ok) {
      setForm(EMPTY);
      setShowForm(false);
      load();
    }
  };

  const editCycle = (c: any) => {
    const toInput = (dt: string | null) =>
      dt ? new Date(dt).toISOString().slice(0, 16) : "";
    setForm({
      id: c.id,
      title: c.title,
      description: c.description ?? "",
      submissionOpen: toInput(c.submissionOpen),
      submissionClose: toInput(c.submissionClose),
      stage1Start: toInput(c.stage1Start),
      stage1End: toInput(c.stage1End),
      stage2Start: toInput(c.stage2Start),
      stage2End: toInput(c.stage2End),
      revisionWindowDays: c.revisionWindowDays,
      acceptanceThreshold: c.acceptanceThreshold,
      maxReviewers: c.maxReviewers,
      isActive: c.isActive,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <div className="flex justify-between">
        <div>
          <Link href="/admin/dashboard" className="text-sm underline">
            ← Dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Grant Cycles</h1>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm"
          >
            + New Cycle
          </button>
        )}
      </div>

      {msg && (
        <div className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          ✓ {msg}
        </div>
      )}

      {showForm && (
        <section className="space-y-3 rounded border p-4">
          <h2 className="font-semibold">
            {form.id ? "Edit Cycle" : "Create Cycle"}
          </h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="col-span-2">
              <label className="mb-0.5 block text-xs font-medium">
                Cycle Title *
              </label>
              <input
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="CTRG 2025-2026"
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-0.5 block text-xs font-medium">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={2}
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
            {[
              { label: "Submission Opens", key: "submissionOpen" },
              { label: "Submission Closes", key: "submissionClose" },
              { label: "Stage 1 Review Start", key: "stage1Start" },
              { label: "Stage 1 Review End", key: "stage1End" },
              { label: "Stage 2 Review Start", key: "stage2Start" },
              { label: "Stage 2 Review End", key: "stage2End" },
            ].map(({ label, key }) => (
              <div key={key}>
                <label className="mb-0.5 block text-xs font-medium">
                  {label}
                </label>
                <input
                  type="datetime-local"
                  value={(form as any)[key]}
                  onChange={(e) => set(key, e.target.value)}
                  className="w-full rounded border px-3 py-1.5"
                />
              </div>
            ))}
            <div>
              <label className="mb-0.5 block text-xs font-medium">
                Revision Window (days)
              </label>
              <input
                type="number"
                min={1}
                value={form.revisionWindowDays}
                onChange={(e) =>
                  set("revisionWindowDays", parseInt(e.target.value))
                }
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
            <div>
              <label className="mb-0.5 block text-xs font-medium">
                Acceptance Threshold (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.acceptanceThreshold}
                onChange={(e) =>
                  set("acceptanceThreshold", parseFloat(e.target.value))
                }
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
            <div>
              <label className="mb-0.5 block text-xs font-medium">
                Max Reviewers (1-4)
              </label>
              <input
                type="number"
                min={1}
                max={4}
                value={form.maxReviewers}
                onChange={(e) => set("maxReviewers", parseInt(e.target.value))}
                className="w-full rounded border px-3 py-1.5"
              />
            </div>
            <div className="flex items-center gap-2 self-end pb-1">
              <input
                type="checkbox"
                id="isActive"
                checked={form.isActive}
                onChange={(e) => set("isActive", e.target.checked)}
              />
              <label htmlFor="isActive" className="text-sm">
                Set as Active Cycle
              </label>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={save}
              className="bg-primary text-primary-foreground rounded px-4 py-1.5 text-sm"
            >
              {form.id ? "Save Changes" : "Create Cycle"}
            </button>
            <button
              onClick={() => {
                setForm(EMPTY);
                setShowForm(false);
              }}
              className="rounded border px-4 py-1.5 text-sm"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      <table className="w-full border text-sm">
        <thead className="bg-muted">
          <tr>
            {[
              "Title",
              "Active",
              "S1 Window",
              "S2 Window",
              "Threshold",
              "Max Rev",
              "Proposals",
              "Edit",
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
          {cycles.map((c: any) => (
            <tr key={c.id} className="hover:bg-accent/20 border-b">
              <td className="px-3 py-2 font-medium">{c.title}</td>
              <td className="px-3 py-2">
                {c.isActive ? (
                  <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">
                    Active
                  </span>
                ) : (
                  "—"
                )}
              </td>
              <td className="text-muted-foreground px-3 py-2 text-xs">
                {c.stage1Start
                  ? new Date(c.stage1Start).toLocaleDateString()
                  : "—"}
                {" → "}
                {c.stage1End ? new Date(c.stage1End).toLocaleDateString() : "—"}
              </td>
              <td className="text-muted-foreground px-3 py-2 text-xs">
                {c.stage2Start
                  ? new Date(c.stage2Start).toLocaleDateString()
                  : "—"}
                {" → "}
                {c.stage2End ? new Date(c.stage2End).toLocaleDateString() : "—"}
              </td>
              <td className="px-3 py-2">{c.acceptanceThreshold}%</td>
              <td className="px-3 py-2">{c.maxReviewers}</td>
              <td className="px-3 py-2">{c._count?.proposals ?? 0}</td>
              <td className="px-3 py-2">
                <button
                  onClick={() => editCycle(c)}
                  className="text-xs text-blue-600 underline"
                >
                  Edit
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}

// "use client";
// import { useEffect, useState } from "react";
// import Link from "next/link";

// export default function GrantCyclesPage() {
//   const [cycles, setCycles] = useState<any[]>([]);
//   const [form, setForm] = useState({
//     title: "",
//     revisionWindowDays: 7,
//     acceptanceThreshold: 70,
//     maxReviewers: 2,
//     isActive: false,
//   });
//   const [msg, setMsg] = useState("");

//   const load = () =>
//     fetch("/api/admin/grant-cycle")
//       .then((r) => r.json())
//       .then((d) => setCycles(d.cycles ?? []));
//   useEffect(() => {
//     load();
//   }, []);

//   const create = async () => {
//     const res = await fetch("/api/admin/grant-cycle", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify(form),
//     });
//     const d = await res.json();
//     setMsg(d.message ?? d.error);
//     load();
//   };

//   return (
//     <main className="mx-auto max-w-4xl space-y-6 p-8">
//       <div className="flex justify-between">
//         <h1 className="text-2xl font-bold">Grant Cycles</h1>
//         <Link href="/admin/dashboard" className="text-sm underline">
//           ← Dashboard
//         </Link>
//       </div>
//       {msg && (
//         <div className="rounded border border-green-300 bg-green-100 p-3 text-sm">
//           {msg}
//         </div>
//       )}

//       <div className="space-y-3 rounded border p-4">
//         <h2 className="font-semibold">Create New Cycle</h2>
//         <input
//           placeholder="Cycle title (e.g. CTRG 2025-2026)"
//           value={form.title}
//           onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
//           className="w-full rounded border px-3 py-1 text-sm"
//         />
//         <div className="flex gap-3">
//           <div className="flex-1">
//             <label className="text-xs">Revision Window (days)</label>
//             <input
//               type="number"
//               value={form.revisionWindowDays}
//               onChange={(e) =>
//                 setForm((f) => ({
//                   ...f,
//                   revisionWindowDays: parseInt(e.target.value),
//                 }))
//               }
//               className="w-full rounded border px-3 py-1 text-sm"
//             />
//           </div>
//           <div className="flex-1">
//             <label className="text-xs">Acceptance Threshold (%)</label>
//             <input
//               type="number"
//               value={form.acceptanceThreshold}
//               onChange={(e) =>
//                 setForm((f) => ({
//                   ...f,
//                   acceptanceThreshold: parseFloat(e.target.value),
//                 }))
//               }
//               className="w-full rounded border px-3 py-1 text-sm"
//             />
//           </div>
//           <div className="flex-1">
//             <label className="text-xs">Max Reviewers (1–4)</label>
//             <input
//               type="number"
//               min={1}
//               max={4}
//               value={form.maxReviewers}
//               onChange={(e) =>
//                 setForm((f) => ({
//                   ...f,
//                   maxReviewers: parseInt(e.target.value),
//                 }))
//               }
//               className="w-full rounded border px-3 py-1 text-sm"
//             />
//           </div>
//         </div>
//         <label className="flex items-center gap-2 text-sm">
//           <input
//             type="checkbox"
//             checked={form.isActive}
//             onChange={(e) =>
//               setForm((f) => ({ ...f, isActive: e.target.checked }))
//             }
//           />{" "}
//           Active
//         </label>
//         <button
//           onClick={create}
//           className="bg-primary text-primary-foreground rounded px-4 py-1 text-sm"
//         >
//           Create
//         </button>
//       </div>

//       <table className="w-full border text-sm">
//         <thead className="bg-muted">
//           <tr>
//             {[
//               "Title",
//               "Active",
//               "Max Reviewers",
//               "Threshold",
//               "Proposals",
//               "Reports",
//             ].map((h) => (
//               <th key={h} className="border px-3 py-2 text-left">
//                 {h}
//               </th>
//             ))}
//           </tr>
//         </thead>
//         <tbody>
//           {cycles.map((c: any) => (
//             <tr key={c.id} className="hover:bg-accent/30 border-b">
//               <td className="px-3 py-2">{c.title}</td>
//               <td className="px-3 py-2">{c.isActive ? "✅" : "—"}</td>
//               <td className="px-3 py-2">{c.maxReviewers}</td>
//               <td className="px-3 py-2">{c.acceptanceThreshold}%</td>
//               <td className="px-3 py-2">{c._count?.proposals ?? 0}</td>
//               <td className="px-3 py-2">
//                 <Link
//                   href={`/admin/reports?cycle=${c.id}`}
//                   className="text-blue-600 underline"
//                 >
//                   Report
//                 </Link>
//               </td>
//             </tr>
//           ))}
//         </tbody>
//       </table>
//     </main>
//   );
// }
