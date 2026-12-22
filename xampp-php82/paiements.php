<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$u = require_role(['Administrateur', 'Employé commercial', 'Client']);
$pdo = getDbConnection();
ensure_security_columns($pdo);
$canValidate = is_staff_role($u);

$loadScopedPayments = static function () use ($pdo, $u): array {
    $all = $pdo->query('SELECT * FROM payments ORDER BY id DESC')->fetchAll();
    if (is_client_role($u)) {
        return array_values(array_filter($all, static fn(array $p): bool => client_matches_record($u, $p['client_code'] ?? null, $p['client'])));
    }
    return $all;
};

if (isset($_GET['export']) && $_GET['export'] === 'csv') {
    $rows = $loadScopedPayments();
    header('Content-Type: text/csv; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Content-Disposition: attachment; filename="naftal-paiements.csv"');
    echo "\xEF\xBB\xBFReference;Commande;Client;Date;Methode;Statut;Montant_DA\n";
    foreach ($rows as $r) {
        echo implode(';', [
            csv_safe_cell($r['reference']),
            csv_safe_cell($r['order_id']),
            csv_safe_cell($r['client']),
            csv_safe_cell($r['date_pay']),
            csv_safe_cell($r['methode']),
            csv_safe_cell($r['statut']),
            csv_safe_cell($r['montant']),
        ]) . "\n";
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $canValidate) {
    verify_csrf();
    $payId = (int)($_POST['payment_id'] ?? 0);
    $orderId = trim((string)($_POST['order_id'] ?? ''));
    if ($payId > 0) {
        $pdo->prepare("UPDATE payments SET statut = 'payee' WHERE id = ?")->execute([$payId]);
        if ($orderId !== '') {
            $pdo->prepare("UPDATE orders SET payment_status = 'payee' WHERE id = ?")->execute([$orderId]);
        }
        log_audit($pdo, $u, 'Validation paiement', $orderId ?: "PAY-#{$payId}", 'Paiement marqué Payée.');
        set_flash('success', 'Paiement validé avec succès.');
    }
    header('Location: paiements.php');
    exit;
}

$payments = $loadScopedPayments();

$totalPaid = array_sum(array_map(static fn(array $p): float => $p['statut'] === 'payee' ? (float)$p['montant'] : 0.0, $payments));
$totalPending = array_sum(array_map(static fn(array $p): float => $p['statut'] !== 'payee' ? (float)$p['montant'] : 0.0, $payments));

require_once __DIR__ . '/includes/layout.php';
render_header('Historique des paiements', 'paiements');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0">Historique des paiements (<?= count($payments) ?>)</h1>
    <p class="small text-muted mb-0">Suivi des règlements clients par virement, chèque, CIB/Edahabia ou espèces.</p>
  </div>
  <div class="d-flex flex-wrap gap-2">
    <a href="paiements.php?export=csv" class="btn btn-outline-primary btn-sm">Exporter Excel (.csv)</a>
    <button type="button" onclick="window.print()" class="btn btn-naftal-gold btn-sm fw-semibold">Imprimer / PDF</button>
  </div>
</div>

<div class="row g-3 mb-4">
  <div class="col-sm-6 col-md-4"><div class="card p-3 shadow-sm h-100"><div class="small text-muted">Montant encaissé</div><div class="fs-4 fw-bold text-success font-monospace"><?= fmt_da($totalPaid) ?></div></div></div>
  <div class="col-sm-6 col-md-4"><div class="card p-3 shadow-sm h-100"><div class="small text-muted">En attente</div><div class="fs-4 fw-bold text-warning font-monospace"><?= fmt_da($totalPending) ?></div></div></div>
  <div class="col-12 col-md-4"><div class="card p-3 shadow-sm h-100"><div class="small text-muted">Opérations</div><div class="fs-4 fw-bold text-naftal-navy font-monospace"><?= count($payments) ?></div></div></div>
</div>

<div class="card shadow-sm">
  <div class="table-responsive">
    <table class="table table-hover align-middle mb-0">
      <thead class="table-light">
        <tr>
          <th>Référence</th>
          <th>Commande</th>
          <th>Client</th>
          <th>Date</th>
          <th>Méthode</th>
          <th class="text-end">Montant TTC</th>
          <th>Statut</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($payments as $p): ?>
          <tr>
            <td class="font-monospace fw-bold text-naftal-navy"><?= e($p['reference']) ?></td>
            <td class="font-monospace"><?= e($p['order_id']) ?></td>
            <td class="small"><?= e($p['client']) ?></td>
            <td class="small font-monospace"><?= e($p['date_pay']) ?></td>
            <td class="small"><?= e($p['methode']) ?></td>
            <td class="text-end font-monospace fw-semibold"><?= fmt_da($p['montant']) ?></td>
            <td><?= status_badge_html($p['statut']) ?></td>
            <td>
              <div class="d-flex gap-1">
                <a href="facture.php?id=<?= urlencode($p['order_id']) ?>" class="btn btn-sm btn-outline-secondary">Facture QR</a>
                <?php if ($canValidate && $p['statut'] !== 'payee'): ?>
                  <form method="post">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="payment_id" value="<?= (int)$p['id'] ?>">
                    <input type="hidden" name="order_id" value="<?= e($p['order_id']) ?>">
                    <button type="submit" class="btn btn-sm btn-success">Valider</button>
                  </form>
                <?php endif; ?>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>

<?php render_footer(); ?>
