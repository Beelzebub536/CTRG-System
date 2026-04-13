/*
  Warnings:

  - You are about to drop the column `passwordHash` on the `AdminProfile` table. All the data in the column will be lost.
  - You are about to drop the column `passwordHash` on the `PIProfile` table. All the data in the column will be lost.
  - You are about to drop the column `passwordHash` on the `ReviewerProfile` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "AdminProfile" DROP COLUMN "passwordHash";

-- AlterTable
ALTER TABLE "PIProfile" DROP COLUMN "passwordHash";

-- AlterTable
ALTER TABLE "ReviewerProfile" DROP COLUMN "passwordHash";
