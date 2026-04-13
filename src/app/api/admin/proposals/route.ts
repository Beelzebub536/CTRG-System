import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const cycleId = searchParams.get("cycleId") ?? undefined;
  const status = searchParams.get("status") ?? undefined;

  const proposals = await prisma.proposal.findMany({
    where: { isDeleted: false, ...(cycleId && { cycleId }), ...(status && { status: status as any }) },
    include: {
      cycle: { select: { title: true } },
      piProfile: { include: { user: { select: { name: true, email: true } } } },
      assignments: { select: { id: true, stage1Review: { select: { status: true, totalScore: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ proposals, total: proposals.length });
}