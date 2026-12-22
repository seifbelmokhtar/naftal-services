<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$u = require_role(['Administrateur']);
$pdo = getDbConnection();
$q = trim((string)($_GET['q'] ?? ''));

$sql = 'SELECT * FROM audit_logs';
$params = [];
if ($q !== '') {
    $sql .= ' WHERE action LIKE ? OR utilisateur LIKE ? OR cible LIKE ? OR details LIKE ?';
    $like = '%' . $q . '%';
    $params = [$like, $like, $like, $like];
}
$sql .= ' ORDER BY id DESC LIMIT 200';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$logs = $stmt->fetchAll();

if (isset($_GET['export']) && $_GET['export'] === 'csv') {
    header('Content-Type: text/csv; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Content-Disposition: attachment; filename="naftal-journal-operations.csv"');
    echo "\xEF\xBB\xBFDate;Utilisateur;Role;Action;Cible;Details\n";
    foreach ($logs as $lg) {
        echo implode(';', [
            csv_safe_cell($lg['date_op']),
            csv_safe_cell($lg['utilisateur']),
            csv_safe_cell($lg['role']),
            csv_safe_cell($lg['action']),
            csv_safe_cell($lg['cible']),
            csv_safe_cell($lg['details']),
        ]) . "\n";
    }
    exit;
}

require_once __DIR__ . '/includes/layout.php';
render_header('Journal des opérations', 'journal');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0">Journal des opérations (<?= count($logs) ?>)</h1>
    <p class="small text-muted mb-0">Traçabilité complète des commandes, refus, stocks, paiements et utilisateurs.</p>
  </div>
  <a href="journal.php?export=csv<?= $q !== '' ? '&q=' . urlencode($q) : '' ?>" class="btn btn-outline-primary btn-sm">Exporter Excel (.csv)</a>
</div>

<form method="get" class="card p-3 mb-4 shadow-sm">
  <div class="input-group">
    <input type="search" name="q" value="<?= e($q) ?>" class="form-control" placeholder="Filtrer par utilisateur, action, commande ou détail...">
    <button type="submit" class="btn btn-naftal-navy">Filtrer</button>
  </div>
</form>

<div class="card shadow-sm">
  <div class="table-responsive">
    <table class="table table-hover align-middle mb-0">
      <thead class="table-light">
        <tr>
          <th>Date</th>
          <th>Utilisateur</th>
          <th>Action</th>
          <th>Cible</th>
          <th>Détails</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($logs as $lg): ?>
          <tr>
            <td class="font-monospace small text-nowrap"><?= e($lg['date_op']) ?></td>
            <td class="small"><strong><?= e($lg['utilisateur']) ?></strong><br><span class="text-muted"><?= e($lg['role']) ?></span></td>
            <td><span class="badge bg-light text-dark border"><?= e($lg['action']) ?></span></td>
            <td class="font-monospace small fw-semibold text-naftal-navy"><?= e($lg['cible']) ?></td>
            <td class="small"><?= e($lg['details']) ?></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>

<?php render_footer(); ?>
