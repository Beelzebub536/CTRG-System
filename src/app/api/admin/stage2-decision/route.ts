import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { z } from "zod";

const schema = z.object({
  proposalId: z.string(),
  // Moves proposal to UNDER_STAGE_2_REVIEW so reviewers can start
});

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { proposalId } = await req.json();
  if (!proposalId)
    return NextResponse.json({ error: "proposalId required" }, { status: 400 });

  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: { assignments: true },
  });
  if (!proposal)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (proposal.status !== "REVISED_PROPOSAL_SUBMITTED")
    return NextResponse.json(
      { error: `Cannot start stage 2. Status: ${proposal.status}` },
      { status: 400 },
    );

  // Create blank stage2 review records for each existing assignment
  for (const asgn of proposal.assignments) {
    await prisma.stage2Review.upsert({
      where: { assignmentId: asgn.id },
      update: {},
      create: { assignmentId: asgn.id },
    });
  }

  await prisma.proposal.update({
    where: { id: proposalId },
    data: { status: "UNDER_STAGE_2_REVIEW" },
  });
  await log(session.user.id, "STAGE2_STARTED", proposalId, {});
  return NextResponse.json({ message: "Stage 2 review started" });
}

// import { NextRequest, NextResponse } from "next/server";
// import prisma from "@/lib/prisma";
// import { getAbility } from "@/lib/casl/get-ability";

// export async function POST(req: NextRequest) {
//   const ability = await getAbility();
//   const body = await req.json();

//   // 1. Submit Stage 2 Review (Reviewer Action)
//   if (body.assignmentId) {
//     if (!ability?.can("reviewStage2", "Proposal")) {
//       return NextResponse.json({ error: "Forbidden" }, { status: 403 });
//     }

//     await prisma.stage2Review.update({
//       where: { assignmentId: body.assignmentId },
//       data: {
//         recommendation: body.recommendation,
//         status: "SUBMITTED",
//         submittedAt: new Date(),
//       },
//     });

//     return NextResponse.json({ success: true, action: "review_submitted" });
//   }

//   // 2. Advance to Stage 2 (Admin Action)
//   if (body.proposalId) {
//     // Assuming 'update' or a specific 'manage' permission for admins
//     if (!ability?.can("finalizeDecision", "Proposal")) {
//       return NextResponse.json({ error: "Forbidden" }, { status: 403 });
//     }

//     await prisma.proposal.update({
//       where: { id: body.proposalId },
//       data: { status: "UNDER_STAGE_2_REVIEW" },
//     });

//     return NextResponse.json({ success: true, action: "proposal_advanced" });
//   }

//   return NextResponse.json({ error: "Missing required IDs" }, { status: 400 });
// }
