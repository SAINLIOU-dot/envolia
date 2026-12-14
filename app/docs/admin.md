# Console d'administration Envolia

La console vit sur **`/admin`** (connecté avec un compte de rôle
`ADMIN` ; tout autre compte reçoit un 404). Sections : Vue
d'ensemble (KPI, graphiques 30 jours, commissions par source),
Utilisateurs (recherche, pagination, changement de rôle avec
garde-fous), Boutiques (SIRET, domaine, activation des domaines
vendeurs), Commandes (filtres statut/source, simulation distinguée
du réel Stripe), Services (état Stripe, commissions en vigueur,
santé de la base — jamais de clé affichée), Demandes de sortie,
Journal d'audit (chaque action sensible y est tracée, lecture
seule). Les e-mails sont masqués par défaut ; le bouton « Révéler »
affiche l'adresse complète et journalise l'action.

## Créer ou promouvoir le compte administrateur

Le mot de passe ne transite **jamais** par le chat ni par le code :
il est lu depuis l'environnement au moment où **vous** lancez le
script. Le script est idempotent : sur un compte existant, il le
promeut `ADMIN` sans toucher à son mot de passe.

### Option A — promouvoir votre compte existant (recommandé)

Depuis un clone du dépôt, avec la chaîne de connexion de la base de
production (Neon, via le tableau de bord Vercel → Storage → la base
→ « .env.local » ou l'onglet Connection strings de Neon ; ne la
collez nulle part ailleurs que dans votre terminal) :

```bash
cd app
npm install
DATABASE_URL="postgresql://…" \
ADMIN_EMAIL="votre-email@exemple.fr" \
npm run admin:creer
```

### Option B — créer un compte admin dédié

```bash
cd app
npm install
DATABASE_URL="postgresql://…" \
ADMIN_EMAIL="admin@exemple.fr" \
ADMIN_PASSWORD="un-mot-de-passe-long-et-unique" \
npm run admin:creer
```

Le mot de passe doit faire au moins 10 caractères ; il est haché
avec bcrypt avant stockage et n'est jamais affiché.

### Réinitialiser le mot de passe d'un admin

```bash
DATABASE_URL="postgresql://…" \
ADMIN_EMAIL="admin@exemple.fr" \
ADMIN_PASSWORD="nouveau-mot-de-passe-long" \
ADMIN_RESET_PASSWORD=1 \
npm run admin:creer
```

Ensuite : connectez-vous sur le site avec ce compte, le bouton
**Administration** apparaît dans la barre de navigation, ou ouvrez
directement `/admin`.

## Garde-fous intégrés

- Rôle `ADMIN` relu en base à chaque page et chaque action (pas
  seulement le JWT) ; non-admin = 404.
- Impossible de modifier son propre rôle depuis la console, ni de
  retirer le dernier administrateur.
- Aucun mot de passe, hash, clé Stripe ou secret affiché.
- Journal d'audit `AdminLog` : changement de rôle, activation /
  désactivation de domaine, statut de demande de sortie,
  révélation d'e-mail.
- CA réel Stripe et CA en simulation toujours séparés et étiquetés.
