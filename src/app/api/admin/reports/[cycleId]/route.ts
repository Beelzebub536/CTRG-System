import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

type ProposalWithRelations = Prisma.ProposalGetPayload<{
  include: {
    assignments: {
      include: {
        reviewer: {
          include: {
            user: {
              select: {
                name: true;
              };
            };
          };
        };
        stage1Review: true;
        stage2Review: true;
      };
    };
  };
}>;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ cycleId: string }> },
) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!(session.user.roles as string[]).includes("SRC_CHAIR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { cycleId } = await params;

  const cycle = await prisma.grantCycle.findUnique({
    where: { id: cycleId },
  });

  if (!cycle) {
    return NextResponse.json({ error: "Cycle not found" }, { status: 404 });
  }

  const proposals: ProposalWithRelations[] = await prisma.proposal.findMany({
    where: { cycleId, isDeleted: false },
    include: {
      assignments: {
        include: {
          reviewer: {
            include: {
              user: { select: { name: true } },
            },
          },
          stage1Review: true,
          stage2Review: true,
        },
      },
    },
  });

  // ✅ Status counts
  const statusCounts: Record<string, number> = {};
  for (const p of proposals) {
    statusCounts[p.status] = (statusCounts[p.status] ?? 0) + 1;
  }

  const totalProposals = proposals.length;

  const stage1Accepted = proposals.filter((p) =>
    [
      "ACCEPTED__NO_CORRECTIONS",
      "TENTATIVELY_ACCEPTED",
      "REVISION_REQUESTED",
      "REVISED_PROPOSAL_SUBMITTED",
      "UNDER_STAGE_2_REVIEW",
      "FINAL_ACCEPTED",
    ].includes(p.status),
  ).length;

  const finalAccepted = proposals.filter(
    (p) => p.status === "FINAL_ACCEPTED",
  ).length;

  const finalRejected = proposals.filter(
    (p) => p.status === "FINAL_REJECTED",
  ).length;

  // ✅ Reviewer workloads
  const reviewerMap: Record<
    string,
    { name: string; total: number; completed: number }
  > = {};

  for (const p of proposals) {
    for (const asgn of p.assignments) {
      const reviewerId = asgn.reviewerProfileId;
      const name = asgn.reviewer.user.name;

      if (!reviewerMap[reviewerId]) {
        reviewerMap[reviewerId] = { name, total: 0, completed: 0 };
      }

      reviewerMap[reviewerId].total++;

      if (asgn.stage1Review?.status === "SUBMITTED") {
        reviewerMap[reviewerId].completed++;
      }
    }
  }

  return NextResponse.json({
    cycle,
    report: {
      totalProposals,
      statusBreakdown: statusCounts,

      stage1AcceptanceRate:
        totalProposals > 0
          ? ((stage1Accepted / totalProposals) * 100).toFixed(1) + "%"
          : "N/A",

      finalAcceptanceRate:
        totalProposals > 0
          ? ((finalAccepted / totalProposals) * 100).toFixed(1) + "%"
          : "N/A",

      finalAccepted,
      finalRejected,

      reviewerWorkloads: Object.values(reviewerMap),

      totalFundingApproved: proposals
        .filter((p) => p.status === "FINAL_ACCEPTED")
        .reduce((s, p) => s + Number(p.finalGrantAmount ?? 0), 0),
    },

    proposals: proposals.map((p) => {
      const avgScore =
        p.assignments.length > 0
          ? p.assignments.reduce(
              (sum, a) => sum + (a.stage1Review?.totalScore ?? 0),
              0,
            ) / p.assignments.length
          : null;

      return {
        id: p.id,
        proposalCode: p.proposalCode,
        title: p.title,
        piName: p.piName,
        piDepartment: p.piDepartment,
        status: p.status,
        stage1Decision: p.stage1Decision,
        finalDecision: p.finalDecision,
        finalGrantAmount: p.finalGrantAmount,
        averageScore: avgScore ? avgScore.toFixed(1) : null,
      };
    }),
  });
}
