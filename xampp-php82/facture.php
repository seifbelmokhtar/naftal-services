<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$u = require_login();
$pdo = getDbConnection();
ensure_security_columns($pdo);
$isDriver = is_driver_role($u);
$isClient = is_client_role($u);
$orderId = trim((string)($_GET['id'] ?? ''));
$mode = ($isDriver || ($_GET['mode'] ?? 'facture') === 'bl') ? 'bl' : 'facture';

$allRawOrders = $pdo->query('SELECT * FROM orders ORDER BY id DESC')->fetchAll();
if ($isClient) {
    $allOrders = array_values(array_filter($allRawOrders, static fn(array $o): bool => client_matches_record($u, $o['client_code'] ?? null, $o['client'])));
} elseif ($isDriver) {
    $allDel = $pdo->query('SELECT * FROM deliveries')->fetchAll();
    $assignedCmds = [];
    foreach ($allDel as $d) {
        if (driver_matches_delivery($u, $d)) {
            $assignedCmds[$d['cmd']] = true;
        }
    }
    $allOrders = array_values(array_filter($allRawOrders, static fn(array $o): bool => isset($assignedCmds[$o['id']])));
} else {
    $allOrders = $allRawOrders;
}

if ($orderId === '' && !empty($allOrders)) {
    $orderId = (string)$allOrders[0]['id'];
}

$order = null;
foreach ($allOrders as $cand) {
    if ($cand['id'] === $orderId) {
        $order = $cand;
        break;
    }
}

if (!$order) {
    set_flash('danger', 'Document introuvable ou accès non autorisé pour votre profil.');
    header('Location: ' . ($isDriver ? 'livraisons.php' : 'commandes.php'));
    exit;
}

$stmtItems = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ?');
$stmtItems->execute([$order['id']]);
$items = $stmtItems->fetchAll();

$stmtDel = $pdo->prepare('SELECT * FROM deliveries WHERE cmd = ? LIMIT 1');
$stmtDel->execute([$order['id']]);
$delivery = $stmtDel->fetch();

$totalTTC = (float)$order['total'];
$totalHT = round($totalTTC / 1.19, 2);
$totalTVA = round($totalTTC - $totalHT, 2);
$qrPayload = $mode === 'bl'
    ? sprintf('NAFTAL|BL-%s|%s|%s|%s', $order['id'], $order['id'], $order['date_cmd'], $order['client'])
    : sprintf('NAFTAL|FAC-%s|%s|%s|%s|%s', $order['id'], $order['id'], $order['date_cmd'], number_format($totalTTC, 2, '.', ''), $order['client']);

require_once __DIR__ . '/includes/layout.php';
render_header(($mode === 'bl' ? 'Bon de Livraison ' : 'Facture ') . $order['id'], 'commandes');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4 no-print">
  <div class="d-flex flex-wrap align-items-center gap-2">
    <a href="<?= $isDriver ? 'livraisons.php' : 'commandes.php' ?>" class="btn btn-outline-secondary btn-sm">← Retour</a>
    <form method="get" class="d-flex gap-1 align-items-center">
      <input type="hidden" name="mode" value="<?= e($mode) ?>">
      <select name="id" onchange="this.form.submit()" class="form-select form-select-sm font-monospace">
        <?php foreach ($allOrders as $ao): ?>
          <option value="<?= e($ao['id']) ?>" <?= $ao['id'] === $order['id'] ? 'selected' : '' ?>><?= e($ao['id']) ?> — <?= e($ao['client']) ?></option>
        <?php endforeach; ?>
      </select>
    </form>
  </div>
  <div class="d-flex flex-wrap gap-2">
    <?php if (!$isDriver): ?>
      <a href="facture.php?id=<?= urlencode($order['id']) ?>&mode=facture" class="btn btn-sm <?= $mode === 'facture' ? 'btn-naftal-navy' : 'btn-outline-primary' ?>">Facture</a>
    <?php endif; ?>
    <a href="facture.php?id=<?= urlencode($order['id']) ?>&mode=bl" class="btn btn-sm <?= $mode === 'bl' ? 'btn-naftal-navy' : 'btn-outline-primary' ?>">Bon de Livraison</a>
    <button type="button" onclick="window.print()" class="btn btn-sm btn-naftal-gold fw-semibold"><i class="bi bi-printer me-1"></i>Imprimer / PDF</button>
  </div>
</div>

<div class="card shadow-sm p-3 p-sm-4 p-md-5 mx-auto invoice-sheet">
  <div class="d-flex flex-wrap justify-content-between align-items-start align-items-md-center pb-4 mb-4 border-gold-4 gap-3">
    <div class="d-flex align-items-center gap-3">
      <img src="assets/images/naftal-logo.jpg" alt="NAFTAL" width="60" height="60" class="rounded-circle border object-fit-cover flex-shrink-0">
      <div>
        <h1 class="h4 fw-bold text-naftal-navy mb-0">NAFTAL SERVICE</h1>
        <div class="small text-muted">Annexe commerciale Mostaganem · CDS 2278</div>
        <div class="small font-monospace text-muted">RC 99 B 9691 · Route des Dunes, Chéraga Alger</div>
      </div>
    </div>
    <div class="d-flex flex-column flex-sm-row align-items-start align-items-sm-center gap-3">
      <div class="text-sm-end">
        <div class="fs-5 fw-bold font-monospace text-naftal-navy text-break">
          <?= $mode === 'facture' ? 'Facture FAC-' . e($order['id']) : 'Bon de Livraison BL-' . e($order['id']) ?>
        </div>
        <div class="small text-muted">Émis le <?= e($order['date_cmd']) ?></div>
        <?php if ($mode === 'facture'): ?>
          <div class="mt-1"><?= status_badge_html($order['payment_status'] ?? 'en_attente') ?></div>
        <?php else: ?>
          <div class="mt-1"><?= status_badge_html($delivery['statut'] ?? $order['statut']) ?></div>
        <?php endif; ?>
      </div>
      <div class="text-center">
        <?= render_qr_svg($qrPayload, 96) ?>
        <div class="font-monospace qr-caption">Code QR vérif.</div>
      </div>
    </div>
  </div>

  <div class="row mb-4">
    <div class="col-sm-6">
      <div class="small text-uppercase text-muted fw-semibold"><?= $mode === 'facture' ? 'Facturé à' : 'Destinataire' ?></div>
      <div class="fw-bold text-naftal-navy"><?= e($order['client']) ?></div>
      <div class="small text-muted"><?= e($order['adresse']) ?></div>
    </div>
    <div class="col-sm-6 text-sm-end">
      <div class="small text-uppercase text-muted fw-semibold"><?= $mode === 'facture' ? 'Référence & Règlement' : 'Référence & Expédition' ?></div>
      <div class="font-monospace fw-bold text-naftal-navy"><?= e($order['id']) ?></div>
      <div class="small text-muted">
        <?= e($order['mode_reception']) ?>
        <?php if (!$isDriver): ?> · <?= e($order['payment_method'] ?? 'Virement bancaire') ?><?php endif; ?>
      </div>
      <?php if ($mode === 'bl'): ?>
        <div class="small fw-semibold text-naftal-navy">Livreur : <?= e($delivery['livreur'] ?? 'À affecter') ?></div>
      <?php endif; ?>
    </div>
  </div>

  <div class="table-responsive mb-4">
    <table class="table table-bordered align-middle">
      <thead class="table-light">
        <tr>
          <th>Produit</th>
          <th>Dépôt</th>
          <?php if ($mode === 'facture'): ?><th class="text-end">PU TTC</th><?php endif; ?>
          <th class="text-end">Qté</th>
          <th class="text-end"><?= $mode === 'facture' ? 'Total TTC' : 'Contrôle' ?></th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($items as $it): ?>
          <tr>
            <td><?= e($it['produit_nom']) ?></td>
            <td class="small text-muted"><?= e($it['depot']) ?></td>
            <?php if ($mode === 'facture'): ?><td class="text-end font-monospace"><?= fmt_da($it['pu']) ?></td><?php endif; ?>
            <td class="text-end font-monospace"><?= (int)$it['qty'] ?></td>
            <td class="text-end font-monospace fw-semibold"><?= $mode === 'facture' ? fmt_da((float)$it['pu'] * (int)$it['qty']) : 'Conforme [  ]' ?></td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>

  <?php if ($mode === 'facture'): ?>
    <div class="text-end">
      <div class="small text-muted">Sous-total HT : <span class="font-monospace fw-semibold text-dark"><?= fmt_da($totalHT) ?></span></div>
      <div class="small text-muted">TVA (19 %) : <span class="font-monospace fw-semibold text-dark"><?= fmt_da($totalTVA) ?></span></div>
      <div class="fs-5 fw-bold text-naftal-navy mt-2 pt-2 border-top d-inline-block">
        Total TTC à payer : <span class="font-monospace"><?= fmt_da($totalTTC) ?></span>
      </div>
    </div>
  <?php else: ?>
    <div class="row g-3 pt-3 border-top">
      <div class="col-md-4"><div class="border rounded p-3 signature-box"><small class="text-muted fw-semibold">Visa Magasinier CDS 2278</small></div></div>
      <div class="col-md-4"><div class="border rounded p-3 signature-box"><small class="text-muted fw-semibold">Visa Livreur</small></div></div>
      <div class="col-md-4"><div class="border rounded p-3 signature-box"><small class="text-muted fw-semibold">Signature Client</small></div></div>
    </div>
  <?php endif; ?>
</div>

<?php render_footer(); ?>
