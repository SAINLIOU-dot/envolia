import Link from "next/link";
import InscriptionForm from "@/components/InscriptionForm";

export const metadata = { title: "Inscription — Envolia" };

export default function Inscription() {
  return (
    <main className="bg-body-tertiary py-5">
      <div className="container" style={{ maxWidth: "40rem" }}>
        <div className="card shadow-sm border-0">
          <div className="card-body p-4">
            <h1 className="h3 fw-bold mb-4">Créer un compte</h1>
            <InscriptionForm />
            <p className="small text-body-secondary mt-4 mb-0">
              Déjà un compte ? <Link href="/connexion">Se connecter</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
