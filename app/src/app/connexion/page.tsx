import Link from "next/link";
import ConnexionForm from "@/components/ConnexionForm";

export const metadata = { title: "Connexion — Envolia" };

export default function Connexion() {
  return (
    <main className="bg-body-tertiary py-5">
      <div className="container" style={{ maxWidth: "28rem" }}>
        <div className="card shadow-sm border-0">
          <div className="card-body p-4">
            <h1 className="h3 fw-bold mb-4">Se connecter</h1>
            <ConnexionForm />
            <p className="small text-body-secondary mt-4 mb-0">
              Pas encore de compte ? <Link href="/inscription">Inscrivez-vous</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
