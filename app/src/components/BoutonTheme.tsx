"use client";

import { useEffect, useState } from "react";
import { IconeLune, IconeSoleil } from "@/components/Icones";
import { basculerTheme, CLE_THEME, resoudreTheme, type Theme } from "@/lib/theme";

/**
 * Bascule clair / sombre en 1 clic. Le thème initial est posé avant
 * l'affichage par le script du layout (localStorage, sinon système) ;
 * ce bouton le lit, le bascule et mémorise le choix (localStorage + cookie).
 */
export default function BoutonTheme() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const actuel = document.documentElement.getAttribute("data-bs-theme");
    setTheme(
      actuel === "dark" || actuel === "light"
        ? actuel
        : resoudreTheme(
            localStorage.getItem(CLE_THEME),
            window.matchMedia("(prefers-color-scheme: dark)").matches,
          ),
    );
  }, []);

  function basculer() {
    const nouveau = basculerTheme(theme ?? "light");
    document.documentElement.setAttribute("data-bs-theme", nouveau);
    try {
      localStorage.setItem(CLE_THEME, nouveau);
    } catch {
      // Stockage indisponible : le cookie ci-dessous suffit.
    }
    document.cookie = `${CLE_THEME}=${nouveau}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    setTheme(nouveau);
  }

  const sombre = theme === "dark";
  return (
    <button
      type="button"
      onClick={basculer}
      className="btn btn-light rounded-circle p-2 lh-1"
      aria-label={sombre ? "Passer en mode clair" : "Passer en mode sombre"}
      title={sombre ? "Mode clair" : "Mode sombre"}
      aria-pressed={sombre}
    >
      {sombre ? <IconeSoleil taille={20} /> : <IconeLune taille={20} />}
    </button>
  );
}
