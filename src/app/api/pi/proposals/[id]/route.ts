import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";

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
