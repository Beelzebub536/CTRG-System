import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { z } from "zod";

const cycleSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1),
  description: z.string().optional(),
  budget: z.number().positive().optional(),
  submissionOpen: z.string().datetime().optional(),
  submissionClose: z.string().datetime().optional(),
  stage1Start: z.string().datetime().optional(),
  stage1End: z.string().datetime().optional(),
  stage2Start: z.string().datetime().optional(),
  stage2End: z.string().datetime().optional(),
  revisionWindowDays: z.number().int().min(1).default(7),
  acceptanceThreshold: z.number().min(0).max(100).default(70),
  maxReviewers: z.number().int().min(1).max(4).default(2),
  isActive: z.boolean().default(false),
  allowPI: z.boolean().default(true),
});

type CycleDates = {
  submissionOpen: Date | undefined;
  submissionClose: Date | undefined;
  stage1Start: Date | undefined;
  stage1End: Date | undefined;
  stage2Start: Date | undefined;
  stage2End: Date | undefined;
};

function validateCycleDateOrder(d: CycleDates): string | null {
  const hasAny = [
    d.submissionOpen,
    d.submissionClose,
    d.stage1Start,
    d.stage1End,
    d.stage2Start,
    d.stage2End,
  ].some(Boolean);
  if (!hasAny) return null;

  if (d.submissionOpen && d.submissionClose && d.submissionOpen >= d.submissionClose) {
    return "Submission close must be after submission open.";
  }
  if (d.submissionClose && d.stage1Start && d.submissionClose >= d.stage1Start) {
    return "Stage 1 review must start after the submission window closes.";
  }
  if (d.stage1Start && d.stage1End && d.stage1Start >= d.stage1End) {
    return "Stage 1 end must be after stage 1 start.";
  }
  if (d.stage1End && d.stage2Start && d.stage1End >= d.stage2Start) {
    return "Stage 2 must start after stage 1 ends.";
  }
  if (d.stage2Start && d.stage2End && d.stage2Start >= d.stage2End) {
    return "Stage 2 end must be after stage 2 start.";
  }
  return null;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = cycleSchema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 },
    );

  const { id, ...data } = parsed.data;

  const incoming: CycleDates = {
    submissionOpen: data.submissionOpen
      ? new Date(data.submissionOpen)
      : undefined,
    submissionClose: data.submissionClose
      ? new Date(data.submissionClose)
      : undefined,
    stage1Start: data.stage1Start ? new Date(data.stage1Start) : undefined,
    stage1End: data.stage1End ? new Date(data.stage1End) : undefined,
    stage2Start: data.stage2Start ? new Date(data.stage2Start) : undefined,
    stage2End: data.stage2End ? new Date(data.stage2End) : undefined,
  };

  let merged = incoming;
  if (id) {
    const existing = await prisma.grantCycle.findUnique({ where: { id } });
    if (!existing)
      return NextResponse.json({ error: "Cycle not found" }, { status: 404 });
    merged = {
      submissionOpen:
        incoming.submissionOpen ?? existing.submissionOpen ?? undefined,
      submissionClose:
        incoming.submissionClose ?? existing.submissionClose ?? undefined,
      stage1Start: incoming.stage1Start ?? existing.stage1Start ?? undefined,
      stage1End: incoming.stage1End ?? existing.stage1End ?? undefined,
      stage2Start: incoming.stage2Start ?? existing.stage2Start ?? undefined,
      stage2End: incoming.stage2End ?? existing.stage2End ?? undefined,
    };
  }

  const orderErr = validateCycleDateOrder(merged);
  if (orderErr)
    return NextResponse.json({ error: orderErr }, { status: 400 });

  const now = new Date();
  if (data.isActive) {
    if (!merged.stage2End)
      return NextResponse.json(
        {
          error:
            "Set stage 2 end date before activating a cycle (needed to know when the cycle finishes).",
        },
        { status: 400 },
      );
    if (merged.stage2End <= now)
      return NextResponse.json(
        {
          error:
            "Cannot activate a cycle whose stage 2 end is in the past. Adjust dates or leave the cycle inactive.",
        },
        { status: 400 },
      );
  }

  const toSave = {
    title: data.title,
    description: data.description,
    budget: data.budget,
    submissionOpen: incoming.submissionOpen,
    submissionClose: incoming.submissionClose,
    stage1Start: incoming.stage1Start,
    stage1End: incoming.stage1End,
    stage2Start: incoming.stage2Start,
    stage2End: incoming.stage2End,
    revisionWindowDays: data.revisionWindowDays,
    acceptanceThreshold: data.acceptanceThreshold,
    maxReviewers: data.maxReviewers,
    isActive: data.isActive,
    allowPI: data.allowPI,
  };

  if (id) {
    if (data.isActive) {
      await prisma.grantCycle.updateMany({
        where: { id: { not: id } },
        data: { isActive: false },
      });
    }

    const cycle = await prisma.grantCycle.update({
      where: { id },
      data: toSave,
    });
    await log(session.user.id, "GRANT_CYCLE_UPDATED", id, {
      title: data.title,
    });
    return NextResponse.json({ message: "Cycle updated", cycle });
  }

  if (data.isActive) {
    await prisma.grantCycle.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });
  }

  const cycle = await prisma.grantCycle.create({ data: toSave });
  await log(session.user.id, "GRANT_CYCLE_CREATED", cycle.id, {
    title: data.title,
  });
  return NextResponse.json({ message: "Cycle created", cycle });
}

export async function GET() {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cycles = await prisma.grantCycle.findMany({
    include: { _count: { select: { proposals: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ cycles });
}
