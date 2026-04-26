-- AlterTable
ALTER TABLE "File" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "Stage2Review" ADD COLUMN     "originalScore" DOUBLE PRECISION;
