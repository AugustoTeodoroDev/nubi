-- Rename sales to orders and remove the physical/online distinction.
BEGIN;

ALTER TYPE "SaleStatus" RENAME TO "OrderStatus";
ALTER TABLE "Sale" DROP COLUMN "channel";
DROP TYPE "SaleChannel";

ALTER TABLE "Sale" RENAME TO "Order";
ALTER TABLE "SaleItem" RENAME TO "OrderItem";
ALTER TABLE "OrderItem" RENAME COLUMN "saleId" TO "orderId";
ALTER TABLE "Payment" RENAME COLUMN "saleId" TO "orderId";

ALTER TABLE "Order" RENAME CONSTRAINT "Sale_pkey" TO "Order_pkey";
ALTER TABLE "Order" RENAME CONSTRAINT "Sale_customerId_fkey" TO "Order_customerId_fkey";
ALTER TABLE "Order" RENAME CONSTRAINT "Sale_userId_fkey" TO "Order_userId_fkey";
ALTER TABLE "OrderItem" RENAME CONSTRAINT "SaleItem_pkey" TO "OrderItem_pkey";
ALTER TABLE "OrderItem" RENAME CONSTRAINT "SaleItem_saleId_fkey" TO "OrderItem_orderId_fkey";
ALTER TABLE "OrderItem" RENAME CONSTRAINT "SaleItem_productId_fkey" TO "OrderItem_productId_fkey";
ALTER TABLE "Payment" RENAME CONSTRAINT "Payment_saleId_fkey" TO "Payment_orderId_fkey";

ALTER INDEX "Payment_saleId_idx" RENAME TO "Payment_orderId_idx";

COMMIT;
