import type { Bloc } from "@/lib/blocs";
import { IconeCoche } from "@/components/Icones";

/**
 * Rendu public d'un bloc de vitrine (hors bloc « produits », rendu par la page
 * boutique car il porte les filtres et la grille). Lecture seule pour le client.
 * Les options du building (alignement, fond, taille) doivent produire le même
 * effet ici que dans l'aperçu, sinon le vendeur enregistre sans voir le résultat.
 */
export default function BlocVitrine({
  bloc,
  couleur,
  nomBoutique,
  slug,
}: {
  bloc: Bloc;
  couleur: string;
  nomBoutique: string;
  slug?: string;
}) {
  const align = bloc.alignement === "gauche" ? "text-start" : bloc.alignement === "droite" ? "text-end" : "text-center";
  const fondStyle =
    bloc.fond === "couleur" ? { backgroundColor: couleur, color: "#fff" }
    : bloc.fond === "sombre" ? { backgroundColor: "#212529", color: "#fff" }
    : undefined;
  const pad = bloc.taille === "grand" ? "py-5" : "py-4";
  const titreCls = bloc.taille === "grand" ? "display-6 fw-bold" : "h3 fw-bold";
  const surFond = bloc.fond !== "clair";
  const imageOptionnelle = (hauteur: string, classe = "img-fluid rounded-4 w-100 mb-3") =>
    bloc.imageUrl ? (
      // URL ou téléversement du vendeur : <img> simple.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={bloc.imageUrl} alt={bloc.titre || nomBoutique} className={classe} style={{ maxHeight: hauteur, objectFit: "cover" }} />
    ) : null;
  switch (bloc.type) {
    case "banniere": {
      const fondBanniere = bloc.imageUrl
        ? { background: `linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)), url(${bloc.imageUrl}) center/cover`, color: "#fff" }
        : bloc.fond === "sombre"
          ? { backgroundColor: "#212529", color: "#fff" }
          : bloc.fond === "clair"
            ? undefined
            : { backgroundColor: couleur, color: "#fff" };
      const texteClair = Boolean(bloc.imageUrl) || bloc.fond !== "clair";
      return (
        <section className={texteClair ? "text-white" : ""} style={fondBanniere}>
          <div className={`container ${bloc.taille === "grand" ? "py-5" : "py-4"} ${align}`}>
            <h2 className={titreCls}>{bloc.titre || nomBoutique}</h2>
            {bloc.texte && <p className={`lead mb-4 ${texteClair ? "" : "text-body-secondary"}`}>{bloc.texte}</p>}
            {bloc.boutonTexte && (
              <a href="#produits" className={`btn ${texteClair ? "btn-light" : "btn-primary"} btn-lg`}>
                {bloc.boutonTexte}
              </a>
            )}
          </div>
        </section>
      );
    }
    case "texte":
      return (
        <section style={fondStyle}><div className={`container ${pad} ${align}`} style={{ maxWidth: "52rem" }}>
          {bloc.titre && <h2 className={`${titreCls} mb-3`}>{bloc.titre}</h2>}
          {imageOptionnelle(bloc.taille === "grand" ? "28rem" : "20rem")}
          {bloc.texte.split(/\n+/).map((p, i) => (
            <p key={i} className={surFond ? "opacity-75" : "text-body-secondary"}>{p}</p>
          ))}
        </div></section>
      );
    case "image":
      return (
        <section style={fondStyle}><div className={`container ${pad} ${align}`}>
          {bloc.titre && <h2 className={`${titreCls} mb-3`}>{bloc.titre}</h2>}
          {bloc.imageUrl ? (
            // URL fournie par le vendeur : <img> simple.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={bloc.imageUrl} alt={bloc.titre || nomBoutique} className="img-fluid rounded-4 w-100" style={{ maxHeight: bloc.taille === "grand" ? "36rem" : "28rem", objectFit: "cover" }} />
          ) : (
            <div className="ratio ratio-21x9 bg-body-secondary rounded-4" role="img" aria-label="Image de la boutique" />
          )}
          {bloc.texte && <p className={`${surFond ? "opacity-75" : "text-body-secondary"} mt-3`}>{bloc.texte}</p>}
        </div></section>
      );
    case "avantages": {
      const points = bloc.texte.split("|").map((s) => s.trim()).filter(Boolean).slice(0, 3);
      return (
        <section className={surFond ? "" : "bg-body-tertiary border-top border-bottom"} style={fondStyle}>
          <div className={`container ${pad} ${align}`}>
            {bloc.titre && <h2 className={`${bloc.taille === "grand" ? "h2" : "h4"} fw-bold mb-4`}>{bloc.titre}</h2>}
            {imageOptionnelle(bloc.taille === "grand" ? "24rem" : "16rem")}
            <div className={`row g-3 ${align}`}>
              {(points.length ? points : ["Fait main", "Livraison soignée", "Retours faciles"]).map((p) => (
                <div className="col-md-4" key={p}>
                  <div style={{ color: surFond ? "#fff" : couleur }} aria-hidden="true"><IconeCoche taille={bloc.taille === "grand" ? 40 : 30} /></div>
                  <div className="fw-semibold">{p}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }
    case "appel": {
      const fondAppel = bloc.imageUrl
        ? { background: `linear-gradient(rgba(0,0,0,.5),rgba(0,0,0,.5)), url(${bloc.imageUrl}) center/cover`, color: "#fff" }
        : bloc.fond === "clair" ? { backgroundColor: couleur, color: "#fff" } : fondStyle;
      const justify = bloc.alignement === "gauche" ? "justify-content-start" : bloc.alignement === "droite" ? "justify-content-end" : "justify-content-center";
      return (
        <section style={fondAppel} className="text-white">
          <div className={`container ${pad} d-flex flex-wrap align-items-center gap-3 ${justify} ${align}`}>
            <div className={bloc.alignement === "gauche" ? "me-auto" : ""}>
              <h2 className={`${bloc.taille === "grand" ? "h2" : "h4"} fw-bold mb-1`}>{bloc.titre}</h2>
              {bloc.texte && <p className="mb-0 opacity-75">{bloc.texte}</p>}
            </div>
            {bloc.boutonTexte && (
              <a href="#contact-vendeur" className="btn btn-light btn-lg">{bloc.boutonTexte}</a>
            )}
          </div>
        </section>
      );
    }
    case "contact":
      return (
        <section style={fondStyle}><div className={`container ${pad}`} style={{ maxWidth: "52rem" }}>
          <div className="card shadow-sm overflow-hidden">
            {bloc.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={bloc.imageUrl} alt={bloc.titre || nomBoutique} className="card-img-top" style={{ maxHeight: bloc.taille === "grand" ? "20rem" : "14rem", objectFit: "cover" }} />
            )}
            <div className={`card-body p-4 ${align}`}>
              <h2 className={`${bloc.taille === "grand" ? "h2" : "h4"} fw-bold`}>{bloc.titre || "Une question ?"}</h2>
              {bloc.texte && <p className="text-body-secondary">{bloc.texte}</p>}
              <p className="mb-0 small text-body-secondary">
                Utilisez le bouton « Envoyer un message » en haut de cette
                vitrine pour écrire directement au vendeur.
              </p>
              {slug && (
                <a href="#contact-vendeur" className="btn btn-primary mt-3">
                  Envoyer un message au vendeur
                </a>
              )}
            </div>
          </div>
        </div></section>
      );
    default:
      return null;
  }
}
