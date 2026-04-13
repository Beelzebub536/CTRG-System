import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { log } from "@/lib/audit";
import { z } from "zod";
import { sendMail } from "@/lib/mailer";
import { Prisma } from "@/generated/prisma/client";

type ReviewerWithUser = Prisma.ReviewerProfileGetPayload<{
  include: { user: { select: { email: true } } };
}>;

const schema = z.object({
  to: z.union([
    z.string().email(),
    z.array(z.string().email()),
    z.literal("all_reviewers"),
  ]),
  subject: z.string().min(1),
  body: z.string().min(1),
  proposalId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });

  const { to, subject, body, proposalId } = parsed.data;

  let recipients: string[] = [];

  if (to === "all_reviewers") {
    const reviewers: ReviewerWithUser[] = await prisma.reviewerProfile.findMany(
      {
        where: { isCurrentlyActive: true },
        include: { user: { select: { email: true } } },
      },
    );
    recipients = reviewers.map((r) => r.user.email);
  } else {
    recipients = Array.isArray(to) ? to : [to];
  }

  if (recipients.length === 0)
    return NextResponse.json({ error: "No recipients found" }, { status: 400 });

  try {
    await sendMail({
      to: recipients,
      subject,
      html: `<div style="font-family:sans-serif;max-width:600px;margin:auto">
        <h2 style="color:#1a1a1a">NSU CTRG Notification</h2>
        <div style="white-space:pre-wrap;color:#333">${body}</div>
        <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
        <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
      </div>`,
      text: body,
    });
  } catch (err) {
    console.error("Failed to send email:", err);
    return NextResponse.json(
      { error: "Failed to send email" },
      { status: 500 },
    );
  }

  await log(session.user.id, "EMAIL_SENT", proposalId ?? "N/A", {
    to: recipients,
    subject,
  });

  return NextResponse.json({ message: "Email sent", recipients });
}

// import { NextRequest, NextResponse } from "next/server";
// import { getServerSession } from "@/lib/get-session";
// import prisma from "@/lib/prisma";
// import { log } from "@/lib/audit";
// import { z } from "zod";
// import { Resend } from "resend";
// import { Prisma } from "@/generated/prisma/client";

// const resend = new Resend(process.env.RESEND_API_KEY);

// type ReviewerWithUser = Prisma.ReviewerProfileGetPayload<{
//   include: {
//     user: {
//       select: {
//         email: true;
//       };
//     };
//   };
// }>;

// const schema = z.object({
//   to: z.union([
//     z.string().email(),
//     z.array(z.string().email()),
//     z.literal("all_reviewers"),
//   ]),
//   subject: z.string().min(1),
//   body: z.string().min(1),
//   proposalId: z.string().optional(),
// });

// export async function POST(req: NextRequest) {
//   const session = await getServerSession();

//   if (!session)
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

//   if (!(session.user.roles as string[]).includes("SRC_CHAIR"))
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });

//   const parsed = schema.safeParse(await req.json());

//   if (!parsed.success)
//     return NextResponse.json({ error: "Validation failed" }, { status: 400 });

//   const { to, subject, body, proposalId } = parsed.data;

//   let recipients: string[] = [];

//   if (to === "all_reviewers") {
//     const reviewers: ReviewerWithUser[] = await prisma.reviewerProfile.findMany(
//       {
//         where: { isCurrentlyActive: true },
//         include: {
//           user: {
//             select: { email: true },
//           },
//         },
//       },
//     );

//     recipients = reviewers.map((r: ReviewerWithUser) => r.user.email);
//   } else {
//     recipients = Array.isArray(to) ? to : [to];
//   }

//   if (recipients.length === 0) {
//     return NextResponse.json({ error: "No recipients found" }, { status: 400 });
//   }

//   const { data, error } = await resend.emails.send({
//     from: process.env.EMAIL_FROM ?? "NSU CTRG <noreply@yourdomain.com>",
//     to: recipients,
//     subject,
//     text: body,
//     html: `<div style="font-family:sans-serif;max-width:600px;margin:auto">
//       <h2 style="color:#1a1a1a">NSU CTRG Notification</h2>
//       <div style="white-space:pre-wrap;color:#333">${body}</div>
//       <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
//       <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
//     </div>`,
//   });

//   if (error) {
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }

//   await log(session.user.id, "EMAIL_SENT", proposalId ?? "N/A", {
//     to: recipients,
//     subject,
//     resendId: data?.id,
//   });

//   return NextResponse.json({
//     message: "Email sent",
//     recipients,
//     resendId: data?.id,
//   });
// }
