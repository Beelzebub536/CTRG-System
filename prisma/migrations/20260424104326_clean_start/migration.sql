-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SRC_CHAIR', 'REVIEWER', 'PI');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'REMOVED', 'DELETED');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_STAGE_1_REVIEW', 'STAGE_1_REJECTED', 'ACCEPTED__NO_CORRECTIONS', 'REVISION_REQUESTED', 'REVISED_PROPOSAL_SUBMITTED', 'UNDER_STAGE_2_REVIEW', 'FINAL_ACCEPTED', 'FINAL_REJECTED');

-- CreateEnum
CREATE TYPE "Stage1Decision" AS ENUM ('REJECT', 'ACCEPT_NO_CORRECTIONS', 'TENTATIVE_ACCEPT');

-- CreateEnum
CREATE TYPE "RevisionAssessment" AS ENUM ('YES', 'PARTIALLY', 'NO');

-- CreateEnum
CREATE TYPE "FinalRecommendation" AS ENUM ('ACCEPT', 'REJECT');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('ASSIGNED', 'DRAFT', 'SUBMITTED', 'LATE');

-- CreateEnum
CREATE TYPE "FileType" AS ENUM ('FULL_PROPOSAL', 'GRANT_TEMPLATE', 'REVISED_PROPOSAL', 'RESPONSE_TO_REVIEWERS', 'SUPPLEMENTARY');

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "phone" TEXT,
    "department" TEXT,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserRole" (
    "userId" TEXT NOT NULL,
    "role" "Role" NOT NULL,

    CONSTRAINT "UserRole_pkey" PRIMARY KEY ("userId","role")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invitation" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "cycleId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'REVIEWER',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminProfile" (
    "userId" TEXT NOT NULL,

    CONSTRAINT "AdminProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "ReviewerProfile" (
    "userId" TEXT NOT NULL,
    "expertise" TEXT[],
    "maxReviewLoad" INTEGER NOT NULL DEFAULT 5,
    "isCurrentlyActive" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ReviewerProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "PIProfile" (
    "userId" TEXT NOT NULL,
    "isEnabledThisCycle" BOOLEAN NOT NULL DEFAULT true,
    "contractEndsAt" TIMESTAMP(3),

    CONSTRAINT "PIProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "GrantCycle" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "budget" DOUBLE PRECISION,
    "submissionOpen" TIMESTAMP(3),
    "submissionClose" TIMESTAMP(3),
    "stage1Start" TIMESTAMP(3),
    "stage2Start" TIMESTAMP(3),
    "stage1End" TIMESTAMP(3),
    "stage2End" TIMESTAMP(3),
    "revisionWindowDays" INTEGER NOT NULL DEFAULT 7,
    "acceptanceThreshold" DOUBLE PRECISION NOT NULL DEFAULT 70.0,
    "maxReviewers" INTEGER NOT NULL DEFAULT 2,
    "allowPI" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isActive" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "GrantCycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CycleReviewer" (
    "id" TEXT NOT NULL,
    "cycleId" TEXT NOT NULL,
    "reviewerProfileId" TEXT NOT NULL,
    "isAppointed" BOOLEAN NOT NULL DEFAULT true,
    "appointedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CycleReviewer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Proposal" (
    "id" TEXT NOT NULL,
    "proposalCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'DRAFT',
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "piName" TEXT NOT NULL,
    "piEmail" TEXT NOT NULL,
    "piDepartment" TEXT NOT NULL,
    "fundRequested" DECIMAL(12,2),
    "coInvestigators" TEXT[],
    "stage1Decision" "Stage1Decision",
    "stage1DecisionDate" TIMESTAMP(3),
    "revisionRequestedAt" TIMESTAMP(3),
    "revisionDeadline" TIMESTAMP(3),
    "revisionSubmittedAt" TIMESTAMP(3),
    "finalDecision" "FinalRecommendation",
    "finalDecisionDate" TIMESTAMP(3),
    "finalGrantAmount" DECIMAL(12,2),
    "chairRemarks" TEXT,
    "piProfileId" TEXT NOT NULL,
    "cycleId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "deletedByUserId" TEXT,

    CONSTRAINT "Proposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "File" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "type" "FileType" NOT NULL,
    "size" INTEGER NOT NULL DEFAULT 0,
    "data" BYTEA,
    "proposalId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "deletedByUserId" TEXT,

    CONSTRAINT "File_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewAssignment" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "reviewerProfileId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignmentRemovedAt" TIMESTAMP(3),

    CONSTRAINT "ReviewAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Stage1Review" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "originality" INTEGER NOT NULL DEFAULT 0,
    "clarity" INTEGER NOT NULL DEFAULT 0,
    "litReview" INTEGER NOT NULL DEFAULT 0,
    "methodology" INTEGER NOT NULL DEFAULT 0,
    "impact" INTEGER NOT NULL DEFAULT 0,
    "publication" INTEGER NOT NULL DEFAULT 0,
    "budgetApprop" INTEGER NOT NULL DEFAULT 0,
    "timeframe" INTEGER NOT NULL DEFAULT 0,
    "status" "ReviewStatus" NOT NULL DEFAULT 'ASSIGNED',
    "totalScore" DOUBLE PRECISION,
    "comments" TEXT,
    "submittedAt" TIMESTAMP(3),

    CONSTRAINT "Stage1Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Stage2Review" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'ASSIGNED',
    "comments" TEXT,
    "concernsAddressed" "RevisionAssessment",
    "recommendation" "FinalRecommendation",
    "revisedScore" DOUBLE PRECISION,
    "submittedAt" TIMESTAMP(3),

    CONSTRAINT "Stage2Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE INDEX "user_email_idx" ON "user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_token_key" ON "Invitation"("token");

-- CreateIndex
CREATE INDEX "Invitation_token_idx" ON "Invitation"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_email_cycleId_key" ON "Invitation"("email", "cycleId");

-- CreateIndex
CREATE INDEX "GrantCycle_isActive_idx" ON "GrantCycle"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "CycleReviewer_cycleId_reviewerProfileId_key" ON "CycleReviewer"("cycleId", "reviewerProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "Proposal_proposalCode_key" ON "Proposal"("proposalCode");

-- CreateIndex
CREATE INDEX "Proposal_status_idx" ON "Proposal"("status");

-- CreateIndex
CREATE INDEX "Proposal_cycleId_idx" ON "Proposal"("cycleId");

-- CreateIndex
CREATE INDEX "Proposal_piProfileId_idx" ON "Proposal"("piProfileId");

-- CreateIndex
CREATE INDEX "File_proposalId_idx" ON "File"("proposalId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewAssignment_proposalId_reviewerProfileId_key" ON "ReviewAssignment"("proposalId", "reviewerProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "Stage1Review_assignmentId_key" ON "Stage1Review"("assignmentId");

-- CreateIndex
CREATE UNIQUE INDEX "Stage2Review_assignmentId_key" ON "Stage2Review"("assignmentId");

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "GrantCycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminProfile" ADD CONSTRAINT "AdminProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewerProfile" ADD CONSTRAINT "ReviewerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PIProfile" ADD CONSTRAINT "PIProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CycleReviewer" ADD CONSTRAINT "CycleReviewer_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "GrantCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CycleReviewer" ADD CONSTRAINT "CycleReviewer_reviewerProfileId_fkey" FOREIGN KEY ("reviewerProfileId") REFERENCES "ReviewerProfile"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_piProfileId_fkey" FOREIGN KEY ("piProfileId") REFERENCES "PIProfile"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "GrantCycle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Proposal" ADD CONSTRAINT "Proposal_deletedByUserId_fkey" FOREIGN KEY ("deletedByUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "File" ADD CONSTRAINT "File_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "Proposal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "File" ADD CONSTRAINT "File_deletedByUserId_fkey" FOREIGN KEY ("deletedByUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewAssignment" ADD CONSTRAINT "ReviewAssignment_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "Proposal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewAssignment" ADD CONSTRAINT "ReviewAssignment_reviewerProfileId_fkey" FOREIGN KEY ("reviewerProfileId") REFERENCES "ReviewerProfile"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stage1Review" ADD CONSTRAINT "Stage1Review_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "ReviewAssignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stage2Review" ADD CONSTRAINT "Stage2Review_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "ReviewAssignment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
