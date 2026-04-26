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

  // const [cycles, setCycles] = useState<Cycle[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);

  const [fullProposal, setFullProposal] = useState<File | null>(null);
  const [grantTemplate, setGrantTemplate] = useState<File | null>(null);
  const [supplementary, setSupplementary] = useState<File[]>([]);

  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [activeCycle, setActiveCycle] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [noCycleError, setNoCycleError] = useState(false);

  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => {
        const active = (d.cycles ?? []).find((c: any) => c.isActive);
        if (active) {
          setActiveCycle(active);
          setField("cycleId", active.id); // auto-fill hidden field
        } else {
          setNoCycleError(true);
        }
      });
  }, []);

  // useEffect(() => {
  //   fetch("/api/me")
  //     .then((r) => r.json())
  //     .then((user) => {
  //       setForm((prev) => ({
  //         ...prev,
  //         piName: user.name ?? "",
  //         piEmail: user.email ?? "",
  //         piDepartment: user.department ?? "",
  //       }));
  //     });
  // }, []);
  // Auto-fill PI info from logged-in user — add this useEffect
  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((user) => {
        setForm((prev) => ({
          ...prev,
          piName: prev.piName || user.name || "",
          piEmail: prev.piEmail || user.email || "",
          piDepartment: prev.piDepartment || user.department || "",
        }));
      })
      .catch(() => {}); // Silent fail — fields can still be typed
  }, []);

  // useEffect(() => {
  //   fetch("/api/admin/grant-cycle")
  //     .then((r) => r.json())
  //     .then((d) => setCycles(d.cycles ?? []));
  // }, []);

  const submitValidationError = useMemo(() => {
    if (!form.title.trim()) return "Proposal title is required.";
    // if (!form.piName.trim()) return "PI name is required.";
    // if (!form.piEmail.trim()) return "PI email is required.";
    // if (!form.piDepartment.trim()) return "Department is required.";
    // if (!form.cycleId) return "Please select a grant cycle.";

    if (form.fundRequested && Number(form.fundRequested) < 0) {
      return "Fund requested cannot be negative.";
    }

    return "";
  }, [form]);

  const draftValidationError = useMemo(() => {
    if (!form.title.trim()) return "Draft requires at least a proposal title.";
    // if (!form.cycleId) return "Draft requires a selected grant cycle.";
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
        <p className="text-muted-foreground text-sm">
          Complete the proposal details, select a grant cycle, and upload the
          required documents. You can create as many separate proposals as you
          need (each has its own code and files).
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

      <section className="bg-card rounded-xl border p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-foreground text-lg font-semibold">
            Proposal Metadata
          </h2>
          <p className="text-muted-foreground text-sm">
            Basic information about the proposal and the selected funding cycle.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Proposal Title *" span="md:col-span-2">
            <input
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              placeholder="Enter proposal title"
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>
          {noCycleError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              No active grant cycle. Proposals cannot be submitted at this time.
              Please contact the SRC Chair.
            </div>
          )}
          {activeCycle && (
            <Field label="Grant Cycle">
              <div className="border-input bg-muted text-foreground h-11 w-full rounded-md border px-3 py-2 text-sm">
                {activeCycle.title}{" "}
                <span className="text-xs text-green-700">(Active)</span>
              </div>
            </Field>
          )}
          {/* <Field label="Grant Cycle *">
            <select
              value={form.cycleId}
              onChange={(e) => setField("cycleId", e.target.value)}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            >
              <option value="">Select cycle</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </Field> */}

          <Field label="Fund Requested (BDT)">
            <input
              type="number"
              min={0}
              value={form.fundRequested}
              onChange={(e) => setField("fundRequested", e.target.value)}
              placeholder="e.g. 250000"
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>
        </div>
      </section>

      <section className="bg-card rounded-xl border p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-foreground text-lg font-semibold">
            Principal Investigator Details
          </h2>
          <p className="text-muted-foreground text-sm">
            Information about the principal investigator responsible for the
            proposal.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* <Field label="PI Name *">
            <input
              value={form.piName}
              onChange={(e) => setField("piName", e.target.value)}
              placeholder="Enter PI full name"
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>

          <Field label="PI Email *">
            <input
              type="email"
              value={form.piEmail}
              onChange={(e) => setField("piEmail", e.target.value)}
              placeholder="Enter PI email"
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>

          <Field label="Department *">
            <input
              value={form.piDepartment}
              onChange={(e) => setField("piDepartment", e.target.value)}
              placeholder="Enter department"
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field> */}
          <Field label="PI Name">
            <input
              value={form.piName}
              readOnly
              className="border-input bg-muted text-foreground h-11 w-full cursor-not-allowed rounded-md border px-3 text-sm opacity-75"
            />
            <p className="text-muted-foreground text-xs">
              To change, update your{" "}
              <a href="/profile" className="underline">
                profile
              </a>
              .
            </p>
          </Field>

          <Field label="PI Email">
            <input
              value={form.piEmail}
              readOnly
              className="border-input bg-muted text-foreground h-11 w-full cursor-not-allowed rounded-md border px-3 text-sm opacity-75"
            />
            <p className="text-muted-foreground text-xs">
              To change, update your{" "}
              <a href="/profile" className="underline">
                profile
              </a>
              .
            </p>
          </Field>

          <Field label="PI Department">
            <input
              value={form.piDepartment}
              readOnly
              className="border-input bg-muted text-foreground h-11 w-full cursor-not-allowed rounded-md border px-3 text-sm opacity-75"
            />
            <p className="text-muted-foreground text-xs">
              To change, update your{" "}
              <a href="/profile" className="underline">
                profile
              </a>
              .
            </p>
          </Field>

          <Field label="Co-Investigators (comma-separated)">
            <input
              value={form.coInvestigators}
              onChange={(e) => setField("coInvestigators", e.target.value)}
              placeholder="e.g. Dr. A, Dr. B"
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>
        </div>
      </section>

      <section className="bg-card rounded-xl border p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-foreground text-lg font-semibold">
            Supporting Documents
          </h2>
          <p className="text-muted-foreground text-sm">
            Upload the main proposal file and any required grant template
            document.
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
          <h3 className="text-foreground font-medium">
            Supplementary documents
          </h3>
          <p className="text-muted-foreground mt-1 text-xs">
            Optional — add as many supporting files as you need (PDF, Word,
            etc.).
          </p>
          <label className="border-border bg-background mt-3 inline-flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium">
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
            <ul className="text-muted-foreground mt-2 text-sm">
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
          className="border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-medium transition disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Save as Draft"}
        </button>

        <button
          onClick={() => handleSave("SUBMITTED")}
          disabled={submitting}
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-medium shadow-sm transition disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Proposal"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/pi/dashboard")}
          className="border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-medium transition"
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
      <label className="text-foreground text-sm font-medium">{label}</label>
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
        <div className="bg-background rounded-md border p-2">
          <UploadCloud className="text-muted-foreground size-5" />
        </div>
        <div>
          <h3 className="text-foreground font-medium">{title}</h3>
          <p className="text-muted-foreground text-xs">{subtitle}</p>
        </div>
      </div>

      <label className="border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground inline-flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition">
        <FileText className="size-4" />
        Choose File
        <input
          type="file"
          accept={accept}
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
          className="hidden"
        />
      </label>

      <p className="text-muted-foreground mt-3 text-sm">
        {file ? file.name : "No file selected"}
      </p>
    </div>
  );
}
