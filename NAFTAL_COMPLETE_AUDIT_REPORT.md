# NAFTAL SERVICE — Rapport Complet d’Audit, Sécurité et Architecture

## 1. Périmètre et Architecture Analysée

Le dépôt **NAFTAL SERVICE** (Annexe commerciale Mostaganem — CDS 2278) regroupe deux piles techniques complémentaires :

1. **Application Web React / TypeScript + Serveur Node.js / Express (`server.ts`, `serverAuthStore.ts`, `src/`)**
   - Frontend : React 19, Vite 6, TypeScript, Tailwind CSS v4, bilingue FR/AR (`src/i18n/`).
   - Backend : Express 4 (`server.ts`), persistance atomique serveur (`.data/naftal-store.json`), jetons HMAC-SHA256 (`Authorization: Bearer`), hachage `scrypt` par sel aléatoire, synchronisation optionnelle MySQL via `mysql2/promise`.
2. **Application XAMPP PHP 8.2 + MySQL/MariaDB (`xampp-php82/` et `database/`)**
   - Backend : 26 pages PHP (`connexion.php`, `dashboard.php`, `commandes.php`, `livraisons.php`, `facture.php`, etc.) + noyau partagé (`includes/auth.php`, `includes/helpers.php`, `includes/layout.php`, `includes/validator.php`).
   - Passerelle HTTP locale : `database/api.php` et `database/test-db.php`.
   - Schéma SQL : `database/naftal_service_xampp.sql` (13 tables InnoDB) et migration non destructive `database/migration_security_7roles.sql`.

---

## 2. Constats Critiques Identifiés et Résolus

| # | Domaine | Problème initial constaté | Risque | Correction appliquée |
|---|---|---|---|---|
| 1 | Stockage des mots de passe | Mots de passe en clair dans `users.password_plain_demo` (92 comptes SQL), dans `src/data/accountsSeed.ts` et exposés dans le bundle React / `/api/bootstrap`. | Critique | Remplacement par hachages salés (`scrypt` côté Node.js dans `serverAuthStore.ts`, `$2y$10$` bcrypt pour les 92 comptes SQL dans `naftal_service_xampp.sql`), suppression totale de `password` du bundle client (`accountsSeed.ts`), vidage de `password_plain_demo` et retrait de toute exposition API. |
| 2 | Isolation Client (IDOR) | Les vues et endpoints ne filtraient pas systématiquement par `client_code` / code compte ; `facture.php`, `commandes.php`, `paiements.php`, `reclamations.php` et les endpoints `/api/orders/:id/document` pouvaient exposer ou laisser deviner des données d’autres clients. | Critique | Ajout des colonnes et clés d’isolation `client_code`, helpers stricts `recordBelongsToClient()` (`src/utils/rbac.ts`) et `client_matches_record()` (`xampp-php82/includes/helpers.php`), filtrage côté serveur sur `buildScopedPortalState()` et contrôle strict `HTTP 403` sur les documents/factures. |
| 3 | Isolation Livreur & Masquage Financier | Les livreurs pouvaient consulter toutes les livraisons ou accéder aux montants/factures clients et ne disposaient pas d’un flux complet d’échec de livraison avec motif obligatoire. | Élevé | Création de `deliveryBelongsToDriver()` / `driver_matches_delivery()` (`livreur_code` + nom exact), blocage des écrans financiers pour `Livreur`, mode Bon de Livraison (`docType: 'bl'` / `?mode=bl`) sans prix unitaires ni totaux, et ajout du statut `echec` avec `echec_motif` obligatoire (≥ 3 car.). |
| 4 | Réinitialisation & OTP | `mot_de_passe_oublie.php` et la récupération exposaient ou ne limitaient pas uniformément les essais OTP et pouvaient permettre l’énumération de comptes. | Élevé | Endpoints serveur `/api/auth/recover/request` et `/api/auth/recover/reset` non énumérants (sans fuite d’OTP par défaut), hachage HMAC des OTP avec TTL 10 min et verrouillage après 5 échecs (`HTTP 429`), durcissement identique dans `mot_de_passe_oublie.php` et `panier.php`. |
| 5 | Passerelle PHP (`database/api.php`, `test-db.php`) | En l’absence de `NAFTAL_BRIDGE_TOKEN`, la passerelle pouvait accepter des requêtes locales sans jeton secret partagé et renvoyait des champs sensibles en `sync-pull`. | Élevé | Politique **fail-closed** (`HTTP 503` si `NAFTAL_BRIDGE_TOKEN` est absent, `HTTP 401` sur discordance via `hash_equals`), suppression de tout renvoi de mot de passe ou hachage en `sync-pull`, ajout de `client_code`, `livreur_code`, `echec_motif` et statut `echec`. |
| 6 | Séparation 7 Rôles (Admin vs Commercial) | L’`Agent Commercial` pouvait accéder à `/journal.php`, `/api/portal/state` exposait les journaux d’audit ou certaines actions réservées au `Directeur / Administrateur`. | Moyen | Séparation nette des 7 profils canoniques (`src/utils/rbac.ts`, `helpers.php`) : `journal.php` et `auditLogs` réservés à `Administrateur` (`Directeur`), `utilisateurs.php` et `/api/admin/*` strictement bloqués aux non-administrateurs (`HTTP 403`). |
| 7 | Scripts SQL destructifs & Intégrité | `src/utils/sqlExport.ts` et `naftal_service_xampp.sql` contenaient `DROP TABLE IF EXISTS`, menaçant les données existantes lors d’une mise à niveau ; l’avis #3 référençait `product_id = 1` au lieu de `GLACEOL 2L` (`5`). | Moyen | Remplacement par `CREATE TABLE IF NOT EXISTS` + `INSERT IGNORE INTO`, ajout de `migration_security_7roles.sql` (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS` + backfill `REGEXP_SUBSTR`), correction `product_id = 5` pour l’avis #3, et bouton non destructif dans `setup.php`. |
| 8 | Exposition statique & Validation | Accès direct potentiel aux dossiers `/database`, `/xampp-php82`, `/.data`, `/.backups` sous Vite dev ; absence de blocage auto-désactivation admin en PHP (`utilisateurs.php`) et contrôle de doublon fournisseur (`fournisseurs.php`). | Moyen | Middleware HTTP `403` sur `/database`, `/xampp-php82`, `/.data`, `/.backups` dans `server.ts`, protection anti auto-désactivation dans `utilisateurs.php`, vérification unicité e-mail dans `profil.php` et code fournisseur dans `fournisseurs.php`. |

---

## 3. Séparation Canonique des 7 Rôles

1. **Directeur / Administrateur** (`role: 'Administrateur'`, `profilType: 'Directeur'`) — ex. `ADM-2278`
2. **Agent Commercial** (`role: 'Employé commercial'`, `profilType: 'Agent Commercial'`) — ex. `EMP-2278`, `EMP-2279`
3. **Livreur** (`role: 'Livreur'`, `profilType: 'Livreur'`) — ex. `LIV-01`, `LIV-02`
4. **Client PVA** (`role: 'Client'`, `profilType: 'Client PVA'`) — ex. `N7619`
5. **Client GL** (`role: 'Client'`, `profilType: 'Client GL'`) — ex. `C3454`
6. **Client GD** (`role: 'Client'`, `profilType: 'Client GD'`) — ex. `R2736`
7. **Station S/S GD** (`role: 'Client'`, `profilType: 'Station S/S GD'`) — ex. `R3121`

Les quatre profils clients partagent l’isolation stricte au niveau du compte (`clientCode`) tout en conservant leur qualification commerciale (`profilType`) dans les tableaux de bord, factures, profils et statistiques.

---

## 4. Résumé de Vérification

- **Build TypeScript / Vite (`npm run build`) & Lint (`npm run lint`)** : Exécutés et validés sans erreur après l’ensemble des modifications.
- **Tests automatisés HTTP sur Node.js / Express** : 9 suites de tests complètes (`TC-01` à `TC-09`) exécutées en direct contre `createNaftalApp()` — toutes `PASS` (authentification des 7 rôles, verrouillage 429, escalade d’inscription bloquée, isolation IDOR Client & Livreur, mode BL sans prix, OTP de commande & récupération, SSRF `/api/db/test`, neutralisation CSV, hachages SQL).
- **Exécution PHP 8.2 / MariaDB en direct** : Marquée `BLOCKED` dans le conteneur Linux courant car les binaires `php` et `mysql` ne sont pas installés ; l’intégrité statique, la cohérence des schémas SQL et le paquet ZIP XAMPP (`database/naftal-service-xampp-php82.zip`) ont été vérifiés.
