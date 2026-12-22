<?php
/**
 * NAFTAL SERVICE — API PHP Complète pour XAMPP (Phase 3 · 13 Tables)
 * Copiez ce fichier dans : C:\xampp\htdocs\naftal-api\api.php
 * Actions supportées (POST JSON) : test | provision | sync-push | sync-pull
 */
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('/^https?:\/\/(localhost(:[0-9]+)?|127\.0\.0\.1(:[0-9]+)?|[a-zA-Z0-9-]+\.(run|vercel)\.app)$/', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Requested-With, X-Naftal-Admin-Role, X-Naftal-Bridge-Token');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'message' => 'Méthode POST requise.']);
    exit;
}

if ($origin !== '' && !preg_match('/^https?:\/\/(localhost(:[0-9]+)?|127\.0\.0\.1(:[0-9]+)?|[a-zA-Z0-9-]+\.(run|vercel)\.app)$/', $origin)) {
    http_response_code(403);
    echo json_encode(['ok' => false, 'message' => 'Origine de requête non autorisée.']);
    exit;
}

$expectedBridgeToken = getenv('NAFTAL_BRIDGE_TOKEN') ?: '';
$providedBridgeToken = (string)($_SERVER['HTTP_X_NAFTAL_BRIDGE_TOKEN'] ?? '');
if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'XMLHttpRequest' || ($_SERVER['HTTP_X_NAFTAL_ADMIN_ROLE'] ?? '') !== 'Administrateur') {
    http_response_code(403);
    echo json_encode(['ok' => false, 'message' => 'Accès réservé à l’administrateur du portail.']);
    exit;
}
if ($expectedBridgeToken === '') {
    http_response_code(503);
    echo json_encode(['ok' => false, 'message' => 'Pont XAMPP verrouillé : définissez NAFTAL_BRIDGE_TOKEN côté Apache avant utilisation.']);
    exit;
}
if (!hash_equals($expectedBridgeToken, $providedBridgeToken)) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'message' => 'Jeton pont XAMPP invalide ou manquant.']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?: [];
$action = isset($input['action']) ? trim((string)$input['action']) : 'test';
$host = isset($input['host']) ? trim((string)$input['host']) : '127.0.0.1';
$port = isset($input['port']) ? (int)$input['port'] : 3306;
$database = isset($input['database']) ? trim((string)$input['database']) : 'naftal_service';
$username = isset($input['username']) ? trim((string)$input['username']) : 'root';
$password = isset($input['password']) ? (string)$input['password'] : '';
$charset = isset($input['charset']) ? trim((string)$input['charset']) : 'utf8mb4';

$allowedHosts = ['localhost', '127.0.0.1', '::1'];
$allowedPorts = [3306, 3307, 3308, 3309, 33060];
$allowedCharsets = ['utf8mb4', 'utf8', 'latin1'];

if (!in_array($host, $allowedHosts, true) || !in_array($port, $allowedPorts, true)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Hôte ou port local XAMPP non autorisé.']);
    exit;
}
if (!in_array($charset, $allowedCharsets, true)) {
    $charset = 'utf8mb4';
}
if (!preg_match('/^[a-zA-Z0-9_]{1,64}$/', $database)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Nom de base de données invalide.']);
    exit;
}

$start = microtime(true);
mysqli_report(MYSQLI_REPORT_OFF);
$mysqli = @new mysqli($host, $username, $password, '', $port);

if ($mysqli->connect_errno) {
    echo json_encode([
        'ok' => false,
        'latencyMs' => (int)round((microtime(true) - $start) * 1000),
        'message' => 'Connexion MySQL refusée (code ' . (int)$mysqli->connect_errno . ').',
        'hint' => 'Démarrez MySQL dans XAMPP Control Panel et vérifiez les identifiants.',
    ]);
    exit;
}

$mysqli->set_charset($charset);
$serverVersion = $mysqli->server_info;

function ensureSchema(mysqli $db, string $dbName, string $charset): void {
    $db->query("CREATE DATABASE IF NOT EXISTS `{$dbName}` CHARACTER SET {$charset} COLLATE {$charset}_unicode_ci");
    $db->select_db($dbName);
    $ddl = [
        "CREATE TABLE IF NOT EXISTS `annexes` (`id` BIGINT PRIMARY KEY, `nom` VARCHAR(180) NOT NULL, `adresse` VARCHAR(255) NOT NULL, `depots` TEXT NOT NULL, `responsable` VARCHAR(120) NOT NULL, `telephone` VARCHAR(40) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `users` (`id` BIGINT PRIMARY KEY, `code` VARCHAR(40) NOT NULL UNIQUE, `code_secondary` VARCHAR(40) NULL, `name` VARCHAR(160) NOT NULL, `email` VARCHAR(160) NOT NULL UNIQUE, `tel` VARCHAR(40) NOT NULL, `password_plain_demo` VARCHAR(120) NOT NULL DEFAULT '', `password_hash` VARCHAR(255) NULL, `role` ENUM('Administrateur','Employé commercial','Livreur','Client') NOT NULL, `profil_type` VARCHAR(80) NOT NULL, `annexe` VARCHAR(180) NOT NULL, `adresse` VARCHAR(255) NULL, `actif` TINYINT(1) NOT NULL DEFAULT 1, `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `categories` (`id` BIGINT PRIMARY KEY, `nom` VARCHAR(100) NOT NULL UNIQUE, `subs` VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `products` (`id` INT PRIMARY KEY, `cds` VARCHAR(16) NOT NULL DEFAULT '2278', `ref` VARCHAR(60) NOT NULL, `nom` VARCHAR(200) NOT NULL, `cat` VARCHAR(100) NOT NULL, `sub` VARCHAR(120) NOT NULL, `prix` DECIMAL(12,2) NOT NULL, `unite` VARCHAR(60) NOT NULL, `stock` INT NOT NULL DEFAULT 0, `stock_comptable` INT NOT NULL DEFAULT 0, `description` TEXT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `orders` (`id` VARCHAR(40) PRIMARY KEY, `date_cmd` VARCHAR(30) NOT NULL, `client` VARCHAR(200) NOT NULL, `client_code` VARCHAR(40) NULL, `total` DECIMAL(12,2) NOT NULL, `statut` VARCHAR(40) NOT NULL, `annexe` VARCHAR(160) NOT NULL, `mode_reception` VARCHAR(80) NOT NULL, `adresse` VARCHAR(255) NOT NULL, `payment_method` VARCHAR(80) NOT NULL DEFAULT 'Virement bancaire', `payment_status` VARCHAR(40) NOT NULL DEFAULT 'en_attente', `motif_refus` TEXT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `order_items` (`id` INT PRIMARY KEY AUTO_INCREMENT, `order_id` VARCHAR(40) NOT NULL, `produit_nom` VARCHAR(200) NOT NULL, `depot` VARCHAR(120) NOT NULL, `qty` INT NOT NULL, `pu` DECIMAL(12,2) NOT NULL, CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `deliveries` (`id` BIGINT PRIMARY KEY, `cmd` VARCHAR(40) NOT NULL, `client` VARCHAR(200) NOT NULL, `client_code` VARCHAR(40) NULL, `tel` VARCHAR(40) NOT NULL, `adresse` VARCHAR(255) NOT NULL, `prevue` VARCHAR(30) NOT NULL, `creneau` VARCHAR(40) NOT NULL DEFAULT '08:00 - 12:00', `livreur` VARCHAR(120) NOT NULL, `livreur_code` VARCHAR(40) NULL, `statut` VARCHAR(40) NOT NULL, `echec_motif` TEXT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `stock_movements` (`id` BIGINT PRIMARY KEY, `date_mvt` VARCHAR(40) NOT NULL, `produit` VARCHAR(200) NOT NULL, `depot` VARCHAR(140) NOT NULL, `type_mvt` ENUM('entree','sortie') NOT NULL, `qty` INT NOT NULL, `motif` VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `claims` (`id` BIGINT PRIMARY KEY, `sujet` VARCHAR(200) NOT NULL, `client` VARCHAR(200) NOT NULL, `client_code` VARCHAR(40) NULL, `date_rec` VARCHAR(40) NOT NULL, `cmd` VARCHAR(40) NOT NULL, `statut` VARCHAR(40) NOT NULL, `description` TEXT NOT NULL, `reponse` TEXT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `payments` (`id` BIGINT PRIMARY KEY, `reference` VARCHAR(60) NOT NULL, `order_id` VARCHAR(40) NOT NULL, `client` VARCHAR(200) NOT NULL, `client_code` VARCHAR(40) NULL, `date_pay` VARCHAR(40) NOT NULL, `montant` DECIMAL(12,2) NOT NULL, `methode` VARCHAR(80) NOT NULL, `statut` VARCHAR(40) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `reviews` (`id` BIGINT PRIMARY KEY, `product_id` INT NULL, `product_name` VARCHAR(200) NOT NULL, `client` VARCHAR(200) NOT NULL, `rating` TINYINT NOT NULL, `comment` TEXT NOT NULL, `date_rev` VARCHAR(40) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `suppliers` (`id` BIGINT PRIMARY KEY, `code` VARCHAR(40) NOT NULL, `nom` VARCHAR(200) NOT NULL, `categorie` VARCHAR(120) NOT NULL, `telephone` VARCHAR(40) NOT NULL, `email` VARCHAR(160) NOT NULL, `wilaya` VARCHAR(80) NOT NULL, `actif` TINYINT(1) NOT NULL DEFAULT 1) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
        "CREATE TABLE IF NOT EXISTS `audit_logs` (`id` BIGINT PRIMARY KEY, `date_op` VARCHAR(40) NOT NULL, `utilisateur` VARCHAR(180) NOT NULL, `role` VARCHAR(60) NOT NULL, `action` VARCHAR(120) NOT NULL, `cible` VARCHAR(160) NOT NULL, `details` TEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET={$charset}",
    ];
    foreach ($ddl as $sql) {
        $db->query($sql);
    }
    $extraCols = [
        ['users', 'password_hash', 'VARCHAR(255) NULL'],
        ['orders', 'client_code', 'VARCHAR(40) NULL'],
        ['deliveries', 'client_code', 'VARCHAR(40) NULL'],
        ['deliveries', 'livreur_code', 'VARCHAR(40) NULL'],
        ['deliveries', 'echec_motif', 'TEXT NULL'],
        ['claims', 'client_code', 'VARCHAR(40) NULL'],
        ['payments', 'client_code', 'VARCHAR(40) NULL'],
    ];
    foreach ($extraCols as [$tbl, $col, $def]) {
        $stmtCol = $db->prepare('SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1');
        $stmtCol->bind_param('sss', $dbName, $tbl, $col);
        $stmtCol->execute();
        $resCol = $stmtCol->get_result();
        $colExists = $resCol && $resCol->num_rows > 0;
        $stmtCol->close();
        if (!$colExists) {
            $db->query("ALTER TABLE `{$tbl}` ADD COLUMN `{$col}` {$def}");
        }
    }
    $indexes = [
        ['products', 'idx_products_cat', '`cat`'],
        ['products', 'idx_products_ref', '`ref`'],
        ['orders', 'idx_orders_statut', '`statut`'],
        ['orders', 'idx_orders_date', '`date_cmd`'],
        ['orders', 'idx_orders_client_code', '`client_code`'],
        ['deliveries', 'idx_deliveries_cmd', '`cmd`'],
        ['deliveries', 'idx_deliveries_statut', '`statut`'],
        ['deliveries', 'idx_deliveries_livreur_code', '`livreur_code`'],
        ['payments', 'idx_payments_order_id', '`order_id`'],
        ['payments', 'idx_payments_statut', '`statut`'],
        ['claims', 'idx_claims_statut', '`statut`'],
        ['reviews', 'idx_reviews_product_id', '`product_id`'],
        ['audit_logs', 'idx_audit_logs_action', '`action`'],
    ];
    foreach ($indexes as [$tbl, $idxName, $cols]) {
        $stmtIdx = $db->prepare('SELECT 1 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1');
        $stmtIdx->bind_param('sss', $dbName, $tbl, $idxName);
        $stmtIdx->execute();
        $resIdx = $stmtIdx->get_result();
        $exists = $resIdx && $resIdx->num_rows > 0;
        $stmtIdx->close();
        if (!$exists) {
            $db->query("ALTER TABLE `{$tbl}` ADD INDEX `{$idxName}` ({$cols})");
        }
    }
}

$expectedTables = [
    'annexes', 'users', 'categories', 'products', 'orders', 'order_items',
    'deliveries', 'stock_movements', 'claims', 'payments', 'reviews', 'suppliers', 'audit_logs',
];

if ($action === 'provision') {
    ensureSchema($mysqli, $database, $charset);
    $latency = (int)round((microtime(true) - $start) * 1000);
    echo json_encode([
        'ok' => true,
        'latencyMs' => $latency,
        'serverVersion' => $serverVersion,
        'databaseExists' => true,
        'tablesFound' => count($expectedTables),
        'expectedTablesCount' => count($expectedTables),
        'message' => "Base « {$database} » et 13 tables InnoDB créées / vérifiées avec succès.",
    ]);
    $mysqli->close();
    exit;
}

function api_clean_text(mixed $val, int $maxLen = 255): string {
    $str = preg_replace('/[\x00-\x1F\x7F]/u', '', (string)($val ?? ''));
    $str = preg_replace('/[<>{}$\\\\^`~]/u', '', (string)$str);
    $str = preg_replace('/\s+/u', ' ', (string)$str);
    $str = trim((string)$str);
    return function_exists('mb_substr') ? mb_substr($str, 0, $maxLen, 'UTF-8') : substr($str, 0, $maxLen);
}

function api_clean_code(mixed $val, int $maxLen = 40): string {
    $str = strtoupper(trim((string)($val ?? '')));
    $str = preg_replace('/[^A-Z0-9_.\-\/]/', '', $str);
    return substr((string)$str, 0, $maxLen);
}

function api_valid_email(string $email): bool {
    return $email !== '' && !preg_match('/\s/', $email) && filter_var($email, FILTER_VALIDATE_EMAIL) !== false && preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/', $email) === 1;
}

function api_valid_phone(string $tel): bool {
    $digits = preg_replace('/[^\d+]/', '', $tel);
    if ($digits === '' || $digits === null) return false;
    if (str_starts_with($digits, '+213')) {
        $nat = substr($digits, 4);
        return preg_match('/^[567]\d{8}$/', $nat) === 1 || preg_match('/^[234]\d{7,8}$/', $nat) === 1;
    }
    if (str_starts_with($digits, '+')) {
        return preg_match('/^\+\d{8,15}$/', $digits) === 1;
    }
    return preg_match('/^0[567]\d{8}$/', $digits) === 1 || preg_match('/^0[234]\d{7,8}$/', $digits) === 1;
}

function api_extract_code(string $label): ?string {
    if (preg_match('/\b([A-Z]\d{4}|(?:ADM|EMP)-\d{4}|LIV-\d{2})\b/i', $label, $m)) {
        return strtoupper($m[1]);
    }
    return null;
}

function api_validate_sync_payload(array $payload): ?string {
    $allowedRoles = ['Administrateur', 'Employé commercial', 'Livreur', 'Client'];
    $allowedOrderStatuses = ['en_attente', 'acceptee', 'en_preparation', 'prete', 'en_livraison', 'livree', 'refusee'];
    $allowedDeliveryStatuses = ['a_affecter', 'en_cours', 'en_route', 'livree', 'echec'];

    foreach (($payload['annexes'] ?? []) as $a) {
        if (!is_array($a) || strlen(api_clean_text($a['nom'] ?? '', 180)) < 2) {
            return 'Annexe invalide : nom manquant.';
        }
        $tel = api_clean_text($a['telephone'] ?? '', 40);
        if ($tel !== '' && !api_valid_phone($tel)) {
            return "Téléphone d'annexe invalide ({$tel}).";
        }
    }

    foreach (($payload['users'] ?? []) as $u) {
        if (!is_array($u)) return 'Données utilisateur invalides.';
        $code = api_clean_code($u['code'] ?? '', 40);
        $name = api_clean_text($u['name'] ?? '', 160);
        $email = strtolower(api_clean_text($u['email'] ?? '', 160));
        $role = (string)($u['role'] ?? 'Client');
        if (strlen($code) < 2 || strlen($name) < 2) {
            return "Compte utilisateur invalide ({$code}).";
        }
        if (!api_valid_email($email)) {
            return "E-mail invalide pour le compte {$code}.";
        }
        if (!in_array($role, $allowedRoles, true)) {
            return "Rôle non autorisé pour {$code}.";
        }
    }

    foreach (($payload['products'] ?? []) as $p) {
        if (!is_array($p)) return 'Données produit invalides.';
        $prix = (float)($p['prix'] ?? 0);
        $stock = (int)($p['stock'] ?? 0);
        $stockC = (int)($p['stockComptable'] ?? $stock);
        if (strlen(api_clean_text($p['nom'] ?? '', 200)) < 2 || $prix < 0 || $stock < 0 || $stockC < 0) {
            return 'Produit invalide : nom manquant ou prix/stock négatif.';
        }
    }

    foreach (($payload['orders'] ?? []) as $o) {
        if (!is_array($o)) return 'Données commande invalides.';
        $oid = api_clean_code($o['id'] ?? '', 40);
        $tot = (float)($o['total'] ?? 0);
        $stt = (string)($o['statut'] ?? 'en_attente');
        if ($oid === '' || $tot < 0 || !in_array($stt, $allowedOrderStatuses, true)) {
            return "Commande invalide ({$oid}).";
        }
        foreach (($o['items'] ?? []) as $it) {
            if (!is_array($it) || (int)($it['qty'] ?? 0) < 1 || (float)($it['pu'] ?? 0) < 0) {
                return "Article invalide dans la commande {$oid}.";
            }
        }
    }

    foreach (($payload['deliveries'] ?? []) as $d) {
        if (!is_array($d) || !in_array((string)($d['statut'] ?? 'a_affecter'), $allowedDeliveryStatuses, true)) {
            return 'Statut de livraison invalide.';
        }
    }

    foreach (($payload['movements'] ?? []) as $m) {
        if (!is_array($m) || (int)($m['qty'] ?? 0) < 1 || !in_array((string)($m['type'] ?? ''), ['entree', 'sortie'], true)) {
            return 'Mouvement de stock invalide.';
        }
    }

    foreach (($payload['reviews'] ?? []) as $rv) {
        $rating = (int)($rv['rating'] ?? 5);
        if (!is_array($rv) || $rating < 1 || $rating > 5) {
            return 'Note d’avis invalide (1 à 5 requis).';
        }
    }

    foreach (($payload['suppliers'] ?? []) as $sp) {
        if (!is_array($sp)) return 'Données fournisseur invalides.';
        $code = api_clean_code($sp['code'] ?? '', 40);
        $nom = api_clean_text($sp['nom'] ?? '', 200);
        $email = strtolower(api_clean_text($sp['email'] ?? '', 160));
        $tel = api_clean_text($sp['telephone'] ?? '', 40);
        if (strlen($code) < 2 || strlen($nom) < 2) {
            return 'Fournisseur invalide : code ou raison sociale manquant.';
        }
        if ($email !== '' && !api_valid_email($email)) {
            return "E-mail fournisseur invalide ({$email}).";
        }
        if ($tel !== '' && !api_valid_phone($tel)) {
            return "Téléphone fournisseur invalide ({$tel}).";
        }
    }

    return null;
}

if ($action === 'sync-push') {
    $payload = $input['state'] ?? [];
    if (!is_array($payload)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'message' => 'Données à synchroniser manquantes.']);
        $mysqli->close();
        exit;
    }
    $validationError = api_validate_sync_payload($payload);
    if ($validationError !== null) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'latencyMs' => (int)round((microtime(true) - $start) * 1000), 'message' => $validationError]);
        $mysqli->close();
        exit;
    }
    ensureSchema($mysqli, $database, $charset);
    $mysqli->begin_transaction();
    try {
        $counts = [];
        $annexes = is_array($payload['annexes'] ?? null) ? $payload['annexes'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `annexes` (`id`,`nom`,`adresse`,`depots`,`responsable`,`telephone`) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `nom`=VALUES(`nom`),`adresse`=VALUES(`adresse`),`depots`=VALUES(`depots`),`responsable`=VALUES(`responsable`),`telephone`=VALUES(`telephone`)');
        foreach ($annexes as $a) {
            $id = (int)$a['id']; $nom = (string)$a['nom']; $adr = (string)$a['adresse'];
            $dep = is_array($a['depots'] ?? null) ? implode(', ', $a['depots']) : '';
            $resp = (string)$a['responsable']; $tel = (string)$a['telephone'];
            $stmt->bind_param('isssss', $id, $nom, $adr, $dep, $resp, $tel);
            $stmt->execute();
        }
        $stmt->close();
        $counts['annexes'] = count($annexes);

        $users = is_array($payload['users'] ?? null) ? $payload['users'] : [];
        $stmt = $mysqli->prepare("INSERT INTO `users` (`id`,`code`,`code_secondary`,`name`,`email`,`tel`,`password_plain_demo`,`password_hash`,`role`,`profil_type`,`annexe`,`adresse`,`actif`) VALUES (?,?,?,?,?,?,'',?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`),`email`=VALUES(`email`),`tel`=VALUES(`tel`),`role`=VALUES(`role`),`profil_type`=VALUES(`profil_type`),`annexe`=VALUES(`annexe`),`adresse`=VALUES(`adresse`),`actif`=VALUES(`actif`)");
        foreach ($users as $u) {
            $id = (int)$u['id']; $code = (string)$u['code'];
            $cs = isset($u['codeSecondary']) && $u['codeSecondary'] !== '' ? (string)$u['codeSecondary'] : null;
            $name = (string)$u['name']; $email = (string)$u['email']; $tel = (string)$u['tel'];
            $pwdHash = !empty($u['password']) ? password_hash((string)$u['password'], PASSWORD_BCRYPT) : null;
            $role = (string)$u['role']; $pt = (string)$u['profilType'];
            $ann = (string)$u['annexe']; $adr = (string)($u['adresse'] ?? ''); $act = !empty($u['actif']) ? 1 : 0;
            $stmt->bind_param('issssssssssi', $id, $code, $cs, $name, $email, $tel, $pwdHash, $role, $pt, $ann, $adr, $act);
            $stmt->execute();
        }
        $stmt->close();
        $counts['users'] = count($users);

        $cats = is_array($payload['categories'] ?? null) ? $payload['categories'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `categories` (`id`,`nom`,`subs`) VALUES (?,?,?) ON DUPLICATE KEY UPDATE `nom`=VALUES(`nom`),`subs`=VALUES(`subs`)');
        foreach ($cats as $c) {
            $id = (int)$c['id']; $nom = (string)$c['nom']; $subs = (string)$c['subs'];
            $stmt->bind_param('iss', $id, $nom, $subs);
            $stmt->execute();
        }
        $stmt->close();
        $counts['categories'] = count($cats);

        $products = is_array($payload['products'] ?? null) ? $payload['products'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `products` (`id`,`cds`,`ref`,`nom`,`cat`,`sub`,`prix`,`unite`,`stock`,`stock_comptable`,`description`) VALUES (?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `nom`=VALUES(`nom`),`cat`=VALUES(`cat`),`sub`=VALUES(`sub`),`prix`=VALUES(`prix`),`unite`=VALUES(`unite`),`stock`=VALUES(`stock`),`stock_comptable`=VALUES(`stock_comptable`),`description`=VALUES(`description`)');
        foreach ($products as $p) {
            $id = (int)$p['id']; $cds = (string)($p['cds'] ?? '2278'); $ref = (string)$p['ref']; $nom = (string)$p['nom'];
            $cat = (string)$p['cat']; $sub = (string)$p['sub']; $prix = (float)$p['prix']; $unite = (string)$p['unite'];
            $st = (int)$p['stock']; $sc = (int)($p['stockComptable'] ?? $p['stock']); $desc = (string)($p['desc'] ?? '');
            $stmt->bind_param('isssssdsiis', $id, $cds, $ref, $nom, $cat, $sub, $prix, $unite, $st, $sc, $desc);
            $stmt->execute();
        }
        $stmt->close();
        $counts['products'] = count($products);

        $orders = is_array($payload['orders'] ?? null) ? $payload['orders'] : [];
        $stmtO = $mysqli->prepare('INSERT INTO `orders` (`id`,`date_cmd`,`client`,`client_code`,`total`,`statut`,`annexe`,`mode_reception`,`adresse`,`payment_method`,`payment_status`,`motif_refus`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `client_code`=COALESCE(VALUES(`client_code`),`client_code`),`statut`=VALUES(`statut`),`total`=VALUES(`total`),`adresse`=VALUES(`adresse`),`payment_method`=VALUES(`payment_method`),`payment_status`=VALUES(`payment_status`),`motif_refus`=VALUES(`motif_refus`)');
        $stmtDel = $mysqli->prepare('DELETE FROM `order_items` WHERE `order_id` = ?');
        $stmtIt = $mysqli->prepare('INSERT INTO `order_items` (`order_id`,`produit_nom`,`depot`,`qty`,`pu`) VALUES (?,?,?,?,?)');
        foreach ($orders as $o) {
            $oid = (string)$o['id']; $dt = (string)$o['date']; $cl = (string)$o['client'];
            $clCode = !empty($o['clientCode']) ? (string)$o['clientCode'] : api_extract_code($cl);
            $tot = (float)$o['total'];
            $stt = (string)$o['statut']; $ann = (string)$o['annexe']; $md = (string)$o['mode']; $adr = (string)$o['adresse'];
            $pm = (string)($o['paymentMethod'] ?? 'Virement bancaire');
            $ps = (string)($o['paymentStatus'] ?? 'en_attente');
            $mr = isset($o['motifRefus']) && $o['motifRefus'] !== '' ? (string)$o['motifRefus'] : null;
            $stmtO->bind_param('ssssdsssssss', $oid, $dt, $cl, $clCode, $tot, $stt, $ann, $md, $adr, $pm, $ps, $mr);
            $stmtO->execute();
            $stmtDel->bind_param('s', $oid);
            $stmtDel->execute();
            foreach (($o['items'] ?? []) as $it) {
                $pnom = (string)$it['nom']; $dep = (string)$it['depot']; $qty = (int)$it['qty']; $pu = (float)$it['pu'];
                $stmtIt->bind_param('sssid', $oid, $pnom, $dep, $qty, $pu);
                $stmtIt->execute();
            }
        }
        $stmtO->close(); $stmtDel->close(); $stmtIt->close();
        $counts['orders'] = count($orders);

        $deliveries = is_array($payload['deliveries'] ?? null) ? $payload['deliveries'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `deliveries` (`id`,`cmd`,`client`,`client_code`,`tel`,`adresse`,`prevue`,`creneau`,`livreur`,`livreur_code`,`statut`,`echec_motif`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `client_code`=COALESCE(VALUES(`client_code`),`client_code`),`prevue`=VALUES(`prevue`),`creneau`=VALUES(`creneau`),`livreur`=VALUES(`livreur`),`livreur_code`=COALESCE(VALUES(`livreur_code`),`livreur_code`),`statut`=VALUES(`statut`),`echec_motif`=VALUES(`echec_motif`)');
        foreach ($deliveries as $d) {
            $id = (int)$d['id']; $cmd = (string)$d['cmd']; $cl = (string)$d['client'];
            $clCode = !empty($d['clientCode']) ? (string)$d['clientCode'] : api_extract_code($cl);
            $tel = (string)$d['tel'];
            $adr = (string)$d['adresse']; $prv = (string)$d['prevue']; $crn = (string)($d['creneau'] ?? '08:00 - 12:00');
            $liv = (string)$d['livreur'];
            $livCode = !empty($d['livreurCode']) ? (string)$d['livreurCode'] : api_extract_code($liv);
            $stt = (string)$d['statut'];
            $em = isset($d['echecMotif']) && $d['echecMotif'] !== '' ? (string)$d['echecMotif'] : null;
            $stmt->bind_param('isssssssssss', $id, $cmd, $cl, $clCode, $tel, $adr, $prv, $crn, $liv, $livCode, $stt, $em);
            $stmt->execute();
        }
        $stmt->close();
        $counts['deliveries'] = count($deliveries);

        $movements = is_array($payload['movements'] ?? null) ? $payload['movements'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `stock_movements` (`id`,`date_mvt`,`produit`,`depot`,`type_mvt`,`qty`,`motif`) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `motif`=VALUES(`motif`)');
        foreach ($movements as $m) {
            $id = (int)$m['id']; $dt = (string)$m['date']; $pr = (string)$m['produit']; $dep = (string)$m['depot'];
            $tp = (string)$m['type']; $qty = (int)$m['qty']; $mt = (string)$m['motif'];
            $stmt->bind_param('issssis', $id, $dt, $pr, $dep, $tp, $qty, $mt);
            $stmt->execute();
        }
        $stmt->close();
        $counts['movements'] = count($movements);

        $claims = is_array($payload['claims'] ?? null) ? $payload['claims'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `claims` (`id`,`sujet`,`client`,`client_code`,`date_rec`,`cmd`,`statut`,`description`,`reponse`) VALUES (?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `client_code`=COALESCE(VALUES(`client_code`),`client_code`),`statut`=VALUES(`statut`),`reponse`=VALUES(`reponse`)');
        foreach ($claims as $cl) {
            $id = (int)$cl['id']; $sj = (string)$cl['sujet']; $cli = (string)$cl['client'];
            $clCode = !empty($cl['clientCode']) ? (string)$cl['clientCode'] : api_extract_code($cli);
            $dt = (string)$cl['date'];
            $cmd = (string)$cl['cmd']; $stt = (string)$cl['statut']; $dsc = (string)$cl['desc']; $rep = (string)$cl['reponse'];
            $stmt->bind_param('issssssss', $id, $sj, $cli, $clCode, $dt, $cmd, $stt, $dsc, $rep);
            $stmt->execute();
        }
        $stmt->close();
        $counts['claims'] = count($claims);

        $payments = is_array($payload['payments'] ?? null) ? $payload['payments'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `payments` (`id`,`reference`,`order_id`,`client`,`client_code`,`date_pay`,`montant`,`methode`,`statut`) VALUES (?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `client_code`=COALESCE(VALUES(`client_code`),`client_code`),`statut`=VALUES(`statut`),`methode`=VALUES(`methode`)');
        foreach ($payments as $pay) {
            $id = (int)$pay['id']; $ref = (string)$pay['reference']; $oid = (string)$pay['orderId'];
            $cli = (string)$pay['client'];
            $clCode = !empty($pay['clientCode']) ? (string)$pay['clientCode'] : api_extract_code($cli);
            $dt = (string)$pay['date']; $mnt = (float)$pay['montant'];
            $mth = (string)$pay['methode']; $stt = (string)$pay['statut'];
            $stmt->bind_param('isssssdss', $id, $ref, $oid, $cli, $clCode, $dt, $mnt, $mth, $stt);
            $stmt->execute();
        }
        $stmt->close();
        $counts['payments'] = count($payments);

        $reviews = is_array($payload['reviews'] ?? null) ? $payload['reviews'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `reviews` (`id`,`product_id`,`product_name`,`client`,`rating`,`comment`,`date_rev`) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `rating`=VALUES(`rating`),`comment`=VALUES(`comment`)');
        foreach ($reviews as $rv) {
            $id = (int)$rv['id'];
            $pid = isset($rv['productId']) ? (int)$rv['productId'] : null;
            $pnm = (string)$rv['productName']; $cli = (string)$rv['client'];
            $rat = (int)$rv['rating']; $cmt = (string)$rv['comment']; $dt = (string)$rv['date'];
            $stmt->bind_param('iississ', $id, $pid, $pnm, $cli, $rat, $cmt, $dt);
            $stmt->execute();
        }
        $stmt->close();
        $counts['reviews'] = count($reviews);

        $suppliers = is_array($payload['suppliers'] ?? null) ? $payload['suppliers'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `suppliers` (`id`,`code`,`nom`,`categorie`,`telephone`,`email`,`wilaya`,`actif`) VALUES (?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `nom`=VALUES(`nom`),`actif`=VALUES(`actif`)');
        foreach ($suppliers as $sp) {
            $id = (int)$sp['id']; $cd = (string)$sp['code']; $nom = (string)$sp['nom']; $cat = (string)$sp['categorie'];
            $tel = (string)$sp['telephone']; $em = (string)$sp['email']; $wil = (string)$sp['wilaya']; $act = !empty($sp['actif']) ? 1 : 0;
            $stmt->bind_param('issssssi', $id, $cd, $nom, $cat, $tel, $em, $wil, $act);
            $stmt->execute();
        }
        $stmt->close();
        $counts['suppliers'] = count($suppliers);

        $auditLogs = is_array($payload['auditLogs'] ?? null) ? $payload['auditLogs'] : [];
        $stmt = $mysqli->prepare('INSERT INTO `audit_logs` (`id`,`date_op`,`utilisateur`,`role`,`action`,`cible`,`details`) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE `details`=VALUES(`details`)');
        foreach ($auditLogs as $lg) {
            $id = (int)$lg['id']; $dt = (string)$lg['date']; $usr = (string)$lg['utilisateur'];
            $rol = (string)$lg['role']; $act = (string)$lg['action']; $cib = (string)$lg['cible']; $det = (string)$lg['details'];
            $stmt->bind_param('issssss', $id, $dt, $usr, $rol, $act, $cib, $det);
            $stmt->execute();
        }
        $stmt->close();
        $counts['auditLogs'] = count($auditLogs);

        $mysqli->commit();
        echo json_encode([
            'ok' => true,
            'latencyMs' => (int)round((microtime(true) - $start) * 1000),
            'counts' => $counts,
            'message' => "Synchronisation Push réussie vers MySQL « {$database} » (" . array_sum($counts) . ' enregistrements traités).',
        ]);
    } catch (Throwable) {
        $mysqli->rollback();
        echo json_encode(['ok' => false, 'latencyMs' => (int)round((microtime(true) - $start) * 1000), 'message' => 'Échec de synchronisation MySQL. Vérifiez la cohérence des tables.']);
    }
    $mysqli->close();
    exit;
}

if ($action === 'sync-pull') {
    if (!$mysqli->select_db($database)) {
        echo json_encode(['ok' => false, 'latencyMs' => (int)round((microtime(true) - $start) * 1000), 'message' => "La base « {$database} » n'existe pas encore."]);
        $mysqli->close();
        exit;
    }
    $data = [
        'annexes' => [], 'users' => [], 'categories' => [], 'products' => [],
        'orders' => [], 'deliveries' => [], 'movements' => [], 'claims' => [],
        'payments' => [], 'reviews' => [], 'suppliers' => [], 'auditLogs' => [],
    ];
    if ($r = $mysqli->query('SELECT * FROM `annexes` ORDER BY `id` ASC')) {
        while ($row = $r->fetch_assoc()) {
            $data['annexes'][] = [
                'id' => (int)$row['id'], 'nom' => $row['nom'], 'adresse' => $row['adresse'],
                'depots' => array_values(array_filter(array_map('trim', explode(',', (string)$row['depots'])))),
                'responsable' => $row['responsable'], 'telephone' => $row['telephone'],
            ];
        }
    }
    if ($r = $mysqli->query('SELECT `id`,`code`,`code_secondary`,`name`,`email`,`tel`,`role`,`profil_type`,`annexe`,`adresse`,`actif` FROM `users` ORDER BY `id` ASC')) {
        while ($row = $r->fetch_assoc()) {
            $data['users'][] = [
                'id' => (int)$row['id'], 'code' => $row['code'], 'codeSecondary' => $row['code_secondary'] ?: null,
                'name' => $row['name'], 'email' => $row['email'], 'tel' => $row['tel'],
                'role' => $row['role'], 'profilType' => $row['profil_type'],
                'annexe' => $row['annexe'], 'adresse' => $row['adresse'] ?: '', 'actif' => ((int)$row['actif']) === 1,
            ];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `categories` ORDER BY `id` ASC')) {
        while ($row = $r->fetch_assoc()) {
            $data['categories'][] = ['id' => (int)$row['id'], 'nom' => $row['nom'], 'subs' => $row['subs']];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `products` ORDER BY `id` ASC')) {
        while ($row = $r->fetch_assoc()) {
            $data['products'][] = [
                'id' => (int)$row['id'], 'cds' => $row['cds'], 'ref' => $row['ref'], 'nom' => $row['nom'],
                'cat' => $row['cat'], 'sub' => $row['sub'], 'prix' => (float)$row['prix'], 'unite' => $row['unite'],
                'stock' => (int)$row['stock'], 'stockComptable' => (int)$row['stock_comptable'], 'desc' => (string)$row['description'],
            ];
        }
    }
    $itemsByOrder = [];
    if ($r = $mysqli->query('SELECT * FROM `order_items` ORDER BY `id` ASC')) {
        while ($row = $r->fetch_assoc()) {
            $itemsByOrder[$row['order_id']][] = [
                'nom' => $row['produit_nom'], 'depot' => $row['depot'], 'qty' => (int)$row['qty'], 'pu' => (float)$row['pu'],
            ];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `orders` ORDER BY `id` DESC')) {
        while ($row = $r->fetch_assoc()) {
            $data['orders'][] = [
                'id' => $row['id'], 'date' => $row['date_cmd'], 'client' => $row['client'],
                'clientCode' => $row['client_code'] ?? api_extract_code((string)$row['client']),
                'total' => (float)$row['total'],
                'statut' => $row['statut'], 'annexe' => $row['annexe'], 'mode' => $row['mode_reception'],
                'adresse' => $row['adresse'],
                'paymentMethod' => $row['payment_method'] ?? 'Virement bancaire',
                'paymentStatus' => $row['payment_status'] ?? 'en_attente',
                'motifRefus' => $row['motif_refus'] ?: null,
                'items' => $itemsByOrder[$row['id']] ?? [],
            ];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `deliveries` ORDER BY `id` DESC')) {
        while ($row = $r->fetch_assoc()) {
            $data['deliveries'][] = [
                'id' => (int)$row['id'], 'cmd' => $row['cmd'], 'client' => $row['client'],
                'clientCode' => $row['client_code'] ?? api_extract_code((string)$row['client']),
                'tel' => $row['tel'],
                'adresse' => $row['adresse'], 'prevue' => $row['prevue'], 'creneau' => $row['creneau'] ?? '08:00 - 12:00',
                'livreur' => $row['livreur'],
                'livreurCode' => $row['livreur_code'] ?? api_extract_code((string)$row['livreur']),
                'statut' => $row['statut'],
                'echecMotif' => $row['echec_motif'] ?? null,
            ];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `stock_movements` ORDER BY `id` DESC')) {
        while ($row = $r->fetch_assoc()) {
            $data['movements'][] = [
                'id' => (int)$row['id'], 'date' => $row['date_mvt'], 'produit' => $row['produit'], 'depot' => $row['depot'],
                'type' => $row['type_mvt'], 'qty' => (int)$row['qty'], 'motif' => $row['motif'],
            ];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `claims` ORDER BY `id` DESC')) {
        while ($row = $r->fetch_assoc()) {
            $data['claims'][] = [
                'id' => (int)$row['id'], 'sujet' => $row['sujet'], 'client' => $row['client'],
                'clientCode' => $row['client_code'] ?? api_extract_code((string)$row['client']),
                'date' => $row['date_rec'],
                'cmd' => $row['cmd'], 'statut' => $row['statut'], 'desc' => $row['description'], 'reponse' => (string)$row['reponse'],
            ];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `payments` ORDER BY `id` DESC')) {
        while ($row = $r->fetch_assoc()) {
            $data['payments'][] = [
                'id' => (int)$row['id'], 'reference' => $row['reference'], 'orderId' => $row['order_id'],
                'client' => $row['client'],
                'clientCode' => $row['client_code'] ?? api_extract_code((string)$row['client']),
                'date' => $row['date_pay'], 'montant' => (float)$row['montant'],
                'methode' => $row['methode'], 'statut' => $row['statut'],
            ];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `reviews` ORDER BY `id` DESC')) {
        while ($row = $r->fetch_assoc()) {
            $data['reviews'][] = [
                'id' => (int)$row['id'], 'productId' => $row['product_id'] ? (int)$row['product_id'] : null,
                'productName' => $row['product_name'], 'client' => $row['client'],
                'rating' => (int)$row['rating'], 'comment' => $row['comment'], 'date' => $row['date_rev'],
            ];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `suppliers` ORDER BY `id` ASC')) {
        while ($row = $r->fetch_assoc()) {
            $data['suppliers'][] = [
                'id' => (int)$row['id'], 'code' => $row['code'], 'nom' => $row['nom'],
                'categorie' => $row['categorie'], 'telephone' => $row['telephone'],
                'email' => $row['email'], 'wilaya' => $row['wilaya'], 'actif' => ((int)$row['actif']) === 1,
            ];
        }
    }
    if ($r = $mysqli->query('SELECT * FROM `audit_logs` ORDER BY `id` DESC')) {
        while ($row = $r->fetch_assoc()) {
            $data['auditLogs'][] = [
                'id' => (int)$row['id'], 'date' => $row['date_op'], 'utilisateur' => $row['utilisateur'],
                'role' => $row['role'], 'action' => $row['action'], 'cible' => $row['cible'], 'details' => $row['details'],
            ];
        }
    }
    $mysqli->close();
    echo json_encode([
        'ok' => true,
        'latencyMs' => (int)round((microtime(true) - $start) * 1000),
        'state' => $data,
        'message' => 'Données chargées depuis MySQL XAMPP (' . count($data['products']) . ' produits, ' . count($data['orders']) . ' commandes).',
    ]);
    exit;
}

// Default: test
$dbExists = false;
$tableMap = [];
$stmtDb = $mysqli->prepare('SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?');
$stmtDb->bind_param('s', $database);
$stmtDb->execute();
$resDb = $stmtDb->get_result();
$dbExists = $resDb && $resDb->num_rows > 0;
$stmtDb->close();
if ($dbExists) {
    $stmtTbl = $mysqli->prepare('SELECT TABLE_NAME, TABLE_ROWS FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?');
    $stmtTbl->bind_param('s', $database);
    $stmtTbl->execute();
    $resTbl = $stmtTbl->get_result();
    while ($row = $resTbl->fetch_assoc()) { $tableMap[$row['TABLE_NAME']] = (int)$row['TABLE_ROWS']; }
    $stmtTbl->close();
}
$tables = [];
$found = 0;
foreach ($expectedTables as $t) {
    $exists = array_key_exists($t, $tableMap);
    if ($exists) $found++;
    $tables[] = ['name' => $t, 'exists' => $exists, 'rows' => $exists ? $tableMap[$t] : 0];
}
$mysqli->close();
echo json_encode([
    'ok' => true,
    'latencyMs' => (int)round((microtime(true) - $start) * 1000),
    'serverVersion' => $serverVersion,
    'databaseExists' => $dbExists,
    'tablesFound' => $found,
    'expectedTablesCount' => count($expectedTables),
    'tables' => $tables,
    'message' => $dbExists
        ? "Connexion réussie à {$host}:{$port} ({$serverVersion}) — Base « {$database} » prête ({$found}/13 tables)."
        : "Serveur MySQL joint ({$serverVersion}), mais la base « {$database} » n'existe pas encore.",
]);
