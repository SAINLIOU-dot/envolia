"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import {
  activerDomaineAdmin,
  changerStatutSortieAdmin,
  desactiverDomaineAdmin,
  estAdmin,
} from "./admin";
import { auth } from "./auth";
import { prisma } from "./prisma";

/**
 * Actions admin : rôle relu en base à chaque appel (jamais le seul JWT),
 * refus net (404) pour tout non-admin.
 */
export async function adminConnecte() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, role: true },
  });
  if (!user || !estAdmin(user.role)) notFound();
  return user;
}

export async function changerStatutSortie(demandeId: string, formData: FormData) {
  const admin = await adminConnecte();
  await changerStatutSortieAdmin(
    admin.role,
    demandeId,
    String(formData.get("statut") ?? ""),
  );
  revalidatePath("/admin");
  redirect("/admin?sortie=1");
}

export async function activerDomaine(domaineId: string) {
  const admin = await adminConnecte();
  await activerDomaineAdmin(admin.role, domaineId);
  revalidatePath("/admin");
  revalidatePath("/dashboard/domaine");
  redirect("/admin?domaine=actif");
}

export async function desactiverDomaine(domaineId: string) {
  const admin = await adminConnecte();
  await desactiverDomaineAdmin(admin.role, domaineId);
  revalidatePath("/admin");
  revalidatePath("/dashboard/domaine");
  redirect("/admin?domaine=attente");
}
