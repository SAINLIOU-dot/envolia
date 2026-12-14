"use server";

/**
 * Actions de l'onglet Profil : modification du profil et changement de
 * mot de passe. Isolation stricte par session : un utilisateur ne peut
 * modifier que son propre compte (l'id vient de la session, jamais du
 * formulaire).
 */

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { auth } from "./auth";
import { prisma } from "./prisma";
import { motDePasseSchema, profilSchema } from "./validation";

export type EtatProfil = {
  erreur?: string;
  erreursChamps?: Record<string, string>;
  succes?: string;
};

function erreursZod(error: import("zod").ZodError): EtatProfil {
  const erreursChamps: Record<string, string> = {};
  for (const issue of error.issues) {
    const champ = String(issue.path[0] ?? "");
    if (champ && !erreursChamps[champ]) erreursChamps[champ] = issue.message;
  }
  return { erreur: "Vérifiez les champs du formulaire.", erreursChamps };
}

export async function modifierProfil(
  _etat: EtatProfil,
  formData: FormData,
): Promise<EtatProfil> {
  const session = await auth();
  if (!session?.user?.id) return { erreur: "Connectez-vous pour modifier votre profil." };

  const parsed = profilSchema.safeParse({
    prenom: formData.get("prenom"),
    nom: formData.get("nom"),
    bio: formData.get("bio") ?? "",
    avatar: formData.get("avatar") ?? "",
    couverture: formData.get("couverture") ?? "",
  });
  if (!parsed.success) return erreursZod(parsed.error);
  const data = parsed.data;

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      prenom: data.prenom,
      nom: data.nom,
      bio: data.bio || null,
      avatar: data.avatar || null,
      couverture: data.couverture || null,
    },
  });
  revalidatePath("/profil");
  revalidatePath("/", "layout");
  return { succes: "Profil enregistré." };
}

export async function changerMotDePasse(
  _etat: EtatProfil,
  formData: FormData,
): Promise<EtatProfil> {
  const session = await auth();
  if (!session?.user?.id) return { erreur: "Connectez-vous pour changer votre mot de passe." };

  const parsed = motDePasseSchema.safeParse({
    actuel: formData.get("actuel"),
    nouveau: formData.get("nouveau"),
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) return erreursZod(parsed.error);

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return { erreur: "Compte introuvable." };

  const ok = await bcrypt.compare(parsed.data.actuel, user.passwordHash);
  if (!ok) {
    return {
      erreur: "Mot de passe actuel incorrect.",
      erreursChamps: { actuel: "Mot de passe actuel incorrect." },
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.nouveau, 12);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  return { succes: "Mot de passe modifié. Utilisez-le à votre prochaine connexion." };
}
