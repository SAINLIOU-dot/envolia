import BuilderVitrine from "@/components/BuilderVitrine";
import ThemeForm from "@/components/ThemeForm";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import { listerProduitsVendeur } from "@/lib/catalogue";
import { lireBlocs } from "@/lib/blocs";
import { lireTheme } from "@/lib/catalogue";

export const metadata = { title: "Gérer ma vitrine — Envolia" };
export const dynamic = "force-dynamic";

export default async function Personnalisation() {
  const { shop } = await boutiqueDuVendeur();
  const theme = lireTheme(shop.theme);
  const blocs = lireBlocs(shop.theme);
  const produits = (await listerProduitsVendeur(shop.id)).map((pr) => ({ id: pr.id, nom: pr.nom, prixCents: pr.prixCents, publie: pr.publie, photo: pr.photos[0] ?? null }));
  return (
    <main className="container py-4">
      <h1 className="h3 fw-bold mb-1">Gérer ma vitrine</h1>
      <p className="text-body-secondary mb-4">
        {shop.nom} · construisez votre page en glissant-déposant des blocs,
        comme dans un constructeur de site. L&apos;enregistrement publie
        immédiatement sur votre vitrine.
      </p>

      <BuilderVitrine
        blocsInitiaux={blocs}
        couleur={theme.couleur}
        themeInitial={theme.nom}
        slug={shop.slug}
        nomBoutique={shop.nom}
        produits={produits}
      />

      <hr className="my-5" />
      <h2 className="h4 fw-bold mb-3">Thème et couleur</h2>
      <div style={{ maxWidth: "48rem" }}>
        <ThemeForm
          themeActuel={theme.nom}
          couleurActuelle={theme.couleur}
          descriptionActuelle={shop.description ?? ""}
          slug={shop.slug}
        />
      </div>
    </main>
  );
}
