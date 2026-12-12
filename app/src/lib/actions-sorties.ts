"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { boutiqueDuVendeur } from "./actions-produits";
import {
  annulerDemandeSortie,
  creerDemandeSortie,
  optionSortieValide,
} from "./sorties";

/**
 * Actions « Mes options de sortie » : shopId toujours résolu depuis la
 * session. Créer une demande n'efface rien et ne ferme rien.
 */

export async function demanderSortie(formData: FormData) {
  const { shop } = await boutiqueDuVendeur();
  const option = String(formData.get("option") ?? "");
  if (!optionSortieValide(option)) {
    redirect("/dashboard/sorties?erreur=option");
  }
  await creerDemandeSortie(shop.id, option, String(formData.get("message") ?? ""));
  revalidatePath("/dashboard/sorties");
  redirect("/dashboard/sorties?demande=1");
}

export async function annulerSortie(demandeId: string) {
  const { shop } = await boutiqueDuVendeur();
  await annulerDemandeSortie(shop.id, demandeId);
  revalidatePath("/dashboard/sorties");
  redirect("/dashboard/sorties?annulee=1");
}
