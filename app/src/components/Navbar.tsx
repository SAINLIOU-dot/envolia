import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { nombreArticlesPanier } from "@/lib/panier";

export default async function Navbar() {
  const session = await auth();
  const connecte = Boolean(session?.user);
  const articles = await nombreArticlesPanier();

  return (
    <nav className="navbar navbar-expand-lg bg-body border-bottom sticky-top shadow-sm">
      <div className="container">
        <Link className="navbar-brand fw-bold text-primary fs-4 d-flex align-items-center gap-2" href="/">
          {/* Icône de marque arrondie, servie depuis src/app/icon.png */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.png" alt="" width={34} height={34} className="rounded-3 shadow-sm" />
          Envolia
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#menu"
          aria-controls="menu"
          aria-expanded="false"
          aria-label="Ouvrir le menu"
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="menu">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <Link className="nav-link text-nowrap fw-medium" href="/#decouvrir">
                Découvrir
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link text-nowrap fw-medium" href="/#vendeur">
                Devenir vendeur
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link text-nowrap fw-medium" href="/tremplin">
                Le tremplin
              </Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link text-nowrap fw-medium" href="/tarifs">
                Tarifs
              </Link>
            </li>
          </ul>
          <div className="d-flex gap-2 align-items-center flex-nowrap">
            <Link href="/panier" className="btn btn-outline-primary btn-sm text-nowrap">
              Panier{" "}
              <span className="badge text-bg-primary ms-1">{articles}</span>
            </Link>
            {connecte && (
              <>
                <Link href="/commandes" className="btn btn-outline-secondary btn-sm text-nowrap">
                  Mes commandes
                </Link>
                <Link href="/favoris" className="btn btn-outline-secondary btn-sm text-nowrap">
                  Favoris
                </Link>
                <Link href="/messages" className="btn btn-outline-secondary btn-sm text-nowrap">
                  Messages
                </Link>
              </>
            )}
          </div>
          {connecte ? (
            <div className="d-flex gap-2 align-items-center flex-nowrap">
              <span className="badge text-bg-light border d-none d-xl-inline">{session?.user.role}</span>
              <Link href="/dashboard" className="btn btn-outline-primary btn-sm text-nowrap">
                Mon tableau de bord
              </Link>
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <button type="submit" className="btn btn-primary btn-sm text-nowrap">
                  Déconnexion
                </button>
              </form>
            </div>
          ) : (
            <div className="d-flex gap-2">
              <Link href="/connexion" className="btn btn-outline-primary">
                Se connecter
              </Link>
              <Link href="/inscription" className="btn btn-primary">
                Devenir vendeur
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
