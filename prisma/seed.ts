import { Role } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

async function main() {
  const adminEmail =
    process.env.SEED_ADMIN_EMAIL?.trim() || "admin@nsu.edu";
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD?.trim() || "1111111.";

  await prisma.user.deleteMany({ where: { email: adminEmail } });

  const result = await auth.api.signUpEmail({
    body: {
      email: adminEmail,
      password: adminPassword,
      name: "Admin",
    },
  });

  if (!result?.user) {
    throw new Error("Failed to create admin");
  }

  const userId = result.user.id;

  await prisma.userRole.create({
    data: {
      userId,
      role: Role.SRC_CHAIR,
    },
  });

  await prisma.adminProfile.create({
    data: {
      userId,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { emailVerified: true },
  });

  console.log("✅ Admin created successfully:", adminEmail);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
