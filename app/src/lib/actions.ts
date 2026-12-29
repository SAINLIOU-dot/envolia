"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { auth, signIn, unstable_update } from "./auth";
import { prisma } from "./prisma";
import { devenirVendeurSchema, inscriptionSchema, slugify } from "./validation";
import { callbackSur, roleApresConversion, slugLibre } from "./conversion-vendeur";

export type EtatFormulaire = {
  erreur?: string;
  erreursChamps?: Record<string, string>;
};

function erreursZod(error: import("zod").ZodError): EtatFormulaire {
  const erreursChamps: Record<string, string> = {};
  for (const issue of error.issues) {
    const champ = String(issue.path[0] ?? "");
    if (champ && !erreursChamps[champ]) erreursChamps[champ] = issue.message;
  }
  return { erreur: "Vérifiez les champs du formulaire.", erreursChamps };
}

/** Slug unique : "atelier-exemple", puis "atelier-exemple-2", etc. */
async function slugUnique(nomBoutique: string): Promise<string> {
  const base = slugify(nomBoutique);
  const existants = await prisma.shop.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  return slugLibre(base, existants.map((s) => s.slug));
}

const THEME_DEFAUT = { nom: "classique", couleur: "#2f6fed", ordreProduits: "recent" };

export async function inscrire(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const parsed = inscriptionSchema.safeParse({
    prenom: formData.get("prenom"),
    nom: formData.get("nom"),
    email: formData.get("email"),
    motDePasse: formData.get("motDePasse"),
    confirmation: formData.get("confirmation"),
    profil: formData.get("profil"),
    boutique: formData.get("boutique") ?? "",
    siret: formData.get("siret") ?? "",
  });
  if (!parsed.success) return erreursZod(parsed.error);
  const data = parsed.data;
  const vendeur = data.profil === "vendeur";

  const existant = await prisma.user.findUnique({ where: { email: data.email } });
  if (existant) {
    return {
      erreur: "Un compte existe déjà avec cette adresse e-mail.",
      erreursChamps: { email: "Adresse déjà utilisée." },
    };
  }

  const passwordHash = await bcrypt.hash(data.motDePasse, 12);
  await prisma.user.create({
    data: {
      prenom: data.prenom,
      nom: data.nom,
      email: data.email,
      passwordHash,
      role: vendeur ? "SELLER" : "CLIENT",
      ...(vendeur
        ? {
            shop: {
              create: {
                nom: data.boutique,
                slug: await slugUnique(data.boutique),
                siret: data.siret.replace(/\s/g, ""),
                // SIRET déjà validé par Luhn dans inscriptionSchema.
                siretVerifie: true,
                verifieLe: new Date(),
                theme: THEME_DEFAUT,
              },
            },
          }
        : {}),
    },
  });

  // Connexion immédiate puis redirection selon le rôle.
  await signIn("credentials", {
    email: data.email,
    motDePasse: data.motDePasse,
    redirectTo: vendeur ? "/dashboard" : "/",
  });
  return {};
}

export async function connecter(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      motDePasse: formData.get("motDePasse"),
      redirectTo: callbackSur(formData.get("callbackUrl")),
    });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      return { erreur: "E-mail ou mot de passe incorrect." };
    }
    throw error; // redirection Next.js : à laisser passer
  }
}

/** Bascule client -> vendeur, sans perdre le compte ni l'historique. */
export async function devenirVendeur(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");

  const parsed = devenirVendeurSchema.safeParse({
    boutique: formData.get("boutique"),
    siret: formData.get("siret"),
  });
  if (!parsed.success) return erreursZod(parsed.error);

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { shop: true },
  });
  if (!user) redirect("/connexion");
  if (user.shop) redirect("/dashboard"); // déjà vendeur

  await prisma.$transaction([
    prisma.shop.create({
      data: {
        ownerId: user.id,
        nom: parsed.data.boutique,
        slug: await slugUnique(parsed.data.boutique),
        siret: parsed.data.siret,
        // SIRET déjà validé par Luhn dans devenirVendeurSchema.
        siretVerifie: true,
        verifieLe: new Date(),
        theme: THEME_DEFAUT,
      },
    }),
    prisma.user.update({
      where: { id: user.id },
      // Un ADMIN qui ouvre une boutique garde son rôle ADMIN.
      data: { role: roleApresConversion(user.role) },
    }),
  ]);

  await unstable_update({
    user: { role: roleApresConversion(user.role) },
  });
  redirect("/dashboard");
}
