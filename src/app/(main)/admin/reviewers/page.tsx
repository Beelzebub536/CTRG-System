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

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-foreground text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}

export default function AdminReviewersPage() {
  const [reviewers, setReviewers] = useState<Reviewer[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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

  const flash = (ok: boolean, message: string) => {
    if (ok) {
      setMsg(message);
      setErrMsg("");
    } else {
      setErrMsg(message);
      setMsg("");
    }
  };

  // Edit-only submit — userId is always required here (no new reviewer creation)
  const handleSubmit = async () => {
    if (!editingId) return;
    if (!form.name.trim() || !form.email.trim()) {
      return flash(false, "Name and email are required");
    }

    setSubmitting(true);

    const body = {
      userId: editingId,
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

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
            Reviewers
          </h1>
          <p className="text-muted-foreground text-sm">
            Manage reviewer profiles and availability. To add a new reviewer,
            use the{" "}
            <Link href="/admin/invite" className="underline">
              Invite
            </Link>{" "}
            page.
          </p>
        </div>
      </div>

      {msg && (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300">
          {msg}
        </div>
      )}

      {errMsg && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {errMsg}
        </div>
      )}

      {/* Edit form */}
      {showForm && editingId && (
        <section className="bg-card rounded-xl border border-blue-200 p-5 shadow-sm dark:border-blue-500/20">
          <div className="mb-4">
            <h2 className="text-foreground text-lg font-semibold">
              Edit Reviewer
            </h2>
            <p className="text-muted-foreground text-sm">
              Update reviewer information and workload capacity.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Full Name *">
              <input
                type="text"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
              />
            </Field>

            <Field label="Email *">
              <input
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
                className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
              />
            </Field>

            <Field label="Department">
              <input
                type="text"
                value={form.department}
                onChange={(e) =>
                  setForm((f) => ({ ...f, department: e.target.value }))
                }
                className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
              />
            </Field>

            <Field label="Max Review Load">
              <input
                type="number"
                min={1}
                max={20}
                value={form.maxReviewLoad}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    maxReviewLoad: Number(e.target.value),
                  }))
                }
                className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
              />
            </Field>

            <Field label="Expertise (comma-separated)">
              <input
                type="text"
                placeholder="AI, Machine Learning, Data Science"
                value={form.expertise}
                onChange={(e) =>
                  setForm((f) => ({ ...f, expertise: e.target.value }))
                }
                className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
              />
            </Field>

            <Field label="Currently Active">
              <select
                value={form.isCurrentlyActive ? "true" : "false"}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    isCurrentlyActive: e.target.value === "true",
                  }))
                }
                className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </Field>
          </div>

          <div className="mt-5 flex gap-3">
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="bg-primary text-primary-foreground inline-flex h-10 items-center justify-center rounded-md px-5 text-sm font-medium disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Save Changes"}
            </button>
            <button
              onClick={cancelForm}
              className="inline-flex h-10 items-center justify-center rounded-md border px-5 text-sm font-medium"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Reviewer table */}
      {loading ? (
        <div className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm shadow-sm">
          Loading reviewers…
        </div>
      ) : reviewers.length === 0 ? (
        <div className="bg-card text-muted-foreground rounded-xl border p-10 text-center text-sm shadow-sm">
          No reviewers found. Use the Invite page to add reviewers.
        </div>
      ) : (
        <div className="bg-card overflow-x-auto rounded-xl border shadow-sm">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-muted/50">
              <tr className="border-b">
                {[
                  "Reviewer",
                  "Expertise",
                  "Load",
                  "Stage 1",
                  "Stage 2",
                  "Status",
                  "Actions",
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
              {reviewers.map((r) => (
                <tr
                  key={r.userId}
                  className="hover:bg-accent/30 border-b transition-colors"
                >
                  <td className="px-4 py-4">
                    <div className="text-foreground font-medium">{r.name}</div>
                    <div className="text-muted-foreground text-xs">
                      {r.email}
                    </div>
                    {r.department && (
                      <div className="text-muted-foreground text-xs">
                        {r.department}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1">
                      {r.expertise.slice(0, 3).map((e) => (
                        <span
                          key={e}
                          className="bg-muted rounded-full px-2 py-0.5 text-xs"
                        >
                          {e}
                        </span>
                      ))}
                      {r.expertise.length > 3 && (
                        <span className="text-muted-foreground text-xs">
                          +{r.expertise.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-center text-sm">
                    <span className="font-medium">
                      {r.workload.totalAssigned}
                    </span>
                    <span className="text-muted-foreground">
                      /{r.maxReviewLoad}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm">
                    <span className="text-green-600">
                      {r.workload.stage1Completed}✓
                    </span>
                    {" / "}
                    <span className="text-amber-600">
                      {r.workload.stage1Pending}⏳
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm">
                    <span className="text-green-600">
                      {r.workload.stage2Completed}✓
                    </span>
                    {" / "}
                    <span className="text-amber-600">
                      {r.workload.stage2Pending}⏳
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        r.isCurrentlyActive
                          ? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300"
                          : "bg-gray-100 text-gray-600 dark:bg-gray-500/15 dark:text-gray-300"
                      }`}
                    >
                      {r.isCurrentlyActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleEdit(r)}
                        className="border-border bg-background hover:bg-accent inline-flex h-8 items-center justify-center rounded-md border px-3 text-xs font-medium transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleToggleActive(r)}
                        className={`inline-flex h-8 items-center justify-center rounded-md px-3 text-xs font-medium transition ${
                          r.isCurrentlyActive
                            ? "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300"
                            : "border border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-500/20 dark:bg-green-500/10 dark:text-green-300"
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
    </main>
  );
}

// "use client";

// import { useEffect, useState } from "react";
// import Link from "next/link";

// type Reviewer = {
//   userId: string;
//   name: string;
//   email: string;
//   department: string | null;
//   expertise: string[];
//   maxReviewLoad: number;
//   isCurrentlyActive: boolean;
//   workload: {
//     totalAssigned: number;
//     stage1Pending: number;
//     stage1Completed: number;
//     stage2Pending: number;
//     stage2Completed: number;
//     availableSlots: number;
//   };
// };

// const EMPTY_FORM = {
//   name: "",
//   email: "",
//   department: "",
//   expertise: "",
//   maxReviewLoad: 5,
//   isCurrentlyActive: true,
// };

// export default function AdminReviewersPage() {
//   const [reviewers, setReviewers] = useState<Reviewer[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [msg, setMsg] = useState("");
//   const [errMsg, setErrMsg] = useState("");

//   const [form, setForm] = useState(EMPTY_FORM);
//   const [editingId, setEditingId] = useState<string | null>(null);
//   const [showForm, setShowForm] = useState(false);
//   const [submitting, setSubmitting] = useState(false);

//   const load = async () => {
//     setLoading(true);
//     const res = await fetch("/api/admin/reviewers");
//     const d = await res.json();
//     setReviewers(d.reviewers ?? []);
//     setLoading(false);
//   };

//   useEffect(() => {
//     load();
//   }, []);

//   const flash = (ok: boolean, message: string) => {
//     if (ok) {
//       setMsg(message);
//       setErrMsg("");
//     } else {
//       setErrMsg(message);
//       setMsg("");
//     }
//   };

//   const handleSubmit = async () => {
//     if (!form.name.trim() || !form.email.trim()) {
//       return flash(false, "Name and email are required");
//     }

//     setSubmitting(true);

//     const body: any = {
//       name: form.name.trim(),
//       email: form.email.trim(),
//       department: form.department.trim() || undefined,
//       expertise: form.expertise
//         .split(",")
//         .map((s) => s.trim())
//         .filter(Boolean),
//       maxReviewLoad: form.maxReviewLoad,
//       isCurrentlyActive: form.isCurrentlyActive,
//     };

//     if (editingId) body.userId = editingId;

//     const res = await fetch("/api/admin/reviewer", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify(body),
//     });

//     const d = await res.json();
//     flash(res.ok, d.message ?? d.error ?? "Error");

//     if (res.ok) {
//       setForm(EMPTY_FORM);
//       setEditingId(null);
//       setShowForm(false);
//       load();
//     }

//     setSubmitting(false);
//   };

//   const handleEdit = (r: Reviewer) => {
//     setForm({
//       name: r.name,
//       email: r.email,
//       department: r.department ?? "",
//       expertise: r.expertise.join(", "),
//       maxReviewLoad: r.maxReviewLoad,
//       isCurrentlyActive: r.isCurrentlyActive,
//     });
//     setEditingId(r.userId);
//     setShowForm(true);
//     window.scrollTo({ top: 0, behavior: "smooth" });
//   };

//   const handleToggleActive = async (r: Reviewer) => {
//     const res = await fetch("/api/admin/reviewer", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         userId: r.userId,
//         name: r.name,
//         email: r.email,
//         department: r.department,
//         expertise: r.expertise,
//         maxReviewLoad: r.maxReviewLoad,
//         isCurrentlyActive: !r.isCurrentlyActive,
//       }),
//     });

//     const d = await res.json();
//     flash(res.ok, d.message ?? d.error ?? "Error");
//     if (res.ok) load();
//   };

//   const cancelForm = () => {
//     setForm(EMPTY_FORM);
//     setEditingId(null);
//     setShowForm(false);
//     setErrMsg("");
//   };

//   const totalAssignments = reviewers.reduce(
//     (sum, r) => sum + r.workload.totalAssigned,
//     0,
//   );

//   return (
//     <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
//       <div className="flex flex-wrap items-center justify-between gap-4">
//         <div className="space-y-1">
//           <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
//             Reviewers
//           </h1>
//           <p className="text-sm text-muted-foreground">
//             Manage reviewer profiles, workload, and availability.
//           </p>
//         </div>

//         {/* {!showForm && (
//           <button
//             onClick={() => setShowForm(true)}
//             className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
//           >
//             + Add Reviewer
//           </button>
//         )} */}
//       </div>

//       {msg && (
//         <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300">
//           {msg}
//         </div>
//       )}

//       {errMsg && (
//         <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
//           {errMsg}
//         </div>
//       )}

//       {showForm && (
//         <section className="rounded-xl border border-blue-200 bg-card p-5 shadow-sm dark:border-blue-500/20">
//           <div className="mb-4">
//             <h2 className="text-lg font-semibold text-foreground">
//               {editingId ? "Edit Reviewer" : "Add New Reviewer"}
//             </h2>
//             <p className="text-sm text-muted-foreground">
//               Enter reviewer information and workload capacity.
//             </p>
//           </div>

//           <div className="grid gap-4 md:grid-cols-2">
//             <Field label="Full Name *">
//               <input
//                 type="text"
//                 placeholder="Dr. Jane Smith"
//                 value={form.name}
//                 onChange={(e) =>
//                   setForm((f) => ({ ...f, name: e.target.value }))
//                 }
//                 className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
//               />
//             </Field>

//             <Field label="Email *">
//               <input
//                 type="email"
//                 placeholder="jsmith@nsu.edu.bd"
//                 value={form.email}
//                 onChange={(e) =>
//                   setForm((f) => ({ ...f, email: e.target.value }))
//                 }
//                 className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
//               />
//             </Field>

//             <Field label="Department">
//               <input
//                 type="text"
//                 placeholder="Computer Science"
//                 value={form.department}
//                 onChange={(e) =>
//                   setForm((f) => ({ ...f, department: e.target.value }))
//                 }
//                 className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
//               />
//             </Field>

//             <Field label="Expertise (comma-separated)">
//               <input
//                 type="text"
//                 placeholder="Machine Learning, Data Science"
//                 value={form.expertise}
//                 onChange={(e) =>
//                   setForm((f) => ({ ...f, expertise: e.target.value }))
//                 }
//                 className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
//               />
//             </Field>

//             <Field label="Max Review Load">
//               <input
//                 type="number"
//                 min={1}
//                 max={20}
//                 value={form.maxReviewLoad}
//                 onChange={(e) =>
//                   setForm((f) => ({
//                     ...f,
//                     maxReviewLoad: parseInt(e.target.value) || 5,
//                   }))
//                 }
//                 className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
//               />
//             </Field>

//             <div className="flex items-end">
//               <label className="flex items-center gap-3 rounded-md border border-border bg-background px-4 py-3 text-sm text-foreground">
//                 <input
//                   type="checkbox"
//                   checked={form.isCurrentlyActive}
//                   onChange={(e) =>
//                     setForm((f) => ({
//                       ...f,
//                       isCurrentlyActive: e.target.checked,
//                     }))
//                   }
//                 />
//                 Currently Active
//               </label>
//             </div>
//           </div>

//           <div className="mt-5 flex gap-3">
//             <button
//               onClick={handleSubmit}
//               disabled={submitting}
//               className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
//             >
//               {submitting
//                 ? "Saving..."
//                 : editingId
//                   ? "Save Changes"
//                   : "Add Reviewer"}
//             </button>

//             <button
//               onClick={cancelForm}
//               className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
//             >
//               Cancel
//             </button>
//           </div>
//         </section>
//       )}

//       {!loading && (
//         <div className="grid gap-4 sm:grid-cols-3">
//           <SummaryCard
//             label="Total Reviewers"
//             value={String(reviewers.length)}
//           />
//           <SummaryCard
//             label="Active Reviewers"
//             value={String(reviewers.filter((r) => r.isCurrentlyActive).length)}
//           />
//           <SummaryCard
//             label="Total Assignments"
//             value={String(totalAssignments)}
//           />
//         </div>
//       )}

//       {loading ? (
//         <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
//           Loading reviewers...
//         </div>
//       ) : reviewers.length === 0 ? (
//         <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
//           <p>No reviewers yet.</p>
//           <button
//             onClick={() => setShowForm(true)}
//             className="mt-3 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
//           >
//             Add the first reviewer
//           </button>
//         </div>
//       ) : (
//         <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
//           <table className="w-full min-w-[1200px] text-sm">
//             <thead className="bg-muted/50">
//               <tr className="border-b">
//                 {[
//                   "Name",
//                   "Email",
//                   "Department",
//                   "Expertise",
//                   "Status",
//                   "Assigned",
//                   "S1 Pending",
//                   "S1 Done",
//                   "Load",
//                   "Actions",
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
//               {reviewers.map((r) => (
//                 <tr
//                   key={r.userId}
//                   className={`border-b transition-colors hover:bg-accent/30 ${
//                     !r.isCurrentlyActive ? "opacity-75" : ""
//                   }`}
//                 >
//                   <td className="px-4 py-4 font-medium text-foreground">
//                     {r.name}
//                   </td>

//                   <td className="px-4 py-4 text-sm text-muted-foreground">
//                     {r.email}
//                   </td>

//                   <td className="px-4 py-4 text-foreground">
//                     {r.department ?? "—"}
//                   </td>

//                   <td className="max-w-[220px] px-4 py-4 text-sm text-muted-foreground">
//                     <span title={r.expertise.join(", ")}>
//                       {r.expertise.length > 0
//                         ? r.expertise.slice(0, 2).join(", ") +
//                           (r.expertise.length > 2
//                             ? ` +${r.expertise.length - 2}`
//                             : "")
//                         : "—"}
//                     </span>
//                   </td>

//                   <td className="px-4 py-4">
//                     <span
//                       className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
//                         r.isCurrentlyActive
//                           ? "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300"
//                           : "bg-gray-100 text-gray-700 dark:bg-gray-500/15 dark:text-gray-300"
//                       }`}
//                     >
//                       {r.isCurrentlyActive ? "Active" : "Inactive"}
//                     </span>
//                   </td>

//                   <td className="px-4 py-4 text-center font-medium text-foreground">
//                     {r.workload.totalAssigned}
//                   </td>

//                   <td className="px-4 py-4 text-center font-medium">
//                     <span
//                       className={
//                         r.workload.stage1Pending > 0
//                           ? "text-amber-600 dark:text-amber-300"
//                           : "text-foreground"
//                       }
//                     >
//                       {r.workload.stage1Pending}
//                     </span>
//                   </td>

//                   <td className="px-4 py-4 text-center font-medium text-foreground">
//                     {r.workload.stage1Completed}
//                   </td>

//                   <td className="px-4 py-4 text-center font-medium">
//                     <span
//                       className={
//                         r.workload.availableSlots <= 0
//                           ? "text-red-600 dark:text-red-300"
//                           : "text-foreground"
//                       }
//                     >
//                       {r.workload.totalAssigned}/{r.maxReviewLoad}
//                     </span>
//                   </td>

//                   <td className="px-4 py-4">
//                     <div className="flex gap-2">
//                       <button
//                         onClick={() => handleEdit(r)}
//                         className="inline-flex items-center justify-center rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
//                       >
//                         Edit
//                       </button>

//                       <button
//                         onClick={() => handleToggleActive(r)}
//                         className={`inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-medium transition ${
//                           r.isCurrentlyActive
//                             ? "bg-orange-50 text-orange-700 hover:bg-orange-100 dark:bg-orange-500/15 dark:text-orange-300 dark:hover:bg-orange-500/25"
//                             : "bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-500/15 dark:text-green-300 dark:hover:bg-green-500/25"
//                         }`}
//                       >
//                         {r.isCurrentlyActive ? "Deactivate" : "Activate"}
//                       </button>
//                     </div>
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       )}

//       <div className="rounded-xl border bg-card p-4 shadow-sm">
//         <p className="mb-3 text-sm font-semibold text-foreground">
//           Quick Actions
//         </p>
//         <div className="flex flex-wrap gap-3">
//           <Link
//             href="/admin/invite"
//             className="inline-flex items-center justify-center rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
//           >
//             Send Invite Link
//           </Link>

//           <Link
//             href="/admin/proposals"
//             className="inline-flex items-center justify-center rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
//           >
//             Assign Reviewers to Proposals
//           </Link>
//         </div>
//       </div>
//     </main>
//   );
// }

// function Field({
//   label,
//   children,
// }: {
//   label: string;
//   children: React.ReactNode;
// }) {
//   return (
//     <div className="space-y-1.5">
//       <label className="text-sm font-medium text-foreground">{label}</label>
//       {children}
//     </div>
//   );
// }

// function SummaryCard({
//   label,
//   value,
// }: {
//   label: string;
//   value: string;
// }) {
//   return (
//     <div className="rounded-xl border bg-card p-5 shadow-sm">
//       <p className="text-sm text-muted-foreground">{label}</p>
//       <p className="mt-2 text-3xl font-bold text-[#061742] dark:text-white">
//         {value}
//       </p>
//     </div>
//   );
// }
