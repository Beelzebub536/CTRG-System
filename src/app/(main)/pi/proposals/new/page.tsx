"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function NewProposalPage() {
  const router = useRouter();
  const [cycles, setCycles] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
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

  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => setCycles(d.cycles ?? []));
  }, []);

  const submit = async () => {
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v) fd.append(k, v);
    });
    if (fullProposal) fd.append("fullProposal", fullProposal);
    if (grantTemplate) fd.append("grantTemplate", grantTemplate);

    const res = await fetch("/api/pi/proposals", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok) {
      setMsg(`Submitted! Code: ${d.proposalCode}`);
      setTimeout(() => router.push("/pi/dashboard"), 2000);
    } else {
      setMsg(d.error ?? "Error");
    }
  };

  return (
    <main className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-bold">Submit New Proposal</h1>
      {msg && (
        <div className="rounded border border-green-300 bg-green-100 p-3 text-sm">
          {msg}
        </div>
      )}

      {[
        { label: "Proposal Title *", key: "title" },
        { label: "PI Name *", key: "piName" },
        { label: "PI Email *", key: "piEmail" },
        { label: "Department *", key: "piDepartment" },
        { label: "Fund Requested (BDT)", key: "fundRequested" },
        { label: "Co-Investigators (comma-separated)", key: "coInvestigators" },
      ].map(({ label, key }) => (
        <div key={key}>
          <label className="text-sm font-medium">{label}</label>
          <input
            value={(form as any)[key]}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            className="mt-1 w-full rounded border px-3 py-1 text-sm"
          />
        </div>
      ))}

      <div>
        <label className="text-sm font-medium">Grant Cycle *</label>
        <select
          value={form.cycleId}
          onChange={(e) => setForm((f) => ({ ...f, cycleId: e.target.value }))}
          className="mt-1 w-full rounded border px-3 py-1 text-sm"
        >
          <option value="">Select cycle</option>
          {cycles.map((c: any) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-sm font-medium">Full Proposal (PDF)</label>
        <input
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => setFullProposal(e.target.files?.[0] ?? null)}
          className="mt-1 w-full rounded border px-3 py-1 text-sm"
        />
      </div>

      <div>
        <label className="text-sm font-medium">
          Grant Application Template (PDF/Word)
        </label>
        <input
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => setGrantTemplate(e.target.files?.[0] ?? null)}
          className="mt-1 w-full rounded border px-3 py-1 text-sm"
        />
      </div>

      <button
        onClick={submit}
        className="bg-primary text-primary-foreground w-full rounded py-2 text-sm"
      >
        Submit Proposal
      </button>
    </main>
  );
}
