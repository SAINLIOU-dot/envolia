/**
 * Marketing léger vendeur — liens de partage et traçage de la source.
 *
 * Le vendeur partage le lien de sa vitrine (ou d'un produit) avec
 * `?source=partage` : le middleware pose un cookie léger, et une commande
 * passée dans la foulée est tracée source DIRECT (client amené par le
 * vendeur), ce qui permet une commission directe différenciée
 * (COMMISSION_DIRECT_PCT). Aucun service externe, aucun traceur tiers :
 * les boutons de partage sont de simples URL officielles des réseaux.
 */

export const COOKIE_SOURCE = "envolia_source";

/** Lien public de la vitrine, marqué comme venant du vendeur. */
export function urlPartageBoutique(base: string, slug: string): string {
  return `${base.replace(/\/+$/, "")}/boutique/${slug}?source=partage`;
}

/** Lien public d'un produit, marqué comme venant du partage. */
export function urlPartageProduit(base: string, slug: string, produitId: string): string {
  return `${base.replace(/\/+$/, "")}/boutique/${slug}/produit/${produitId}?source=partage`;
}

export type LienPartage = { reseau: string; libelle: string; href: string };

/**
 * URL de partage officielles (WhatsApp, Facebook, X, Pinterest, e-mail).
 * Texte prérempli honnête : le vendeur/le client peut le modifier avant
 * d'envoyer, rien n'est posté automatiquement.
 */
export function liensPartage(params: {
  url: string;
  texte: string;
  image?: string | null;
}): LienPartage[] {
  const url = encodeURIComponent(params.url);
  const texte = encodeURIComponent(params.texte);
  const texteEtUrl = encodeURIComponent(`${params.texte} ${params.url}`);
  const liens: LienPartage[] = [
    { reseau: "whatsapp", libelle: "WhatsApp", href: `https://wa.me/?text=${texteEtUrl}` },
    {
      reseau: "facebook",
      libelle: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    },
    {
      reseau: "x",
      libelle: "X",
      href: `https://twitter.com/intent/tweet?text=${texte}&url=${url}`,
    },
    {
      reseau: "pinterest",
      libelle: "Pinterest",
      href:
        `https://pinterest.com/pin/create/button/?url=${url}&description=${texte}` +
        (params.image?.startsWith("https://")
          ? `&media=${encodeURIComponent(params.image)}`
          : ""),
    },
    {
      reseau: "email",
      libelle: "E-mail",
      href: `mailto:?subject=${texte}&body=${texteEtUrl}`,
    },
  ];
  return liens;
}

/**
 * Valeur du cookie source posée par le middleware quand un visiteur arrive
 * avec ?source=partage : « partage:<slug> » pour ne créditer la vente
 * directe qu'à la boutique effectivement partagée.
 */
export function valeurCookiePartage(slug: string): string {
  return `partage:${slug}`;
}

/** Le cookie source désigne-t-il un partage de CETTE boutique ? */
export function estPartageDeLaBoutique(
  cookie: string | null | undefined,
  slug: string,
): boolean {
  return cookie === valeurCookiePartage(slug);
}
