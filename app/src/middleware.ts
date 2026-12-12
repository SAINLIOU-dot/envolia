import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";
import { cheminPourDomaine, estHotePlateforme } from "@/lib/domaine";
import { COOKIE_SOURCE, valeurCookiePartage } from "@/lib/partage";

/**
 * Middleware Envolia :
 * 1. protège /dashboard et /admin (connexion requise ; le rôle ADMIN
 *    est revérifié en base par la page admin) ;
 * 2. traçage partage : une arrivée avec ?source=partage sur une vitrine
 *    ou un produit pose un cookie léger (7 jours) pour créditer la
 *    commande éventuelle en source DIRECT (client amené par le vendeur) ;
 * 3. domaine propre (duplicata, préparation) : si l'hôte est le domaine
 *    actif d'une boutique, `/` sert sa vitrine et `/produit/<id>` sa
 *    fiche. Sans domaine actif, aucun effet. La résolution passe par
 *    /api/domaine (le middleware edge n'a pas accès à la base).
 */
export default NextAuth(authConfig).auth(async (request) => {
  const { pathname, searchParams } = request.nextUrl;
  const hote = request.headers.get("host") ?? request.nextUrl.host;

  if ((pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) && !request.auth?.user) {
    const connexion = new URL("/connexion", request.nextUrl);
    connexion.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(connexion);
  }

  let reponse: NextResponse | null = null;

  // Domaine propre : uniquement la racine et les fiches produit sont
  // réécrites ; le reste de l'application (panier, commandes…) fonctionne
  // tel quel sur le domaine du vendeur.
  if (
    !estHotePlateforme(hote, process.env.NEXT_PUBLIC_URL) &&
    (pathname === "/" || /^\/produit\/[^/]+\/?$/.test(pathname))
  ) {
    try {
      const resolution = await fetch(
        new URL(`/api/domaine?hote=${encodeURIComponent(hote)}`, request.nextUrl),
        { headers: { "x-envolia-interne": "1" } },
      );
      if (resolution.ok) {
        const { slug } = (await resolution.json()) as { slug: string | null };
        if (slug) {
          const cible = cheminPourDomaine(hote, pathname, [
            { hostname: hote.split(":")[0], slug },
          ]);
          if (cible) {
            const url = request.nextUrl.clone();
            url.pathname = cible.chemin;
            reponse = NextResponse.rewrite(url);
          }
        }
      }
    } catch {
      // Résolution impossible : on sert la page normale, jamais d'erreur.
    }
  }

  reponse ??= NextResponse.next();

  // Arrivée depuis un lien partagé par le vendeur : cookie de source.
  if (searchParams.get("source") === "partage") {
    const boutique = pathname.match(/^\/boutique\/([^/]+)/);
    if (boutique) {
      reponse.cookies.set(COOKIE_SOURCE, valeurCookiePartage(boutique[1]), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
  }

  return reponse;
});

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.png|robots.txt|sitemap.xml).*)",
  ],
};
