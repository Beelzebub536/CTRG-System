import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { z } from "zod";

const reviewerSchema = z.object({
  // userId is now REQUIRED - we no longer create reviewers from this route
  userId: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  department: z.string().optional(),
  expertise: z.array(z.string()).default([]),
  maxReviewLoad: z.number().int().min(1).max(20).default(5),
  isCurrentlyActive: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = reviewerSchema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 },
    );

  const {
    userId,
    name,
    email,
    department,
    expertise,
    maxReviewLoad,
    isCurrentlyActive,
  } = parsed.data;

  const existing = await prisma.reviewerProfile.findUnique({
    where: { userId },
  });
  if (!existing)
    return NextResponse.json({ error: "Reviewer not found" }, { status: 404 });

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        name,
        email,
        department,
        status: isCurrentlyActive ? "ACTIVE" : "INACTIVE",
      },
    }),
    prisma.reviewerProfile.update({
      where: { userId },
      data: { expertise, maxReviewLoad, isCurrentlyActive },
    }),
  ]);

  await log(session.user.id, "REVIEWER_UPDATED", userId, { name, email });
  return NextResponse.json({ message: "Reviewer updated" });
}

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";
// import { log } from "@/lib/audit";
// import { z } from "zod";

// const reviewerSchema = z.object({
//   userId: z.string().optional(),
//   name: z.string().min(1),
//   email: z.string().email(),
//   department: z.string().optional(),
//   expertise: z.array(z.string()).default([]),
//   maxReviewLoad: z.number().int().min(1).max(20).default(5),
//   isCurrentlyActive: z.boolean().default(true),
// });

// export async function POST(req: NextRequest) {
//   const session = await getServerSession();
//   if (!session)
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });

//   const parsed = reviewerSchema.safeParse(await req.json());
//   if (!parsed.success)
//     return NextResponse.json(
//       { error: "Validation failed", issues: parsed.error.issues },
//       { status: 400 },
//     );

//   const {
//     userId,
//     name,
//     email,
//     department,
//     expertise,
//     maxReviewLoad,
//     isCurrentlyActive,
//   } = parsed.data;

//   if (userId) {
//     // UPDATE
//     const existing = await prisma.reviewerProfile.findUnique({
//       where: { userId },
//     });
//     if (!existing)
//       return NextResponse.json(
//         { error: "Reviewer not found" },
//         { status: 404 },
//       );

//     await prisma.$transaction([
//       prisma.user.update({
//         where: { id: userId },
//         data: {
//           name,
//           email,
//           department,
//           status: isCurrentlyActive ? "ACTIVE" : "INACTIVE",
//         },
//       }),
//       prisma.reviewerProfile.update({
//         where: { userId },
//         data: { expertise, maxReviewLoad, isCurrentlyActive },
//       }),
//     ]);
//     await log(session.user.id, "REVIEWER_UPDATED", userId, { name, email });
//     return NextResponse.json({ message: "Reviewer updated" });
//   }

//   // CREATE
//   let user = await prisma.user.findUnique({ where: { email } });
//   if (!user) {
//     user = await prisma.user.create({
//       data: { name, email, emailVerified: false, department },
//     });
//   }
//   await prisma.userRole.upsert({
//     where: { userId_role: { userId: user.id, role: "REVIEWER" } },
//     update: {},
//     create: { userId: user.id, role: "REVIEWER" },
//   });
//   const profile = await prisma.reviewerProfile.upsert({
//     where: { userId: user.id },
//     update: { expertise, maxReviewLoad, isCurrentlyActive },
//     create: { userId: user.id, expertise, maxReviewLoad, isCurrentlyActive },
//   });
//   await log(session.user.id, "REVIEWER_CREATED", user.id, { name, email });
//   return NextResponse.json({
//     message: "Reviewer created",
//     reviewerId: user.id,
//     profile,
//   });
// }
