import { redirect } from "next/navigation";
import DevenirVendeurForm from "@/components/DevenirVendeurForm";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Devenir vendeur — Envolia" };
export const dynamic = "force-dynamic";

export default async function DevenirVendeur() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { shop: true },
  });
  if (!user) redirect("/connexion");
  if (user.shop) redirect("/dashboard"); // déjà vendeur

  return (
    <main className="bg-body-tertiary py-5">
      <div className="container" style={{ maxWidth: "32rem" }}>
        <div className="card shadow-sm border-0">
          <div className="card-body p-4">
            <h1 className="h3 fw-bold mb-2">Ouvrir ma vitrine</h1>
            <p className="text-body-secondary">
              Votre compte client devient un compte vendeur, sans rien perdre.
            </p>
            <DevenirVendeurForm />
          </div>
        </div>
      </div>
    </main>
  );
}
