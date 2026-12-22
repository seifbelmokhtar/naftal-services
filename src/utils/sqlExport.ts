import { PersistedState } from '../types';

function sqlStr(val: string | undefined | null): string {
  const safe = (val ?? '').replace(/\\/g, '\\\\').replace(/'/g, "''");
  return `'${safe}'`;
}

export function generateXamppMySqlDump(state: PersistedState): string {
  const lines: string[] = [
    '-- ============================================================',
    '-- NAFTAL SERVICE (Mostaganem · CDS 2278) — Dump MySQL / XAMPP',
    '-- Importez ce fichier dans phpMyAdmin (http://localhost/phpmyadmin)',
    '-- ============================================================',
    'CREATE DATABASE IF NOT EXISTS `naftal_service` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
    'USE `naftal_service`;',
    '',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
    'CREATE TABLE IF NOT EXISTS `annexes` (',
    '  `id` INT PRIMARY KEY AUTO_INCREMENT,',
    '  `nom` VARCHAR(180) NOT NULL,',
    '  `adresse` VARCHAR(255) NOT NULL,',
    '  `depots` TEXT NOT NULL,',
    '  `responsable` VARCHAR(120) NOT NULL,',
    '  `telephone` VARCHAR(40) NOT NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `users` (',
    '  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,',
    '  `code` VARCHAR(40) NOT NULL UNIQUE,',
    '  `code_secondary` VARCHAR(40) NULL,',
    '  `name` VARCHAR(160) NOT NULL,',
    '  `email` VARCHAR(160) NOT NULL UNIQUE,',
    '  `tel` VARCHAR(40) NOT NULL,',
    '  `password_hash` VARCHAR(255) NOT NULL,',
    "  `role` ENUM('Administrateur','Employé commercial','Livreur','Client') NOT NULL,",
    '  `profil_type` VARCHAR(80) NOT NULL,',
    '  `annexe` VARCHAR(180) NOT NULL,',
    '  `adresse` VARCHAR(255) NULL,',
    '  `actif` TINYINT(1) NOT NULL DEFAULT 1,',
    '  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `categories` (',
    '  `id` INT PRIMARY KEY AUTO_INCREMENT,',
    '  `nom` VARCHAR(100) NOT NULL UNIQUE,',
    '  `subs` VARCHAR(255) NOT NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `products` (',
    '  `id` INT PRIMARY KEY AUTO_INCREMENT,',
    "  `cds` VARCHAR(16) NOT NULL DEFAULT '2278',",
    '  `ref` VARCHAR(60) NOT NULL,',
    '  `nom` VARCHAR(200) NOT NULL,',
    '  `cat` VARCHAR(100) NOT NULL,',
    '  `sub` VARCHAR(120) NOT NULL,',
    '  `prix` DECIMAL(12,2) NOT NULL,',
    '  `unite` VARCHAR(60) NOT NULL,',
    '  `stock` INT NOT NULL DEFAULT 0,',
    '  `stock_comptable` INT NOT NULL DEFAULT 0,',
    '  `description` TEXT NULL,',
    '  KEY `idx_products_cat` (`cat`),',
    '  KEY `idx_products_ref` (`ref`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `orders` (',
    '  `id` VARCHAR(40) PRIMARY KEY,',
    '  `date_cmd` VARCHAR(30) NOT NULL,',
    '  `client` VARCHAR(200) NOT NULL,',
    '  `client_code` VARCHAR(40) NULL,',
    '  `total` DECIMAL(12,2) NOT NULL,',
    '  `statut` VARCHAR(40) NOT NULL,',
    '  `annexe` VARCHAR(160) NOT NULL,',
    '  `mode_reception` VARCHAR(80) NOT NULL,',
    '  `adresse` VARCHAR(255) NOT NULL,',
    "  `payment_method` VARCHAR(80) NOT NULL DEFAULT 'Virement bancaire',",
    "  `payment_status` VARCHAR(40) NOT NULL DEFAULT 'en_attente',",
    '  `motif_refus` TEXT NULL,',
    '  KEY `idx_orders_statut` (`statut`),',
    '  KEY `idx_orders_client_code` (`client_code`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `order_items` (',
    '  `id` INT PRIMARY KEY AUTO_INCREMENT,',
    '  `order_id` VARCHAR(40) NOT NULL,',
    '  `produit_nom` VARCHAR(200) NOT NULL,',
    '  `depot` VARCHAR(120) NOT NULL,',
    '  `qty` INT NOT NULL,',
    '  `pu` DECIMAL(12,2) NOT NULL,',
    '  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `deliveries` (',
    '  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,',
    '  `cmd` VARCHAR(40) NOT NULL,',
    '  `client` VARCHAR(200) NOT NULL,',
    '  `client_code` VARCHAR(40) NULL,',
    '  `tel` VARCHAR(40) NOT NULL,',
    '  `adresse` VARCHAR(255) NOT NULL,',
    '  `prevue` VARCHAR(30) NOT NULL,',
    "  `creneau` VARCHAR(40) NOT NULL DEFAULT '08:00 - 12:00',",
    '  `livreur` VARCHAR(120) NOT NULL,',
    '  `livreur_code` VARCHAR(40) NULL,',
    '  `echec_motif` TEXT NULL,',
    '  `statut` VARCHAR(40) NOT NULL,',
    '  KEY `idx_deliveries_cmd` (`cmd`),',
    '  KEY `idx_deliveries_livreur_code` (`livreur_code`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `stock_movements` (',
    '  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,',
    '  `date_mvt` VARCHAR(40) NOT NULL,',
    '  `produit` VARCHAR(200) NOT NULL,',
    '  `depot` VARCHAR(140) NOT NULL,',
    "  `type_mvt` ENUM('entree','sortie') NOT NULL,",
    '  `qty` INT NOT NULL,',
    '  `motif` VARCHAR(255) NOT NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `claims` (',
    '  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,',
    '  `sujet` VARCHAR(200) NOT NULL,',
    '  `client` VARCHAR(200) NOT NULL,',
    '  `client_code` VARCHAR(40) NULL,',
    '  `date_rec` VARCHAR(40) NOT NULL,',
    '  `cmd` VARCHAR(40) NOT NULL,',
    '  `statut` VARCHAR(40) NOT NULL,',
    '  `description` TEXT NOT NULL,',
    '  `reponse` TEXT NULL,',
    '  KEY `idx_claims_client_code` (`client_code`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `payments` (',
    '  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,',
    '  `reference` VARCHAR(60) NOT NULL,',
    '  `order_id` VARCHAR(40) NOT NULL,',
    '  `client` VARCHAR(200) NOT NULL,',
    '  `client_code` VARCHAR(40) NULL,',
    '  `date_pay` VARCHAR(40) NOT NULL,',
    '  `montant` DECIMAL(12,2) NOT NULL,',
    '  `methode` VARCHAR(80) NOT NULL,',
    '  `statut` VARCHAR(40) NOT NULL,',
    '  KEY `idx_payments_order_id` (`order_id`),',
    '  KEY `idx_payments_client_code` (`client_code`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `reviews` (',
    '  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,',
    '  `product_id` INT NULL,',
    '  `product_name` VARCHAR(200) NOT NULL,',
    '  `client` VARCHAR(200) NOT NULL,',
    '  `client_code` VARCHAR(40) NULL,',
    '  `rating` TINYINT NOT NULL,',
    '  `comment` TEXT NOT NULL,',
    '  `date_rev` VARCHAR(40) NOT NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `suppliers` (',
    '  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,',
    '  `code` VARCHAR(40) NOT NULL,',
    '  `nom` VARCHAR(200) NOT NULL,',
    '  `categorie` VARCHAR(120) NOT NULL,',
    '  `telephone` VARCHAR(40) NOT NULL,',
    '  `email` VARCHAR(160) NOT NULL,',
    '  `wilaya` VARCHAR(80) NOT NULL,',
    '  `actif` TINYINT(1) NOT NULL DEFAULT 1',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `audit_logs` (',
    '  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,',
    '  `date_op` VARCHAR(40) NOT NULL,',
    '  `utilisateur` VARCHAR(180) NOT NULL,',
    '  `role` VARCHAR(60) NOT NULL,',
    '  `action` VARCHAR(120) NOT NULL,',
    '  `cible` VARCHAR(160) NOT NULL,',
    '  `details` TEXT NOT NULL',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'SET FOREIGN_KEY_CHECKS = 1;',
    '',
    '-- --- Annexes ---',
  ];

  for (const a of state.annexes) {
    lines.push(
      `INSERT INTO \`annexes\` (\`id\`, \`nom\`, \`adresse\`, \`depots\`, \`responsable\`, \`telephone\`) VALUES (${a.id}, ${sqlStr(a.nom)}, ${sqlStr(a.adresse)}, ${sqlStr(a.depots.join(', '))}, ${sqlStr(a.responsable)}, ${sqlStr(a.telephone)});`
    );
  }

  lines.push('', '-- --- Comptes réels de tous les profils (hash sécurisé à définir via PHP password_hash) ---');
  for (const u of state.users) {
    lines.push(
      `INSERT INTO \`users\` (\`id\`, \`code\`, \`code_secondary\`, \`name\`, \`email\`, \`tel\`, \`password_hash\`, \`role\`, \`profil_type\`, \`annexe\`, \`adresse\`, \`actif\`) VALUES (${u.id}, ${sqlStr(u.code)}, ${u.codeSecondary ? sqlStr(u.codeSecondary) : 'NULL'}, ${sqlStr(u.name)}, ${sqlStr(u.email)}, ${sqlStr(u.tel)}, ${sqlStr('$2y$10$DISABLED_HASH_RESET_VIA_ADMIN_OR_INSTALL')}, ${sqlStr(u.role)}, ${sqlStr(u.profilType)}, ${sqlStr(u.annexe)}, ${sqlStr(u.adresse)}, ${u.actif ? 1 : 0});`
    );
  }

  lines.push('', '-- --- Catégories ---');
  for (const c of state.categories) {
    lines.push(
      `INSERT INTO \`categories\` (\`id\`, \`nom\`, \`subs\`) VALUES (${c.id}, ${sqlStr(c.nom)}, ${sqlStr(c.subs)});`
    );
  }

  lines.push('', '-- --- Catalogue CDS 2278 ---');
  for (const p of state.products) {
    lines.push(
      `INSERT INTO \`products\` (\`id\`, \`cds\`, \`ref\`, \`nom\`, \`cat\`, \`sub\`, \`prix\`, \`unite\`, \`stock\`, \`stock_comptable\`, \`description\`) VALUES (${p.id}, ${sqlStr(p.cds || '2278')}, ${sqlStr(p.ref)}, ${sqlStr(p.nom)}, ${sqlStr(p.cat)}, ${sqlStr(p.sub)}, ${p.prix.toFixed(2)}, ${sqlStr(p.unite)}, ${p.stock}, ${p.stockComptable}, ${sqlStr(p.desc)});`
    );
  }

  lines.push('', '-- --- Commandes & Lignes ---');
  for (const o of state.orders) {
    lines.push(
      `INSERT INTO \`orders\` (\`id\`, \`date_cmd\`, \`client\`, \`client_code\`, \`total\`, \`statut\`, \`annexe\`, \`mode_reception\`, \`adresse\`, \`payment_method\`, \`payment_status\`, \`motif_refus\`) VALUES (${sqlStr(o.id)}, ${sqlStr(o.date)}, ${sqlStr(o.client)}, ${o.clientCode ? sqlStr(o.clientCode) : 'NULL'}, ${o.total.toFixed(2)}, ${sqlStr(o.statut)}, ${sqlStr(o.annexe)}, ${sqlStr(o.mode)}, ${sqlStr(o.adresse)}, ${sqlStr(o.paymentMethod || 'Virement bancaire')}, ${sqlStr(o.paymentStatus || 'en_attente')}, ${o.motifRefus ? sqlStr(o.motifRefus) : 'NULL'});`
    );
    for (const it of o.items) {
      lines.push(
        `INSERT INTO \`order_items\` (\`order_id\`, \`produit_nom\`, \`depot\`, \`qty\`, \`pu\`) VALUES (${sqlStr(o.id)}, ${sqlStr(it.nom)}, ${sqlStr(it.depot)}, ${it.qty}, ${it.pu.toFixed(2)});`
      );
    }
  }

  lines.push('', '-- --- Livraisons ---');
  for (const d of state.deliveries) {
    lines.push(
      `INSERT INTO \`deliveries\` (\`id\`, \`cmd\`, \`client\`, \`client_code\`, \`tel\`, \`adresse\`, \`prevue\`, \`creneau\`, \`livreur\`, \`livreur_code\`, \`echec_motif\`, \`statut\`) VALUES (${d.id}, ${sqlStr(d.cmd)}, ${sqlStr(d.client)}, ${d.clientCode ? sqlStr(d.clientCode) : 'NULL'}, ${sqlStr(d.tel)}, ${sqlStr(d.adresse)}, ${sqlStr(d.prevue)}, ${sqlStr(d.creneau || '08:00 - 12:00')}, ${sqlStr(d.livreur)}, ${d.livreurCode ? sqlStr(d.livreurCode) : 'NULL'}, ${d.echecMotif ? sqlStr(d.echecMotif) : 'NULL'}, ${sqlStr(d.statut)});`
    );
  }

  lines.push('', '-- --- Mouvements de stock ---');
  for (const m of state.movements) {
    lines.push(
      `INSERT INTO \`stock_movements\` (\`id\`, \`date_mvt\`, \`produit\`, \`depot\`, \`type_mvt\`, \`qty\`, \`motif\`) VALUES (${m.id}, ${sqlStr(m.date)}, ${sqlStr(m.produit)}, ${sqlStr(m.depot)}, ${sqlStr(m.type)}, ${m.qty}, ${sqlStr(m.motif)});`
    );
  }

  lines.push('', '-- --- Réclamations ---');
  for (const cl of state.claims) {
    lines.push(
      `INSERT INTO \`claims\` (\`id\`, \`sujet\`, \`client\`, \`client_code\`, \`date_rec\`, \`cmd\`, \`statut\`, \`description\`, \`reponse\`) VALUES (${cl.id}, ${sqlStr(cl.sujet)}, ${sqlStr(cl.client)}, ${cl.clientCode ? sqlStr(cl.clientCode) : 'NULL'}, ${sqlStr(cl.date)}, ${sqlStr(cl.cmd)}, ${sqlStr(cl.statut)}, ${sqlStr(cl.desc)}, ${sqlStr(cl.reponse)});`
    );
  }

  lines.push('', '-- --- Paiements ---');
  for (const pay of state.payments || []) {
    lines.push(
      `INSERT INTO \`payments\` (\`id\`, \`reference\`, \`order_id\`, \`client\`, \`client_code\`, \`date_pay\`, \`montant\`, \`methode\`, \`statut\`) VALUES (${pay.id}, ${sqlStr(pay.reference)}, ${sqlStr(pay.orderId)}, ${sqlStr(pay.client)}, ${pay.clientCode ? sqlStr(pay.clientCode) : 'NULL'}, ${sqlStr(pay.date)}, ${pay.montant.toFixed(2)}, ${sqlStr(pay.methode)}, ${sqlStr(pay.statut)});`
    );
  }

  lines.push('', '-- --- Avis clients ---');
  for (const rv of state.reviews || []) {
    lines.push(
      `INSERT INTO \`reviews\` (\`id\`, \`product_id\`, \`product_name\`, \`client\`, \`client_code\`, \`rating\`, \`comment\`, \`date_rev\`) VALUES (${rv.id}, ${rv.productId ?? 'NULL'}, ${sqlStr(rv.productName)}, ${sqlStr(rv.client)}, ${rv.clientCode ? sqlStr(rv.clientCode) : 'NULL'}, ${rv.rating}, ${sqlStr(rv.comment)}, ${sqlStr(rv.date)});`
    );
  }

  lines.push('', '-- --- Fournisseurs ---');
  for (const sp of state.suppliers || []) {
    lines.push(
      `INSERT INTO \`suppliers\` (\`id\`, \`code\`, \`nom\`, \`categorie\`, \`telephone\`, \`email\`, \`wilaya\`, \`actif\`) VALUES (${sp.id}, ${sqlStr(sp.code)}, ${sqlStr(sp.nom)}, ${sqlStr(sp.categorie)}, ${sqlStr(sp.telephone)}, ${sqlStr(sp.email)}, ${sqlStr(sp.wilaya)}, ${sp.actif ? 1 : 0});`
    );
  }

  lines.push('', '-- --- Journal des opérations (Audit) ---');
  for (const log of state.auditLogs || []) {
    lines.push(
      `INSERT INTO \`audit_logs\` (\`id\`, \`date_op\`, \`utilisateur\`, \`role\`, \`action\`, \`cible\`, \`details\`) VALUES (${log.id}, ${sqlStr(log.date)}, ${sqlStr(log.utilisateur)}, ${sqlStr(log.role)}, ${sqlStr(log.action)}, ${sqlStr(log.cible)}, ${sqlStr(log.details)});`
    );
  }

  lines.push('');
  return lines.join('\n');
}
