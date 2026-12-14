"use client";

import { useActionState } from "react";
import { revelerEmail, type EtatRevelation } from "@/lib/actions-admin";

/**
 * E-mail masqué par défaut dans la console admin ; le bouton révèle
 * l'adresse complète (action journalisée côté serveur).
 */
export default function RevelerEmail({
  utilisateurId,
  emailMasque,
}: {
  utilisateurId: string;
  emailMasque: string;
}) {
  const [etat, action, enCours] = useActionState<EtatRevelation, FormData>(
    revelerEmail.bind(null, utilisateurId),
    {},
  );
  if (etat.email) return <span className="small">{etat.email}</span>;
  return (
    <span className="d-inline-flex align-items-center gap-1">
      <span className="small">{emailMasque}</span>
      <form action={action}>
        <button
          type="submit"
          className="btn btn-sm btn-outline-secondary py-0"
          disabled={enCours}
          title="Révéler l'adresse complète (action journalisée)"
        >
          {enCours ? "…" : "Révéler"}
        </button>
      </form>
      {etat.erreur && <span className="small text-danger">{etat.erreur}</span>}
    </span>
  );
}
