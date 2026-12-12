export const metadata = { title: "Politique de confidentialité — Envolia" };

export default function Confidentialite() {
  return (
    <main className="container py-4" style={{ maxWidth: "52rem" }}>
      <h1 className="h3 fw-bold mb-3">Politique de confidentialité</h1>
      <div className="alert alert-warning">
        Brouillon à faire valider (RGPD / CNIL) avant l&apos;ouverture
        publique. Les champs entre crochets restent à compléter par
        l&apos;éditeur.
      </div>

      <h2 className="h5 fw-bold mt-4">Responsable du traitement</h2>
      <p>
        [À COMPLÉTER — raison sociale, adresse, e-mail de contact]. Délégué à
        la protection des données, le cas échéant : [À COMPLÉTER].
      </p>

      <h2 className="h5 fw-bold mt-4">Données collectées</h2>
      <ul>
        <li>Compte : prénom, nom, adresse e-mail, mot de passe (haché, jamais en clair).</li>
        <li>Vendeur : nom de boutique, SIRET, description, thème et blocs de vitrine, produits.</li>
        <li>Commandes : produits achetés, montants, statut, source (marketplace ou domaine propre).</li>
        <li>Favoris, avis (note et commentaire) et messages échangés avec les vendeurs.</li>
        <li>Panier : conservé dans un cookie technique.</li>
      </ul>
      <p>
        Aucune donnée bancaire n&apos;est stockée par Envolia : les paiements
        sont traités par Stripe.
      </p>

      <h2 className="h5 fw-bold mt-4">Finalités et bases légales</h2>
      <ul>
        <li>Fourniture du service (compte, vitrine, commandes, messagerie) : exécution du contrat.</li>
        <li>Avis et favoris : exécution du contrat et intérêt légitime.</li>
        <li>Sécurité et prévention de la fraude : intérêt légitime.</li>
        <li>Obligations comptables et fiscales : obligation légale.</li>
      </ul>

      <h2 className="h5 fw-bold mt-4">Sous-traitants</h2>
      <ul>
        <li><strong>Vercel</strong> : hébergement de l&apos;application.</li>
        <li><strong>Neon</strong> : base de données PostgreSQL, région Francfort (UE).</li>
        <li><strong>Stripe</strong> : paiements et comptes vendeurs (Stripe Connect), lorsque activé.</li>
        <li><strong>GitHub</strong> : hébergement du code source (aucune donnée client dans le dépôt).</li>
      </ul>
      <p>
        Certains sous-traitants peuvent traiter des données hors Union
        européenne dans le cadre de leurs garanties contractuelles
        (clauses contractuelles types) : [À COMPLÉTER après vérification].
      </p>

      <h2 className="h5 fw-bold mt-4">Durées de conservation</h2>
      <ul>
        <li>Compte et vitrine : durée de vie du compte, puis suppression ou anonymisation.</li>
        <li>Commandes et facturation : durée légale de conservation comptable.</li>
        <li>Messages et avis : durée de vie du compte concerné.</li>
      </ul>

      <h2 className="h5 fw-bold mt-4">Vos droits</h2>
      <p>
        Conformément au RGPD, vous disposez de droits d&apos;accès, de
        rectification, d&apos;effacement, de limitation, d&apos;opposition et
        de portabilité. Les vendeurs peuvent exporter leurs données à tout
        moment depuis leur tableau de bord (JSON/CSV). Pour exercer vos
        droits : [À COMPLÉTER — e-mail de contact]. Vous pouvez également
        saisir la CNIL (cnil.fr).
      </p>

      <h2 className="h5 fw-bold mt-4">Cookies</h2>
      <p>
        Envolia n&apos;utilise que des cookies techniques nécessaires au
        fonctionnement (session de connexion, panier). Aucun cookie
        publicitaire ni de mesure d&apos;audience tierce n&apos;est déposé à
        ce jour ; si cela change, cette page et le recueil du consentement
        seront mis à jour.
      </p>
    </main>
  );
}
