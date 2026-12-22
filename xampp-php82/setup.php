<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$status = null;
$error = null;
$tables = [];
$dbInitialized = false;

try {
    $pdoCheck = getDbConnection(true);
    $dbInitialized = is_db_initialized($pdoCheck);
} catch (Throwable) {
    $dbInitialized = false;
}

$u = current_user();
$canRunInstall = !$dbInitialized || ($u !== null && $u['role'] === 'Administrateur');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'migrate_columns') {
        if ($dbInitialized && ($u === null || $u['role'] !== 'Administrateur')) {
            http_response_code(403);
            $error = 'Opération réservée à l’Administrateur connecté.';
        } else {
            try {
                $pdoMig = getDbConnection(true);
                ensure_security_columns($pdoMig);
                $status = 'Colonnes sécurité et isolation (password_hash, client_code, livreur_code, echec_motif) vérifiées sans perte de données.';
            } catch (Throwable) {
                $error = 'Impossible d’exécuter la migration non destructive sur la base MySQL.';
            }
        }
    } elseif ($action === 'install_sql') {
        if ($dbInitialized && ($u === null || $u['role'] !== 'Administrateur')) {
            http_response_code(403);
            $error = 'Base déjà initialisée : connectez-vous avec un compte Administrateur pour réinitialiser la base SQL.';
        } else {
        $sqlPath = __DIR__ . '/database/naftal_service_xampp.sql';
        if (!is_file($sqlPath)) {
            $error = 'Fichier database/naftal_service_xampp.sql introuvable.';
        } else {
            try {
                $pdo = getDbConnection(false);
                $sql = file_get_contents($sqlPath);
                if ($sql === false) {
                    throw new RuntimeException('Lecture SQL impossible.');
                }
                // Strip line comments and split statements cleanly respecting SQL quotes
                $pdo->exec("SET NAMES utf8mb4");
                $cleanLines = [];
                foreach (explode("\n", str_replace(["\r\n", "\r"], "\n", $sql)) as $line) {
                    $trimLine = ltrim($line);
                    if (str_starts_with($trimLine, '--')) {
                        continue;
                    }
                    $cleanLines[] = $line;
                }
                $cleanSql = implode("\n", $cleanLines);
                $statements = [];
                $buffer = '';
                $inSingle = false;
                $len = strlen($cleanSql);
                for ($i = 0; $i < $len; $i++) {
                    $ch = $cleanSql[$i];
                    if ($ch === "'" && ($i === 0 || $cleanSql[$i - 1] !== '\\')) {
                        if ($inSingle && $i + 1 < $len && $cleanSql[$i + 1] === "'") {
                            $buffer .= "''";
                            $i++;
                            continue;
                        }
                        $inSingle = !$inSingle;
                    }
                    if ($ch === ';' && !$inSingle) {
                        $trimmed = trim($buffer);
                        if ($trimmed !== '') {
                            $statements[] = $trimmed;
                        }
                        $buffer = '';
                    } else {
                        $buffer .= $ch;
                    }
                }
                if (trim($buffer) !== '') {
                    $statements[] = trim($buffer);
                }
                foreach ($statements as $stmt) {
                    $pdo->exec($stmt);
                }
                $status = 'Base de données « naftal_service » installée avec succès sur XAMPP 8.2 !';
            } catch (Throwable) {
                $error = 'Erreur lors de l’installation de la base MySQL. Vérifiez que MariaDB/MySQL est démarré dans XAMPP.';
            }
        }
        }
    }
}

try {
    $pdo = getDbConnection(true);
    $expected = ['annexes', 'users', 'categories', 'products', 'orders', 'order_items', 'deliveries', 'stock_movements', 'claims', 'payments', 'reviews', 'suppliers', 'audit_logs'];
    foreach ($expected as $tbl) {
        $stmt = $pdo->prepare('SELECT TABLE_ROWS FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?');
        $stmt->execute([DB_NAME, $tbl]);
        $row = $stmt->fetch();
        $tables[$tbl] = $row ? (int)$row['TABLE_ROWS'] : null;
    }
} catch (Throwable $ex) {
    if ($error === null) {
        $error = 'Base « ' . DB_NAME . ' » non encore initialisée ou MySQL arrêté dans XAMPP : ' . $ex->getMessage();
    }
}

require_once __DIR__ . '/includes/layout.php';
render_header('Assistant BDD XAMPP 8.2', 'setup');
?>

<div class="row g-4">
  <div class="col-lg-7">
    <div class="card shadow-sm">
      <div class="card-header bg-naftal-navy text-white fw-semibold">
        <i class="bi bi-database-check me-2 text-naftal-gold"></i>Configuration XAMPP 8.2 (PHP <?= e(PHP_VERSION) ?> + MariaDB)
      </div>
      <div class="card-body">
        <?php if ($status): ?>
          <div class="alert alert-success"><?= e($status) ?></div>
        <?php endif; ?>
        <?php if ($error): ?>
          <div class="alert alert-warning"><?= e($error) ?></div>
        <?php endif; ?>

        <p class="text-muted small mb-3">
          Paramètres actifs dans <code>config/db.php</code> :
          Hôte <code><?= e(DB_HOST) ?>:<?= DB_PORT ?></code> · Base <code><?= e(DB_NAME) ?></code> · Utilisateur <code><?= e(DB_USER) ?></code>
        </p>

        <?php if ($canRunInstall): ?>
          <div class="d-flex flex-wrap gap-2">
            <?php if ($dbInitialized): ?>
              <form method="post">
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                <input type="hidden" name="action" value="migrate_columns">
                <button type="submit" class="btn btn-naftal-navy fw-semibold">
                  <i class="bi bi-shield-check me-1"></i>Migrer colonnes sécurité (sans perte)
                </button>
              </form>
            <?php endif; ?>
            <form method="post" onsubmit="return confirm('Cette action réinitialisera les tables selon naftal_service_xampp.sql. Continuer ?');">
              <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
              <input type="hidden" name="action" value="install_sql">
              <button type="submit" class="btn btn-naftal-gold fw-semibold">
                <i class="bi bi-lightning-charge me-1"></i><?= $dbInitialized ? 'Réinitialiser la base SQL (Admin)' : 'Installer la base SQL automatiquement' ?>
              </button>
            </form>
            <a href="index.php" class="btn btn-outline-primary">Ouvrir le portail</a>
          </div>
        <?php else: ?>
          <div class="alert alert-info small mb-3">
            La base MySQL est déjà initialisée. Pour des raisons de sécurité, la migration ou la réinitialisation complète est réservée à l’<strong>Administrateur</strong> connecté.
          </div>
          <div class="d-flex flex-wrap gap-2">
            <a href="connexion.php" class="btn btn-naftal-navy fw-semibold">Connexion Administrateur</a>
            <a href="index.php" class="btn btn-outline-primary">Ouvrir le portail</a>
          </div>
        <?php endif; ?>
      </div>
    </div>
  </div>

  <div class="col-lg-5">
    <div class="card shadow-sm">
      <div class="card-header fw-semibold">État des 13 tables MySQL</div>
      <ul class="list-group list-group-flush">
        <?php foreach (['annexes', 'users', 'categories', 'products', 'orders', 'order_items', 'deliveries', 'stock_movements', 'claims', 'payments', 'reviews', 'suppliers', 'audit_logs'] as $t): ?>
          <?php $cnt = $tables[$t] ?? null; ?>
          <li class="list-group-item d-flex justify-content-between align-items-center font-monospace small">
            <span><?= e($t) ?></span>
            <?php if ($cnt !== null): ?>
              <span class="badge text-bg-success"><?= $cnt ?> lig.</span>
            <?php else: ?>
              <span class="badge text-bg-danger">Absente</span>
            <?php endif; ?>
          </li>
        <?php endforeach; ?>
      </ul>
    </div>
  </div>
</div>

<?php render_footer(); ?>
