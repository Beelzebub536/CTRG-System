"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { FileText, UploadCloud } from "lucide-react";
import Link from "next/link";

type Cycle = { id: string; title: string };

type ProposalFile = {
  id: string;
  name: string;
  type: string;
};

type LoadedProposal = {
  id: string;
  title: string;
  piName: string;
  piEmail: string;
  piDepartment: string;
  cycleId: string;
  fundRequested: string | number | null;
  coInvestigators: string[];
  status: string;
  files: ProposalFile[];
  cycle?: { title?: string };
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

export default function EditProposalPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [initialStatus, setInitialStatus] = useState<string>("DRAFT");
  const [fullProposal, setFullProposal] = useState<File | null>(null);
  const [grantTemplate, setGrantTemplate] = useState<File | null>(null);
  const [supplementary, setSupplementary] = useState<File[]>([]);
  const [removeFileIds, setRemoveFileIds] = useState<string[]>([]);

  const [msg, setMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [existingFiles, setExistingFiles] = useState<ProposalFile[]>([]);

  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => setCycles(d.cycles ?? []));
  }, []);

  // Add near the top of the component:
  useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then((user) => {
        setForm((prev) => ({
          ...prev,
          piName: user.name ?? "",
          piEmail: user.email ?? "",
          piDepartment: user.department ?? "",
        }));
      });
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/pi/proposals/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Could not load proposal");
        return r.json();
      })
      .then((d: { proposal: LoadedProposal }) => {
        const p = d.proposal;
        if (p.status !== "DRAFT" && p.status !== "SUBMITTED") {
          setBlocked(true);
          return;
        }
        setExistingFiles(p.files ?? []);
        setInitialStatus(p.status);
        setForm({
          title: p.title,
          piName: p.piName,
          piEmail: p.piEmail,
          piDepartment: p.piDepartment,
          cycleId: p.cycleId,
          fundRequested:
            p.fundRequested != null && p.fundRequested !== ""
              ? String(p.fundRequested)
              : "",
          coInvestigators: p.coInvestigators?.join(", ") ?? "",
        });
      })
      .catch(() => setErrMsg("Failed to load proposal."))
      .finally(() => setLoading(false));
  }, [id]);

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

  const toggleRemoveFile = (fileId: string) => {
    setRemoveFileIds((prev) =>
      prev.includes(fileId)
        ? prev.filter((x) => x !== fileId)
        : [...prev, fileId],
    );
  };

  const handleSave = async (targetStatus: "DRAFT" | "SUBMITTED") => {
    setMsg("");
    setErrMsg("");

    const validationError =
      targetStatus === "SUBMITTED"
        ? submitValidationError
        : draftValidationError;

    if (validationError) {
      setErrMsg(validationError);
      return;
    }

    setSubmitting(true);

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v) fd.append(k, v);
    });
    fd.append("status", targetStatus);
    if (removeFileIds.length > 0) {
      fd.append("removeFileIds", removeFileIds.join(","));
    }

    if (fullProposal) fd.append("fullProposal", fullProposal);
    if (grantTemplate) fd.append("grantTemplate", grantTemplate);
    supplementary.forEach((f) => fd.append("supplementary", f));

    const res = await fetch(`/api/pi/proposals/${id}`, {
      method: "PATCH",
      body: fd,
    });

    const d = await res.json();

    if (res.ok) {
      setMsg(
        targetStatus === "DRAFT"
          ? "Draft saved."
          : "Proposal submitted successfully.",
      );
      setExistingFiles((prev) =>
        prev.filter((f) => !removeFileIds.includes(f.id)),
      );
      setRemoveFileIds([]);
      setFullProposal(null);
      setGrantTemplate(null);
      setSupplementary([]);
      setInitialStatus(d.status ?? targetStatus);
      setTimeout(() => router.push(`/pi/proposals/${id}`), 900);
    } else {
      setErrMsg(d.error ?? "Failed to update proposal.");
    }

    setSubmitting(false);
  };

  if (loading) {
    return (
      <main className="text-muted-foreground mx-auto max-w-5xl p-8 text-center">
        Loading proposal…
      </main>
    );
  }

  if (blocked) {
    return (
      <main className="mx-auto max-w-5xl space-y-4 p-8">
        <p className="text-red-600">This proposal can no longer be edited.</p>
        <Link href="/pi/proposals" className="text-sm underline">
          Back to proposals
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
            Edit Proposal
          </h1>
          <p className="text-muted-foreground text-sm">
            Update your draft or submitted application before review begins.
          </p>
        </div>
        <Link
          href={`/pi/proposals/${id}`}
          className="text-muted-foreground text-sm hover:underline"
        >
          ← Back to details
        </Link>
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
        <h2 className="text-foreground mb-4 text-lg font-semibold">
          Proposal Metadata
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Proposal Title *" span="md:col-span-2">
            <input
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>
          <Field label="Grant Cycle *">
            <select
              value={form.cycleId}
              onChange={(e) => setField("cycleId", e.target.value)}
              disabled={initialStatus !== "DRAFT"}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm disabled:opacity-60"
            >
              <option value="">Select cycle</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            {initialStatus !== "DRAFT" && (
              <p className="text-muted-foreground mt-1 text-xs">
                Cycle cannot be changed after submission.
              </p>
            )}
          </Field>
          <Field label="Fund Requested (BDT)">
            <input
              type="number"
              min={0}
              value={form.fundRequested}
              onChange={(e) => setField("fundRequested", e.target.value)}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>
        </div>
      </section>

      <section className="bg-card rounded-xl border p-6 shadow-sm">
        <h2 className="text-foreground mb-4 text-lg font-semibold">
          Principal Investigator
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {/* <Field label="PI Name *">
            <input
              value={form.piName}
              onChange={(e) => setField("piName", e.target.value)}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>
          <Field label="PI Email *">
            <input
              type="email"
              value={form.piEmail}
              onChange={(e) => setField("piEmail", e.target.value)}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>
          <Field label="Department *">
            <input
              value={form.piDepartment}
              onChange={(e) => setField("piDepartment", e.target.value)}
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
              type="email"
              value={form.piEmail}
              readOnly
              className="border-input bg-muted text-foreground h-11 w-full cursor-not-allowed rounded-md border px-3 text-sm opacity-75"
            />
          </Field>
          <Field label="Department">
            <input
              value={form.piDepartment}
              readOnly
              className="border-input bg-muted text-foreground h-11 w-full cursor-not-allowed rounded-md border px-3 text-sm opacity-75"
            />
          </Field>
          <Field label="Co-Investigators (comma-separated)">
            <input
              value={form.coInvestigators}
              onChange={(e) => setField("coInvestigators", e.target.value)}
              className="border-input bg-background text-foreground h-11 w-full rounded-md border px-3 text-sm"
            />
          </Field>
        </div>
      </section>

      {existingFiles.length > 0 && (
        <section className="bg-card rounded-xl border p-6 shadow-sm">
          <h2 className="text-foreground mb-3 text-lg font-semibold">
            Current files
          </h2>
          <div className="space-y-2">
            {existingFiles.map((f) => (
              <div
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
              >
                <div>
                  <span className="font-medium">{f.name}</span>
                  <span className="text-muted-foreground ml-2 text-xs">
                    {f.type.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <a
                    href={`/api/files/${f.id}`}
                    className="text-primary text-xs underline"
                  >
                    Download
                  </a>
                  {f.type === "SUPPLEMENTARY" && (
                    <label className="flex cursor-pointer items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={removeFileIds.includes(f.id)}
                        onChange={() => toggleRemoveFile(f.id)}
                      />
                      Remove
                    </label>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-card rounded-xl border p-6 shadow-sm">
        <h2 className="text-foreground mb-2 text-lg font-semibold">
          Replace or add files
        </h2>
        <p className="text-muted-foreground mb-5 text-sm">
          Upload a new full proposal or template to replace the current one. Add
          supplementary documents as needed (multiple allowed).
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <UploadField
            title="Full Proposal (replace)"
            subtitle="Leave empty to keep existing"
            file={fullProposal}
            onChange={(file) => setFullProposal(file)}
            accept=".pdf,.doc,.docx"
          />
          <UploadField
            title="Grant template (replace)"
            subtitle="Leave empty to keep existing"
            file={grantTemplate}
            onChange={(file) => setGrantTemplate(file)}
            accept=".pdf,.doc,.docx"
          />
        </div>
        <div className="mt-4 rounded-lg border border-dashed p-4">
          <h3 className="text-foreground font-medium">Supplementary files</h3>
          <p className="text-muted-foreground mt-1 text-xs">
            Add more documents (append to existing).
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
                <li key={f.name + f.size}>{f.name}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        {initialStatus === "DRAFT" && (
          <button
            type="button"
            onClick={() => handleSave("DRAFT")}
            disabled={submitting}
            className="border-border bg-background inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm font-medium disabled:opacity-50"
          >
            {submitting ? "Saving…" : "Save draft"}
          </button>
        )}
        <button
          type="button"
          onClick={() => handleSave("SUBMITTED")}
          disabled={submitting}
          className="bg-primary text-primary-foreground inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-medium shadow-sm disabled:opacity-50"
        >
          {submitting
            ? "Saving…"
            : initialStatus === "DRAFT"
              ? "Submit proposal"
              : "Save changes"}
        </button>
        <button
          type="button"
          onClick={() => router.push(`/pi/proposals/${id}`)}
          className="inline-flex h-11 items-center justify-center rounded-md border px-5 text-sm"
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
      <label className="border-border bg-background inline-flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium">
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
        {file ? file.name : "No new file selected"}
      </p>
    </div>
  );
}
