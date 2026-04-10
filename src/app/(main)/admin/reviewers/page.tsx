"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Reviewer = {
  userId: string;
  name: string;
  email: string;
  department: string | null;
  expertise: string[];
  maxReviewLoad: number;
  isCurrentlyActive: boolean;
  workload: {
    totalAssigned: number;
    stage1Pending: number;
    stage1Completed: number;
    stage2Pending: number;
    stage2Completed: number;
    availableSlots: number;
  };
};

const EMPTY_FORM = {
  name: "",
  email: "",
  department: "",
  expertise: "",
  maxReviewLoad: 5,
  isCurrentlyActive: true,
};

export default function AdminReviewersPage() {
  const [reviewers, setReviewers] = useState<Reviewer[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  // Form state
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // ─── Data ────────────────────────────────────────────────────────────────────

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/reviewers");
    const d = await res.json();
    setReviewers(d.reviewers ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  // ─── Actions ─────────────────────────────────────────────────────────────────

  const flash = (ok: boolean, message: string) => {
    if (ok) {
      setMsg(message);
      setErrMsg("");
    } else {
      setErrMsg(message);
      setMsg("");
    }
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.email.trim())
      return flash(false, "Name and email are required");
    setSubmitting(true);
    const body: any = {
      name: form.name.trim(),
      email: form.email.trim(),
      department: form.department.trim() || undefined,
      expertise: form.expertise
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      maxReviewLoad: form.maxReviewLoad,
      isCurrentlyActive: form.isCurrentlyActive,
    };
    if (editingId) body.userId = editingId;

    const res = await fetch("/api/admin/reviewer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    flash(res.ok, d.message ?? d.error ?? "Error");
    if (res.ok) {
      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowForm(false);
      load();
    }
    setSubmitting(false);
  };

  const handleEdit = (r: Reviewer) => {
    setForm({
      name: r.name,
      email: r.email,
      department: r.department ?? "",
      expertise: r.expertise.join(", "),
      maxReviewLoad: r.maxReviewLoad,
      isCurrentlyActive: r.isCurrentlyActive,
    });
    setEditingId(r.userId);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleActive = async (r: Reviewer) => {
    const res = await fetch("/api/admin/reviewer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: r.userId,
        name: r.name,
        email: r.email,
        department: r.department,
        expertise: r.expertise,
        maxReviewLoad: r.maxReviewLoad,
        isCurrentlyActive: !r.isCurrentlyActive,
      }),
    });
    const d = await res.json();
    flash(res.ok, d.message ?? d.error ?? "Error");
    if (res.ok) load();
  };

  const cancelForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(false);
    setErrMsg("");
  };

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/dashboard" className="text-sm underline">
            ← Dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Reviewers</h1>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm"
          >
            + Add Reviewer
          </button>
        )}
      </div>

      {/* Flash messages */}
      {msg && (
        <div className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          ✓ {msg}
        </div>
      )}
      {errMsg && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          ✗ {errMsg}
        </div>
      )}

      {/* Add / Edit Form */}
      {showForm && (
        <section className="space-y-3 rounded border border-blue-200 bg-blue-50/30 p-4">
          <h2 className="font-semibold">
            {editingId ? "Edit Reviewer" : "Add New Reviewer"}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Full Name *", key: "name", type: "text", placeholder: "Dr. Jane Smith" },
              { label: "Email *", key: "email", type: "email", placeholder: "jsmith@nsu.edu.bd" },
              { label: "Department", key: "department", type: "text", placeholder: "Computer Science" },
              {
                label: "Expertise (comma-separated)",
                key: "expertise",
                type: "text",
                placeholder: "Machine Learning, Data Science",
              },
            ].map(({ label, key, type, placeholder }) => (
              <div key={key}>
                <label className="mb-0.5 block text-xs font-medium">{label}</label>
                <input
                  type={type}
                  placeholder={placeholder}
                  value={(form as any)[key]}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, [key]: e.target.value }))
                  }
                  className="w-full rounded border px-3 py-1.5 text-sm"
                />
              </div>
            ))}
            <div>
              <label className="mb-0.5 block text-xs font-medium">
                Max Review Load
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.maxReviewLoad}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    maxReviewLoad: parseInt(e.target.value) || 5,
                  }))
                }
                className="w-full rounded border px-3 py-1.5 text-sm"
              />
            </div>
            <div className="flex items-center gap-2 self-end pb-1">
              <input
                type="checkbox"
                id="activeCheck"
                checked={form.isCurrentlyActive}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isCurrentlyActive: e.target.checked }))
                }
              />
              <label htmlFor="activeCheck" className="text-sm">
                Currently Active
              </label>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="bg-primary text-primary-foreground rounded px-4 py-1.5 text-sm disabled:opacity-50"
            >
              {submitting ? "Saving..." : editingId ? "Save Changes" : "Add Reviewer"}
            </button>
            <button
              onClick={cancelForm}
              className="rounded border px-4 py-1.5 text-sm"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Summary */}
      {!loading && (
        <div className="flex gap-4 text-sm text-muted-foreground">
          <span>
            <b className="text-foreground">{reviewers.length}</b> total reviewers
          </span>
          <span>
            <b className="text-foreground">
              {reviewers.filter((r) => r.isCurrentlyActive).length}
            </b>{" "}
            active
          </span>
          <span>
            <b className="text-foreground">
              {reviewers.reduce((s, r) => s + r.workload.totalAssigned, 0)}
            </b>{" "}
            total assignments
          </span>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading reviewers...</p>
      ) : reviewers.length === 0 ? (
        <div className="rounded border p-8 text-center text-muted-foreground">
          <p>No reviewers yet.</p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-2 text-sm underline"
          >
            Add the first reviewer
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border text-sm">
            <thead className="bg-muted">
              <tr>
                {[
                  "Name",
                  "Email",
                  "Department",
                  "Expertise",
                  "Status",
                  "Assigned",
                  "S1 Pending",
                  "S1 Done",
                  "Load",
                  "Actions",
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
              {reviewers.map((r) => (
                <tr
                  key={r.userId}
                  className={`border-b ${!r.isCurrentlyActive ? "opacity-50" : "hover:bg-accent/30"}`}
                >
                  <td className="px-3 py-2 font-medium">{r.name}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {r.email}
                  </td>
                  <td className="px-3 py-2">{r.department ?? "—"}</td>
                  <td className="max-w-[140px] px-3 py-2">
                    <span
                      className="text-xs text-muted-foreground"
                      title={r.expertise.join(", ")}
                    >
                      {r.expertise.length > 0
                        ? r.expertise.slice(0, 2).join(", ") +
                          (r.expertise.length > 2
                            ? ` +${r.expertise.length - 2}`
                            : "")
                        : "—"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        r.isCurrentlyActive
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {r.isCurrentlyActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    {r.workload.totalAssigned}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span
                      className={
                        r.workload.stage1Pending > 0 ? "text-yellow-700" : ""
                      }
                    >
                      {r.workload.stage1Pending}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    {r.workload.stage1Completed}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span
                      className={
                        r.workload.availableSlots <= 0 ? "text-red-600" : ""
                      }
                    >
                      {r.workload.totalAssigned}/{r.maxReviewLoad}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(r)}
                        className="text-xs text-blue-600 underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleToggleActive(r)}
                        className={`text-xs underline ${
                          r.isCurrentlyActive ? "text-orange-600" : "text-green-600"
                        }`}
                      >
                        {r.isCurrentlyActive ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Quick Links */}
      <div className="rounded border bg-muted/30 p-3 text-xs text-muted-foreground">
        <p className="font-medium mb-1">Quick Actions</p>
        <div className="flex gap-4">
          <Link href="/admin/invite" className="underline">
            Send Invite Link to Reviewer
          </Link>
          <Link href="/admin/proposals" className="underline">
            Assign Reviewers to Proposals
          </Link>
        </div>
      </div>
    </main>
  );
}

// "use client";
// import { useEffect, useState } from "react";
// import Link from "next/link";

// export default function AdminReviewersPage() {
//   const [reviewers, setReviewers] = useState<any[]>([]);
//   const [form, setForm] = useState({
//     name: "",
//     email: "",
//     department: "",
//     expertise: "",
//     maxReviewLoad: 5,
//   });
//   const [msg, setMsg] = useState("");

//   const load = () =>
//     fetch("/api/admin/reviewers")
//       .then((r) => r.json())
//       .then((d) => setReviewers(d.reviewers ?? []));

//   useEffect(() => {
//     load();
//   }, []);

//   const create = async () => {
//     const res = await fetch("/api/admin/reviewer", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         ...form,
//         expertise: form.expertise
//           .split(",")
//           .map((s) => s.trim())
//           .filter(Boolean),
//       }),
//     });
//     const d = await res.json();
//     setMsg(d.message ?? d.error);
//     load();
//   };

//   return (
//     <main className="mx-auto max-w-5xl space-y-6 p-8">
//       <div className="flex justify-between">
//         <h1 className="text-2xl font-bold">Reviewers</h1>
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
//         <h2 className="font-semibold">Add Reviewer</h2>
//         {[
//           { label: "Name", key: "name", type: "text" },
//           { label: "Email", key: "email", type: "email" },
//           { label: "Department", key: "department", type: "text" },
//           {
//             label: "Expertise (comma-separated)",
//             key: "expertise",
//             type: "text",
//           },
//         ].map(({ label, key, type }) => (
//           <div key={key}>
//             <label className="text-xs font-medium">{label}</label>
//             <input
//               type={type}
//               value={(form as any)[key]}
//               onChange={(e) =>
//                 setForm((f) => ({ ...f, [key]: e.target.value }))
//               }
//               className="mt-0.5 w-full rounded border px-3 py-1 text-sm"
//             />
//           </div>
//         ))}
//         <div>
//           <label className="text-xs font-medium">Max Review Load</label>
//           <input
//             type="number"
//             value={form.maxReviewLoad}
//             onChange={(e) =>
//               setForm((f) => ({
//                 ...f,
//                 maxReviewLoad: parseInt(e.target.value),
//               }))
//             }
//             className="mt-0.5 w-full rounded border px-3 py-1 text-sm"
//           />
//         </div>
//         <button
//           onClick={create}
//           className="bg-primary text-primary-foreground rounded px-4 py-1 text-sm"
//         >
//           Add Reviewer
//         </button>
//       </div>

//       <table className="w-full border text-sm">
//         <thead className="bg-muted">
//           <tr>
//             {[
//               "Name",
//               "Email",
//               "Dept",
//               "Active",
//               "Assigned",
//               "Pending",
//               "Completed",
//               "Slots",
//             ].map((h) => (
//               <th key={h} className="border px-3 py-2 text-left">
//                 {h}
//               </th>
//             ))}
//           </tr>
//         </thead>
//         <tbody>
//           {reviewers.map((r) => (
//             <tr key={r.userId} className="hover:bg-accent/30 border-b">
//               <td className="px-3 py-2">{r.name}</td>
//               <td className="px-3 py-2 text-xs">{r.email}</td>
//               <td className="px-3 py-2">{r.department ?? "—"}</td>
//               <td className="px-3 py-2">{r.isCurrentlyActive ? "✅" : "❌"}</td>
//               <td className="px-3 py-2">{r.workload.totalAssigned}</td>
//               <td className="px-3 py-2">{r.workload.stage1Pending}</td>
//               <td className="px-3 py-2">{r.workload.stage1Completed}</td>
//               <td className="px-3 py-2">{r.workload.availableSlots}</td>
//             </tr>
//           ))}
//         </tbody>
//       </table>
//       <p className="text-muted-foreground text-xs">
//         UserIds for assignment (copy from here):{" "}
//         {reviewers.map((r) => r.userId).join(", ")}
//       </p>
//     </main>
//   );
// } 