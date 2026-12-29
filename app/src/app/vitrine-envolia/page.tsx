import type { Metadata } from "next";
import Link from "next/link";
import {
  IconeBoutique,
  IconeBouclierCoche,
  IconeEnvol,
  IconeGraphique,
  IconeProduits,
} from "@/components/Icones";
import { tauxAffiches } from "@/lib/tarifs";
import {
  ETAPES_PARCOURS,
  PORTES_SORTIE,
  exempleCommission,
  formatEuros,
  formatPct,
} from "@/lib/tremplin";
import { sectionsVitrineOfficielle } from "@/lib/vitrine-officielle-db";
import { auth } from "@/lib/auth";
import { lienDevenirVendeur } from "@/lib/conversion-vendeur";

export const metadata: Metadata = {
  title: "Vitrine officielle Envolia — documentation vendeurs",
  description:
    "La première vitrine d'Envolia : vendre sur la plateforme, commission 8 % marketplace et 4 % en direct, trois portes de sortie, incubation et réponses aux vendeurs.",
  alternates: { canonical: "/vitrine-envolia" },
};

const ICONES_SECTIONS = [
  IconeBoutique,
  IconeGraphique,
  IconeEnvol,
  IconeProduits,
  IconeBouclierCoche,
];

/**
 * Vitrine officielle Envolia, toujours première du flux : elle porte
 * toute la documentation vendeur (pourcentages compris), pour que le
 * parcours client ne montre que les produits. Ce n'est pas une
 * boutique : rien n'est à vendre ici, chaque section ouvre la page
 * de documentation correspondante (/tremplin, /tarifs).
 */
export default async function VitrineOfficielle() {
  const session = await auth();
  const lienVendeur = lienDevenirVendeur(Boolean(session?.user));
  const sections = await sectionsVitrineOfficielle();
  const taux = tauxAffiches();
  const exemple = exempleCommission(taux);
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
    <main>
      {/* En-tête de vitrine, comme les vitrines vendeurs */}
      <section className="vitrine-officielle-entete">
        <div className="container py-4 py-md-5 d-flex flex-wrap align-items-center gap-3 gap-md-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="" width={84} height={84} className="rounded-4 bg-white" />
          <div className="flex-grow-1" style={{ minWidth: "16rem" }}>
            <h1 className="fw-bold text-white mb-1 d-flex flex-wrap align-items-center gap-2">
              Envolia
              <span className="badge rounded-pill bg-white text-primary fs-6 d-inline-flex align-items-center gap-1">
                <IconeBouclierCoche taille={16} /> Officiel
              </span>
            </h1>
            <p className="text-white-50 mb-0" style={{ maxWidth: "38rem" }}>
              La première vitrine du marché, celle de la plateforme. Rien
              n&apos;est à vendre ici : c&apos;est la documentation pour les
              vendeurs et futurs vendeurs, pour garder le flux client
              consacré aux produits.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Link href={lienVendeur} className="btn btn-light rounded-pill fw-semibold">
              Ouvrir ma vitrine
            </Link>
            <Link href="/" className="btn btn-outline-light rounded-pill">
              Retour au marché
            </Link>
          </div>
        </div>
      </section>

      <div className="container py-4 py-md-5" style={{ maxWidth: "62rem" }}>
        {/* Chiffres clés vendeur */}
        <div className="row g-3 mb-5 text-center">
          {[
            { valeur: formatPct(taux.marketplacePct), libelle: "commission marketplace" },
            { valeur: formatPct(taux.directPct), libelle: "commission ventes directes" },
            { valeur: "0 €", libelle: "abonnement et frais de fiche" },
            { valeur: "3", libelle: "portes de sortie, jamais enfermé" },
          ].map((chiffre) => (
            <div className="col-6 col-md-3" key={chiffre.libelle}>
              <div className="card h-100 border-0 shadow-sm rounded-4">
                <div className="card-body p-3">
                  <div className="fs-3 fw-bold text-primary">{chiffre.valeur}</div>
                  <div className="small text-body-secondary">{chiffre.libelle}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-body-secondary mb-5">
          Exemple concret, hors frais de port : sur une vente de{" "}
          {formatEuros(exemple.prixCents)}, vous gardez{" "}
          <strong>{formatEuros(exemple.marketplace.vendeurCents)}</strong> si le
          client vient de la marketplace,{" "}
          <strong>{formatEuros(exemple.directe.vendeurCents)}</strong> s&apos;il
          vient de votre lien, QR code ou domaine propre.
        </p>

        {/* Les sections de documentation, comme les produits d'une vitrine */}
        <h2 className="h4 fw-bold mb-3">La documentation, section par section</h2>
        <div className="row g-3 mb-5">
          {sections.map((section, index) => {
            const Icone = ICONES_SECTIONS[index % ICONES_SECTIONS.length];
            return (
              <div className="col-md-6" key={section.id}>
                <Link
                  href={section.href}
                  className="card h-100 border-0 shadow-sm rounded-4 text-decoration-none text-body"
                >
                  <div className="card-body p-4">
                    <span className="badge rounded-circle bg-primary-subtle text-primary p-2 d-inline-flex mb-2">
                      <Icone taille={24} />
                    </span>
                    <h3 className="h5 fw-bold">{section.titre}</h3>
                    <p className="text-body-secondary">{section.accroche}</p>
                    <span className="fw-semibold text-primary">{section.libelleLien}</span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>

        <h2 className="h4 fw-bold mb-3">Le parcours du vendeur</h2>
        <div className="d-grid gap-2 mb-5">
          {ETAPES_PARCOURS.map((etape, index) => (
            <Link
              key={etape.id}
              href={etape.href}
              className="d-flex gap-3 align-items-start text-decoration-none text-body border rounded-4 p-3 bg-body"
            >
              <span className="badge rounded-circle bg-primary p-2 d-inline-flex flex-shrink-0 fw-bold">
                {index + 1}
              </span>
              <span>
                <strong className="d-block">{etape.titre}</strong>
                <small className="text-body-secondary">{etape.texte}</small>
              </span>
            </Link>
          ))}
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

        <h2 className="h4 fw-bold mb-3" id="faq-vendeur">
          Questions fréquentes des vendeurs
        </h2>
        <div className="accordion mb-5" id="faq-vitrine">
          {faq.map((item, index) => (
            <div className="accordion-item" key={item.q}>
              <h3 className="accordion-header">
                <button
                  className={`accordion-button ${index === 0 ? "" : "collapsed"}`}
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target={`#faq-vendeur-${index}`}
                  aria-expanded={index === 0}
                  aria-controls={`faq-vendeur-${index}`}
                >
                  {item.q}
                </button>
              </h3>
              <div
                id={`faq-vendeur-${index}`}
                className={`accordion-collapse collapse ${index === 0 ? "show" : ""}`}
                data-bs-parent="#faq-vitrine"
              >
                <div className="accordion-body text-body-secondary">{item.r}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Link href={lienVendeur} className="btn btn-primary rounded-pill">
            Ouvrir ma vitrine
          </Link>
          <Link href="/tarifs" className="btn btn-outline-primary rounded-pill">
            Simuler ma commission
          </Link>
          <Link href="/" className="btn btn-outline-secondary rounded-pill">
            Retour au marché
          </Link>
        </div>
      </div>
    </main>
  );
}
