-- Marketing léger + variantes/personnalisation + préparation domaine propre
-- (12 déc. 2026). Additive et idempotente : rejouable sans erreur.

-- Source « direct » : client amené par le vendeur (partage, QR code).
ALTER TYPE "OrderSource" ADD VALUE IF NOT EXISTS 'DIRECT';

-- Produit : type de variante + personnalisation à la commande.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "typeVariante" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "personnalisable" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "libellePersonnalisation" TEXT;

-- Variante : différentiel de prix par rapport au prix du produit.
ALTER TABLE "ProductVariant" ADD COLUMN IF NOT EXISTS "prixDiffCents" INTEGER NOT NULL DEFAULT 0;

-- Commande : détail de la source (partage / nom d'hôte).
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "sourceDetail" TEXT;

-- Ligne de commande : variante et personnalisation figées.
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "variantId" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "varianteNom" TEXT;
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "personnalisation" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'OrderItem_variantId_fkey'
  ) THEN
    ALTER TABLE "OrderItem"
      ADD CONSTRAINT "OrderItem_variantId_fkey"
      FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Domaine propre : statut de branchement, jeton TXT, horodatages.
ALTER TABLE "Domain" ADD COLUMN IF NOT EXISTS "statut" TEXT NOT NULL DEFAULT 'en_attente';
ALTER TABLE "Domain" ADD COLUMN IF NOT EXISTS "tokenVerification" TEXT;
ALTER TABLE "Domain" ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Domain" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Supprimer un produit supprime ses variantes (l'historique de commande
-- garde le nom figé, variantId passe à NULL via la FK ci-dessus).
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'ProductVariant_productId_fkey'
      AND confdeltype <> 'c'
  ) THEN
    ALTER TABLE "ProductVariant" DROP CONSTRAINT "ProductVariant_productId_fkey";
    ALTER TABLE "ProductVariant"
      ADD CONSTRAINT "ProductVariant_productId_fkey"
      FOREIGN KEY ("productId") REFERENCES "Product"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
