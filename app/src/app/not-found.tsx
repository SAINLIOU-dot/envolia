import Link from "next/link";

export const metadata = { title: "Page introuvable — Envolia" };

/** 404 en français, dans la navigation du site, thème clair/sombre respecté. */
export default function PageIntrouvable() {
  return (
    <main className="container py-5 text-center" style={{ maxWidth: "36rem" }}>
      <p className="display-4 fw-bold text-primary mb-2">404</p>
      <h1 className="h3 fw-bold mb-3">Cette page est introuvable</h1>
      <p className="text-body-secondary">
        Le lien est peut-être ancien, ou la page a été déplacée. Le marché,
        vos favoris et votre boutique sont toujours là.
      </p>
      <div className="d-flex flex-wrap gap-2 justify-content-center">
        <Link href="/" className="btn btn-primary">
          Retour au marché
        </Link>
        <Link href="/aide" className="btn btn-outline-secondary">
          Centre d&apos;aide
        </Link>
      </div>
    </main>
  );
}
