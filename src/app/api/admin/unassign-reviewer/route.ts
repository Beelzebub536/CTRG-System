import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { z } from "zod";

const schema = z.object({
  assignmentId: z.string(),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });

  const { assignmentId } = parsed.data;

  const assignment = await prisma.reviewAssignment.findUnique({
    where: { id: assignmentId },
    include: {
      stage1Review: true,
      proposal: { select: { id: true, status: true, title: true } },
    },
  });

  if (!assignment)
    return NextResponse.json(
      { error: "Assignment not found" },
      { status: 404 },
    );

  // Cannot unassign if the reviewer has already submitted a Stage 1 review
  if (assignment.stage1Review?.status === "SUBMITTED") {
    return NextResponse.json(
      {
        error:
          "Cannot unassign a reviewer who has already submitted their review.",
      },
      { status: 400 },
    );
  }

  // Cannot unassign on locked proposals
  if (
    ["FINAL_ACCEPTED", "FINAL_REJECTED"].includes(assignment.proposal.status)
  ) {
    return NextResponse.json(
      { error: "Cannot modify assignments on a finalized proposal." },
      { status: 400 },
    );
  }

  // Soft-delete: mark assignment removed and delete associated pending review
  await prisma.$transaction([
    prisma.reviewAssignment.update({
      where: { id: assignmentId },
      data: { assignmentRemovedAt: new Date() },
    }),
    // Remove the stage1 review placeholder if it's still pending
    ...(assignment.stage1Review &&
    assignment.stage1Review.status !== "SUBMITTED"
      ? [prisma.stage1Review.delete({ where: { assignmentId } })]
      : []),
  ]);

  await log(session.user.id, "REVIEWER_UNASSIGNED", assignment.proposal.id, {
    assignmentId,
    reviewerProfileId: assignment.reviewerProfileId,
  });

  return NextResponse.json({ success: true, message: "Reviewer unassigned." });
}
