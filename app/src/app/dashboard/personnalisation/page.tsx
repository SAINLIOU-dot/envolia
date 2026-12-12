import ThemeForm from "@/components/ThemeForm";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import { lireTheme } from "@/lib/catalogue";

export const metadata = { title: "Personnaliser ma vitrine — Envolia" };
export const dynamic = "force-dynamic";

export default async function Personnalisation() {
  const { shop } = await boutiqueDuVendeur();
  const theme = lireTheme(shop.theme);
  return (
    <main className="container py-4" style={{ maxWidth: "48rem" }}>
      <h1 className="h3 fw-bold mb-1">Personnaliser ma vitrine</h1>
      <p className="text-body-secondary mb-4">
        {shop.nom} · le thème et la couleur sont enregistrés dans la configuration
        de votre boutique et s&apos;appliquent immédiatement à la vitrine publique.
      </p>
      <ThemeForm
        themeActuel={theme.nom}
        couleurActuelle={theme.couleur}
        descriptionActuelle={shop.description ?? ""}
        slug={shop.slug}
      />
    </main>
  );
}
