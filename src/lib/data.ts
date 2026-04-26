import prisma from "./prisma";

export async function getDashboardStats() {
  const [total, pendingReviews, awaitingDecision, tentativePending, revisionPending] =
    await Promise.all([
      prisma.proposal.count({ where: { isDeleted: false } }),
      prisma.stage1Review.count({ where: { status: "ASSIGNED" } }),
      prisma.proposal.count({ where: { status: "UNDER_STAGE_1_REVIEW", isDeleted: false } }),
      // prisma.proposal.count({ where: { status: "TENTATIVELY_ACCEPTED", isDeleted: false } }),
      prisma.proposal.count({ where: { status: "REVISION_REQUESTED", isDeleted: false } }),
    ]);

  return { total, pendingReviews, awaitingDecision, tentativePending, revisionPending };
}