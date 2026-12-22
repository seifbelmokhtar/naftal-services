<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$u = require_role(['Administrateur', 'Employé commercial']);
$pdo = getDbConnection();

$orders = $pdo->query('SELECT * FROM orders ORDER BY id DESC')->fetchAll();
$payments = $pdo->query('SELECT * FROM payments ORDER BY id DESC')->fetchAll();
$products = $pdo->query('SELECT * FROM products ORDER BY id ASC')->fetchAll();

if (isset($_GET['export']) && $_GET['export'] === 'ventes') {
    header('Content-Type: text/csv; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Content-Disposition: attachment; filename="naftal-rapport-ventes.csv"');
    echo "\xEF\xBB\xBFCommande;Date;Client;Mode;Paiement;Statut;Total_DA\n";
    foreach ($orders as $o) {
        echo implode(';', [
            csv_safe_cell($o['id']),
            csv_safe_cell($o['date_cmd']),
            csv_safe_cell($o['client']),
            csv_safe_cell($o['mode_reception']),
            csv_safe_cell($o['payment_method'] ?? ''),
            csv_safe_cell($o['statut']),
            csv_safe_cell($o['total']),
        ]) . "\n";
    }
    exit;
}

if (isset($_GET['export']) && $_GET['export'] === 'paiements') {
    header('Content-Type: text/csv; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Content-Disposition: attachment; filename="naftal-rapport-paiements.csv"');
    echo "\xEF\xBB\xBFReference;Commande;Client;Date;Methode;Statut;Montant_DA\n";
    foreach ($payments as $p) {
        echo implode(';', [
            csv_safe_cell($p['reference']),
            csv_safe_cell($p['order_id']),
            csv_safe_cell($p['client']),
            csv_safe_cell($p['date_pay']),
            csv_safe_cell($p['methode']),
            csv_safe_cell($p['statut']),
            csv_safe_cell($p['montant']),
        ]) . "\n";
    }
    exit;
}

$activeOrders = array_filter($orders, static fn(array $o): bool => $o['statut'] !== 'refusee');
$totalCA = array_sum(array_map(static fn(array $o): float => (float)$o['total'], $activeOrders));
$totalPaid = array_sum(array_map(static fn(array $p): float => $p['statut'] === 'payee' ? (float)$p['montant'] : 0.0, $payments));
$stockValue = array_sum(array_map(static fn(array $p): float => (float)$p['prix'] * (int)$p['stock'], $products));
$tab = ($_GET['tab'] ?? 'ventes') === 'paiements' ? 'paiements' : 'ventes';

require_once __DIR__ . '/includes/layout.php';
render_header('Rapports des ventes & paiements', 'rapports');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0">Rapports des ventes &amp; paiements</h1>
    <p class="small text-muted mb-0">Extraction Excel (.csv UTF-8) et impression PDF directe.</p>
  </div>
  <div class="d-flex flex-wrap gap-2 no-print">
    <a href="rapports.php?export=ventes" class="btn btn-outline-primary btn-sm">Exporter Ventes (Excel .csv)</a>
    <a href="rapports.php?export=paiements" class="btn btn-outline-primary btn-sm">Exporter Paiements (Excel .csv)</a>
    <button type="button" onclick="window.print()" class="btn btn-naftal-gold btn-sm fw-semibold"><i class="bi bi-printer me-1"></i>Imprimer / PDF</button>
  </div>
</div>

<div class="row g-3 mb-4">
  <div class="col-6 col-md-3"><div class="card p-3 shadow-sm h-100"><div class="small text-muted">Commandes actives</div><div class="fs-3 fw-bold text-naftal-navy"><?= count($activeOrders) ?></div></div></div>
  <div class="col-6 col-md-3"><div class="card p-3 shadow-sm h-100"><div class="small text-muted">Chiffre d’affaires</div><div class="kpi-amount fw-bold text-success font-monospace mt-1 text-break"><?= fmt_da($totalCA) ?></div></div></div>
  <div class="col-6 col-md-3"><div class="card p-3 shadow-sm h-100"><div class="small text-muted">Paiements encaissés</div><div class="kpi-amount fw-bold text-naftal-navy font-monospace mt-1 text-break"><?= fmt_da($totalPaid) ?></div></div></div>
  <div class="col-6 col-md-3"><div class="card p-3 shadow-sm h-100"><div class="small text-muted">Valeur stock CDS 2278</div><div class="kpi-amount fw-bold text-naftal-navy font-monospace mt-1 text-break"><?= fmt_da($stockValue) ?></div></div></div>
</div>

<div class="btn-group mb-3 no-print">
  <a href="rapports.php?tab=ventes" class="btn btn-sm <?= $tab === 'ventes' ? 'btn-naftal-navy' : 'btn-outline-primary' ?>">Rapport des ventes</a>
  <a href="rapports.php?tab=paiements" class="btn btn-sm <?= $tab === 'paiements' ? 'btn-naftal-navy' : 'btn-outline-primary' ?>">Rapport des paiements</a>
</div>

<?php if ($tab === 'ventes'): ?>
  <div class="card shadow-sm">
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead class="table-light"><tr><th>Commande</th><th>Date</th><th>Client</th><th>Paiement</th><th>Statut</th><th class="text-end">Total TTC</th></tr></thead>
        <tbody>
          <?php foreach ($orders as $o): ?>
            <tr>
              <td class="font-monospace fw-bold text-naftal-navy"><?= e($o['id']) ?></td>
              <td class="small"><?= e($o['date_cmd']) ?></td>
              <td class="small"><?= e($o['client']) ?></td>
              <td class="small"><?= e($o['payment_method'] ?? 'Virement bancaire') ?></td>
              <td><?= status_badge_html($o['statut']) ?></td>
              <td class="text-end font-monospace fw-semibold"><?= fmt_da($o['total']) ?></td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>
<?php else: ?>
  <div class="card shadow-sm">
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead class="table-light"><tr><th>Référence</th><th>Commande</th><th>Client</th><th>Méthode</th><th>Statut</th><th class="text-end">Montant</th></tr></thead>
        <tbody>
          <?php foreach ($payments as $p): ?>
            <tr>
              <td class="font-monospace fw-bold text-naftal-navy"><?= e($p['reference']) ?></td>
              <td class="font-monospace"><?= e($p['order_id']) ?></td>
              <td class="small"><?= e($p['client']) ?></td>
              <td class="small"><?= e($p['methode']) ?></td>
              <td><?= status_badge_html($p['statut']) ?></td>
              <td class="text-end font-monospace fw-semibold"><?= fmt_da($p['montant']) ?></td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>
<?php endif; ?>

<?php render_footer(); ?>
