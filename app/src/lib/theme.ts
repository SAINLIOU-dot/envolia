/** Mode clair / sombre Envolia — logique pure, testable. */

export type Theme = "light" | "dark";

export const CLE_THEME = "envolia-theme";

/** Un choix mémorisé valide gagne ; sinon on suit le système. */
export function resoudreTheme(
  memorise: string | null | undefined,
  systemeSombre: boolean,
): Theme {
  if (memorise === "dark" || memorise === "light") return memorise;
  return systemeSombre ? "dark" : "light";
}

export function basculerTheme(theme: Theme): Theme {
  return theme === "dark" ? "light" : "dark";
}

/** Lit le thème dans une chaîne de cookies (document.cookie). */
export function themeDepuisCookies(cookies: string): Theme | null {
  const paire = cookies
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${CLE_THEME}=`));
  const valeur = paire?.slice(CLE_THEME.length + 1);
  return valeur === "dark" || valeur === "light" ? valeur : null;
}
