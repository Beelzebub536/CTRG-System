/*
  Warnings:

  - Made the column `stage2Start` on table `GrantCycle` required. This step will fail if there are existing NULL values in that column.
  - Made the column `stage2End` on table `GrantCycle` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "GrantCycle" ALTER COLUMN "stage2Start" SET NOT NULL,
ALTER COLUMN "stage2End" SET NOT NULL;
