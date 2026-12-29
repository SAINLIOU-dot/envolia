import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import "./envolia.css";
import BootstrapClient from "@/components/BootstrapClient";
import Navbar from "@/components/Navbar";
import { urlSite } from "@/lib/seo";
import { auth } from "@/lib/auth";
import { lienDevenirVendeur } from "@/lib/conversion-vendeur";
import { cookies } from "next/headers";
import { themeDepuisCookies } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL(urlSite()),
  title: "Envolia — Lancez-vous, puis envolez-vous",
  description:
    "Envolia : ouvrez votre vitrine artisanat et créateurs, développez votre activité, et gardez la liberté de partir avec trois options de sortie.",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Envolia",
    title: "Envolia — Lancez-vous, puis envolez-vous",
    description:
      "Marketplace et vitrines pour artisans et créateurs en France. Jamais enfermé : trois options de sortie.",
    images: ["/icon.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  const themeCookie = themeDepuisCookies((await cookies()).toString());
  return (
    <html lang="fr" data-bs-theme={themeCookie ?? undefined} suppressHydrationWarning>
      <body>
        {/* Thème avant le premier affichage : choix mémorisé, sinon système.
            Évite tout flash clair/sombre au chargement. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('envolia-theme');" +
              "if(t!=='dark'&&t!=='light'){var m=document.cookie.match(/(?:^|; )envolia-theme=(dark|light)/);t=m?m[1]:null;}" +
              "if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}" +
              "document.documentElement.setAttribute('data-bs-theme',t);}catch(e){}})();",
          }}
        />
        <Navbar />
        {children}
        <footer className="border-top bg-body-tertiary mt-0">
          <div className="container py-5">
            <div className="row g-4">
              <div className="col-md-5">
                <div className="d-flex align-items-center gap-2 mb-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/icon.png" alt="" width={30} height={30} className="rounded-3" />
                  <span className="fw-bold text-primary fs-5">Envolia</span>
                </div>
                <p className="text-body-secondary mb-0" style={{ maxWidth: "22rem" }}>
                  SaaS tremplin pour artisans et créateurs : lancez votre
                  vitrine, développez votre activité, et gardez la liberté
                  de partir. Jamais enfermé.
                </p>
              </div>
              <nav className="col-6 col-md-2" aria-label="Plateforme">
                <h2 className="h6 fw-bold">Plateforme</h2>
                <ul className="list-unstyled mb-0 d-grid gap-1">
                  <li><a href="/" className="text-body-secondary text-decoration-none">Le marché</a></li>
                  <li><a href="/aide" className="text-body-secondary text-decoration-none">Aide</a></li>
                  <li><a href="/vitrine-envolia" className="text-body-secondary text-decoration-none">Vitrine officielle Envolia</a></li>
                  <li><a href={lienDevenirVendeur(Boolean(session?.user))} className="text-body-secondary text-decoration-none">Devenir vendeur</a></li>
                </ul>
              </nav>
              <nav className="col-6 col-md-2" aria-label="Mon compte">
                <h2 className="h6 fw-bold">Mon compte</h2>
                <ul className="list-unstyled mb-0 d-grid gap-1">
                  <li><a href="/dashboard" className="text-body-secondary text-decoration-none">Tableau de bord</a></li>
                  <li><a href="/commandes" className="text-body-secondary text-decoration-none">Mes commandes</a></li>
                  <li><a href="/favoris" className="text-body-secondary text-decoration-none">Mes favoris</a></li>
                  <li><a href="/messages" className="text-body-secondary text-decoration-none">Mes messages</a></li>
                </ul>
              </nav>
              <nav className="col-md-3" aria-label="Liens légaux">
                <h2 className="h6 fw-bold">Informations légales</h2>
                <ul className="list-unstyled mb-0 d-grid gap-1">
                  <li><a href="/mentions-legales" className="text-body-secondary text-decoration-none">Mentions légales</a></li>
                  <li><a href="/cgv" className="text-body-secondary text-decoration-none">Conditions générales de vente</a></li>
                  <li><a href="/confidentialite" className="text-body-secondary text-decoration-none">Confidentialité (RGPD)</a></li>
                </ul>
              </nav>
            </div>
            <hr className="my-4" />
            <div className="d-flex flex-wrap justify-content-between gap-2">
              <small className="text-body-secondary">© 2026 Envolia — Lancez-vous, puis envolez-vous.</small>
              <small className="text-body-secondary">Vitrines artisanat et créateurs, hébergées en Europe.</small>
            </div>
          </div>
        </footer>
        <BootstrapClient />
      </body>
    </html>
  );
}
