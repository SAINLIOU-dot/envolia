-- Migration Envolia : livraison par boutique, suivi de commande,
-- codes promo vendeur (PromoCode).
-- Écrite à la main à partir de prisma/schema.prisma le 12 décembre 2026,
-- mêmes conventions que les migrations précédentes, idempotente
-- (IF NOT EXISTS) pour pouvoir être rejouée sans erreur.
-- Appliquée par "prisma migrate deploy" (connexion directe DIRECT_URL).

-- AlterTable : réglages livraison de la boutique
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "fraisPortCents" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "francoSeuilCents" INTEGER;
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "delaiExpeditionJours" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "politiqueRetours" TEXT;

-- AlterTable : livraison, promo et suivi figés sur la commande
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "fraisPortCents" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "codePromo" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "remiseCents" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "numeroSuivi" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "transporteur" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "PromoCode" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "valeur" INTEGER NOT NULL,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "dateExpiration" TIMESTAMP(3),
    "utilisationMax" INTEGER,
    "utilisations" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromoCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "PromoCode_shopId_code_key" ON "PromoCode"("shopId", "code");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "PromoCode_shopId_actif_idx" ON "PromoCode"("shopId", "actif");

-- AddForeignKey (idempotent via bloc DO : pas de IF NOT EXISTS sur les FK)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'PromoCode_shopId_fkey'
    ) THEN
        ALTER TABLE "PromoCode" ADD CONSTRAINT "PromoCode_shopId_fkey"
            FOREIGN KEY ("shopId") REFERENCES "Shop"("id")
            ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;
END $$;
