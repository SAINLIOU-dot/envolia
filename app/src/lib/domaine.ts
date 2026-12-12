/**
 * Domaine propre du vendeur (option duplicata) — préparation côté code.
 *
 * Le vendeur enregistre son domaine dans le dashboard et reçoit les
 * instructions DNS (CNAME vers Vercel + TXT de vérification). Tant que le
 * domaine n'est pas réellement branché côté Vercel et marqué « actif »
 * (étape manuelle), le middleware ne réécrit rien : aucun effet de bord.
 * Quand il l'est, l'hôte sert la vitrine du vendeur et les commandes sont
 * tracées source DOMAINE (commission directe éventuellement réduite).
 *
 * Ce module est pur (aucun accès base) pour être testable en unitaire et
 * utilisable depuis le middleware (edge).
 */

/** Cible CNAME à indiquer au vendeur (hébergement Vercel). */
export const CIBLE_CNAME = "cname.vercel-dns.com";

/** Hôtes de la plateforme elle-même : jamais des domaines de boutique. */
export function estHotePlateforme(hostname: string, urlSite?: string): boolean {
  const hote = hostname.toLowerCase().split(":")[0];
  if (hote === "localhost" || hote === "127.0.0.1" || hote.endsWith(".local")) return true;
  if (hote.endsWith(".vercel.app")) return true;
  if (urlSite) {
    try {
      if (new URL(urlSite).hostname.toLowerCase() === hote) return true;
    } catch {
      // URL invalide : on ignore, les autres règles s'appliquent.
    }
  }
  return false;
}

/**
 * Normalise un domaine saisi par le vendeur : minuscules, sans protocole,
 * sans chemin, sans port, sans point final. Retourne null si invalide.
 */
export function normaliserHostname(brut: string): string | null {
  let hote = brut.trim().toLowerCase();
  hote = hote.replace(/^https?:\/\//, "").split("/")[0].split(":")[0].replace(/\.$/, "");
  if (!hote || hote.length > 253) return null;
  // Étiquettes DNS valides, au moins un point, TLD alphabétique >= 2.
  if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(hote)) {
    return null;
  }
  if (estHotePlateforme(hote)) return null;
  return hote;
}

export type DomaineActif = { hostname: string; slug: string };

/**
 * Résolution d'hôte : si l'hôte de la requête est le domaine actif d'une
 * boutique, retourne le chemin interne à servir (réécriture), sinon null.
 * - `/` -> `/boutique/<slug>` (la vitrine)
 * - `/produit/<id>` -> `/boutique/<slug>/produit/<id>`
 * - tout le reste (panier, commandes, connexion, /boutique/…) passe tel
 *   quel : l'application complète reste utilisable sur le domaine propre.
 */
export function cheminPourDomaine(
  hostname: string,
  pathname: string,
  domaines: DomaineActif[],
): { slug: string; chemin: string } | null {
  const hote = hostname.toLowerCase().split(":")[0];
  const domaine = domaines.find((d) => d.hostname.toLowerCase() === hote);
  if (!domaine) return null;
  if (pathname === "/" || pathname === "") {
    return { slug: domaine.slug, chemin: `/boutique/${domaine.slug}` };
  }
  const produit = pathname.match(/^\/produit\/([^/]+)\/?$/);
  if (produit) {
    return {
      slug: domaine.slug,
      chemin: `/boutique/${domaine.slug}/produit/${produit[1]}`,
    };
  }
  return null;
}

/** Instructions DNS affichées au vendeur pour brancher son domaine. */
export function instructionsDns(hostname: string, token: string) {
  return [
    {
      type: "CNAME",
      nom: hostname,
      valeur: CIBLE_CNAME,
      explication:
        "Pointe votre domaine vers l'hébergement Envolia. Si votre registrar refuse un CNAME à la racine, utilisez le sous-domaine www et redirigez la racine vers www.",
    },
    {
      type: "TXT",
      nom: `_envolia.${hostname}`,
      valeur: token,
      explication:
        "Prouve que le domaine vous appartient. À conserver tant que le domaine est branché.",
    },
  ];
}
