import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import BadgeRole from "@/components/BadgeRole";
import { conversationsClient } from "@/lib/interactions";

export const metadata = { title: "Mes messages — Envolia" };
export const dynamic = "force-dynamic";

export default async function Messages() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");
  const conversations = await conversationsClient(session.user.id);

  return (
    <main className="container py-4" style={{ maxWidth: "52rem" }}>
      <h1 className="h3 fw-bold mb-4">Mes messages</h1>
      {conversations.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 text-center text-body-secondary">
            Aucune conversation pour l&apos;instant. Ouvrez une vitrine et
            touchez « Envoyer un message » pour écrire à un vendeur.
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
                <strong>{c.shop.nom}</strong>{" "}
                <BadgeRole role={c.shop.owner.role} />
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
