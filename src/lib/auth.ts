import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import prisma from "@/lib/prisma";
import { createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { sendMail } from "@/lib/mailer";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  emailAndPassword: {
    enabled: true,
  },

  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "[NSU CTRG] Verify your email address",
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:auto">
            <h2 style="color:#061742">NSU CTRG – Email Verification</h2>
            <p>Dear ${user.name ?? user.email},</p>
            <p>Please verify your email address by clicking the link below:</p>
            <p style="margin:24px 0">
              <a href="${url}" style="background:#061742;color:white;padding:12px 24px;text-decoration:none;border-radius:4px;display:inline-block">
                Verify Email
              </a>
            </p>
            <p style="color:#666;font-size:13px">Or copy this link: <code>${url}</code></p>
            <hr style="margin:24px 0;border:none;border-top:1px solid #eee"/>
            <p style="font-size:12px;color:#999">North South University — CTRG Grant Management System</p>
          </div>
        `,
      });
    },
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
  },

  databaseHooks: {
    user: {
      create: {
        after: async (user) => {},
      },
    },
  },

  plugins: [
    nextCookies(),
    {
      id: "role-handler",
      hooks: {
        after: [
          {
            matcher: (ctx) => !!ctx.context.newSession,
            handler: createAuthMiddleware(async (ctx) => {
              const user =
                ctx.context.newSession?.user || ctx.context.session?.user;
              if (!user) return;

              const cookies = ctx.request?.headers.get("cookie");
              const invitationToken = cookies?.match(
                /invitationToken=([^;]+)/,
              )?.[1];

              if (invitationToken) {
                const invitation = await prisma.invitation.findUnique({
                  where: { token: invitationToken },
                });

                if (invitation && invitation.expiresAt > new Date()) {
                  await prisma.userRole.upsert({
                    where: {
                      userId_role: { userId: user.id, role: invitation.role },
                    },
                    update: {},
                    create: { userId: user.id, role: invitation.role },
                  });

                  if (invitation.role === "REVIEWER") {
                    await prisma.reviewerProfile.upsert({
                      where: { userId: user.id },
                      update: { isCurrentlyActive: true },
                      create: {
                        userId: user.id,
                        expertise: [],
                        maxReviewLoad: 5,
                        isCurrentlyActive: true,
                      },
                    });
                  }

                  if (invitation.role === "PI") {
                    await prisma.pIProfile.upsert({
                      where: { userId: user.id },
                      update: {},
                      create: { userId: user.id },
                    });
                  }

                  await prisma.invitation.delete({
                    where: { token: invitationToken },
                  });
                  ctx.setCookie("invitationToken", "", {
                    maxAge: 0,
                    path: "/",
                  });
                  return;
                }
              }

              const existingRoles = await prisma.userRole.findFirst({
                where: { userId: user.id },
              });

              if (!existingRoles) {
                await prisma.userRole.create({
                  data: { userId: user.id, role: "PI" },
                });
                await prisma.pIProfile.create({
                  data: { userId: user.id },
                });
              }
            }),
          },
        ],
      },
    },
  ],

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
});

// import { betterAuth } from "better-auth";
// import { prismaAdapter } from "better-auth/adapters/prisma";
// import prisma from "@/lib/prisma";
// import { createAuthMiddleware } from "better-auth/api";
// import { nextCookies } from "better-auth/next-js";

// export const auth = betterAuth({
//   database: prismaAdapter(prisma, {
//     provider: "postgresql",
//   }),
//   emailAndPassword: {
//     enabled: true,
//   },
//   // user: {
//   //   additionalFields: {
//   //     role: {
//   //       type: "string[]",
//   //       input: false,
//   //     },
//   //     department: {
//   //       type: "string",
//   //       input: false,
//   //     },
//   //     Phone: {
//   //       type: "string",
//   //       input: false,
//   //     },
//   //   },
//   // },

//   databaseHooks: {
//     user: {
//       create: {
//         after: async (user) => {},
//       },
//     },
//   },
//   plugins: [
//     nextCookies(),
//     {
//       id: "role-handler",
//       hooks: {
//         after: [
//           {
//             // Trigger on any signup or signin that results in a session
//             matcher: (ctx) => !!ctx.context.newSession,
//             handler: createAuthMiddleware(async (ctx) => {
//               const user =
//                 ctx.context.newSession?.user || ctx.context.session?.user;
//               if (!user) return;

//               const cookies = ctx.request?.headers.get("cookie");
//               const invitationToken = cookies?.match(
//                 /invitationToken=([^;]+)/,
//               )?.[1];

//               // --- CASE A: USER HAS AN INVITATION ---
//               if (invitationToken) {
//                 const invitation = await prisma.invitation.findUnique({
//                   where: { token: invitationToken },
//                 });

//                 if (invitation && invitation.expiresAt > new Date()) {
//                   // Add the new role (Reviewer, etc.)
//                   await prisma.userRole.upsert({
//                     where: {
//                       userId_role: { userId: user.id, role: invitation.role },
//                     },
//                     update: {},
//                     create: { userId: user.id, role: invitation.role },
//                   });

//                   // Create the specific profile
//                   if (invitation.role === "REVIEWER") {
//                     await prisma.reviewerProfile.upsert({
//                       where: { userId: user.id },
//                       update: { isCurrentlyActive: true },
//                       create: {
//                         userId: user.id,
//                         expertise: [],
//                         maxReviewLoad: 5,
//                         isCurrentlyActive: true,
//                       },
//                     });
//                   }

//                   await prisma.invitation.delete({
//                     where: { token: invitationToken },
//                   });
//                   ctx.setCookie("invitationToken", "", {
//                     maxAge: 0,
//                     path: "/",
//                   });
//                   return;
//                 }
//               }

//               // --- CASE B: PUBLIC SIGNUP (NO INVITATION) ---
//               // Only create PI if they have NO roles at all (new public user)
//               const existingRoles = await prisma.userRole.findFirst({
//                 where: { userId: user.id },
//               });

//               if (!existingRoles) {
//                 await prisma.userRole.create({
//                   data: { userId: user.id, role: "PI" },
//                 });
//                 await prisma.pIProfile.create({
//                   data: { userId: user.id },
//                 });
//               }
//             }),
//           },
//         ],
//       },
//     },
//   ],

//   session: {
//     expiresIn: 60 * 60 * 24 * 7, // 7 days
//     updateAge: 60 * 60 * 24, // 1 day (every 1 day the session expiration is updated)
//   },
// });
