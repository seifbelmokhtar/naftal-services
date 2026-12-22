======================================================================
NAFTAL SERVICE — Version XAMPP 8.2 (PHP 8.2 + MySQL + Bootstrap 5)
Annexe Commerciale Mostaganem · Centre de Stockage CDS 2278
======================================================================

CONTENU DU PROJET (TOUTES LES PHASES & 9 AJOUTS INCLUS)
--------------------------------------------------------
- Stack : PHP 8.2 (strict_types, PDO MySQL sécurisé), HTML5, CSS3,
  JavaScript Vanilla, Bootstrap 5.3.3 & Bootstrap Icons.
- Base MySQL : 13 tables InnoDB (annexes, users, categories, products,
  orders, order_items, deliveries, stock_movements, claims, payments,
  reviews, suppliers, audit_logs).
- Pages publiques :
  * index.php                : Accueil, indicateurs temps réel & produits phares
  * catalogue.php            : Catalogue CDS 2278 filtrable par catégorie & recherche
  * produit.php              : Détails produit & avis clients
  * panier.php               : Panier session, mode de paiement, validation OTP & SQL
  * suivi.php                : Suivi public / Vérification Code QR & motif de refus
  * localites.php            : Annuaire des 50 localités / PVA / Clientèles GL-GD
  * depots.php               : Annuaire des 47 stations-service S/S GD Mostaganem
  * connexion.php            : Authentification sécurisée + sélecteur 7 profils réels
  * mot_de_passe_oublie.php  : Récupération & réinitialisation du mot de passe par OTP
  * inscription.php          : Création compte client (hachage bcrypt password_hash)
- Espace Interne & Administration (RBAC) :
  * dashboard.php            : Tableau de bord Phase 4 (KPIs, top produits, alerte stock)
  * commandes.php            : Acceptation / Refus (motif + retour stock) & statuts
  * facture.php              : Facture PDF & BL avec Code QR SVG & état paiement
  * paiements.php            : Historique paiements, validation & export Excel (.csv)
  * livraisons.php           : Planning Calendrier (date/créneau) & affectation livreurs
  * stocks.php               : Inventaire Comparé CDS 2278 (réel, comptable, écarts)
  * fournisseurs.php         : Gestion des fournisseurs & statuts
  * avis.php                 : Évaluations & commentaires clients
  * reclamations.php         : Réclamations clients & réponses commerciales
  * notifications.php        : Notifications & alertes temps réel
  * rapports.php             : Rapports Ventes & Paiements (Export Excel .csv + PDF)
  * journal.php              : Journal des opérations (Audit trail + Excel .csv)
  * utilisateurs.php         : Gestion des comptes & activation/suspension
  * profil.php               : Informations personnelles & changement de mot de passe
  * setup.php                : Assistant d'installation 1-clic de la base MySQL (13 tables)

INSTALLATION RAPIDE SUR XAMPP 8.2 (WINDOWS / LINUX / MAC)
---------------------------------------------------------
1. Installez XAMPP 8.2 (PHP 8.2.x + Apache + MariaDB/MySQL).
2. Décompressez ce dossier dans :
     Windows : C:\xampp\htdocs\naftal-service\
     Linux   : /opt/lampp/htdocs/naftal-service/
     macOS   : /Applications/XAMPP/htdocs/naftal-service/
3. Ouvrez XAMPP Control Panel et démarrez :
     - Apache
     - MySQL
4. Ouvrez dans votre navigateur :
     http://localhost/naftal-service/setup.php
5. Cliquez sur « Installer / Réinitialiser la base SQL automatiquement ».
   (Ou importez manuellement database/naftal_service_xampp.sql dans
    http://localhost/phpmyadmin).
6. Accédez au portail :
     http://localhost/naftal-service/

COMPTES DE TEST INCLUS
----------------------
- Directeur (Admin)   : ADM-2278 / Admin@2278
- Agent Commercial    : EMP-2278 / Agent@2278
- Livreur             : LIV-01   / Livreur@01
- Client PVA          : N7619    / Naftal@N7619
- Client GL           : C3454    / Naftal@C3454
- Client GD           : R2736    / Naftal@R2736 (Code secondaire K2164)
- Station S/S GD      : R3121    / Naftal@R3121

CONFIGURATION PERSONNALISÉE
---------------------------
Modifiez si besoin les constantes DB_HOST, DB_PORT, DB_NAME, DB_USER,
DB_PASS dans config/db.php.
