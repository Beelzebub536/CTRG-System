import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  type ReviewerWithRelations = Prisma.ReviewerProfileGetPayload<{
    include: {
      user: {
        select: {
          id: true;
          name: true;
          email: true;
          department: true;
          status: true;
        };
      };
      assignments: {
        include: {
          proposal: { select: { status: true } };
          stage1Review: { select: { status: true } };
          stage2Review: { select: { status: true } };
        };
      };
    };
  }>;

  const reviewers: ReviewerWithRelations[] =
    await prisma.reviewerProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            department: true,
            status: true,
          },
        },
        assignments: {
          include: {
            proposal: { select: { status: true } },
            stage1Review: { select: { status: true } },
            stage2Review: { select: { status: true } },
          },
        },
      },
    });

  return NextResponse.json({
    reviewers: reviewers.map((r) => ({
      userId: r.userId,
      name: r.user.name,
      email: r.user.email,
      department: r.user.department,
      status: r.user.status,
      expertise: r.expertise,
      maxReviewLoad: r.maxReviewLoad,
      isCurrentlyActive: r.isCurrentlyActive,
      workload: {
        totalAssigned: r.assignments.length,

        stage1Pending: r.assignments.filter(
          (a) =>
            !a.stage1Review ||
            ["ASSIGNED", "DRAFT"].includes(a.stage1Review.status),
        ).length,

        stage1Completed: r.assignments.filter(
          (a) => a.stage1Review?.status === "SUBMITTED",
        ).length,

        // ✅ FIX: Stage 2 pending = assignments where proposal is in Stage 2
        // AND the reviewer has not yet submitted a Stage 2 review
        stage2Pending: r.assignments.filter(
          (a) =>
            ["UNDER_STAGE_2_REVIEW", "REVISED_PROPOSAL_SUBMITTED"].includes(
              a.proposal.status,
            ) && a.stage2Review?.status !== "SUBMITTED",
        ).length,

        stage2Completed: r.assignments.filter(
          (a) => a.stage2Review?.status === "SUBMITTED",
        ).length,

        availableSlots: Math.max(0, r.maxReviewLoad - r.assignments.length),
      },
    })),
  });
}

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";
// import { Prisma } from "@/generated/prisma/client";

// export async function GET(req: NextRequest) {
//   const session = await getServerSession();
//   if (!session)
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });

//   type ReviewerWithRelations = Prisma.ReviewerProfileGetPayload<{
//     include: {
//       user: {
//         select: {
//           id: true;
//           name: true;
//           email: true;
//           department: true;
//           status: true;
//         };
//       };
//       assignments: {
//         include: {
//           stage1Review: { select: { status: true } };
//           stage2Review: { select: { status: true } };
//         };
//       };
//     };
//   }>;

//   const reviewers: ReviewerWithRelations[] =
//     await prisma.reviewerProfile.findMany({
//       include: {
//         user: {
//           select: {
//             id: true,
//             name: true,
//             email: true,
//             department: true,
//             status: true,
//           },
//         },
//         // _count: {
//         //     select: {assignments: true }
//         // },
//         assignments: {
//           include: {
//             stage1Review: { select: { status: true } },
//             stage2Review: { select: { status: true } },
//           },
//         },
//       },
//     });

//   return NextResponse.json({
//     reviewers: reviewers.map((r) => ({
//       userId: r.userId,
//       name: r.user.name,
//       email: r.user.email,
//       department: r.user.department,
//       status: r.user.status,
//       expertise: r.expertise,
//       maxReviewLoad: r.maxReviewLoad,
//       isCurrentlyActive: r.isCurrentlyActive,
//       workload: {
//         totalAssigned: r.assignments.length,
//         stage1Pending: r.assignments.filter((a) =>
//           ["ASSIGNED", "DRAFT"].includes(a.stage1Review?.status ?? ""),
//         ).length,
//         stage1Completed: r.assignments.filter(
//           (a) => a.stage1Review?.status === "SUBMITTED",
//         ).length,
//         stage2Pending: r.assignments.filter((a) =>
//           ["ASSIGNED", "DRAFT"].includes(a.stage2Review?.status ?? ""),
//         ).length,
//         stage2Completed: r.assignments.filter(
//           (a) => a.stage2Review?.status === "SUBMITTED",
//         ).length,
//         availableSlots: Math.max(0, r.maxReviewLoad - r.assignments.length),
//       },
//     })),
//   });
// }
