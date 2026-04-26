import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAbility } from "@/lib/casl/get-ability";
import { getServerSession } from "@/lib/get-session";
import { log } from "@/lib/audit";
import { sendMail } from "@/lib/mailer";
import crypto from "crypto";
import { z } from "zod";

const postSchema = z.object({
  email: z.string().email(),
  cycleId: z.string().min(1),
  // Role is always REVIEWER — PI invitation removed
  role: z.literal("REVIEWER").default("REVIEWER"),
});

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    const ability = await getAbility();
    if (!ability?.can("manage", "all"))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const invitations = await prisma.invitation.findMany({
      where: { role: "REVIEWER" },
      orderBy: { expiresAt: "desc" },
      include: { cycle: { select: { id: true, title: true } } },
    });
    return NextResponse.json({ invitations });
  }

  const invitation = await prisma.invitation.findUnique({
    where: { token },
    include: { cycle: { select: { id: true, title: true } } },
  });

  if (!invitation) {
    return NextResponse.json(
      { error: "Invalid invitation token" },
      { status: 404 },
    );
  }

  const expired = invitation.expiresAt <= new Date();

  return NextResponse.json({
    email: invitation.email,
    role: invitation.role,
    expiresAt: invitation.expiresAt.toISOString(),
    expired,
    cycleId: invitation.cycleId,
    cycleTitle: invitation.cycle.title,
  });
}

export async function POST(req: NextRequest) {
  const ability = await getAbility();
  const session = await getServerSession();

  if (!ability?.can("manage", "all")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { email, cycleId } = parsed.data;
  const role = "REVIEWER" as const;

  const cycle = await prisma.grantCycle.findUnique({ where: { id: cycleId } });
  if (!cycle) {
    return NextResponse.json(
      { error: "Grant cycle not found" },
      { status: 404 },
    );
  }

  const now = new Date();
  if (!cycle.isActive || (cycle.stage2End && cycle.stage2End < now)) {
    return NextResponse.json(
      {
        error:
          "Invitations can only be sent for an active cycle that has not ended.",
      },
      { status: 400 },
    );
  }

  const normalizedEmail = email.toLowerCase().trim();

  const existing = await prisma.invitation.findUnique({
    where: {
      email_cycleId: { email: normalizedEmail, cycleId },
    },
  });

  let token: string;
  let expiresAt: Date;

  if (existing && existing.expiresAt > now) {
    token = existing.token;
    expiresAt = existing.expiresAt;
  } else {
    token = crypto.randomBytes(32).toString("hex");
    expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 72);

    await prisma.invitation.upsert({
      where: {
        email_cycleId: { email: normalizedEmail, cycleId },
      },
      update: { token, expiresAt, role },
      create: {
        email: normalizedEmail,
        cycleId,
        token,
        role,
        expiresAt,
      },
    });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const inviteLink = `${baseUrl}/accept-invite?token=${token}`;

  let emailSent = false;
  let emailError: string | null = null;

  try {
    await sendMail({
      to: normalizedEmail,
      subject: `[NSU CTRG] You have been invited to join as a Reviewer`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:auto">
          <h2 style="color:#061742">NSU CTRG – Reviewer Invitation</h2>
          <p>You have been invited to join the NSU CTRG Grant Review Management System as a <strong>Reviewer</strong> for cycle <strong>${cycle.title}</strong>.</p>
          <p>Click the button below to accept. This invitation expires in <strong>72 hours</strong>. You must sign up or sign in using <strong>${normalizedEmail}</strong>.</p>
          <div style="margin:24px 0">
            <a href="${inviteLink}" style="background:#061742;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">
              Accept Invitation
            </a>
          </div>
          <p style="font-size:12px;color:#666">Or copy this link: <a href="${inviteLink}">${inviteLink}</a></p>
          <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
          <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
        </div>
      `,
    });
    emailSent = true;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to send email";
    emailError = message;
    console.error("Invite email failed:", err);
  }

  await log(session!.user.id, "INVITATION_SENT", normalizedEmail, {
    role,
    cycleId,
    expiresAt,
    emailSent,
    reusedToken: !!existing && existing.expiresAt > now,
  });

  return NextResponse.json({
    message: emailSent
      ? "Invitation created and email sent."
      : "Invitation created but email failed. Copy the link manually.",
    inviteLink,
    emailSent,
    emailError,
    expiresAt,
  });
}

// import { NextRequest, NextResponse } from "next/server";
// import prisma from "@/lib/prisma";
// import { getAbility } from "@/lib/casl/get-ability";
// import { getServerSession } from "@/lib/get-session";
// import { log } from "@/lib/audit";
// import { sendMail } from "@/lib/mailer";
// import crypto from "crypto";
// import { z } from "zod";

// const postSchema = z.object({
//   email: z.string().email(),
//   cycleId: z.string().min(1),
//   role: z.enum(["REVIEWER", "PI"]).default("REVIEWER"),
// });

// /** Public: invitation details for a token (sign-up / accept-invite). */
// export async function GET(req: NextRequest) {
//   const token = req.nextUrl.searchParams.get("token");
//   if (!token) {
//     const ability = await getAbility();
//     if (!ability?.can("manage", "all"))
//       return NextResponse.json({ error: "Forbidden" }, { status: 403 });

//     const invitations = await prisma.invitation.findMany({
//       orderBy: { expiresAt: "desc" },
//       include: { cycle: { select: { id: true, title: true } } },
//     });
//     return NextResponse.json({ invitations });
//   }

//   const invitation = await prisma.invitation.findUnique({
//     where: { token },
//     include: { cycle: { select: { id: true, title: true } } },
//   });

//   if (!invitation) {
//     return NextResponse.json(
//       { error: "Invalid invitation token" },
//       { status: 404 },
//     );
//   }

//   const expired = invitation.expiresAt <= new Date();

//   return NextResponse.json({
//     email: invitation.email,
//     role: invitation.role,
//     expiresAt: invitation.expiresAt.toISOString(),
//     expired,
//     cycleId: invitation.cycleId,
//     cycleTitle: invitation.cycle.title,
//   });
// }

// export async function POST(req: NextRequest) {
//   const ability = await getAbility();
//   const session = await getServerSession();

//   if (!ability?.can("manage", "all")) {
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });
//   }

//   const body = await req.json();
//   const parsed = postSchema.safeParse(body);
//   if (!parsed.success) {
//     return NextResponse.json(
//       { error: "Validation failed", issues: parsed.error.issues },
//       { status: 400 },
//     );
//   }

//   const { email, role, cycleId } = parsed.data;

//   const cycle = await prisma.grantCycle.findUnique({ where: { id: cycleId } });
//   if (!cycle) {
//     return NextResponse.json({ error: "Grant cycle not found" }, { status: 404 });
//   }

//   const now = new Date();
//   if (!cycle.isActive || (cycle.stage2End && cycle.stage2End < now)) {
//     return NextResponse.json(
//       {
//         error:
//           "Invitations can only be sent for an active cycle that has not ended.",
//       },
//       { status: 400 },
//     );
//   }

//   const normalizedEmail = email.toLowerCase().trim();

//   const existing = await prisma.invitation.findUnique({
//     where: {
//       email_cycleId: { email: normalizedEmail, cycleId },
//     },
//   });

//   let token: string;
//   let expiresAt: Date;

//   if (existing && existing.expiresAt > now) {
//     token = existing.token;
//     expiresAt = existing.expiresAt;
//   } else {
//     token = crypto.randomBytes(32).toString("hex");
//     expiresAt = new Date();
//     expiresAt.setHours(expiresAt.getHours() + 72);

//     await prisma.invitation.upsert({
//       where: {
//         email_cycleId: { email: normalizedEmail, cycleId },
//       },
//       update: { token, expiresAt, role },
//       create: {
//         email: normalizedEmail,
//         cycleId,
//         token,
//         role,
//         expiresAt,
//       },
//     });
//   }

//   const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
//   const inviteLink = `${baseUrl}/accept-invite?token=${token}`;

//   let emailSent = false;
//   let emailError: string | null = null;

//   const roleLabel =
//     role === "REVIEWER"
//       ? "Reviewer"
//       : "Principal Investigator";

//   try {
//     await sendMail({
//       to: normalizedEmail,
//       subject: `[NSU CTRG] You have been invited to join as a ${roleLabel}`,
//       html: `
//         <div style="font-family:sans-serif;max-width:600px;margin:auto">
//           <h2 style="color:#061742">NSU CTRG – Invitation</h2>
//           <p>You have been invited to join the NSU CTRG Grant Review Management System as a <strong>${roleLabel}</strong> for cycle <strong>${cycle.title}</strong>.</p>
//           <p>Click the button below to accept. This invitation expires in <strong>72 hours</strong>. You must sign up or sign in using <strong>${normalizedEmail}</strong>.</p>
//           <div style="margin:24px 0">
//             <a href="${inviteLink}" style="background:#061742;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">
//               Accept Invitation
//             </a>
//           </div>
//           <p style="font-size:12px;color:#666">Or copy this link: <a href="${inviteLink}">${inviteLink}</a></p>
//           <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
//           <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
//         </div>
//       `,
//     });
//     emailSent = true;
//   } catch (err: unknown) {
//     const message = err instanceof Error ? err.message : "Failed to send email";
//     emailError = message;
//     console.error("Invite email failed:", err);
//   }

//   await log(session!.user.id, "INVITATION_SENT", normalizedEmail, {
//     role,
//     cycleId,
//     expiresAt,
//     emailSent,
//     reusedToken: !!existing && existing.expiresAt > now,
//   });

//   return NextResponse.json({
//     message: emailSent
//       ? "Invitation created and email sent."
//       : "Invitation created but email failed. Copy the link manually.",
//     inviteLink,
//     emailSent,
//     emailError,
//     expiresAt,
//   });
// }
