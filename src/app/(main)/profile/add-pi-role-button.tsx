"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AddPIRoleButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const handleAdd = async () => {
    setLoading(true);
    setMsg("");
    setError("");
    const res = await fetch("/api/me", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "add_pi_role" }),
    });
    const d = await res.json();
    setLoading(false);
    if (res.ok) {
      setMsg("PI role added! Redirecting...");
      // Hard navigate so middleware picks up the new role cookie properly
      setTimeout(() => { window.location.href = "/select-role"; }, 1200);
    } else {
      setError(d.error ?? "Failed to add PI role.");
    }
  };

  return (
    <div className="space-y-2">
      {msg && <p className="text-sm text-green-600">{msg}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        onClick={handleAdd}
        disabled={loading}
        className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
      >
        {loading ? "Adding..." : "Add PI Role to My Account"}
      </button>
    </div>
  );
}