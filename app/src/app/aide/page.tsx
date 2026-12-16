import type { Metadata } from "next";
import Link from "next/link";
import {
  IconeCoeur,
  IconeMessage,
  IconePanier,
  IconeProfil,
} from "@/components/Icones";
import { HREF_VITRINE_OFFICIELLE } from "@/lib/vitrine-officielle";

export const metadata: Metadata = {
  title: "Aide — Envolia",
  description:
    "Aide pour les clients Envolia : acheter en 3 clics, favoris, messages aux vendeurs, commandes, livraison et retours.",
  alternates: { canonical: "/aide" },
};

/**
 * Aide client uniquement : acheter, favoris, messages, commandes,
 * livraison, retours. Aucun pourcentage, aucune documentation vendeur
 * ici — elle vit dans la vitrine officielle Envolia, première du flux.
 */
export default function Aide() {
  const faq = [
    {
      q: "Comment acheter en 3 clics ?",
      r: "Cliquez sur un produit du marché, ajoutez-le au panier, puis confirmez la commande. La vitrine du vendeur est à un clic depuis chaque carte, pour voir tout son marché, ses prix et ses avis.",
    },
    {
      q: "Les paiements sont-ils réels ?",
      r: "Pas encore : la phase pilote fonctionne en simulation, aucun argent réel ne circule. C'est indiqué au moment de commander.",
    },
    {
      q: "Comment suivre ma commande ?",
      r: "Dans « Mes commandes », accessible depuis la barre de navigation. Quand le vendeur expédie, le transporteur et le numéro de suivi y apparaissent.",
    },
    {
      q: "Livraison et retours, comment ça marche ?",
      r: "Chaque vendeur fixe ses frais de port, son délai d'expédition et sa politique de retours : ils sont affichés sur sa vitrine et sur la fiche produit avant l'achat. En cas de question, écrivez-lui directement.",
    },
    {
      q: "Comment contacter un vendeur ?",
      r: "Depuis la fiche produit ou sa vitrine, le bouton message ouvre une conversation directe. Vos échanges sont regroupés dans « Messages ».",
    },
    {
      q: "À quoi servent les favoris ?",
      r: "Le cœur sur chaque carte enregistre le produit dans vos favoris, pour le retrouver en un clic depuis la barre de navigation.",
    },
  ];
  return (
    <main className="container py-4 py-md-5" style={{ maxWidth: "56rem" }}>
      <h1 className="fw-bold mb-1">Aide</h1>
      <p className="text-body-secondary mb-4">
        Tout pour acheter sereinement sur le marché Envolia.
      </p>

      <div className="row g-3 mb-5">
        {[
          { href: "/", icone: IconePanier, titre: "Acheter", texte: "Produit, panier, commande : trois clics depuis le marché." },
          { href: "/favoris", icone: IconeCoeur, titre: "Mes favoris", texte: "Vos produits enregistrés avec le cœur, retrouvés en un clic." },
          { href: "/messages", icone: IconeMessage, titre: "Mes messages", texte: "Vos conversations directes avec les vendeurs." },
          { href: "/commandes", icone: IconeProfil, titre: "Mes commandes", texte: "Suivi, transporteur et numéro d'expédition quand c'est parti." },
        ].map((carte) => (
          <div className="col-md-6" key={carte.href}>
            <Link href={carte.href} className="card h-100 border-0 shadow-sm rounded-4 text-decoration-none text-body">
              <div className="card-body p-4">
                <span className="badge rounded-circle bg-primary-subtle text-primary p-2 d-inline-flex mb-2">
                  <carte.icone taille={24} />
                </span>
                <h2 className="h5 fw-bold">{carte.titre}</h2>
                <p className="text-body-secondary mb-0">{carte.texte}</p>
              </div>
            </Link>
          </div>
        ))}
      </div>

      <h2 className="h4 fw-bold mb-3">Questions fréquentes</h2>
      <div className="accordion mb-5" id="faq-aide">
        {faq.map((item, index) => (
          <div className="accordion-item" key={item.q}>
            <h3 className="accordion-header">
              <button
                className={`accordion-button ${index === 0 ? "" : "collapsed"}`}
                type="button"
                data-bs-toggle="collapse"
                data-bs-target={`#faq-${index}`}
                aria-expanded={index === 0}
                aria-controls={`faq-${index}`}
              >
                {item.q}
              </button>
            </h3>
            <div
              id={`faq-${index}`}
              className={`accordion-collapse collapse ${index === 0 ? "show" : ""}`}
              data-bs-parent="#faq-aide"
            >
              <div className="accordion-body text-body-secondary">{item.r}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="d-flex flex-wrap align-items-center gap-2">
        <Link href="/" className="btn btn-primary rounded-pill">Retour au marché</Link>
        <span className="small text-body-secondary">
          Vous voulez vendre ? La documentation vendeur est dans{" "}
          <Link href={HREF_VITRINE_OFFICIELLE}>la vitrine officielle Envolia</Link>,
          première vitrine du marché.
        </span>
      </div>
    </main>
  );
}
