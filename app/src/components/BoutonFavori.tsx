import { actionBasculerFavori } from "@/lib/actions-client";
import { IconeCoeur } from "@/components/Icones";

/**
 * Cœur favori (Sprint 4). Formulaire serveur : l'état vient du serveur,
 * la bascule est isolée par l'utilisateur de la session.
 * Non connecté : lien vers la connexion.
 */
export default function BoutonFavori({
  produitId,
  estFavori,
  connecte,
  libelle = false,
}: {
  produitId: string;
  estFavori: boolean;
  connecte: boolean;
  libelle?: boolean;
}) {
  if (!connecte) {
    return (
      <a
        href="/connexion"
        className="btn btn-outline-secondary btn-sm"
        aria-label="Se connecter pour mettre en favoris"
        title="Se connecter pour mettre en favoris"
      >
        <IconeCoeur taille={16} />{libelle ? " Mettre en favoris" : ""}
      </a>
    );
  }
  return (
    <form action={actionBasculerFavori.bind(null, produitId)}>
      <button
        type="submit"
        className={`btn btn-sm ${estFavori ? "btn-danger" : "btn-outline-secondary"}`}
        aria-pressed={estFavori}
        aria-label={estFavori ? "Retirer des favoris" : "Mettre en favoris"}
        title={estFavori ? "Retirer des favoris" : "Mettre en favoris"}
      >
        <IconeCoeur taille={16} rempli={estFavori} />
        {libelle ? (estFavori ? " Dans vos favoris" : " Mettre en favoris") : ""}
      </button>
    </form>
  );
}
