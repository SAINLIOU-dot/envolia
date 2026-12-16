import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AjouterPanier from "@/components/AjouterPanier";
import BadgeSiret from "@/components/BadgeSiret";
import { FormulaireAvis, ListeAvis, ResumeAvis } from "@/components/Avis";
import BoutonFavori from "@/components/BoutonFavori";
import Partager from "@/components/Partager";
import { urlPartageProduit } from "@/lib/partage";
import { auth } from "@/lib/auth";
import { formatPrix, lireTheme, produitPublic } from "@/lib/catalogue";
import { avisProduit, favorisIds, noteMoyenneProduit } from "@/lib/interactions";
import { actionOuvrirConversation } from "@/lib/actions-client";
import { libelleLivraison } from "@/lib/tarification";
import { descriptionMeta, imageOg, urlSite } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { slug, id } = await params;
  const produit = await produitPublic(slug, id);
  if (!produit) return { title: "Produit introuvable — Envolia" };
  const description = descriptionMeta(
    produit.description,
    `${produit.nom} par ${produit.shop.nom} : ${formatPrix(produit.prixCents)} sur Envolia.`,
  );
  const url = `${urlSite()}/boutique/${slug}/produit/${id}`;
  return {
    title: `${produit.nom} — ${produit.shop.nom} | Envolia`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: "Envolia",
      title: `${produit.nom} — ${formatPrix(produit.prixCents)}`,
      description,
      url,
      images: [imageOg(produit.photos)],
    },
  };
}

const ERREURS_PANIER: Record<string, string> = {
  epuise: "Ce produit (ou cette option) est épuisé.",
  "variante-requise": "Choisissez une option avant d'ajouter au panier.",
  "personnalisation-requise":
    "Saisissez le texte de personnalisation avant d'ajouter au panier.",
  "personnalisation-trop-longue":
    "Le texte de personnalisation fait 100 caractères maximum.",
};

export default async function FicheProduit({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ panier?: string }>;
}) {
  const { slug, id } = await params;
  const { panier: erreurPanier } = await searchParams;
  // Produit publié de CETTE boutique uniquement, sinon 404.
  const produit = await produitPublic(slug, id);
  if (!produit) notFound();
  const theme = lireTheme(produit.shop.theme);
  const session = await auth();
  const connecte = Boolean(session?.user?.id);
  const estProprietaire = session?.user?.id === produit.shop.ownerId;
  const [avis, note, favoris] = await Promise.all([
    avisProduit(produit.id),
    noteMoyenneProduit(produit.id),
    favorisIds(session?.user?.id),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: produit.nom,
    description: descriptionMeta(produit.description, produit.nom),
    image: imageOg(produit.photos),
    category: produit.categorie ?? undefined,
    brand: { "@type": "Brand", name: produit.shop.nom },
    offers: {
      "@type": "Offer",
      url: `${urlSite()}/boutique/${slug}/produit/${id}`,
      priceCurrency: "EUR",
      price: (produit.prixCents / 100).toFixed(2),
      availability:
        produit.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: (produit.shop.fraisPortCents / 100).toFixed(2),
          currency: "EUR",
        },
      },
    },
    ...(note.moyenne !== null && note.nombre > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: note.moyenne.toFixed(1),
            reviewCount: note.nombre,
          },
        }
      : {}),
  };

  return (
    <main className="container py-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav aria-label="Fil d'Ariane">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/">Accueil</Link></li>
          <li className="breadcrumb-item">
            <Link href={`/boutique/${slug}`}>{produit.shop.nom}</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">{produit.nom}</li>
        </ol>
      </nav>

      <div className="row g-4">
        <div className="col-lg-6">
          {produit.photos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={produit.photos[0]}
              alt={produit.nom}
              className="img-fluid rounded w-100"
              style={{ aspectRatio: "1 / 1", objectFit: "cover" }}
            />
          ) : (
            <div
              className="ratio ratio-1x1 bg-body-secondary rounded"
              role="img"
              aria-label="Image du produit"
            />
          )}
        </div>
        <div className="col-lg-6">
          <p className="text-body-secondary mb-1 d-flex flex-wrap align-items-center gap-2">
            <span>
              Vendu par <Link href={`/boutique/${slug}`}>{produit.shop.nom}</Link>
              {produit.categorie ? ` · ${produit.categorie}` : ""}
            </span>
            <BadgeSiret shop={produit.shop} compact />
          </p>
          <h1 className="h2 fw-bold">{produit.nom}</h1>
          <p className="mb-2">
            <ResumeAvis moyenne={note.moyenne} nombre={note.nombre} />
          </p>
          {produit.description && (
            <p className="text-body-secondary">{produit.description}</p>
          )}
          <p className="fs-3 fw-bold" style={{ color: theme.couleur }}>
            {produit.variants.some((v) => v.prixDiffCents !== 0) ? "dès " : ""}
            {formatPrix(
              produit.prixCents +
                Math.min(0, ...produit.variants.map((v) => v.prixDiffCents)),
            )}
          </p>
          {erreurPanier && ERREURS_PANIER[erreurPanier] && (
            <div className="alert alert-warning" role="alert">
              {ERREURS_PANIER[erreurPanier]}
            </div>
          )}
          <p>
            {produit.stock === 0 ? (
              <span className="badge text-bg-secondary">Épuisé</span>
            ) : produit.stock <= 10 ? (
              <span className="badge text-bg-warning">
                Stock faible : {produit.stock} restants
              </span>
            ) : (
              <span className="badge text-bg-success">En stock</span>
            )}
          </p>
          <div className="d-flex flex-wrap gap-3 align-items-start">
            <AjouterPanier
              produitId={produit.id}
              stock={produit.stock}
              prixCents={produit.prixCents}
              typeVariante={produit.typeVariante}
              variantes={produit.variants}
              personnalisable={produit.personnalisable}
              libellePersonnalisation={produit.libellePersonnalisation}
            />
            <BoutonFavori
              produitId={produit.id}
              estFavori={favoris.has(produit.id)}
              connecte={connecte}
              libelle
            />
            {!estProprietaire &&
              (connecte ? (
                <form action={actionOuvrirConversation.bind(null, slug)}>
                  <button type="submit" className="btn btn-outline-primary">
                    Envoyer un message
                  </button>
                </form>
              ) : (
                <Link href="/connexion" className="btn btn-outline-primary">
                  Envoyer un message
                </Link>
              ))}
          </div>
          <div className="mt-4" style={{ maxWidth: "28rem" }}>
            <h2 className="h6 fw-bold">Partager ce produit</h2>
            <Partager
              url={urlPartageProduit(urlSite(), slug, produit.id)}
              texte={`${produit.nom} par ${produit.shop.nom} sur Envolia`}
              image={produit.photos[0]}
            />
          </div>
          <div className="card bg-body-tertiary border-0 mt-4">
            <div className="card-body">
              <h2 className="h6 fw-bold">Livraison et retours</h2>
              <p className="small text-body-secondary mb-1">
                {libelleLivraison(produit.shop, formatPrix)}.
              </p>
              {produit.shop.politiqueRetours ? (
                <p
                  className="small text-body-secondary mb-0"
                  style={{ whiteSpace: "pre-line" }}
                >
                  {produit.shop.politiqueRetours}
                </p>
              ) : (
                <p className="small text-body-secondary mb-0">
                  Conditions de retour précisées par la boutique sur demande.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="mt-5" style={{ maxWidth: "52rem" }}>
        <h2 className="h4 fw-bold mb-3">Appréciations</h2>
        <ListeAvis avis={avis} />
        <div className="mt-4">
          {estProprietaire ? (
            <p className="text-body-secondary">
              C&apos;est votre produit : vous ne pouvez pas le noter.
            </p>
          ) : connecte ? (
            <FormulaireAvis produitId={produit.id} />
          ) : (
            <p className="text-body-secondary">
              <Link href="/connexion">Connectez-vous</Link> pour donner votre avis.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
