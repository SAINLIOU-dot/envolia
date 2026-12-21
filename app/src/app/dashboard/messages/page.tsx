import Link from "next/link";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import BadgeRole from "@/components/BadgeRole";
import { conversationsVendeur } from "@/lib/interactions";

export const metadata = { title: "Messages reçus — Envolia" };
export const dynamic = "force-dynamic";

export default async function MessagesVendeur() {
  const { user, shop } = await boutiqueDuVendeur();
  const conversations = await conversationsVendeur(shop.id, user.id);

  return (
    <main className="container py-4" style={{ maxWidth: "52rem" }}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <h1 className="h3 fw-bold mb-0">Messages reçus</h1>
        <Link href="/dashboard" className="btn btn-outline-secondary">
          Retour au tableau de bord
        </Link>
      </div>
      {conversations.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 text-center text-body-secondary">
            Aucun message de client pour l&apos;instant. Les clients peuvent
            vous écrire depuis le bouton « Envoyer un message » de votre vitrine.
          </div>
        </div>
      ) : (
        <div className="list-group shadow-sm">
          {conversations.map((c) => (
            <Link
              key={c.id}
              href={`/messages/${c.id}`}
              className="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2"
            >
              <span>
                <strong>
                  {[c.client.prenom, c.client.nom].filter(Boolean).join(" ") || c.client.email}
                </strong>{" "}
                <BadgeRole role={c.client.role} />
                {c.messages[0] && (
                  <span className="d-block text-body-secondary text-truncate" style={{ maxWidth: "32rem" }}>
                    {c.messages[0].texte}
                  </span>
                )}
              </span>
              {c._count.messages > 0 && (
                <span className="badge text-bg-danger">{c._count.messages} non lu{c._count.messages > 1 ? "s" : ""}</span>
              )}
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
