import ProduitForm from "@/components/ProduitForm";
import { ajouterProduit, boutiqueDuVendeur } from "@/lib/actions-produits";

export const metadata = { title: "Nouveau produit — Envolia" };
export const dynamic = "force-dynamic";

export default async function NouveauProduit() {
  await boutiqueDuVendeur();
  return (
    <main className="container py-4" style={{ maxWidth: "44rem" }}>
      <h1 className="h3 fw-bold mb-4">Ajouter un produit</h1>
      <ProduitForm action={ajouterProduit} libelleBouton="Enregistrer le produit" />
    </main>
  );
}
