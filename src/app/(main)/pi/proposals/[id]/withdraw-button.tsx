"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function WithdrawButton({ proposalId }: { proposalId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleWithdraw = async () => {
    setLoading(true);
    const res = await fetch(`/api/pi/proposals/${proposalId}`, {
      method: "DELETE",
    });
    const d = await res.json();
    setLoading(false);
    if (res.ok) {
      router.push("/pi/proposals");
      router.refresh();
    } else {
      alert(d.error ?? "Failed to withdraw");
    }
  };

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className="inline-flex h-10 items-center justify-center rounded-md border border-red-300 bg-red-50 px-4 text-sm font-medium text-red-700 hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
      >
        Withdraw Proposal
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-red-600">Are you sure?</span>
      <button
        onClick={handleWithdraw}
        disabled={loading}
        className="inline-flex h-9 items-center justify-center rounded-md bg-red-600 px-4 text-xs font-medium text-white disabled:opacity-50"
      >
        {loading ? "Withdrawing…" : "Yes, withdraw"}
      </button>
      <button
        onClick={() => setConfirming(false)}
        className="inline-flex h-9 items-center justify-center rounded-md border px-4 text-xs font-medium"
      >
        Cancel
      </button>
    </div>
  );
}
