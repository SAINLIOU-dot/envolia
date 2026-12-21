import { libelleRole } from "@/lib/profil";

/** Couleurs de badge par rôle, les mêmes que dans la console admin. */
const CLASSES_ROLE: Record<string, string> = {
  ADMIN: "badge-role-admin",
  SELLER: "badge-role-vendeur",
  INCUBATED_SELLER: "badge-role-incube",
  CLIENT: "badge-role-client",
};

/**
 * Badge public du rôle d'une personne (Admin, Vendeur, Vendeur incubé,
 * Client) : affiché à côté de son nom dans la messagerie, sur sa vitrine
 * et sous ses avis, pour savoir à qui on a affaire.
 */
export default function BadgeRole({ role }: { role: string }) {
  return (
    <span className={`badge rounded-pill ${CLASSES_ROLE[role] ?? "badge-role-client"}`}>
      {libelleRole(role)}
    </span>
  );
}
