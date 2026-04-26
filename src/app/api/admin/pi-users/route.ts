import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";

type PIProfileWithUser = Awaited<
  ReturnType<
    typeof prisma.pIProfile.findMany<{
      include: {
        user: { select: { name: true; email: true; department: true } };
      };
    }>
  >
>[number];

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const piProfiles = await prisma.pIProfile.findMany({
    include: {
      user: { select: { name: true, email: true, department: true } },
    },
  });

  return NextResponse.json({
    users: piProfiles.map((p: PIProfileWithUser) => ({
      userId: p.userId,
      name: p.user.name,
      email: p.user.email,
      department: p.user.department,
    })),
  });
}
