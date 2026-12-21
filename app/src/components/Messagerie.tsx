"use client";

import { useActionState, useRef } from "react";
import type { EtatFormulaire } from "@/lib/actions";
import { actionEnvoyerMessage } from "@/lib/actions-client";
import BadgeRole from "@/components/BadgeRole";

type MessageAffiche = {
  id: string;
  texte: string;
  createdAt: Date;
  auteurId: string;
  auteur: { prenom: string | null; nom: string | null; role: string };
};

/** Fil de conversation : mes messages à droite, ceux de l'autre à gauche. */
export function FilConversation({
  messages,
  monId,
}: {
  messages: MessageAffiche[];
  monId: string;
}) {
  if (messages.length === 0) {
    return (
      <div className="card border-0 bg-body-tertiary">
        <div className="card-body text-center text-body-secondary">
          Aucun message pour l&apos;instant. Écrivez le premier ci-dessous.
        </div>
      </div>
    );
  }
  return (
    <div className="d-grid gap-2">
      {messages.map((m) => {
        const mien = m.auteurId === monId;
        return (
          <div key={m.id} className={`d-flex ${mien ? "justify-content-end" : "justify-content-start"}`}>
            <div
              className={`card border-0 shadow-sm ${mien ? "bg-primary text-white" : "bg-body-tertiary"}`}
              style={{ maxWidth: "75%" }}
            >
              <div className="card-body py-2 px-3">
                <p className="mb-1" style={{ whiteSpace: "pre-wrap" }}>{m.texte}</p>
                <small className={mien ? "text-white-50" : "text-body-secondary"}>
                  {mien
                    ? "Vous"
                    : [m.auteur.prenom, m.auteur.nom].filter(Boolean).join(" ") || "Interlocuteur"}
                  {!mien && (
                    <>
                      {" "}
                      <BadgeRole role={m.auteur.role} />
                    </>
                  )}
                  {" · "}
                  {new Date(m.createdAt).toLocaleString("fr-FR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </small>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function FormulaireMessage({ conversationId }: { conversationId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [etat, formAction, enCours] = useActionState<EtatFormulaire, FormData>(
    async (e, fd) => {
      const r = await actionEnvoyerMessage(conversationId, e, fd);
      if (!r.erreur) formRef.current?.reset();
      return r;
    },
    {},
  );
  return (
    <form ref={formRef} action={formAction} className="mt-3">
      {etat.erreur && <div className="alert alert-danger py-2">{etat.erreur}</div>}
      <label className="form-label" htmlFor={`message-${conversationId}`}>
        Votre message
      </label>
      <textarea
        id={`message-${conversationId}`}
        name="texte"
        className="form-control mb-2"
        rows={3}
        maxLength={2000}
        required
        placeholder="Bonjour, j'ai une question sur…"
      />
      <button type="submit" className="btn btn-primary" disabled={enCours}>
        {enCours ? "Envoi…" : "Envoyer"}
      </button>
    </form>
  );
}
