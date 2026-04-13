import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { sendMail } from "@/lib/mailer";
import { z } from "zod";

const schema = z.object({
  proposalId: z.string(),
  decision: z.enum(["ACCEPT", "REJECT"]),
  finalGrantAmount: z.number().positive().optional(),
  finalRemarks: z.string().optional(),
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

  const { proposalId, decision, finalGrantAmount, finalRemarks } = parsed.data;

  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId, isDeleted: false },
    include: {
      piProfile: { include: { user: { select: { name: true, email: true } } } },
    },
  });
  if (!proposal)
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 });

  // Only allow final decision after Stage 2 review or direct acceptance
  const validStatuses = ["UNDER_STAGE_2_REVIEW", "ACCEPTED__NO_CORRECTIONS"];
  if (!validStatuses.includes(proposal.status))
    return NextResponse.json(
      {
        error: `Cannot finalize. Status: ${proposal.status}. Must be: ${validStatuses.join(" | ")}`,
      },
      { status: 400 },
    );

  if (decision === "ACCEPT" && !finalGrantAmount)
    return NextResponse.json(
      { error: "finalGrantAmount is required when accepting" },
      { status: 400 },
    );

  const newStatus = decision === "ACCEPT" ? "FINAL_ACCEPTED" : "FINAL_REJECTED";

  await prisma.proposal.update({
    where: { id: proposalId },
    data: {
      status: newStatus as any,
      finalDecision: decision,
      finalDecisionDate: new Date(),
      finalGrantAmount: decision === "ACCEPT" ? finalGrantAmount : undefined,
      chairRemarks: finalRemarks ?? undefined,
    },
  });

  await log(session.user.id, "FINAL_DECISION", proposalId, {
    decision,
    finalGrantAmount,
  });

  // Email the PI
  const piEmail = proposal.piProfile?.user?.email ?? proposal.piEmail;
  const piName = proposal.piProfile?.user?.name ?? proposal.piName;
  try {
    await sendMail({
      to: piEmail,
      subject: `[NSU CTRG] Final Decision – ${proposal.title}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:auto">
          <h2 style="color:#061742">NSU CTRG – Final Grant Decision</h2>
          <p>Dear ${piName},</p>
          <p>The SRC has made a final decision on your proposal <strong>"${proposal.title}"</strong> (Code: <code>${proposal.proposalCode}</code>).</p>
          <table style="border-collapse:collapse;width:100%;margin:16px 0">
            <tr>
              <td style="padding:8px;border:1px solid #ddd;font-weight:bold">Decision</td>
              <td style="padding:8px;border:1px solid #ddd;color:${decision === "ACCEPT" ? "#1a7a1a" : "#c00"}">
                <strong>${decision === "ACCEPT" ? "✓ ACCEPTED" : "✗ REJECTED"}</strong>
              </td>
            </tr>
            ${
              decision === "ACCEPT" && finalGrantAmount
                ? `<tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold">Approved Amount</td><td style="padding:8px;border:1px solid #ddd"><strong>BDT ${finalGrantAmount.toLocaleString()}</strong></td></tr>`
                : ""
            }
            ${
              finalRemarks
                ? `<tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold">Remarks</td><td style="padding:8px;border:1px solid #ddd">${finalRemarks}</td></tr>`
                : ""
            }
          </table>
          <p>Please log in to the CTRG portal for full details.</p>
          <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
          <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
        </div>
      `,
    });
  } catch (emailErr) {
    console.error("Failed to send final decision email:", emailErr);
  }

  return NextResponse.json({ message: "Final decision recorded", newStatus });
}

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";
// import { log } from "@/lib/audit";
// import { z } from "zod";

// const schema = z.object({
//   proposalId: z.string(),
//   decision: z.enum(["ACCEPT", "REJECT"]),
//   finalGrantAmount: z.number().positive().optional(),
//   finalRemarks: z.string().optional(),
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

//   const { proposalId, decision, finalGrantAmount, finalRemarks } = parsed.data;
//   const proposal = await prisma.proposal.findUnique({
//     where: { id: proposalId },
//   });
//   if (!proposal)
//     return NextResponse.json({ error: "Not found" }, { status: 404 });

//   const validStatuses = [
//     "UNDER_STAGE_2_REVIEW",
//     "ACCEPTED__NO_CORRECTIONS",
//     "UNDER_STAGE_1_REVIEW",
//   ];
//   if (!validStatuses.includes(proposal.status))
//     return NextResponse.json(
//       { error: `Cannot finalize. Status: ${proposal.status}` },
//       { status: 400 },
//     );

//   const newStatus = decision === "ACCEPT" ? "FINAL_ACCEPTED" : "FINAL_REJECTED";

//   await prisma.proposal.update({
//     where: { id: proposalId },
//     data: {
//       status: newStatus as any,
//       finalDecision: decision,
//       finalDecisionDate: new Date(),
//       finalGrantAmount: finalGrantAmount ?? undefined,
//       chairRemarks: finalRemarks ?? undefined,
//     },
//   });

//   await log(session.user.id, "FINAL_DECISION", proposalId, {
//     decision,
//     finalGrantAmount,
//   });
//   return NextResponse.json({ message: "Final decision recorded", newStatus });
// }
