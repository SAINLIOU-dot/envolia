-- Sorties vendeur : message libre du vendeur + horodatage de traitement
-- (statut changé par l'admin). Idempotente.
ALTER TABLE "ExitRequest" ADD COLUMN IF NOT EXISTS "message" TEXT;
ALTER TABLE "ExitRequest" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX IF NOT EXISTS "ExitRequest_shopId_createdAt_idx" ON "ExitRequest"("shopId", "createdAt");
CREATE INDEX IF NOT EXISTS "ExitRequest_status_createdAt_idx" ON "ExitRequest"("status", "createdAt");
