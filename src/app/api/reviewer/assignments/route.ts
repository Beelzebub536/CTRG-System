import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

type AssignmentWithRelations = Prisma.ReviewAssignmentGetPayload<{
  include: {
    proposal: {
      select: {
        id: true;
        title: true;
        status: true;
        piName: true;
        piDepartment: true;
        cycle: {
          select: { title: true };
        };
      };
    };
    stage1Review: {
      select: {
        status: true;
        totalScore: true;
        submittedAt: true;
      };
    };
    stage2Review: {
      select: {
        status: true;
        submittedAt: true;
      };
    };
  };
}>;

export async function GET(req: NextRequest) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const roles = session.user.roles as string[];

  if (!roles.includes("REVIEWER") && !roles.includes("SRC_CHAIR")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const assignments: AssignmentWithRelations[] =
    await prisma.reviewAssignment.findMany({
      where: {
        reviewerProfileId: session.user.id,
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
          select: {
            status: true,
            totalScore: true,
            submittedAt: true,
          },
        },
        stage2Review: {
          select: {
            status: true,
            submittedAt: true,
          },
        },
      },
      orderBy: { assignedAt: "desc" },
    });

  return NextResponse.json({
    assignments,
    summary: {
      total: assignments.length,

      stage1Pending: assignments.filter(
        (a) => !a.stage1Review || a.stage1Review.status !== "SUBMITTED",
      ).length,

      stage1Submitted: assignments.filter(
        (a) => a.stage1Review?.status === "SUBMITTED",
      ).length,

      stage2Pending: assignments.filter(
        (a) => !a.stage2Review || a.stage2Review.status !== "SUBMITTED",
      ).length,
    },
  });
}
