import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import { getFileFromDB } from "@/lib/file-storage";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { fileId } = await params;
  const file = await prisma.file.findUnique({
    where: { id: fileId, isDeleted: false },
    include: { proposal: { select: { piProfileId: true } } },
  });
  if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });

  const roles = session.user.roles as string[];
  const userId = session.user.id;

  if (roles.includes("PI") && !roles.includes("SRC_CHAIR")) {
    if (file.proposal.piProfileId !== userId)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (roles.includes("REVIEWER") && !roles.includes("SRC_CHAIR")) {
    const asgn = await prisma.reviewAssignment.findFirst({
      where: { proposalId: file.proposalId, reviewerProfileId: userId },
    });
    if (!asgn) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const full = await getFileFromDB(fileId);
  if (!full?.data) return NextResponse.json({ error: "No data" }, { status: 404 });

  return new NextResponse(full.data, {
    headers: {
      "Content-Type": file.name.endsWith(".pdf") ? "application/pdf" : "application/octet-stream",
      "Content-Disposition": `attachment; filename="${file.name}"`,
    },
  });
}