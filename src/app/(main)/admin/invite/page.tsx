"use client";

import { useEffect, useState } from "react";

type Cycle = { id: string; title: string; isActive: boolean };

export default function InvitePage() {
  const [email, setEmail] = useState("");
  const [cycleId, setCycleId] = useState("");
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [link, setLink] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/admin/grant-cycle")
      .then((r) => r.json())
      .then((d) => {
        const list: Cycle[] = d.cycles ?? [];
        setCycles(list);
        const active = list.find((c) => c.isActive);
        if (active) setCycleId(active.id);
        else if (list[0]) setCycleId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const createInvite = async () => {
    setErr("");
    setMsg("");
    setLink("");
    setLoading(true);
    const res = await fetch("/api/admin/invite-reviewer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role: "REVIEWER", cycleId }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setErr(data.error ?? "Failed to create invitation");
      return;
    }

    setMsg(data.message ?? "Invitation sent!");
    setLink(data.inviteLink ?? "");
  };

  return (
    <div className="mx-auto max-w-xl space-y-6 p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-[#061742] dark:text-white">
          Invite Reviewer
        </h1>
        <p className="text-muted-foreground text-sm">
          Send a reviewer invitation scoped to the active grant cycle. The
          invitation link expires in 72 hours. Recipients must sign up or sign
          in using the invited email address.
        </p>
      </div>

      <div className="bg-card flex flex-col gap-4 rounded-xl border p-5 shadow-sm">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Grant Cycle</label>
          <select
            className="border-input bg-background mt-1 h-11 w-full rounded-md border px-3 text-sm"
            value={cycleId}
            onChange={(e) => setCycleId(e.target.value)}
          >
            {cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
                {c.isActive ? " (active)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Reviewer Email</label>
          <input
            type="email"
            placeholder="reviewer@nsu.edu.bd"
            className="border-input bg-background h-11 w-full rounded-md border px-3 text-sm"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <button
          type="button"
          onClick={createInvite}
          disabled={loading || !cycleId || !email.trim()}
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-medium shadow-sm transition disabled:opacity-50"
        >
          {loading ? "Sending…" : "Send Invitation Email"}
        </button>
      </div>

      {msg && (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300">
          {msg}
        </div>
      )}

      {err && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {err}
        </div>
      )}

      {link && (
        <div className="bg-muted/50 space-y-1 rounded-md border p-4 text-sm">
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            Invitation Link (also emailed)
          </p>
          <p className="font-mono text-xs break-all">{link}</p>
        </div>
      )}
    </div>
  );
}

// "use client";

// import { useEffect, useState } from "react";

// type Cycle = { id: string; title: string; isActive: boolean };

// export default function InvitePage() {
//   const [email, setEmail] = useState("");
//   const [role, setRole] = useState("REVIEWER");
//   const [cycleId, setCycleId] = useState("");
//   const [cycles, setCycles] = useState<Cycle[]>([]);
//   const [link, setLink] = useState("");
//   const [err, setErr] = useState("");
//   const [loading, setLoading] = useState(false);

//   useEffect(() => {
//     fetch("/api/admin/grant-cycle")
//       .then((r) => r.json())
//       .then((d) => {
//         const list: Cycle[] = d.cycles ?? [];
//         setCycles(list);
//         const active = list.find((c) => c.isActive);
//         if (active) setCycleId(active.id);
//         else if (list[0]) setCycleId(list[0].id);
//       })
//       .catch(() => {});
//   }, []);

//   const createInvite = async () => {
//     setErr("");
//     setLoading(true);
//     const res = await fetch("/api/admin/invite-reviewer", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//       },
//       body: JSON.stringify({ email, role, cycleId }),
//     });

//     const data = await res.json();
//     setLoading(false);

//     if (!res.ok) {
//       setErr(data.error ?? "Failed to create invitation");
//       setLink("");
//       return;
//     }

//     setLink(data.inviteLink ?? "");
//   };

//   return (
//     <div className="space-y-4 p-6">
//       <h1 className="text-2xl font-semibold text-[#061742]">Invite users</h1>
//       <p className="text-muted-foreground max-w-xl text-sm">
//         Invitations are scoped to a grant cycle. The same email receives the same link until the
//         invitation expires (72 hours). Recipients must sign up or sign in with the invited email.
//       </p>

//       <div className="flex max-w-md flex-col gap-3">
//         <label className="text-sm font-medium">
//           Grant cycle
//           <select
//             className="border-input mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
//             value={cycleId}
//             onChange={(e) => setCycleId(e.target.value)}
//           >
//             {cycles.map((c) => (
//               <option key={c.id} value={c.id}>
//                 {c.title}
//                 {c.isActive ? " (active)" : ""}
//               </option>
//             ))}
//           </select>
//         </label>

//         <input
//           type="email"
//           placeholder="Email"
//           className="border-input rounded-md border bg-background px-3 py-2 text-sm"
//           value={email}
//           onChange={(e) => setEmail(e.target.value)}
//         />

//         <select
//           className="border-input rounded-md border bg-background px-3 py-2 text-sm"
//           value={role}
//           onChange={(e) => setRole(e.target.value)}
//         >
//           <option value="REVIEWER">Reviewer</option>
//           <option value="PI">Principal Investigator</option>
//         </select>

//         <button
//           type="button"
//           onClick={createInvite}
//           disabled={loading || !cycleId || !email.trim()}
//           className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
//         >
//           {loading ? "Sending…" : "Send invitation email"}
//         </button>
//       </div>

//       {err && (
//         <div className="max-w-md rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
//           {err}
//         </div>
//       )}

//       {link && (
//         <div className="max-w-xl break-all rounded-md border bg-muted/50 p-3 text-sm">
//           <div className="text-muted-foreground mb-1 text-xs">Invitation link (also emailed)</div>
//           {link}
//         </div>
//       )}
//     </div>
//   );
// }
