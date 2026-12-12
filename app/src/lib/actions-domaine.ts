"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { boutiqueDuVendeur } from "./actions-produits";
import { normaliserHostname } from "./domaine";
import { prisma } from "./prisma";
import { domaineSchema } from "./validation";
import type { EtatFormulaire } from "./actions";

/**
 * Domaine propre du vendeur (préparation duplicata) : enregistrement du
 * domaine souhaité, jeton TXT de vérification, instructions DNS.
 * L'activation réelle (branchement Vercel + statut « actif ») reste une
 * étape manuelle : tant qu'elle n'a pas eu lieu, le domaine ne sert rien.
 * Isolation : shopId toujours résolu depuis la session.
 */

export async function ajouterDomaine(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { shop } = await boutiqueDuVendeur();
  const parsed = domaineSchema.safeParse({ hostname: formData.get("hostname") });
  if (!parsed.success) {
    return {
      erreur: parsed.error.issues[0]?.message ?? "Domaine invalide.",
      erreursChamps: { hostname: parsed.error.issues[0]?.message ?? "" },
    };
  }
  const hostname = normaliserHostname(parsed.data.hostname);
  if (!hostname) {
    return {
      erreur:
        "Domaine invalide : saisissez un nom complet, ex. www.mon-atelier.fr (sans https:// ni chemin).",
      erreursChamps: { hostname: "Format de domaine invalide." },
    };
  }
  const existant = await prisma.domain.findUnique({ where: { hostname } });
  if (existant) {
    return {
      erreur:
        existant.shopId === shop.id
          ? "Ce domaine est déjà enregistré pour votre boutique."
          : "Ce domaine est déjà utilisé par une autre boutique Envolia.",
      erreursChamps: { hostname: "Domaine déjà utilisé." },
    };
  }
  await prisma.domain.create({
    data: {
      shopId: shop.id,
      hostname,
      statut: "en_attente",
      verifie: false,
      tokenVerification: `envolia-verification=${randomBytes(16).toString("hex")}`,
    },
  });
  revalidatePath("/dashboard/domaine");
  redirect("/dashboard/domaine?ajoute=1");
}

export async function retirerDomaine(domaineId: string) {
  const { shop } = await boutiqueDuVendeur();
  // Filtré par shopId : le domaine d'un autre vendeur est intouchable.
  await prisma.domain.deleteMany({ where: { id: domaineId, shopId: shop.id } });
  revalidatePath("/dashboard/domaine");
  redirect("/dashboard/domaine?retire=1");
}
