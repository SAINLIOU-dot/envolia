import { prisma } from "./prisma";
import { SECTIONS_DOCUMENTATION, type SectionDocumentation } from "./vitrine-officielle";

/** Sections visibles pour la page publique ; repli code si vide/erreur. */
export async function sectionsVitrineOfficielle(): Promise<SectionDocumentation[]> {
  try {
    const rows = await prisma.sectionVitrineOfficielle.findMany({
      where: { visible: true }, orderBy: [{ ordre: "asc" }, { id: "asc" }],
    });
    if (rows.length === 0) return SECTIONS_DOCUMENTATION;
    return rows.map(({ id, titre, accroche, href, libelleLien }) => ({ id, titre, accroche, href, libelleLien }));
  } catch { return SECTIONS_DOCUMENTATION; }
}

/** Toutes les sections pour l'admin ; repli code si vide/erreur. */
export async function sectionsVitrineAdmin() {
  try {
    const rows = await prisma.sectionVitrineOfficielle.findMany({ orderBy: [{ ordre: "asc" }, { id: "asc" }] });
    if (rows.length > 0) return rows;
  } catch { /* repli ci-dessous */ }
  return SECTIONS_DOCUMENTATION.map((s, i) => ({ ...s, ordre: i + 1, visible: true }));
}
