<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$u = current_user();
if ($u !== null && !is_staff_role($u)) {
    set_flash('warning', 'Répertoire réseau réservé à l’équipe commerciale et à la direction.');
    header('Location: ' . (is_driver_role($u) ? 'livraisons.php' : 'dashboard.php'));
    exit;
}

$pdo = getDbConnection();
$clients = $pdo->query("SELECT code, code_secondary, name, profil_type, tel FROM users WHERE profil_type IN ('Client PVA','Client GL','Client GD') ORDER BY code ASC")->fetchAll();

require_once __DIR__ . '/includes/layout.php';
render_header('Localités PVA / GL / GD', 'localites');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0">Localités &amp; Réseau Clients Mostaganem</h1>
    <p class="text-muted small mb-0">Points de Vente Agréés (PVA), Gérances Libres (GL) et Gestions Directes (GD).</p>
  </div>
  <span class="badge bg-naftal-navy fs-6"><?= count($clients) ?> comptes</span>
</div>

<div class="card p-3 mb-4 shadow-sm">
  <input type="search" class="form-control" placeholder="Rechercher par code client (N7619, C3454, R2724...) ou nom..." data-filter-target=".loc-row">
</div>

<div class="card shadow-sm">
  <div class="table-responsive">
    <table class="table table-hover align-middle mb-0">
      <thead class="table-light">
        <tr>
          <th>Cod_clt</th>
          <th>Code K</th>
          <th>Profil</th>
          <th>Désignation</th>
          <th>Téléphone</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($clients as $c): ?>
          <tr class="loc-row" data-search="<?= e($c['code'] . ' ' . ($c['code_secondary'] ?? '') . ' ' . $c['name'] . ' ' . $c['profil_type']) ?>">
            <td class="font-monospace fw-bold text-naftal-navy"><?= e($c['code']) ?></td>
            <td class="font-monospace text-muted"><?= e($c['code_secondary'] ?: '—') ?></td>
            <td><span class="badge text-bg-light border"><?= e($c['profil_type']) ?></span></td>
            <td class="fw-semibold"><?= e($c['name']) ?></td>
            <td class="font-monospace small"><?= e($c['tel']) ?></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>

<?php render_footer(); ?>
