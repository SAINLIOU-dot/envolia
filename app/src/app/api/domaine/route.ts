import { NextResponse, type NextRequest } from "next/server";
import { normaliserHostname } from "@/lib/domaine";
import { prisma } from "@/lib/prisma";

/**
 * Résolution d'un domaine propre actif, appelée par le middleware
 * (edge, sans accès base) quand l'hôte de la requête n'est pas celui de
 * la plateforme. Réponse mise en cache brièvement. Ne révèle que le slug
 * public de la boutique concernée.
 */
export async function GET(request: NextRequest) {
  const hoteBrut = request.nextUrl.searchParams.get("hote") ?? "";
  const hostname = normaliserHostname(hoteBrut);
  if (!hostname) return NextResponse.json({ slug: null }, { status: 400 });
  const domaine = await prisma.domain.findFirst({
    where: { hostname, statut: "actif", verifie: true },
    select: { shop: { select: { slug: true } } },
  });
  return NextResponse.json(
    { slug: domaine?.shop.slug ?? null },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } },
  );
}
