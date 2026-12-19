-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "PromoType" AS ENUM ('PERCENT_DISCOUNT', 'BUY_X_GET_Y', 'CASHBACK', 'SPECIAL_PRICE');

-- CreateEnum
CREATE TYPE "PromoStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED', 'REMOVED');

-- CreateEnum
CREATE TYPE "PromoChannel" AS ENUM ('ALL', 'DINE_IN', 'TAKE_AWAY', 'DELIVERY', 'ONLINE');

-- CreateEnum
CREATE TYPE "Weekday" AS ENUM ('MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN');

-- CreateEnum
CREATE TYPE "SourceType" AS ENUM ('INSTAGRAM', 'WEBSITE', 'BANK_EWALLET', 'MANUAL');

-- CreateEnum
CREATE TYPE "PaymentMethodType" AS ENUM ('EWALLET', 'DEBIT_CARD', 'CREDIT_CARD', 'CASH', 'OTHER');

-- CreateEnum
CREATE TYPE "SaveOrigin" AS ENUM ('MANUAL', 'BRAND_REMINDER');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('PROMO_ENDING', 'NEW_PROMO', 'PROMO_STARTING', 'PROMO_ENDED', 'REPORT_RESOLVED', 'PROMO_UPDATED', 'PROMO_REMOVED');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'RESOLVED');

-- CreateEnum
CREATE TYPE "ReportReason" AS ENUM ('NOT_MATCHING', 'EXPIRED', 'CANNOT_USE', 'WRONG_INFO', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportCause" AS ENUM ('SYSTEM_ERROR', 'NOT_SYSTEM_ERROR');

-- CreateEnum
CREATE TYPE "ReportAction" AS ENUM ('FIXED', 'REMOVED', 'NONE');

-- CreateTable
CREATE TABLE "Category" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Brand" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "logoUrl" TEXT,
    "description" TEXT,
    "tags" TEXT[],
    "categoryId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandSource" (
    "id" SERIAL NOT NULL,
    "brandId" INTEGER NOT NULL,
    "type" "SourceType" NOT NULL,
    "handleOrUrl" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastCheckedAt" TIMESTAMP(3),

    CONSTRAINT "BrandSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Branch" (
    "id" SERIAL NOT NULL,
    "brandId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "openTime" TEXT,
    "closeTime" TEXT,

    CONSTRAINT "Branch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentMethod" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "PaymentMethodType" NOT NULL,

    CONSTRAINT "PaymentMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Promo" (
    "id" SERIAL NOT NULL,
    "brandId" INTEGER NOT NULL,
    "categoryId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "type" "PromoType" NOT NULL,
    "status" "PromoStatus" NOT NULL DEFAULT 'DRAFT',
    "discountPercent" INTEGER,
    "buyQuantity" INTEGER,
    "freeQuantity" INTEGER,
    "cashbackPercent" INTEGER,
    "maxCashback" INTEGER,
    "normalPrice" INTEGER,
    "promoPrice" INTEGER,
    "minPurchase" INTEGER,
    "minPeople" INTEGER,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "validDays" "Weekday"[],
    "dailyStartTime" TEXT,
    "dailyEndTime" TEXT,
    "channel" "PromoChannel" NOT NULL DEFAULT 'ALL',
    "allBranches" BOOLEAN NOT NULL DEFAULT true,
    "terms" TEXT[],
    "exclusions" TEXT[],
    "sourceType" "SourceType" NOT NULL,
    "sourceUrl" TEXT,
    "sourcePostedAt" TIMESTAMP(3),
    "aiConfidence" INTEGER,
    "aiIssues" TEXT[],
    "checkedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Promo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromoPaymentMethod" (
    "promoId" INTEGER NOT NULL,
    "paymentMethodId" INTEGER NOT NULL,

    CONSTRAINT "PromoPaymentMethod_pkey" PRIMARY KEY ("promoId","paymentMethodId")
);

-- CreateTable
CREATE TABLE "PromoBranch" (
    "promoId" INTEGER NOT NULL,
    "branchId" INTEGER NOT NULL,

    CONSTRAINT "PromoBranch_pkey" PRIMARY KEY ("promoId","branchId")
);

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "googleId" TEXT,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedPromo" (
    "userId" INTEGER NOT NULL,
    "promoId" INTEGER NOT NULL,
    "origin" "SaveOrigin" NOT NULL DEFAULT 'MANUAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedPromo_pkey" PRIMARY KEY ("userId","promoId")
);

-- CreateTable
CREATE TABLE "BrandReminder" (
    "userId" INTEGER NOT NULL,
    "brandId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandReminder_pkey" PRIMARY KEY ("userId","brandId")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "promoId" INTEGER,
    "reportId" INTEGER,
    "type" "NotificationType" NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "emailedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromoVote" (
    "userId" INTEGER NOT NULL,
    "promoId" INTEGER NOT NULL,
    "isStillValid" BOOLEAN NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromoVote_pkey" PRIMARY KEY ("userId","promoId")
);

-- CreateTable
CREATE TABLE "PromoReport" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "promoId" INTEGER NOT NULL,
    "reason" "ReportReason" NOT NULL,
    "detail" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "cause" "ReportCause",
    "action" "ReportAction",
    "adminComment" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolvedById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromoReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_name_key" ON "Category"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand"("slug");

-- CreateIndex
CREATE INDEX "Brand_categoryId_idx" ON "Brand"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandSource_brandId_type_handleOrUrl_key" ON "BrandSource"("brandId", "type", "handleOrUrl");

-- CreateIndex
CREATE INDEX "Branch_brandId_idx" ON "Branch"("brandId");

-- CreateIndex
CREATE INDEX "Branch_city_idx" ON "Branch"("city");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentMethod_name_key" ON "PaymentMethod"("name");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentMethod_slug_key" ON "PaymentMethod"("slug");

-- CreateIndex
CREATE INDEX "Promo_brandId_idx" ON "Promo"("brandId");

-- CreateIndex
CREATE INDEX "Promo_categoryId_idx" ON "Promo"("categoryId");

-- CreateIndex
CREATE INDEX "Promo_status_endsAt_idx" ON "Promo"("status", "endsAt");

-- CreateIndex
CREATE INDEX "Promo_startsAt_endsAt_idx" ON "Promo"("startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "PromoPaymentMethod_paymentMethodId_idx" ON "PromoPaymentMethod"("paymentMethodId");

-- CreateIndex
CREATE INDEX "PromoBranch_branchId_idx" ON "PromoBranch"("branchId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_googleId_key" ON "User"("googleId");

-- CreateIndex
CREATE INDEX "SavedPromo_promoId_idx" ON "SavedPromo"("promoId");

-- CreateIndex
CREATE INDEX "BrandReminder_brandId_idx" ON "BrandReminder"("brandId");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_emailedAt_createdAt_idx" ON "Notification"("emailedAt", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_dedupeKey_key" ON "Notification"("userId", "dedupeKey");

-- CreateIndex
CREATE INDEX "PromoVote_promoId_idx" ON "PromoVote"("promoId");

-- CreateIndex
CREATE INDEX "PromoReport_promoId_status_idx" ON "PromoReport"("promoId", "status");

-- CreateIndex
CREATE INDEX "PromoReport_status_createdAt_idx" ON "PromoReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PromoReport_userId_promoId_status_idx" ON "PromoReport"("userId", "promoId", "status");

-- AddForeignKey
ALTER TABLE "Brand" ADD CONSTRAINT "Brand_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandSource" ADD CONSTRAINT "BrandSource_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Branch" ADD CONSTRAINT "Branch_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Promo" ADD CONSTRAINT "Promo_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Promo" ADD CONSTRAINT "Promo_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoPaymentMethod" ADD CONSTRAINT "PromoPaymentMethod_promoId_fkey" FOREIGN KEY ("promoId") REFERENCES "Promo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoPaymentMethod" ADD CONSTRAINT "PromoPaymentMethod_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "PaymentMethod"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoBranch" ADD CONSTRAINT "PromoBranch_promoId_fkey" FOREIGN KEY ("promoId") REFERENCES "Promo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoBranch" ADD CONSTRAINT "PromoBranch_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedPromo" ADD CONSTRAINT "SavedPromo_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedPromo" ADD CONSTRAINT "SavedPromo_promoId_fkey" FOREIGN KEY ("promoId") REFERENCES "Promo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandReminder" ADD CONSTRAINT "BrandReminder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandReminder" ADD CONSTRAINT "BrandReminder_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_promoId_fkey" FOREIGN KEY ("promoId") REFERENCES "Promo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "PromoReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoVote" ADD CONSTRAINT "PromoVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoVote" ADD CONSTRAINT "PromoVote_promoId_fkey" FOREIGN KEY ("promoId") REFERENCES "Promo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoReport" ADD CONSTRAINT "PromoReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoReport" ADD CONSTRAINT "PromoReport_promoId_fkey" FOREIGN KEY ("promoId") REFERENCES "Promo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromoReport" ADD CONSTRAINT "PromoReport_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
