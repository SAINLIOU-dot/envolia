"use client";

export default function Erreur({ reset }: { reset: () => void }) {
  return (
    <main className="container py-5 text-center" style={{ maxWidth: "36rem" }}>
      <h1 className="h3 fw-bold mb-3">Un souci est survenu</h1>
      <p className="text-body-secondary">
        La page n&apos;a pas pu s&apos;afficher. Vos données sont en sécurité.
        Réessayez dans un instant ; si le problème persiste, revenez à
        l&apos;accueil.
      </p>
      <div className="d-flex gap-2 justify-content-center">
        <button type="button" className="btn btn-primary" onClick={reset}>
          Réessayer
        </button>
        <a href="/" className="btn btn-outline-secondary">
          Retour à l&apos;accueil
        </a>
      </div>
    </main>
  );
}
