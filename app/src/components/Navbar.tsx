import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { nombreArticlesPanier } from "@/lib/panier";
import { prisma } from "@/lib/prisma";
import { initiales, nomAffiche } from "@/lib/profil";
import BoutonTheme from "@/components/BoutonTheme";
import {
  IconeAccueil,
  IconeCommandes,
  IconeAide,
  IconeCoeur,
  IconeMessage,
  IconePanier,
  IconeProfil,
  IconeShort,
} from "@/components/Icones";

/**
 * Navigation client épurée, façon apps marketplace : logo, icônes
 * favoris / messages / panier / profil, entrée vendeur discrète,
 * aide client dans /aide, documentation vendeur dans la vitrine officielle. Barre inférieure sur mobile.
 */
export default async function Navbar() {
  const session = await auth();
  const connecte = Boolean(session?.user);
  const articles = await nombreArticlesPanier();
  const profil = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { prenom: true, nom: true, email: true, avatar: true, role: true },
      })
    : null;

  const avatar = profil?.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={profil.avatar}
      alt=""
      width={26}
      height={26}
      className="rounded-circle"
      style={{ objectFit: "cover" }}
    />
  ) : (
    <span
      className="rounded-circle text-white d-inline-flex align-items-center justify-content-center fw-bold"
      style={{
        width: 26,
        height: 26,
        fontSize: "0.7rem",
        background: "linear-gradient(120deg, #1f55c2, #5b93ff)",
      }}
      aria-hidden="true"
    >
      {initiales(
        nomAffiche(profil?.prenom, profil?.nom, profil?.email ?? session?.user.email ?? ""),
      )}
    </span>
  );

  return (
    <>
      <nav className="navbar bg-body border-bottom sticky-top shadow-sm py-2">
        <div className="container d-flex align-items-center gap-2 flex-nowrap">
          <Link className="navbar-brand fw-bold text-primary fs-4 d-flex align-items-center gap-2 me-1" href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.png" alt="" width={34} height={34} className="rounded-3 shadow-sm" />
            <span className="d-none d-sm-inline">Envolia</span>
          </Link>

          <Link href="/shorts" className="btn btn-link btn-sm text-body-secondary text-nowrap d-inline-flex align-items-center gap-1">
            <IconeShort taille={18} /> <span className="d-none d-lg-inline">Shorts</span>
          </Link>
          <Link href="/aide" className="btn btn-link btn-sm text-body-secondary text-nowrap d-inline-flex align-items-center gap-1">
            <IconeAide taille={18} /> <span className="d-none d-lg-inline">Aide</span>
          </Link>
          <Link
            href={connecte ? "/dashboard/devenir-vendeur" : "/inscription"}
            className="btn btn-link btn-sm text-body-secondary text-nowrap d-none d-xl-inline"
          >
            {connecte ? "Ma boutique" : "Vendre"}
          </Link>

          <div className="ms-auto d-flex align-items-center gap-1 gap-md-2 flex-nowrap">
            <BoutonTheme />
            {connecte && (
              <>
                <Link href="/favoris" className="btn btn-light rounded-circle p-2 lh-1 d-none d-lg-inline-flex" aria-label="Mes favoris" title="Mes favoris">
                  <IconeCoeur taille={20} />
                </Link>
                <Link href="/messages" className="btn btn-light rounded-circle p-2 lh-1 d-none d-lg-inline-flex" aria-label="Mes messages" title="Mes messages">
                  <IconeMessage taille={20} />
                </Link>
                <Link href="/commandes" className="btn btn-light rounded-pill px-2 py-1 d-none d-lg-inline-flex align-items-center gap-1" aria-label="Mes commandes" title="Mes commandes">
                  <IconeCommandes taille={18} />
                  <span className="small fw-medium">Commandes</span>
                </Link>
              </>
            )}
            <Link href="/panier" className="btn btn-light rounded-circle p-2 lh-1 position-relative d-none d-lg-inline-flex me-1" aria-label={articles > 0 ? `Mon panier, ${articles} article${articles > 1 ? "s" : ""}` : "Mon panier"} title="Mon panier">
              <IconePanier taille={20} />
              {articles > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill text-bg-primary">
                  {articles}
                </span>
              )}
            </Link>
            {connecte ? (
              <>
                {profil?.role === "ADMIN" && (
                  <Link href="/admin" className="btn btn-dark btn-sm rounded-pill text-nowrap d-none d-xl-inline">
                    Administration
                  </Link>
                )}
                <Link href="/profil" className="btn btn-light rounded-pill p-1 pe-2 d-inline-flex align-items-center gap-1" aria-label="Mon profil">
                  {avatar}
                  <span className="small fw-medium d-none d-xl-inline">Profil</span>
                </Link>
                <form
                  action={async () => {
                    "use server";
                    await signOut({ redirectTo: "/" });
                  }}
                  className="d-none d-xl-block"
                >
                  <button type="submit" className="btn btn-outline-secondary btn-sm rounded-pill text-nowrap">
                    Déconnexion
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/connexion" className="btn btn-outline-primary btn-sm rounded-pill text-nowrap">
                  Se connecter
                </Link>
                <Link href="/inscription" className="btn btn-primary btn-sm rounded-pill text-nowrap d-none d-sm-inline">
                  S&apos;inscrire
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Barre inférieure mobile, comme Facebook / Instagram */}
      <nav className="barre-mobile d-lg-none" aria-label="Navigation principale">
        <Link href="/" aria-label="Accueil">
          <IconeAccueil taille={22} />
          <small>Accueil</small>
        </Link>
        <Link href="/shorts" aria-label="Shorts">
          <IconeShort taille={22} />
          <small>Shorts</small>
        </Link>
        <Link href={connecte ? "/favoris" : "/connexion"} aria-label="Favoris">
          <IconeCoeur taille={22} />
          <small>Favoris</small>
        </Link>
        <Link href={connecte ? "/messages" : "/connexion"} aria-label="Messages">
          <IconeMessage taille={22} />
          <small>Messages</small>
        </Link>
        <Link href="/panier" aria-label="Panier" className="position-relative">
          <IconePanier taille={22} />
          <small>Panier</small>
          {articles > 0 && (
            <span className="position-absolute top-0 start-50 translate-middle-x badge rounded-pill text-bg-primary">
              {articles}
            </span>
          )}
        </Link>
        <Link href={connecte ? "/profil" : "/connexion"} aria-label="Profil">
          {connecte ? avatar : <IconeProfil taille={22} />}
          <small>Profil</small>
        </Link>
      </nav>
    </>
  );
}
