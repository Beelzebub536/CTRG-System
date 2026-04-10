import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { saveFileToDB } from "@/lib/file-storage";
import { FileType } from "@/generated/prisma/client";

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const roles = session.user.roles as string[];
  if (!roles.includes("PI") && !roles.includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await req.formData();
  const title = formData.get("title")?.toString();
  const piName = formData.get("piName")?.toString();
  const piEmail = formData.get("piEmail")?.toString();
  const piDepartment = formData.get("piDepartment")?.toString();
  const cycleId = formData.get("cycleId")?.toString();
  const fundRequested = formData.get("fundRequested")
    ? parseFloat(formData.get("fundRequested")!.toString())
    : null;
  const coInvestigators =
    formData
      .get("coInvestigators")
      ?.toString()
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean) ?? [];

  if (!title || !piName || !piEmail || !piDepartment || !cycleId)
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 },
    );

  const cycle = await prisma.grantCycle.findUnique({ where: { id: cycleId } });
  if (!cycle)
    return NextResponse.json(
      { error: "Grant cycle not found" },
      { status: 404 },
    );

  const now = new Date();
  if (cycle.submissionClose && now > cycle.submissionClose)
    return NextResponse.json(
      { error: "Submission window closed" },
      { status: 400 },
    );
  if (cycle.submissionOpen && now < cycle.submissionOpen)
    return NextResponse.json(
      { error: "Submission window not open yet" },
      { status: 400 },
    );

  const proposal = await prisma.proposal.create({
    data: {
      title,
      piName,
      piEmail,
      piDepartment,
      fundRequested,
      coInvestigators,
      cycleId,
      piProfileId: session.user.id,
      status: "SUBMITTED",
    },
  });

  for (const [field, type] of [
    ["fullProposal", FileType.FULL_PROPOSAL],
    ["grantTemplate", FileType.GRANT_TEMPLATE],
  ] as const) {
    const f = formData.get(field) as File | null;
    if (f && f.size > 0)
      await saveFileToDB(
        proposal.id,
        f.name,
        type,
        Buffer.from(await f.arrayBuffer()),
      );
  }

  await log(session.user.id, "PROPOSAL_SUBMITTED", proposal.id, { title });
  return NextResponse.json({
    message: "Proposal submitted",
    proposalId: proposal.id,
    proposalCode: proposal.proposalCode,
  });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const roles = session.user.roles as string[];
  if (!roles.includes("PI") && !roles.includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const proposals = await prisma.proposal.findMany({
    where: { piProfileId: session.user.id, isDeleted: false },
    include: {
      cycle: { select: { title: true } },
      files: {
        where: { isDeleted: false },
        select: { id: true, name: true, type: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ proposals });
}
