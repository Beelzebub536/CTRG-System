import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";
import { count } from "console";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
  if (
    !Array.isArray(session.user.roles) ||
    !session.user.roles.includes("SRC_CHAIR")
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await context.params;

  type ProposalWithRelations = Prisma.ProposalGetPayload<{
    include: {
      cycle: true;
      piProfile: {
        include: {
          user: {
            select: {
              name: true;
              email: true;
              department: true;
            };
          };
        };
      };
      files: {
        orderBy: { createdAt: "asc" };
        select: {
          id: true;
          name: true;
          type: true;
          size: true;
          createdAt: true;
          isDeleted: true;
          version: true;
        };
      };
      assignments: {
        include: {
          reviewer: {
            include: {
              user: {
                select: {
                  name: true;
                  email: true;
                };
              };
            };
          };
          stage1Review: true;
          stage2Review: true;
        };
      };
    };
  }>;

  const proposal: ProposalWithRelations | null =
    await prisma.proposal.findUnique({
      where: { id, isDeleted: false },
      include: {
        cycle: true,
        piProfile: {
          include: {
            user: { select: { name: true, email: true, department: true } },
          },
        },
        files: {
          orderBy: { createdAt: "asc" as const },
          select: {
            id: true,
            name: true,
            type: true,
            size: true,
            createdAt: true,
            isDeleted: true,
            version: true,
          },
        },
        assignments: {
          include: {
            reviewer: {
              include: { user: { select: { name: true, email: true } } },
            },
            stage1Review: true,
            stage2Review: true,
          },
        },
      },
    });

  if (!proposal)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const submitted = proposal.assignments
    .map((a) => a.stage1Review)
    .filter((r): r is NonNullable<typeof r> => r?.status === "SUBMITTED");

  const avgScore =
    submitted.length > 0
      ? submitted.reduce((s, r) => s + (r?.totalScore ?? 0), 0) /
        submitted.length
      : null;

  return NextResponse.json({ proposal, averageStage1Score: avgScore });
}
