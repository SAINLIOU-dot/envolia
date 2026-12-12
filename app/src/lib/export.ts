import { prisma } from "./prisma";

/**
 * Export vendeur (Sprint 4) — la promesse « jamais enfermé » en acte :
 * le vendeur récupère produits, commandes (+ lignes) et thème/blocs de
 * SA boutique. Le shopId vient de la session, jamais du client.
 * Formats : JSON complet, CSV produits, CSV commandes (une ligne par
 * article commandé). Aucune dépendance zip.
 */

export async function donneesExport(shopId: string) {
  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: {
      id: true,
      nom: true,
      slug: true,
      siret: true,
      description: true,
      theme: true,
      fraisPortCents: true,
      francoSeuilCents: true,
      delaiExpeditionJours: true,
      politiqueRetours: true,
      createdAt: true,
    },
  });
  if (!shop) return null;
  const [produits, commandes, codesPromo, domaines] = await Promise.all([
    prisma.product.findMany({
      where: { shopId },
      include: { variants: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.findMany({
      where: { shopId },
      include: {
        items: true,
        client: { select: { prenom: true, nom: true, email: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.promoCode.findMany({
      where: { shopId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.domain.findMany({
      where: { shopId },
      select: { hostname: true, statut: true, verifie: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  return {
    exporteLe: new Date().toISOString(),
    boutique: shop,
    produits,
    commandes,
    codesPromo,
    domaines,
  };
}

/** Échappement CSV RFC 4180 (guillemets doublés, champs protégés). */
export function champCsv(valeur: unknown): string {
  const s = valeur === null || valeur === undefined ? "" : String(valeur);
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function lignesCsv(entetes: string[], lignes: unknown[][]): string {
  // Séparateur point-virgule + BOM : ouverture propre dans Excel FR.
  return (
    "\uFEFF" +
    [entetes, ...lignes].map((l) => l.map(champCsv).join(";")).join("\r\n") +
    "\r\n"
  );
}

type Export = NonNullable<Awaited<ReturnType<typeof donneesExport>>>;

export function produitsCsv(donnees: Export): string {
  return lignesCsv(
    ["id", "nom", "description", "prix_euros", "stock", "categorie", "photos", "publie", "type_variante", "variantes", "personnalisable", "libelle_personnalisation", "cree_le", "modifie_le"],
    donnees.produits.map((p) => [
      p.id,
      p.nom,
      p.description ?? "",
      (p.prixCents / 100).toFixed(2).replace(".", ","),
      p.stock,
      p.categorie ?? "",
      p.photos.join(" "),
      p.publie ? "oui" : "non",
      p.typeVariante ?? "",
      p.variants
        .map(
          (v) =>
            `${v.nom} (${v.prixDiffCents >= 0 ? "+" : ""}${(v.prixDiffCents / 100).toFixed(2).replace(".", ",")} €, stock ${v.stock})`,
        )
        .join(" | "),
      p.personnalisable ? "oui" : "non",
      p.libellePersonnalisation ?? "",
      p.createdAt.toISOString(),
      p.updatedAt.toISOString(),
    ]),
  );
}

export function commandesCsv(donnees: Export): string {
  const lignes: unknown[][] = [];
  for (const c of donnees.commandes) {
    for (const i of c.items) {
      lignes.push([
        c.numero,
        c.createdAt.toISOString(),
        c.statut,
        c.source,
        c.sourceDetail ?? "",
        c.modePaiement,
        [c.client.prenom, c.client.nom].filter(Boolean).join(" "),
        c.client.email,
        i.nom,
        i.varianteNom ?? "",
        i.personnalisation ?? "",
        i.quantite,
        (i.prixCents / 100).toFixed(2).replace(".", ","),
        ((i.prixCents * i.quantite) / 100).toFixed(2).replace(".", ","),
        (c.remiseCents / 100).toFixed(2).replace(".", ","),
        c.codePromo ?? "",
        (c.fraisPortCents / 100).toFixed(2).replace(".", ","),
        (c.totalCents / 100).toFixed(2).replace(".", ","),
        (c.commissionCents / 100).toFixed(2).replace(".", ","),
        c.transporteur ?? "",
        c.numeroSuivi ?? "",
      ]);
    }
  }
  return lignesCsv(
    [
      "numero", "date", "statut", "source", "source_detail", "mode_paiement", "client", "email_client",
      "produit", "variante", "personnalisation", "quantite", "prix_unitaire_euros", "total_ligne_euros",
      "remise_euros", "code_promo", "frais_port_euros",
      "total_commande_euros", "commission_envolia_euros",
      "transporteur", "numero_suivi",
    ],
    lignes,
  );
}
