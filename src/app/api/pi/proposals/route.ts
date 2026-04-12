import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { saveFileToDB } from "@/lib/file-storage";
import { FileType, ProposalStatus } from "@/generated/prisma/client";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const roles = session.user.roles as string[];
    if (!roles.includes("PI") && !roles.includes("SRC_CHAIR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const formData = await req.formData();

    const title = formData.get("title")?.toString()?.trim() ?? "";
    const piName = formData.get("piName")?.toString()?.trim() ?? "";
    const piEmail = formData.get("piEmail")?.toString()?.trim() ?? "";
    const piDepartment = formData.get("piDepartment")?.toString()?.trim() ?? "";
    const cycleId = formData.get("cycleId")?.toString()?.trim() ?? "";

    const fundRequestedRaw =
      formData.get("fundRequested")?.toString()?.trim() ?? "";
    const fundRequested =
      fundRequestedRaw.length > 0 ? parseFloat(fundRequestedRaw) : null;

    const coInvestigators =
      formData
        .get("coInvestigators")
        ?.toString()
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean) ?? [];

    // QUICK FIX:
    // Draft is not safely supported yet unless your Prisma enum + DB migration
    // also include DRAFT. So for now everything is saved as SUBMITTED.
    const requestedStatus = formData.get("status")?.toString()?.trim() ?? "SUBMITTED";
    const status: ProposalStatus = ProposalStatus.SUBMITTED;

    if (!title || !piName || !piEmail || !piDepartment || !cycleId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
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
      requestedStatus === "DRAFT" ? "PROPOSAL_DRAFT_REQUESTED" : "PROPOSAL_SUBMITTED",
      proposal.id,
      {
        title,
        requestedStatus,
        savedStatus: status,
      },
    );

    return NextResponse.json({
      message:
        requestedStatus === "DRAFT"
          ? "Draft mode is not active in the database yet. Proposal was saved as SUBMITTED."
          : "Proposal submitted",
      proposalId: proposal.id,
      proposalCode: proposal.proposalCode,
      status,
    });
  } catch (error) {
    console.error("POST /api/pi/proposals failed:", error);
    return NextResponse.json(
      { error: "Internal server error while saving proposal" },
      { status: 500 },
    );
  }
}

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const roles = session.user.roles as string[];
    if (!roles.includes("PI") && !roles.includes("SRC_CHAIR")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const proposals = await prisma.proposal.findMany({
      where: {
        piProfileId: session.user.id,
        isDeleted: false,
      },
      select: {
        id: true,
        proposalCode: true,
        title: true,
        status: true,
        revisionDeadline: true,
        createdAt: true,
        updatedAt: true,
        cycle: {
          select: {
            id: true,
            title: true,
          },
        },
        files: {
          where: { isDeleted: false },
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const safeProposals = proposals.map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      revisionDeadline: p.revisionDeadline
        ? p.revisionDeadline.toISOString()
        : null,
    }));

    return NextResponse.json({ proposals: safeProposals });
  } catch (error) {
    console.error("GET /api/pi/proposals failed:", error);
    return NextResponse.json(
      { error: "Internal server error while loading proposals" },
      { status: 500 },
    );
  }
}