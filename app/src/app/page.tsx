import Link from "next/link";
import CarteProduit from "@/components/CarteProduit";
import { auth } from "@/lib/auth";
import { produitsMarketplace } from "@/lib/catalogue";
import { favorisIds, produitsPlusVendus } from "@/lib/interactions";
import { IconeBoutique, IconeCoche, IconeEnvol, IconeGraphique, IconeProduits } from "@/components/Icones";
import { urlSite } from "@/lib/seo";

// Cartes réelles depuis la base : jamais rendues au build.
export const dynamic = "force-dynamic";

export default async function Accueil({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const session = await auth();
  const connecte = Boolean(session?.user?.id);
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
                Enregistrez vos marchandises, ouvrez votre boutique et développez
                votre activité avec des outils, des conseils et, si votre projet le
                mérite, un financement. Et quand vous voulez partir, vous partez :
                trois portes de sortie vous sont garanties.
              </p>
              <div className="d-grid gap-2 d-sm-flex mt-4">
                <Link href="/inscription" className="btn btn-light btn-lg px-4 text-primary">
                  Devenir vendeur
                </Link>
                <a href="#decouvrir" className="btn btn-outline-light btn-lg px-4">
                  Découvrir les vitrines
                </a>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="card shadow-lg border-0 rounded-4">
                <div className="card-body p-4">
                  <h2 className="h5 card-title fw-bold mb-3">Votre parcours sur Envolia</h2>
                  <div className="d-grid gap-3">
                    {[
                      { icone: <IconeProduits taille={22} />, titre: "Découverte", texte: "Vous parcourez les vitrines et achetez en toute simplicité." },
                      { icone: <IconeBoutique taille={22} />, titre: "Activation", texte: "Un clic et votre compte devient boutique : marchandises, thème, building." },
                      { icone: <IconeGraphique taille={22} />, titre: "Accélération", texte: "Statistiques, conseils et, si le projet le mérite, financement." },
                      { icone: <IconeEnvol taille={22} />, titre: "Émancipation", texte: "Vous choisissez votre sortie, avec vos données. Jamais enfermé." },
                    ].map((e) => (
                      <div className="d-flex gap-3 align-items-start" key={e.titre}>
                        <span className="badge rounded-circle bg-primary-subtle text-primary p-2 d-inline-flex">{e.icone}</span>
                        <span>
                          <strong className="d-block">{e.titre}</strong>
                          <small className="text-body-secondary">{e.texte}</small>
                        </span>
                      </div>
                    ))}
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

      <section id="vendeur" className="py-5 bg-body-tertiary">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: "40rem" }}>
            <h2 className="fw-bold">Devenez vendeur en un clic</h2>
            <p className="text-body-secondary">
              Votre compte client évolue : vous gardez tout, et vous débloquez les
              outils d&apos;un vrai commerçant.
            </p>
          </div>
          <div className="row g-4">
            {[
              { icone: <IconeProduits taille={26} />, titre: "Enregistrez vos marchandises", texte: "Catalogue, photos, prix et stocks, au même endroit." },
              { icone: <IconeBoutique taille={26} />, titre: "Personnalisez votre vitrine", texte: "Designs préfaits, building en glisser-déposer et assistant de composition." },
              { icone: <IconeGraphique taille={26} />, titre: "Pilotez votre croissance", texte: "Statistiques de ventes, messages clients et export de vos données." },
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
          <div className="text-center mt-5">
            <Link href="/inscription" className="btn btn-primary btn-lg px-5">
              Créer ma vitrine
            </Link>
          </div>
        </div>
      </section>

      <section id="sorties" className="py-5 bandeau-confiance">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: "40rem" }}>
            <h2 className="fw-bold">Jamais enfermé : trois portes de sortie</h2>
            <p className="text-body-secondary">
              Quand votre activité est prête, vous choisissez comment prendre votre envol.
            </p>
          </div>
          <div className="row g-4">
            <div className="col-lg-4">
              <div className="card h-100 border-primary shadow-sm rounded-4 overflow-hidden">
                <div className="card-header bg-primary text-white fw-semibold">1. Indépendance totale</div>
                <div className="card-body">
                  <p className="card-text mb-0">
                    Votre boutique devient une page web autonome, sur votre propre nom
                    de domaine. Vous gardez le contrôle de votre image, de vos données
                    et de votre trafic.
                  </p>
                </div>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card h-100 shadow-sm rounded-4 overflow-hidden">
                <div className="card-header fw-semibold">2. Double présence</div>
                <div className="card-body">
                  <p className="card-text mb-0">
                    Vous gardez votre vitrine sur Envolia et déployez un clone sur
                    votre propre domaine, pendant que vous construisez votre marque.
                  </p>
                </div>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="card h-100 shadow-sm rounded-4 overflow-hidden">
                <div className="card-header fw-semibold">3. Migration externe</div>
                <div className="card-body">
                  <p className="card-text mb-0">
                    Vos données sont transférées vers un serveur ou un site partenaire,
                    sans repartir de zéro, puis votre compte est fermé.
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="row g-3 mt-4 text-center">
            {["Vos données vous appartiennent (export JSON/CSV)", "Aucun enfermement : trois sorties garanties", "Vitrines d'artisans et créateurs en France"].map((t) => (
              <div className="col-md-4" key={t}>
                <span className="text-primary d-inline-flex align-middle me-2"><IconeCoche taille={20} /></span>
                <span className="fw-medium">{t}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
