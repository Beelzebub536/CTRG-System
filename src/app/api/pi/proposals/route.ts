import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { saveFileToDB } from "@/lib/file-storage";
import { FileType, ProposalStatus } from "@/generated/prisma/client";
import {
  maxUploadBytes,
  saveSupplementaryFromForm,
  validateUploadSizes,
} from "@/lib/proposal-files";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const roles = session.user.roles as string[];
    const isChair = roles.includes("SRC_CHAIR");
    const isPI = roles.includes("PI");
    if (!isPI && !isChair) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const formData = await req.formData();

    const title = formData.get("title")?.toString()?.trim() ?? "";
    const piName = formData.get("piName")?.toString()?.trim() ?? "";
    const piEmail = formData.get("piEmail")?.toString()?.trim() ?? "";
    const piDepartment = formData.get("piDepartment")?.toString()?.trim() ?? "";
    // const cycleId = formData.get("cycleId")?.toString()?.trim() ?? "";
    let cycleId = formData.get("cycleId")?.toString()?.trim() ?? "";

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

    const rawStatus = formData.get("status")?.toString()?.trim() ?? "SUBMITTED";
    const wantsDraft = rawStatus === "DRAFT";
    const status: ProposalStatus = wantsDraft
      ? ProposalStatus.DRAFT
      : ProposalStatus.SUBMITTED;

    if (!title || !piName || !piEmail || !piDepartment || !cycleId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // const cycle = await prisma.grantCycle.findUnique({
    //   where: { id: cycleId },
    // });

    // if (!cycle) {
    //   return NextResponse.json(
    //     { error: "Grant cycle not found" },
    //     { status: 404 },
    //   );
    // }

    if (!title || !piName || !piEmail || !piDepartment) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    let cycle;
    if (cycleId) {
      cycle = await prisma.grantCycle.findUnique({ where: { id: cycleId } });
    } else {
      // Auto-resolve: use the only active cycle
      cycle = await prisma.grantCycle.findFirst({ where: { isActive: true } });
    }

    if (!cycle) {
      return NextResponse.json(
        { error: "No active grant cycle found. Submissions are not open." },
        { status: 400 },
      );
    }

    cycleId = cycle.id;

    if (isPI && !cycle.allowPI && !isChair) {
      return NextResponse.json(
        {
          error:
            "This cycle does not allow PI self-service submissions. Contact the SRC Chair.",
        },
        { status: 403 },
      );
    }

    const now = new Date();

    if (!wantsDraft) {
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

    const limit = maxUploadBytes();
    const sizeErr = validateUploadSizes(formData, limit, [
      { key: "fullProposal" },
      { key: "grantTemplate" },
      { key: "supplementary", multiple: true },
    ]);
    if (sizeErr) return NextResponse.json({ error: sizeErr }, { status: 400 });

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

    try {
      await saveSupplementaryFromForm(proposal.id, formData, limit);
    } catch (e) {
      if (e instanceof Error && e.message === "SUPPLEMENTARY_TOO_LARGE") {
        return NextResponse.json(
          { error: "A supplementary file exceeds the size limit." },
          { status: 400 },
        );
      }
      throw e;
    }

    await log(
      session.user.id,
      status === ProposalStatus.DRAFT
        ? "PROPOSAL_DRAFT_SAVED"
        : "PROPOSAL_SUBMITTED",
      proposal.id,
      {
        title,
        status,
      },
    );

    return NextResponse.json({
      message:
        status === ProposalStatus.DRAFT ? "Draft saved" : "Proposal submitted",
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

    type ProposalListRow = {
      id: string;
      proposalCode: string;
      title: string;
      status: ProposalStatus;
      revisionDeadline: Date | null;
      createdAt: Date;
      updatedAt: Date;
      cycle: { id: string; title: string };
      files: Array<{ id: string; name: string; type: FileType }>;
    };

    const proposals = (await prisma.proposal.findMany({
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
    })) as ProposalListRow[];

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
