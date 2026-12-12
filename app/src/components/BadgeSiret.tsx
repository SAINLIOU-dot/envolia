import { estSiretVerifie } from "@/lib/siret";
import { IconeBouclierCoche } from "./Icones";

/**
 * Badge « SIRET vérifié » : le numéro de SIRET de la boutique a passé le
 * contrôle du format officiel (14 chiffres + clé de Luhn). Libellé
 * honnête, infobulle explicite ; aucun badge négatif si non vérifié.
 */
export default function BadgeSiret({
  shop,
  compact = false,
}: {
  shop: { siret?: string | null; siretVerifie?: boolean | null };
  /** Version courte pour les cartes produits (icône + « SIRET vérifié »). */
  compact?: boolean;
}) {
  if (!estSiretVerifie(shop)) return null;
  return (
    <span
      className={`badge rounded-pill text-bg-success-subtle text-success-emphasis border border-success-subtle d-inline-flex align-items-center gap-1 ${
        compact ? "" : "py-2 px-3"
      }`}
      title="Le SIRET de cette boutique a passé le contrôle du format officiel (14 chiffres et clé de contrôle INSEE)."
    >
      <IconeBouclierCoche taille={compact ? 13 : 16} />
      SIRET vérifié
    </span>
  );
}
