export const metadata = { title: "Conditions générales de vente — Envolia" };

export default function Cgv() {
  return (
    <main className="container py-4" style={{ maxWidth: "52rem" }}>
      <h1 className="h3 fw-bold mb-3">Conditions générales de vente</h1>
      <div className="alert alert-warning">
        Brouillon à faire valider par un professionnel du droit avant
        l&apos;ouverture publique. Les champs entre crochets restent à
        compléter par l&apos;éditeur. Le taux de commission de la plateforme
        est arrêté ci-dessous ; il ne s&apos;appliquera qu&apos;à
        l&apos;ouverture des paiements réels.
      </div>

      <h2 className="h5 fw-bold mt-4">1. Objet</h2>
      <p>
        Envolia met à disposition des vendeurs indépendants une vitrine en
        ligne et des outils de vente. Les présentes conditions encadrent
        l&apos;utilisation de la plateforme par les clients et les vendeurs.
        Chaque vente est conclue entre le client et le vendeur de la boutique
        concernée ; Envolia agit comme intermédiaire technique.
      </p>

      <h2 className="h5 fw-bold mt-4">2. Compte</h2>
      <p>
        L&apos;inscription requiert une adresse e-mail valide et un mot de
        passe. Le vendeur doit en outre fournir le nom de sa boutique et son
        numéro SIRET. Chaque utilisateur est responsable de la confidentialité
        de ses identifiants.
      </p>

      <h2 className="h5 fw-bold mt-4">3. Produits et prix</h2>
      <p>
        Les produits, descriptions, stocks et prix sont fixés par chaque
        vendeur, en euros toutes taxes comprises. Envolia ne garantit ni la
        disponibilité ni la conformité des produits proposés par les
        vendeurs, qui en assument l&apos;entière responsabilité.
      </p>

      <h2 className="h5 fw-bold mt-4">4. Commande et paiement</h2>
      <p>
        Une commande concerne une seule boutique. Le paiement est traité par
        Stripe (Stripe Connect) lorsque ce service est activé ; à défaut, la
        plateforme fonctionne en mode simulation et aucune somme réelle
        n&apos;est prélevée. À l&apos;ouverture des paiements réels, la
        commission d&apos;Envolia sera de 8 % du prix des produits (après
        remise éventuelle, hors frais de port) pour les ventes issues de la
        marketplace, et de 4 % pour les ventes directes (domaine propre du
        vendeur ou client amené par le vendeur). Aucun abonnement ni frais
        de mise en vente ne s&apos;y ajoute. Le détail figure sur la page
        Tarifs.
      </p>

      <h2 className="h5 fw-bold mt-4">5. Livraison</h2>
      <p>
        L&apos;expédition est assurée par le vendeur, dans les délais et aux
        conditions indiqués sur sa vitrine. Le vendeur informe le client de
        l&apos;expédition via le suivi de commande.
      </p>

      <h2 className="h5 fw-bold mt-4">6. Droit de rétractation</h2>
      <p>
        Conformément au Code de la consommation, le client consommateur
        dispose d&apos;un délai de 14 jours à compter de la réception du
        produit pour exercer son droit de rétractation auprès du vendeur,
        sauf exceptions légales (produits personnalisés, denrées
        périssables, etc.). Les modalités de retour sont précisées par chaque
        vendeur.
      </p>

      <h2 className="h5 fw-bold mt-4">7. Avis et messagerie</h2>
      <p>
        Les avis publiés doivent refléter une expérience réelle et rester
        respectueux. La messagerie client-vendeur est réservée aux échanges
        liés aux produits et commandes. Envolia peut retirer tout contenu
        illicite ou abusif.
      </p>

      <h2 className="h5 fw-bold mt-4">8. Liberté de sortie du vendeur</h2>
      <p>
        Le vendeur peut à tout moment exporter ses données (produits,
        commandes, thème de vitrine) depuis son tableau de bord, en JSON et
        CSV. Les options de sortie (boutique autonome, double présence,
        migration externe) seront décrites ici : [À COMPLÉTER].
      </p>

      <h2 className="h5 fw-bold mt-4">9. Responsabilité</h2>
      <p>
        Envolia s&apos;efforce d&apos;assurer la disponibilité de la
        plateforme sans garantie d&apos;absence d&apos;interruption. Sa
        responsabilité ne saurait être engagée pour les manquements des
        vendeurs ou des clients.
      </p>

      <h2 className="h5 fw-bold mt-4">10. Droit applicable</h2>
      <p>
        Les présentes conditions sont soumises au droit français. En cas de
        litige, une solution amiable sera recherchée avant toute action ; le
        client consommateur peut recourir à un médiateur de la consommation :
        [À COMPLÉTER].
      </p>
    </main>
  );
}
