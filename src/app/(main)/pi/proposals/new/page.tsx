"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, UploadCloud } from "lucide-react";

type Cycle = {
  id: string;
  title: string;
};

const EMPTY_FORM = {
  title: "",
  piName: "",
  piEmail: "",
  piDepartment: "",
  cycleId: "",
  fundRequested: "",
  coInvestigators: "",
};

export default function NewProposalPage() {
  const router = useRouter();

  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);

  const [fullProposal, setFullProposal] = useState<File | null>(null);
  const [grantTemplate, setGrantTemplate] = useState<File | null>(null);
  const [supplementary, setSupplementary] = useState<File[]>([]);

  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => setCycles(d.cycles ?? []));
  }, []);

  const submitValidationError = useMemo(() => {
    if (!form.title.trim()) return "Proposal title is required.";
    if (!form.piName.trim()) return "PI name is required.";
    if (!form.piEmail.trim()) return "PI email is required.";
    if (!form.piDepartment.trim()) return "Department is required.";
    if (!form.cycleId) return "Please select a grant cycle.";

    if (form.fundRequested && Number(form.fundRequested) < 0) {
      return "Fund requested cannot be negative.";
    }

    return "";
  }, [form]);

  const draftValidationError = useMemo(() => {
    if (!form.title.trim()) return "Draft requires at least a proposal title.";
    if (!form.cycleId) return "Draft requires a selected grant cycle.";
    return "";
  }, [form]);

  const setField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (status: "DRAFT" | "SUBMITTED") => {
    setMsg("");
    setErrMsg("");

    const validationError =
      status === "SUBMITTED" ? submitValidationError : draftValidationError;

    if (validationError) {
      setErrMsg(validationError);
      return;
    }

    setSubmitting(true);

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v) fd.append(k, v);
    });

    fd.append("status", status);

    if (fullProposal) fd.append("fullProposal", fullProposal);
    if (grantTemplate) fd.append("grantTemplate", grantTemplate);
    supplementary.forEach((f) => fd.append("supplementary", f));

    const res = await fetch("/api/pi/proposals", {
      method: "POST",
      body: fd,
    });

    const d = await res.json();

    if (res.ok) {
      setMsg(
        status === "DRAFT"
          ? `Draft saved. Proposal code: ${d.proposalCode}`
          : `Submitted successfully. Proposal code: ${d.proposalCode}`,
      );

      setTimeout(() => router.push("/pi/proposals"), 1200);
    } else {
      setErrMsg(d.error ?? "Failed to save proposal.");
    }

    setSubmitting(false);
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
          Submit New Proposal
        </h1>
        <p className="text-sm text-muted-foreground">
          Complete the proposal details, select a grant cycle, and upload the required documents.
          You can create as many separate proposals as you need (each has its own code and files).
        </p>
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

      <section className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-foreground">
            Proposal Metadata
          </h2>
          <p className="text-sm text-muted-foreground">
            Basic information about the proposal and the selected funding cycle.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Proposal Title *" span="md:col-span-2">
            <input
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              placeholder="Enter proposal title"
              className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
            />
          </Field>

          <Field label="Grant Cycle *">
            <select
              value={form.cycleId}
              onChange={(e) => setField("cycleId", e.target.value)}
              className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
            >
              <option value="">Select cycle</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Fund Requested (BDT)">
            <input
              type="number"
              min={0}
              value={form.fundRequested}
              onChange={(e) => setField("fundRequested", e.target.value)}
              placeholder="e.g. 250000"
              className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
            />
          </Field>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-foreground">
            Principal Investigator Details
          </h2>
          <p className="text-sm text-muted-foreground">
            Information about the principal investigator responsible for the proposal.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="PI Name *">
            <input
              value={form.piName}
              onChange={(e) => setField("piName", e.target.value)}
              placeholder="Enter PI full name"
              className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
            />
          </Field>

          <Field label="PI Email *">
            <input
              type="email"
              value={form.piEmail}
              onChange={(e) => setField("piEmail", e.target.value)}
              placeholder="Enter PI email"
              className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
            />
          </Field>

          <Field label="Department *">
            <input
              value={form.piDepartment}
              onChange={(e) => setField("piDepartment", e.target.value)}
              placeholder="Enter department"
              className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
            />
          </Field>

          <Field label="Co-Investigators (comma-separated)">
            <input
              value={form.coInvestigators}
              onChange={(e) => setField("coInvestigators", e.target.value)}
              placeholder="e.g. Dr. A, Dr. B"
              className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm text-foreground"
            />
          </Field>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-foreground">
            Supporting Documents
          </h2>
          <p className="text-sm text-muted-foreground">
            Upload the main proposal file and any required grant template document.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <UploadField
            title="Full Proposal"
            subtitle="PDF, DOC, or DOCX"
            file={fullProposal}
            onChange={(file) => setFullProposal(file)}
            accept=".pdf,.doc,.docx"
          />

          <UploadField
            title="Grant Application Template"
            subtitle="PDF, DOC, or DOCX"
            file={grantTemplate}
            onChange={(file) => setGrantTemplate(file)}
            accept=".pdf,.doc,.docx"
          />
        </div>

        <div className="mt-6 rounded-lg border border-dashed p-4">
          <h3 className="font-medium text-foreground">Supplementary documents</h3>
          <p className="text-muted-foreground mt-1 text-xs">
            Optional — add as many supporting files as you need (PDF, Word, etc.).
          </p>
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium">
            <FileText className="size-4" />
            Choose files
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx"
              onChange={(e) =>
                setSupplementary(Array.from(e.target.files ?? []))
              }
              className="hidden"
            />
          </label>
          {supplementary.length > 0 && (
            <ul className="mt-2 text-sm text-muted-foreground">
              {supplementary.map((f) => (
                <li key={f.name + f.lastModified}>{f.name}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => handleSave("DRAFT")}
          disabled={submitting}
          className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-background px-5 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Save as Draft"}
        </button>

        <button
          onClick={() => handleSave("SUBMITTED")}
          disabled={submitting}
          className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Proposal"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/pi/dashboard")}
          className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-background px-5 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground"
        >
          Cancel
        </button>
      </div>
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

function UploadField({
  title,
  subtitle,
  file,
  onChange,
  accept,
}: {
  title: string;
  subtitle: string;
  file: File | null;
  onChange: (file: File | null) => void;
  accept: string;
}) {
  return (
    <div className="rounded-lg border border-dashed p-4">
      <div className="mb-3 flex items-start gap-3">
        <div className="rounded-md border bg-background p-2">
          <UploadCloud className="size-5 text-muted-foreground" />
        </div>
        <div>
          <h3 className="font-medium text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>

      <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition hover:bg-accent hover:text-accent-foreground">
        <FileText className="size-4" />
        Choose File
        <input
          type="file"
          accept={accept}
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
          className="hidden"
        />
      </label>

      <p className="mt-3 text-sm text-muted-foreground">
        {file ? file.name : "No file selected"}
      </p>
    </div>
  );
}