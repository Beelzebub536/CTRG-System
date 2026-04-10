import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "./auth";
import prisma from "@/lib/prisma";
import { User as BetterAuthUser } from "better-auth";

export type ExtendedUser = BetterAuthUser & {
  roles: string[];
};

export const getServerSession = cache(async () => {
    console.log("getServerSession")
    const session = await auth.api.getSession({ headers: await headers()});

    if(!session?.user) return null;

    const roles = await prisma.userRole.findMany({
        where: { userId: session.user.id },
        select: { role: true },
    }) as { role: string }[];

  return {
    ...session,
    user: {
      ...session.user,
      roles: roles.map((r) => r.role),
    } as ExtendedUser,
  };
});