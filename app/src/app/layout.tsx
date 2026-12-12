import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import "./envolia.css";
import BootstrapClient from "@/components/BootstrapClient";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Envolia — Lancez-vous, puis envolez-vous",
  description:
    "Envolia : ouvrez votre vitrine artisanat et créateurs, développez votre activité, et gardez la liberté de partir avec trois options de sortie.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <Navbar />
        {children}
        <footer className="py-4 border-top">
          <div className="container d-flex flex-wrap justify-content-between align-items-center gap-2">
            <span className="fw-bold text-primary">Envolia</span>
            <small className="text-body-secondary">
              SaaS tremplin pour artisans et créateurs — jamais enfermé.
            </small>
            <nav className="d-flex flex-wrap gap-3" aria-label="Liens légaux">
              <a href="/mentions-legales" className="text-body-secondary text-decoration-none">
                Mentions légales
              </a>
              <a href="/cgv" className="text-body-secondary text-decoration-none">
                CGV
              </a>
              <a href="/confidentialite" className="text-body-secondary text-decoration-none">
                Confidentialité
              </a>
            </nav>
            <small className="text-body-secondary">© 2026 Envolia</small>
          </div>
        </footer>
        <BootstrapClient />
      </body>
    </html>
  );
}
