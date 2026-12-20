-- Vitrine officielle modifiable depuis /admin : sections en base.
CREATE TABLE IF NOT EXISTS "SectionVitrineOfficielle" (
    "id" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "accroche" TEXT NOT NULL,
    "href" TEXT NOT NULL,
    "libelleLien" TEXT NOT NULL,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SectionVitrineOfficielle_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "SectionVitrineOfficielle_ordre_idx" ON "SectionVitrineOfficielle"("ordre");
INSERT INTO "SectionVitrineOfficielle" ("id","titre","accroche","href","libelleLien","ordre","visible") VALUES
('vendre','Vendre sur Envolia','Ouvrez votre vitrine avec le même compte, publiez vos produits, personnalisez votre page : le parcours complet, de client à vendeur.','/tremplin','Découvrir le parcours',1,true),
('tarifs','Tarifs et commissions','Commission seule, aucun abonnement, aucun frais de fiche. Jamais sur les frais de port, calculée après remise. Simulateur inclus.','/tarifs','Voir les tarifs et simuler',2,true),
('portes','Les trois portes de sortie','Jamais enfermé : boutique autonome sur votre domaine, duplicata, ou export vers Shopify/WooCommerce.','/tremplin#portes','Comprendre les trois portes',3,true),
('incubation','L''incubation','À terme, un financement pour les vendeurs qui ont fait leurs preuves. Aujourd''hui, un simulateur en lecture seule : ni offre, ni promesse.','/tremplin#incubation','Voir le simulateur',4,true),
('aide-vendeur','Questions fréquentes des vendeurs','Coût réel, départ avec vos données, passage client à vendeur, paiements en phase pilote : les réponses franches.','#faq-vendeur','Lire les réponses',5,true)
ON CONFLICT ("id") DO NOTHING;
