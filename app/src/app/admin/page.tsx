import Link from "next/link";
import {
  LIBELLES_ROLE,
  ROLES,
  etatServicesAdmin,
  listerBoutiquesAdmin,
  listerCommandesAdmin,
  listerDemandesSortieAdmin,
  listerDomainesAdmin,
  listerAvisAdmin,
  listerJournalAdmin,
  listerUtilisateursAdmin,
  vuePlateforme,
} from "@/lib/admin";
import {
  activerDomaine,
  adminConnecte,
  changerRole,
  changerStatutSortie,
  desactiverDomaine,
  modifierSectionVitrine,
  supprimerAvis,
  supprimerCommandeSimulation,
  supprimerUtilisateur,
} from "@/lib/actions-admin";
import { sectionsVitrineAdmin } from "@/lib/vitrine-officielle-db";
import { formatPrix } from "@/lib/catalogue";
import { LIBELLES_STATUT } from "@/lib/commandes";
import {
  LIBELLES_OPTION_SORTIE,
  LIBELLES_STATUT_SORTIE,
} from "@/lib/sorties";
import RevelerEmail from "@/components/RevelerEmail";
import {
  IconeBoutique, IconeCommandes, IconeGraphique, IconeJournal,
  IconePortefeuille, IconeRecherche, IconeServices, IconeSortie,
  IconeEtoile, IconeUtilisateurs, IconeVueEnsemble,
} from "@/components/Icones";

export const metadata = { title: "Administration — Envolia" };
export const dynamic = "force-dynamic";

const SECTIONS = [
  ["vue", "Vue d'ensemble", IconeVueEnsemble],
  ["utilisateurs", "Utilisateurs", IconeUtilisateurs],
  ["boutiques", "Boutiques", IconeBoutique],
  ["commandes", "Commandes", IconeCommandes],
  ["avis", "Avis", IconeEtoile],
  ["services", "Services", IconeServices],
  ["sorties", "Demandes de sortie", IconeSortie],
  ["vitrine", "Vitrine officielle", IconeGraphique],
  ["journal", "Journal d'audit", IconeJournal],
] as const;

const BADGES_ROLE: Record<string, string> = {
  ADMIN: "badge-role-admin",
  SELLER: "badge-role-vendeur",
  INCUBATED_SELLER: "badge-role-incube",
  CLIENT: "badge-role-client",
};

function BadgeRole({ role }: { role: string }) {
  return (
    <span className={`badge rounded-pill ${BADGES_ROLE[role] ?? "badge-role-client"}`}>
      {LIBELLES_ROLE[role] ?? role}
    </span>
  );
}

function EtatVide({ texte }: { texte: string }) {
  return (
    <div className="admin-vide">
      <span className="admin-icone"><IconeRecherche taille={22} /></span>
      <p className="mb-0 fw-semibold">{texte}</p>
    </div>
  );
}


const BADGES_SORTIE: Record<string, string> = {
  DEMANDEE: "text-bg-warning",
  EN_COURS: "text-bg-info",
  TERMINEE: "text-bg-success",
  ANNULEE: "text-bg-secondary",
};

const LIBELLES_SOURCE: Record<string, string> = {
  MARKETPLACE: "Marketplace",
  DIRECT: "Direct (partage)",
  DOMAINE: "Domaine propre",
};

const LIBELLES_ACTION: Record<string, string> = {
  "role.change": "Changement de rôle",
  "domaine.activer": "Activation de domaine",
  "domaine.desactiver": "Désactivation de domaine",
  "sortie.statut": "Statut de demande de sortie",
  "email.reveler": "Révélation d'e-mail",
  "vitrine.modifier": "Vitrine officielle modifiée",
};

function GraphiqueBarres({
  titre,
  serie,
}: {
  titre: string;
  serie: { jour: string; total: number }[];
}) {
  const max = Math.max(1, ...serie.map((s) => s.total));
  const total = serie.reduce((n, s) => n + s.total, 0);
  return (
    <div className="card admin-carte h-100">
      <div className="card-body">
        <h3 className="h6 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconeGraphique taille={18} /></span>
          {titre} <span className="text-body-secondary">({total} sur 30 jours)</span>
        </h3>
        <div
          className="d-flex align-items-end gap-1"
          style={{ height: 90 }}
          role="img"
          aria-label={`${titre} : ${total} sur les 30 derniers jours`}
        >
          {serie.map((s) => (
            <div
              key={s.jour}
              title={`${s.jour} : ${s.total}`}
              className="flex-fill rounded-top"
              style={{
                height: `${Math.max(3, (s.total / max) * 100)}%`,
                backgroundColor: s.total > 0 ? "#2f6fed" : "var(--bs-border-color)",
                minWidth: 3,
              }}
            />
          ))}
        </div>
        <div className="d-flex justify-content-between small text-body-secondary mt-1">
          <span>{serie[0]?.jour}</span>
          <span>{serie[serie.length - 1]?.jour}</span>
        </div>
      </div>
    </div>
  );
}

function Pagination({
  section,
  page,
  nbPages,
  params,
}: {
  section: string;
  page: number;
  nbPages: number;
  params: Record<string, string | undefined>;
}) {
  if (nbPages <= 1) return null;
  const lien = (p: number) => {
    const q = new URLSearchParams({ section, page: String(p) });
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    return `/admin?${q.toString()}`;
  };
  return (
    <nav aria-label="Pagination" className="d-flex gap-2 align-items-center mt-3">
      {page > 1 && (
        <Link href={lien(page - 1)} className="btn btn-sm btn-outline-secondary">
          Précédent
        </Link>
      )}
      <span className="small text-body-secondary">
        Page {page} / {nbPages}
      </span>
      {page < nbPages && (
        <Link href={lien(page + 1)} className="btn btn-sm btn-outline-secondary">
          Suivant
        </Link>
      )}
    </nav>
  );
}

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  // Rôle relu en base ; tout non-admin est redirigé vers l'accueil avec message.
  const admin = await adminConnecte();
  const sp = await searchParams;
  const section = SECTIONS.some(([id]) => id === sp.section)
    ? (sp.section as string)
    : "vue";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  return (
    <main className="container-fluid px-3 px-lg-4 py-4">
      <div className="admin-entete d-flex flex-wrap justify-content-between align-items-center gap-3 p-4 mb-4">
        <div className="d-flex align-items-center gap-3">
          <span className="admin-icone bg-white bg-opacity-25 text-white"><IconeServices taille={22} /></span>
          <div>
            <h1 className="h3 fw-bold mb-0">Console d&apos;administration</h1>
            <small className="text-body-secondary">
              Supervision des données, des services et des statistiques
              d&apos;Envolia.
            </small>
          </div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <BadgeRole role={admin.role} />
          <Link href="/dashboard" className="btn btn-light">
            Mon tableau de bord
          </Link>
        </div>
      </div>

      {sp.erreur && (
        <div className="alert alert-danger" role="alert">{sp.erreur}</div>
      )}
      {sp.role && (
        <div className="alert alert-success" role="alert">
          Rôle mis à jour (action journalisée).
        </div>
      )}
      {sp.sortie && (
        <div className="alert alert-success" role="alert">
          Statut de la demande de sortie mis à jour.
        </div>
      )}
      {sp.vitrine && (
        <div className="alert alert-success" role="alert">
          Section de la vitrine officielle mise à jour (action journalisée).
        </div>
      )}
      {sp.supprime && (
        <div className="alert alert-success" role="alert">
          Suppression effectuée et journalisée (compte, avis ou commande
          simulation). C&apos;est définitif.
        </div>
      )}
      {sp.domaine && (
        <div className="alert alert-success" role="alert">
          Domaine {sp.domaine === "actif" ? "activé : il sert maintenant la vitrine du vendeur." : "remis en attente."}
        </div>
      )}

      <div className="row g-4">
        <div className="col-md-3 col-lg-2">
          <nav className="admin-nav card admin-carte p-2" aria-label="Sections d'administration">
            <ul className="nav nav-pills flex-column gap-1">
              {SECTIONS.map(([id, libelle, Icone]) => (
                <li className="nav-item" key={id}>
                  <Link
                    href={`/admin?section=${id}`}
                    className={`nav-link ${section === id ? "active" : ""}`}
                    aria-current={section === id ? "page" : undefined}
                  >
                    <Icone taille={18} />
                    {libelle}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="col-md-9 col-lg-10" style={{ minWidth: 0 }}>
          {section === "vue" && <SectionVue role={admin.role} />}
          {section === "utilisateurs" && (
            <SectionUtilisateurs
              role={admin.role}
              adminId={admin.id}
              recherche={sp.q}
              page={page}
            />
          )}
          {section === "boutiques" && <SectionBoutiques role={admin.role} />}
          {section === "commandes" && (
            <SectionCommandes
              role={admin.role}
              statut={sp.statut}
              source={sp.source}
              page={page}
            />
          )}
          {section === "avis" && <SectionAvis role={admin.role} />}
          {section === "services" && <SectionServices role={admin.role} />}
          {section === "sorties" && <SectionSorties role={admin.role} />}
          {section === "vitrine" && <SectionVitrine />}
          {section === "journal" && (
            <SectionJournal role={admin.role} page={page} />
          )}
        </div>
      </div>
    </main>
  );
}

async function SectionVue({ role }: { role: string }) {
  const vue = await vuePlateforme(role);
  const tuiles: [string, string][] = [
    ["Utilisateurs", String(vue.nbUtilisateurs)],
    ["Vendeurs", String(vue.nbVendeurs)],
    ["Boutiques", String(vue.nbBoutiques)],
    ["Produits publiés", String(vue.produitsPublies)],
    ["Produits en brouillon", String(vue.produitsBrouillons)],
    ["Commandes", String(vue.nbCommandes)],
    ["Messages (non lus)", `${vue.nbMessages} (${vue.messagesNonLus})`],
    ["Avis", String(vue.nbAvis)],
    ["Favoris", String(vue.nbFavoris)],
    ["Sorties en attente", String(vue.sortiesEnAttente)],
    ["Domaines en attente", String(vue.domainesEnAttente)],
  ];
  return (
    <>
      <div className="row g-3 mb-4">
        {tuiles.map(([libelle, valeur], i) => {
          const Icone = [IconeUtilisateurs, IconeBoutique, IconeBoutique, IconeGraphique, IconeGraphique, IconeCommandes, IconeJournal, IconeGraphique, IconeVueEnsemble, IconeSortie, IconeServices][i] ?? IconeVueEnsemble;
          const alerte = (libelle.includes("attente") || libelle.includes("non lus")) && !valeur.startsWith("0");
          return (
            <div className="col-6 col-md-4 col-xl-3" key={libelle}>
              <div className="card admin-carte admin-kpi h-100">
                <div className="card-body d-flex flex-wrap align-items-center gap-2 gap-md-3">
                  <span className={`admin-icone ${alerte ? "bg-warning-subtle text-warning-emphasis" : ""}`}><Icone taille={20} /></span>
                  <div>
                    <div className="valeur">{valeur}</div>
                    <small className="text-body-secondary fw-semibold">{libelle}</small>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <div className="card admin-carte h-100">
            <div className="card-body">
              <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconePortefeuille taille={18} /></span>CA plateforme réel (Stripe)</h2>
              <p className="mb-1">
                <strong>{formatPrix(vue.reel.caCents)}</strong> hors frais de
                port · {vue.reel.nbCommandes} commande(s) payée(s)
              </p>
              <p className="text-body-secondary mb-0">
                Commissions encaissées : {formatPrix(vue.reel.commissionCents)}
              </p>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card admin-carte h-100">
            <div className="card-body">
              <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone bg-warning-subtle text-warning-emphasis"><IconePortefeuille taille={18} /></span>CA en simulation</h2>
              <p className="mb-1">
                <strong>{formatPrix(vue.simulation.caCents)}</strong> hors
                frais de port · {vue.simulation.nbCommandes} commande(s)
                simulée(s)
              </p>
              <p className="text-body-secondary mb-0">
                Argent fictif tant que Stripe n&apos;est pas branché : ne
                jamais le compter comme encaissé (garde-fou financement).
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <GraphiqueBarres titre="Inscriptions" serie={vue.inscriptions30j} />
        </div>
        <div className="col-md-6">
          <GraphiqueBarres titre="Commandes" serie={vue.commandes30j} />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-md-6">
          <div className="card admin-carte h-100">
            <div className="card-body">
              <h2 className="h5 card-title">Utilisateurs par rôle</h2>
              <ul className="list-unstyled mb-0">
                {vue.utilisateursParRole.map((r) => (
                  <li key={r.role} className="d-flex justify-content-between">
                    <span>{r.libelle}</span>
                    <strong>{r.total}</strong>
                  </li>
                ))}
              </ul>
              <h3 className="h6 mt-3">Sources des commandes</h3>
              {vue.sourcesCommandes.length === 0 ? (
                <p className="text-body-secondary mb-0">Aucune commande.</p>
              ) : (
                vue.sourcesCommandes.map((s) => (
                  <div key={s.libelle} className="mb-2">
                    <div className="d-flex justify-content-between small">
                      <span>{s.libelle}</span>
                      <span>{s.total} · {s.pct} %</span>
                    </div>
                    <div className="progress" style={{ height: 8 }}>
                      <div
                        className="progress-bar"
                        style={{ width: `${s.pct}%`, backgroundColor: "#2f6fed" }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card admin-carte h-100">
            <div className="card-body">
              <h2 className="h5 card-title">
                Commissions par source (commandes payées)
              </h2>
              <p className="small text-body-secondary">
                Grille {vue.taux.enVigueur ? "en vigueur" : "décidée (environnement non réglé)"} :{" "}
                {vue.taux.marketplacePct} % marketplace, {vue.taux.directPct} %
                direct, jamais sur les frais de port.
              </p>
              {vue.commissions.length === 0 ? (
                <p className="text-body-secondary mb-0">
                  Aucune commande payée pour l&apos;instant.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm table-hover align-middle mb-0 admin-table">
                    <thead className="table-light">
                      <tr>
                        <th scope="col">Source</th>
                        <th scope="col">Base</th>
                        <th scope="col">Estimée</th>
                        <th scope="col">Figée</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vue.commissions.map((c) => (
                        <tr key={c.source}>
                          <td>
                            {LIBELLES_SOURCE[c.source] ?? c.source}
                            <div className="small text-body-secondary">
                              {c.nbCommandes} cmd · {c.tauxPct} %
                            </div>
                          </td>
                          <td>{formatPrix(c.baseCents)}</td>
                          <td>{formatPrix(c.estimeeCents)}</td>
                          <td>{formatPrix(c.figeeCents)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="small text-body-secondary mt-2 mb-0">
                « Estimée » recalcule à la grille actuelle ; « figée » est la
                commission enregistrée à chaque commande, référence comptable.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

async function SectionUtilisateurs({
  role,
  adminId,
  recherche,
  page,
}: {
  role: string;
  adminId: string;
  recherche?: string;
  page: number;
}) {
  const { utilisateurs, total, nbPages } = await listerUtilisateursAdmin(
    role,
    { recherche, page },
  );
  return (
    <div className="card admin-carte">
      <div className="card-body">
        <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconeUtilisateurs taille={18} /></span>Utilisateurs ({total})</h2>
        <form method="get" className="d-flex gap-2 mb-3" role="search">
          <input type="hidden" name="section" value="utilisateurs" />
          <input
            type="search"
            name="q"
            defaultValue={recherche ?? ""}
            className="form-control"
            placeholder="Rechercher un e-mail, un nom, une boutique…"
            aria-label="Rechercher un utilisateur"
          />
          <button type="submit" className="btn btn-primary">Chercher</button>
        </form>
        {utilisateurs.length === 0 ? (
          <EtatVide texte="Aucun utilisateur trouvé." />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 admin-table">
              <thead className="table-light">
                <tr>
                  <th scope="col">Compte</th>
                  <th scope="col">Rôle</th>
                  <th scope="col">Boutique</th>
                  <th scope="col">Activité</th>
                  <th scope="col">Inscrit le</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {utilisateurs.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="fw-semibold">
                        {[u.prenom, u.nom].filter(Boolean).join(" ") || "—"}
                        {u.id === adminId && (
                          <span className="badge rounded-pill text-bg-primary ms-1">vous</span>
                        )}
                      </div>
                      <RevelerEmail
                        utilisateurId={u.id}
                        emailMasque={u.emailMasque}
                      />
                    </td>
                    <td>
<BadgeRole role={u.role} />
                    </td>
                    <td>
                      {u.shop ? (
                        <Link href={`/boutique/${u.shop.slug}`}>{u.shop.nom}</Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="small">
                      {u._count.orders} cmd · {u._count.reviews} avis ·{" "}
                      {u._count.favorites} fav.
                    </td>
                    <td>{u.createdAt.toLocaleDateString("fr-FR")}</td>
                    <td>
                      {u.id === adminId ? (
                        <span className="small text-body-secondary">
                          Votre rôle ne se modifie pas ici.
                        </span>
                      ) : (
                        <form
                          action={changerRole.bind(null, u.id)}
                          className="d-flex gap-1"
                        >
                          <select
                            name="role"
                            className="form-select form-select-sm"
                            defaultValue={u.role}
                            aria-label={`Nouveau rôle pour ${u.emailMasque}`}
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {LIBELLES_ROLE[r]}
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="btn btn-sm btn-primary">
                            OK
                          </button>
                        </form>
                      )}
                      {u.id !== adminId && u.role !== "ADMIN" && (
                        <form
                          action={supprimerUtilisateur.bind(null, u.id)}
                          className="d-flex align-items-center gap-2 mt-2"
                        >
                          <label className="form-check-label small">
                            <input
                              type="checkbox"
                              name="confirme"
                              required
                              className="form-check-input me-1"
                            />
                            Je confirme
                          </label>
                          <button
                            type="submit"
                            className="btn btn-sm btn-outline-danger"
                          >
                            Supprimer le compte
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          section="utilisateurs"
          page={page}
          nbPages={nbPages}
          params={{ q: recherche }}
        />
        <p className="small text-body-secondary mt-2 mb-0">
          Garde-fous : impossible de modifier son propre rôle ni de retirer
          le dernier administrateur. La suppression d&apos;un compte est
          définitive (boutique, produits, commandes simulation, avis et
          messages compris) et refusée si le compte a une commande réelle,
          un financement, un Stripe actif ou une trace dans le journal.
          Chaque action est journalisée.
        </p>
      </div>
    </div>
  );
}

async function SectionBoutiques({ role }: { role: string }) {
  const [boutiques, domaines] = await Promise.all([
    listerBoutiquesAdmin(role),
    listerDomainesAdmin(role),
  ]);
  return (
    <>
      <div className="card admin-carte mb-4">
        <div className="card-body">
          <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconeBoutique taille={18} /></span>Boutiques ({boutiques.length})</h2>
          {boutiques.length === 0 ? (
            <EtatVide texte="Aucune boutique." />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 admin-table">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Boutique</th>
                    <th scope="col">Vendeur</th>
                    <th scope="col">SIRET</th>
                    <th scope="col">Produits</th>
                    <th scope="col">Commandes</th>
                    <th scope="col">CA (hors port)</th>
                    <th scope="col">Domaine</th>
                    <th scope="col">Stripe</th>
                  </tr>
                </thead>
                <tbody>
                  {boutiques.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <Link href={`/boutique/${b.slug}`}>{b.nom}</Link>
                        <div className="small text-body-secondary">
                          /boutique/{b.slug}
                        </div>
                      </td>
                      <td>
                        <RevelerEmail
                          utilisateurId={b.owner.id}
                          emailMasque={b.owner.email}
                        />
                      </td>
                      <td>
                        {b.siret ?? "—"}{" "}
                        {b.siretVerifie && (
                          <span className="badge rounded-pill text-bg-success">vérifié</span>
                        )}
                      </td>
                      <td>{b._count.products}</td>
                      <td>{b._count.orders}</td>
                      <td>{formatPrix(b.caCents)}</td>
                      <td className="small">
                        {b.domains.length === 0
                          ? "—"
                          : b.domains.map((d) => (
                              <div key={d.hostname}>
                                {d.hostname}{" "}
                                <span
                                  className={`badge ${d.statut === "actif" && d.verifie ? "text-bg-success" : "text-bg-warning"}`}
                                >
                                  {d.statut === "actif" && d.verifie ? "actif" : "en attente"}
                                </span>
                              </div>
                            ))}
                      </td>
                      <td>{{ actif: "Actif", en_cours: "En cours", non_connecte: "Non connecté" }[b.stripeStatut] ?? b.stripeStatut}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card admin-carte">
        <div className="card-body">
          <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconeServices taille={18} /></span>Domaines vendeurs</h2>
          {domaines.length === 0 ? (
            <EtatVide texte="Aucun domaine enregistré par les vendeurs." />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 admin-table">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Domaine</th>
                    <th scope="col">Boutique</th>
                    <th scope="col">État</th>
                    <th scope="col">Depuis le</th>
                    <th scope="col" className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {domaines.map((d) => {
                    const actif = d.statut === "actif" && d.verifie;
                    return (
                      <tr key={d.id}>
                        <td className="fw-semibold">{d.hostname}</td>
                        <td>
                          <Link href={`/boutique/${d.shop.slug}`}>{d.shop.nom}</Link>
                        </td>
                        <td>
                          {actif ? (
                            <span className="badge rounded-pill text-bg-success">Actif</span>
                          ) : (
                            <span className="badge rounded-pill text-bg-warning">
                              En attente (DNS + Vercel à vérifier)
                            </span>
                          )}
                        </td>
                        <td>{d.createdAt.toLocaleDateString("fr-FR")}</td>
                        <td className="text-end">
                          {actif ? (
                            <form action={desactiverDomaine.bind(null, d.id)}>
                              <button type="submit" className="btn btn-sm btn-outline-danger">
                                Désactiver
                              </button>
                            </form>
                          ) : (
                            <form action={activerDomaine.bind(null, d.id)}>
                              <button type="submit" className="btn btn-sm btn-success">
                                Vérifier et activer
                              </button>
                            </form>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="small text-body-secondary mt-2 mb-0">
            N&apos;activez qu&apos;après avoir branché le domaine côté
            hébergeur et constaté la propagation DNS (CNAME + TXT du vendeur).
          </p>
        </div>
      </div>
    </>
  );
}

async function SectionCommandes({
  role,
  statut,
  source,
  page,
}: {
  role: string;
  statut?: string;
  source?: string;
  page: number;
}) {
  const { commandes, total, nbPages } = await listerCommandesAdmin(role, {
    statut,
    source,
    page,
  });
  return (
    <div className="card admin-carte">
      <div className="card-body">
        <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconeCommandes taille={18} /></span>Commandes ({total})</h2>
        <form method="get" className="d-flex flex-wrap gap-2 mb-3">
          <input type="hidden" name="section" value="commandes" />
          <select
            name="statut"
            className="form-select w-auto"
            defaultValue={statut ?? ""}
            aria-label="Filtrer par statut"
          >
            <option value="">Tous les statuts</option>
            {Object.entries(LIBELLES_STATUT).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <select
            name="source"
            className="form-select w-auto"
            defaultValue={source ?? ""}
            aria-label="Filtrer par source"
          >
            <option value="">Toutes les sources</option>
            {Object.entries(LIBELLES_SOURCE).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary">Filtrer</button>
        </form>
        {commandes.length === 0 ? (
<EtatVide texte="Aucune commande avec ces filtres." />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 admin-table">
              <thead className="table-light">
                <tr>
                  <th scope="col">Numéro</th>
                  <th scope="col">Boutique / client</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Source</th>
                  <th scope="col">Paiement</th>
                  <th scope="col">Total</th>
                  <th scope="col">Commission</th>
                  <th scope="col">Date</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {commandes.map((c) => (
                  <tr key={c.id}>
                    <td className="fw-semibold">
                      {c.numero}
                      <div className="small text-body-secondary">
                        {c._count.items} article(s)
                      </div>
                    </td>
                    <td>
                      <Link href={`/boutique/${c.shop.slug}`}>{c.shop.nom}</Link>
                      <div className="small text-body-secondary">{c.client.email}</div>
                    </td>
                    <td><span className="badge rounded-pill text-bg-light border">{LIBELLES_STATUT[c.statut] ?? c.statut}</span></td>
                    <td>
                      {LIBELLES_SOURCE[c.source] ?? c.source}
                      {c.sourceDetail && (
                        <div className="small text-body-secondary">{c.sourceDetail}</div>
                      )}
                    </td>
                    <td>
                      {c.modePaiement === "stripe" ? (
                        <span className="badge rounded-pill text-bg-success">Stripe réel</span>
                      ) : (
                        <span className="badge rounded-pill text-bg-warning">Simulation</span>
                      )}
                    </td>
                    <td>
                      {formatPrix(c.totalCents)}
                      <div className="small text-body-secondary">
                        port {formatPrix(c.fraisPortCents)}
                        {c.remiseCents > 0 && ` · remise −${formatPrix(c.remiseCents)}`}
                      </div>
                    </td>
                    <td>{formatPrix(c.commissionCents)}</td>
                    <td>{c.createdAt.toLocaleDateString("fr-FR")}</td>
                    <td>
                      {c.modePaiement === "simulation" ? (
                        <form
                          action={supprimerCommandeSimulation.bind(null, c.id)}
                          className="d-flex align-items-center gap-2"
                        >
                          <label className="form-check-label small">
                            <input
                              type="checkbox"
                              name="confirme"
                              required
                              className="form-check-input me-1"
                            />
                            Je confirme
                          </label>
                          <button
                            type="submit"
                            className="btn btn-sm btn-outline-danger"
                          >
                            Supprimer
                          </button>
                        </form>
                      ) : (
                        <span className="small text-body-secondary">
                          Commande réelle : conservée.
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          section="commandes"
          page={page}
          nbPages={nbPages}
          params={{ statut, source }}
        />
      </div>
    </div>
  );
}

async function SectionAvis({ role }: { role: string }) {
  const avis = await listerAvisAdmin(role);
  return (
    <div className="card admin-carte">
      <div className="card-body">
        <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconeEtoile taille={18} /></span>Avis ({avis.length})</h2>
        {avis.length === 0 ? (
          <EtatVide texte="Aucun avis pour le moment." />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 admin-table">
              <thead className="table-light">
                <tr>
                  <th scope="col">Note</th>
                  <th scope="col">Boutique / produit</th>
                  <th scope="col">Auteur</th>
                  <th scope="col">Commentaire</th>
                  <th scope="col">Date</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {avis.map((a) => (
                  <tr key={a.id}>
                    <td className="fw-semibold">{a.note}/5</td>
                    <td>
                      <Link href={`/boutique/${a.shop.slug}`}>{a.shop.nom}</Link>
                      {a.product && (
                        <div className="small text-body-secondary">{a.product.nom}</div>
                      )}
                    </td>
                    <td className="small">{a.author.emailMasque}</td>
                    <td className="small">{a.commentaire ?? "—"}</td>
                    <td>{a.createdAt.toLocaleDateString("fr-FR")}</td>
                    <td>
                      <form
                        action={supprimerAvis.bind(null, a.id)}
                        className="d-flex align-items-center gap-2"
                      >
                        <label className="form-check-label small">
                          <input
                            type="checkbox"
                            name="confirme"
                            required
                            className="form-check-input me-1"
                          />
                          Je confirme
                        </label>
                        <button
                          type="submit"
                          className="btn btn-sm btn-outline-danger"
                        >
                          Supprimer
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="small text-body-secondary mt-2 mb-0">
          Suppression définitive, journalisée. Pour un avis de test, le
          supprimer ici suffit ; supprimer le compte auteur retire aussi
          tous ses avis.
        </p>
      </div>
    </div>
  );
}

async function SectionServices({ role }: { role: string }) {
  const s = await etatServicesAdmin(role);
  const lignes: [string, React.ReactNode][] = [
    [
      "Paiements Stripe",
      s.stripeConfigure ? (
        <span className="badge rounded-pill text-bg-success">Configuré</span>
      ) : (
        <span className="badge rounded-pill text-bg-warning">Non configuré</span>
      ),
    ],
    [
      "Mode simulation",
      s.modeSimulation ? (
        <span className="badge rounded-pill text-bg-warning">
          Actif : aucun argent réel ne circule
        </span>
      ) : (
        <span className="badge rounded-pill text-bg-success">Inactif</span>
      ),
    ],
    [
      "Commissions",
      `${s.taux.marketplacePct} % marketplace · ${s.taux.directPct} % direct ${s.taux.enVigueur ? "(en vigueur)" : "(grille décidée, environnement non réglé)"}`,
    ],
    [
      "Base de données",
      s.baseOk ? (
        <span className="badge rounded-pill text-bg-success">
          Répond{s.latenceMs !== null ? ` en ${s.latenceMs} ms` : ""}
        </span>
      ) : (
        <span className="badge rounded-pill text-bg-danger">Ne répond pas</span>
      ),
    ],
    ["Demandes de sortie en attente", String(s.sortiesEnAttente)],
    ["Messages non lus", `${s.messagesNonLus} (${s.conversations} conversation(s))`],
    ["Domaines vendeurs actifs", String(s.domainesActifs)],
    ["Environnement", s.environnement],
    ["Déploiement", s.deploiement ?? "non renseigné (local)"],
  ];
  return (
    <div className="card admin-carte">
      <div className="card-body">
        <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconeServices taille={18} /></span>État de la plateforme</h2>
        <div className="table-responsive">
        <table className="table table-hover align-middle mb-0 admin-table">
          <tbody>
            {lignes.map(([libelle, valeur]) => (
              <tr key={libelle}>
                <th scope="row" className="w-50">{libelle}</th>
                <td>{valeur}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        <p className="small text-body-secondary mt-2 mb-0">
          Aucune clé ni aucun secret n&apos;est affiché ici : seulement
          l&apos;état configuré ou non de chaque service.
        </p>
      </div>
    </div>
  );
}

async function SectionSorties({ role }: { role: string }) {
  const demandes = await listerDemandesSortieAdmin(role);
  return (
    <div className="card admin-carte">
      <div className="card-body">
        <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconeSortie taille={18} /></span>Demandes de sortie</h2>
        {demandes.length === 0 ? (
          <EtatVide texte="Aucune demande." />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 admin-table">
              <thead className="table-light">
                <tr>
                  <th scope="col">Boutique</th>
                  <th scope="col">Option</th>
                  <th scope="col">Message</th>
                  <th scope="col">Demandée le</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Traiter</th>
                </tr>
              </thead>
              <tbody>
                {demandes.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <Link href={`/boutique/${d.shop.slug}`}>{d.shop.nom}</Link>
                      <div className="small text-body-secondary">
                        {d.shop.owner.email}
                      </div>
                    </td>
                    <td>{LIBELLES_OPTION_SORTIE[d.option] ?? d.option}</td>
                    <td className="small">{d.message ?? "—"}</td>
                    <td>{d.createdAt.toLocaleDateString("fr-FR")}</td>
                    <td>
                      <span className={`badge ${BADGES_SORTIE[d.status] ?? "text-bg-secondary"}`}>
                        {LIBELLES_STATUT_SORTIE[d.status] ?? d.status}
                      </span>
                    </td>
                    <td>
                      <form
                        action={changerStatutSortie.bind(null, d.id)}
                        className="d-flex gap-1"
                      >
                        <select
                          name="statut"
                          className="form-select form-select-sm"
                          defaultValue={d.status}
                          aria-label="Nouveau statut"
                        >
                          {Object.entries(LIBELLES_STATUT_SORTIE).map(
                            ([valeur, libelle]) => (
                              <option key={valeur} value={valeur}>
                                {libelle}
                              </option>
                            ),
                          )}
                        </select>
                        <button type="submit" className="btn btn-sm btn-primary">
                          OK
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="small text-body-secondary mt-2 mb-0">
          Rappel : traiter une sortie ne supprime rien automatiquement.
          Toute suppression de données exige la confirmation explicite du
          vendeur.
        </p>
      </div>
    </div>
  );
}

async function SectionJournal({ role, page }: { role: string; page: number }) {
  const { entrees, total, nbPages } = await listerJournalAdmin(role, page);
  return (
    <div className="card admin-carte">
      <div className="card-body">
        <h2 className="h5 card-title d-flex align-items-center gap-2"><span className="admin-icone"><IconeJournal taille={18} /></span>Journal d&apos;audit ({total})</h2>
        {entrees.length === 0 ? (
<EtatVide texte="Aucune action d'administration enregistrée pour l'instant." />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 admin-table">
              <thead className="table-light">
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Admin</th>
                  <th scope="col">Action</th>
                  <th scope="col">Cible</th>
                  <th scope="col">Détail</th>
                </tr>
              </thead>
              <tbody>
                {entrees.map((e) => (
                  <tr key={e.id}>
                    <td className="small">
                      {e.createdAt.toLocaleString("fr-FR")}
                    </td>
                    <td className="small">{e.admin.email}</td>
                    <td><span className="badge rounded-pill badge-role-client">{LIBELLES_ACTION[e.action] ?? e.action}</span></td>
                    <td className="small">
                      {e.cibleType} · {e.cibleId}
                    </td>
                    <td className="small">{e.detail ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination section="journal" page={page} nbPages={nbPages} params={{}} />
        <p className="small text-body-secondary mt-2 mb-0">
          Lecture seule : le journal ne se modifie pas depuis la console.
        </p>
      </div>
    </div>
  );
}


async function SectionVitrine() {
  const sections = await sectionsVitrineAdmin();
  return (
    <>
      <h2 className="h5 fw-bold">Vitrine officielle</h2>
      <p className="text-body-secondary">
        Les sections affichées sur <Link href="/vitrine-envolia">/vitrine-envolia</Link>,
        toujours première du flux. Modifiez titre, accroche, lien, ordre et
        visibilité ; chaque enregistrement est journalisé.
      </p>
      <div className="d-grid gap-3">
        {sections.map((section) => (
          <form
            key={section.id}
            action={modifierSectionVitrine.bind(null, section.id)}
            className="card admin-carte"
          >
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong>{section.titre}</strong>
                <span className="badge rounded-pill badge-role-client">{section.id}</span>
              </div>
              <div className="row g-2">
                <div className="col-md-6">
                  <label className="form-label" htmlFor={`titre-${section.id}`}>Titre</label>
                  <input id={`titre-${section.id}`} name="titre" className="form-control" required minLength={3} maxLength={80} defaultValue={section.titre} />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor={`lien-${section.id}`}>Libellé du lien</label>
                  <input id={`lien-${section.id}`} name="libelleLien" className="form-control" required minLength={3} maxLength={60} defaultValue={section.libelleLien} />
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor={`accroche-${section.id}`}>Accroche</label>
                  <textarea id={`accroche-${section.id}`} name="accroche" className="form-control" rows={2} required minLength={10} maxLength={280} defaultValue={section.accroche} />
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor={`href-${section.id}`}>Lien (/, # ou https://)</label>
                  <input id={`href-${section.id}`} name="href" className="form-control" required maxLength={300} defaultValue={section.href} />
                </div>
                <div className="col-md-3">
                  <label className="form-label" htmlFor={`ordre-${section.id}`}>Ordre</label>
                  <input id={`ordre-${section.id}`} name="ordre" type="number" min={0} max={99} className="form-control" required defaultValue={section.ordre} />
                </div>
                <div className="col-md-3 d-flex align-items-end">
                  <div className="form-check form-switch">
                    <input id={`visible-${section.id}`} name="visible" type="checkbox" className="form-check-input" defaultChecked={section.visible} />
                    <label className="form-check-label" htmlFor={`visible-${section.id}`}>Visible</label>
                  </div>
                </div>
              </div>
              <button type="submit" className="btn btn-primary mt-3">Enregistrer</button>
            </div>
          </form>
        ))}
      </div>
    </>
  );
}
