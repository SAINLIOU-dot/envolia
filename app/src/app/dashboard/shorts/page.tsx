import Link from "next/link";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import { actionSupprimerShort } from "@/lib/actions-shorts";
import { prisma } from "@/lib/prisma";
import { shortsDeLaBoutique } from "@/lib/shorts";
import ShortForm from "@/components/ShortForm";

export const metadata = { title: "Mes Shorts — Envolia" };
export const dynamic = "force-dynamic";

export default async function MesShorts({
  searchParams,
}: {
  searchParams: Promise<{ publie?: string }>;
}) {
  const { shop } = await boutiqueDuVendeur();
  const { publie } = await searchParams;
  const [shorts, produits] = await Promise.all([
    shortsDeLaBoutique(shop.id),
    prisma.product.findMany({
      where: { shopId: shop.id },
      select: { id: true, nom: true, publie: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <main className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Mes Shorts</h1>
          <p className="text-body-secondary mb-0">
            {shop.nom} · de courtes vidéos verticales pour faire votre
            publicité, visibles dans l&apos;onglet Shorts. Liez un produit
            pour que le client achète en un clic depuis la vidéo.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link href="/shorts" className="btn btn-outline-primary">Voir l&apos;onglet Shorts</Link>
          <Link href="/dashboard" className="btn btn-outline-secondary">Tableau de bord</Link>
        </div>
      </div>

      {publie && (
        <div className="alert alert-success" role="alert">
          Short publié : il est visible dès maintenant dans l&apos;onglet Shorts.
        </div>
      )}

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5 fw-bold mb-3">Publier un short</h2>
          <ShortForm produits={produits} />
        </div>
      </div>

      {shorts.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 text-center text-body-secondary">
            Aucun short pour l&apos;instant. Filmez votre produit en vertical,
            30 secondes, et publiez-le ci-dessus.
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {shorts.map((s) => (
            <div key={s.id} className="col-6 col-md-4 col-lg-3">
              <div className="card h-100 shadow-sm overflow-hidden">
                <video src={s.videoUrl} className="w-100" style={{ aspectRatio: "9 / 16", objectFit: "cover", background: "#000" }} muted playsInline preload="metadata" controls />
                <div className="card-body">
                  <h3 className="h6 fw-bold mb-1">{s.titre}</h3>
                  <p className="small text-body-secondary mb-2">
                    {s.vues} vue{s.vues > 1 ? "s" : ""} · {s._count.likes} like{s._count.likes > 1 ? "s" : ""}
                    {s.produit
                      ? ` · Produit : ${s.produit.nom}${s.produit.publie ? "" : " (brouillon : bouton d'achat masqué)"}`
                      : ""}
                  </p>
                  <form action={actionSupprimerShort.bind(null, s.id)}>
                    <button type="submit" className="btn btn-outline-danger btn-sm">Supprimer</button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
