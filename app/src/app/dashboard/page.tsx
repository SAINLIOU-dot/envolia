import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { connecterStripe } from "@/lib/actions-panier";
import { stripeConfigure } from "@/lib/stripe";

export const metadata = { title: "Tableau de bord — Envolia" };
// Lit la session et la base à chaque requête : jamais au build.
export const dynamic = "force-dynamic";

const LIBELLES_ROLE: Record<string, string> = {
  CLIENT: "Client",
  SELLER: "Vendeur",
  INCUBATED_SELLER: "Vendeur incubé",
  ADMIN: "Administrateur",
};

export default async function Dashboard() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");

  // Rôle et boutique relus en base : toujours à jour après la bascule vendeur.
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { shop: { include: { _count: { select: { products: true, orders: true } } } } },
  });
  if (!user) redirect("/connexion");

  return (
    <main className="container py-4">
      <h1 className="h3 fw-bold mb-1">
        Bonjour{user.prenom ? ` ${user.prenom}` : ""}
      </h1>
      <p className="text-body-secondary">
        Compte {user.email} · rôle :{" "}
        <span className="badge text-bg-primary">{LIBELLES_ROLE[user.role] ?? user.role}</span>
      </p>

      {user.shop ? (
        <div className="row g-4 mt-2">
          <div className="col-lg-6">
            <div className="card h-100 shadow-sm">
              <div className="card-body">
                <h2 className="h5 card-title">{user.shop.nom}</h2>
                <p className="card-text text-body-secondary mb-2">
                  Vitrine :{" "}
                  <Link href={`/boutique/${user.shop.slug}`}>/boutique/{user.shop.slug}</Link>
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <Link href="/dashboard/produits" className="btn btn-primary">
                    Mes produits
                  </Link>
                  <Link href="/dashboard/personnalisation" className="btn btn-outline-primary">
                    Gérer ma vitrine (building)
                  </Link>
                  <Link href="/dashboard/commandes" className="btn btn-outline-primary">
                    Commandes reçues
                  </Link>
                </div>
                {user.shop.siret && (
                  <p className="card-text text-body-secondary mb-0">
                    SIRET : {user.shop.siret}
                  </p>
                )}
              </div>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="card h-100 shadow-sm">
              <div className="card-body">
                <h2 className="h5 card-title">Vue d&apos;ensemble</h2>
                <p className="card-text mb-1">
                  Produits enregistrés : <strong>{user.shop._count.products}</strong>
                </p>
                <p className="card-text mb-0">
                  Commandes reçues : <strong>{user.shop._count.orders}</strong>
                </p>
                <hr />
                <h3 className="h6 fw-bold">Paiement Stripe Connect</h3>
                {stripeConfigure() ? (
                  <>
                    <p className="small text-body-secondary">
                      Statut :{" "}
                      <strong>
                        {user.shop.stripeStatut === "actif"
                          ? "actif — vous pouvez recevoir des paiements"
                          : user.shop.stripeStatut === "en_cours"
                            ? "onboarding en cours"
                            : "non connecté"}
                      </strong>
                    </p>
                    {user.shop.stripeStatut !== "actif" && (
                      <form action={connecterStripe}>
                        <button className="btn btn-primary" type="submit">
                          Connecter mon compte Stripe
                        </button>
                      </form>
                    )}
                  </>
                ) : (
                  <p className="small text-body-secondary mb-0">
                    Mode simulation : les clés Stripe ne sont pas encore
                    renseignées, les commandes sont « payées (simulation) ».
                    L&apos;onboarding Stripe Connect s&apos;activera avec les clés.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="card border-0 shadow-sm mt-3" style={{ maxWidth: "40rem" }}>
          <div className="card-body p-4">
            <h2 className="h5 fw-bold">Vous êtes client — et si vous vendiez ?</h2>
            <p className="text-body-secondary">
              Basculez en vendeur sans perdre votre compte : il suffit du nom de
              votre boutique et de votre SIRET.
            </p>
            <Link href="/dashboard/devenir-vendeur" className="btn btn-primary btn-lg">
              Devenir vendeur
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
