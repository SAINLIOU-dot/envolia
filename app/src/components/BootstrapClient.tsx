"use client";

import { useEffect } from "react";

// Charge le JavaScript Bootstrap (menu mobile, accordéon...) côté navigateur.
export default function BootstrapClient() {
  useEffect(() => {
    // @ts-expect-error : Bootstrap ne fournit pas de types pour le bundle JS.
    import("bootstrap/dist/js/bootstrap.bundle.min.js");
  }, []);
  return null;
}
