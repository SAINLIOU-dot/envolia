import type { MetadataRoute } from "next";
import { urlSite } from "@/lib/seo";

/**
 * Robots : vitrines et produits indexables ; espaces privés et API
 * interdits aux moteurs de recherche.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard",
          "/panier",
          "/commandes",
          "/messages",
          "/favoris",
          "/connexion",
          "/api/",
        ],
      },
    ],
    sitemap: `${urlSite()}/sitemap.xml`,
  };
}
