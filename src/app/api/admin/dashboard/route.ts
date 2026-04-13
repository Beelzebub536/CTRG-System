import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [
    total,
    drafts,
    submitted,
    underStage1,
    stage1Rejected,
    acceptedNoCorrections,
    revisionRequested,
    revisedSubmitted,
    underStage2,
    finalAccepted,
    finalRejected,
    pendingStage1Reviews,
    overdueRevisions,
    totalCycles,
  ] = await Promise.all([
    prisma.proposal.count({ where: { isDeleted: false } }),
    prisma.proposal.count({ where: { status: "DRAFT", isDeleted: false } }),
    prisma.proposal.count({ where: { status: "SUBMITTED", isDeleted: false } }),
    prisma.proposal.count({
      where: { status: "UNDER_STAGE_1_REVIEW", isDeleted: false },
    }),
    prisma.proposal.count({
      where: { status: "STAGE_1_REJECTED", isDeleted: false },
    }),
    prisma.proposal.count({
      where: { status: "ACCEPTED__NO_CORRECTIONS", isDeleted: false },
    }),
    prisma.proposal.count({
      where: { status: "REVISION_REQUESTED", isDeleted: false },
    }),
    prisma.proposal.count({
      where: { status: "REVISED_PROPOSAL_SUBMITTED", isDeleted: false },
    }),
    prisma.proposal.count({
      where: { status: "UNDER_STAGE_2_REVIEW", isDeleted: false },
    }),
    prisma.proposal.count({
      where: { status: "FINAL_ACCEPTED", isDeleted: false },
    }),
    prisma.proposal.count({
      where: { status: "FINAL_REJECTED", isDeleted: false },
    }),
    prisma.stage1Review.count({ where: { status: "ASSIGNED" } }),
    prisma.proposal.count({
      where: {
        status: "REVISION_REQUESTED",
        revisionDeadline: { lt: new Date() },
        isDeleted: false,
      },
    }),
    prisma.grantCycle.count(),
  ]);

  return NextResponse.json({
    proposals: {
      total,
      drafts,
      submitted,
      underStage1,
      stage1Rejected,
      acceptedNoCorrections,
      revisionRequested,
      revisedSubmitted,
      underStage2,
      finalAccepted,
      finalRejected,
    },
    pendingStage1Reviews,
    overdueRevisions,
    totalCycles,
  });
}