<?php
/**
 * NAFTAL SERVICE — Pont de test MySQL pour XAMPP (Apache + PHP + MariaDB)
 * Copiez ce fichier dans : C:\xampp\htdocs\naftal-api\test-db.php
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
    echo json_encode(['ok' => false, 'message' => 'Pont XAMPP verrouillé : définissez la variable d’environnement NAFTAL_BRIDGE_TOKEN côté Apache.']);
    exit;
}
if (!hash_equals($expectedBridgeToken, $providedBridgeToken)) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'message' => 'Jeton pont XAMPP invalide ou manquant.']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?: [];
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
    echo json_encode(['ok' => false, 'message' => 'Seul un hôte et port local XAMPP autorisé est permis.']);
    exit;
}
if (!in_array($charset, $allowedCharsets, true)) {
    $charset = 'utf8mb4';
}
if (!preg_match('/^[a-zA-Z0-9_]{0,64}$/', $database)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Nom de base de données invalide.']);
    exit;
}

$start = microtime(true);
mysqli_report(MYSQLI_REPORT_OFF);
$mysqli = @new mysqli($host, $username, $password, '', $port);

if ($mysqli->connect_errno) {
    $latency = (int)round((microtime(true) - $start) * 1000);
    echo json_encode([
        'ok' => false,
        'latencyMs' => $latency,
        'message' => 'Connexion MySQL refusée (code ' . (int)$mysqli->connect_errno . ').',
        'hint' => 'Démarrez MySQL dans XAMPP Control Panel et vérifiez l’utilisateur / mot de passe.',
    ]);
    exit;
}

$mysqli->set_charset($charset);
$serverVersion = $mysqli->server_info;

$expectedTables = [
    'annexes', 'users', 'categories', 'products',
    'orders', 'order_items', 'deliveries', 'stock_movements', 'claims',
    'payments', 'reviews', 'suppliers', 'audit_logs'
];

$databaseExists = false;
$tableMap = [];

if ($database !== '') {
    $stmtDb = $mysqli->prepare('SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?');
    $stmtDb->bind_param('s', $database);
    $stmtDb->execute();
    $resDb = $stmtDb->get_result();
    $databaseExists = $resDb && $resDb->num_rows > 0;
    $stmtDb->close();

    if ($databaseExists) {
        $stmtTbl = $mysqli->prepare('SELECT TABLE_NAME, TABLE_ROWS FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?');
        $stmtTbl->bind_param('s', $database);
        $stmtTbl->execute();
        $resTbl = $stmtTbl->get_result();
        while ($row = $resTbl->fetch_assoc()) {
            $tableMap[$row['TABLE_NAME']] = (int)$row['TABLE_ROWS'];
        }
        $stmtTbl->close();
    }
}

$tables = [];
$tablesFound = 0;
foreach ($expectedTables as $tbl) {
    $exists = array_key_exists($tbl, $tableMap);
    if ($exists) {
        $tablesFound++;
    }
    $tables[] = [
        'name' => $tbl,
        'exists' => $exists,
        'rows' => $exists ? $tableMap[$tbl] : 0,
    ];
}

$mysqli->close();
$latency = (int)round((microtime(true) - $start) * 1000);

echo json_encode([
    'ok' => true,
    'latencyMs' => $latency,
    'serverVersion' => $serverVersion,
    'databaseExists' => $databaseExists,
    'tablesFound' => $tablesFound,
    'expectedTablesCount' => count($expectedTables),
    'tables' => $tables,
    'message' => $databaseExists
        ? "Connexion réussie à {$host}:{$port} ({$serverVersion}) — Base « {$database} » prête ({$tablesFound}/" . count($expectedTables) . " tables)."
        : "Serveur MySQL joint ({$serverVersion}), mais la base « {$database} » n'existe pas encore.",
    'hint' => $databaseExists
        ? ($tablesFound === count($expectedTables)
            ? 'Toutes les tables NAFTAL SERVICE sont présentes.'
            : 'Importez database/naftal_service_xampp.sql dans phpMyAdmin.')
        : 'Importez database/naftal_service_xampp.sql dans phpMyAdmin (http://localhost/phpmyadmin).',
]);
