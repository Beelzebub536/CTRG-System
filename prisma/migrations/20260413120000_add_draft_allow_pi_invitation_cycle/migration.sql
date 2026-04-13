-- AlterEnum: add DRAFT for proposals saved before formal submission
ALTER TYPE "ProposalStatus" ADD VALUE 'DRAFT';

-- AlterTable GrantCycle
ALTER TABLE "GrantCycle" ADD COLUMN "allowPI" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable Proposal: default new proposals to DRAFT
ALTER TABLE "Proposal" ALTER COLUMN "status" SET DEFAULT 'DRAFT'::"ProposalStatus";

-- Invitation: scoped to grant cycle (existing rows cleared; re-send invites if needed)
DELETE FROM "Invitation";

DROP INDEX IF EXISTS "Invitation_email_key";

ALTER TABLE "Invitation" ADD COLUMN "cycleId" TEXT NOT NULL;

ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "GrantCycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "Invitation_email_cycleId_key" ON "Invitation"("email", "cycleId");
