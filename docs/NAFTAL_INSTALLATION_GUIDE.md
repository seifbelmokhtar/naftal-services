# NAFTAL SERVICE — Guide d’Installation et de Déploiement

## 1. Déploiement Node.js / React (Serveur Web & API)

### Prérequis
- Node.js 20+ (testé sur Node v22)
- Dépendances installées via `npm install`

### Variables d’environnement recommandées (`.env`)
- `PORT=3000`
- `NAFTAL_AUTH_SECRET=<chaîne_aléatoire_32+_caractères>` (recommandé en production pour conserver les sessions après redémarrage)
- `NAFTAL_DEV_OTP_ECHO=0` (laisser à `0` ou non défini en production pour ne jamais renvoyer les codes OTP dans les réponses HTTP)

### Commandes
```bash
npm install
npm run build
npm start
```
En développement : `npm run dev` (écoute sur `0.0.0.0:3000`).

---

## 2. Déploiement XAMPP (PHP 8.2 + MariaDB / MySQL)

### Étape 1 — Copier l’application PHP
Extraire `database/naftal-service-xampp-php82.zip` dans `C:\xampp\htdocs\naftal-service\` (le contenu de `xampp-php82/` doit se trouver directement dans `naftal-service/`).

### Étape 2 — Base de données MariaDB / MySQL
- **Nouvelle installation** :
  Importer `database/naftal_service_xampp.sql` dans phpMyAdmin (ou exécuter `setup.php` pour initialiser les 13 tables sans écraser d’éventuelles données existantes).
- **Mise à niveau d’une base existante (SANS perte de données)** :
  Importer `database/migration_security_7roles.sql` dans phpMyAdmin **ou** ouvrir `setup.php` connecté en `Administrateur` et cliquer sur **« Migrer colonnes sécurité (sans perte) »**.

### Étape 3 — Configurer la passerelle HTTP sécurisée (`NAFTAL_BRIDGE_TOKEN`)
Si vous utilisez le pont HTTP (`database/api.php` / `database/test-db.php`) depuis l’interface **Base de Données** de l’application React :
1. Définir un secret fort dans la configuration Apache XAMPP (`C:\xampp\apache\conf\extra\httpd-vhosts.conf` ou `.htaccess` local) :
   ```apache
   SetEnv NAFTAL_BRIDGE_TOKEN "votre-secret-long-aleatoire"
   ```
2. Redémarrer Apache dans le panneau XAMPP.
3. Renseigner ce même jeton dans l’onglet **Pont PHP XAMPP** de l’écran **Base de Données** (`Administrateur` uniquement).
*Note de sécurité :* sans `NAFTAL_BRIDGE_TOKEN` défini côté Apache, la passerelle refuse toute requête avec `HTTP 503` (fail-closed).

---

## 3. Identifiants Initiaux des 7 Rôles (Environnement de Démonstration)

Les mots de passe ne sont plus stockés en clair dans le code client ni dans la base SQL (`password_hash` salé `scrypt` / `$2y$10$` bcrypt). Identifiants seed initiaux :

| Profil | Rôle technique | Code | Mot de passe initial |
|---|---|---|---|
| **Directeur** | `Administrateur` | `ADM-2278` | `Admin@2278` |
| **Agent Commercial** | `Employé commercial` | `EMP-2278` | `Agent@2278` |
| **Agent Commercial** | `Employé commercial` | `EMP-2279` | `Agent@2279` |
| **Livreur** | `Livreur` | `LIV-01` | `Livreur@01` |
| **Livreur** | `Livreur` | `LIV-02` | `Livreur@02` |
| **Client PVA / GL / GD / Station S/S GD** | `Client` | `<CODE>` (ex. `N7619`, `C3454`, `R2736`, `R3121`) | `Naftal@<CODE>` (ex. `Naftal@N7619`) |

Il est recommandé de changer ces mots de passe depuis l’écran **Mon Profil** ou **Utilisateurs** dès la mise en service.
