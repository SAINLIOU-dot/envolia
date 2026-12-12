/**
 * Seed de démonstration artisanat — UNIQUEMENT sur demande explicite :
 *   npm run db:seed
 * Jamais automatique, jamais en production sans le vouloir.
 * Idempotent : relancer ne duplique pas les boutiques/produits.
 * Comptes démo (mot de passe : demo-envolia) :
 *   atelier@demo.envolia / cire@demo.envolia
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const BOUTIQUES = [
  {
    email: "atelier@demo.envolia",
    prenom: "Camille",
    nom: "Exemple",
    boutique: "Atelier Exemple",
    slug: "atelier-exemple",
    siret: "12345678901234",
    description: "Savons et bougies artisanaux, fabriqués à la main en France.",
    theme: { nom: "chaleureux", couleur: "#b45309", ordreProduits: "recent" },
    produits: [
      { nom: "Savon artisanal à la lavande", description: "Fabriqué à la main, 100 g.", prixCents: 850, stock: 120, categorie: "Savons", publie: true },
      { nom: "Bougie parfumée", description: "Cire végétale, 180 g.", prixCents: 1500, stock: 8, categorie: "Bougies", publie: true },
      { nom: "Coffret découverte", description: "3 savons et 1 bougie.", prixCents: 2900, stock: 5, categorie: "Coffrets", publie: true },
      { nom: "Savon au miel (brouillon)", description: "Recette en test.", prixCents: 900, stock: 20, categorie: "Savons", publie: false },
    ],
  },
  {
    email: "papeterie@demo.envolia",
    prenom: "Léa",
    nom: "Exemple",
    boutique: "Papeterie Exemple",
    slug: "papeterie-exemple",
    siret: "98765432109876",
    description: "Papeterie en papier recyclé, reliure artisanale.",
    theme: { nom: "epure", couleur: "#0f766e", ordreProduits: "recent" },
    produits: [
      { nom: "Carnet en papier recyclé", description: "A5, 96 pages.", prixCents: 690, stock: 60, categorie: "Papeterie", publie: true },
      { nom: "Sac en toile recyclée", description: "Anses renforcées.", prixCents: 2400, stock: 40, categorie: "Accessoires", publie: true },
      { nom: "Pochette cadeau", description: "Tissu et ruban.", prixCents: 400, stock: 0, categorie: "Accessoires", publie: true },
    ],
  },
];

async function main() {
  const passwordHash = await bcrypt.hash("demo-envolia", 12);
  for (const b of BOUTIQUES) {
    const user = await prisma.user.upsert({
      where: { email: b.email },
      update: {},
      create: {
        email: b.email,
        prenom: b.prenom,
        nom: b.nom,
        passwordHash,
        role: "SELLER",
        shop: {
          create: {
            nom: b.boutique,
            slug: b.slug,
            siret: b.siret,
            description: b.description,
            theme: b.theme,
          },
        },
      },
      include: { shop: true },
    });
    for (const p of b.produits) {
      const existant = await prisma.product.findFirst({
        where: { shopId: user.shop.id, nom: p.nom },
      });
      if (!existant) {
        await prisma.product.create({
          data: { ...p, photos: [], shopId: user.shop.id },
        });
      }
    }
    console.log(`Boutique prête : ${b.boutique} (/boutique/${b.slug})`);
  }
  console.log("Seed terminé. Comptes démo : atelier@demo.envolia / papeterie@demo.envolia (mot de passe : demo-envolia)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
