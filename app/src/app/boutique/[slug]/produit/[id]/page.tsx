import Link from "next/link";
import { notFound } from "next/navigation";
import AjouterPanier from "@/components/AjouterPanier";
import { FormulaireAvis, ListeAvis, ResumeAvis } from "@/components/Avis";
import BoutonFavori from "@/components/BoutonFavori";
import { auth } from "@/lib/auth";
import { formatPrix, lireTheme, produitPublic } from "@/lib/catalogue";
import { avisProduit, favorisIds, noteMoyenneProduit } from "@/lib/interactions";

export const dynamic = "force-dynamic";

export default async function FicheProduit({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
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

  return (
    <main className="container py-4">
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
              style={{ aspectRatio: "4 / 3", objectFit: "cover" }}
            />
          ) : (
            <div
              className="ratio ratio-4x3 bg-body-secondary rounded"
              role="img"
              aria-label="Image du produit"
            />
          )}
        </div>
        <div className="col-lg-6">
          <p className="text-body-secondary mb-1">
            Vendu par <Link href={`/boutique/${slug}`}>{produit.shop.nom}</Link>
            {produit.categorie ? ` · ${produit.categorie}` : ""}
          </p>
          <h1 className="h2 fw-bold">{produit.nom}</h1>
          <p className="mb-2">
            <ResumeAvis moyenne={note.moyenne} nombre={note.nombre} />
          </p>
          {produit.description && (
            <p className="text-body-secondary">{produit.description}</p>
          )}
          <p className="fs-3 fw-bold" style={{ color: theme.couleur }}>
            {formatPrix(produit.prixCents)}
          </p>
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
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <AjouterPanier produitId={produit.id} stock={produit.stock} />
            <BoutonFavori
              produitId={produit.id}
              estFavori={favoris.has(produit.id)}
              connecte={connecte}
              libelle
            />
          </div>
          <div className="card bg-body-tertiary border-0 mt-4">
            <div className="card-body">
              <h2 className="h6 fw-bold">Livraison et retours</h2>
              <p className="small text-body-secondary mb-0">
                Expédition par le vendeur. Conditions précisées par la boutique
                
              </p>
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
