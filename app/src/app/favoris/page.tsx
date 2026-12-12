import Link from "next/link";
import { redirect } from "next/navigation";
import CarteProduit from "@/components/CarteProduit";
import { auth } from "@/lib/auth";
import { listerFavoris } from "@/lib/interactions";

export const metadata = { title: "Mes favoris — Envolia" };
export const dynamic = "force-dynamic";

export default async function Favoris() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");
  const favoris = await listerFavoris(session.user.id);

  return (
    <main className="container py-4">
      <h1 className="h3 fw-bold mb-4">Mes favoris</h1>
      {favoris.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 text-center">
            <p className="text-body-secondary mb-3">
              Aucun favori pour l&apos;instant. Touchez le cœur 🤍 d&apos;un
              produit pour le retrouver ici.
            </p>
            <Link href="/#decouvrir" className="btn btn-primary">
              Découvrir les vitrines
            </Link>
          </div>
        </div>
      ) : (
        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-4">
          {favoris.map((f) => (
            <div className="col" key={f.productId}>
              <CarteProduit produit={f.product} estFavori connecte />
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
