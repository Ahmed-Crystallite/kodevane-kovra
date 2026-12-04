-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CredentialType" ADD VALUE 'GMAIL';
ALTER TYPE "CredentialType" ADD VALUE 'GOOGLE_MAPS';
ALTER TYPE "CredentialType" ADD VALUE 'NETLIFY';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NodeType" ADD VALUE 'LOOP';
ALTER TYPE "NodeType" ADD VALUE 'APPROVAL';
ALTER TYPE "NodeType" ADD VALUE 'GMAIL';
ALTER TYPE "NodeType" ADD VALUE 'GMAIL_TRIGGER';
ALTER TYPE "NodeType" ADD VALUE 'GOOGLE_MAPS';
ALTER TYPE "NodeType" ADD VALUE 'WEBSITE_AUDIT';
ALTER TYPE "NodeType" ADD VALUE 'READ_FILE_AI';
ALTER TYPE "NodeType" ADD VALUE 'READ_FOLDER';
ALTER TYPE "NodeType" ADD VALUE 'NETLIFY_DEPLOY';

-- CreateTable
CREATE TABLE "Approval" (
    "id" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "inngestEventId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "details" TEXT,
    "link" TEXT,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Approval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NodeState" (
    "nodeId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NodeState_pkey" PRIMARY KEY ("nodeId","key")
);

-- CreateIndex
CREATE INDEX "Approval_workflowId_status_idx" ON "Approval"("workflowId", "status");

-- AddForeignKey
ALTER TABLE "Approval" ADD CONSTRAINT "Approval_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "Workflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;
