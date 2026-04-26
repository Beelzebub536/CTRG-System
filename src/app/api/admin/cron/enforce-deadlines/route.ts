import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { sendMail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  // Accept either x-cron-secret header (from cron-job.org) OR SRC_CHAIR session
  const cronSecret = req.headers.get("x-cron-secret");
  const isValidCron = !!cronSecret && cronSecret === process.env.CRON_SECRET;

  if (!isValidCron) {
    const session = await getServerSession();
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const now = new Date();

  const endedCycles: Array<{ id: string; stage2End: Date | null }> =
    await prisma.grantCycle.findMany({
      where: { isActive: true, stage2End: { lt: now } },
      select: { id: true, stage2End: true },
    });

  for (const cycle of endedCycles) {
    await prisma.grantCycle.update({
      where: { id: cycle.id },
      data: { isActive: false },
    });
    await prisma.cycleReviewer.updateMany({
      where: { cycleId: cycle.id },
      data: { isAppointed: false },
    });
    await log("SYSTEM", "GRANT_CYCLE_AUTO_CLOSED", cycle.id, {
      stage2End: cycle.stage2End,
    });
  }

  // Auto-unassign reviewers past their stage1 deadline
  const now_check = new Date();
  const lateAssignments = await prisma.reviewAssignment.findMany({
    where: {
      assignmentRemovedAt: null,
      stage1Review: { status: { in: ["ASSIGNED", "DRAFT"] } },
      proposal: {
        status: "UNDER_STAGE_1_REVIEW",
        cycle: { stage1End: { lt: now_check } },
      },
    },
    select: { id: true, proposalId: true },
  });

  for (const a of lateAssignments) {
    await prisma.reviewAssignment.update({
      where: { id: a.id },
      data: { assignmentRemovedAt: now_check },
    });
    await prisma.stage1Review.update({
      where: { assignmentId: a.id },
      data: { status: "LATE" },
    });
  }

  const overdueProposals = await prisma.proposal.findMany({
    where: {
      status: "REVISION_REQUESTED",
      revisionDeadline: { lt: now },
      isDeleted: false,
    },
    include: {
      piProfile: { include: { user: { select: { name: true, email: true } } } },
    },
  });

  if (overdueProposals.length === 0) {
    return NextResponse.json({
      message: "No overdue proposals.",
      rejected: [],
      cyclesClosed: endedCycles.map((c) => c.id),
    });
  }

  const rejected: { id: string; title: string; deadline: Date | null }[] = [];

  for (const p of overdueProposals) {
    await prisma.proposal.update({
      where: { id: p.id },
      data: {
        status: "FINAL_REJECTED" as any,
        finalDecision: "REJECT" as any,
        finalDecisionDate: now,
        chairRemarks: "Auto-rejected: revision deadline missed.",
      },
    });

    await log("SYSTEM", "REVISION_DEADLINE_MISSED_AUTO_REJECTED", p.id, {
      deadline: p.revisionDeadline,
      rejectedAt: now,
    });

    const piEmail = p.piProfile?.user?.email ?? p.piEmail;
    const piName = p.piProfile?.user?.name ?? p.piName;

    try {
      await sendMail({
        to: piEmail,
        subject: `[NSU CTRG] Proposal Auto-Rejected – Revision Deadline Missed`,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:auto">
            <h2 style="color:#c00">NSU CTRG – Proposal Auto-Rejected</h2>
            <p>Dear ${piName},</p>
            <p>Your proposal <strong>"${p.title}"</strong> (Code: <code>${p.proposalCode}</code>) has been automatically rejected because the revision deadline was missed.</p>
            <p>If you believe this is in error, please contact the SRC Chair immediately.</p>
            <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
            <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
          </div>
        `,
      });
    } catch (emailErr) {
      console.error(`Failed to notify PI ${piEmail}:`, emailErr);
    }

    rejected.push({ id: p.id, title: p.title, deadline: p.revisionDeadline });
  }

  return NextResponse.json({
    message: `Processed ${rejected.length} overdue proposal(s).`,
    rejected,
    cyclesClosed: endedCycles.map((c) => c.id),
  });
}

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = new Date();
  const overdue = await prisma.proposal.findMany({
    where: {
      status: "REVISION_REQUESTED",
      revisionDeadline: { lt: now },
      isDeleted: false,
    },
    select: {
      id: true,
      proposalCode: true,
      title: true,
      revisionDeadline: true,
    },
  });

  return NextResponse.json({ count: overdue.length, proposals: overdue });
}

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";
// import { log } from "@/lib/audit";
// import { sendMail } from "@/lib/mailer";

// /**
//  * POST /api/admin/cron/enforce-deadlines
//  *
//  * Auto-rejects proposals that missed their revision deadline.
//  * Accepts either:
//  *   - x-cron-secret header matching CRON_SECRET env var (for scheduled jobs)
//  *   - Authenticated SRC_CHAIR session (for manual trigger from dashboard)
//  */
// export async function POST(req: NextRequest) {
//   const cronSecret = req.headers.get("x-cron-secret");
//   const isValidCron = !!cronSecret && cronSecret === process.env.CRON_SECRET;

//   if (!isValidCron) {
//     const session = await getServerSession();
//     if (!session)
//       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//     if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
//       return NextResponse.json({ error: "Forbidden" }, { status: 403 });
//   }

//   const now = new Date();

//   const overdueProposals = await prisma.proposal.findMany({
//     where: {
//       status: "REVISION_REQUESTED",
//       revisionDeadline: { lt: now },
//       isDeleted: false,
//     },
//     include: {
//       piProfile: { include: { user: { select: { name: true, email: true } } } },
//     },
//   });

//   if (overdueProposals.length === 0) {
//     return NextResponse.json({
//       message: "No overdue proposals.",
//       rejected: [],
//     });
//   }

//   const rejected: { id: string; title: string; deadline: Date | null }[] = [];

//   for (const p of overdueProposals) {
//     await prisma.proposal.update({
//       where: { id: p.id },
//       data: {
//         status: "FINAL_REJECTED" as any,
//         finalDecision: "REJECTED" as any,
//         finalDecisionDate: now,
//         finalRemarks: "Auto-rejected: revision deadline missed.",
//       },
//     });

//     await log("SYSTEM", "REVISION_DEADLINE_MISSED_AUTO_REJECTED", p.id, {
//       deadline: p.revisionDeadline,
//       rejectedAt: now,
//       reason: "PI did not submit revision before deadline",
//     });

//     const piEmail = p.piProfile?.user?.email ?? p.piEmail;
//     const piName = p.piProfile?.user?.name ?? p.piName;

//     try {
//       await sendMail({
//         to: piEmail,
//         subject: `[NSU CTRG] Proposal Auto-Rejected – Revision Deadline Missed`,
//         html: `
//           <div style="font-family:sans-serif;max-width:600px;margin:auto">
//             <h2 style="color:#c00">NSU CTRG – Proposal Auto-Rejected</h2>
//             <p>Dear ${piName},</p>
//             <p>
//               Unfortunately, your proposal <strong>"${p.title}"</strong>
//               (Code: <code>${p.proposalCode}</code>) has been automatically
//               rejected because the revision deadline of
//               <strong>${p.revisionDeadline?.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</strong>
//               was missed.
//             </p>
//             <p>If you believe this is in error, please contact the SRC Chair immediately.</p>
//             <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
//             <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
//           </div>
//         `,
//       });
//     } catch (emailErr) {
//       console.error(
//         `Failed to notify PI ${piEmail} of auto-rejection:`,
//         emailErr,
//       );
//     }

//     rejected.push({ id: p.id, title: p.title, deadline: p.revisionDeadline });
//   }

//   return NextResponse.json({
//     message: `Processed ${rejected.length} overdue proposal(s).`,
//     rejected,
//   });
// }

// // GET: preview how many are overdue without taking action
// export async function GET(req: NextRequest) {
//   const session = await getServerSession();
//   if (!session)
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });

//   const now = new Date();
//   const overdue = await prisma.proposal.findMany({
//     where: {
//       status: "REVISION_REQUESTED",
//       revisionDeadline: { lt: now },
//       isDeleted: false,
//     },
//     select: {
//       id: true,
//       proposalCode: true,
//       title: true,
//       revisionDeadline: true,
//     },
//   });

//   return NextResponse.json({ count: overdue.length, proposals: overdue });
// }
