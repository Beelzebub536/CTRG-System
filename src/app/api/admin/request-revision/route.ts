import { getAbility } from "@/lib/casl/get-ability";
import { getServerSession } from "@/lib/get-session";
import { log } from "@/lib/audit";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { sendMail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  const ability = await getAbility();

  if (!ability?.can("makeDecision", "Proposal"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { proposalId } = await req.json();

  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: {
      cycle: true,
      piProfile: { include: { user: { select: { name: true, email: true } } } },
    },
  });

  if (!proposal)
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 });

  // if (proposal.status !== "TENTATIVELY_ACCEPTED")
  if (!["REVISION_REQUESTED"].includes(proposal.status))
    return NextResponse.json(
      {
        error: `Cannot request revision. Status must be REVISION_REQUESTED. Current: ${proposal.status}`,
      },
      { status: 400 },
    );

  const revisionWindowDays = proposal.cycle?.revisionWindowDays ?? 7;
  const deadline = new Date();
  deadline.setDate(deadline.getDate() + revisionWindowDays);

  await prisma.proposal.update({
    where: { id: proposalId },
    data: {
      status: "REVISION_REQUESTED",
      revisionDeadline: deadline,
      revisionRequestedAt: new Date(),
    },
  });

  await log(session!.user.id, "REVISION_REQUESTED", proposalId, {
    deadline,
    revisionWindowDays,
  });

  const piEmail = proposal.piProfile?.user?.email ?? proposal.piEmail;
  const piName = proposal.piProfile?.user?.name ?? proposal.piName;
  const deadlineStr = deadline.toLocaleDateString("en-GB", {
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
          <p>Your proposal <strong>"${proposal.title}"</strong> (Code: <code>${proposal.proposalCode}</code>) has been <strong>Tentatively Accepted</strong>. You must submit a revised version addressing the reviewers' comments.</p>
          <table style="border-collapse:collapse;width:100%;margin:16px 0">
            <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold">Revision Deadline</td><td style="padding:8px;border:1px solid #ddd;color:#c00"><strong>${deadlineStr}</strong></td></tr>
            <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold">Days Allowed</td><td style="padding:8px;border:1px solid #ddd">${revisionWindowDays} days</td></tr>
          </table>
          <p>Please log in to the CTRG portal to view the reviewer comments and submit your revised proposal before the deadline.</p>
          <p style="color:#c00"><strong>Failure to submit by the deadline will result in automatic rejection.</strong></p>
          <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
          <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
        </div>
      `,
    });
  } catch (emailErr) {
    console.error("Failed to send PI revision email:", emailErr);
  }

  return NextResponse.json({
    success: true,
    message: "Revision requested. PI has been notified.",
    deadline,
  });
}

// import { getAbility } from "@/lib/casl/get-ability";
// import { getServerSession } from "@/lib/get-session";
// import { log } from "@/lib/audit";
// import prisma from "@/lib/prisma";
// import { NextRequest, NextResponse } from "next/server";
// import { Resend } from "resend";

// const resend = new Resend(process.env.RESEND_API_KEY);

// export async function POST(req: NextRequest) {
//   const session = await getServerSession();
//   const ability = await getAbility();

//   if (!ability?.can("makeDecision", "Proposal")) {
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });
//   }

//   const { proposalId } = await req.json();

//   const proposal = await prisma.proposal.findUnique({
//     where: { id: proposalId },
//     include: {
//       cycle: true,
//       piProfile: { include: { user: { select: { name: true, email: true } } } },
//     },
//   });

//   if (!proposal) {
//     return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
//   }

//   // ✅ FIX: Only allow this action from TENTATIVELY_ACCEPTED state
//   if (proposal.status !== "TENTATIVELY_ACCEPTED") {
//     return NextResponse.json(
//       {
//         error: `Cannot request revision. Proposal must be in 'Tentatively Accepted' state. Current status: ${proposal.status}`,
//       },
//       { status: 400 },
//     );
//   }

//   const revisionWindowDays = proposal.cycle?.revisionWindowDays ?? 7;
//   const deadline = new Date();
//   deadline.setDate(deadline.getDate() + revisionWindowDays);

//   await prisma.proposal.update({
//     where: { id: proposalId },
//     data: {
//       status: "REVISION_REQUESTED",
//       revisionDeadline: deadline,
//       revisionRequestedAt: new Date(),
//     },
//   });

//   await log(session!.user.id, "REVISION_REQUESTED", proposalId, {
//     deadline,
//     revisionWindowDays,
//   });

//   // ✅ NEW: Notify the PI by email (Req 9)
//   const piEmail = proposal.piProfile?.user?.email ?? proposal.piEmail;
//   const piName = proposal.piProfile?.user?.name ?? proposal.piName;
//   const deadlineStr = deadline.toLocaleDateString("en-GB", {
//     day: "numeric",
//     month: "long",
//     year: "numeric",
//   });

//   try {
//     await resend.emails.send({
//       from: process.env.EMAIL_FROM ?? "NSU CTRG <noreply@yourdomain.com>",
//       to: piEmail,
//       subject: `[NSU CTRG] Revision Required – ${proposal.title}`,
//       html: `
//         <div style="font-family:sans-serif;max-width:600px;margin:auto">
//           <h2 style="color:#1a1a1a">NSU CTRG – Revision Required</h2>
//           <p>Dear ${piName},</p>
//           <p>
//             Your proposal <strong>"${proposal.title}"</strong>
//             (Code: <code>${proposal.proposalCode}</code>) has been
//             <strong>Tentatively Accepted</strong> by the SRC. You are required to submit
//             a revised version addressing the reviewers' comments.
//           </p>
//           <table style="border-collapse:collapse;width:100%;margin:16px 0">
//             <tr>
//               <td style="padding:8px;border:1px solid #ddd;font-weight:bold">Revision Deadline</td>
//               <td style="padding:8px;border:1px solid #ddd;color:#c00"><strong>${deadlineStr}</strong></td>
//             </tr>
//             <tr>
//               <td style="padding:8px;border:1px solid #ddd;font-weight:bold">Days Allowed</td>
//               <td style="padding:8px;border:1px solid #ddd">${revisionWindowDays} days</td>
//             </tr>
//           </table>
//           <p>
//             Please log in to the CTRG portal to view the reviewer comments and submit
//             your revised proposal before the deadline.
//           </p>
//           <p style="color:#c00"><strong>
//             Failure to submit by the deadline will result in automatic rejection of your proposal.
//           </strong></p>
//           <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
//           <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
//         </div>
//       `,
//     });
//   } catch (emailErr) {
//     // Email failure should not fail the operation — just log it
//     console.error("Failed to send PI revision email:", emailErr);
//   }

//   return NextResponse.json({
//     success: true,
//     message: "Revision requested. PI has been notified.",
//     deadline,
//   });
// }
