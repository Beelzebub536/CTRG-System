import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { z } from "zod";

const schema = z.object({
  assignmentId: z.string(),
  isDraft: z.boolean().default(false),
  originality: z.number().int().min(0).max(15),
  clarity: z.number().int().min(0).max(15),
  litReview: z.number().int().min(0).max(15),
  methodology: z.number().int().min(0).max(15),
  impact: z.number().int().min(0).max(15),
  publication: z.number().int().min(0).max(10),
  budgetApprop: z.number().int().min(0).max(10),
  timeframe: z.number().int().min(0).max(5),
  comments: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const roles = session.user.roles as string[];
  if (!roles.includes("REVIEWER") && !roles.includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 },
    );

  const { assignmentId, isDraft, comments, ...scores } = parsed.data;
  const assignment = await prisma.reviewAssignment.findUnique({
    where: { id: assignmentId },
    include: { proposal: true },
  });
  if (!assignment)
    return NextResponse.json(
      { error: "Assignment not found" },
      { status: 404 },
    );
  if (
    !roles.includes("SRC_CHAIR") &&
    assignment.reviewerProfileId !== session.user.id
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // AFTER:
  // Gate on proposal still being in stage 1 review
  // if (assignment.proposal.status !== "UNDER_STAGE_1_REVIEW")
  //   return NextResponse.json(
  //     {
  //       error:
  //         "Stage 1 review is closed. A decision has already been made on this proposal.",
  //     },
  //     { status: 400 },
  //   );
  // 🚫 Block if final decision already made
  if (
    ["FINAL_ACCEPTED", "FINAL_REJECTED", "STAGE_1_REJECTED"].includes(
      assignment.proposal.status,
    )
  ) {
    return NextResponse.json(
      {
        error: "Final decision already made. No further reviews accepted.",
      },
      { status: 400 },
    );
  }

  // 🚫 Block if not in stage 1 review anymore
  if (assignment.proposal.status !== "UNDER_STAGE_1_REVIEW") {
    return NextResponse.json(
      {
        error:
          "Stage 1 review is closed. A decision has already been made on this proposal.",
      },
      { status: 400 },
    );
  }

  const existing = await prisma.stage1Review.findUnique({
    where: { assignmentId },
  });
  if (existing?.status === "SUBMITTED")
    return NextResponse.json(
      { error: "Already submitted and locked" },
      { status: 400 },
    );
  // const existing = await prisma.stage1Review.findUnique({
  //   where: { assignmentId },
  // });
  // if (existing?.status === "SUBMITTED")
  //   return NextResponse.json(
  //     { error: "Already submitted and locked" },
  //     { status: 400 },
  //   );

  const totalScore = Object.values(scores).reduce((s, v) => s + v, 0); // max 100
  const status = isDraft ? "DRAFT" : "SUBMITTED";

  const review = await prisma.stage1Review.upsert({
    where: { assignmentId },
    update: {
      ...scores,
      totalScore,
      comments,
      status,
      submittedAt: isDraft ? undefined : new Date(),
    },
    create: {
      assignmentId,
      ...scores,
      totalScore,
      comments,
      status,
      submittedAt: isDraft ? undefined : new Date(),
    },
  });

  if (!isDraft)
    await log(
      session.user.id,
      "STAGE1_REVIEW_SUBMITTED",
      assignment.proposalId,
      { totalScore },
    );
  return NextResponse.json({
    message: isDraft ? "Draft saved" : "Review submitted",
    review,
  });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const assignmentId = new URL(req.url).searchParams.get("assignmentId");
  if (!assignmentId)
    return NextResponse.json(
      { error: "assignmentId required" },
      { status: 400 },
    );
  const assignment = await prisma.reviewAssignment.findUnique({
    where: { id: assignmentId },
  });
  if (!assignment)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  const roles = session.user.roles as string[];
  if (
    !roles.includes("SRC_CHAIR") &&
    assignment.reviewerProfileId !== session.user.id
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const review = await prisma.stage1Review.findUnique({
    where: { assignmentId },
  });
  return NextResponse.json({
    review,
    proposalId: assignment.proposalId,
  });
}
