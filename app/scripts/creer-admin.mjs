#!/usr/bin/env node
/**
 * Crée ou promeut le compte administrateur Envolia.
 *
 * Lit ADMIN_EMAIL et ADMIN_PASSWORD depuis l'environnement — jamais
 * en dur dans le code, jamais affichés. Idempotent : relancer le
 * script sur un compte existant le promeut ADMIN sans toucher à son
 * mot de passe (sauf si ADMIN_RESET_PASSWORD=1, qui le réinitialise).
 *
 * Usage (voir docs/admin.md) :
 *   ADMIN_EMAIL="vous@exemple.fr" ADMIN_PASSWORD="…" npm run admin:creer
 * avec DATABASE_URL (et DIRECT_URL si besoin) pointant sur la base.
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const motDePasse = process.env.ADMIN_PASSWORD;
const reinitialiser = process.env.ADMIN_RESET_PASSWORD === "1";

if (!email || !email.includes("@")) {
  console.error("ADMIN_EMAIL manquant ou invalide (variable d'environnement).");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL manquant : le script doit savoir quelle base viser.");
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const existant = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true },
  });

  if (existant) {
    const data = { role: "ADMIN" };
    if (reinitialiser) {
      if (!motDePasse || motDePasse.length < 10) {
        console.error(
          "ADMIN_RESET_PASSWORD=1 exige ADMIN_PASSWORD d'au moins 10 caractères.",
        );
        process.exit(1);
      }
      data.passwordHash = await bcrypt.hash(motDePasse, 12);
    }
    await prisma.user.update({ where: { id: existant.id }, data });
    console.log(
      `Compte ${email} promu administrateur${reinitialiser ? " (mot de passe réinitialisé)" : ""}. Connectez-vous puis ouvrez /admin.`,
    );
  } else {
    if (!motDePasse || motDePasse.length < 10) {
      console.error(
        "Création d'un nouveau compte : ADMIN_PASSWORD d'au moins 10 caractères requis.",
      );
      process.exit(1);
    }
    await prisma.user.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(motDePasse, 12),
        role: "ADMIN",
      },
    });
    console.log(
      `Compte administrateur ${email} créé. Connectez-vous puis ouvrez /admin.`,
    );
  }
} finally {
  await prisma.$disconnect();
}
