import Link from "next/link";
import CarteProduit from "@/components/CarteProduit";
import { auth } from "@/lib/auth";
import { produitsMarketplace } from "@/lib/catalogue";
import { favorisIds, produitsPlusVendus } from "@/lib/interactions";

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
  return (
    <main>
      <header className="bg-body-tertiary">
        <div className="container py-5">
          <div className="row align-items-center py-lg-5 g-5">
            <div className="col-lg-7">
              <span className="badge text-bg-primary mb-3">
                SaaS tremplin pour artisans et créateurs
              </span>
              <h1 className="display-4 fw-bold lh-sm">
                Lancez votre vitrine, puis envolez-vous.
              </h1>
              <p className="lead text-body-secondary mt-3">
                Enregistrez vos marchandises, ouvrez votre boutique et développez
                votre activité avec des outils, des conseils et, si votre projet le
                mérite, un financement. Et quand vous voulez partir, vous partez :
                trois portes de sortie vous sont garanties.
              </p>
              <div className="d-grid gap-2 d-sm-flex mt-4">
                <Link href="/inscription" className="btn btn-primary btn-lg px-4">
                  Devenir vendeur
                </Link>
                <a href="#decouvrir" className="btn btn-outline-secondary btn-lg px-4">
                  Découvrir les vitrines
                </a>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="card shadow border-0">
                <div className="card-body p-4">
                  <h2 className="h5 card-title">Votre parcours</h2>
                  <ol className="list-group list-group-flush list-group-numbered">
                    <li className="list-group-item">Découverte : vous parcourez les vitrines</li>
                    <li className="list-group-item">Activation : vous devenez vendeur</li>
                    <li className="list-group-item">Accélération : conseils et financement</li>
                    <li className="list-group-item">Émancipation : vous choisissez votre sortie</li>
                  </ol>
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
              ["1", "Enregistrez vos marchandises", "Catalogue, variantes et stocks, au même endroit."],
              ["2", "Personnalisez votre vitrine", "Choisissez un design prêt à l'emploi et adaptez-le à votre image."],
              ["3", "Pilotez votre croissance", "Statistiques de ventes, conseils et gestion de votre site web."],
            ].map(([n, titre, texte]) => (
              <div className="col-md-4" key={n}>
                <div className="card h-100 border-0 shadow-sm">
                  <div className="card-body p-4">
                    <span className="badge rounded-pill text-bg-primary mb-3">{n}</span>
                    <h3 className="h5">{titre}</h3>
                    <p className="text-body-secondary mb-0">{texte}</p>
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

      <section id="sorties" className="py-5">
        <div className="container">
          <div className="text-center mx-auto mb-5" style={{ maxWidth: "40rem" }}>
            <h2 className="fw-bold">Jamais enfermé : trois portes de sortie</h2>
            <p className="text-body-secondary">
              Quand votre activité est prête, vous choisissez comment prendre votre envol.
            </p>
          </div>
          <div className="row g-4">
            <div className="col-lg-4">
              <div className="card h-100 border-primary">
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
              <div className="card h-100">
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
              <div className="card h-100">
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
        </div>
      </section>
    </main>
  );
}
