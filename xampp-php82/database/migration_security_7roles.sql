-- ============================================================================
-- NAFTAL SERVICE (Mostaganem · CDS 2278)
-- Migration non destructive : Sécurité Mots de Passe & Isolation 7 Rôles
-- Compatible MariaDB 10.4+ / MySQL 8.0+ (XAMPP) — Sans perte de données
-- ============================================================================
USE `naftal_service`;

-- 1. Ajout des colonnes d'authentification hachée et d'isolation stricte
ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `password_hash` VARCHAR(255) NULL AFTER `password_plain_demo`;

ALTER TABLE `orders`
  ADD COLUMN IF NOT EXISTS `client_code` VARCHAR(40) NULL AFTER `client`;

ALTER TABLE `deliveries`
  ADD COLUMN IF NOT EXISTS `client_code` VARCHAR(40) NULL AFTER `client`,
  ADD COLUMN IF NOT EXISTS `livreur_code` VARCHAR(40) NULL AFTER `livreur`,
  ADD COLUMN IF NOT EXISTS `echec_motif` TEXT NULL AFTER `statut`;

ALTER TABLE `claims`
  ADD COLUMN IF NOT EXISTS `client_code` VARCHAR(40) NULL AFTER `client`;

ALTER TABLE `payments`
  ADD COLUMN IF NOT EXISTS `client_code` VARCHAR(40) NULL AFTER `client`;

-- 2. Indexation des clés d'isolation client / livreur
ALTER TABLE `orders`
  ADD INDEX IF NOT EXISTS `idx_orders_client_code` (`client_code`);

ALTER TABLE `deliveries`
  ADD INDEX IF NOT EXISTS `idx_deliveries_livreur_code` (`livreur_code`);

ALTER TABLE `claims`
  ADD INDEX IF NOT EXISTS `idx_claims_client_code` (`client_code`);

ALTER TABLE `payments`
  ADD INDEX IF NOT EXISTS `idx_payments_client_code` (`client_code`);

-- 3. Rétro-remplissage non destructif de client_code depuis les libellés historiques
UPDATE `orders`
SET `client_code` = REGEXP_SUBSTR(`client`, '[A-Z][0-9]{4}|(ADM|EMP)-[0-9]{4}|LIV-[0-9]{2}')
WHERE (`client_code` IS NULL OR `client_code` = '')
  AND `client` REGEXP '[A-Z][0-9]{4}|(ADM|EMP)-[0-9]{4}|LIV-[0-9]{2}';

UPDATE `deliveries`
SET `client_code` = REGEXP_SUBSTR(`client`, '[A-Z][0-9]{4}|(ADM|EMP)-[0-9]{4}|LIV-[0-9]{2}')
WHERE (`client_code` IS NULL OR `client_code` = '')
  AND `client` REGEXP '[A-Z][0-9]{4}|(ADM|EMP)-[0-9]{4}|LIV-[0-9]{2}';

UPDATE `deliveries`
SET `livreur_code` = CASE
  WHEN `livreur` LIKE '%Yacine Boudjemaa%' THEN 'LIV-01'
  WHEN `livreur` LIKE '%Sofiane Khelifi%' THEN 'LIV-02'
  ELSE REGEXP_SUBSTR(`livreur`, 'LIV-[0-9]{2}')
END
WHERE (`livreur_code` IS NULL OR `livreur_code` = '')
  AND `livreur` <> '';

UPDATE `claims`
SET `client_code` = REGEXP_SUBSTR(`client`, '[A-Z][0-9]{4}|(ADM|EMP)-[0-9]{4}|LIV-[0-9]{2}')
WHERE (`client_code` IS NULL OR `client_code` = '')
  AND `client` REGEXP '[A-Z][0-9]{4}|(ADM|EMP)-[0-9]{4}|LIV-[0-9]{2}';

UPDATE `payments`
SET `client_code` = REGEXP_SUBSTR(`client`, '[A-Z][0-9]{4}|(ADM|EMP)-[0-9]{4}|LIV-[0-9]{2}')
WHERE (`client_code` IS NULL OR `client_code` = '')
  AND `client` REGEXP '[A-Z][0-9]{4}|(ADM|EMP)-[0-9]{4}|LIV-[0-9]{2}';

-- 4. Correction référentielle avis #3 (GLACEOL 2L -> product_id = 5)
UPDATE `reviews`
SET `product_id` = 5
WHERE `id` = 3 AND `product_name` = 'GLACEOL 2L' AND (`product_id` = 2 OR `product_id` IS NULL);

-- 5. Nettoyage des anciens mots de passe en clair déjà migrés vers password_hash
-- (Les comptes non encore migrés sont automatiquement convertis en bcrypt lors de la première connexion via verify_user_password)
UPDATE `users`
SET `password_plain_demo` = ''
WHERE `password_hash` IS NOT NULL AND `password_hash` <> '' AND `password_plain_demo` <> '';
