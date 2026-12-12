export const metadata = { title: "Mentions légales — Envolia" };

export default function MentionsLegales() {
  return (
    <main className="container py-4" style={{ maxWidth: "52rem" }}>
      <h1 className="h3 fw-bold mb-3">Mentions légales</h1>
      <div className="alert alert-warning">
        Brouillon à faire valider par un professionnel du droit avant
        l&apos;ouverture publique. Les champs entre crochets restent à
        compléter par l&apos;éditeur.
      </div>

      <h2 className="h5 fw-bold mt-4">Éditeur du site</h2>
      <ul>
        <li>Raison sociale : [À COMPLÉTER]</li>
        <li>Forme juridique : [À COMPLÉTER]</li>
        <li>Capital social : [À COMPLÉTER]</li>
        <li>Adresse du siège : [À COMPLÉTER]</li>
        <li>SIRET : [À COMPLÉTER]</li>
        <li>Numéro de TVA intracommunautaire : [À COMPLÉTER]</li>
        <li>Adresse e-mail de contact : [À COMPLÉTER]</li>
        <li>Directeur de la publication : [À COMPLÉTER]</li>
      </ul>

      <h2 className="h5 fw-bold mt-4">Hébergement</h2>
      <p>
        Le site est hébergé par Vercel Inc. (application) et Neon Inc.
        (base de données, région Francfort, Union européenne). Le code source
        est hébergé sur GitHub (GitHub, Inc.). Les paiements, lorsqu&apos;ils
        sont activés, sont traités par Stripe.
      </p>

      <h2 className="h5 fw-bold mt-4">Nature du service</h2>
      <p>
        Envolia est une plateforme permettant à des vendeurs indépendants
        (artisans et créateurs) d&apos;ouvrir une vitrine en ligne et de vendre
        leurs produits. Chaque vendeur est responsable des produits
        qu&apos;il propose, de leurs descriptions, de leurs prix et de leur
        livraison. Envolia n&apos;est pas le vendeur des produits proposés par
        les boutiques hébergées.
      </p>

      <h2 className="h5 fw-bold mt-4">Propriété intellectuelle</h2>
      <p>
        La marque Envolia, le logo et les contenus propres à la plateforme
        sont protégés. Les contenus publiés par les vendeurs (textes, photos,
        descriptions) restent leur propriété ; ils accordent à Envolia une
        licence d&apos;affichage nécessaire au fonctionnement de leur vitrine.
      </p>

      <h2 className="h5 fw-bold mt-4">Données personnelles</h2>
      <p>
        Le traitement des données personnelles est décrit dans la{" "}
        <a href="/confidentialite">politique de confidentialité</a>.
      </p>
    </main>
  );
}
