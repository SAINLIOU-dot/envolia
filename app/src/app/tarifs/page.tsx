import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { lienDevenirVendeur } from "@/lib/conversion-vendeur";
import SimulateurTarifs from "@/components/SimulateurTarifs";
import {
  IconeAmpoule,
  IconeBanniere,
  IconeBoutique,
  IconeCoche,
  IconeCoeur,
  IconeEnvol,
  IconeGraphique,
  IconeImport,
  IconePanier,
} from "@/components/Icones";
import { tauxAffiches } from "@/lib/tarifs";

export const metadata: Metadata = {
  title: "Tarifs — Envolia",
  description:
    "Tarifs Envolia pour artisans et créateurs : commission unique tout compris, 0 € d'abonnement, 0 € par fiche, jamais de commission sur les frais de port. Simulateur de commission et comparaison Etsy / Amazon Handmade.",
  alternates: { canonical: "/tarifs" },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Envolia",
    title: "Tarifs — Envolia",
    description:
      "Une commission unique, tout compris. 0 € d'abonnement, 0 € par fiche, jamais sur les frais de port. Simulez ce que vous touchez par vente.",
    images: ["/icon.png"],
  },
};

// Le taux affiché dépend de l'environnement (COMMISSION_PCT) : lecture à
// chaque requête, jamais figée au build.
export const dynamic = "force-dynamic";

function formatPct(pct: number): string {
  return `${pct.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} %`;
}

const INCLUS = [
  {
    icone: IconeBoutique,
    titre: "Marketplace",
    texte:
      "Vos produits les plus vendus mis en avant, recherche, catégories : les clients découvrent votre vitrine en un clic.",
  },
  {
    icone: IconeBanniere,
    titre: "Vitrine à construire",
    texte:
      "Glisser-déposer façon Odoo, designs préfaits et assistant de composition à partir de votre description.",
  },
  {
    icone: IconePanier,
    titre: "Paiements et commandes",
    texte:
      "Panier par boutique, codes promo, frais de port et franco, suivi d'expédition, statuts de commande.",
  },
  {
    icone: IconeCoeur,
    titre: "Avis, favoris, messagerie",
    texte:
      "Appréciations réelles des clients, favoris et échanges directs client-vendeur, en lecture seule côté client.",
  },
  {
    icone: IconeGraphique,
    titre: "Statistiques",
    texte:
      "Chiffre d'affaires, panier moyen, produits publiés et commandes récentes, calculés sur vos vraies ventes.",
  },
  {
    icone: IconeAmpoule,
    titre: "Conseils vendeur",
    texte:
      "Des actions concrètes calculées sur vos données : photo manquante, stock faible, brouillon oublié…",
  },
  {
    icone: IconeImport,
    titre: "Import et export",
    texte:
      "Import CSV ou depuis Etsy, export JSON/CSV et aux formats Shopify et WooCommerce quand vous le souhaitez.",
  },
  {
    icone: IconeEnvol,
    titre: "Trois options de sortie",
    texte:
      "Boutique autonome sur votre domaine, duplicata, ou délocalisation complète. Jamais enfermé, dès le premier jour.",
  },
];

const FAQ = [
  {
    question: "Quand suis-je payé ?",
    reponse:
      "Pendant la phase pilote, les paiements fonctionnent en mode simulation : aucun argent réel ne circule et aucune commission n'est prélevée. À l'ouverture des paiements, le versement se fera via notre prestataire de paiement (Stripe Connect, France), déduction faite de la commission affichée sur cette page, confirmée avant l'ouverture.",
  },
  {
    question: "La commission porte-t-elle sur les frais de port ?",
    reponse:
      "Jamais. Les frais de port remboursent votre expédition, ce n'est pas votre chiffre d'affaires : la commission se calcule uniquement sur le prix des produits.",
  },
  {
    question: "Et si je fais un code promo ?",
    reponse:
      "La commission se calcule après la remise : si vous offrez 10 % à vos clients, la commission porte sur le montant réellement encaissé sur les produits, pas sur le prix barré.",
  },
  {
    question: "Y a-t-il un abonnement ou des frais de fiche ?",
    reponse:
      "Non : 0 € d'abonnement et 0 € par fiche produit, quel que soit le nombre de produits. Envolia ne gagne de l'argent que lorsque vous vendez.",
  },
  {
    question: "Puis-je partir quand je veux ?",
    reponse:
      "Oui, c'est la promesse centrale d'Envolia. Trois sorties : boutique autonome sur votre propre domaine, duplicata (vitrine Envolia + clone chez vous, commission réduite sur vos ventes directes), ou délocalisation avec export complet de vos données, y compris aux formats Shopify et WooCommerce.",
  },
];

export default async function PageTarifs() {
  const session = await auth();
  const lienVendeur = lienDevenirVendeur(Boolean(session?.user));
  const taux = tauxAffiches();

  return (
    <main>
      <section className="hero-envolia text-white">
        <div className="container py-5">
          <span className="badge text-bg-light text-primary mb-3">
            {taux.enVigueur
              ? "Tarification en vigueur"
              : "Tarification décidée"}
          </span>
          <h1 className="display-6 fw-bold">
            Une commission unique, tout compris. C&apos;est tout.
          </h1>
          <p className="lead mb-0" style={{ maxWidth: "44rem" }}>
            {formatPct(taux.marketplacePct)} sur les ventes marketplace,{" "}
            {formatPct(taux.directPct)} sur les ventes directes (votre domaine
            propre ou votre lien de partage). 0 € d&apos;abonnement, 0 € par
            fiche, pas de publicité forcée.
          </p>
        </div>
      </section>

      <section className="container py-5">
        {!taux.enVigueur && (
          <div className="alert alert-info" role="note">
            <strong>En toute transparence :</strong> la grille ci-dessous a
            été décidée en décembre 2026, à l&apos;issue de notre étude de
            marché. Pendant la phase pilote, les paiements fonctionnent en
            simulation : aucun argent réel ne circule et aucun prélèvement
            n&apos;a lieu pour l&apos;instant.
          </div>
        )}
        {taux.enVigueur && (
          <div className="alert alert-success" role="note">
            Les taux ci-dessous sont les taux en vigueur de la plateforme.
          </div>
        )}

        <div className="row g-4 mb-5">
          <div className="col-md-6">
            <div className="card border-primary shadow-sm h-100">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold">Ventes marketplace</h2>
                <p className="display-5 fw-bold text-primary mb-2">
                  {formatPct(taux.marketplacePct)}
                  <span className="fs-6 fw-normal text-body-secondary">
                    {" "}
                    tout compris
                  </span>
                </p>
                <ul className="list-unstyled d-grid gap-2 mb-0">
                  {[
                    "Client amené par la marketplace Envolia",
                    "Paiement inclus, aucun frais en plus",
                    "Jamais sur les frais de port",
                    "Calculée après remise promo",
                  ].map((ligne) => (
                    <li key={ligne} className="d-flex gap-2">
                      <IconeCoche taille={20} className="text-primary flex-shrink-0" />
                      <span>{ligne}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <div className="col-md-6">
            <div className="card shadow-sm h-100">
              <div className="card-body p-4">
                <h2 className="h5 fw-bold">Ventes directes</h2>
                <p className="display-5 fw-bold text-primary mb-2">
                  {formatPct(taux.directPct)}
                  <span className="fs-6 fw-normal text-body-secondary">
                    {" "}
                    tout compris
                  </span>
                </p>
                <ul className="list-unstyled d-grid gap-2 mb-0">
                  {[
                    "Client venu par votre domaine propre ou votre lien de partage",
                    "Vous avez amené le client : commission réduite",
                    "Jamais sur les frais de port",
                    "Calculée après remise promo",
                  ].map((ligne) => (
                    <li key={ligne} className="d-flex gap-2">
                      <IconeCoche taille={20} className="text-primary flex-shrink-0" />
                      <span>{ligne}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <div className="col-12">
            <div className="d-flex flex-wrap gap-2">
              <span className="badge rounded-pill text-bg-light border px-3 py-2">
                0 € d&apos;abonnement
              </span>
              <span className="badge rounded-pill text-bg-light border px-3 py-2">
                0 € par fiche produit
              </span>
              <span className="badge rounded-pill text-bg-light border px-3 py-2">
                Aucun frais de mise en vente
              </span>
              <span className="badge rounded-pill text-bg-light border px-3 py-2">
                Vous ne payez que quand vous vendez
              </span>
            </div>
          </div>
        </div>

        <h2 className="h3 fw-bold">Simulez ce que vous touchez</h2>
        <p className="text-body-secondary" style={{ maxWidth: "46rem" }}>
          Déplacez les curseurs : prix de vente, nombre de commandes, source du
          client et taux testés. La comparaison avec Etsy et Amazon Handmade se
          fait sur le même panier, frais de port exclus.
        </p>
        <div className="card shadow-sm mb-5">
          <div className="card-body p-4">
            <SimulateurTarifs
              tauxMarketplaceInitialPct={taux.marketplacePct}
              tauxDirectInitialPct={taux.directPct}
            />
          </div>
        </div>

        <h2 className="h3 fw-bold">Ce qui est inclus</h2>
        <p className="text-body-secondary">
          Tout est inclus dans la commission, sans option payante.
        </p>
        <div className="row g-4 mb-5">
          {INCLUS.map((item) => (
            <div key={item.titre} className="col-sm-6 col-lg-3">
              <div className="card h-100 border-0 shadow-sm">
                <div className="card-body">
                  <span className="text-primary d-inline-block mb-2">
                    <item.icone taille={28} />
                  </span>
                  <h3 className="h6 fw-bold">{item.titre}</h3>
                  <p className="small text-body-secondary mb-0">{item.texte}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <h2 className="h3 fw-bold">Questions fréquentes</h2>
        <div className="accordion mb-5" id="faq-tarifs">
          {FAQ.map((item, index) => (
            <div key={item.question} className="accordion-item">
              <h3 className="accordion-header">
                <button
                  className={`accordion-button ${index === 0 ? "" : "collapsed"}`}
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target={`#faq-tarifs-${index}`}
                  aria-expanded={index === 0}
                  aria-controls={`faq-tarifs-${index}`}
                >
                  {item.question}
                </button>
              </h3>
              <div
                id={`faq-tarifs-${index}`}
                className={`accordion-collapse collapse ${index === 0 ? "show" : ""}`}
                data-bs-parent="#faq-tarifs"
              >
                <div className="accordion-body">{item.reponse}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="bandeau-confiance rounded-4 p-4 p-md-5 text-center">
          <h2 className="h4 fw-bold">Prêt à lancer votre vitrine ?</h2>
          <p className="text-body-secondary">
            Ouvrez votre boutique gratuitement pendant la phase pilote, sans
            engagement et sans être enfermé.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-2">
            <Link href={lienVendeur} className="btn btn-primary btn-lg">
              Devenir vendeur
            </Link>
            <Link href="/tremplin" className="btn btn-outline-primary btn-lg">
              Découvrir le tremplin et les trois sorties
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
