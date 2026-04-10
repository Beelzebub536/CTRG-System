import prisma from "@/lib/prisma";

export async function log(userId: string, action: string, entityId: string, details: any) {
  await prisma.auditLog.create({
    data: { userId, action, entityId, details },
  });
}