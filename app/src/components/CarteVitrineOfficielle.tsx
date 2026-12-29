import Link from "next/link";
import { IconeBouclierCoche, IconeEnvol } from "@/components/Icones";
import { HREF_VITRINE_OFFICIELLE } from "@/lib/vitrine-officielle";

/**
 * Première vitrine du flux, toujours épinglée : la vitrine officielle
 * Envolia, qui porte la documentation vendeur. Aucun pourcentage ici,
 * côté client on montre les produits ; le détail est dans la vitrine.
 */
export default function CarteVitrineOfficielle() {
  return (
    <Link
      href={HREF_VITRINE_OFFICIELLE}
      className="carte-vitrine-officielle d-flex align-items-center gap-3 text-decoration-none rounded-4 p-3 p-md-4"
      aria-label="Vitrine officielle Envolia : documentation pour les vendeurs"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icon.png"
        alt=""
        width={56}
        height={56}
        className="rounded-4 flex-shrink-0 bg-white"
      />
      <span className="flex-grow-1 min-w-0">
        <span className="d-flex flex-wrap align-items-center gap-2">
          <strong className="fs-5 text-white">Envolia</strong>
          <span className="badge rounded-pill bg-white carte-vitrine-badge d-inline-flex align-items-center gap-1">
            <IconeBouclierCoche taille={14} /> Officiel
          </span>
          <span className="badge rounded-pill text-bg-light">Première vitrine</span>
        </span>
        <span className="d-block small mt-1" style={{ color: "rgba(255,255,255,0.92)" }}>
          La vitrine de la plateforme : vendre, tarifs, portes de sortie et
          incubation, tout est expliqué ici.
        </span>
      </span>
      <span className="btn btn-light rounded-pill fw-semibold d-inline-flex align-items-center gap-1 flex-shrink-0">
        <IconeEnvol taille={18} />
        <span className="d-none d-sm-inline">Visiter</span>
      </span>
    </Link>
  );
}
