import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAbility } from "@/lib/casl/get-ability";
import { getServerSession } from "@/lib/get-session";
import { log } from "@/lib/audit";
import { sendMail } from "@/lib/mailer";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  const ability = await getAbility();
  const session = await getServerSession();

  if (!ability?.can("manage", "all")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { email, role = "REVIEWER" } = await req.json();

  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }

  if (!["REVIEWER", "PI", "SRC_CHAIR"].includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 72);

  await prisma.invitation.upsert({
    where: { email },
    update: { token, expiresAt, role },
    create: { email, token, role, expiresAt },
  });

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const inviteLink = `${baseUrl}/accept-invite?token=${token}`;

  let emailSent = false;
  let emailError: string | null = null;

  const roleLabel =
    role === "REVIEWER"
      ? "Reviewer"
      : role === "PI"
        ? "Principal Investigator"
        : "SRC Chair";

  try {
    await sendMail({
      to: email,
      subject: `[NSU CTRG] You have been invited to join as a ${roleLabel}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:auto">
          <h2 style="color:#061742">NSU CTRG – Invitation</h2>
          <p>You have been invited to join the NSU CTRG Grant Review Management System as a <strong>${roleLabel}</strong>.</p>
          <p>Click the button below to create your account. This invitation expires in <strong>72 hours</strong>.</p>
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
  } catch (err: any) {
    emailError = err.message ?? "Failed to send email";
    console.error("Invite email failed:", err);
  }

  await log(session!.user.id, "INVITATION_SENT", email, {
    role,
    expiresAt,
    emailSent,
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

export async function GET(req: NextRequest) {
  const ability = await getAbility();
  if (!ability?.can("manage", "all"))
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const invitations = await prisma.invitation.findMany({
    orderBy: { expiresAt: "desc" },
  });
  return NextResponse.json({ invitations });
}

// import { NextRequest, NextResponse } from "next/server";
// import prisma from "@/lib/prisma";
// import { getAbility } from "@/lib/casl/get-ability";
// import { Resend } from "resend";
// import crypto from "crypto";

// const resend = new Resend(process.env.RESEND_API_KEY);

// export async function POST(req: NextRequest) {
//   const ability = await getAbility();

//   if (!ability?.can("manage", "all")) {
//     return NextResponse.json({ error: "Forbidden" }, { status: 403 });
//   }

//   const { email, role = "REVIEWER" } = await req.json();

//   if (!email) {
//     return NextResponse.json({ error: "Email is required" }, { status: 400 });
//   }

//   const token = crypto.randomBytes(32).toString("hex");
//   const expiresAt = new Date();
//   expiresAt.setHours(expiresAt.getHours() + 48);

//   await prisma.invitation.upsert({
//     where: { email },
//     update: { token, expiresAt, role },
//     create: { email, token, role, expiresAt },
//   });

//   const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
//   const inviteLink = `${baseUrl}/accept-invite?token=${token}`;

//   // ✅ NEW: Actually email the invite link to the recipient (Req 5/6)
//   let emailSent = false;
//   let emailError: string | null = null;

//   try {
//     await resend.emails.send({
//       from: process.env.EMAIL_FROM ?? "NSU CTRG <noreply@yourdomain.com>",
//       to: email,
//       subject: "[NSU CTRG] You have been invited to join as a Reviewer",
//       html: `
//         <div style="font-family:sans-serif;max-width:600px;margin:auto">
//           <h2 style="color:#1a1a1a">NSU CTRG – Invitation</h2>
//           <p>You have been invited to join the NSU CTRG Grant Review Management System as a <strong>${role === "REVIEWER" ? "Reviewer" : role}</strong>.</p>
//           <p>Click the button below to create your account. This invitation expires in <strong>48 hours</strong>.</p>
//           <div style="margin:24px 0">
//             <a href="${inviteLink}"
//               style="background:#1a7f37;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">
//               Accept Invitation
//             </a>
//           </div>
//           <p style="font-size:12px;color:#666">
//             Or copy this link: <a href="${inviteLink}">${inviteLink}</a>
//           </p>
//           <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
//           <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
//         </div>
//       `,
//     });
//     emailSent = true;
//   } catch (err: any) {
//     emailError = err.message ?? "Failed to send email";
//     console.error("Invite email failed:", err);
//   }

//   return NextResponse.json({
//     message: emailSent
//       ? "Invitation created and email sent."
//       : "Invitation created but email failed. Copy the link manually.",
//     inviteLink,
//     emailSent,
//     emailError,
//   });
// }
