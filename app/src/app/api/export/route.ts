import { auth } from "@/lib/auth";
import { commandesCsv, donneesExport, produitsCsv } from "@/lib/export";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Export des données du vendeur connecté (promesse « jamais enfermé »).
 * GET /api/export?format=json | csv-produits | csv-commandes
 * La boutique est résolue depuis la session : impossible d'exporter
 * les données d'un autre vendeur.
 */
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ erreur: "Connexion requise." }, { status: 401 });
  }
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { shop: { select: { id: true, slug: true } } },
  });
  if (!user?.shop) {
    return Response.json(
      { erreur: "Aucune boutique associée à ce compte." },
      { status: 403 },
    );
  }

  const format = new URL(request.url).searchParams.get("format") ?? "json";
  const donnees = await donneesExport(user.shop.id);
  if (!donnees) {
    return Response.json({ erreur: "Boutique introuvable." }, { status: 404 });
  }
  const date = new Date().toISOString().slice(0, 10);
  const base = `envolia-${user.shop.slug}-${date}`;

  if (format === "csv-produits" || format === "csv-commandes") {
    const csv = format === "csv-produits" ? produitsCsv(donnees) : commandesCsv(donnees);
    const nom = format === "csv-produits" ? "produits" : "commandes";
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${base}-${nom}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }
  if (format !== "json") {
    return Response.json(
      { erreur: "Format inconnu : json, csv-produits ou csv-commandes." },
      { status: 400 },
    );
  }
  return new Response(JSON.stringify(donnees, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${base}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
