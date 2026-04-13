import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { z } from "zod";

const schema = z.object({
  assignmentId: z.string(),
  isDraft: z.boolean().default(false),
  concernsAddressed: z.enum(["YES", "PARTIALLY", "NO"]),
  recommendation: z.enum(["ACCEPT", "REJECT"]),
  revisedScore: z.number().min(0).max(100).optional(),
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

  const { assignmentId, isDraft, ...data } = parsed.data;
  const assignment = await prisma.reviewAssignment.findUnique({
    where: { id: assignmentId },
    include: { proposal: true },
  });
  if (!assignment)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (
    !roles.includes("SRC_CHAIR") &&
    assignment.reviewerProfileId !== session.user.id
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (
    !["UNDER_STAGE_2_REVIEW", "REVISED_PROPOSAL_SUBMITTED"].includes(
      assignment.proposal.status,
    )
  )
    return NextResponse.json(
      { error: `Stage 2 not available. Status: ${assignment.proposal.status}` },
      { status: 400 },
    );

  const existing = await prisma.stage2Review.findUnique({
    where: { assignmentId },
  });
  if (existing?.status === "SUBMITTED")
    return NextResponse.json({ error: "Already locked" }, { status: 400 });

  const status = isDraft ? "DRAFT" : "SUBMITTED";
  const review = await prisma.stage2Review.upsert({
    where: { assignmentId },
    update: { ...data, status, submittedAt: isDraft ? undefined : new Date() },
    create: {
      assignmentId,
      ...data,
      status,
      submittedAt: isDraft ? undefined : new Date(),
    },
  });

  if (!isDraft)
    await log(
      session.user.id,
      "STAGE2_REVIEW_SUBMITTED",
      assignment.proposalId,
      { recommendation: data.recommendation },
    );
  return NextResponse.json({
    message: isDraft ? "Draft saved" : "Stage 2 review submitted",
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
  const review = await prisma.stage2Review.findUnique({
    where: { assignmentId },
  });
  return NextResponse.json({
    review,
    proposalId: assignment.proposalId,
  });
}
