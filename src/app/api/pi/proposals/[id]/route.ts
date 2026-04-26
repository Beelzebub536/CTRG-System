import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { FileType, ProposalStatus } from "@/generated/prisma/client";
import {
  maxUploadBytes,
  replaceProposalFileOfType,
  saveSupplementaryFromForm,
  validateUploadSizes,
} from "@/lib/proposal-files";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const proposal = await prisma.proposal.findUnique({
    where: { id, isDeleted: false },
    include: {
      cycle: { select: { title: true, revisionWindowDays: true } },

      files: {
        where: { isDeleted: false },
        select: {
          id: true,
          name: true,
          type: true,
          size: true,
          createdAt: true,
        },
      },

      assignments: {
        where: { assignmentRemovedAt: null },
        include: {
          reviewer: { include: { user: { select: { name: true } } } },
          stage1Review: {
            select: { status: true, totalScore: true, comments: true },
          },
        },
      },
    },
  });
  if (!proposal)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const roles = session.user.roles as string[];
  if (
    roles.includes("PI") &&
    !roles.includes("SRC_CHAIR") &&
    proposal.piProfileId !== session.user.id
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const daysUntilDeadline = proposal.revisionDeadline
    ? Math.ceil((proposal.revisionDeadline.getTime() - Date.now()) / 86400000)
    : null;

  return NextResponse.json({ proposal, daysUntilDeadline });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession();
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const proposal = await prisma.proposal.findUnique({
      where: { id, isDeleted: false },
      include: { cycle: true },
    });
    if (!proposal)
      return NextResponse.json({ error: "Not found" }, { status: 404 });

    const roles = session.user.roles as string[];
    const isChair = roles.includes("SRC_CHAIR");
    const isPI = roles.includes("PI");

    if (!isChair && !(isPI && proposal.piProfileId === session.user.id)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (
      proposal.status !== ProposalStatus.DRAFT &&
      proposal.status !== ProposalStatus.SUBMITTED
    ) {
      return NextResponse.json(
        { error: "This proposal can no longer be edited." },
        { status: 400 },
      );
    }

    const formData = await req.formData();

    const title = formData.get("title")?.toString()?.trim() ?? proposal.title;
    const piName =
      formData.get("piName")?.toString()?.trim() ?? proposal.piName;
    const piEmail =
      formData.get("piEmail")?.toString()?.trim() ?? proposal.piEmail;
    const piDepartment =
      formData.get("piDepartment")?.toString()?.trim() ?? proposal.piDepartment;
    const cycleIdRaw = formData.has("cycleId")
      ? (formData.get("cycleId")?.toString()?.trim() ?? "")
      : null;

    let fundRequested: number | null;
    if (formData.has("fundRequested")) {
      const fr = formData.get("fundRequested")?.toString()?.trim() ?? "";
      fundRequested = fr === "" ? null : parseFloat(fr);
      if (fundRequested != null && Number.isNaN(fundRequested)) {
        return NextResponse.json(
          { error: "Invalid fund requested amount" },
          { status: 400 },
        );
      }
    } else {
      fundRequested =
        proposal.fundRequested != null ? Number(proposal.fundRequested) : null;
    }

    const coRaw = formData.get("coInvestigators");
    const coInvestigators =
      coRaw != null
        ? coRaw
            .toString()
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : proposal.coInvestigators;

    const rawStatus =
      formData.get("status")?.toString()?.trim() ?? proposal.status;
    const wantsSubmit = rawStatus === "SUBMITTED";

    if (!title || !piName || !piEmail || !piDepartment) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const nextCycleId = proposal.cycleId;

    let nextStatus = proposal.status;
    if (proposal.status === ProposalStatus.DRAFT && wantsSubmit) {
      nextStatus = ProposalStatus.SUBMITTED;
    } else if (
      proposal.status === ProposalStatus.SUBMITTED &&
      rawStatus === "DRAFT"
    ) {
      return NextResponse.json(
        { error: "Cannot revert a submitted proposal to draft." },
        { status: 400 },
      );
    }

    const cycleForWindow = await prisma.grantCycle.findUnique({
      where: { id: nextCycleId },
    });
    if (!cycleForWindow)
      return NextResponse.json(
        { error: "Grant cycle not found" },
        { status: 404 },
      );

    const now = new Date();
    const newlySubmitting =
      proposal.status === ProposalStatus.DRAFT &&
      nextStatus === ProposalStatus.SUBMITTED;
    if (newlySubmitting) {
      if (
        cycleForWindow.submissionClose &&
        now > cycleForWindow.submissionClose
      ) {
        return NextResponse.json(
          { error: "Submission window closed" },
          { status: 400 },
        );
      }
      if (
        cycleForWindow.submissionOpen &&
        now < cycleForWindow.submissionOpen
      ) {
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

    await prisma.proposal.update({
      where: { id },
      data: {
        title,
        piName,
        piEmail,
        piDepartment,
        fundRequested,
        coInvestigators,
        cycleId: nextCycleId,
        status: nextStatus,
      },
    });

    const full = formData.get("fullProposal");
    if (full instanceof File && full.size > 0) {
      await replaceProposalFileOfType(id, FileType.FULL_PROPOSAL, full, limit);
    }

    const grant = formData.get("grantTemplate");
    if (grant instanceof File && grant.size > 0) {
      await replaceProposalFileOfType(
        id,
        FileType.GRANT_TEMPLATE,
        grant,
        limit,
      );
    }

    const removeRaw = formData.get("removeFileIds")?.toString() ?? "";
    const removeIds = removeRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (removeIds.length > 0) {
      await prisma.file.updateMany({
        where: {
          id: { in: removeIds },
          proposalId: id,
          type: FileType.SUPPLEMENTARY,
          isDeleted: false,
        },
        data: { isDeleted: true, deletedAt: new Date() },
      });
    }

    try {
      await saveSupplementaryFromForm(id, formData, limit);
    } catch (e) {
      if (e instanceof Error && e.message === "SUPPLEMENTARY_TOO_LARGE") {
        return NextResponse.json(
          { error: "A supplementary file exceeds the size limit." },
          { status: 400 },
        );
      }
      throw e;
    }

    const logAction = newlySubmitting
      ? "PROPOSAL_SUBMITTED"
      : nextStatus === ProposalStatus.DRAFT
        ? "PROPOSAL_DRAFT_UPDATED"
        : "PROPOSAL_UPDATED";

    await log(session.user.id, logAction, id, {
      title,
      status: nextStatus,
    });

    return NextResponse.json({
      message: "Proposal updated",
      status: nextStatus,
    });
  } catch (error) {
    console.error("PATCH /api/pi/proposals/[id] failed:", error);
    return NextResponse.json(
      { error: "Internal server error while updating proposal" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;

  const proposal = await prisma.proposal.findUnique({
    where: { id, isDeleted: false },
    select: { piProfileId: true, status: true },
  });
  if (!proposal)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (proposal.piProfileId !== session.user.id)
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // Only allow withdrawal of DRAFT or SUBMITTED proposals
  const withdrawableStatuses = ["DRAFT", "SUBMITTED"];
  if (!withdrawableStatuses.includes(proposal.status))
    return NextResponse.json(
      { error: "Only DRAFT or SUBMITTED proposals can be withdrawn." },
      { status: 400 },
    );

  await prisma.proposal.update({
    where: { id },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedByUserId: session.user.id,
    },
  });

  await log(session.user.id, "PROPOSAL_WITHDRAWN_BY_PI", id, {});
  return NextResponse.json({ message: "Proposal withdrawn successfully." });
}
