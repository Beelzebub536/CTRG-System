"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function PIDashboardPage() {
  const [proposals, setProposals] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/pi/proposals")
      .then((r) => r.json())
      .then((d) => setProposals(d.proposals ?? []));
  }, []);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <div className="flex justify-between">
        <h1 className="text-2xl font-bold">My Proposals</h1>
        <Link
          href="/pi/proposals/new"
          className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm"
        >
          + New Proposal
        </Link>
      </div>

      {proposals.map((p) => {
        const daysLeft = p.revisionDeadline
          ? Math.ceil(
              (new Date(p.revisionDeadline).getTime() - Date.now()) / 86400000,
            )
          : null;
        return (
          <div key={p.id} className="space-y-1 rounded border p-4">
            <div className="flex justify-between">
              <p className="font-semibold">{p.title}</p>
              <span className="bg-secondary rounded px-2 py-0.5 text-xs">
                {p.status}
              </span>
            </div>
            <p className="text-muted-foreground text-sm">{p.cycle?.title}</p>
            {daysLeft !== null && (
              <p
                className={`text-sm font-medium ${daysLeft <= 2 ? "text-red-600" : "text-yellow-600"}`}
              >
                Revision deadline: {daysLeft} day(s) remaining
              </p>
            )}
            <div className="mt-2 flex gap-3 text-sm">
              <Link
                href={`/pi/proposals/${p.id}`}
                className="text-blue-600 underline"
              >
                View
              </Link>
              {p.status === "REVISION_REQUESTED" && (
                <Link
                  href={`/pi/proposals/${p.id}/revise`}
                  className="text-orange-600 underline"
                >
                  Submit Revision
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </main>
  );
}
