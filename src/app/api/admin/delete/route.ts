import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAbility } from "@/lib/casl/get-ability";
import { getServerSession } from "@/lib/get-session";
import { log } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const ability = await getAbility();
  const session = await getServerSession();

  if (!ability?.can("delete", "Proposal")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { proposalId } = await req.json();

  await prisma.proposal.update({
    where: { id: proposalId },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedByUserId: session!.user.id, // ✅ FIX: track who deleted
    },
  });

  // ✅ FIX: add audit log
  await log(session!.user.id, "PROPOSAL_DELETED", proposalId, {
    deletedAt: new Date().toISOString(),
  });

  return NextResponse.json({ success: true });
}

// import { NextRequest, NextResponse } from "next/server";
// import prisma from "@/lib/prisma";
// import { getAbility } from "@/lib/casl/get-ability";

// export async function POST(req: NextRequest) {
//   const ability = await getAbility();

//   if (!ability?.can("delete", "Proposal")) {
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });
//   }

//   const { proposalId } = await req.json();

//   await prisma.proposal.update({
//     where: { id: proposalId },
//     data: {
//       isDeleted: true,
//       deletedAt: new Date(),
//     },
//   });

//   return NextResponse.json({ success: true });
// }
