import { notFound } from "next/navigation";
import ProduitForm from "@/components/ProduitForm";
import { boutiqueDuVendeur, editerProduit } from "@/lib/actions-produits";
import { obtenirProduitVendeur } from "@/lib/catalogue";

export const metadata = { title: "Modifier le produit — Envolia" };
export const dynamic = "force-dynamic";

export default async function ModifierProduit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { shop } = await boutiqueDuVendeur();
  // Filtré par shopId : le produit d'un autre vendeur est introuvable (404).
  const produit = await obtenirProduitVendeur(shop.id, id);
  if (!produit) notFound();

  return (
    <main className="container py-4" style={{ maxWidth: "44rem" }}>
      <h1 className="h3 fw-bold mb-4">Modifier : {produit.nom}</h1>
      <ProduitForm
        action={editerProduit.bind(null, produit.id)}
        produit={produit}
        libelleBouton="Enregistrer les modifications"
      />
    </main>
  );
}
