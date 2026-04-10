"use client";

import { useState } from "react";

export default function InvitePage() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("REVIEWER");
  const [link, setLink] = useState("");

  const createInvite = async () => {
    const res = await fetch("/api/admin/invite-reviewer", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, role }),
    });

    const data = await res.json();
    setLink(data.inviteLink);
  };

  return (
    <div className="p-6 space-y-4">
      <h1>Create Invitation</h1>

      <input
        placeholder="Email"
        className="border p-2"
        onChange={(e) => setEmail(e.target.value)}
      />

      <select
        className="border p-2"
        onChange={(e) => setRole(e.target.value)}
      >
        <option value="REVIEWER">Reviewer</option>
        <option value="SRC_CHAIR">SRC Chair</option>
        <option value="PI">PI</option>
      </select>

      <button onClick={createInvite} className="border px-4 py-2">
        Generate Link
      </button>

      {link && (
        <div className="break-all text-black border p-2 bg-gray-100">
          {link}
        </div>
      )}
    </div>
  );
}