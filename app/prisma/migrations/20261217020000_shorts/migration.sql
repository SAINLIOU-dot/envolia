-- Shorts vendeurs : courtes vidéos verticales publicitaires + likes.
CREATE TABLE IF NOT EXISTS "Short" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "videoUrl" TEXT NOT NULL,
    "produitId" TEXT,
    "vues" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Short_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "ShortLike" (
    "userId" TEXT NOT NULL,
    "shortId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShortLike_pkey" PRIMARY KEY ("userId", "shortId")
);
CREATE INDEX IF NOT EXISTS "Short_createdAt_idx" ON "Short"("createdAt");
CREATE INDEX IF NOT EXISTS "Short_shopId_createdAt_idx" ON "Short"("shopId", "createdAt");
CREATE INDEX IF NOT EXISTS "ShortLike_shortId_idx" ON "ShortLike"("shortId");
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Short_shopId_fkey') THEN
        ALTER TABLE "Short" ADD CONSTRAINT "Short_shopId_fkey"
            FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Short_produitId_fkey') THEN
        ALTER TABLE "Short" ADD CONSTRAINT "Short_produitId_fkey"
            FOREIGN KEY ("produitId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShortLike_userId_fkey') THEN
        ALTER TABLE "ShortLike" ADD CONSTRAINT "ShortLike_userId_fkey"
            FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ShortLike_shortId_fkey') THEN
        ALTER TABLE "ShortLike" ADD CONSTRAINT "ShortLike_shortId_fkey"
            FOREIGN KEY ("shortId") REFERENCES "Short"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
