import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { z } from "zod";
import { sendMail } from "@/lib/mailer";

const schema = z.object({
  proposalId: z.string(),
  reviewerIds: z.array(z.string()).min(1).max(4),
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

  const { proposalId, reviewerIds } = parsed.data;

  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: { cycle: true, assignments: true },
  });
  if (!proposal)
    return NextResponse.json({ error: "Proposal not found" }, { status: 404 });

  const cycleNow = new Date();
  if (!proposal.cycle.isActive) {
    return NextResponse.json(
      { error: "Cannot assign reviewers: grant cycle is not active." },
      { status: 400 },
    );
  }
  if (proposal.cycle.stage2End && proposal.cycle.stage2End < cycleNow) {
    return NextResponse.json(
      { error: "Cannot assign reviewers: grant cycle has ended." },
      { status: 400 },
    );
  }

  const validStatuses = [
    "SUBMITTED",
    "UNDER_STAGE_1_REVIEW",
    "REVISED_PROPOSAL_SUBMITTED",
    "UNDER_STAGE_2_REVIEW",
  ];

  if (
    ["FINAL_ACCEPTED", "FINAL_REJECTED", "STAGE_1_REJECTED"].includes(
      proposal.status,
    )
  ) {
    return NextResponse.json(
      {
        error:
          "Cannot assign reviewers: a final decision has already been made.",
      },
      { status: 400 },
    );
  }

  if (!validStatuses.includes(proposal.status))
    return NextResponse.json(
      { error: `Cannot assign reviewers. Current status: ${proposal.status}` },
      { status: 400 },
    );

  // const totalAfterAssign = proposal.assignments.length + reviewerIds.length;
  const activeAssignments = proposal.assignments.filter(
    (a: { assignmentRemovedAt: Date | null }) => !a.assignmentRemovedAt,
  );
  const totalAfterAssign = activeAssignments.length + reviewerIds.length;
  if (totalAfterAssign > proposal.cycle.maxReviewers)
    return NextResponse.json(
      {
        error: `This would exceed the cycle's max reviewer limit (${proposal.cycle.maxReviewers}). Currently ${activeAssignments.length} active.`,
      },
      { status: 400 },
    );

  const results = [];
  const warnings: string[] = [];
  const notifyEmails: { email: string; name: string }[] = [];

  for (const reviewerId of reviewerIds) {
    const reviewer = await prisma.reviewerProfile.findUnique({
      where: { userId: reviewerId },
      include: {
        assignments: true,
        user: { select: { name: true, email: true } },
      },
    });
    if (!reviewer) {
      warnings.push(`Reviewer ${reviewerId} not found`);
      continue;
    }
    if (!reviewer.isCurrentlyActive) {
      warnings.push(`Reviewer ${reviewer.user.name} is inactive — skipped`);
      continue;
    }

    const cycleMembership = await prisma.cycleReviewer.findUnique({
      where: {
        cycleId_reviewerProfileId: {
          cycleId: proposal.cycleId,
          reviewerProfileId: reviewerId,
        },
      },
    });
    // if (!cycleMembership || !cycleMembership.isAppointed) {
    //   warnings.push(
    //     `Reviewer ${reviewer.user.name} is not appointed to this grant cycle — skipped`,
    //   );
    //   continue;
    // }
    if (!cycleMembership) {
      await prisma.cycleReviewer.create({
        data: {
          cycleId: proposal.cycleId,
          reviewerProfileId: reviewerId,
          isAppointed: true,
        },
      });
      warnings.push(
        `Reviewer ${reviewer.user.name} was auto-appointed to this cycle`,
      );
    } else if (!cycleMembership.isAppointed) {
      await prisma.cycleReviewer.update({
        where: { id: cycleMembership.id },
        data: { isAppointed: true },
      });
    }

    if (reviewer.assignments.length >= reviewer.maxReviewLoad) {
      warnings.push(
        `Reviewer ${reviewer.user.name} is at max load (${reviewer.maxReviewLoad}) — proceeding anyway`,
      );
    }

    try {
      const asgn = await prisma.reviewAssignment.create({
        data: { proposalId, reviewerProfileId: reviewerId },
      });
      await prisma.stage1Review.create({ data: { assignmentId: asgn.id } });
      results.push(asgn);
      notifyEmails.push({
        email: reviewer.user.email,
        name: reviewer.user.name,
      });
    } catch (e: any) {
      if (e.code === "P2002") {
        warnings.push(
          `Reviewer ${reviewer.user.name} already assigned — skipped`,
        );
      } else {
        throw e;
      }
    }
  }

  if (results.length > 0) {
    if (proposal.status === "SUBMITTED") {
      await prisma.proposal.update({
        where: { id: proposalId },
        data: { status: "UNDER_STAGE_1_REVIEW" },
      });
    }
    await log(session.user.id, "REVIEWERS_ASSIGNED", proposalId, {
      reviewerIds,
      count: results.length,
    });

    for (const { email, name } of notifyEmails) {
      try {
        await sendMail({
          to: email,
          subject: `[NSU CTRG] New Proposal Assigned for Review`,
          html: `
            <div style="font-family:sans-serif;max-width:600px;margin:auto">
              <h2 style="color:#061742">NSU CTRG – Review Assignment</h2>
              <p>Dear ${name},</p>
              <p>You have been assigned to review a new grant proposal:</p>
              <table style="border-collapse:collapse;width:100%;margin:16px 0">
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold">Proposal</td><td style="padding:8px;border:1px solid #ddd">${proposal.title}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold">PI</td><td style="padding:8px;border:1px solid #ddd">${proposal.piName}</td></tr>
                <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold">Cycle</td><td style="padding:8px;border:1px solid #ddd">${proposal.cycle.title}</td></tr>
              </table>
              <p>Please log in to the CTRG portal to submit your Stage 1 review.</p>
              <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
              <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
            </div>
          `,
        });
      } catch (emailErr) {
        console.error(`Failed to notify reviewer ${email}:`, emailErr);
      }
    }
  }

  return NextResponse.json({
    message: `${results.length} reviewer(s) assigned successfully.`,
    assigned: results.length,
    warnings,
  });
}

export async function PATCH(req: NextRequest) {
  // Unassign a reviewer from a proposal
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { assignmentId } = await req.json();
  if (!assignmentId)
    return NextResponse.json(
      { error: "assignmentId required" },
      { status: 400 },
    );

  const assignment = await prisma.reviewAssignment.findUnique({
    where: { id: assignmentId },
    include: { proposal: true },
  });
  if (!assignment)
    return NextResponse.json(
      { error: "Assignment not found" },
      { status: 404 },
    );

  if (["FINAL_ACCEPTED", "FINAL_REJECTED"].includes(assignment.proposal.status))
    return NextResponse.json(
      { error: "Cannot reassign after final decision" },
      { status: 400 },
    );

  await prisma.reviewAssignment.update({
    where: { id: assignmentId },
    data: { assignmentRemovedAt: new Date() },
  });

  // Optionally update proposal status back if needed
  const remaining = await prisma.reviewAssignment.count({
    where: { proposalId: assignment.proposalId, assignmentRemovedAt: null },
  });
  if (
    remaining === 0 &&
    assignment.proposal.status === "UNDER_STAGE_1_REVIEW"
  ) {
    await prisma.proposal.update({
      where: { id: assignment.proposalId },
      data: { status: "SUBMITTED" },
    });
  }

  await log(session.user.id, "REVIEWER_UNASSIGNED", assignment.proposalId, {
    assignmentId,
  });
  return NextResponse.json({ message: "Reviewer unassigned" });
}

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";
// import { log } from "@/lib/audit";
// import { z } from "zod";
// import { Resend } from "resend";

// const resend = new Resend(process.env.RESEND_API_KEY);

// const schema = z.object({
//   proposalId: z.string(),
//   reviewerIds: z.array(z.string()).min(1).max(4),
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

//   const { proposalId, reviewerIds } = parsed.data;

//   const proposal = await prisma.proposal.findUnique({
//     where: { id: proposalId },
//     include: { cycle: true, assignments: true },
//   });
//   if (!proposal)
//     return NextResponse.json({ error: "Proposal not found" }, { status: 404 });

//   const validStatuses = ["SUBMITTED", "UNDER_STAGE_1_REVIEW"];
//   if (!validStatuses.includes(proposal.status))
//     return NextResponse.json(
//       { error: `Cannot assign reviewers. Current status: ${proposal.status}` },
//       { status: 400 },
//     );

//   const totalAfterAssign = proposal.assignments.length + reviewerIds.length;
//   if (totalAfterAssign > proposal.cycle.maxReviewers)
//     return NextResponse.json(
//       {
//         error: `This would exceed the cycle's max reviewer limit (${proposal.cycle.maxReviewers}). Currently ${proposal.assignments.length} assigned.`,
//       },
//       { status: 400 },
//     );

//   const results = [];
//   const warnings: string[] = [];
//   const notifyEmails: { email: string; name: string }[] = [];

//   for (const reviewerId of reviewerIds) {
//     const reviewer = await prisma.reviewerProfile.findUnique({
//       where: { userId: reviewerId },
//       include: {
//         assignments: true,
//         user: { select: { name: true, email: true } },
//       },
//     });
//     if (!reviewer) {
//       warnings.push(`Reviewer ${reviewerId} not found`);
//       continue;
//     }
//     if (!reviewer.isCurrentlyActive) {
//       warnings.push(`Reviewer ${reviewer.user.name} is inactive — skipped`);
//       continue;
//     }
//     if (reviewer.assignments.length >= reviewer.maxReviewLoad) {
//       warnings.push(
//         `Reviewer ${reviewer.user.name} is at max load (${reviewer.maxReviewLoad}) — proceeding anyway`,
//       );
//     }

//     try {
//       const asgn = await prisma.reviewAssignment.create({
//         data: { proposalId, reviewerProfileId: reviewerId },
//       });

//       await prisma.stage1Review.create({ data: { assignmentId: asgn.id } });
//       results.push(asgn);
//       notifyEmails.push({
//         email: reviewer.user.email,
//         name: reviewer.user.name,
//       });
//     } catch (e: any) {
//       if (e.code === "P2002") {
//         warnings.push(
//           `Reviewer ${reviewer.user.name} already assigned — skipped`,
//         );
//       } else {
//         throw e;
//       }
//     }
//   }

//   if (results.length > 0) {
//     if (proposal.status === "SUBMITTED") {
//       await prisma.proposal.update({
//         where: { id: proposalId },
//         data: { status: "UNDER_STAGE_1_REVIEW" },
//       });
//     }
//     await log(session.user.id, "REVIEWERS_ASSIGNED", proposalId, {
//       reviewerIds,
//       count: results.length,
//     });

//     // ✅ NEW: Notify each newly assigned reviewer (Req 6)
//     for (const { email, name } of notifyEmails) {
//       try {
//         await resend.emails.send({
//           from: process.env.EMAIL_FROM ?? "NSU CTRG <noreply@yourdomain.com>",
//           to: email,
//           subject: `[NSU CTRG] New Proposal Assigned for Review`,
//           html: `
//             <div style="font-family:sans-serif;max-width:600px;margin:auto">
//               <h2 style="color:#1a1a1a">NSU CTRG – Review Assignment</h2>
//               <p>Dear ${name},</p>
//               <p>
//                 You have been assigned to review a new grant proposal:
//               </p>
//               <table style="border-collapse:collapse;width:100%;margin:16px 0">
//                 <tr>
//                   <td style="padding:8px;border:1px solid #ddd;font-weight:bold">Proposal Title</td>
//                   <td style="padding:8px;border:1px solid #ddd">${proposal.title}</td>
//                 </tr>
//                 <tr>
//                   <td style="padding:8px;border:1px solid #ddd;font-weight:bold">PI Name</td>
//                   <td style="padding:8px;border:1px solid #ddd">${proposal.piName}</td>
//                 </tr>
//                 <tr>
//                   <td style="padding:8px;border:1px solid #ddd;font-weight:bold">Department</td>
//                   <td style="padding:8px;border:1px solid #ddd">${proposal.piDepartment}</td>
//                 </tr>
//                 <tr>
//                   <td style="padding:8px;border:1px solid #ddd;font-weight:bold">Grant Cycle</td>
//                   <td style="padding:8px;border:1px solid #ddd">${proposal.cycle.title}</td>
//                 </tr>
//               </table>
//               <p>
//                 Please log in to the CTRG portal to download the proposal files and
//                 submit your Stage 1 review.
//               </p>
//               <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
//               <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
//             </div>
//           `,
//         });
//       } catch (emailErr) {
//         console.error(`Failed to notify reviewer ${email}:`, emailErr);
//       }
//     }
//   }

//   return NextResponse.json({
//     message: `${results.length} reviewer(s) assigned successfully.`,
//     assigned: results.length,
//     warnings,
//   });
// }
