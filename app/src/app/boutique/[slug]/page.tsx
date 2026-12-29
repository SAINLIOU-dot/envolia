import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListeAvis, ResumeAvis } from "@/components/Avis";
import BadgeRole from "@/components/BadgeRole";
import BadgeSiret from "@/components/BadgeSiret";
import BlocVitrine from "@/components/BlocVitrine";
import CarteProduit from "@/components/CarteProduit";
import { actionOuvrirConversation } from "@/lib/actions-client";
import { auth } from "@/lib/auth";
import { lireBlocs } from "@/lib/blocs";
import { avisBoutique, favorisIds, noteMoyenneBoutique } from "@/lib/interactions";
import {
  boutiqueParSlug,
  categoriesBoutique,
  formatPrix,
  lireTheme,
  produitsPubliesBoutique,
} from "@/lib/catalogue";
import { libelleLivraison } from "@/lib/tarification";
import { descriptionMeta, imageOg, urlSite } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const shop = await boutiqueParSlug(slug);
  if (!shop) return { title: "Boutique introuvable — Envolia" };
  const description = descriptionMeta(
    shop.description,
    `${shop.nom} sur Envolia : créations artisanales, ${libelleLivraison(shop, formatPrix).toLowerCase()}.`,
  );
  const url = `${urlSite()}/boutique/${slug}`;
  return {
    title: `${shop.nom} — Vitrine Envolia`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: "Envolia",
      title: `${shop.nom} — Vitrine Envolia`,
      description,
      url,
      images: [imageOg()],
    },
  };
}

const CLASSES_THEME: Record<string, { section: string; carte: string }> = {
  classique: { section: "", carte: "card h-100 shadow-sm" },
  epure: { section: "", carte: "card h-100 border-0" },
  chaleureux: { section: "bg-warning-subtle", carte: "card h-100 shadow border-0" },
};

export default async function Vitrine({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ categorie?: string; tri?: string }>;
}) {
  const { slug } = await params;
  const { categorie, tri } = await searchParams;
  const shop = await boutiqueParSlug(slug);
  if (!shop) notFound();

  const theme = lireTheme(shop.theme);
  const classes = CLASSES_THEME[theme.nom] ?? CLASSES_THEME.classique;
  const session = await auth();
  const connecte = Boolean(session?.user?.id);
  const estProprietaire = session?.user?.id === shop.ownerId;
  const [produits, categories, avis, note, favoris] = await Promise.all([
    produitsPubliesBoutique(shop.id, { categorie, tri }),
    categoriesBoutique(shop.id),
    avisBoutique(shop.id),
    noteMoyenneBoutique(shop.id),
    favorisIds(session?.user?.id),
  ]);
  const blocs = lireBlocs(shop.theme);
  const lien = (cat?: string, t?: string) => {
    const p = new URLSearchParams();
    if (cat) p.set("categorie", cat);
    if (t) p.set("tri", t);
    const s = p.toString();
    return `/boutique/${slug}${s ? `?${s}` : ""}`;
  };

  return (
    <main>
      <header
        className="border-bottom"
        style={{
          background: `linear-gradient(120deg, ${theme.couleur}14 0%, var(--bs-body-bg) 55%, ${theme.couleur}0d 100%)`,
        }}
      >
        <div className="container py-4">
          <nav aria-label="Fil d'Ariane">
            <ol className="breadcrumb mb-2">
              <li className="breadcrumb-item"><Link href="/">Accueil</Link></li>
              <li className="breadcrumb-item active" aria-current="page">{shop.nom}</li>
            </ol>
          </nav>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <div
              className="rounded-4 d-flex align-items-center justify-content-center fw-bold text-white fs-3 shadow"
              style={{
                background: `linear-gradient(140deg, ${theme.couleur}, ${theme.couleur}bb)`,
                width: "4.5rem",
                height: "4.5rem",
              }}
              aria-hidden="true"
            >
              {shop.nom.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h1 className="h2 fw-bold mb-1 d-flex flex-wrap align-items-center gap-2">
                {shop.nom}
                <BadgeRole role={shop.owner.role} />
                <BadgeSiret shop={shop} />
              </h1>
              {shop.description && (
                <p className="text-body-secondary mb-1">{shop.description}</p>
              )}
              <p className="mb-1">
                <ResumeAvis moyenne={note.moyenne} nombre={note.nombre} />
              </p>
              <p className="mb-0 small text-body-secondary">
                {libelleLivraison(shop, formatPrix)}
              </p>
            </div>
            <div className="ms-lg-auto d-flex flex-wrap align-items-center gap-2" id="contact-vendeur">
              <span className="badge text-bg-light border">
                Vitrine hébergée sur Envolia
              </span>
              {!estProprietaire &&
                (connecte ? (
                  <form action={actionOuvrirConversation.bind(null, slug)}>
                    <button type="submit" className="btn btn-primary">
                      Envoyer un message
                    </button>
                  </form>
                ) : (
                  <Link href="/connexion" className="btn btn-primary">
                    Envoyer un message
                  </Link>
                ))}
            </div>
          </div>
        </div>
      </header>

      {blocs.map((bloc) =>
        bloc.type === "produits" ? (
          <div key={bloc.id} id="produits">
            {bloc.titre && (
              <div
                style={
                  bloc.fond === "couleur"
                    ? { backgroundColor: theme.couleur, color: "#fff" }
                    : bloc.fond === "sombre"
                      ? { backgroundColor: "#212529", color: "#fff" }
                      : undefined
                }
              >
                <div
                  className={`container ${bloc.taille === "grand" ? "py-4" : "pt-4 pb-1"} ${
                    bloc.alignement === "gauche" ? "text-start" : bloc.alignement === "droite" ? "text-end" : "text-center"
                  }`}
                >
                  <h2 className={`${bloc.taille === "grand" ? "display-6" : "h3"} fw-bold mb-0`}>{bloc.titre}</h2>
                </div>
              </div>
            )}
      <div className={classes.section}>
        <div className="container py-4">
          <div className="row g-4">
            <aside className="col-lg-3">
              <div className="card shadow-sm rounded-4 overflow-hidden">
                <div className="card-header fw-semibold">Catégories</div>
                <div className="list-group list-group-flush">
                  <Link
                    href={lien(undefined, tri)}
                    className={`list-group-item list-group-item-action${!categorie ? " active" : ""}`}
                    {...(!categorie ? { "aria-current": "true" as const } : {})}
                  >
                    Tout
                  </Link>
                  {categories.map((cat) => (
                    <Link
                      key={cat}
                      href={lien(cat, tri)}
                      className={`list-group-item list-group-item-action${categorie === cat ? " active" : ""}`}
                      {...(categorie === cat ? { "aria-current": "true" as const } : {})}
                    >
                      {cat}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="card mt-3 shadow-sm rounded-4">
                <div className="card-body">
                  <div className="form-label fw-semibold">Trier par</div>
                  <div className="d-grid gap-1">
                    {[
                      [undefined, "Nouveautés"],
                      ["prix-croissant", "Prix croissant"],
                      ["prix-decroissant", "Prix décroissant"],
                    ].map(([valeur, libelle]) => (
                      <Link
                        key={libelle}
                        href={lien(categorie, valeur)}
                        className={`btn btn-sm text-start ${tri === valeur || (!tri && !valeur) ? "btn-primary" : "btn-outline-secondary"}`}
                      >
                        {libelle}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </aside>

            <section className="col-lg-9">
              {produits.length === 0 ? (
                <div className="card border-0 shadow-sm rounded-4">
                  <div className="card-body p-4 text-center text-body-secondary">
                    Aucun produit publié{categorie ? ` dans « ${categorie} »` : ""} pour
                    l&apos;instant.
                  </div>
                </div>
              ) : (
                <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-4">
                  {produits.map((p) => (
                    <div className="col" key={p.id}>
                      <CarteProduit
                        produit={{ ...p, shop: { nom: shop.nom, slug: shop.slug, siret: shop.siret, siretVerifie: shop.siretVerifie } }}
                        couleur={theme.couleur}
                        classeCarte={classes.carte}
                        estFavori={favoris.has(p.id)}
                        connecte={connecte}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
          </div>
        ) : (
          <BlocVitrine key={bloc.id} bloc={bloc} couleur={theme.couleur} nomBoutique={shop.nom} slug={slug} />
        ),
      )}

      {shop.politiqueRetours && (
        <section className="container pt-4" style={{ maxWidth: "52rem" }}>
          <h2 className="h4 fw-bold mb-2">Livraison et retours</h2>
          <p className="text-body-secondary mb-1">
            {libelleLivraison(shop, formatPrix)}.
          </p>
          <p className="text-body-secondary mb-0" style={{ whiteSpace: "pre-line" }}>
            {shop.politiqueRetours}
          </p>
        </section>
      )}

      <section id="avis" className="container py-4" style={{ maxWidth: "52rem" }}>
        <h2 className="h3 fw-bold mb-1">Appréciations des clients</h2>
        <p className="mb-3">
          <ResumeAvis moyenne={note.moyenne} nombre={note.nombre} />
        </p>
        {note.nombre > avis.length && (
          <p className="small text-body-secondary">
            Les {avis.length} avis les plus récents, sur {note.nombre} au total.
          </p>
        )}
        <ListeAvis avis={avis} />
      </section>
    </main>
  );
}
