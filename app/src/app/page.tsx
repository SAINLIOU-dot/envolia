import Link from "next/link";
import CarteProduit from "@/components/CarteProduit";
import CarteVitrineOfficielle from "@/components/CarteVitrineOfficielle";
import { vitrineOfficielleVisible } from "@/lib/vitrine-officielle";
import { IconeRecherche } from "@/components/Icones";
import { auth } from "@/lib/auth";
import { categoriesMarketplace, produitsMarketplace } from "@/lib/catalogue";
import { favorisIds, produitsPlusVendus } from "@/lib/interactions";
import { urlSite } from "@/lib/seo";
import { lienDevenirVendeur } from "@/lib/conversion-vendeur";

// Flux marketplace réel depuis la base : jamais rendu au build.
export const dynamic = "force-dynamic";

/**
 * Accueil client épuré, inspiré Facebook Marketplace / Instagram Shop :
 * recherche, catégories en pastilles, flux de cartes produits, sans
 * pourcentage ni documentation vendeur. La première vitrine du flux
 * est toujours la vitrine officielle Envolia (/vitrine-envolia), qui
 * porte la documentation vendeur ; elle est masquée dès qu'une
 * recherche ou une catégorie précise est active.
 */
export default async function Accueil({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categorie?: string; acces?: string }>;
}) {
  const { q, categorie, acces } = await searchParams;
  const session = await auth();
  const connecte = Boolean(session?.user?.id);
  let produits: Awaited<ReturnType<typeof produitsMarketplace>> = [];
  let plusVendues: Awaited<ReturnType<typeof produitsPlusVendus>> = [];
  let categories: string[] = [];
  let favoris = new Set<string>();
  try {
    [produits, plusVendues, categories, favoris] = await Promise.all([
      produitsMarketplace(q, categorie),
      q || categorie ? Promise.resolve([]) : produitsPlusVendus(10),
      categoriesMarketplace(),
      favorisIds(session?.user?.id),
    ]);
  } catch {
    produits = []; // base non joignable : état vide propre plutôt qu'une erreur
    plusVendues = [];
    categories = [];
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
          "Marketplace et vitrines pour artisans et créateurs en France.",
      },
      {
        "@type": "WebSite",
        name: "Envolia",
        url: urlSite(),
        inLanguage: "fr-FR",
      },
    ],
  };
  const lienCategorie = (cat?: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cat) params.set("categorie", cat);
    const s = params.toString();
    return s ? `/?${s}#decouvrir` : "/#decouvrir";
  };
  return (
    <main>
      {acces === "admin" && (
        <div className="container pt-3">
          <div className="alert alert-warning mb-0" role="alert">
            Cette page est réservée à l&apos;administration d&apos;Envolia.
            Vous êtes connecté avec un compte client ou vendeur.
          </div>
        </div>
      )}
      
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Recherche proéminente, comme dans les apps marketplace */}
      <section className="container pt-3 pt-md-4">
        <form role="search" action="/#decouvrir" className="recherche-market">
          <span className="recherche-icone" aria-hidden="true">
            <IconeRecherche taille={20} />
          </span>
          <input
            className="form-control form-control-lg rounded-pill ps-5"
            type="search"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Rechercher un produit, une boutique, une catégorie…"
            aria-label="Rechercher un produit, une boutique ou une catégorie"
          />
          {categorie && <input type="hidden" name="categorie" value={categorie} />}
        </form>

        {/* Catégories en pastilles défilantes */}
        {categories.length > 0 && (
          <nav className="pastilles-categories mt-3" aria-label="Catégories">
            <Link
              href={lienCategorie()}
              className={`btn btn-sm rounded-pill ${!categorie ? "btn-primary" : "btn-outline-secondary"}`}
              aria-current={!categorie ? "true" : undefined}
            >
              Tout
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat}
                href={lienCategorie(cat)}
                className={`btn btn-sm rounded-pill text-capitalize ${categorie === cat ? "btn-primary" : "btn-outline-secondary"}`}
                aria-current={categorie === cat ? "true" : undefined}
              >
                {cat}
              </Link>
            ))}
          </nav>
        )}
      </section>

      {/* Première vitrine du flux, toujours épinglée : documentation vendeur */}
      {vitrineOfficielleVisible(q, categorie) && (
        <section className="container pt-4" aria-label="Vitrine officielle Envolia">
          <CarteVitrineOfficielle />
        </section>
      )}

      {/* Les plus vendues, intégrées au flux en rangée défilante */}
      {plusVendues.length > 0 && (
        <section id="plus-vendues" className="container pt-4">
          <h2 className="h5 fw-bold mb-3">Les plus vendues</h2>
          <div className="rangee-defilante">
            {plusVendues.map(({ produit, quantiteVendue }) => (
              <div className="rangee-carte" key={produit.id}>
                <CarteProduit
                  produit={produit}
                  quantiteVendue={quantiteVendue}
                  estFavori={favoris.has(produit.id)}
                  connecte={connecte}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Flux principal */}
      <section id="decouvrir" className="container py-4">
        <h2 className="h5 fw-bold mb-3">
          {q
            ? `Résultats pour « ${q} »`
            : categorie
              ? <span className="text-capitalize">{categorie}</span>
              : "Découvrir"}
        </h2>
        {produits.length === 0 ? (
          <div className="card border-0 bg-body-tertiary rounded-4">
            <div className="card-body p-4 text-center">
              <p className="text-body-secondary mb-3">
                {q || categorie
                  ? "Aucun produit ne correspond à cette recherche pour l'instant."
                  : "Aucun produit publié pour l'instant — les premières vitrines artisanat arrivent."}
              </p>
              {(q || categorie) ? (
                <Link href="/" className="btn btn-outline-primary">
                  Voir tout le marché
                </Link>
              ) : (
                <Link href={lienDevenirVendeur(connecte)} className="btn btn-primary">
                  Ouvrir ma vitrine
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 row-cols-xl-5 g-2 g-md-3">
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
      </section>

      <section className="container pb-5">
        <p className="small text-body-secondary text-center mb-0">
          Phase pilote : les paiements fonctionnent en simulation, aucun argent
          réel ne circule pour l&apos;instant.
        </p>
      </section>
    </main>
  );
}
