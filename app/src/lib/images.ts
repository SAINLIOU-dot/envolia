/**
 * Images produit et de blocs — solution MVP gratuite, sans stockage externe :
 * l'image choisie par le vendeur est redimensionnée et compressée dans son
 * navigateur (canvas), puis envoyée en data URL et stockée en base.
 * Limite stricte pour garder la base légère ; migration future vers un
 * stockage objet (Vercel Blob, S3…) quand le budget le permettra.
 */

/** Taille maximale d'une image après compression (~700 Ko de data URL). */
export const MAX_IMAGE_CHARS = 700_000;

const DATA_URL_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

/**
 * Image acceptée côté serveur : URL https://… OU data URL jpeg/png/webp
 * de taille bornée. Le SVG est refusé (risque de script embarqué).
 */
export function imageValide(valeur: string): boolean {
  const v = valeur.trim();
  if (v === "") return true;
  if (/^https?:\/\/\S+$/.test(v)) return v.length <= 2000;
  return v.length <= MAX_IMAGE_CHARS && DATA_URL_RE.test(v);
}

export const MESSAGE_IMAGE_INVALIDE =
  "Image invalide : choisissez un fichier image (JPEG, PNG ou WebP) ou collez une URL https://…";

/**
 * Compresse un fichier image dans le navigateur : max 1000 px de côté,
 * JPEG qualité ~0,82 (avec paliers si le résultat reste trop lourd).
 * Retourne une data URL prête à être envoyée dans le champ photo.
 * À n'appeler que côté client.
 */
export async function compresserImage(fichier: File): Promise<string> {
  if (!fichier.type.startsWith("image/") || fichier.type === "image/svg+xml") {
    throw new Error("Choisissez un fichier image (JPEG, PNG ou WebP). Le SVG n'est pas accepté.");
  }
  const bitmap = await createImageBitmap(fichier).catch(() => null);
  const source: CanvasImageSource | null = bitmap;
  if (!source || !bitmap) throw new Error("Impossible de lire cette image, essayez un autre fichier.");
  const echelle = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * echelle));
  canvas.height = Math.max(1, Math.round(bitmap.height * echelle));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Compression impossible dans ce navigateur.");
  // Fond blanc : les PNG transparents deviennent propres en JPEG.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const qualite of [0.82, 0.7, 0.58, 0.45]) {
    const dataUrl = canvas.toDataURL("image/jpeg", qualite);
    if (dataUrl.length <= MAX_IMAGE_CHARS) return dataUrl;
  }
  throw new Error(
    "Image trop lourde même après compression (plus de 700 Ko) : choisissez une photo plus simple ou plus petite.",
  );
}
