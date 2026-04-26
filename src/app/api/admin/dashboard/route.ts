import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";

export async function GET(_req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const activeCycle = await prisma.grantCycle.findFirst({
    where: { isActive: true },
    select: { id: true, title: true },
  });

  const empty = {
    total: 0,
    drafts: 0,
    submitted: 0,
    underStage1: 0,
    stage1Rejected: 0,
    acceptedNoCorrections: 0,
    revisionRequested: 0,
    revisedSubmitted: 0,
    underStage2: 0,
    finalAccepted: 0,
    finalRejected: 0,
  };

  if (!activeCycle) {
    return NextResponse.json({
      activeCycle: null,
      proposals: empty,
      pendingReviews: 0,
      proposalsAwaitingDecision: 0,
      tentativeAwaitingRevision: 0,
      overdueRevisions: 0,
    });
  }

  const base = { cycleId: activeCycle.id, isDeleted: false } as const;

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
    pendingReviews,
    proposalsAwaitingDecision,
    overdueRevisions,
  ] = await Promise.all([
    prisma.proposal.count({ where: base }),
    prisma.proposal.count({ where: { ...base, status: "DRAFT" } }),
    prisma.proposal.count({ where: { ...base, status: "SUBMITTED" } }),
    prisma.proposal.count({
      where: { ...base, status: "UNDER_STAGE_1_REVIEW" },
    }),
    prisma.proposal.count({ where: { ...base, status: "STAGE_1_REJECTED" } }),
    prisma.proposal.count({
      where: { ...base, status: "ACCEPTED__NO_CORRECTIONS" },
    }),
    prisma.proposal.count({ where: { ...base, status: "REVISION_REQUESTED" } }),
    prisma.proposal.count({
      where: { ...base, status: "REVISED_PROPOSAL_SUBMITTED" },
    }),
    prisma.proposal.count({
      where: { ...base, status: "UNDER_STAGE_2_REVIEW" },
    }),
    prisma.proposal.count({ where: { ...base, status: "FINAL_ACCEPTED" } }),
    prisma.proposal.count({ where: { ...base, status: "FINAL_REJECTED" } }),
    // Pending reviews: stage1 reviews not yet submitted for this cycle
    prisma.stage1Review.count({
      where: {
        status: { in: ["ASSIGNED", "DRAFT"] },
        assignment: {
          assignmentRemovedAt: null,
          proposal: { cycleId: activeCycle.id, isDeleted: false },
        },
      },
    }),
    // Awaiting final decision: under stage 2 review OR accepted with no corrections
    prisma.proposal.count({
      where: {
        ...base,
        status: { in: ["UNDER_STAGE_2_REVIEW", "ACCEPTED__NO_CORRECTIONS"] },
      },
    }),
    // Overdue revisions
    prisma.proposal.count({
      where: {
        ...base,
        status: "REVISION_REQUESTED",
        revisionDeadline: { lt: new Date() },
      },
    }),
  ]);

  return NextResponse.json({
    activeCycle: { id: activeCycle.id, title: activeCycle.title },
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
    pendingReviews,
    proposalsAwaitingDecision,
    tentativeAwaitingRevision: revisionRequested, // tentative = revision requested
    overdueRevisions,
  });
}

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";

// export async function GET(req: NextRequest) {
//   const session = await getServerSession();
//   if (!session)
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });

//   const [
//     total,
//     drafts,
//     submitted,
//     underStage1,
//     stage1Rejected,
//     acceptedNoCorrections,
//     revisionRequested,
//     revisedSubmitted,
//     underStage2,
//     finalAccepted,
//     finalRejected,
//     pendingStage1Reviews,
//     overdueRevisions,
//     totalCycles,
//   ] = await Promise.all([
//     prisma.proposal.count({ where: { isDeleted: false } }),
//     prisma.proposal.count({ where: { status: "DRAFT", isDeleted: false } }),
//     prisma.proposal.count({ where: { status: "SUBMITTED", isDeleted: false } }),
//     prisma.proposal.count({
//       where: { status: "UNDER_STAGE_1_REVIEW", isDeleted: false },
//     }),
//     prisma.proposal.count({
//       where: { status: "STAGE_1_REJECTED", isDeleted: false },
//     }),
//     prisma.proposal.count({
//       where: { status: "ACCEPTED__NO_CORRECTIONS", isDeleted: false },
//     }),
//     prisma.proposal.count({
//       where: { status: "REVISION_REQUESTED", isDeleted: false },
//     }),
//     prisma.proposal.count({
//       where: { status: "REVISED_PROPOSAL_SUBMITTED", isDeleted: false },
//     }),
//     prisma.proposal.count({
//       where: { status: "UNDER_STAGE_2_REVIEW", isDeleted: false },
//     }),
//     prisma.proposal.count({
//       where: { status: "FINAL_ACCEPTED", isDeleted: false },
//     }),
//     prisma.proposal.count({
//       where: { status: "FINAL_REJECTED", isDeleted: false },
//     }),
//     prisma.stage1Review.count({ where: { status: "ASSIGNED" } }),
//     prisma.proposal.count({
//       where: {
//         status: "REVISION_REQUESTED",
//         revisionDeadline: { lt: new Date() },
//         isDeleted: false,
//       },
//     }),
//     prisma.grantCycle.count(),
//   ]);

//   return NextResponse.json({
//     proposals: {
//       total,
//       drafts,
//       submitted,
//       underStage1,
//       stage1Rejected,
//       acceptedNoCorrections,
//       revisionRequested,
//       revisedSubmitted,
//       underStage2,
//       finalAccepted,
//       finalRejected,
//     },
//     pendingStage1Reviews,
//     overdueRevisions,
//     totalCycles,
//   });
// }
