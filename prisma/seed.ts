import { Role } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma"; // Import your existing, working prisma instance

async function main() {
  const adminEmail = "admin@nsu.edu";
  const adminPassword = "1111111.";

  // Use the existing prisma instance
  await prisma.user.deleteMany({ where: { email: adminEmail } });

  const result = await auth.api.signUpEmail({
    body: {
      email: adminEmail,
      password: adminPassword,
      name: "Admin",
    },
  });

  if (!result || !result.user) {
    throw new Error("Failed to create admin");
  }

  const userId = result.user.id;

  await prisma.userRole.create({
    data: {
      userId: userId,
      role: Role.SRC_CHAIR,
    },
  });

  await prisma.adminProfile.create({
    data: {
      userId: userId,
    },
  });

  console.log("✅ Admin created successfully!");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
