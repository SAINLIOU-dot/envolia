import Link from "next/link";
import ImportForm from "@/components/ImportForm";
import { boutiqueDuVendeur } from "@/lib/actions-produits";

export const metadata = { title: "Importer mes produits — Envolia" };
export const dynamic = "force-dynamic";

export default async function ImporterProduits() {
  const { shop } = await boutiqueDuVendeur();
  return (
    <main className="container py-4">
      <nav aria-label="Fil d'Ariane">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link href="/dashboard">Tableau de bord</Link>
          </li>
          <li className="breadcrumb-item">
            <Link href="/dashboard/produits">Mes produits</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Importer
          </li>
        </ol>
      </nav>
      <h1 className="h3 fw-bold mb-1">Importer mes produits</h1>
      <p className="text-body-secondary">
        {shop.nom} · depuis un fichier CSV Envolia ou l&apos;export de vos fiches Etsy.
        Aperçu avant import, produits en brouillon par défaut pour relecture, doublons
        exacts de nom ignorés.
      </p>
      <ImportForm />
    </main>
  );
}
