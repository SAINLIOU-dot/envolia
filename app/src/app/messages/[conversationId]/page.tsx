import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import BadgeRole from "@/components/BadgeRole";
import { FilConversation, FormulaireMessage } from "@/components/Messagerie";
import { auth } from "@/lib/auth";
import { conversationAccessible, marquerMessagesLus } from "@/lib/interactions";

export const metadata = { title: "Conversation — Envolia" };
export const dynamic = "force-dynamic";

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");

  // Seuls le client du fil et le vendeur de la boutique y accèdent.
  const acces = await conversationAccessible(session.user.id, conversationId);
  if (!acces) notFound();
  await marquerMessagesLus(session.user.id, conversationId);

  const { conversation, estVendeur } = acces;
  const interlocuteur = estVendeur
    ? [conversation.client.prenom, conversation.client.nom].filter(Boolean).join(" ") ||
      conversation.client.email
    : conversation.shop.nom;
  const roleInterlocuteur = estVendeur
    ? conversation.client.role
    : conversation.shop.owner.role;

  return (
    <main className="container py-4" style={{ maxWidth: "52rem" }}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <h1 className="h3 fw-bold mb-0 d-flex flex-wrap align-items-center gap-2">
          {interlocuteur}
          <BadgeRole role={roleInterlocuteur} />
        </h1>
        <Link
          href={estVendeur ? "/dashboard/messages" : "/messages"}
          className="btn btn-outline-secondary"
        >
          Retour aux messages
        </Link>
      </div>
      <p className="text-body-secondary">
        Boutique{" "}
        <Link href={`/boutique/${conversation.shop.slug}`}>{conversation.shop.nom}</Link>
      </p>
      <FilConversation messages={conversation.messages} monId={session.user.id} />
      <FormulaireMessage conversationId={conversation.id} />
    </main>
  );
}
