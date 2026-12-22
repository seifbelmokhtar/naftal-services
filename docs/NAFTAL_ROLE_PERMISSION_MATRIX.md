# NAFTAL SERVICE — Matrice des Permissions par Rôle (7 Rôles Canoniques)

Légende :
- **Total** : Accès complet en lecture et écriture sur tout le périmètre.
- **Propre périmètre** : Accès strictement isolé au compte (`client_code`) ou aux tournées assignées (`livreur_code`).
- **Lecture / BL** : Lecture opérationnelle sans prix unitaires ni totaux financiers (Bon de Livraison).
- **Refusé (`403`)** : Bloqué côté UI, API Node.js (`server.ts`) et contrôleur PHP (`xampp-php82/`).

| Fonctionnalité / Module | 1. Directeur (`Administrateur`) | 2. Agent Commercial (`Employé commercial`) | 3. Livreur (`Livreur`) | 4. Client PVA (`Client`) | 5. Client GL (`Client`) | 6. Client GD (`Client`) | 7. Station S/S GD (`Client`) |
|---|---|---|---|---|---|---|---|
| **Catalogue, Produits, Dépôts, Localités** | Total (CRUD produits) | Total (CRUD produits) | Lecture seule | Lecture seule | Lecture seule | Lecture seule | Lecture seule |
| **Panier & Commande OTP** | Autorisé | Autorisé (pour agence) | Refusé (`403`) | Propre compte | Propre compte | Propre compte | Propre compte |
| **Suivi public (`CMD-XXXX`)** | Complet | Complet | Masqué hors tournée | Complet (propre) / Masqué (tiers) | Complet (propre) / Masqué (tiers) | Complet (propre) / Masqué (tiers) | Complet (propre) / Masqué (tiers) |
| **Commandes (Liste & Statuts)** | Total (Valider/Refuser/Avancer) | Total (Valider/Refuser/Avancer) | Refusé (`403`) | Propre compte (lecture) | Propre compte (lecture) | Propre compte (lecture) | Propre compte (lecture) |
| **Factures (`facture` / `/document`)** | Toutes factures | Toutes factures | **BL uniquement** (sans prix/totaux, tournées assignées) | Propres factures uniquement | Propres factures uniquement | Propres factures uniquement | Propres factures uniquement |
| **Paiements & Encaissements** | Total + Confirmation | Total + Confirmation | Refusé (`403`) | Propres paiements (lecture) | Propres paiements (lecture) | Propres paiements (lecture) | Propres paiements (lecture) |
| **Livraisons & Tournées** | Total (Affecter / Planifier / Clôturer / Échec) | Total (Affecter / Planifier / Clôturer / Échec) | **Propres tournées uniquement** (Clôturer / Échec avec motif) | Suivi de ses livraisons | Suivi de ses livraisons | Suivi de ses livraisons | Suivi de ses livraisons |
| **Stocks & Mouvements / Inventaire** | Total | Total | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) |
| **Réclamations & Réponses** | Lire toutes + Répondre | Lire toutes + Répondre | Refusé (`403`) | Créer + Lire propres | Créer + Lire propres | Créer + Lire propres | Créer + Lire propres |
| **Avis & Évaluations** | Lire + Publier | Lire + Publier | Lecture seule (`POST` refusé) | Lire + Publier | Lire + Publier | Lire + Publier | Lire + Publier |
| **Fournisseurs** | Total (Ajout / Activer-Suspendre) | Total (Ajout / Activer-Suspendre) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) |
| **Rapports & Exports CSV** | Total (avec échappement CSV) | Total (avec échappement CSV) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) |
| **Notifications** | Toutes (stock + commandes + audit) | Opérationnelles (stock + commandes, sans audit) | Propres tournées assignées uniquement | Propres commandes & réclamations uniquement | Propres commandes & réclamations uniquement | Propres commandes & réclamations uniquement | Propres commandes & réclamations uniquement |
| **Gestion Utilisateurs & Rôles** | Total (`ADM-2278` protégé) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) |
| **Journal d’Audit (`journal.php` / `auditLogs`)** | Lecture + Export CSV | Refusé (`403` / masqué) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) |
| **Annexes, Catégories, Config MySQL (`/api/db/*`, `setup.php`)** | Total | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) | Refusé (`403`) |
| **Profil & Changement Mot de Passe** | Propre profil | Propre profil | Propre profil | Propre profil | Propre profil | Propre profil | Propre profil |
