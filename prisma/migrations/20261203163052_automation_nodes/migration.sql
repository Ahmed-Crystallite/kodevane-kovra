-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CredentialType" ADD VALUE 'TELEGRAM';
ALTER TYPE "CredentialType" ADD VALUE 'RESEND';
ALTER TYPE "CredentialType" ADD VALUE 'GOOGLE_SERVICE_ACCOUNT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NodeType" ADD VALUE 'SCHEDULE_TRIGGER';
ALTER TYPE "NodeType" ADD VALUE 'WEBHOOK_TRIGGER';
ALTER TYPE "NodeType" ADD VALUE 'IF';
ALTER TYPE "NodeType" ADD VALUE 'CODE';
ALTER TYPE "NodeType" ADD VALUE 'WAIT';
ALTER TYPE "NodeType" ADD VALUE 'TELEGRAM';
ALTER TYPE "NodeType" ADD VALUE 'EMAIL';
ALTER TYPE "NodeType" ADD VALUE 'GOOGLE_SHEETS';

-- AlterTable
ALTER TABLE "Execution" ADD COLUMN     "input" JSONB,
ADD COLUMN     "steps" JSONB,
ADD COLUMN     "triggerType" TEXT;

-- AlterTable
ALTER TABLE "Workflow" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;
