"use server";
import prisma from "@/lib/prisma";
import { getAbility } from "@/lib/casl/get-ability";
import { getServerSession } from "@/lib/get-session";

export async function deleteApplication(proposalId: string) {
  const ability = await getAbility();
  if (!ability?.can("delete", "Proposal")) throw new Error("Forbidden");

  const session = await getServerSession();

  await prisma.proposal.update({
    where: { id: proposalId },
    data: {
      isDeleted: true,
      deletedAt: new Date(),
      deletedByUserId: session?.user.id,
    },
  });

  return { success: true };
}
