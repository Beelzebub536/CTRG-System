import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { saveFileToDB } from "@/lib/file-storage";
import { FileType } from "@/generated/prisma/client";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const roles = session.user.roles as string[];
  if (!roles.includes("PI") && !roles.includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const proposal = await prisma.proposal.findUnique({
    where: {
      id,
      isDeleted: false,
    },
    include: {
      assignments: {
        include: {
          reviewer: {
            include: {
              user: { select: { name: true } },
            },
          },
          stage1Review: {
            select: { status: true, totalScore: true, comments: true },
          },
        },
      },
    },
  });

  if (!proposal)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (
    roles.includes("PI") &&
    !roles.includes("SRC_CHAIR") &&
    proposal.piProfileId !== session.user.id
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (proposal.status !== "REVISION_REQUESTED")
    // if (proposal.status !== "TENTATIVELY_ACCEPTED")
    return NextResponse.json(
      { error: `Cannot revise. Status: ${proposal.status}` },
      { status: 400 },
    );

  if (proposal.revisionDeadline && new Date() > proposal.revisionDeadline) {
    await prisma.proposal.update({
      where: { id },
      data: {
        status: "FINAL_REJECTED",
        finalDecision: "REJECT",
        finalDecisionDate: new Date(),
        chairRemarks: "Auto-rejected: revision deadline missed.",
      },
    });
    return NextResponse.json(
      {
        error:
          "Revision deadline has passed. This proposal has been automatically rejected.",
      },
      { status: 400 },
    );
  }

  const formData = await req.formData();
  const revisedFile = formData.get("revisedProposal") as File | null;
  const responseFile = formData.get("responseToReviewers") as File | null;

  if (!revisedFile || revisedFile.size === 0)
    return NextResponse.json(
      { error: "revisedProposal file is required" },
      { status: 400 },
    );

  await saveFileToDB(
    id,
    revisedFile.name,
    FileType.REVISED_PROPOSAL,
    Buffer.from(await revisedFile.arrayBuffer()),
  );
  if (responseFile && responseFile.size > 0)
    await saveFileToDB(
      id,
      responseFile.name,
      FileType.RESPONSE_TO_REVIEWERS,
      Buffer.from(await responseFile.arrayBuffer()),
    );

  await prisma.proposal.update({
    where: { id },
    data: {
      status: "REVISED_PROPOSAL_SUBMITTED",
      revisionSubmittedAt: new Date(),
      currentVersion: { increment: 1 },
    },
  });

  await log(session.user.id, "REVISION_SUBMITTED", id, {});
  return NextResponse.json({ message: "Revision submitted" });
}
