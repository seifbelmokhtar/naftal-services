# NAFTAL SERVICE — Portail Commercial & Gestion (FR / AR)

Application web full-stack bilingue (Français / Arabe, support RTL) pour la gestion commerciale et logistique de l'annexe **NAFTAL SERVICE — Mostaganem (CDS 2278)** : catalogue produits, commandes avec validation OTP, livraisons et bons de livraison, gestion des stocks, facturation QR, paiements, réclamations, avis clients, fournisseurs et administration RBAC à 7 rôles.

---

## Fonctionnalités principales

- **Portail public (FR/AR)** : page d'accueil, catalogue filtrable, fiches produits détaillées, localités, dépôts, schéma fonctionnel et suivi de commande public (données personnelles et montants masqués).
- **Authentification & Sécurité** : connexion par code ou e-mail, mots de passe hachés (`scrypt` côté Node.js, `bcrypt` `$2y$10$` côté SQL), jetons HMAC-SHA256 (`Authorization: Bearer`), verrouillage brute-force (`HTTP 429`), inscription restreinte aux profils clients et récupération de mot de passe par OTP non énumérant.
- **Séparation stricte des 7 rôles** :
  1. `Directeur / Administrateur` (`ADM-2278`)
  2. `Agent Commercial` (`EMP-2278`, `EMP-2279`)
  3. `Livreur` (`LIV-01`, `LIV-02`) — tournées assignées uniquement, Bon de Livraison sans prix/totaux, signalement d'échec avec motif
  4. `Client PVA` (ex. `N7619`)
  5. `Client GL` (ex. `C3454`)
  6. `Client GD` (ex. `R2736`)
  7. `Station S/S GD` (ex. `R3121`)
- **Opérations & Exports** : gestion des stocks et inventaire, factures imprimables avec QR code, exports CSV protégés contre l'injection de formules, passerelle MySQL/XAMPP optionnelle protégée par jeton (`NAFTAL_BRIDGE_TOKEN`).

---

## Stack technique

| Couche | Technologies |
|---|---|
| Frontend | React 19, Vite 8, TypeScript, Tailwind CSS v4 |
| Backend Node.js / Vercel | Express 4, `esbuild` bundle (`api/index.js`), `mysql2` |
| Pile PHP / XAMPP (séparée) | PHP 8.2, PDO, MariaDB / MySQL (`xampp-php82/`, `database/`) |

---

## Structure du projet

```text
.
├── api/
│   └── index.js                # Fonction serverless Vercel (générée par scripts/build-vercel.mjs)
├── database/                   # Schémas SQL non destructifs, migrations et pont PHP XAMPP
├── docs/                       # Rapports d'audit, matrice RBAC, tests et guides de déploiement
├── public/                     # Favicon et ressources statiques publiques
├── scripts/
│   ├── build-vercel.mjs        # Bundling esbuild de server.ts -> api/index.js
│   ├── vercel-entry.ts         # Point d'entrée serverless Express
│   └── verify-api.mjs          # Suite de tests HTTP / sécurité / assets (npm test)
├── src/
│   ├── assets/                 # Images locales produits
│   ├── components/             # Composants réutilisables (Shells, StatusBadge, QR, FormControls...)
│   ├── context/                # État global API + langue FR/AR
│   ├── data/                   # Catalogue, réseau, comptes seed (sans mots de passe)
│   ├── hooks/                  # Hooks de formulaires et validation temps réel
│   ├── i18n/                   # Dictionnaires FR / AR et formatage DZD
│   ├── utils/                  # RBAC, validation, formatters CSV, export SQL
│   └── views/                  # Vues publiques, commerciales, logistiques et administration
├── xampp-php82/                # Version PHP 8.2 / MySQL autonome pour XAMPP (exclue de Vercel)
├── .env.example                # Modèle des variables d'environnement
├── .gitignore
├── .vercelignore
├── package.json
├── server.ts                   # Serveur Express (dev / Node / prod)
├── serverAuthStore.ts          # Persistance serveur et filtrage RBAC
├── vercel.json                 # Configuration de déploiement Vercel
└── vite.config.ts
```

---

## Variables d'environnement

Copiez `.env.example` vers `.env` en local (ne jamais commiter `.env`).

| Variable | Obligatoire | Rôle |
|---|---|---|
| `PORT` | Non (`3000`) | Port HTTP en exécution Node.js locale |
| `NAFTAL_AUTH_SECRET` | **Oui en prod (Vercel)** | Secret aléatoire (32+ caractères) pour signer les sessions `Bearer` HMAC-SHA256 |
| `NAFTAL_BRIDGE_TOKEN` | Si pont PHP utilisé | Secret partagé pour sécuriser `database/api.php` et `database/test-db.php` |
| `NAFTAL_DEV_OTP_ECHO` | Non (laisser vide en prod) | Réservé aux tests automatisés isolés (`1` désactivé en production) |

---

## Installation & Commandes

```bash
# Installer les dépendances
npm install

# Lancer le serveur de développement (Express + Vite sur http://localhost:3000)
npm run dev

# Vérification TypeScript
npm run lint

# Build production (dist/ + api/index.js)
npm run build

# Lancer la suite de tests automatisés sur le bundle Vercel
npm test
```

---

## Déploiement sur GitHub et Vercel

1. **GitHub** : vérifiez que `.env` est ignoré et que `api/index.js`, `vercel.json`, `package.json`, `scripts/` et `database/` sont bien inclus dans votre commit.
2. **Vercel** : importez le dépôt depuis [vercel.com/new](https://vercel.com/new) :
   - **Framework Preset** : Vite (détecté via `vercel.json`)
   - **Install Command** : `npm install`
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`
   - Ajoutez la variable d'environnement **`NAFTAL_AUTH_SECRET`** (32+ caractères aléatoires) avant de déployer.

> **Remarque sur le stockage Vercel** : sans base de données externe connectée, la fonction serverless utilise `/tmp/naftal-service-data/naftal-store.json` (éphémère lors des redémarrages à froid). Pour une persistance définitive en production, connectez une base MySQL hébergée.

---

## Documentation détaillée

- [`docs/VERCEL_DEPLOY_GUIDE.md`](docs/VERCEL_DEPLOY_GUIDE.md) — Guide pas-à-pas Vercel
- [`docs/NAFTAL_INSTALLATION_GUIDE.md`](docs/NAFTAL_INSTALLATION_GUIDE.md) — Installation locale et XAMPP PHP 8.2
- [`docs/NAFTAL_ROLE_PERMISSION_MATRIX.md`](docs/NAFTAL_ROLE_PERMISSION_MATRIX.md) — Matrice des 7 rôles et permissions
- [`docs/NAFTAL_COMPLETE_AUDIT_REPORT.md`](docs/NAFTAL_COMPLETE_AUDIT_REPORT.md) — Rapport complet d'audit et corrections
- [`docs/NAFTAL_TEST_CASES.md`](docs/NAFTAL_TEST_CASES.md) — Cahier de tests et résultats honnêtes
- [`docs/NAFTAL_FIX_LOG.md`](docs/NAFTAL_FIX_LOG.md) — Journal détaillé des correctifs
