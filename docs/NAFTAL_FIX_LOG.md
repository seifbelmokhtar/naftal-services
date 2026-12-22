# NAFTAL SERVICE — Journal des Corrections Appliquées

## 1. Backend Node.js / Express & Noyau RBAC

- **`serverAuthStore.ts`** :
  - Remplacement de toute conservation de mots de passe en clair par hachage `scrypt` salé (`hashPassword()`, `verifyPassword()`).
  - Ajout des clés d’isolation `clientCode`, `livreurCode` et `echecMotif` dans le modèle initial et dans `buildScopedPortalState()`.
  - Nettoyage strict de `buildPublicBootstrap()` (zéro utilisateur, zéro commande, zéro log d’audit, zéro mot de passe).
- **`server.ts`** :
  - Middleware de blocage `HTTP 403` pour tout accès statique direct à `/database`, `/xampp-php82`, `/.data` et `/.backups`.
  - Authentification Bearer HMAC-SHA256 sur les 7 rôles (`POST /api/auth/login`), verrouillage après 5 échecs (`HTTP 429`), inscription forcée `Client` (`POST /api/auth/register`).
  - Récupération OTP non énumérante (`POST /api/auth/recover/request`, `/reset`) avec hachage HMAC, TTL 10 min et blocage après 5 essais erronés.
  - Endpoints scopés : `/api/orders`, `/api/orders/:id/status` (réintégration atomique du stock au refus), `/api/orders/:id/document` (facture client scopée vs Bon de Livraison `bl` sans prix pour `Livreur`), `/api/deliveries/:id/{assign,schedule,complete,fail}`, `/api/claims`, `/api/stocks/*`, `/api/admin/*`.
  - Suppression de l’ancien contournement d’en-tête `X-Naftal-Admin-Role` sur `/api/db/*`, filtrage SSRF localhost strict et gestion d’erreurs MySQL sanitisée.
- **`src/utils/rbac.ts`** :
  - Normalisation des 7 rôles/profils canoniques (`Directeur`, `Agent Commercial`, `Livreur`, `Client PVA`, `Client GL`, `Client GD`, `Station S/S GD`), helpers `recordBelongsToClient()`, `deliveryBelongsToDriver()`, `filterNotificationsForUser()` et contrôle des permissions de vue.

## 2. Frontend React / TypeScript

- **`src/data/accountsSeed.ts` & `src/data/initialData.ts`** :
  - Retrait intégral des mots de passe en clair du code client ; enrichissement de `clientCode` et `livreurCode`.
- **`src/context/StoreContext.tsx`** :
  - Connexion à l’API serveur via `Bearer` (`apiFetch`), gestion de session et hydratation scopée par rôle, verrouillage des mutations côté serveur.
- **Vues (`src/views/*.tsx`, `src/components/Shells.tsx`, `src/components/StatusBadge.tsx`)** :
  - Mise à jour de la navigation et des écrans pour refléter les 7 rôles : écran Bon de Livraison sans prix et bouton « Signaler un échec » avec motif pour le `Livreur`, masquage des journaux/utilisateurs hors `Administrateur`, intégration `NAFTAL_BRIDGE_TOKEN` dans `DatabaseSettingsView.tsx`.
- **`src/utils/formatters.ts` & `src/utils/sqlExport.ts`** :
  - Échappement CSV (`escapeCsvCell()`) contre l’injection de formules (`=`, `+`, `-`, `@`, `\t`, `\r`).
  - Export SQL non destructif (`CREATE TABLE IF NOT EXISTS` sans `DROP TABLE`).

## 3. Pile XAMPP PHP 8.2 & Base de Données SQL

- **`xampp-php82/includes/helpers.php` & `includes/auth.php` & `includes/layout.php`** :
  - `ensure_security_columns()` (ajout non destructif de `password_hash`, `client_code`, `livreur_code`, `echec_motif` et backfill), `verify_user_password()`, `login_session_user()` (`session_regenerate_id(true)`), `client_matches_record()`, `driver_matches_delivery()`, `csv_safe_cell()` et séparation 7 rôles dans la navigation.
- **Pages PHP durcies (`xampp-php82/*.php`)** :
  - `connexion.php`, `inscription.php`, `mot_de_passe_oublie.php`, `panier.php`, `suivi.php`, `catalogue.php`, `produit.php`, `localites.php`, `depots.php`.
  - `dashboard.php`, `commandes.php`, `paiements.php`, `reclamations.php`, `facture.php` (BL sans prix pour livreurs, isolation client), `livraisons.php` (tournées assignées + flux échec), `notifications.php` (filtrage strict par rôle), `avis.php` (blocage soumission livreur), `profil.php` (unicité e-mail + bcrypt), `fournisseurs.php` (unicité code), `journal.php` (`Administrateur` uniquement), `utilisateurs.php` (CRUD 7 profils, anti auto-désactivation, réinitialisation mot de passe bcrypt), `setup.php` (bouton de migration sans perte).
- **Passerelle & SQL (`database/` et `xampp-php82/database/`)** :
  - `database/api.php` & `database/test-db.php` : politique fail-closed (`NAFTAL_BRIDGE_TOKEN`), statut `echec`, colonnes d’isolation, zéro exposition de mots de passe/hachages.
  - `naftal_service_xampp.sql` : non destructif (`CREATE TABLE IF NOT EXISTS`, `INSERT IGNORE INTO`), 92 comptes migrés vers `$2y$10$` bcrypt avec `password_plain_demo = ''`, `client_code`/`livreur_code` renseignés, avis #3 corrigé (`product_id = 5`).
  - `migration_security_7roles.sql` : script incrémental sans perte pour bases existantes.
