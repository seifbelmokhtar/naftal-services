<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$u = current_user();
if ($u !== null && !is_staff_role($u)) {
    set_flash('warning', 'Répertoire des stations réservé à l’équipe commerciale et à la direction.');
    header('Location: ' . (is_driver_role($u) ? 'livraisons.php' : 'dashboard.php'));
    exit;
}

$pdo = getDbConnection();
$stations = $pdo->query("SELECT code, name, adresse, tel FROM users WHERE profil_type = 'Station S/S GD' ORDER BY code ASC")->fetchAll();

require_once __DIR__ . '/includes/layout.php';
render_header('Stations S/S GD', 'depots');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0">Stations-Services &amp; Dépôts (S/S GD)</h1>
    <p class="text-muted small mb-0">Réseau Ouest &amp; Alger rattaché à NAFTAL SERVICE.</p>
  </div>
  <span class="badge bg-naftal-navy fs-6"><?= count($stations) ?> stations</span>
</div>

<div class="card p-3 mb-4 shadow-sm">
  <input type="search" class="form-control" placeholder="Rechercher par code station (R2736, R3135...) ou région..." data-filter-target=".station-row">
</div>

<div class="card shadow-sm">
  <div class="table-responsive">
    <table class="table table-hover align-middle mb-0">
      <thead class="table-light">
        <tr>
          <th>Code</th>
          <th>Raison sociale</th>
          <th>Localisation</th>
          <th>Téléphone</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($stations as $s): ?>
          <tr class="station-row" data-search="<?= e($s['code'] . ' ' . $s['name'] . ' ' . $s['adresse']) ?>">
            <td class="font-monospace fw-bold text-naftal-navy"><?= e($s['code']) ?></td>
            <td class="fw-semibold"><?= e($s['name']) ?></td>
            <td class="small text-muted"><?= e($s['adresse']) ?></td>
            <td class="font-monospace small"><?= e($s['tel']) ?></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>

<?php render_footer(); ?>
