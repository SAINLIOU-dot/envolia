import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { connecterStripe } from "@/lib/actions-panier";
import { formatPrix } from "@/lib/catalogue";
import { LIBELLES_STATUT } from "@/lib/commandes";
import { conversationsVendeur } from "@/lib/interactions";
import BadgeSiret from "@/components/BadgeSiret";
import { IconeAmpoule, IconeCoche } from "@/components/Icones";
import { conseilsVendeur } from "@/lib/conseils";
import { statistiquesVendeur } from "@/lib/statistiques";
import { stripeConfigure } from "@/lib/stripe";
import Partager from "@/components/Partager";
import { urlPartageBoutique } from "@/lib/partage";
import { urlSite } from "@/lib/seo";
import { tauxAffiches } from "@/lib/tarifs";
import { formatPct } from "@/lib/tremplin";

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

  const stats = user.shop ? await statistiquesVendeur(user.shop.id) : null;
  const conversations = user.shop
    ? await conversationsVendeur(user.shop.id, user.id)
    : [];
  const messagesNonLus = conversations.reduce((n, c) => n + c._count.messages, 0);
  const conseils = user.shop ? await conseilsVendeur(user.shop, user.id) : [];
  const taux = tauxAffiches();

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
                <h2 className="h5 card-title d-flex flex-wrap align-items-center gap-2">
                  {user.shop.nom}
                  <BadgeSiret shop={user.shop} compact />
                </h2>
                <p className="card-text text-body-secondary mb-2">
                  Vitrine :{" "}
                  <Link href={`/boutique/${user.shop.slug}`}>/boutique/{user.shop.slug}</Link>
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <Link href="/dashboard/produits" className="btn btn-primary">
                    Mes produits
                  </Link>
                  <Link href="/dashboard/produits/importer" className="btn btn-outline-primary">
                    Importer mes produits
                  </Link>
                  <Link href="/dashboard/personnalisation" className="btn btn-outline-primary">
                    Gérer ma vitrine (building)
                  </Link>
                  <Link href="/dashboard/commandes" className="btn btn-outline-primary">
                    Commandes reçues
                  </Link>
                  <Link href="/dashboard/shorts" className="btn btn-outline-primary">
                    Mes Shorts
                  </Link>
                  <Link href="/dashboard/codes-promo" className="btn btn-outline-primary">
                    Codes promo
                  </Link>
                  <Link href="/dashboard/domaine" className="btn btn-outline-primary">
                    Mon domaine
                  </Link>
                  <Link href="/dashboard/financement" className="btn btn-outline-primary">
                    Financement
                  </Link>
                  <Link href="/dashboard/sorties" className="btn btn-outline-primary">
                    Mes options de sortie
                  </Link>
                  {user.role === "ADMIN" && (
                    <Link href="/admin" className="btn btn-outline-dark">
                      Administration
                    </Link>
                  )}
                  <Link href="/dashboard/messages" className="btn btn-outline-primary">
                    Messages
                    {messagesNonLus > 0 && (
                      <span className="badge text-bg-danger ms-2">{messagesNonLus}</span>
                    )}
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
                {stats && (
                  <>
                    <div className="row g-2 text-center mb-2">
                      <div className="col-6 col-md-3">
                        <div className="border rounded p-2 h-100">
                          <div className="fw-bold">{formatPrix(stats.caTotalCents)}</div>
                          <small className="text-body-secondary">CA total</small>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="border rounded p-2 h-100">
                          <div className="fw-bold">{formatPrix(stats.ca30JoursCents)}</div>
                          <small className="text-body-secondary">CA 30 jours</small>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="border rounded p-2 h-100">
                          <div className="fw-bold">{stats.nbCommandes}</div>
                          <small className="text-body-secondary">
                            Commandes ({stats.nbCommandes30Jours} sur 30 j)
                          </small>
                        </div>
                      </div>
                      <div className="col-6 col-md-3">
                        <div className="border rounded p-2 h-100">
                          <div className="fw-bold">{formatPrix(stats.panierMoyenCents)}</div>
                          <small className="text-body-secondary">Panier moyen</small>
                        </div>
                      </div>
                    </div>
                    <p className="card-text mb-1">
                      Produits publiés : <strong>{stats.produitsPublies}</strong>
                      {" · "}brouillons : <strong>{stats.produitsBrouillons}</strong>
                    </p>
                    {stats.commandesRecentes.length > 0 && (
                      <>
                        <h3 className="h6 fw-bold mt-3">Commandes récentes</h3>
                        <ul className="list-group list-group-flush mb-2">
                          {stats.commandesRecentes.map((c) => (
                            <li
                              key={c.id}
                              className="list-group-item d-flex flex-wrap justify-content-between gap-2 px-0"
                            >
                              <span>
                                {c.numero} ·{" "}
                                {[c.client.prenom, c.client.nom].filter(Boolean).join(" ") ||
                                  c.client.email}
                              </span>
                              <span>
                                {formatPrix(c.totalCents)}{" "}
                                <span className="badge text-bg-primary">
                                  {LIBELLES_STATUT[c.statut] ?? c.statut}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </>
                )}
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
          <div className="col-12">
            <div className="card shadow-sm border-primary">
              <div className="card-body">
                <h2 className="h5 card-title">Votre envol</h2>
                <p className="card-text text-body-secondary">
                  Ce qui rend Envolia différent, à utiliser dès maintenant :
                  vos clients directs au taux réduit, le simulateur
                  d&apos;incubation, votre domaine en duplicata et vos trois
                  portes de sortie. Jamais enfermé.
                </p>
                <div className="row g-3">
                  <div className="col-md-6 col-lg-3">
                    <div className="border rounded-4 p-3 h-100 d-flex flex-column">
                      <h3 className="h6 fw-bold">
                        Amenez vos clients ({formatPct(taux.directPct)})
                      </h3>
                      <p className="small text-body-secondary flex-grow-1">
                        Partagez votre lien ou votre QR code : ces ventes
                        directes sont tracées et commissionnées à{" "}
                        {formatPct(taux.directPct)}, contre{" "}
                        {formatPct(taux.marketplacePct)} via la marketplace.
                      </p>
                      <a href="#partager" className="btn btn-sm btn-outline-primary align-self-start">
                        Mon lien et mon QR code
                      </a>
                    </div>
                  </div>
                  <div className="col-md-6 col-lg-3">
                    <div className="border rounded-4 p-3 h-100 d-flex flex-column">
                      <h3 className="h6 fw-bold">Incubation : le simulateur</h3>
                      <p className="small text-body-secondary flex-grow-1">
                        Score transparent et micro-avance indicative, en
                        lecture seule. Ce n&apos;est ni une offre de crédit,
                        ni une promesse : le financement réel viendra après
                        validation des ventes.
                      </p>
                      <Link href="/dashboard/financement" className="btn btn-sm btn-outline-primary align-self-start">
                        Voir mon score
                      </Link>
                    </div>
                  </div>
                  <div className="col-md-6 col-lg-3">
                    <div className="border rounded-4 p-3 h-100 d-flex flex-column">
                      <h3 className="h6 fw-bold">Domaine et duplicata</h3>
                      <p className="small text-body-secondary flex-grow-1">
                        Gardez votre vitrine Envolia et ajoutez votre propre
                        domaine. Activation après branchement DNS et
                        vérification manuelle.
                      </p>
                      <Link href="/dashboard/domaine" className="btn btn-sm btn-outline-primary align-self-start">
                        Brancher mon domaine
                      </Link>
                    </div>
                  </div>
                  <div className="col-md-6 col-lg-3">
                    <div className="border rounded-4 p-3 h-100 d-flex flex-column">
                      <h3 className="h6 fw-bold">Sorties et export</h3>
                      <p className="small text-body-secondary flex-grow-1">
                        Indépendance, duplicata ou migration : exports JSON,
                        CSV, Shopify et WooCommerce, demande suivie, rien
                        d&apos;automatique.
                      </p>
                      <Link href="/dashboard/sorties" className="btn btn-sm btn-outline-primary align-self-start">
                        Mes options de sortie
                      </Link>
                    </div>
                  </div>
                </div>
                <p className="small text-body-secondary mt-3 mb-0">
                  Toute la documentation vendeur, à partager à un
                  partenaire :{" "}
                  <Link href="/vitrine-envolia">
                    la vitrine officielle Envolia
                  </Link>
                  .
                </p>
              </div>
            </div>
          </div>
          <div className="col-12" id="partager">
            <div className="card shadow-sm">
              <div className="card-body">
                <h2 className="h5 card-title">Partager ma boutique</h2>
                <p className="card-text text-body-secondary">
                  Votre lien personnel : les clients qui arrivent par ce lien
                  ou ce QR code sont reconnus comme amenés par vous.
                </p>
                <Partager
                  url={urlPartageBoutique(urlSite(), user.shop.slug)}
                  texte={`Découvrez ${user.shop.nom}, ma boutique sur Envolia`}
                  avecQr
                  nomFichierQr={`qr-${user.shop.slug}.png`}
                />
              </div>
            </div>
          </div>
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-body">
                <h2 className="h5 card-title d-flex align-items-center gap-2">
                  <IconeAmpoule taille={20} /> Conseils pour vendre plus
                </h2>
                {conseils.length === 0 ? (
                  <p className="card-text mb-0 d-flex align-items-center gap-2">
                    <IconeCoche taille={18} /> Tout est en ordre : vitrine complète,
                    produits publiés et réglages au point. Continuez comme ça !
                  </p>
                ) : (
                  <ul className="list-group list-group-flush">
                    {conseils.map((conseil) => (
                      <li
                        key={conseil.id}
                        className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 px-0"
                      >
                        <div style={{ maxWidth: "42rem" }}>
                          <div className="fw-semibold">{conseil.titre}</div>
                          <small className="text-body-secondary">{conseil.explication}</small>
                        </div>
                        <Link href={conseil.lien} className="btn btn-sm btn-outline-primary">
                          {conseil.libelleLien}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-body">
                <h2 className="h5 card-title">Vos données, jamais enfermées</h2>
                <p className="card-text text-body-secondary">
                  Exportez à tout moment l&apos;intégralité de votre boutique :
                  produits, commandes et thème/blocs de votre vitrine. C&apos;est
                  la base de vos trois options de sortie.
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <a href="/api/export?format=json" className="btn btn-primary">
                    Export complet (JSON)
                  </a>
                  <a href="/api/export?format=csv-produits" className="btn btn-outline-primary">
                    Produits (CSV)
                  </a>
                  <a href="/api/export?format=csv-commandes" className="btn btn-outline-primary">
                    Commandes (CSV)
                  </a>
                  <a href="/api/export?format=shopify" className="btn btn-outline-primary">
                    Produits Shopify (CSV)
                  </a>
                  <a href="/api/export?format=woocommerce" className="btn btn-outline-primary">
                    Produits WooCommerce (CSV)
                  </a>
                  <Link href="/dashboard/sorties" className="btn btn-outline-secondary">
                    Mes options de sortie
                  </Link>
                </div>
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
