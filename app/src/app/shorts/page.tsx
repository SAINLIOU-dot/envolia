import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fluxShorts } from "@/lib/shorts";
import FluxShorts from "@/components/FluxShorts";
import { IconeShort } from "@/components/Icones";

export const metadata = {
  title: "Shorts — Envolia",
  description: "Les courtes vidéos des vendeurs Envolia : découvrez leurs produits en plein écran, puis achetez en un clic.",
};
export const dynamic = "force-dynamic";

export default async function Shorts() {
  const session = await auth();
  const shorts = await fluxShorts();
  const likes = session?.user?.id
    ? new Set(
        (
          await prisma.shortLike.findMany({
            where: { userId: session.user.id, shortId: { in: shorts.map((s) => s.id) } },
            select: { shortId: true },
          })
        ).map((l) => l.shortId),
      )
    : new Set<string>();

  if (shorts.length === 0) {
    return (
      <main className="container py-5 text-center">
        <div className="text-primary mb-3"><IconeShort taille={48} /></div>
        <h1 className="h3 fw-bold">Shorts</h1>
        <p className="text-body-secondary mx-auto" style={{ maxWidth: 520 }}>
          Aucun short pour l&apos;instant. Les vendeurs Envolia publieront ici
          de courtes vidéos verticales pour présenter leurs produits, comme
          sur Instagram ou YouTube.
        </p>
        <div className="d-flex justify-content-center gap-2 flex-wrap">
          <Link href="/" className="btn btn-primary">Découvrir les produits</Link>
          <Link href="/dashboard/shorts" className="btn btn-outline-primary">
            Je suis vendeur, publier un short
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main>
      <h1 className="visually-hidden">Shorts des vendeurs Envolia</h1>
      <FluxShorts
        connecte={Boolean(session?.user)}
        shorts={shorts.map((s) => ({
          id: s.id,
          titre: s.titre,
          description: s.description,
          videoUrl: s.videoUrl,
          vues: s.vues,
          likes: s.likes,
          aime: likes.has(s.id),
          shop: s.shop,
          produit: s.produit
            ? { id: s.produit.id, nom: s.produit.nom, prixCents: s.produit.prixCents, stock: s.produit.stock }
            : null,
        }))}
      />
    </main>
  );
}
