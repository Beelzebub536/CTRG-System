"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Cycle = { id: string; title: string };
type PIUser = {
  userId: string;
  name: string;
  email: string;
  department: string | null;
};

export default function AdminNewProposalPage() {
  const router = useRouter();
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [piUsers, setPiUsers] = useState<PIUser[]>([]);
  const [form, setForm] = useState({
    title: "",
    piName: "",
    piEmail: "",
    piDepartment: "",
    cycleId: "",
    fundRequested: "",
    coInvestigators: "",
  });
  const [fullProposal, setFullProposal] = useState<File | null>(null);
  const [grantTemplate, setGrantTemplate] = useState<File | null>(null);
  const [supplementary, setSupplementary] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => setCycles(d.cycles ?? []));
    fetch("/api/admin/pi-users")
      .then((r) => r.json())
      .then((d) => setPiUsers(d.users ?? []));
  }, []);

  const setField = (k: keyof typeof form, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handlePISelect = (userId: string) => {
    const pi = piUsers.find((p) => p.userId === userId);
    if (pi)
      setForm((f) => ({
        ...f,
        piName: pi.name,
        piEmail: pi.email,
        piDepartment: pi.department ?? "",
      }));
  };

  const handleSave = async (status: "DRAFT" | "SUBMITTED") => {
    if (
      !form.title.trim() ||
      !form.piName.trim() ||
      !form.piEmail.trim() ||
      !form.cycleId
    ) {
      setError("Title, PI info, and grant cycle are required.");
      return;
    }
    setSubmitting(true);
    setError("");
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v) fd.append(k, v);
    });
    fd.append("status", status);
    if (fullProposal) fd.append("fullProposal", fullProposal);
    if (grantTemplate) fd.append("grantTemplate", grantTemplate);
    supplementary.forEach((f) => fd.append("supplementary", f));

    const res = await fetch("/api/admin/proposals/create-for-pi", {
      method: "POST",
      body: fd,
    });
    const d = await res.json();
    setSubmitting(false);
    if (res.ok) {
      setMsg("Proposal created!");
      setTimeout(() => router.push(`/admin/proposals/${d.proposalId}`), 900);
    } else {
      setError(d.error ?? "Failed");
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-[#061742] dark:text-white">
        Create Proposal (on behalf of PI)
      </h1>
      {msg && (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="bg-card space-y-4 rounded-xl border p-6 shadow-sm">
        <h2 className="font-semibold">Principal Investigator</h2>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">
            Select existing PI (optional auto-fill)
          </label>
          <select
            onChange={(e) => handlePISelect(e.target.value)}
            className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
          >
            <option value="">— Enter manually below —</option>
            {piUsers.map((p) => (
              <option key={p.userId} value={p.userId}>
                {p.name} ({p.email})
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">PI Name *</label>
            <input
              value={form.piName}
              onChange={(e) => setField("piName", e.target.value)}
              className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">PI Email *</label>
            <input
              type="email"
              value={form.piEmail}
              onChange={(e) => setField("piEmail", e.target.value)}
              className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Department *</label>
            <input
              value={form.piDepartment}
              onChange={(e) => setField("piDepartment", e.target.value)}
              className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
            />
          </div>
        </div>
      </section>

      <section className="bg-card space-y-4 rounded-xl border p-6 shadow-sm">
        <h2 className="font-semibold">Proposal Details</h2>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Proposal Title *</label>
          <input
            value={form.title}
            onChange={(e) => setField("title", e.target.value)}
            className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Grant Cycle *</label>
            <select
              value={form.cycleId}
              onChange={(e) => setField("cycleId", e.target.value)}
              className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
            >
              <option value="">Select cycle</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Fund Requested (BDT)</label>
            <input
              type="number"
              min={0}
              value={form.fundRequested}
              onChange={(e) => setField("fundRequested", e.target.value)}
              className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-sm font-medium">
              Co-Investigators (comma-separated)
            </label>
            <input
              value={form.coInvestigators}
              onChange={(e) => setField("coInvestigators", e.target.value)}
              className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
            />
          </div>
        </div>
      </section>

      <section className="bg-card space-y-4 rounded-xl border p-6 shadow-sm">
        <h2 className="font-semibold">Files</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">
              Full Proposal (.pdf/.doc/.docx)
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setFullProposal(e.target.files?.[0] ?? null)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">
              Grant Template (.pdf/.doc/.docx)
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setGrantTemplate(e.target.files?.[0] ?? null)}
              className="text-sm"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">
            Supplementary Files (multiple)
          </label>
          <input
            type="file"
            multiple
            accept=".pdf,.doc,.docx"
            onChange={(e) => setSupplementary(Array.from(e.target.files ?? []))}
            className="text-sm"
          />
          {supplementary.length > 0 && (
            <ul className="text-muted-foreground text-xs">
              {supplementary.map((f) => (
                <li key={f.name}>{f.name}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="flex gap-3">
        <button
          onClick={() => handleSave("DRAFT")}
          disabled={submitting}
          className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium disabled:opacity-50"
        >
          Save as Draft
        </button>
        <button
          onClick={() => handleSave("SUBMITTED")}
          disabled={submitting}
          className="bg-primary text-primary-foreground inline-flex h-10 items-center justify-center rounded-md px-5 text-sm font-medium disabled:opacity-50"
        >
          Submit Proposal
        </button>
      </div>
    </main>
  );
}
