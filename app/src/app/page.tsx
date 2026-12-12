import Link from "next/link";
import CarteProduit from "@/components/CarteProduit";
import { auth } from "@/lib/auth";
import { produitsMarketplace } from "@/lib/catalogue";
import { SEUILS_FINANCEMENT } from "@/lib/financement";
import { favorisIds, produitsPlusVendus } from "@/lib/interactions";
import {
  IconeBoutique,
  IconeCoche,
  IconeEnvol,
  IconeGraphique,
  IconeProduits,
} from "@/components/Icones";
import { urlSite } from "@/lib/seo";
import { tauxAffiches } from "@/lib/tarifs";
import {
  ETAPES_PARCOURS,
  PORTES_SORTIE,
  exempleCommission,
  formatEuros,
  formatPct,
} from "@/lib/tremplin";

// Cartes réelles depuis la base : jamais rendues au build.
export const dynamic = "force-dynamic";

const ICONES_ETAPES = [IconeProduits, IconeBoutique, IconeGraphique, IconeEnvol];

/**
 * Comparaison sobre et factuelle, sans nommer de concurrent : ce que
 * chaque modèle fait en général, et ce qu'Envolia combine.
 */
const COMPARAISON: { critere: string; marketplace: string; constructeur: string; envolia: string }[] = [
  {
    critere: "Être découvert par des clients",
    marketplace: "Oui, c'est sa force",
    constructeur: "Non : le trafic est à construire seul",
    envolia: "Oui : « Les plus vendues », recherche, fiches",
  },
  {
    critere: "Votre propre vitrine",
    marketplace: "Une page dans la plateforme, peu personnalisable",
    constructeur: "Oui, entièrement à votre image",
    envolia: "Oui : building glisser-déposer et designs, dans la marketplace",
  },
  {
    critere: "Coût",
    marketplace: "Commission, parfois abonnement, fiches et publicité en plus",
    constructeur: "Abonnement mensuel, même sans vente",
    envolia: "Commission seule, 0 € d'abonnement, 0 € par fiche",
  },
  {
    critere: "Vos clients directs",
    marketplace: "Souvent commissionnés comme les autres",
    constructeur: "100 % chez vous, mais sans aide pour les trouver",
    envolia: "Taux réduit quand le client vient de vous (partage, QR, domaine)",
  },
  {
    critere: "Partir avec vos données",
    marketplace: "Rarement prévu : avis et clientèle restent",
    constructeur: "Possible, mais vous étiez seul depuis le début",
    envolia: "Trois portes dès le premier jour, exports réels",
  },
];

export default async function Accueil({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const session = await auth();
  const connecte = Boolean(session?.user?.id);
  const lienVendeur = connecte ? "/dashboard/devenir-vendeur" : "/inscription";
  const taux = tauxAffiches();
  const exemple = exempleCommission(taux);
  const seuils = SEUILS_FINANCEMENT;
  let produits: Awaited<ReturnType<typeof produitsMarketplace>> = [];
  let plusVendues: Awaited<ReturnType<typeof produitsPlusVendus>> = [];
  let favoris = new Set<string>();
  try {
    [produits, plusVendues, favoris] = await Promise.all([
      produitsMarketplace(q),
      produitsPlusVendus(8),
      favorisIds(session?.user?.id),
    ]);
  } catch {
    produits = []; // base non joignable : état vide propre plutôt qu'une erreur
    plusVendues = [];
  }
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Envolia",
        url: urlSite(),
        logo: `${urlSite()}/icon.png`,
        description:
          "SaaS tremplin pour artisans et créateurs : marketplace, vitrines constructibles et trois options de sortie.",
      },
      {
        "@type": "WebSite",
        name: "Envolia",
        url: urlSite(),
        inLanguage: "fr-FR",
      },
    ],
  };
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="hero-envolia">
        <div className="container py-5">
          <div className="row align-items-center py-lg-5 g-5">
            <div className="col-lg-7">
              <span className="badge bg-white text-primary mb-3 shadow-sm">
                SaaS tremplin pour artisans et créateurs
              </span>
              <h1 className="display-4 fw-bold lh-sm">
                Lancez votre vitrine, puis envolez-vous.
              </h1>
              <p className="lead mt-3">
                Ni marketplace qui enferme, ni constructeur sans trafic :
                découvrez par les plus vendues, basculez vendeur en 1 clic sur
                le même compte, vendez avec une commission seule — et quand
                vous voulez partir, trois portes vous sont ouvertes, avec vos
                données.
              </p>
              <div className="d-flex flex-wrap gap-2 mt-4">
                {[
                  `${formatPct(taux.marketplacePct)} marketplace`,
                  `${formatPct(taux.directPct)} si vous amenez le client`,
                  "0 € d'abonnement · 0 € par fiche",
                  "3 portes de sortie",
                  "1 compte client → vendeur",
                ].map((chip) => (
                  <span
                    key={chip}
                    className="badge rounded-pill bg-white text-primary px-3 py-2 shadow-sm"
                  >
                    {chip}
                  </span>
                ))}
              </div>
              <div className="d-grid gap-2 d-sm-flex mt-4">
                <Link href={lienVendeur} className="btn btn-light btn-lg px-4 text-primary">
                  Devenir vendeur
                </Link>
                <a href="#decouvrir" className="btn btn-outline-light btn-lg px-4">
                  Découvrir les vitrines
                </a>
                <Link href="/tremplin" className="btn btn-link btn-lg text-white px-2">
                  Comprendre le tremplin
                </Link>
              </div>
              <p className="small mt-3 mb-0" style={{ color: "rgba(255,255,255,0.82)" }}>
                Phase pilote : les paiements fonctionnent en simulation, aucun
                argent réel ne circule pour l&apos;instant.
              </p>
            </div>
            <div className="col-lg-5">
              <div className="card shadow-lg border-0 rounded-4">
                <div className="card-body p-4">
                  <h2 className="h5 card-title fw-bold mb-3">Votre parcours sur Envolia</h2>
                  <div className="d-grid gap-2">
                    {ETAPES_PARCOURS.map((etape, index) => {
                      const Icone = ICONES_ETAPES[index];
                      return (
                        <Link
                          key={etape.id}
                          href={etape.href}
                          className="d-flex gap-3 align-items-start text-decoration-none text-body rounded-3 p-2"
                        >
                          <span className="badge rounded-circle bg-primary-subtle text-primary p-2 d-inline-flex flex-shrink-0">
                            <Icone taille={22} />
                          </span>
                          <span>
                            <strong className="d-block">
                              {index + 1}. {etape.titre}
                            </strong>
                            <small className="text-body-secondary">{etape.texte}</small>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section id="plus-vendues" className="py-5 pb-0">
        <div className="container">
          <h2 className="fw-bold mb-1">Les plus vendues</h2>
          <p className="text-body-secondary mb-4">
            Le classement des marchandises les plus achetées sur Envolia.
            Un clic ouvre la fiche, puis tout le marché du vendeur.
          </p>
          {plusVendues.length === 0 ? (
            <div className="card border-0 bg-body-tertiary">
              <div className="card-body p-4 text-center text-body-secondary">
                Aucune vente pour l&apos;instant : le classement apparaîtra dès
                les premières commandes.
              </div>
            </div>
          ) : (
            <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-4">
              {plusVendues.map(({ produit, quantiteVendue }) => (
                <div className="col" key={produit.id}>
                  <CarteProduit
                    produit={produit}
                    quantiteVendue={quantiteVendue}
                    estFavori={favoris.has(produit.id)}
                    connecte={connecte}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="decouvrir" className="py-5">
        <div className="container">
          <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
              <h2 className="fw-bold mb-1">Découvrir les vitrines</h2>
              <p className="text-body-secondary mb-0">
                Un clic sur une carte ouvre la fiche du produit, puis la boutique du vendeur.
              </p>
            </div>
            <form className="d-flex" role="search" action="/#decouvrir" style={{ maxWidth: "22rem", width: "100%" }}>
              <input
                className="form-control me-2"
                type="search"
                name="q"
                defaultValue={q ?? ""}
                placeholder="Rechercher un produit, une boutique…"
                aria-label="Rechercher un produit ou une boutique"
              />
              <button className="btn btn-outline-primary" type="submit">Chercher</button>
            </form>
          </div>
          {produits.length === 0 ? (
            <div className="card border-0 bg-body-tertiary">
              <div className="card-body p-4 text-center">
                <p className="text-body-secondary mb-3">
                  {q
                    ? `Aucun produit ne correspond à « ${q} ».`
                    : "Aucun produit publié pour l'instant — les premières vitrines artisanat arrivent."}
                </p>
                <Link href="/inscription" className="btn btn-primary">
                  Ouvrir ma vitrine
                </Link>
              </div>
            </div>
          ) : (
            <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-4">
              {produits.map((p) => (
                <div className="col" key={p.id}>
                  <CarteProduit
                    produit={p}
                    estFavori={favoris.has(p.id)}
                    connecte={connecte}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="commission" className="py-5 bg-body-tertiary">
        <div className="container">
          <div className="row g-4 align-items-center">
            <div className="col-lg-6">
              <h2 className="fw-bold">
                Une commission seule. Et elle baisse quand le client vient de vous.
              </h2>
              <p className="text-body-secondary">
                {formatPct(taux.marketplacePct)} quand Envolia vous amène le
                client via la marketplace, {formatPct(taux.directPct)} quand
                il vient de votre lien de partage, de votre QR code ou de
                votre domaine propre. 0 € d&apos;abonnement, 0 € par fiche,
                jamais de commission sur les frais de port, et le calcul se
                fait après remise. La source de chaque commande est tracée :
                c&apos;est elle qui décide du taux, en toute transparence.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Link href="/tarifs" className="btn btn-primary">
                  Simuler avec vos prix
                </Link>
                <Link href="/tremplin#commission" className="btn btn-outline-primary">
                  Comment ça marche
                </Link>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="card border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <h3 className="h5 fw-bold">
                    Sur une vente de {formatEuros(exemple.prixCents)}, hors port
                  </h3>
                  <div className="row g-3 text-center mt-1">
                    <div className="col-6">
                      <div className="border rounded-4 p-3 h-100">
                        <div className="small text-body-secondary">
                          Client marketplace ({formatPct(exemple.marketplace.tauxPct)})
                        </div>
                        <div className="fs-4 fw-bold">
                          {formatEuros(exemple.marketplace.vendeurCents)}
                        </div>
                        <small className="text-body-secondary">
                          pour vous · commission{" "}
                          {formatEuros(exemple.marketplace.commissionCents)}
                        </small>
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="border border-primary rounded-4 p-3 h-100">
                        <div className="small text-body-secondary">
                          Votre client direct ({formatPct(exemple.directe.tauxPct)})
                        </div>
                        <div className="fs-4 fw-bold text-primary">
                          {formatEuros(exemple.directe.vendeurCents)}
                        </div>
                        <small className="text-body-secondary">
                          pour vous · commission{" "}
                          {formatEuros(exemple.directe.commissionCents)}
                        </small>
                      </div>
                    </div>
                  </div>
                  {exemple.gainDirectCents > 0 && (
                    <p className="mb-0 mt-3 text-center">
                      Amener votre propre client vous fait garder{" "}
                      <strong>{formatEuros(exemple.gainDirectCents)} de plus</strong>{" "}
                      sur cette vente : votre audience est récompensée, pas
                      taxée au même taux.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="vendeur" className="py-5">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: "42rem" }}>
            <h2 className="fw-bold">De client à vendeur, sans changer de compte</h2>
            <p className="text-body-secondary">
              Vous achetez, vous mettez en favoris, vous écrivez aux vendeurs —
              puis un clic transforme votre compte en boutique. Tout est
              conservé : favoris, commandes, messages. Il suffit du nom de
              votre boutique et de votre SIRET.
            </p>
          </div>
          <div className="row g-4">
            {[
              {
                icone: <IconeProduits taille={26} />,
                titre: "Enregistrez vos marchandises",
                texte:
                  "Catalogue, photos, prix et stocks — ou import CSV / Etsy en brouillon, à relire avant publication. Badge « SIRET vérifié » pour rassurer vos clients.",
              },
              {
                icone: <IconeBoutique taille={26} />,
                titre: "Personnalisez votre vitrine",
                texte:
                  "Building en glisser-déposer, designs préfaits et assistant de composition : votre page, dans la marketplace, sans coder.",
              },
              {
                icone: <IconeGraphique taille={26} />,
                titre: "Pilotez votre croissance",
                texte:
                  "Statistiques et conseils calculés sur vos ventes réelles, messages clients, partage et QR code pour amener vos propres clients au taux direct.",
              },
            ].map((e) => (
              <div className="col-md-4" key={e.titre}>
                <div className="card h-100 border-0 shadow-sm rounded-4">
                  <div className="card-body p-4">
                    <span className="badge rounded-circle bg-primary-subtle text-primary p-3 d-inline-flex mb-3">{e.icone}</span>
                    <h3 className="h5 fw-bold">{e.titre}</h3>
                    <p className="text-body-secondary mb-0">{e.texte}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="d-flex flex-wrap justify-content-center gap-2 mt-5">
            <Link href={lienVendeur} className="btn btn-primary btn-lg px-5">
              Créer ma vitrine
            </Link>
            <Link href="/tremplin" className="btn btn-outline-primary btn-lg px-4">
              Le parcours complet
            </Link>
          </div>
        </div>
      </section>

      <section className="py-5 bg-body-tertiary">
        <div className="container">
          <div className="text-center mx-auto mb-4" style={{ maxWidth: "42rem" }}>
            <h2 className="fw-bold">
              Ni marketplace qui enferme, ni constructeur sans trafic
            </h2>
            <p className="text-body-secondary">
              En général, il faut choisir entre être découvert chez les autres
              ou être libre mais invisible. Envolia combine les deux, puis
              vous laisse partir.
            </p>
          </div>
          <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Critère</th>
                    <th scope="col">Marketplace classique</th>
                    <th scope="col">Constructeur de site seul</th>
                    <th scope="col" className="text-primary">Envolia, le tremplin</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARAISON.map((ligne) => (
                    <tr key={ligne.critere}>
                      <th scope="row">{ligne.critere}</th>
                      <td className="text-body-secondary">{ligne.marketplace}</td>
                      <td className="text-body-secondary">{ligne.constructeur}</td>
                      <td className="fw-medium">{ligne.envolia}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section id="incubation" className="py-5">
        <div className="container">
          <div className="row g-4 align-items-center">
            <div className="col-lg-7">
              <h2 className="fw-bold">Et si vos ventes finançaient votre envol ?</h2>
              <p className="text-body-secondary">
                À terme, Envolia veut incuber les vendeurs qui ont fait leurs
                preuves : micro-avances de {formatEuros(seuils.avanceMinCents)}{" "}
                à {formatEuros(seuils.avanceMaxCents)}, remboursées en
                pourcentage du chiffre d&apos;affaires et plafonnées à{" "}
                {seuils.capMultiplicateur.toLocaleString("fr-FR")}×, financées
                uniquement par les commissions déjà encaissées, après une
                période de validation.
              </p>
              <p className="text-body-secondary">
                Aujourd&apos;hui, en toute honnêteté, seul le{" "}
                <strong>simulateur en lecture seule</strong> existe dans le
                tableau de bord vendeur : score transparent (ancienneté, CA,
                régularité, note), montant indicatif, aucun engagement. Ce
                n&apos;est ni une offre de crédit, ni une promesse.
              </p>
              <Link href="/tremplin#incubation" className="btn btn-outline-primary">
                Les garde-fous de l&apos;incubation
              </Link>
            </div>
            <div className="col-lg-5">
              <div className="card border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <h3 className="h5 fw-bold">Ce que le simulateur montre</h3>
                  <ul className="list-unstyled d-grid gap-2 mb-0">
                    {[
                      "Votre score d'éligibilité, critère par critère",
                      "Le montant indicatif que vos ventes pourraient porter",
                      "Le remboursement mensuel en % de votre CA, plafonné",
                      "Les conseils concrets pour améliorer chaque critère",
                    ].map((ligne) => (
                      <li key={ligne} className="d-flex gap-2">
                        <IconeCoche taille={20} className="text-primary flex-shrink-0 mt-1" />
                        <span>{ligne}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="sorties" className="py-5 bandeau-confiance">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: "42rem" }}>
            <h2 className="fw-bold">Jamais enfermé : trois portes de sortie</h2>
            <p className="text-body-secondary">
              Quand votre activité est prête, vous choisissez comment prendre
              votre envol. La demande est suivie et traitée avec vous : rien
              n&apos;est automatique, aucune suppression sans votre
              confirmation explicite.
            </p>
          </div>
          <div className="row g-4">
            {PORTES_SORTIE.map((porte, index) => (
              <div className="col-lg-4" key={porte.id}>
                <div
                  className={`card h-100 shadow-sm rounded-4 overflow-hidden ${index === 1 ? "border-primary" : ""}`}
                >
                  <div
                    className={`card-header fw-semibold ${index === 1 ? "bg-primary text-white" : ""}`}
                  >
                    {index + 1}. {porte.titre}
                  </div>
                  <div className="card-body d-flex flex-column">
                    <p className="fw-medium">{porte.accroche}</p>
                    <p className="small text-body-secondary">
                      <strong className="text-body">Pour qui :</strong>{" "}
                      {porte.pourQui}
                    </p>
                    <p className="small fw-semibold mb-1">Ce que vous gardez</p>
                    <ul className="list-unstyled d-grid gap-1 small text-body-secondary flex-grow-1">
                      {porte.vousGardez.map((ligne) => (
                        <li key={ligne} className="d-flex gap-2">
                          <IconeCoche taille={16} className="text-primary flex-shrink-0 mt-1" />
                          <span>{ligne}</span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href={connecte ? "/dashboard/sorties" : "/inscription"}
                      className="btn btn-outline-primary mt-3"
                    >
                      {connecte ? "Mes options de sortie" : "Commencer, porte ouverte"}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="row g-3 mt-4 text-center">
            {[
              "Vos données vous appartiennent (exports JSON, CSV, Shopify, WooCommerce)",
              "Domaine propre : activation après vérification du DNS, en toute transparence",
              "Avis et messagerie restent sur Envolia en cas de migration externe",
            ].map((t) => (
              <div className="col-md-4" key={t}>
                <span className="text-primary d-inline-flex align-middle me-2"><IconeCoche taille={20} /></span>
                <span className="fw-medium">{t}</span>
              </div>
            ))}
          </div>
          <div className="text-center mt-5">
            <Link href="/tremplin#portes" className="btn btn-primary btn-lg px-5">
              Explorer les trois portes
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
