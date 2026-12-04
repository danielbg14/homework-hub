-- AlterTable
ALTER TABLE "Homework" ADD COLUMN "archivedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Homework_archivedAt_idx" ON "Homework"("archivedAt");
