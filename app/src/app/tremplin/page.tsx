import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { lienDevenirVendeur } from "@/lib/conversion-vendeur";
import Partager from "@/components/Partager";
import SelecteurPortes from "@/components/SelecteurPortes";
import {
  IconeBoutique,
  IconeCoche,
  IconeEnvol,
  IconeGraphique,
  IconeProduits,
} from "@/components/Icones";
import { SEUILS_FINANCEMENT } from "@/lib/financement";
import { urlSite } from "@/lib/seo";
import { tauxAffiches } from "@/lib/tarifs";
import {
  DEJA_REEL,
  EN_PREPARATION,
  ETAPES_PARCOURS,
  exempleCommission,
  formatEuros,
  formatPct,
} from "@/lib/tremplin";

export function generateMetadata(): Metadata {
  const taux = tauxAffiches();
  return {
    title: "Le tremplin — Envolia",
    description: `Le tremplin Envolia pour artisans et créateurs : découvrir par les plus vendues, basculer vendeur en 1 clic sur le même compte, commission unique ${formatPct(taux.marketplacePct)} marketplace / ${formatPct(taux.directPct)} ventes directes, 0 € d'abonnement, et trois portes de sortie. Jamais enfermé.`,
    alternates: { canonical: "/tremplin" },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: "Envolia",
      title: "Le tremplin Envolia — lancez-vous, puis envolez-vous",
      description:
        "Ni marketplace qui enferme, ni constructeur sans trafic : un tremplin. Commission seule, compte client qui devient boutique en 1 clic, trois sorties, incubation en simulateur transparent.",
      images: ["/icon.png"],
    },
  };
}

// Les taux affichés dépendent de l'environnement (COMMISSION_PCT /
// COMMISSION_DIRECT_PCT, posées en production) : lecture à chaque
// requête, jamais figée au build.
export const dynamic = "force-dynamic";

const ICONES_ETAPES = [IconeProduits, IconeBoutique, IconeGraphique, IconeEnvol];

export default async function PageTremplin() {
  const session = await auth();
  const lienVendeur = lienDevenirVendeur(Boolean(session?.user));
  const taux = tauxAffiches();
  const exemple = exempleCommission(taux);
  const seuils = SEUILS_FINANCEMENT;

  return (
    <main>
      <section className="hero-envolia text-white">
        <div className="container py-5">
          <span className="badge text-bg-light text-primary mb-3">
            Le tremplin Envolia
          </span>
          <h1 className="display-6 fw-bold" style={{ maxWidth: "46rem" }}>
            Ni marketplace qui enferme, ni constructeur sans trafic.
          </h1>
          <p className="lead" style={{ maxWidth: "46rem" }}>
            Envolia est un tremplin : vous découvrez, vous vendez, vous
            grandissez, puis vous choisissez votre envol — avec vos données.
            Voici le parcours complet, les chiffres et, en toute
            transparence, ce qui est déjà réel et ce qui est en préparation.
          </p>
          <div className="d-flex flex-wrap gap-2 mt-4">
            {[
              `${formatPct(taux.marketplacePct)} marketplace`,
              `${formatPct(taux.directPct)} ventes directes`,
              "0 € d'abonnement · 0 € par fiche",
              "3 portes de sortie",
              "1 compte, client puis vendeur",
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
              Ouvrir ma vitrine
            </Link>
            <Link href="/tarifs" className="btn btn-outline-light btn-lg px-4">
              Voir les tarifs et le simulateur
            </Link>
          </div>
          <p className="small mt-3 mb-0" style={{ color: "rgba(255,255,255,0.82)" }}>
            Phase pilote : les paiements fonctionnent en simulation, aucun
            argent réel ne circule pour l&apos;instant.
          </p>
        </div>
      </section>

      <section className="container py-5">
        <h2 className="h3 fw-bold">Le parcours complet, en quatre étapes</h2>
        <p className="text-body-secondary" style={{ maxWidth: "46rem" }}>
          La plupart des plateformes vous font choisir dès le départ entre
          louer une place de marché ou construire un site vide. Ici, chaque
          étape prépare la suivante, sur le même compte.
        </p>
        <div className="row g-4">
          {ETAPES_PARCOURS.map((etape, index) => {
            const Icone = ICONES_ETAPES[index];
            return (
              <div className="col-md-6 col-lg-3" key={etape.id}>
                <div className="card h-100 border-0 shadow-sm rounded-4">
                  <div className="card-body p-4 d-flex flex-column">
                    <span className="badge rounded-circle bg-primary-subtle text-primary p-3 d-inline-flex align-self-start mb-3">
                      <Icone taille={26} />
                    </span>
                    <h3 className="h5 fw-bold">
                      {index + 1}. {etape.titre}
                    </h3>
                    <p className="text-body-secondary flex-grow-1">{etape.texte}</p>
                    <Link href={etape.href} className="fw-semibold text-decoration-none">
                      {etape.libelleLien}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="alert alert-light border mt-4 mb-0" role="note">
          <strong>Le point qui change tout :</strong> la bascule client →
          vendeur ne crée pas un nouveau compte. Vos favoris, vos commandes
          et vos messages restent, et votre historique de client devient le
          point de départ de votre boutique.
        </div>
      </section>

      <section id="commission" className="py-5 bg-body-tertiary">
        <div className="container">
          <h2 className="h3 fw-bold">
            Une commission seule, et elle baisse quand vous amenez le client
          </h2>
          <p className="text-body-secondary" style={{ maxWidth: "46rem" }}>
            Pas d&apos;abonnement, pas de frais de fiche, pas de publicité
            forcée : Envolia ne gagne que lorsque vous vendez. La source de
            chaque commande est tracée — marketplace si le client nous a
            trouvés, directe s&apos;il vient de votre lien de partage, de
            votre QR code ou de votre domaine propre.
          </p>

          <div className="card shadow-sm rounded-4 mb-4">
            <div className="card-body p-4">
              <h3 className="h5 fw-bold">
                Exemple concret : une vente de {formatEuros(exemple.prixCents)}
              </h3>
              <p className="text-body-secondary">
                Hors frais de port (jamais commissionnés) et après remise
                éventuelle.
              </p>
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th scope="col">Source du client</th>
                      <th scope="col">Commission</th>
                      <th scope="col">Vous gardez</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        Marketplace Envolia
                        <span className="d-block small text-body-secondary">
                          Le client vous a découvert via « Les plus vendues »
                          ou la recherche.
                        </span>
                      </td>
                      <td className="text-nowrap">
                        {formatPct(exemple.marketplace.tauxPct)} ·{" "}
                        {formatEuros(exemple.marketplace.commissionCents)}
                      </td>
                      <td className="fw-bold text-nowrap">
                        {formatEuros(exemple.marketplace.vendeurCents)}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        Vente directe
                        <span className="d-block small text-body-secondary">
                          Le client vient de votre partage, votre QR code ou
                          votre domaine : vous l&apos;avez amené.
                        </span>
                      </td>
                      <td className="text-nowrap">
                        {formatPct(exemple.directe.tauxPct)} ·{" "}
                        {formatEuros(exemple.directe.commissionCents)}
                      </td>
                      <td className="fw-bold text-nowrap">
                        {formatEuros(exemple.directe.vendeurCents)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              {exemple.gainDirectCents > 0 && (
                <p className="mb-0 mt-3">
                  Sur cette vente, amener votre propre client vous fait
                  garder{" "}
                  <strong>{formatEuros(exemple.gainDirectCents)} de plus</strong> :
                  votre audience vous appartient, elle est récompensée, pas
                  taxée au même taux.
                </p>
              )}
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2 align-items-center">
            <Link href="/tarifs" className="btn btn-primary">
              Simuler avec vos prix et comparer
            </Link>
            <span className="text-body-secondary small">
              Comparaison factuelle avec Etsy et Amazon Handmade sur la page
              tarifs, hypothèses affichées.
            </span>
          </div>
        </div>
      </section>

      <section id="portes" className="container py-5">
        <h2 className="h3 fw-bold">Jamais enfermé : explorez les trois portes</h2>
        <p className="text-body-secondary" style={{ maxWidth: "46rem" }}>
          Choisissez une porte pour voir pour qui elle est faite, ce que vous
          gardez et ce qu&apos;il faut savoir. Une demande de sortie est
          suivie et traitée avec vous : rien n&apos;est automatique, aucune
          suppression n&apos;a lieu sans votre confirmation explicite.
        </p>
        <SelecteurPortes tauxDirectPct={taux.directPct} />
        <div className="d-flex flex-wrap gap-2 mt-4">
          <Link href={lienVendeur} className="btn btn-primary">
            Commencer, la porte restera ouverte
          </Link>
          <Link href="/dashboard/sorties" className="btn btn-outline-primary">
            Déjà vendeur ? Mes options de sortie
          </Link>
        </div>
        <p className="text-body-secondary mt-4 mb-0" style={{ maxWidth: "46rem" }}>
          <strong>Horizon, pas encore une offre :</strong> le duplicata
          pourra à terme servir d&apos;autres usages que l&apos;artisanat —
          particuliers, écoles, restaurants. Aujourd&apos;hui, Envolia est
          fait pour les artisans et créateurs en France.
        </p>
      </section>

      <section id="incubation" className="py-5 bandeau-confiance">
        <div className="container">
          <h2 className="h3 fw-bold">L&apos;incubation, sans promesse en l&apos;air</h2>
          <p className="text-body-secondary" style={{ maxWidth: "46rem" }}>
            À terme, Envolia veut financer les vendeurs qui ont fait leurs
            preuves — uniquement avec les commissions déjà encaissées, après
            une période de validation des ventes et un cadre juridique
            validé. Aujourd&apos;hui, il n&apos;y a qu&apos;un{" "}
            <strong>simulateur en lecture seule</strong> dans le tableau de
            bord vendeur : ce n&apos;est ni une offre de crédit, ni une
            promesse de financement.
          </p>
          <div className="row g-4">
            <div className="col-md-4">
              <div className="card h-100 border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <h3 className="h5 fw-bold">Un score transparent</h3>
                  <p className="text-body-secondary mb-0">
                    Ancienneté d&apos;activité, chiffre d&apos;affaires,
                    régularité des ventes et note moyenne des clients : chaque
                    critère, son seuil et le conseil pour y arriver sont
                    affichés. Pas de boîte noire.
                  </p>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card h-100 border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <h3 className="h5 fw-bold">Une micro-avance indicative</h3>
                  <p className="text-body-secondary mb-0">
                    Le simulateur estime une fourchette de{" "}
                    {formatEuros(seuils.avanceMinCents)} à{" "}
                    {formatEuros(seuils.avanceMaxCents)}, plafonnée par votre
                    chiffre d&apos;affaires réel — jamais plus d&apos;un mois
                    de CA.
                  </p>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card h-100 border-0 shadow-sm rounded-4">
                <div className="card-body p-4">
                  <h3 className="h5 fw-bold">Un remboursement en % du CA</h3>
                  <p className="text-body-secondary mb-0">
                    Remboursement en pourcentage du chiffre d&apos;affaires,
                    plafonné à{" "}
                    {seuils.capMultiplicateur.toLocaleString("fr-FR")}× le
                    montant avancé et dans le temps : pas de dette éternelle
                    si l&apos;activité ralentit.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-5">
        <h2 className="h3 fw-bold">En toute transparence</h2>
        <p className="text-body-secondary" style={{ maxWidth: "46rem" }}>
          Pour les vendeurs pilotes et les partenaires : voici ce qui est
          utilisable aujourd&apos;hui, et ce qui est encore en préparation.
        </p>
        <div className="row g-4">
          <div className="col-lg-6">
            <div className="card h-100 shadow-sm rounded-4">
              <div className="card-body p-4">
                <h3 className="h5 fw-bold">Déjà réel</h3>
                <ul className="list-unstyled d-grid gap-2 mb-0">
                  {DEJA_REEL.map((ligne) => (
                    <li key={ligne} className="d-flex gap-2">
                      <IconeCoche taille={20} className="text-primary flex-shrink-0 mt-1" />
                      <span>{ligne}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="card h-100 shadow-sm rounded-4">
              <div className="card-body p-4">
                <h3 className="h5 fw-bold">En préparation</h3>
                <ul className="list-unstyled d-grid gap-2 mb-0">
                  {EN_PREPARATION.map((ligne) => (
                    <li key={ligne} className="d-flex gap-2">
                      <span
                        className="badge rounded-pill text-bg-light border flex-shrink-0 mt-1"
                        aria-hidden="true"
                      >
                        En cours
                      </span>
                      <span>{ligne}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container pb-5">
        <div className="bandeau-confiance rounded-4 p-4 p-md-5">
          <div className="row g-4 align-items-center">
            <div className="col-lg-7">
              <h2 className="h4 fw-bold">Prêt à prendre le tremplin ?</h2>
              <p className="text-body-secondary">
                Ouvrez votre vitrine gratuitement pendant la phase pilote,
                sans abonnement et sans être enfermé. Vous pouvez aussi
                partager cette page à un artisan ou un partenaire : elle dit
                tout, y compris ce qui n&apos;est pas encore prêt.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Link href={lienVendeur} className="btn btn-primary btn-lg">
                  Devenir vendeur
                </Link>
                <Link href="/tarifs" className="btn btn-outline-primary btn-lg">
                  Voir les tarifs
                </Link>
              </div>
            </div>
            <div className="col-lg-5">
              <Partager
                url={`${urlSite()}/tremplin`}
                texte="Envolia, le tremplin des artisans et créateurs : commission seule, trois portes de sortie, jamais enfermé."
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
