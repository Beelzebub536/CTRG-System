import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      department: true,
      // roles: true,
      roles: {
        select: {
          role: true,
        }
      },
    },
  });

  // return NextResponse.json(user);
  return NextResponse.json({
    ...user,
    roles: user?.roles.map((r:{role: string})=>r.role)??[],
  });
}

export async function POST(req: NextRequest) {
  // Allows an existing user (e.g. a reviewer directly added) to self-add PI role
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { action } = await req.json();
  if (action !== "add_pi_role")
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  const userId = session.user.id;

  const existing = await prisma.userRole.findFirst({
    where: { userId, role: "PI" },
  });
  if (existing) return NextResponse.json({ message: "Already a PI" });

  await prisma.userRole.create({ data: { userId, role: "PI" } });
  await prisma.pIProfile.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });

  return NextResponse.json({ message: "PI role added successfully" });
}

// import { getServerSession } from "@/lib/get-session";
// import { NextResponse } from "next/server";

// export async function GET() {
//   const session = await getServerSession();

//   if (!session) {
//     return NextResponse.json({ user: null }, { status: 401 });
//   }

//   return NextResponse.json({
//     user: session.user,
//     roles: session.user.roles,
//   });
// }
