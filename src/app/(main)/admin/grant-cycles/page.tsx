"use client";

import { useEffect, useMemo, useState } from "react";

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
  allowPI: true,
};

type GrantCycle = {
  id: string;
  title: string;
  description?: string | null;
  submissionOpen?: string | null;
  submissionClose?: string | null;
  stage1Start?: string | null;
  stage1End?: string | null;
  stage2Start?: string | null;
  stage2End?: string | null;
  revisionWindowDays: number;
  acceptanceThreshold: number;
  maxReviewers: number;
  isActive: boolean;
  allowPI: boolean;
  _count?: {
    proposals?: number;
  };
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

function formatWindow(start?: string | null, end?: string | null) {
  return `${formatDate(start)} → ${formatDate(end)}`;
}

function toInput(dt: string | null | undefined) {
  return dt ? new Date(dt).toISOString().slice(0, 16) : "";
}

export default function GrantCyclesPage() {
  const [cycles, setCycles] = useState<GrantCycle[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/grant-cycle");
    const d = await res.json();
    setCycles(d.cycles ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const validationError = useMemo(() => {
    if (!form.title.trim()) return "Cycle title is required.";

    const submissionOpen = form.submissionOpen ? new Date(form.submissionOpen) : null;
    const submissionClose = form.submissionClose ? new Date(form.submissionClose) : null;
    const stage1Start = form.stage1Start ? new Date(form.stage1Start) : null;
    const stage1End = form.stage1End ? new Date(form.stage1End) : null;
    const stage2Start = form.stage2Start ? new Date(form.stage2Start) : null;
    const stage2End = form.stage2End ? new Date(form.stage2End) : null;

    if (form.revisionWindowDays < 1) {
      return "Revision window must be at least 1 day.";
    }

    if (form.acceptanceThreshold < 0 || form.acceptanceThreshold > 100) {
      return "Acceptance threshold must be between 0 and 100.";
    }

    if (form.maxReviewers < 1 || form.maxReviewers > 4) {
      return "Max reviewers must be between 1 and 4.";
    }

    if (submissionOpen && submissionClose && submissionOpen >= submissionClose) {
      return "Submission close must be after submission open.";
    }

    if (stage1Start && stage1End && stage1Start >= stage1End) {
      return "Stage 1 end must be after Stage 1 start.";
    }

    if (stage2Start && stage2End && stage2Start >= stage2End) {
      return "Stage 2 end must be after Stage 2 start.";
    }

    if (submissionClose && stage1Start && submissionClose > stage1Start) {
      return "Stage 1 cannot start before submissions close.";
    }

    if (stage1End && stage2Start && stage1End > stage2Start) {
      return "Stage 2 cannot start before Stage 1 ends.";
    }

    return "";
  }, [form]);

  const save = async () => {
    setMsg("");
    setErrMsg("");

    if (validationError) {
      setErrMsg(validationError);
      return;
    }

    setSubmitting(true);

    const body: Record<string, unknown> = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      revisionWindowDays: form.revisionWindowDays,
      acceptanceThreshold: form.acceptanceThreshold,
      maxReviewers: form.maxReviewers,
      isActive: form.isActive,
      allowPI: form.allowPI,
    };

    if (form.id) body.id = form.id;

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

    if (res.ok) {
      setMsg(d.message ?? "Grant cycle saved.");
      setForm(EMPTY);
      setShowForm(false);
      load();
    } else {
      setErrMsg(d.error ?? "Failed to save grant cycle.");
    }

    setSubmitting(false);
  };

  const editCycle = (c: GrantCycle) => {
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
      allowPI: c.allowPI ?? true,
    });
    setShowForm(true);
    setMsg("");
    setErrMsg("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelForm = () => {
    setForm(EMPTY);
    setShowForm(false);
    setErrMsg("");
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
            Grant Cycles
          </h1>
          <p className="text-sm text-muted-foreground">
            Configure submission windows, review stages, and cycle-level limits.
          </p>
        </div>

        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            + New Cycle
          </button>
        )}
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

      {showForm && (
        <section className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-foreground">
              {form.id ? "Edit Grant Cycle" : "Create New Grant Cycle"}
            </h2>
            <p className="text-sm text-muted-foreground">
              Define the lifecycle of submissions, Stage 1 review, Stage 2 review, and revision timing.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Cycle Title *" span="md:col-span-2">
              <input
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="CTRG 2025–2026"
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <Field label="Description" span="md:col-span-2">
              <textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={3}
                className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm text-foreground"
                placeholder="Optional notes about this funding cycle"
              />
            </Field>

            <Field label="Submission Opens">
              <input
                type="datetime-local"
                value={form.submissionOpen}
                onChange={(e) => set("submissionOpen", e.target.value)}
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <Field label="Submission Closes">
              <input
                type="datetime-local"
                value={form.submissionClose}
                onChange={(e) => set("submissionClose", e.target.value)}
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <Field label="Stage 1 Review Start">
              <input
                type="datetime-local"
                value={form.stage1Start}
                onChange={(e) => set("stage1Start", e.target.value)}
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <Field label="Stage 1 Review End">
              <input
                type="datetime-local"
                value={form.stage1End}
                onChange={(e) => set("stage1End", e.target.value)}
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <Field label="Stage 2 Review Start">
              <input
                type="datetime-local"
                value={form.stage2Start}
                onChange={(e) => set("stage2Start", e.target.value)}
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <Field label="Stage 2 Review End">
              <input
                type="datetime-local"
                value={form.stage2End}
                onChange={(e) => set("stage2End", e.target.value)}
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <Field label="Revision Window (days)">
              <input
                type="number"
                min={1}
                value={form.revisionWindowDays}
                onChange={(e) =>
                  set("revisionWindowDays", parseInt(e.target.value) || 1)
                }
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <Field label="Acceptance Threshold (%)">
              <input
                type="number"
                min={0}
                max={100}
                value={form.acceptanceThreshold}
                onChange={(e) =>
                  set("acceptanceThreshold", parseFloat(e.target.value) || 0)
                }
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <Field label="Max Reviewers (1–4)">
              <input
                type="number"
                min={1}
                max={4}
                value={form.maxReviewers}
                onChange={(e) =>
                  set("maxReviewers", parseInt(e.target.value) || 1)
                }
                className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
              />
            </Field>

            <div className="flex flex-col gap-3 md:col-span-2">
              <label className="flex items-center gap-3 rounded-md border border-border bg-background px-4 py-3 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                />
                Set as Active Cycle
              </label>
              <label className="flex items-center gap-3 rounded-md border border-border bg-background px-4 py-3 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={form.allowPI}
                  onChange={(e) => set("allowPI", e.target.checked)}
                />
                Allow PIs to submit their own proposals (if off, only SRC Chair can submit on behalf of applicants)
              </label>
            </div>
          </div>

          <div className="mt-5 flex gap-3">
            <button
              onClick={save}
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
            >
              {submitting
                ? "Saving..."
                : form.id
                  ? "Save Changes"
                  : "Create Cycle"}
            </button>

            <button
              onClick={cancelForm}
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {loading ? (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground shadow-sm">
          Loading grant cycles...
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
          <table className="w-full min-w-[1100px] text-sm">
            <thead className="bg-muted/50">
              <tr className="border-b">
                {[
                  "Title",
                  "Active",
                  "PI submit",
                  "Stage 1 Window",
                  "Stage 2 Window",
                  "Threshold",
                  "Max Rev",
                  "Proposals",
                  "Edit",
                ].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-4 text-left text-sm font-semibold text-foreground"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {cycles.map((c) => (
                <tr
                  key={c.id}
                  className="border-b transition-colors hover:bg-accent/30"
                >
                  <td className="px-4 py-4 font-medium text-foreground">
                    <div>{c.title}</div>
                    {c.description && (
                      <div className="mt-1 max-w-[280px] truncate text-xs text-muted-foreground">
                        {c.description}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-4">
                    {c.isActive ? (
                      <span className="inline-flex rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-500/15 dark:text-green-300">
                        Active
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>

                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {c.allowPI !== false ? "Yes" : "No"}
                  </td>

                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {formatWindow(c.stage1Start, c.stage1End)}
                  </td>

                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {formatWindow(c.stage2Start, c.stage2End)}
                  </td>

                  <td className="px-4 py-4 font-medium text-foreground">
                    {c.acceptanceThreshold}%
                  </td>

                  <td className="px-4 py-4 font-medium text-foreground">
                    {c.maxReviewers}
                  </td>

                  <td className="px-4 py-4 font-medium text-foreground">
                    {c._count?.proposals ?? 0}
                  </td>

                  <td className="px-4 py-4">
                    <button
                      onClick={() => editCycle(c)}
                      className="inline-flex items-center justify-center rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}

              {cycles.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    No grant cycles created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

function Field({
  label,
  children,
  span = "",
}: {
  label: string;
  children: React.ReactNode;
  span?: string;
}) {
  return (
    <div className={`space-y-1.5 ${span}`}>
      <label className="text-sm font-medium text-foreground">{label}</label>
      {children}
    </div>
  );
}