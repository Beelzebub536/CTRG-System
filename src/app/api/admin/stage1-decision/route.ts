import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { sendMail } from "@/lib/mailer";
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
    include: {
      cycle: true,
      piProfile: { include: { user: { select: { name: true, email: true } } } },
    },
  });
  if (!proposal)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (proposal.status !== "UNDER_STAGE_1_REVIEW")
    return NextResponse.json(
      { error: `Cannot decide. Current status: ${proposal.status}` },
      { status: 400 },
    );

  let newStatus: string;
  let revisionDeadline: Date | undefined;
  let revisionRequestedAt: Date | undefined;

  if (decision === "REJECT") {
    newStatus = "STAGE_1_REJECTED";
  } else if (decision === "ACCEPT_NO_CORRECTIONS") {
    newStatus = "ACCEPTED__NO_CORRECTIONS";
  } else {
    // TENTATIVE_ACCEPT → directly set REVISION_REQUESTED with deadline
    newStatus = "REVISION_REQUESTED";
    const windowDays = proposal.cycle?.revisionWindowDays ?? 7;
    revisionDeadline = new Date();
    revisionDeadline.setDate(revisionDeadline.getDate() + windowDays);
    revisionRequestedAt = new Date();
  }

  await prisma.proposal.update({
    where: { id: proposalId },
    data: {
      status: newStatus as any,
      stage1Decision: decision,
      stage1DecisionDate: new Date(),
      chairRemarks: chairComments ?? null,
      ...(revisionDeadline && { revisionDeadline, revisionRequestedAt }),
    },
  });

  // Notify PI if revision requested
  if (newStatus === "REVISION_REQUESTED" && revisionDeadline) {
    const piEmail = proposal.piProfile?.user?.email ?? proposal.piEmail;
    const piName = proposal.piProfile?.user?.name ?? proposal.piName;
    const deadlineStr = revisionDeadline.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    try {
      await sendMail({
        to: piEmail,
        subject: `[NSU CTRG] Revision Required – ${proposal.title}`,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:auto">
            <h2 style="color:#1a1a1a">NSU CTRG – Revision Required</h2>
            <p>Dear ${piName},</p>
            <p>Your proposal <strong>"${proposal.title}"</strong> has been tentatively accepted. You must submit a revised version addressing reviewer comments.</p>
            <table style="border-collapse:collapse;width:100%;margin:16px 0">
              <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold">Revision Deadline</td><td style="padding:8px;border:1px solid #ddd;color:#c00"><strong>${deadlineStr}</strong></td></tr>
            </table>
            <p>Please log in to the CTRG portal to view reviewer comments and submit your revised proposal before the deadline.</p>
            <p style="color:#c00"><strong>Failure to submit by the deadline will result in automatic rejection.</strong></p>
            <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
            <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
          </div>
        `,
      });
    } catch (e) {
      console.error("Failed to notify PI of revision request:", e);
    }
  }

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

//   if (decision === "REJECT") {
//     newStatus = "STAGE_1_REJECTED";
//   } else if (decision === "ACCEPT_NO_CORRECTIONS") {
//     newStatus = "ACCEPTED__NO_CORRECTIONS";
//   } else {
//     newStatus = "REVISION_REQUESTED";
//   }

//   await prisma.proposal.update({
//     where: { id: proposalId },
//     data: {
//       status: newStatus as any,
//       stage1Decision: decision,
//       stage1DecisionDate: new Date(),
//       chairRemarks: chairComments,
//     },
//   });

//   await log(session.user.id, "STAGE1_DECISION", proposalId, {
//     decision,
//     newStatus,
//   });
//   return NextResponse.json({ message: "Decision recorded", newStatus });
// }
