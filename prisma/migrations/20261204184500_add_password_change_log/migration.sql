-- CreateTable
CREATE TABLE "password_change_log" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_change_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "password_change_log_userId_idx" ON "password_change_log"("userId");

-- CreateIndex
CREATE INDEX "password_change_log_changedAt_idx" ON "password_change_log"("changedAt");
