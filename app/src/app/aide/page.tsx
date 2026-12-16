import type { Metadata } from "next";
import Link from "next/link";
import {
  IconeBoutique,
  IconeEnvol,
  IconeGraphique,
  IconeProduits,
} from "@/components/Icones";
import { tauxAffiches } from "@/lib/tarifs";
import { ETAPES_PARCOURS, PORTES_SORTIE, formatPct } from "@/lib/tremplin";

export const metadata: Metadata = {
  title: "Découvrir et aide — Envolia",
  description:
    "Comment fonctionne Envolia : le tremplin, les tarifs, les trois portes de sortie, l'incubation et les réponses aux questions fréquentes.",
  alternates: { canonical: "/aide" },
};

const ICONES_ETAPES = [IconeProduits, IconeBoutique, IconeGraphique, IconeEnvol];

/**
 * Espace documentation, séparé du parcours d'achat : le flux client
 * reste épuré, tout l'explicatif vit ici (et dans /tremplin, /tarifs).
 */
export default function Aide() {
  const taux = tauxAffiches();
  const faq = [
    {
      q: "Combien coûte Envolia ?",
      r: `Aucun abonnement, aucun frais de fiche. Une commission seule : ${formatPct(taux.marketplacePct)} quand le client vient de la marketplace, ${formatPct(taux.directPct)} quand il vient de votre lien, QR code ou domaine propre. Jamais sur les frais de port, calculée après remise.`,
    },
    {
      q: "Puis-je partir avec mes données ?",
      r: "Oui, c'est la promesse « jamais enfermé » : boutique autonome sur votre domaine, duplicata (vitrine Envolia + clone chez vous), ou export vers Shopify/WooCommerce. Les exports JSON et CSV sont disponibles dans votre tableau de bord.",
    },
    {
      q: "Comment passer de client à vendeur ?",
      r: "Avec le même compte, en un clic : nom de boutique et SIRET suffisent. Vos favoris, commandes et messages sont conservés.",
    },
    {
      q: "Les paiements sont-ils réels ?",
      r: "Pas encore : la phase pilote fonctionne en simulation, aucun argent réel ne circule. C'est indiqué sur les pages concernées.",
    },
    {
      q: "Qu'est-ce que l'incubation ?",
      r: "À terme, un financement pour les vendeurs qui ont fait leurs preuves, remboursé en pourcentage du chiffre d'affaires. Aujourd'hui, seul un simulateur en lecture seule existe dans le tableau de bord vendeur : ni offre de crédit, ni promesse.",
    },
  ];
  return (
    <main className="container py-4 py-md-5" style={{ maxWidth: "56rem" }}>
      <h1 className="fw-bold mb-1">Découvrir Envolia</h1>
      <p className="text-body-secondary mb-4">
        Tout l&apos;explicatif est ici, pour garder le marché épuré.
      </p>

      <div className="row g-3 mb-5">
        {[
          { href: "/tremplin", titre: "Le tremplin", texte: "Le parcours complet : découvrir, vendre, grandir, partir libre." },
          { href: "/tarifs", titre: "Tarifs", texte: `${formatPct(taux.marketplacePct)} marketplace, ${formatPct(taux.directPct)} en direct, 0 € d'abonnement. Simulateur inclus.` },
          { href: "/tremplin#portes", titre: "Les trois portes", texte: "Gestion décentralisée, duplicata, ou export : jamais enfermé." },
          { href: "/tremplin#incubation", titre: "L'incubation", texte: "Le simulateur de financement et ses garde-fous, en toute honnêteté." },
        ].map((carte) => (
          <div className="col-md-6" key={carte.href + carte.titre}>
            <Link href={carte.href} className="card h-100 border-0 shadow-sm rounded-4 text-decoration-none text-body">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold">{carte.titre}</h2>
                <p className="text-body-secondary mb-0">{carte.texte}</p>
              </div>
            </Link>
          </div>
        ))}
      </div>

      <h2 className="h4 fw-bold mb-3">Comment ça marche</h2>
      <div className="d-grid gap-2 mb-5">
        {ETAPES_PARCOURS.map((etape, index) => {
          const Icone = ICONES_ETAPES[index];
          return (
            <Link
              key={etape.id}
              href={etape.href}
              className="d-flex gap-3 align-items-start text-decoration-none text-body border rounded-4 p-3 bg-body"
            >
              <span className="badge rounded-circle bg-primary-subtle text-primary p-2 d-inline-flex flex-shrink-0">
                <Icone taille={22} />
              </span>
              <span>
                <strong className="d-block">{index + 1}. {etape.titre}</strong>
                <small className="text-body-secondary">{etape.texte}</small>
              </span>
            </Link>
          );
        })}
      </div>

      <h2 className="h4 fw-bold mb-3">Les trois portes de sortie</h2>
      <div className="row g-3 mb-5">
        {PORTES_SORTIE.map((porte, index) => (
          <div className="col-md-4" key={porte.id}>
            <div className="card h-100 border-0 shadow-sm rounded-4">
              <div className="card-body p-3">
                <h3 className="h6 fw-bold">{index + 1}. {porte.titre}</h3>
                <p className="small text-body-secondary mb-0">{porte.accroche}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="h4 fw-bold mb-3">Questions fréquentes</h2>
      <div className="accordion mb-5" id="faq-aide">
        {faq.map((item, index) => (
          <div className="accordion-item" key={item.q}>
            <h3 className="accordion-header">
              <button
                className={`accordion-button ${index === 0 ? "" : "collapsed"}`}
                type="button"
                data-bs-toggle="collapse"
                data-bs-target={`#faq-${index}`}
                aria-expanded={index === 0}
                aria-controls={`faq-${index}`}
              >
                {item.q}
              </button>
            </h3>
            <div
              id={`faq-${index}`}
              className={`accordion-collapse collapse ${index === 0 ? "show" : ""}`}
              data-bs-parent="#faq-aide"
            >
              <div className="accordion-body text-body-secondary">{item.r}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="d-flex flex-wrap gap-2">
        <Link href="/" className="btn btn-primary rounded-pill">Retour au marché</Link>
        <Link href="/inscription" className="btn btn-outline-primary rounded-pill">Devenir vendeur</Link>
      </div>
    </main>
  );
}
