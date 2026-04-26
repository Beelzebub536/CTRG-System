import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

type AssignmentWithSummary = Prisma.ReviewAssignmentGetPayload<{
  include: {
    proposal: {
      select: {
        id: true;
        title: true;
        status: true;
        piName: true;
        piDepartment: true;
        cycle: { select: { title: true } };
      };
    };
    stage1Review: {
      select: { status: true; totalScore: true; submittedAt: true };
    };
    stage2Review: {
      select: { status: true; submittedAt: true };
    };
  };
}>;

type AssignmentStats = Prisma.ReviewAssignmentGetPayload<{
  include: {
    stage1Review: { select: { status: true } };
    stage2Review: { select: { status: true } };
  };
}>;

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("REVIEWER"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const assignmentId = searchParams.get("assignmentId");

  if (assignmentId) {
    const assignment = await prisma.reviewAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        proposal: {
          include: {
            files: {
              where: { isDeleted: false },
              select: { id: true, name: true, type: true },
            },
          },
        },
        stage1Review: true,
        stage2Review: true,
      },
    });
    if (!assignment || assignment.reviewerProfileId !== session.user.id)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ assignment });
  }

  // Full list with summary
  const assignments: AssignmentWithSummary[] =
    await prisma.reviewAssignment.findMany({
      where: {
        reviewerProfileId: session.user.id,
        assignmentRemovedAt: null,
      },
      include: {
        proposal: {
          select: {
            id: true,
            title: true,
            status: true,
            piName: true,
            piDepartment: true,
            cycle: { select: { title: true } },
          },
        },
        stage1Review: {
          select: { status: true, totalScore: true, submittedAt: true },
        },
        stage2Review: {
          select: { status: true, submittedAt: true },
        },
      },
      orderBy: { assignedAt: "desc" },
    });

  // All-time stats (including past cycles - submitted and missed/late)
  const allAssignments: AssignmentStats[] =
    await prisma.reviewAssignment.findMany({
      where: { reviewerProfileId: session.user.id },
      include: {
        stage1Review: { select: { status: true } },
        stage2Review: { select: { status: true } },
      },
    });

  const totalSubmitted = allAssignments.filter(
    (a) =>
      a.stage1Review?.status === "SUBMITTED" ||
      a.stage2Review?.status === "SUBMITTED",
  ).length;

  const totalMissed = allAssignments.filter(
    (a) => a.stage1Review?.status === "LATE",
  ).length;

  const summary = {
    total: assignments.length,
    stage1Pending: assignments.filter(
      (a) =>
        !a.stage1Review ||
        ["ASSIGNED", "DRAFT"].includes(a.stage1Review.status),
    ).length,
    stage1Submitted: assignments.filter(
      (a) => a.stage1Review?.status === "SUBMITTED",
    ).length,
    stage2Pending: assignments.filter(
      (a) => !!a.stage2Review && a.stage2Review.status !== "SUBMITTED",
    ).length,
    stage2Submitted: assignments.filter(
      (a) => a.stage2Review?.status === "SUBMITTED",
    ).length,
    allCycles: {
      totalSubmitted,
      totalMissed,
    },
  };

  return NextResponse.json({ assignments, summary });
}

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";

// export async function GET(req: NextRequest) {
//   const session = await getServerSession();
//   if (!session)
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   if (!(session.user.roles as string[]).includes("REVIEWER"))
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });

//   const { searchParams } = new URL(req.url);
//   const assignmentId = searchParams.get("assignmentId");

//   // Single assignment lookup (for review pages)
//   if (assignmentId) {
//     const assignment = await prisma.reviewAssignment.findUnique({
//       where: { id: assignmentId },
//       include: {
//         proposal: {
//           include: {
//             files: {
//               where: { isDeleted: false },
//               select: { id: true, name: true, type: true },
//             },
//           },
//         },
//         stage1Review: true,
//         stage2Review: true,
//       },
//     });
//     if (!assignment || assignment.reviewerProfileId !== session.user.id)
//       return NextResponse.json({ error: "Not found" }, { status: 404 });
//     return NextResponse.json({ assignment });
//   }

//   // All assignments for this reviewer
//   const assignments = await prisma.reviewAssignment.findMany({
//     where: { reviewerProfileId: session.user.id },
//     include: {
//       proposal: {
//         include: { cycle: { select: { title: true } } },
//       },
//       stage1Review: true,
//       stage2Review: true,
//     },
//     orderBy: { assignedAt: "desc" },
//   });

//   return NextResponse.json({ assignments });
// }

// // import { NextRequest, NextResponse } from "next/server";
// // import { getServerSession } from "@/lib/get-session";
// // import { Prisma } from "@/generated/prisma/client";
// // import prisma from "@/lib/prisma";

// // type AssignmentWithRelations = Prisma.ReviewAssignmentGetPayload<{
// //   include: {
// //     proposal: {
// //       select: {
// //         id: true;
// //         title: true;
// //         status: true;
// //         piName: true;
// //         piDepartment: true;
// //         cycle: {
// //           select: { title: true };
// //         };
// //       };
// //     };
// //     stage1Review: {
// //       select: {
// //         status: true;
// //         totalScore: true;
// //         submittedAt: true;
// //       };
// //     };
// //     stage2Review: {
// //       select: {
// //         status: true;
// //         submittedAt: true;
// //       };
// //     };
// //   };
// // }>;

// // export async function GET(req: NextRequest) {
// //   const session = await getServerSession();

// //   if (!session) {
// //     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
// //   }

// //   const roles = session.user.roles as string[];

// //   if (!roles.includes("REVIEWER") && !roles.includes("SRC_CHAIR")) {
// //     return NextResponse.json({ error: "Forbidden" }, { status: 403 });
// //   }

// //   const assignments: AssignmentWithRelations[] =
// //     await prisma.reviewAssignment.findMany({
// //       where: {
// //         reviewerProfileId: session.user.id,
// //       },
// //       include: {
// //         proposal: {
// //           select: {
// //             id: true,
// //             title: true,
// //             status: true,
// //             piName: true,
// //             piDepartment: true,
// //             cycle: { select: { title: true } },
// //           },
// //         },
// //         stage1Review: {
// //           select: {
// //             status: true,
// //             totalScore: true,
// //             submittedAt: true,
// //           },
// //         },
// //         stage2Review: {
// //           select: {
// //             status: true,
// //             submittedAt: true,
// //           },
// //         },
// //       },
// //       orderBy: { assignedAt: "desc" },
// //     });

// //   return NextResponse.json({
// //     assignments,
// //     summary: {
// //       total: assignments.length,

// //       stage1Pending: assignments.filter(
// //         (a) => !a.stage1Review || a.stage1Review.status !== "SUBMITTED",
// //       ).length,

// //       stage1Submitted: assignments.filter(
// //         (a) => a.stage1Review?.status === "SUBMITTED",
// //       ).length,

// //       stage2Pending: assignments.filter(
// //         (a) => !a.stage2Review || a.stage2Review.status !== "SUBMITTED",
// //       ).length,
// //     },
// //   });
// // }
