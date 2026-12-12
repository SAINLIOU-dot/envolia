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

/**
 * Exports de délocalisation (option de sortie n°3) : CSV aux formats
 * d'import officiels Shopify et WooCommerce, pour réimporter le catalogue
 * ailleurs sans ressaisie. Séparateur virgule (format attendu par les
 * deux importeurs), prix en euros avec point décimal, échappement
 * RFC 4180. Images : https uniquement — les photos téléversées en
 * data URL (solution MVP gratuite) ne sont pas importables par ces
 * plateformes et sont donc exclues ; l'export JSON complet les contient.
 */

function lignesCsvImport(entetes: string[], lignes: unknown[][]): string {
  return (
    [entetes, ...lignes].map((l) => l.map(champCsv).join(",")).join("\r\n") +
    "\r\n"
  );
}

function prixImport(prixCents: number): string {
  return (prixCents / 100).toFixed(2);
}

function imagesHttps(photos: string[]): string[] {
  return photos.filter((p) => p.startsWith("https://"));
}

/** Handle Shopify unique et stable : nom slugifié + suffixe d'id. */
export function handleProduit(nom: string, id: string): string {
  const slug = nom
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "produit"}-${id.slice(-6).toLowerCase()}`;
}

function descriptionHtml(description: string | null): string {
  if (!description?.trim()) return "";
  const echappe = description
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return echappe
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export const ENTETES_SHOPIFY = [
  "Handle", "Title", "Body (HTML)", "Vendor", "Type", "Tags", "Published",
  "Option1 Name", "Option1 Value", "Variant SKU", "Variant Inventory Qty",
  "Variant Price", "Variant Requires Shipping", "Variant Taxable",
  "Image Src", "Image Position", "Status",
];

export function produitsShopifyCsv(donnees: Export): string {
  const lignes: unknown[][] = [];
  for (const p of donnees.produits) {
    const handle = handleProduit(p.nom, p.id);
    const images = imagesHttps(p.photos);
    const variantes =
      p.variants.length > 0
        ? p.variants.map((v, i) => ({
            nom: v.nom,
            prixCents: Math.max(1, p.prixCents + v.prixDiffCents),
            stock: v.stock,
            sku: `${handle}-v${i + 1}`,
          }))
        : [
            {
              nom: "Default Title",
              prixCents: p.prixCents,
              stock: p.stock,
              sku: handle,
            },
          ];
    variantes.forEach((v, i) => {
      lignes.push([
        handle,
        i === 0 ? p.nom : "",
        i === 0 ? descriptionHtml(p.description) : "",
        i === 0 ? donnees.boutique.nom : "",
        i === 0 ? (p.categorie ?? "") : "",
        i === 0 ? (p.categorie ?? "") : "",
        i === 0 ? (p.publie ? "TRUE" : "FALSE") : "",
        p.typeVariante ?? "Title",
        v.nom,
        v.sku,
        v.stock,
        prixImport(v.prixCents),
        "TRUE",
        "TRUE",
        i === 0 ? (images[0] ?? "") : "",
        i === 0 && images[0] ? 1 : "",
        i === 0 ? (p.publie ? "active" : "draft") : "",
      ]);
    });
    // Images supplémentaires : une ligne par image, handle seul.
    images.slice(1).forEach((src, i) => {
      const ligne = new Array(ENTETES_SHOPIFY.length).fill("");
      ligne[0] = handle;
      ligne[14] = src;
      ligne[15] = i + 2;
      lignes.push(ligne);
    });
  }
  return lignesCsvImport(ENTETES_SHOPIFY, lignes);
}

export const ENTETES_WOOCOMMERCE = [
  "Type", "SKU", "Name", "Published", "Is featured?", "Visibility in catalog",
  "Short description", "Description", "Tax status", "In stock?", "Stock",
  "Regular price", "Categories", "Tags", "Images",
  "Attribute 1 name", "Attribute 1 value(s)", "Parent",
];

export function produitsWoocommerceCsv(donnees: Export): string {
  const lignes: unknown[][] = [];
  for (const p of donnees.produits) {
    const sku = handleProduit(p.nom, p.id);
    const images = imagesHttps(p.photos).join(", ");
    const commun = [
      sku,
      p.nom,
      p.publie ? 1 : 0,
      0,
      "visible",
      "",
      p.description ?? "",
      "taxable",
    ];
    if (p.variants.length === 0) {
      lignes.push([
        "simple",
        ...commun,
        p.stock > 0 ? 1 : 0,
        p.stock,
        prixImport(p.prixCents),
        p.categorie ?? "",
        p.categorie ?? "",
        images,
        "",
        "",
        "",
      ]);
    } else {
      lignes.push([
        "variable",
        ...commun,
        p.stock > 0 ? 1 : 0,
        "",
        "",
        p.categorie ?? "",
        p.categorie ?? "",
        images,
        p.typeVariante ?? "Variante",
        p.variants.map((v) => v.nom).join(", "),
        "",
      ]);
      p.variants.forEach((v, i) => {
        lignes.push([
          "variation",
          `${sku}-v${i + 1}`,
          `${p.nom} - ${v.nom}`,
          p.publie ? 1 : 0,
          0,
          "visible",
          "",
          "",
          "taxable",
          v.stock > 0 ? 1 : 0,
          v.stock,
          prixImport(Math.max(1, p.prixCents + v.prixDiffCents)),
          "",
          "",
          "",
          p.typeVariante ?? "Variante",
          v.nom,
          sku,
        ]);
      });
    }
  }
  return lignesCsvImport(ENTETES_WOOCOMMERCE, lignes);
}
