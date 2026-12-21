import type { TypeBloc } from "@/lib/blocs";

/**
 * Icônes professionnelles Envolia — SVG vectoriel intégré (aucun emoji,
 * aucune image externe) : trait fin, coins arrondis, couleur héritée,
 * dans l'esprit des constructeurs de site du marché (Odoo, Shopify, Wix).
 */

type Props = { taille?: number; className?: string };

function Base({ taille = 20, className, children, rempli = false }: Props & { children: React.ReactNode; rempli?: boolean }) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill={rempli ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const IconeBanniere = (p: Props) => (
  <Base {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18" /><path d="M7 15h6" /><circle cx="6.5" cy="6.5" r="0.6" fill="currentColor" /></Base>
);
export const IconeProduits = (p: Props) => (
  <Base {...p}><path d="M5 8h14l-1.2 11a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" /><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10" /></Base>
);
export const IconeTexte = (p: Props) => (
  <Base {...p}><path d="M6 3h8l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" /><path d="M14 3v4h4" /><path d="M8.5 12h7M8.5 15.5h7M8.5 19h4.5" /></Base>
);
export const IconeImage = (p: Props) => (
  <Base {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.6" /><path d="m4 18 5.5-5.5 3 3L17 11l3 3.5" /></Base>
);
export const IconeAvantages = (p: Props) => (
  <Base {...p}><circle cx="12" cy="10" r="6" /><path d="m12 7 1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3L8.7 9.4 11 9.1 12 7Z" /><path d="m8.5 15-1.3 6 4.8-2.6L16.8 21l-1.3-6" /></Base>
);
export const IconeAppel = (p: Props) => (
  <Base {...p}><path d="M4 10v4a1 1 0 0 0 1 1h2l9 5V4L7 9H5a1 1 0 0 0-1 1Z" /><path d="M7 15v4a2 2 0 0 0 4 0v-2.5" /><path d="M19.5 9.5a4 4 0 0 1 0 5" /></Base>
);
export const IconeContact = (p: Props) => (
  <Base {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></Base>
);
export const IconeBureau = (p: Props) => (
  <Base {...p}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M9 20h6M12 16v4" /></Base>
);
export const IconeMobile = (p: Props) => (
  <Base {...p}><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M10.5 5h3" /></Base>
);
export const IconeCoeur = ({ rempli = false, ...p }: Props & { rempli?: boolean }) => (
  <Base {...p} rempli={rempli}><path d="M12 20.5S4 15.5 4 9.8A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8 3.8c0 5.7-8 10.7-8 10.7Z" /></Base>
);
export const IconeEtoile = ({ rempli = false, ...p }: Props & { rempli?: boolean }) => (
  <Base {...p} rempli={rempli}><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" /></Base>
);
export const IconeCoche = (p: Props) => (
  <Base {...p}><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5.5" /></Base>
);
export const IconePoignee = (p: Props) => (
  <Base {...p} rempli><circle cx="9" cy="6" r="1.3" stroke="none" /><circle cx="15" cy="6" r="1.3" stroke="none" /><circle cx="9" cy="12" r="1.3" stroke="none" /><circle cx="15" cy="12" r="1.3" stroke="none" /><circle cx="9" cy="18" r="1.3" stroke="none" /><circle cx="15" cy="18" r="1.3" stroke="none" /></Base>
);
export const IconeAnnuler = (p: Props) => (
  <Base {...p}><path d="M8 5 4 9l4 4" /><path d="M4 9h9a6 6 0 0 1 0 12h-3" /></Base>
);
export const IconeRefaire = (p: Props) => (
  <Base {...p}><path d="m16 5 4 4-4 4" /><path d="M20 9h-9a6 6 0 0 0 0 12h3" /></Base>
);
export const IconeAlignGauche = (p: Props) => (
  <Base {...p}><path d="M4 6h16M4 10h10M4 14h16M4 18h10" /></Base>
);
export const IconeAlignCentre = (p: Props) => (
  <Base {...p}><path d="M4 6h16M7 10h10M4 14h16M7 18h10" /></Base>
);
export const IconeAlignDroite = (p: Props) => (
  <Base {...p}><path d="M4 6h16M10 10h10M4 14h16M10 18h10" /></Base>
);
export const IconeFermer = (p: Props) => (
  <Base {...p}><path d="m6 6 12 12M18 6 6 18" /></Base>
);
export const IconeMonter = (p: Props) => (
  <Base {...p}><path d="m6 14 6-6 6 6" /></Base>
);
export const IconeDescendre = (p: Props) => (
  <Base {...p}><path d="m6 10 6 6 6-6" /></Base>
);

export function IconeBloc({ type, taille = 20 }: { type: TypeBloc; taille?: number }) {
  switch (type) {
    case "banniere": return <IconeBanniere taille={taille} />;
    case "produits": return <IconeProduits taille={taille} />;
    case "texte": return <IconeTexte taille={taille} />;
    case "image": return <IconeImage taille={taille} />;
    case "avantages": return <IconeAvantages taille={taille} />;
    case "appel": return <IconeAppel taille={taille} />;
    case "contact": return <IconeContact taille={taille} />;
  }
}

/**
 * Miniature filaire du bloc, comme les vignettes de blocs des constructeurs
 * concurrents : on voit la forme de la section avant de la déposer.
 */
export function MiniatureBloc({ type }: { type: TypeBloc }) {
  const fond = "#eef3fe";
  const trait = "#2f6fed";
  const gris = "#c3cede";
  const commun = { width: 72, height: 48, viewBox: "0 0 72 48", "aria-hidden": true as const, focusable: false as const };
  switch (type) {
    case "banniere":
      return (<svg {...commun}><rect width="72" height="48" rx="6" fill={trait} /><rect x="16" y="13" width="40" height="6" rx="3" fill="#fff" /><rect x="22" y="23" width="28" height="4" rx="2" fill="#ffffffb3" /><rect x="26" y="32" width="20" height="7" rx="3.5" fill="#fff" /></svg>);
    case "produits":
      return (<svg {...commun}><rect width="72" height="48" rx="6" fill={fond} />{[6, 27, 48].map((x) => (<g key={x}><rect x={x} y="8" width="18" height="20" rx="3" fill="#fff" stroke={gris} /><rect x={x + 3} y="32" width="12" height="3.5" rx="1.75" fill={gris} /><rect x={x + 3} y="38" width="8" height="3.5" rx="1.75" fill={trait} /></g>))}</svg>);
    case "texte":
      return (<svg {...commun}><rect width="72" height="48" rx="6" fill="#fff" stroke={gris} /><rect x="10" y="9" width="26" height="6" rx="3" fill={trait} />{[21, 28, 35].map((y, i) => (<rect key={y} x="10" y={y} width={i === 2 ? 34 : 52} height="4" rx="2" fill={gris} />))}</svg>);
    case "image":
      return (<svg {...commun}><rect width="72" height="48" rx="6" fill={fond} /><rect x="8" y="8" width="56" height="32" rx="4" fill="#fff" stroke={gris} /><circle cx="22" cy="18" r="4" fill={trait} opacity=".55" /><path d="M10 38 28 24l10 8 12-11 12 12v5H10Z" fill={trait} opacity=".8" /></svg>);
    case "avantages":
      return (<svg {...commun}><rect width="72" height="48" rx="6" fill={fond} />{[14, 36, 58].map((x) => (<g key={x}><circle cx={x} cy="17" r="7" fill="#fff" stroke={trait} strokeWidth="1.6" /><path d={`m${x - 3} 17 2.2 2.2L${x + 3.4} 14.6`} fill="none" stroke={trait} strokeWidth="1.8" strokeLinecap="round" /><rect x={x - 8} y="30" width="16" height="4" rx="2" fill={gris} /></g>))}</svg>);
    case "appel":
      return (<svg {...commun}><rect width="72" height="48" rx="6" fill={trait} /><rect x="8" y="14" width="32" height="6" rx="3" fill="#fff" /><rect x="8" y="24" width="24" height="4" rx="2" fill="#ffffffb3" /><rect x="46" y="17" width="19" height="13" rx="6.5" fill="#fff" /></svg>);
    case "contact":
      return (<svg {...commun}><rect width="72" height="48" rx="6" fill="#fff" stroke={gris} /><rect x="14" y="11" width="44" height="26" rx="4" fill={fond} stroke={trait} strokeWidth="1.6" /><path d="m16 14 20 13 20-13" fill="none" stroke={trait} strokeWidth="1.8" strokeLinecap="round" /></svg>);
  }
}

export const IconePanier = (p: Props) => (
  <Base {...p}><circle cx="9.5" cy="20" r="1.4" /><circle cx="17.5" cy="20" r="1.4" /><path d="M3 3.5h2.2l2.3 11.2a1.8 1.8 0 0 0 1.8 1.4h7.9a1.8 1.8 0 0 0 1.8-1.4L20.6 7H6" /></Base>
);
export const IconeBoutique = (p: Props) => (
  <Base {...p}><path d="M4 9.5 5.4 4h13.2L20 9.5a3.2 3.2 0 0 1-6.4 0 3.4 3.4 0 0 1-6.8 0A3.2 3.2 0 0 1 4 9.5Z" /><path d="M5.5 12.5V20h13v-7.5" /><path d="M9.5 20v-4.5h5V20" /></Base>
);
export const IconeGraphique = (p: Props) => (
  <Base {...p}><path d="M4 4v15a1 1 0 0 0 1 1h15" /><path d="m7.5 15 3.5-4 3 2.5L18.5 8" /><path d="M15 8h3.5v3.5" /></Base>
);
export const IconeEnvol = (p: Props) => (
  <Base {...p}><path d="M3 18c5 0 13-4.5 18-13-2 8-6.5 14-13 15l-5-2Z" /><path d="M3 18c3.5-.5 7-2.5 10-6" /></Base>
);

/**
 * Vignette d'un design préfait : mini page filaire aux couleurs du design
 * (bannière, grille produits, texte), comme les aperçus de thèmes Shopify.
 */
export function MiniatureDesign({ couleur }: { couleur: string }) {
  return (
    <svg width="100%" height="84" viewBox="0 0 160 84" preserveAspectRatio="none" aria-hidden="true" focusable="false" className="d-block w-100">
      <rect width="160" height="84" fill="#f4f7fd" />
      <rect width="160" height="30" fill={couleur} />
      <rect x="42" y="9" width="76" height="6" rx="3" fill="#ffffff" />
      <rect x="56" y="19" width="48" height="4" rx="2" fill="#ffffffb3" />
      {[10, 58, 106].map((x) => (
        <g key={x}>
          <rect x={x} y="38" width="44" height="26" rx="4" fill="#ffffff" stroke="#d7e0ef" />
          <rect x={x + 5} y="68" width="26" height="4" rx="2" fill="#c3cede" />
          <rect x={x + 5} y="75" width="16" height="4" rx="2" fill={couleur} />
        </g>
      ))}
    </svg>
  );
}

/** Bouclier coché : badge « SIRET vérifié » (confiance, sans emoji). */
export const IconeBouclierCoche = (p: Props) => (
  <Base {...p}><path d="M12 3 5 5.8v5.4c0 4.6 3 7.7 7 9.3 4-1.6 7-4.7 7-9.3V5.8L12 3Z" /><path d="m9 11.8 2.2 2.2 4-4.4" /></Base>
);

/** Ampoule : conseils vendeur du back-office. */
export const IconeAmpoule = (p: Props) => (
  <Base {...p}><path d="M9.5 18.5h5M10.5 21h3" /><path d="M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.2-1.3 2.2H9.7c-.2-1-.6-1.6-1.3-2.2A6 6 0 0 1 12 3Z" /></Base>
);

/** Import de catalogue (flèche vers une boîte). */
export const IconeImport = (p: Props) => (
  <Base {...p}><path d="M12 3v10" /><path d="m7.5 9 4.5 4.5L16.5 9" /><path d="M4 16.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-2.5" /></Base>
);

/** Loupe : recherche marketplace. */
export const IconeRecherche = (p: Props) => (
  <Base {...p}><circle cx="11" cy="11" r="7" /><path d="m20.5 20.5-4.6-4.6" /></Base>
);
/** Maison : accueil / flux. */
export const IconeAccueil = (p: Props) => (
  <Base {...p}><path d="m4 11 8-7 8 7" /><path d="M6 9.5V20h12V9.5" /><path d="M10 20v-5h4v5" /></Base>
);
/** Bulle : messages. */
export const IconeMessage = (p: Props) => (
  <Base {...p}><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9A1.5 1.5 0 0 1 18.5 16H9l-5 4v-14.5Z" /></Base>
);
/** Personne : profil. */
export const IconeProfil = (p: Props) => (
  <Base {...p}><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" /></Base>
);
/** Livre ouvert : aide / documentation. */
export const IconeAide = (p: Props) => (
  <Base {...p}><path d="M12 6c-1.8-1.6-4.2-2-8-2v14c3.8 0 6.2.4 8 2 1.8-1.6 4.2-2 8-2V4c-3.8 0-6.2.4-8 2Z" /><path d="M12 6v14" /></Base>
);
/** Lune : passer en mode sombre. */
export const IconeLune = (p: Props) => (
  <Base {...p}><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" /></Base>
);
/** Soleil : repasser en mode clair. */
export const IconeSoleil = (p: Props) => (
  <Base {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19" /></Base>
);

/** Short : lecture vidéo verticale, façon Reels/Shorts. */
export const IconeShort = (p: Props) => (
  <Base {...p}><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="m10.5 9 4.5 3-4.5 3Z" fill="currentColor" stroke="none" /></Base>
);
/** Haut-parleur avec ondes : son activé. */
export const IconeSon = (p: Props) => (
  <Base {...p}><path d="M4 10v4h3l5 4V6l-5 4H4Z" /><path d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10" /></Base>
);
/** Haut-parleur barré : son coupé. */
export const IconeSonCoupe = (p: Props) => (
  <Base {...p}><path d="M4 10v4h3l5 4V6l-5 4H4Z" /><path d="m16 10 5 5M21 10l-5 5" /></Base>
);
/** Œil : compteur de vues. */
export const IconeOeil = (p: Props) => (
  <Base {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></Base>
);

/** Grille : vue d'ensemble admin. */
export const IconeVueEnsemble = (p: Props) => (
  <Base {...p}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></Base>
);
/** Groupe : utilisateurs admin. */
export const IconeUtilisateurs = (p: Props) => (
  <Base {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.9-3.2 3.3-5 6.5-5s5.6 1.8 6.5 5" /><path d="M16 5.2a3.5 3.5 0 0 1 0 6M18.5 15.4c1.6.7 2.6 2.2 3 4.6" /></Base>
);
/** Reçu : commandes admin. */
export const IconeCommandes = (p: Props) => (
  <Base {...p}><path d="M6 3h12v18l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21Z" /><path d="M9 8h6M9 12h6" /></Base>
);
/** Engrenage : services admin. */
export const IconeServices = (p: Props) => (
  <Base {...p}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></Base>
);
/** Porte et flèche : demandes de sortie. */
export const IconeSortie = (p: Props) => (
  <Base {...p}><path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" /><path d="M3 12h11M10.5 7.5 15 12l-4.5 4.5" /></Base>
);
/** Historique : journal d'audit. */
export const IconeJournal = (p: Props) => (
  <Base {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5Z" /><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" /><path d="M8.5 8h7M8.5 12h5" /></Base>
);
/** Portefeuille : chiffre d'affaires. */
export const IconePortefeuille = (p: Props) => (
  <Base {...p}><path d="M4 7a2 2 0 0 1 2-2h12v3" /><path d="M4 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H6a2 2 0 0 1-2-2Z" /><circle cx="16.5" cy="14" r="1.1" fill="currentColor" stroke="none" /></Base>
);
