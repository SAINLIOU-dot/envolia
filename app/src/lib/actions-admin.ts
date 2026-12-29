"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  activerDomaineAdmin,
  changerRoleAdmin,
  changerStatutSortieAdmin,
  desactiverDomaineAdmin,
  estAdmin,
  revelerEmailAdmin,
  supprimerAvisAdmin,
  supprimerCommandeSimulationAdmin,
  supprimerUtilisateurAdmin,
} from "./admin";
import { auth } from "./auth";
import { prisma } from "./prisma";
import { validerSectionVitrine } from "./vitrine-officielle";

/**
 * Actions admin : rôle relu en base à chaque appel (jamais le seul JWT),
 * redirection propre vers l'accueil avec message pour tout non-admin.
 * Chaque action sensible est
 * journalisée dans AdminLog par la couche lib/admin.
 */
export async function adminConnecte() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, role: true },
  });
  if (!user || !estAdmin(user.role)) redirect("/?acces=admin");
  return user;
}

export async function changerStatutSortie(demandeId: string, formData: FormData) {
  const admin = await adminConnecte();
  await changerStatutSortieAdmin(
    admin.role,
    demandeId,
    String(formData.get("statut") ?? ""),
    admin.id,
  );
  revalidatePath("/admin");
  redirect("/admin?section=sorties&sortie=1");
}

export async function activerDomaine(domaineId: string) {
  const admin = await adminConnecte();
  await activerDomaineAdmin(admin.role, domaineId, admin.id);
  revalidatePath("/admin");
  revalidatePath("/dashboard/domaine");
  redirect("/admin?section=boutiques&domaine=actif");
}

export async function desactiverDomaine(domaineId: string) {
  const admin = await adminConnecte();
  await desactiverDomaineAdmin(admin.role, domaineId, admin.id);
  revalidatePath("/admin");
  revalidatePath("/dashboard/domaine");
  redirect("/admin?section=boutiques&domaine=attente");
}

export async function changerRole(cibleId: string, formData: FormData) {
  const admin = await adminConnecte();
  const nouveauRole = String(formData.get("role") ?? "");
  try {
    await changerRoleAdmin(admin.role, admin.id, cibleId, nouveauRole);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Changement refusé.";
    redirect(
      `/admin?section=utilisateurs&erreur=${encodeURIComponent(message)}`,
    );
  }
  revalidatePath("/admin");
  redirect("/admin?section=utilisateurs&role=1");
}

export type EtatRevelation = { email?: string; erreur?: string };

/**
 * Révélation d'e-mail à la demande (bouton « Révéler ») : l'adresse
 * n'apparaît ni dans l'URL ni dans le HTML initial, et l'action est
 * journalisée.
 */
export async function revelerEmail(
  cibleId: string,
  _etat: EtatRevelation,
  _formData: FormData,
): Promise<EtatRevelation> {
  const admin = await adminConnecte();
  try {
    const email = await revelerEmailAdmin(admin.role, admin.id, cibleId);
    return { email };
  } catch {
    return { erreur: "Révélation impossible." };
  }
}


/** Modification d'une section de la vitrine officielle (admin, journalisée). */
export async function modifierSectionVitrine(sectionId: string, formData: FormData) {
  const admin = await adminConnecte();
  const lu = validerSectionVitrine({
    titre: String(formData.get("titre") ?? ""),
    accroche: String(formData.get("accroche") ?? ""),
    href: String(formData.get("href") ?? ""),
    libelleLien: String(formData.get("libelleLien") ?? ""),
    ordre: String(formData.get("ordre") ?? ""),
  });
  if (!lu.succes) redirect(`/admin?section=vitrine&erreur=${encodeURIComponent(lu.erreur)}`);
  const visible = formData.get("visible") === "on";
  await prisma.sectionVitrineOfficielle.upsert({
    where: { id: sectionId },
    update: { ...lu.donnees, visible },
    create: { id: sectionId, ...lu.donnees, visible },
  });
  await prisma.adminLog.create({
    data: { adminId: admin.id, action: "vitrine.modifier", cibleType: "SectionVitrineOfficielle", cibleId: sectionId, detail: lu.donnees.titre },
  });
  revalidatePath("/vitrine-envolia");
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?section=vitrine&vitrine=1");
}

/**
 * Suppressions admin (nettoyage des comptes de test, demandes de
 * suppression) : confirmation explicite par case à cocher obligatoire,
 * garde-fous et journal d'audit dans lib/admin. Définitif, sans retour.
 */
function exigerConfirmation(formData: FormData) {
  if (formData.get("confirme") !== "on") {
    throw new Error("Cochez « Je confirme » avant de supprimer.");
  }
}

export async function supprimerUtilisateur(cibleId: string, formData: FormData) {
  const admin = await adminConnecte();
  try {
    exigerConfirmation(formData);
    await supprimerUtilisateurAdmin(admin.role, admin.id, cibleId);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Suppression refusée.";
    redirect(
      `/admin?section=utilisateurs&erreur=${encodeURIComponent(message)}`,
    );
  }
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin?section=utilisateurs&supprime=compte");
}

export async function supprimerAvis(avisId: string, formData: FormData) {
  const admin = await adminConnecte();
  try {
    exigerConfirmation(formData);
    await supprimerAvisAdmin(admin.role, admin.id, avisId);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Suppression refusée.";
    redirect(`/admin?section=avis&erreur=${encodeURIComponent(message)}`);
  }
  revalidatePath("/admin");
  revalidatePath("/");
  redirect("/admin?section=avis&supprime=avis");
}

export async function supprimerCommandeSimulation(
  commandeId: string,
  formData: FormData,
) {
  const admin = await adminConnecte();
  try {
    exigerConfirmation(formData);
    await supprimerCommandeSimulationAdmin(admin.role, admin.id, commandeId);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Suppression refusée.";
    redirect(
      `/admin?section=commandes&erreur=${encodeURIComponent(message)}`,
    );
  }
  revalidatePath("/admin");
  redirect("/admin?section=commandes&supprime=commande");
}
