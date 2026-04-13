import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { getFileFromDB } from "@/lib/file-storage";
import JSZip from "jszip";

async function canAccessProposalZip(
  userId: string,
  roles: string[],
  proposalId: string,
) {
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId, isDeleted: false },
    select: {
      id: true,
      proposalCode: true,
      piProfileId: true,
    },
  });
  if (!proposal) return null;
  if (roles.includes("SRC_CHAIR")) return proposal;
  if (roles.includes("PI") && proposal.piProfileId === userId) return proposal;
  if (roles.includes("REVIEWER")) {
    const asgn = await prisma.reviewAssignment.findFirst({
      where: { proposalId, reviewerProfileId: userId },
    });
    if (asgn) return proposal;
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: proposalId } = await params;
  const roles = session.user.roles as string[];

  const proposal = await canAccessProposalZip(
    session.user.id,
    roles,
    proposalId,
  );
  if (!proposal) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const files = await prisma.file.findMany({
    where: { proposalId, isDeleted: false },
    select: { id: true, name: true, type: true },
    orderBy: { createdAt: "asc" },
  });

  if (files.length === 0) {
    return NextResponse.json({ error: "No files to download" }, { status: 404 });
  }

  const zip = new JSZip();
  for (const f of files) {
    const full = await getFileFromDB(f.id);
    if (!full?.data) continue;
    const safeName = f.name.replace(/[/\\?%*:|"<>]/g, "_");
    const entryName = `${String(f.type).toLowerCase()}/${f.id.slice(0, 8)}_${safeName}`;
    zip.file(entryName, full.data);
  }

  const buffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
  });

  const safeCode = proposal.proposalCode.replace(/[/\\?%*:|"<>]/g, "_");
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${safeCode}-attachments.zip"`,
    },
  });
}
