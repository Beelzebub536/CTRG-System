"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function ReviewerDashboardPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch("/api/reviewer/assignments")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) return <p className="p-8">Loading...</p>;

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <h1 className="text-2xl font-bold">Reviewer Dashboard</h1>

      <div className="grid grid-cols-3 gap-4 text-sm">
        {[
          ["Total Assigned", data.summary?.total],
          ["Stage 1 Pending", data.summary?.stage1Pending],
          ["Stage 1 Submitted", data.summary?.stage1Submitted],
        ].map(([label, val]) => (
          <div key={label as string} className="rounded border p-3 text-center">
            <p className="text-2xl font-bold">{val}</p>
            <p className="text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded border p-4">
        <h2 className="font-semibold">My Assignments</h2>
        {data.assignments?.map((a: any) => (
          <div key={a.id} className="space-y-1 rounded border p-3 text-sm">
            <p>
              <b>{a.proposal?.title}</b> —{" "}
              <span className="bg-secondary rounded px-2 py-0.5 text-xs">
                {a.proposal?.status}
              </span>
            </p>
            <p className="text-muted-foreground">
              {a.proposal?.cycle?.title} | PI: {a.proposal?.piName}
            </p>
            <div className="mt-1 flex gap-3">
              {a.stage1Review && (
                <span>
                  Stage 1: <b>{a.stage1Review.status}</b>{" "}
                  {a.stage1Review.totalScore != null
                    ? `(${a.stage1Review.totalScore}/100)`
                    : ""}
                </span>
              )}
              {a.stage2Review && (
                <span>
                  Stage 2: <b>{a.stage2Review.status}</b>
                </span>
              )}
            </div>
            <div className="mt-1 flex gap-2">
              {(!a.stage1Review || a.stage1Review.status !== "SUBMITTED") && (
                <Link
                  href={`/reviewer/review/${a.id}/stage1`}
                  className="text-xs text-blue-600 underline"
                >
                  {a.stage1Review?.status === "DRAFT"
                    ? "Continue Stage 1 Review"
                    : "Start Stage 1 Review"}
                </Link>
              )}
              {a.stage2Review && a.stage2Review.status !== "SUBMITTED" && (
                <Link
                  href={`/reviewer/review/${a.id}/stage2`}
                  className="text-xs text-blue-600 underline"
                >
                  {a.stage2Review.status === "DRAFT"
                    ? "Continue Stage 2 Review"
                    : "Start Stage 2 Review"}
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
