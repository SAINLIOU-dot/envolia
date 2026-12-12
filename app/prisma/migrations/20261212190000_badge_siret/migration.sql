-- Migration Envolia : badge « SIRET vérifié » de la boutique.
-- Écrite à la main à partir de prisma/schema.prisma le 12 décembre 2026,
-- mêmes conventions que les migrations précédentes, idempotente
-- (IF NOT EXISTS) pour pouvoir être rejouée sans erreur.
-- Appliquée par "prisma migrate deploy" (connexion directe DIRECT_URL).
-- Aucune migration de données : les boutiques existantes affichent le
-- badge par recalcul à la volée si leur SIRET passe le contrôle de Luhn.

-- AlterTable : contrôle du SIRET enregistré à l'inscription / bascule
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "siretVerifie" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "verifieLe" TIMESTAMP(3);
