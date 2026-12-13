# Envolia

**Lancez votre vitrine, puis envolez-vous.**

Je développe seul Envolia, une plateforme tremplin pour artisans et créateurs en France : je leur permets de vendre dès le premier jour, de construire leur propre vitrine, d'être accompagnés dans leur croissance, puis de s'émanciper librement — sans jamais être enfermés dans ma plateforme.

- **Application en ligne** : https://envolia.vercel.app/
- **Prototype HTML** : https://sainliou-dot.github.io/envolia/

## Le problème

Un artisan ou un créateur qui veut vendre en ligne doit choisir entre :

- les **marketplaces**, qui apportent du trafic mais empilent les frais et gardent la main sur le client, les données et la vitrine ;
- les **constructeurs de boutique**, qui donnent une vraie boutique mais aucun trafic, avec un abonnement à payer avant même la première vente.

Et dans les deux cas, le financement reste quasi inaccessible pour une très petite activité, alors même que ses ventes en ligne prouvent son potentiel.

## Ma solution : trois rôles, un parcours

1. **Client** — Il découvre les produits dans un flux visuel de cartes, en commençant par les plus vendus. Un clic ouvre la vitrine complète du vendeur : produits, prix, avis. Il peut acheter, mettre en favoris et échanger directement avec le vendeur.
2. **Vendeur** — À tout moment, un client peut basculer en vendeur : il enregistre ses marchandises, personnalise sa vitrine par glisser-déposer (designs préfaits ou assistant de composition), gère ses commandes, sa livraison et ses codes promo, et suit ses statistiques avec des conseils concrets.
3. **Vendeur incubé** *(phase ultérieure)* — Quand les ventes prouvent le potentiel d'une boutique, je pourrai l'accompagner financièrement, d'abord par de petites avances adossées à son historique de ventes réel, avec des garde-fous stricts : ne financer qu'avec des revenus déjà encaissés.

## Ma promesse : jamais enfermé

Quand un vendeur a grandi, je lui garantis trois portes de sortie :

1. **Gestion décentralisée** — sa boutique devient autonome, sur son propre nom de domaine ;
2. **Duplicata** — il garde sa vitrine Envolia et son trafic, tout en déployant un clone sur son propre domaine pour construire sa marque ;
3. **Délocalisation** — il exporte ses données (catalogue, commandes) vers un autre écosystème, par exemple Shopify ou WooCommerce, sans repartir de zéro.

L'export des données est déjà fonctionnel : la liberté de sortie est construite dans l'architecture dès le départ.

### Le duplicata, moteur d'élargissement

La technologie du duplicata — constructeur de pages par glisser-déposer, designs préfaits, assistant de composition, hébergement et maintenance — pourra ensuite créer des sites web complets pour d'autres publics : **particuliers** (portfolio, site personnel), **écoles et organismes de formation** (formations, inscriptions, espace élèves), **restaurants** (menu, réservations, commande), associations, prestataires de services et professions libérales, avec des modules métier dédiés. Je ferai cette expansion après la validation du cœur artisanat et créateurs : c'est mon point de départ, pas ma limite.

## Modèle économique

- **Commission unique et lisible, sans abonnement ni frais de fiche : 8 % tout compris sur les ventes marketplace, 4 % sur les ventes directes** (domaine propre/partage), jamais sur les frais de port, après remise. Le vendeur ne paie que lorsqu'il vend. Détail et simulateur comparatif : https://envolia.vercel.app/tarifs
- **À terme** : accompagnement financier (partage de chiffre d'affaires), services de sortie (domaine propre, maintenance du duplicata), partenariats (logistique, migration), et création/hébergement de sites web pour d'autres secteurs via le duplicata.

## Ce qui fonctionne déjà

- Marketplace : cartes produits, classement des plus vendues, recherche, avis, favoris, messagerie client-vendeur ;
- Vitrines vendeurs personnalisables par glisser-déposer, designs préfaits, assistant de composition, photos produits ;
- Panier et commandes par boutique, livraison et retours réglables par le vendeur, numéro de suivi, codes promo ;
- Tableau de bord vendeur : statistiques réelles, conseils de croissance, import de catalogue (CSV / export Etsy), badge « SIRET vérifié », export complet des données ;
- Paiements Stripe Connect intégrés au code, en cours d'activation (mode simulation explicite en attendant).

## Structure du dépôt

- `app/` — l'application principale : Next.js 15 + TypeScript + Bootstrap 5.3, PostgreSQL + Prisma, Auth.js, déployée sur Vercel ;
- `site/` — le prototype interactif HTML + Bootstrap, publié via GitHub Pages.

## Lancer l'application en local

Prérequis : Node.js 20+ et une base PostgreSQL accessible.

```bash
cd app
npm install
cp .env.example .env   # remplir DATABASE_URL et AUTH_SECRET
npx prisma migrate dev
npm run dev            # http://localhost:3000
```

Sans clés Stripe, les commandes fonctionnent en mode simulation. Les commissions sont lues depuis `COMMISSION_PCT` et `COMMISSION_DIRECT_PCT` (8 et 4 en production, aucun taux codé en dur dans le code). Ne jamais committer de secret : voir `app/.env.example` pour la liste des variables.

## Feuille de route

1. **Valider** — première cohorte de vendeurs pilotes artisanat/créateurs, paiements réels, premières ventes ;
2. **Faire grandir** — marketing intégré, domaine propre du vendeur, variantes produit, visibilité des vitrines ;
3. **Incuber** — financement des vendeurs à potentiel, après validation du cadre juridique français, et automatisation des trois options de sortie ;
4. **Élargir par le duplicata** — sites web pour particuliers, écoles, restaurants et autres secteurs, une fois le cœur artisanat validé.

Mon principe directeur : valider le produit et les ventes avant d'ajouter la brique financière, et ne jamais financer avec de l'argent non encaissé.

## Partenariats

Je suis pour l'instant le seul développeur du projet et je cherche des partenaires : vendeurs pilotes et réseaux d'artisans, appui commercial, renfort technique, expertise juridique, financière ou logistique. Si le projet vous parle, ouvrez une issue ou contactez-moi via GitHub.

## Licence

Projet en développement actif, pas encore placé sous licence open source. Tous droits réservés pour l'instant.

<!-- Redéploiement Vercel : 2026-12-13 -->

