# Envolia — application (Sprints 1 à 3 du MVP)

Socle Next.js du SaaS tremplin Envolia (France, niche artisanat et créateurs).
Le prototype HTML/Bootstrap reste dans `../site/` ; cette app en reprend l'esprit
et les classes Bootstrap. Architecture : `../architecture-technique.md`.

**Stack** : Next.js 15 (App Router) + TypeScript + Bootstrap 5.3 (pas Tailwind,
couleur de marque `#2f6fed` via `src/app/envolia.css`), PostgreSQL + Prisma 6,
Auth.js v5 (next-auth), hébergement visé Vercel. Aucun prix/commission codé en dur :
les tarifs ne sont pas encore décidés.

## Démarrage

Prérequis : Node.js 20+, une base PostgreSQL accessible.

```bash
cd app
npm install
cp .env.example .env   # puis remplir DATABASE_URL et AUTH_SECRET
npx prisma migrate dev --name init   # crée les tables
npm run dev            # http://localhost:3000
```

Variables d'environnement (voir `.env.example`, jamais de secret commité) :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion PostgreSQL (hébergement UE recommandé, RGPD) |
| `AUTH_SECRET` | Secret Auth.js — générer avec `npx auth secret` ou `openssl rand -base64 32` |
| `AUTH_TRUST_HOST` | `true` en local derrière un proxy / test en mode production (automatique sur Vercel) |
| `S3_*` | Stockage photos UE (préparé, upload pas encore branché — URL d'image en attendant) |
| `COMMISSION_PCT` | Commission Envolia en % — **taux non décidé**, vide/0 par défaut, aucun taux codé en dur |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe (**test** pour développer) ; sans elle : mode simulation |
| `STRIPE_WEBHOOK_SECRET` | Secret de signature des webhooks Stripe |
| `NEXT_PUBLIC_URL` | URL publique (domaine décidé : https://envolia.app, pas encore enregistré) |

Commandes :

```bash
npm run dev            # développement
npm run build          # prisma generate + build de production (sans BDD connectée)
npm run start          # serveur de production
npm run typecheck      # tsc --noEmit
npm run prisma:migrate # migrations
npm run prisma:studio  # explorer la base
npm run db:seed        # données de démo artisanat (explicite uniquement, jamais auto)
npm run test:isolation # tests d'isolation multi-tenant (base de test requise)
npm run test:commandes # commission, idempotence, isolation commandes
npm test               # les deux suites
```

## Ce qui est fait (Sprint 1)

- **Pages** : accueil (hero + cartes produits d'exemple artisanat + 3 sorties),
  `/connexion`, `/inscription`, `/dashboard` (protégée),
  `/dashboard/devenir-vendeur`.
- **Auth.js** : provider Credentials (e-mail + mot de passe hashé bcrypt),
  session JWT portant `id` et `role` (`CLIENT`, `SELLER`, `INCUBATED_SELLER`,
  `ADMIN`), middleware protégeant `/dashboard/*`, redirection vers `/connexion`.
- **Inscription** (Server Action + validation zod) : prénom, nom, e-mail unique,
  mot de passe ≥ 8 caractères + confirmation, choix client/vendeur ; si vendeur :
  nom de boutique + SIRET (14 chiffres) obligatoires, slug généré et unique
  (`/boutique/[slug]`), boutique créée en même temps que le compte, connexion
  immédiate.
- **Bascule client → vendeur** : un client connecté ouvre sa vitrine depuis le
  dashboard (boutique + SIRET), son rôle passe à `SELLER` et le JWT est mis à jour,
  sans perdre son compte.
- **Dashboard** : affiche rôle, boutique (nom, slug, SIRET), compteurs produits et
  commandes ; invite les clients à devenir vendeurs.
- **Prisma** : schéma complet de l'architecture (`User`, `Shop`, `Product`,
  `ProductVariant`, `Order` avec `source` marketplace/domaine, `OrderItem`,
  `Favorite`, `Domain`, `RbfContract`, `ExitRequest`), client singleton
  (`src/lib/prisma.ts`), montants en centimes, `shopId` sur chaque table métier.
- **Build vérifié** : `npm run build` et `npm run typecheck` passent sans base
  connectée (aucun appel BDD au build ; les pages authentifiées sont dynamiques).
  Schéma et parcours testés sur un PostgreSQL éphémère local : création d'un
  vendeur avec boutique, vérification bcrypt, bascule client → vendeur, connexion
  Auth.js de bout en bout (session avec rôle, dashboard affichant la boutique).

## Ce qui est fait (Sprint 2)

- **Catalogue vendeur** (`/dashboard/produits`) : liste de SA boutique, création,
  édition, suppression (nom, description, prix saisi en euros → centimes, stock,
  catégorie, photo par URL, publié/brouillon), validation zod. Upload S3 UE
  préparé (variables `S3_*` dans `.env.example`), pas encore branché.
- **Vitrine publique** `/boutique/[slug]` : produits publiés uniquement, filtres
  par catégorie, tri par prix, thème JSON appliqué (3 thèmes : classique, épuré,
  chaleureux + couleur), 404 si slug inconnu.
- **Fiche produit** `/boutique/[slug]/produit/[id]` : détail, stock, bouton
  panier provisoire (compteur localStorage, désactivé si épuisé ; vrai panier
  au Sprint 3), 404 si produit d'une autre boutique ou brouillon.
- **Accueil marketplace réel** : cartes des produits publiés de toutes les
  boutiques, recherche par nom/boutique/catégorie (`?q=`), état vide propre.
- **Personnalisation** (`/dashboard/personnalisation`) : thème + couleur +
  description enregistrés dans `Shop.theme`/description, reflétés en public.
- **Isolation multi-tenant stricte** : le `shopId` est résolu côté serveur
  depuis la session (`src/lib/actions-produits.ts`), toutes les requêtes
  catalogue filtrent dessus (`src/lib/catalogue.ts`). Tests automatisés
  `tests/isolation.test.mts` (6 tests : lecture/édition/suppression croisées
  impossibles, brouillons invisibles) — verts sur PostgreSQL éphémère local,
  avec seed démo et 18 vérifications E2E HTTP (cartes, recherche, vitrine,
  filtres, tri, fiche, 404, connexion vendeur, dashboard isolé).
- **Seed démo** `npm run db:seed` : 2 boutiques artisanat + produits (dont un
  brouillon), idempotent, uniquement sur demande explicite. Comptes démo
  documentés dans `prisma/seed.mjs`.

## Limites connues

- Pas encore de migration Prisma versionnée dans le dépôt : lancer
  `npx prisma migrate dev --name init` à la première installation.
- Photos par URL seulement (upload S3 à brancher avec de vrais identifiants).
- Sans clés Stripe : commandes en mode simulation uniquement (voir Sprint 3).
- Pas d'e-mails (vérification d'adresse, mot de passe oublié), pas d'OAuth.
- La navbar lit la session : les pages sont rendues dynamiquement.
- Dans l'environnement de test, le téléchargement des moteurs Prisma par le
  CLI était réinitialisé par le réseau : `npx next build` et le typecheck sont
  verts et le client déjà généré a servi aux tests ; un `npm install` normal
  récupère les moteurs ailleurs.

## Ce qui est fait (Sprint 3)

- **Panier réel par boutique** (choix documenté : un paiement = un vendeur,
  aligné Stripe Connect ; ajouter un produit d'une autre boutique remplace le
  panier, avec avertissement). Cookie httpOnly (ids + quantités seulement),
  page `/panier` : quantités, retrait, **totaux recalculés côté serveur**
  depuis les prix en base, stock vérifié au checkout. Ajout depuis la fiche
  produit et depuis les cartes de la vitrine/marketplace.
- **Commandes** : `Order` + `OrderItem` (prix figés en centimes, source
  marketplace/domaine tracée, commission calculée serveur), décrément de
  stock transactionnel à la confirmation, statuts (en attente, payée,
  payée (simulation), expédiée, livrée, annulée/expirée/échec). Page client
  `/commandes`, page vendeur `/dashboard/commandes` (sa boutique uniquement,
  marquer expédiée/livrée).
- **Commission** : lue depuis `COMMISSION_PCT`, **0 par défaut, taux non
  décidé** — aucun pourcentage codé en dur.
- **Stripe Connect FR** : onboarding vendeur Express depuis le dashboard
  (statut stocké sur la boutique, mis à jour par webhook `account.updated`),
  Stripe Checkout avec `application_fee_amount` = commission et transfert au
  compte vendeur, webhook `/api/webhooks/stripe` **signé et idempotent**
  (journal `StripeEvent` : un événement rejoué ne crée ni double commande ni
  double décrément), gestion succès/échec/expiration.
- **Mode simulation explicite** (état actuel, sans clés Stripe) : le panier
  l'affiche clairement, la commande est créée « payée (simulation) », stock
  décrémenté. Dès que `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` (test) sont
  renseignées, le vrai flux prend le relais ; un vendeur non connecté à
  Stripe ne peut alors pas recevoir de commande.
- **Vérifié** : typecheck et build Next verts (17 routes) ; tests automatisés
  13/13 (isolation produits + commission à plusieurs taux dont 0, commande
  simulée, confirmation et webhook idempotents, isolation commandes) ;
  E2E HTTP 12/12 sur PostgreSQL éphémère local (seed, inscription, cartes,
  panier, commande simulée, mes commandes, commandes vendeur, expédition,
  isolation, webhook sans clés = 503).
- **Non testé faute de clés Stripe** : onboarding réel, Checkout hébergé et
  webhooks signés de bout en bout (le code suit l'API Stripe, la logique
  métier derrière est testée). À valider avec des clés de test + Stripe CLI
  (`stripe listen --forward-to localhost:3000/api/webhooks/stripe`).

### Tester le paiement

1. **Simulation** (défaut) : `npm run db:seed`, s'inscrire comme client,
   ajouter un produit, commander depuis `/panier`, voir `/commandes` et,
   côté vendeur démo, `/dashboard/commandes`.
2. **Stripe test** : renseigner `STRIPE_SECRET_KEY` (sk_test_…) et
   `STRIPE_WEBHOOK_SECRET`, lancer `stripe listen`, connecter le vendeur
   depuis le dashboard, payer avec la carte de test 4242… ; fixer
   `COMMISSION_PCT` seulement quand le taux sera décidé.

## Sprint 4 (suite prévue)

Dashboard minimal avec statistiques, export JSON/CSV admin, pages légales
(CGU, confidentialité, mentions), mise en production (domaine envolia.app +
redirection getenvolia.fr, enregistrement pas encore fait).
