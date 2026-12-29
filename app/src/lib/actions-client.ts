"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { auth } from "./auth";
import {
  ErreurInteraction,
  basculerFavori,
  deposerAvis,
  envoyerMessage,
  ouvrirConversation,
} from "./interactions";
import { avisSchema, messageSchema } from "./validation";
import type { EtatFormulaire } from "./actions";

/**
 * Actions client (Sprint 4) : favoris, avis, messagerie.
 * L'identité vient toujours de la session ; aucun userId/shopId du client.
 */

async function utilisateurConnecte() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");
  return session.user.id;
}

export async function actionBasculerFavori(productId: string) {
  const userId = await utilisateurConnecte();
  try {
    await basculerFavori(userId, productId);
  } catch (e) {
    if (e instanceof ErreurInteraction) notFound();
    throw e;
  }
  revalidatePath("/favoris");
  revalidatePath("/");
  revalidatePath("/profil");
  revalidatePath("/admin");
}

export async function actionDeposerAvis(
  productId: string,
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const userId = await utilisateurConnecte();
  const parsed = avisSchema.safeParse({
    note: formData.get("note"),
    commentaire: formData.get("commentaire") ?? "",
  });
  if (!parsed.success) {
    return { erreur: parsed.error.issues[0]?.message ?? "Avis invalide." };
  }
  try {
    const { slug } = await deposerAvis({
      authorId: userId,
      productId,
      note: parsed.data.note,
      commentaire: parsed.data.commentaire,
    });
    revalidatePath(`/boutique/${slug}`);
    revalidatePath(`/boutique/${slug}/produit/${productId}`);
  } catch (e) {
    if (e instanceof ErreurInteraction) return { erreur: e.message };
    throw e;
  }
  return {};
}

/** Bouton « Envoyer un message » de la vitrine : ouvre le fil et y va. */
export async function actionOuvrirConversation(slug: string) {
  const userId = await utilisateurConnecte();
  let conversationId: string;
  try {
    const conversation = await ouvrirConversation(userId, slug);
    conversationId = conversation.id;
  } catch (e) {
    if (e instanceof ErreurInteraction) {
      // Boutique introuvable ou propre boutique : retour à la vitrine.
      redirect(`/boutique/${slug}`);
    }
    throw e;
  }
  redirect(`/messages/${conversationId}`);
}

export async function actionEnvoyerMessage(
  conversationId: string,
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const userId = await utilisateurConnecte();
  const parsed = messageSchema.safeParse({ texte: formData.get("texte") ?? "" });
  if (!parsed.success) {
    return { erreur: parsed.error.issues[0]?.message ?? "Message invalide." };
  }
  try {
    await envoyerMessage(userId, conversationId, parsed.data.texte);
  } catch (e) {
    if (e instanceof ErreurInteraction) return { erreur: e.message };
    throw e;
  }
  revalidatePath(`/messages/${conversationId}`);
  revalidatePath("/messages");
  revalidatePath("/dashboard/messages");
  return {};
}
