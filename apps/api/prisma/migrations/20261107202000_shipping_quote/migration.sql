ALTER TABLE "Product"
ADD COLUMN "weight" DECIMAL(8,3),
ADD COLUMN "height" DECIMAL(8,2),
ADD COLUMN "width" DECIMAL(8,2),
ADD COLUMN "length" DECIMAL(8,2);

CREATE TABLE "MelhorEnvioCredential" (
    "id" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MelhorEnvioCredential_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ShippingOAuthState" (
    "id" TEXT NOT NULL,
    "stateHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShippingOAuthState_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ShippingOAuthState_stateHash_key"
ON "ShippingOAuthState"("stateHash");
