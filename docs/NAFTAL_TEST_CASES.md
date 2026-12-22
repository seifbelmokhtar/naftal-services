# NAFTAL SERVICE — Cahier de Recette et Tests de Sécurité

## 1. Résumé de Campagne

- **Environnement Node.js / Express (exécuté en direct sur serveur HTTP éphémère)** : `9 / 9` scénarios validés (`PASS`).
- **Build & Lint TypeScript / Vite** : Validés via `compile_applet` et `lint_applet` (`PASS`).
- **Environnement XAMPP PHP 8.2 / MariaDB** : Marqué **`BLOCKED`** en exécution dynamique dans ce conteneur Linux car les binaires `php` et `mysql`/`mysqld` ne sont pas installés dans l’environnement d’exécution. Les contrôles statiques sur les schémas SQL et les archives ZIP ont été exécutés avec succès.

---

## 2. Tests Automatisés Node.js / Express (Exécutés en Direct)

Commande exécutée : `NAFTAL_NO_LISTEN=1 NAFTAL_DEV_OTP_ECHO=1 npx tsx tmp_audit_verify.ts` (script supprimé après vérification, `.data/naftal-store.json` restauré à l’identique).

| ID | Scénario testé | Statut | Résultat observé |
|---|---|---|---|
| **TC-01** | Blocage des accès non authentifiés sur routes API et ressources sensibles | **PASS** | `GET /api/portal/state` → `401`, `GET /api/admin/download/naftal_service_xampp.sql` → `401`, `GET /database/naftal_service_xampp.sql` → `403`, `POST /api/orders` → `401`, `GET /api/orders/CMD-2026-0412/document` → `401`. |
| **TC-02** | Masquage des données publiques (`/api/bootstrap` et `/api/orders/track`) | **PASS** | `/api/bootstrap` ne renvoie que `[ok,products,categories,annexes,reviews,localitesCount,depotsCount]` sans `users`, `orders`, `passwordHash` ni mots de passe. `/api/orders/track?ref=CMD-2026-0412` masque `adresse`, `total` et `items`. |
| **TC-03** | Authentification des 7 rôles canoniques sans fuite de mot de passe | **PASS** | Connexion `HTTP 200` réussie pour `ADM-2278` (`Directeur`), `EMP-2278` (`Agent Commercial`), `LIV-01` (`Livreur`), `N7619` (`Client PVA`), `C3454` (`Client GL`), `R2736` (`Client GD`), `R3121` (`Station S/S GD`) avec zéro occurrence de `passwordHash` ou `password_plain_demo`. |
| **TC-04** | Verrouillage brute-force (`429`) & neutralisation d’escalade à l’inscription | **PASS** | 5 échecs sur `EMP-2279` déclenchent `HTTP 429` au 6ᵉ essai même avec le bon mot de passe. `POST /api/auth/register` avec `typeCompte: "Administrateur (Directeur)"` force le compte créé à `role: "Client"` / `profilType: "Client PVA"`. |
| **TC-05** | Récupération de mot de passe par OTP non énumérante, limite d’essais et reset | **PASS** | `UNKNOWN-9999` renvoie `200` générique sans `devOtp`. 5 OTP erronés sur `R3121` invalident le challenge (`400` même avec l’ancien OTP valide). Un nouvel OTP permet la réinitialisation (`200`) puis la connexion avec le nouveau mot de passe (`200`). |
| **TC-06** | Isolation IDOR stricte côté Client (`N7619` vs `B2706` et `C3454`) | **PASS** | `/api/portal/state` pour `N7619` ne retourne que ses commandes (`clientCode === 'N7619'`), zéro log d’audit et 1 seul profil utilisateur. `CMD-2026-0412` → `200` (`facture`), tandis que `CMD-2026-0411` (`B2706`) et `CMD-2026-0408` (`C3454`) renvoient `403`. |
| **TC-07** | Isolation Livreur (`LIV-01`), mode BL sans prix, IDOR inter-livreurs & motif d’échec | **PASS** | `LIV-01` reçoit uniquement ses tournées (`livreurCode === 'LIV-01'`). `CMD-2026-0410` retourne `docType: 'bl'` sans `total` ni `pu`. `CMD-2026-0408` (`LIV-02`) → `403`. `POST /api/orders` → `403`. `POST /api/admin/categories` → `403`. `PATCH /api/deliveries/3/complete` → `403`. `PATCH /api/deliveries/2/fail` avec motif court (`"ab"`) → `400`, avec motif valide → `200` (`statut: 'echec'`). |
| **TC-08** | Opérations Agent Commercial (`EMP-2278`), réintégration stock & restriction Admin | **PASS** | `auditLogs` masqués (`0`) pour `EMP-2278`. Refus de `CMD-2026-0412` réintègre les 40 unités de stock (`148 -> 188`). Affectation livraison #1 à `LIV-01` (`200`), mouvement stock (`201`), réponse réclamation (`200`). `POST /api/admin/categories` → `403`. |
| **TC-09** | Commande Client par OTP, administration SQL/CSV, rejet `X-Naftal-Admin-Role` & SSRF | **PASS** | Commande `N7619` avec mauvais OTP → `400`, avec OTP valide → `201` (`CMD-2026-0419`). Création utilisateur admin → `201`, téléchargement SQL protégé → `200`. En-tête forgé `X-Naftal-Admin-Role` sur `/api/db/test` → `401`. Hôte `169.254.169.254` → `400`. `escapeCsvCell()` neutralise `=`, `+`, `-`, `@`. `naftal_service_xampp.sql` contient `92/92` hachages `$2y$10$` et zéro `DROP TABLE IF EXISTS`. |

---

## 3. Cas de Test PHP 8.2 / XAMPP & MariaDB (Statut Honnête)

| ID | Scénario PHP / MySQL | Statut | Détails & Raison |
|---|---|---|---|
| **PHP-01** | Connexion PHP (`connexion.php`), migration `password_plain_demo` → `password_hash`, `session_regenerate_id(true)` et anti brute-force | **BLOCKED** | Binaire `php` absent dans ce conteneur ; logique vérifiée par inspection de `xampp-php82/connexion.php` et `xampp-php82/includes/auth.php`. |
| **PHP-02** | Inscription publique (`inscription.php`) forçant `$role = 'Client'` et hachage `PASSWORD_BCRYPT` | **BLOCKED** | Binaire `php` / `mysql` absent dans ce conteneur. |
| **PHP-03** | Isolation Client & Livreur dans `commandes.php`, `paiements.php`, `reclamations.php`, `notifications.php`, `facture.php` et `livraisons.php` | **BLOCKED** | Binaire `php` / `mysql` absent dans ce conteneur ; filtrage SQL + `client_matches_record()` / `driver_matches_delivery()` vérifiés dans le code source. |
| **PHP-04** | Passerelle `database/api.php` et `database/test-db.php` fail-closed (`503` sans `NAFTAL_BRIDGE_TOKEN`, `401` mauvais jeton) | **BLOCKED** | Serveur Apache/PHP XAMPP non démarrable dans le conteneur cloud ; contrôle `hash_equals()` vérifié statiquement. |
| **SQL-01** | Importation non destructive (`naftal_service_xampp.sql`) & migration incrémentale (`migration_security_7roles.sql`) | **BLOCKED** | Serveur `mysql`/`mariadb` absent dans ce conteneur ; validation syntaxique des 92 hachages bcrypt (`$2y$10$`), clés `client_code`/`livreur_code` et absence de `DROP TABLE` vérifiée par script. |
