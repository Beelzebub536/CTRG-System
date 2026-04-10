import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { z } from "zod";

const schema = z.object({
  proposalId: z.string(),
  decision: z.enum(["REJECT", "ACCEPT_NO_CORRECTIONS", "TENTATIVE_ACCEPT"]),
  chairComments: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 },
    );

  const { proposalId, decision, chairComments } = parsed.data;

  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: { cycle: true },
  });
  if (!proposal)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (proposal.status !== "UNDER_STAGE_1_REVIEW")
    return NextResponse.json(
      { error: `Cannot decide. Current status: ${proposal.status}` },
      { status: 400 },
    );

  let newStatus: string;

  if (decision === "REJECT") {
    newStatus = "STAGE_1_REJECTED";
  } else if (decision === "ACCEPT_NO_CORRECTIONS") {
    newStatus = "ACCEPTED__NO_CORRECTIONS";
  } else {
    newStatus = "TENTATIVELY_ACCEPTED";
  }

  await prisma.proposal.update({
    where: { id: proposalId },
    data: {
      status: newStatus as any,
      stage1Decision: decision,
      stage1DecisionDate: new Date(),
      chairRemarks: chairComments,
    },
  });

  await log(session.user.id, "STAGE1_DECISION", proposalId, {
    decision,
    newStatus,
  });
  return NextResponse.json({ message: "Decision recorded", newStatus });
} 

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";
// import { log } from "@/lib/audit";
// import { z } from "zod";

// const schema = z.object({
//   proposalId: z.string(),
//   decision: z.enum(["REJECT", "ACCEPT_NO_CORRECTIONS", "TENTATIVE_ACCEPT"]),
//   chairComments: z.string().optional(),
// });

// export async function POST(req: NextRequest) {
//   const session = await getServerSession();
//   if (!session)
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });

//   const parsed = schema.safeParse(await req.json());
//   if (!parsed.success)
//     return NextResponse.json(
//       { error: "Validation failed", issues: parsed.error.issues },
//       { status: 400 },
//     );

//   const { proposalId, decision, chairComments } = parsed.data;
//   const proposal = await prisma.proposal.findUnique({
//     where: { id: proposalId },
//     include: { cycle: true },
//   });
//   if (!proposal)
//     return NextResponse.json({ error: "Not found" }, { status: 404 });
//   if (proposal.status !== "UNDER_STAGE_1_REVIEW")
//     return NextResponse.json(
//       { error: `Cannot decide. Current status: ${proposal.status}` },
//       { status: 400 },
//     );

//   let newStatus: string;
//   let extraData: Record<string, any> = {};

//   if (decision === "REJECT") {
//     newStatus = "STAGE_1_REJECTED";
//   } else if (decision === "ACCEPT_NO_CORRECTIONS") {
//     newStatus = "ACCEPTED__NO_CORRECTIONS";
//   } else {
//     // TENTATIVE_ACCEPT → REVISION_REQUESTED (sets deadline immediately per spec §9)
//     newStatus = "TENTATIVELY_ACCEPTED";
//     const deadline = new Date();
//     deadline.setDate(
//       deadline.getDate() + (proposal.cycle.revisionWindowDays ?? 7),
//     );
//   }

//   await prisma.proposal.update({
//     where: { id: proposalId },
//     data: {
//       status: newStatus as any,
//       stage1Decision: decision,
//       stage1DecisionDate: new Date(),
//       chairRemarks: chairComments,
//       ...extraData,
//     },
//   });

//   await log(session.user.id, "STAGE1_DECISION", proposalId, {
//     decision,
//     newStatus,
//   });
//   return NextResponse.json({ message: "Decision recorded", newStatus });
// }

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";
// import { log } from "@/lib/audit";
// import { z } from "zod";

// const schema = z.object({
//   proposalId: z.string(),
//   decision: z.enum(["REJECT", "ACCEPT_NO_CORRECTIONS", "TENTATIVE_ACCEPT"]),
//   chairComments: z.string().optional(),
// });

// export async function POST(req: NextRequest) {
//   const session = await getServerSession();
//   if (!session)
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });

//   const parsed = schema.safeParse(await req.json());
//   if (!parsed.success)
//     return NextResponse.json(
//       { error: "Validation failed", issues: parsed.error.issues },
//       { status: 400 },
//     );

//   const { proposalId, decision, chairComments } = parsed.data;
//   const proposal = await prisma.proposal.findUnique({
//     where: { id: proposalId },
//     include: { cycle: true },
//   });
//   if (!proposal)
//     return NextResponse.json({ error: "Not found" }, { status: 404 });
//   if (proposal.status !== "UNDER_STAGE_1_REVIEW")
//     return NextResponse.json(
//       { error: `Cannot decide. Status: ${proposal.status}` },
//       { status: 400 },
//     );

//   let newStatus: string;
//   let extraData: Record<string, any> = {};

//   if (decision === "REJECT") {
//     newStatus = "STAGE_1_REJECTED";
//   } else if (decision === "ACCEPT_NO_CORRECTIONS") {
//     newStatus = "ACCEPTED__NO_CORRECTIONS";
//   } else {
//     // TENTATIVE_ACCEPT → set revision deadline
//     newStatus = "REVISION_REQUESTED";
//     const deadline = new Date();
//     deadline.setDate(
//       deadline.getDate() + (proposal.cycle.revisionWindowDays ?? 7),
//     );
//     extraData = {
//       revisionDeadline: deadline,
//       revisionRequestedAt: new Date(),
//     };
//   }

//   await prisma.proposal.update({
//     where: { id: proposalId },
//     data: {
//       status: newStatus as any,
//       stage1Decision: decision,
//       stage1DecisionDate: new Date(),
//       chairRemarks: chairComments,
//       ...extraData,
//     },
//   });

//   await log(session.user.id, "STAGE1_DECISION", proposalId, {
//     decision,
//     newStatus,
//   });
//   return NextResponse.json({ message: "Decision recorded", newStatus });
// }

// // import { NextRequest, NextResponse } from "next/server";
// // import prisma from "@/lib/prisma";
// // import { getAbility } from "@/lib/casl/get-ability";
// // import { ProposalStatus } from "@/generated/prisma/client"; // Use your generated types

// // export async function POST(req: NextRequest) {
// //   const ability = await getAbility();
// //   if (!ability?.can("makeDecision", "Proposal")) {
// //     return NextResponse.json({ error: "Forbidden" }, { status: 403 });
// //   }

// //   const { proposalId, decision, remarks } = await req.json();

// //   // Map decision to the correct ProposalStatus enum
// //   const statusMap: Record<string, ProposalStatus> = {
// //     REJECT: "STAGE_1_REJECTED",
// //     ACCEPT_NO_CORRECTIONS: "ACCEPTED__NO_CORRECTIONS",
// //     TENTATIVE_ACCEPT: "TENTATIVELY_ACCEPTED",
// //   };

// //   const status = statusMap[decision];

// //   if (!status) {
// //     return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
// //   }

// //   const proposal = await prisma.proposal.findUnique({
// //     where: { id: proposalId },
// //     include: { cycle: true },
// //   });

// //   const windowDays = proposal?.cycle?.revisionWindowDays ?? 7;
// //   const revisionDeadline = new Date(
// //     Date.now() + windowDays * 24 * 60 * 60 * 1000,
// //   );

// //   await prisma.proposal.update({
// //     where: { id: proposalId },
// //     data: {
// //       stage1Decision: decision,
// //       stage1DecisionDate: new Date(),
// //       status,
// //       chairRemarks: remarks,
// //       ...(decision === "TENTATIVE_ACCEPT" && {
// //         revisionRequestedAt: new Date(),
// //         revisionDeadline,
// //       }),
// //     },
// //   });

// //   return NextResponse.json({ success: true });
// // }
