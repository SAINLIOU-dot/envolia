import { z } from "zod";
import { imageValide, MESSAGE_IMAGE_INVALIDE } from "./images";
import { siretValide } from "./siret";

// 14 chiffres + clé de contrôle de Luhn (format officiel INSEE, cas
// La Poste inclus) : un numéro inventé est refusé dès l'inscription.
const siretSchema = z
  .string()
  .transform((v) => v.replace(/\s/g, ""))
  .pipe(
    z
      .string()
      .regex(/^\d{14}$/, "Le SIRET doit contenir 14 chiffres.")
      .refine(
        siretValide,
        "SIRET invalide : la clé de contrôle ne correspond pas. Vérifiez le numéro sur votre extrait Kbis ou avis SIRENE.",
      ),
  );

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
          message: "SIRET valide requis pour vendre en France (14 chiffres, clé de contrôle vérifiée).",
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
    .refine(imageValide, MESSAGE_IMAGE_INVALIDE),
  publie: z.boolean().default(false),
  typeVariante: z.string().trim().max(40).optional().default(""),
  personnalisable: z.boolean().default(false),
  libellePersonnalisation: z.string().trim().max(80).optional().default(""),
});

/**
 * Variantes du produit, envoyées en JSON par le formulaire :
 * [{ id?, nom, prixDiff (euros signés, ex. "2,00" ou "-1,50"), stock }].
 * Le prix final (produit + différentiel) est contrôlé dans l'action,
 * qui connaît le prix de base.
 */
export const variantesSchema = z
  .array(
    z.object({
      id: z.string().max(40).optional(),
      nom: z.string().trim().min(1, "Nom de variante requis.").max(60),
      prixDiff: z
        .string()
        .trim()
        .optional()
        .default("")
        .transform((v) => v.replace(/\s/g, "").replace(",", "."))
        .pipe(
          z
            .string()
            .regex(/^-?\d+(\.\d{1,2})?$/, "Différentiel invalide, ex. 2,00 ou -1,50.")
            .or(z.literal(""))
            .transform((v) => (v === "" ? 0 : Math.round(parseFloat(v) * 100))),
        )
        .pipe(z.number().int().min(-10_000_000).max(10_000_000)),
      stock: z.coerce
        .number({ invalid_type_error: "Stock de variante invalide." })
        .int("Stock de variante : nombre entier.")
        .min(0, "Stock de variante négatif impossible.")
        .max(1_000_000),
    }),
  )
  .max(50, "50 variantes maximum.")
  .superRefine((variantes, ctx) => {
    const noms = new Set<string>();
    for (const v of variantes) {
      const cle = v.nom.toLowerCase();
      if (noms.has(cle)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Variante « ${v.nom} » en double.`,
        });
      }
      noms.add(cle);
    }
  });

/** Domaine propre du vendeur (validation fine dans lib/domaine.ts). */
export const domaineSchema = z.object({
  hostname: z.string().trim().min(4, "Domaine requis, ex. www.mon-atelier.fr.").max(253),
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
        .default("")
        .refine(imageValide, MESSAGE_IMAGE_INVALIDE),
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

/** Montant en euros saisi ("4,90") -> centimes ; chaîne vide -> null. */
const eurosOptionnel = z
  .string()
  .trim()
  .optional()
  .default("")
  .transform((v) => v.replace(/\s/g, "").replace(",", "."))
  .pipe(
    z
      .string()
      .regex(/^(\d+(\.\d{1,2})?)?$/, "Montant invalide, ex. 4,90.")
      .transform((v) => (v === "" ? null : Math.round(parseFloat(v) * 100))),
  )
  .pipe(z.number().int().min(0).max(10_000_000).nullable());

/** Réglages livraison et retours de la boutique. */
export const livraisonSchema = z.object({
  fraisPort: eurosOptionnel.transform((v) => v ?? 0),
  francoSeuil: eurosOptionnel.transform((v) => (v === null || v === 0 ? null : v)),
  delaiExpeditionJours: z.coerce
    .number({ invalid_type_error: "Délai invalide." })
    .int("Délai : nombre entier de jours.")
    .min(0, "Délai négatif impossible.")
    .max(60, "Délai maximum : 60 jours."),
  politiqueRetours: z.string().trim().max(2000).optional().default(""),
});

/** Code promo vendeur : pourcentage 1-90 ou montant fixe en euros. */
export const promoSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        /^[A-Z0-9-]{3,20}$/,
        "Code : 3 à 20 caractères, lettres, chiffres et tirets uniquement.",
      ),
    type: z.enum(["pourcentage", "montant"]),
    valeur: z.string().trim().min(1, "Valeur requise."),
    dateExpiration: z.string().trim().optional().default(""),
    utilisationMax: z.string().trim().optional().default(""),
  })
  .transform((d, ctx) => {
    let valeur: number;
    if (d.type === "pourcentage") {
      valeur = Number(d.valeur.replace(",", "."));
      if (!Number.isInteger(valeur) || valeur < 1 || valeur > 90) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["valeur"],
          message: "Pourcentage : nombre entier entre 1 et 90.",
        });
        return z.NEVER;
      }
    } else {
      const euros = d.valeur.replace(/\s/g, "").replace(",", ".");
      if (!/^\d+(\.\d{1,2})?$/.test(euros)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["valeur"],
          message: "Montant invalide, ex. 5 ou 5,00.",
        });
        return z.NEVER;
      }
      valeur = Math.round(parseFloat(euros) * 100);
      if (valeur <= 0 || valeur > 10_000_000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["valeur"],
          message: "Le montant doit être supérieur à 0.",
        });
        return z.NEVER;
      }
    }
    let dateExpiration: Date | null = null;
    if (d.dateExpiration) {
      const date = new Date(`${d.dateExpiration}T23:59:59`);
      if (Number.isNaN(date.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["dateExpiration"],
          message: "Date d'expiration invalide.",
        });
        return z.NEVER;
      }
      dateExpiration = date;
    }
    let utilisationMax: number | null = null;
    if (d.utilisationMax) {
      utilisationMax = Number(d.utilisationMax);
      if (!Number.isInteger(utilisationMax) || utilisationMax < 1 || utilisationMax > 1_000_000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["utilisationMax"],
          message: "Utilisations max : nombre entier positif.",
        });
        return z.NEVER;
      }
    }
    return { code: d.code, type: d.type, valeur, dateExpiration, utilisationMax };
  });

/** Suivi d'expédition saisi par le vendeur. */
export const suiviSchema = z.object({
  numeroSuivi: z.string().trim().max(80).optional().default(""),
  transporteur: z.string().trim().max(60).optional().default(""),
});

/** Modification du profil (onglet Profil) : bio et photos bornées. */
export const profilSchema = z.object({
  prenom: z.string().trim().min(1, "Prénom requis.").max(60),
  nom: z.string().trim().min(1, "Nom requis.").max(60),
  bio: z.string().trim().max(280, "Bio : 280 caractères maximum.").optional().default(""),
  avatar: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(imageValide, MESSAGE_IMAGE_INVALIDE),
  couverture: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(imageValide, MESSAGE_IMAGE_INVALIDE),
});

/** Changement de mot de passe : actuel vérifié dans l'action (bcrypt). */
export const motDePasseSchema = z
  .object({
    actuel: z.string().min(1, "Mot de passe actuel requis."),
    nouveau: z.string().min(8, "Nouveau mot de passe : 8 caractères minimum."),
    confirmation: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.nouveau !== data.confirmation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmation"],
        message: "Les mots de passe diffèrent.",
      });
    }
    if (data.nouveau === data.actuel) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["nouveau"],
        message: "Choisissez un mot de passe différent de l'actuel.",
      });
    }
  });
