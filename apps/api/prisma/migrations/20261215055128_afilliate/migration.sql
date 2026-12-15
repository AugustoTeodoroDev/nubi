-- CreateEnum
CREATE TYPE "AffiliateProductStatus" AS ENUM ('DRAFT', 'ACTIVE', 'INACTIVE', 'EXPIRED');

-- CreateTable
CREATE TABLE "AffiliateProduct" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "merchantName" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "externalId" TEXT,
    "productUrl" TEXT,
    "affiliateUrl" TEXT NOT NULL,
    "imageUrl" TEXT,
    "price" DECIMAL(10,2),
    "originalPrice" DECIMAL(10,2),
    "currency" TEXT NOT NULL DEFAULT 'BRL',
    "status" "AffiliateProductStatus" NOT NULL DEFAULT 'DRAFT',
    "priceUpdatedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AffiliateProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AffiliateClick" (
    "id" TEXT NOT NULL,
    "affiliateProductId" TEXT NOT NULL,
    "source" TEXT,
    "campaign" TEXT,
    "referrer" TEXT,
    "clickedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AffiliateClick_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AffiliateProduct_status_createdAt_idx" ON "AffiliateProduct"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AffiliateProduct_provider_idx" ON "AffiliateProduct"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "AffiliateProduct_provider_externalId_key" ON "AffiliateProduct"("provider", "externalId");

-- CreateIndex
CREATE INDEX "AffiliateClick_affiliateProductId_clickedAt_idx" ON "AffiliateClick"("affiliateProductId", "clickedAt");

-- AddForeignKey
ALTER TABLE "AffiliateClick" ADD CONSTRAINT "AffiliateClick_affiliateProductId_fkey" FOREIGN KEY ("affiliateProductId") REFERENCES "AffiliateProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;
