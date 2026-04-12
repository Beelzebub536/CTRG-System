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

  const title = formData.get("title")?.toString() ?? "";
  const piName = formData.get("piName")?.toString() ?? "";
  const piEmail = formData.get("piEmail")?.toString() ?? "";
  const piDepartment = formData.get("piDepartment")?.toString() ?? "";
  const cycleId = formData.get("cycleId")?.toString() ?? "";
  const status = formData.get("status")?.toString() === "DRAFT" ? "DRAFT" : "SUBMITTED";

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

  // For submitted proposals, enforce full validation
  if (status === "SUBMITTED") {
    if (!title || !piName || !piEmail || !piDepartment || !cycleId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }
  } else {
    // For drafts, still require a title and cycle so the draft is meaningful
    if (!title || !cycleId) {
      return NextResponse.json(
        { error: "Draft requires at least a title and grant cycle" },
        { status: 400 },
      );
    }
  }

  const cycle = await prisma.grantCycle.findUnique({
    where: { id: cycleId },
  });

  if (!cycle) {
    return NextResponse.json(
      { error: "Grant cycle not found" },
      { status: 404 },
    );
  }

  // Only enforce submission window for real submissions
  if (status === "SUBMITTED") {
    const now = new Date();

    if (cycle.submissionClose && now > cycle.submissionClose) {
      return NextResponse.json(
        { error: "Submission window closed" },
        { status: 400 },
      );
    }

    if (cycle.submissionOpen && now < cycle.submissionOpen) {
      return NextResponse.json(
        { error: "Submission window not open yet" },
        { status: 400 },
      );
    }
  }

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
      status,
    },
  });

  for (const [field, type] of [
    ["fullProposal", FileType.FULL_PROPOSAL],
    ["grantTemplate", FileType.GRANT_TEMPLATE],
  ] as const) {
    const f = formData.get(field) as File | null;
    if (f && f.size > 0) {
      await saveFileToDB(
        proposal.id,
        f.name,
        type,
        Buffer.from(await f.arrayBuffer()),
      );
    }
  }

  await log(
    session.user.id,
    status === "DRAFT" ? "PROPOSAL_DRAFT_SAVED" : "PROPOSAL_SUBMITTED",
    proposal.id,
    { title },
  );

  return NextResponse.json({
    message: status === "DRAFT" ? "Draft saved" : "Proposal submitted",
    proposalId: proposal.id,
    proposalCode: proposal.proposalCode,
    status,
  });
}