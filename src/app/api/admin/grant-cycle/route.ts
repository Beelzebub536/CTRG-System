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
});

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
  const toSave = {
    ...data,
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

  if (id) {
    const cycle = await prisma.grantCycle.update({
      where: { id },
      data: toSave,
    });
    await log(session.user.id, "GRANT_CYCLE_UPDATED", id, {
      title: data.title,
    });
    return NextResponse.json({ message: "Cycle updated", cycle });
  }

  const cycle = await prisma.grantCycle.create({ data: toSave });
  await log(session.user.id, "GRANT_CYCLE_CREATED", cycle.id, {
    title: data.title,
  });
  return NextResponse.json({ message: "Cycle created", cycle });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cycles = await prisma.grantCycle.findMany({
    include: { _count: { select: { proposals: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ cycles });
}

// import { NextRequest, NextResponse } from "next/server";
// import prisma from "@/lib/prisma";
// import { getAbility } from "@/lib/casl/get-ability";

// export async function POST(req: NextRequest) {
//   const ability = await getAbility();
//   if (!ability?.can("manage", "all")) {
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });
//   }

//   const body = await req.json();

// const cycle = await prisma.grantCycle.create({
//   data: {
//     title: body.title,
//     description: body.description,

//     stage1Start: body.stage1Start ? new Date(body.stage1Start) : null,
//     stage1End: body.stage1End ? new Date(body.stage1End) : null,
//     stage2Start: body.stage2Start ? new Date(body.stage2Start) : null,
//     stage2End: body.stage2End ? new Date(body.stage2End) : null,

//     revisionWindowDays: body.revisionWindowDays ?? 7,
//     acceptanceThreshold: body.acceptanceThreshold ?? 70,
//     maxReviewers: body.maxReviewers ?? 2,
//   },
// });

//   return NextResponse.json(cycle);
// }
