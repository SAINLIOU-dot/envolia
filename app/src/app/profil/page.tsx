import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { initiales, libelleRole, membreDepuis, nomAffiche } from "@/lib/profil";
import { FormulaireMotDePasse, FormulaireProfil } from "@/components/ProfilForm";
import { IconeBoutique, IconeCoeur, IconeGraphique, IconePanier } from "@/components/Icones";

export const metadata = { title: "Mon profil — Envolia" };
export const dynamic = "force-dynamic";

/**
 * Onglet Profil, inspiré des réseaux sociaux : couverture, avatar rond
 * chevauchant, nom, @boutique ou rôle, bio, compteurs réels, puis
 * onglets Aperçu / Modifier le profil / Sécurité / Ma boutique.
 */
export default async function Profil() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      shop: {
        include: {
          _count: { select: { products: true, orders: true, reviews: true } },
        },
      },
      _count: { select: { orders: true, favorites: true, reviews: true } },
    },
  });
  if (!user) redirect("/connexion");

  const nom = nomAffiche(user.prenom, user.nom, user.email);
  const vendeur = Boolean(user.shop);
  const compteurs = [
    { libelle: "Commandes", valeur: user._count.orders, href: "/commandes" },
    { libelle: "Favoris", valeur: user._count.favorites, href: "/favoris" },
    { libelle: "Avis donnés", valeur: user._count.reviews, href: "/commandes" },
    ...(vendeur
      ? [
          { libelle: "Produits", valeur: user.shop!._count.products, href: "/dashboard/produits" },
          { libelle: "Ventes", valeur: user.shop!._count.orders, href: "/dashboard" },
          { libelle: "Avis reçus", valeur: user.shop!._count.reviews, href: `/boutique/${user.shop!.slug}#avis` },
        ]
      : []),
  ];

  return (
    <main className="container py-4" style={{ maxWidth: "56rem" }}>
      {/* En-tête façon réseau social */}
      <section className="card shadow-sm overflow-hidden mb-4">
        <div
          className="hero-envolia"
          style={{
            height: 180,
            backgroundImage: user.couverture ? `url(${user.couverture})` : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
          aria-hidden="true"
        />
        <div className="card-body pt-0">
          <div className="d-flex flex-wrap align-items-end gap-3" style={{ marginTop: -56 }}>
            {user.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatar}
                alt={`Photo de profil de ${nom}`}
                className="rounded-circle border border-4 border-white shadow"
                style={{ width: 112, height: 112, objectFit: "cover", background: "var(--bs-body-bg)" }}
              />
            ) : (
              <span
                className="rounded-circle border border-4 border-white shadow d-inline-flex align-items-center justify-content-center text-white fw-bold"
                style={{
                  width: 112,
                  height: 112,
                  fontSize: "2rem",
                  background: "linear-gradient(120deg, #1f55c2, #5b93ff)",
                }}
                aria-hidden="true"
              >
                {initiales(nom)}
              </span>
            )}
            <div className="pb-1">
              <h1 className="h3 fw-bold mb-0">{nom}</h1>
              <p className="text-body-secondary mb-0">
                {vendeur ? `@${user.shop!.slug}` : user.email}
                {" · "}
                {membreDepuis(user.createdAt)}
              </p>
            </div>
            <span className="badge text-bg-primary ms-md-auto mb-2">{libelleRole(user.role)}</span>
          </div>
          {user.bio ? (
            <p className="mt-3 mb-0" style={{ whiteSpace: "pre-line" }}>{user.bio}</p>
          ) : (
            <p className="mt-3 mb-0 text-body-secondary">
              Pas encore de bio : ajoutez-en une dans « Modifier le profil » pour
              vous présenter aux autres membres.
            </p>
          )}
          <div className="row g-2 mt-3 text-center">
            {compteurs.map((c) => (
              <div key={c.libelle} className="col-4 col-md">
                <Link href={c.href} className="d-block rounded-3 border py-2 px-1 text-body">
                  <span className="d-block fw-bold fs-5">{c.valeur}</span>
                  <span className="small text-body-secondary">{c.libelle}</span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Onglets Bootstrap */}
      <ul className="nav nav-tabs" role="tablist">
        <li className="nav-item" role="presentation">
          <button className="nav-link active fw-semibold" data-bs-toggle="tab" data-bs-target="#profil-apercu" type="button" role="tab">
            Aperçu
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button className="nav-link fw-semibold" data-bs-toggle="tab" data-bs-target="#profil-modifier" type="button" role="tab">
            Modifier le profil
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button className="nav-link fw-semibold" data-bs-toggle="tab" data-bs-target="#profil-securite" type="button" role="tab">
            Sécurité
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button className="nav-link fw-semibold" data-bs-toggle="tab" data-bs-target="#profil-boutique" type="button" role="tab">
            Ma boutique
          </button>
        </li>
      </ul>

      <div className="tab-content card border-top-0 rounded-top-0 shadow-sm">
        <div className="tab-pane fade show active p-4" id="profil-apercu" role="tabpanel">
          <h2 className="h5 fw-bold mb-3">Mes raccourcis</h2>
          <div className="row g-3">
            {[
              { href: "/commandes", titre: "Mes commandes", texte: "Suivez vos achats et vos avis.", icone: <IconePanier taille={22} /> },
              { href: "/favoris", titre: "Mes favoris", texte: "Les produits que vous avez mis de côté.", icone: <IconeCoeur taille={22} /> },
              { href: "/messages", titre: "Mes messages", texte: "Vos conversations avec les vendeurs et clients.", icone: <IconeBoutique taille={22} /> },
              { href: "/dashboard", titre: "Tableau de bord", texte: vendeur ? "Statistiques, produits et réglages de votre boutique." : "Votre espace personnel Envolia.", icone: <IconeGraphique taille={22} /> },
            ].map((r) => (
              <div key={r.href} className="col-md-6">
                <Link href={r.href} className="card h-100 text-body carte-produit">
                  <div className="card-body d-flex gap-3 align-items-start">
                    <span className="text-primary">{r.icone}</span>
                    <span>
                      <span className="d-block fw-bold">{r.titre}</span>
                      <span className="small text-body-secondary">{r.texte}</span>
                    </span>
                  </div>
                </Link>
              </div>
            ))}
          </div>
          <dl className="row mt-4 mb-0 small">
            <dt className="col-sm-3">Adresse e-mail</dt>
            <dd className="col-sm-9">{user.email}</dd>
            <dt className="col-sm-3">Rôle</dt>
            <dd className="col-sm-9">{libelleRole(user.role)}</dd>
            <dt className="col-sm-3">Compte créé le</dt>
            <dd className="col-sm-9">
              {user.createdAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" })}
            </dd>
          </dl>
        </div>

        <div className="tab-pane fade p-4" id="profil-modifier" role="tabpanel">
          <h2 className="h5 fw-bold mb-3">Modifier le profil</h2>
          <FormulaireProfil
            prenom={user.prenom ?? ""}
            nom={user.nom ?? ""}
            bio={user.bio ?? ""}
            avatar={user.avatar ?? ""}
            couverture={user.couverture ?? ""}
            email={user.email}
          />
        </div>

        <div className="tab-pane fade p-4" id="profil-securite" role="tabpanel">
          <h2 className="h5 fw-bold mb-3">Sécurité du compte</h2>
          <FormulaireMotDePasse />
          <hr className="my-4" />
          <h3 className="h6 fw-bold">Session</h3>
          <p className="text-body-secondary small">
            Vous êtes connecté avec {user.email}. Déconnectez-vous sur les
            appareils partagés.
          </p>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button type="submit" className="btn btn-outline-danger">
              Se déconnecter
            </button>
          </form>
        </div>

        <div className="tab-pane fade p-4" id="profil-boutique" role="tabpanel">
          {vendeur ? (
            <>
              <h2 className="h5 fw-bold mb-1">{user.shop!.nom}</h2>
              <p className="text-body-secondary">
                Votre vitrine publique :{" "}
                <Link href={`/boutique/${user.shop!.slug}`}>/boutique/{user.shop!.slug}</Link>
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Link href={`/boutique/${user.shop!.slug}`} className="btn btn-primary">
                  Voir ma vitrine publique
                </Link>
                <Link href="/dashboard" className="btn btn-outline-primary">
                  Tableau de bord vendeur
                </Link>
                <Link href="/dashboard/personnalisation" className="btn btn-outline-primary">
                  Personnaliser ma vitrine
                </Link>
                <Link href="/dashboard/produits" className="btn btn-outline-primary">
                  Mes produits
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2 className="h5 fw-bold mb-2">Vous n'avez pas encore de boutique</h2>
              <p className="text-body-secondary">
                Devenez vendeur pour ouvrir votre vitrine, publier vos créations
                et vendre sur la marketplace, sans abonnement. Les conditions
                vendeur sont détaillées dans la vitrine officielle Envolia.
              </p>
              <Link href="/dashboard/devenir-vendeur" className="btn btn-primary">
                Devenir vendeur
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
