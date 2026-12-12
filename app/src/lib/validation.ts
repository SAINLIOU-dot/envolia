import { z } from "zod";

const siretSchema = z
  .string()
  .transform((v) => v.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{14}$/, "Le SIRET doit contenir 14 chiffres."));

export const inscriptionSchema = z
  .object({
    prenom: z.string().trim().min(1, "Prénom requis."),
    nom: z.string().trim().min(1, "Nom requis."),
    email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
    motDePasse: z.string().min(8, "Mot de passe : 8 caractères minimum."),
    confirmation: z.string(),
    profil: z.enum(["client", "vendeur"]),
    boutique: z.string().trim().optional().default(""),
    siret: z.string().optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.motDePasse !== data.confirmation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmation"],
        message: "Les mots de passe diffèrent.",
      });
    }
    if (data.profil === "vendeur") {
      if (!data.boutique) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["boutique"],
          message: "Nom de boutique requis pour vendre.",
        });
      }
      const siret = siretSchema.safeParse(data.siret);
      if (!siret.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["siret"],
          message: "SIRET de 14 chiffres requis pour vendre en France.",
        });
      }
    }
  });

export const devenirVendeurSchema = z.object({
  boutique: z.string().trim().min(1, "Nom de boutique requis."),
  siret: siretSchema,
});

export const connexionSchema = z.object({
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
  motDePasse: z.string().min(1, "Mot de passe requis."),
});

/** "Atelier Lumière !" -> "atelier-lumiere" */
export function slugify(nom: string): string {
  const slug = nom
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "boutique";
}

/** Prix saisi en euros ("8,50" ou "8.50") -> centimes entiers. */
export const produitSchema = z.object({
  nom: z.string().trim().min(1, "Nom du produit requis.").max(120),
  description: z.string().trim().max(2000).optional().default(""),
  prix: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s/g, "").replace(",", "."))
    .pipe(
      z
        .string()
        .regex(/^\d+(\.\d{1,2})?$/, "Prix invalide, ex. 8,50.")
        .transform((v) => Math.round(parseFloat(v) * 100)),
    )
    .pipe(z.number().int().min(1, "Le prix doit être supérieur à 0.").max(10_000_000)),
  stock: z.coerce
    .number({ invalid_type_error: "Stock invalide." })
    .int("Stock : nombre entier.")
    .min(0, "Stock négatif impossible.")
    .max(1_000_000),
  categorie: z.string().trim().max(60).optional().default(""),
  photoUrl: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((v) => v === "" || /^https?:\/\/\S+$/.test(v), "URL d'image invalide (https://…)."),
  publie: z.boolean().default(false),
});

export const themeSchema = z.object({
  nom: z.enum(["classique", "epure", "chaleureux"]),
  couleur: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide."),
  description: z.string().trim().max(500).optional().default(""),
});

/** Composition de la vitrine (mode building, glisser-déposer). */
export const blocsSchema = z
  .array(
    z.object({
      id: z.string().min(1).max(40),
      type: z.enum(["banniere", "produits", "texte", "image", "avantages", "appel", "contact"]),
      titre: z.string().trim().max(140).default(""),
      texte: z.string().trim().max(2000).default(""),
      imageUrl: z
        .string()
        .trim()
        .max(500)
        .default("")
        .refine((v) => v === "" || /^https?:\/\/\S+$/.test(v), "URL d'image invalide (https://…)."),
      boutonTexte: z.string().trim().max(60).default(""),
      alignement: z.enum(["gauche", "centre", "droite"]).default("centre"),
      fond: z.enum(["clair", "couleur", "sombre"]).default("clair"),
      taille: z.enum(["normal", "grand"]).default("normal"),
    }),
  )
  .min(1)
  .max(20);

/** Appréciation client : note 1 à 5, commentaire optionnel. */
export const avisSchema = z.object({
  note: z.coerce
    .number({ invalid_type_error: "Choisissez une note." })
    .int("Note invalide.")
    .min(1, "La note doit être entre 1 et 5.")
    .max(5, "La note doit être entre 1 et 5."),
  commentaire: z.string().trim().max(1000).optional().default(""),
});

/** Message client-vendeur. */
export const messageSchema = z.object({
  texte: z.string().trim().min(1, "Le message est vide.").max(2000),
});
