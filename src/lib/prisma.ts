import { PrismaClient } from "../generated/prisma/client";
import { withAccelerate } from "@prisma/extension-accelerate";
import { env } from "prisma/config";

const prismaClientFactory = () => {
  return new PrismaClient({
    accelerateUrl: env("DATABASE_URL"),
  }).$extends(withAccelerate());
};

type PrismaClientExtended = ReturnType<typeof prismaClientFactory>;

const globalForPrisma = global as unknown as {
  prisma: PrismaClientExtended | undefined;
};

const prisma = globalForPrisma.prisma ?? prismaClientFactory();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;