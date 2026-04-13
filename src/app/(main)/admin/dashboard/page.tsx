"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart3,
  CalendarRange,
  CheckCircle2,
  Clock3,
  FileText,
  Layers3,
  MailPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type DashboardData = {
  proposals: {
    total: number;
    drafts: number;
    submitted: number;
    underStage1: number;
    stage1Rejected: number;
    acceptedNoCorrections: number;
    revisionRequested: number;
    revisedSubmitted: number;
    underStage2: number;
    finalAccepted: number;
    finalRejected: number;
  };
  pendingStage1Reviews: number;
  overdueRevisions: number;
  totalCycles: number;
};

const cardStyles = [
  {
    tone: "border-l-[#061742]",
    tint: "bg-[#061742]/[0.05]",
    icon: "text-[#061742]",
  },
  {
    tone: "border-l-yellow-500",
    tint: "bg-yellow-500/[0.08]",
    icon: "text-yellow-600",
  },
  {
    tone: "border-l-green-600",
    tint: "bg-green-600/[0.08]",
    icon: "text-green-700",
  },
  {
    tone: "border-l-[#183f78]",
    tint: "bg-[#183f78]/[0.06]",
    icon: "text-[#183f78]",
  },
] as const;

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  const quickLinks = [
    {
      href: "/admin/proposals",
      label: "Manage proposals",
      icon: FileText,
    },
    {
      href: "/admin/reviewers",
      label: "Manage reviewers",
      icon: Users,
    },
    {
      href: "/admin/grant-cycles",
      label: "Grant cycles",
      icon: CalendarRange,
    },
    {
      href: "/admin/reports",
      label: "Reports",
      icon: BarChart3,
    },
    {
      href: "/admin/invite",
      label: "Invite users",
      icon: MailPlus,
    },
  ];

  const statCards = data
    ? [
        {
          title: "Total proposals",
          value: data.proposals.total,
          icon: FileText,
          href: "/admin/proposals",
        },
        {
          title: "Under stage 1",
          value: data.proposals.underStage1,
          icon: Clock3,
          href: "/admin/proposals?status=UNDER_STAGE_1_REVIEW",
        },
        {
          title: "Under stage 2",
          value: data.proposals.underStage2,
          icon: Layers3,
          href: "/admin/proposals?status=UNDER_STAGE_2_REVIEW",
        },
        {
          title: "Final accepted",
          value: data.proposals.finalAccepted,
          icon: CheckCircle2,
          href: "/admin/proposals?status=FINAL_ACCEPTED",
        },
      ]
    : [];

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#061742] dark:text-white">
          SRC Chair Dashboard
        </h1>
        <p className="text-muted-foreground">
          Overview of proposal volume, review progress, and decision pipeline.
        </p>
      </section>

      {loading ? (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="space-y-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-16" />
              </CardHeader>
            </Card>
          ))}
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {statCards.map((card, index) => {
            const Icon = card.icon;
            const style = cardStyles[index];

            return (
              <Link key={card.title} href={card.href}>
                <Card
                  className={`group relative overflow-hidden border-l-4 transition hover:-translate-y-0.5 hover:shadow-md ${style.tone}`}
                >
                  <div
                    className={`pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100 ${style.tint}`}
                  />
                  <CardContent className="relative flex items-start justify-between p-6">
                    <div>
                      <p className="text-muted-foreground text-sm font-medium">
                        {card.title}
                      </p>
                      <p className="mt-2 text-4xl font-bold text-[#061742] dark:text-white">
                        {card.value}
                      </p>
                      {card.title === "Total proposals" &&
                        data &&
                        data.proposals.drafts > 0 && (
                          <p className="text-muted-foreground mt-1 text-xs">
                            {data.proposals.drafts} draft
                            {data.proposals.drafts === 1 ? "" : "s"}
                          </p>
                        )}
                    </div>
                    <div className="rounded-lg border bg-white p-3 shadow-sm dark:bg-background">
                      <Icon className={`size-5 ${style.icon}`} />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-2 rounded-md border bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:bg-accent dark:bg-background"
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Queue summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <SummaryRow
              label="Pending stage 1 reviews"
              value={data?.pendingStage1Reviews ?? 0}
            />
            <SummaryRow
              label="Revision requested"
              value={data?.proposals.revisionRequested ?? 0}
            />
            <SummaryRow
              label="Overdue revisions"
              value={data?.overdueRevisions ?? 0}
              danger
            />
            <SummaryRow
              label="Total grant cycles"
              value={data?.totalCycles ?? 0}
            />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}

function SummaryRow({
  label,
  value,
  danger = false,
}: {
  label: string;
  value: number;
  danger?: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-md border px-3 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span className={danger ? "font-semibold text-red-600" : "font-semibold"}>
        {value}
      </span>
    </div>
  );
}