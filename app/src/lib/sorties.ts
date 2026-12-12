import { prisma } from "./prisma";

/**
 * Options de sortie vendeur — promesse « jamais enfermé ».
 * Trois portes : boutique autonome sur domaine propre (DECENTRALISEE),
 * duplicata vitrine + domaine (DUPLICATA), délocalisation vers un autre
 * CMS via les exports (DELOCALISATION).
 *
 * Une demande de sortie ne déclenche RIEN automatiquement : ni
 * suppression, ni fermeture. Elle est traitée manuellement (statut suivi
 * dans l'admin), et toute suppression de données reste une action
 * humaine confirmée avec le vendeur. Isolation : shopId de session.
 */

export const OPTIONS_SORTIE = [
  "DECENTRALISEE",
  "DUPLICATA",
  "DELOCALISATION",
] as const;
export type OptionSortie = (typeof OPTIONS_SORTIE)[number];

export const LIBELLES_OPTION_SORTIE: Record<string, string> = {
  DECENTRALISEE: "Boutique autonome sur mon domaine",
  DUPLICATA: "Duplicata (vitrine Envolia + mon domaine)",
  DELOCALISATION: "Délocalisation (partir avec mes données)",
};

export const LIBELLES_STATUT_SORTIE: Record<string, string> = {
  DEMANDEE: "Demandée",
  EN_COURS: "En cours de traitement",
  TERMINEE: "Terminée",
  ANNULEE: "Annulée",
};

export function optionSortieValide(valeur: unknown): valeur is OptionSortie {
  return (
    typeof valeur === "string" &&
    (OPTIONS_SORTIE as readonly string[]).includes(valeur)
  );
}

export async function creerDemandeSortie(
  shopId: string,
  option: string,
  message?: string | null,
) {
  if (!optionSortieValide(option)) {
    throw new Error("Option de sortie inconnue.");
  }
  const texte = message?.trim().slice(0, 2000) || null;
  return prisma.exitRequest.create({
    data: { shopId, option, message: texte },
  });
}

export async function listerDemandesSortie(shopId: string) {
  return prisma.exitRequest.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
  });
}

/** Le vendeur annule sa propre demande encore en attente. */
export async function annulerDemandeSortie(shopId: string, demandeId: string) {
  const resultat = await prisma.exitRequest.updateMany({
    where: { id: demandeId, shopId, status: "DEMANDEE" },
    data: { status: "ANNULEE" },
  });
  return resultat.count > 0;
}
