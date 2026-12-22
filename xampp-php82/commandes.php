<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$u = require_role(['Administrateur', 'Employé commercial', 'Client']);
$pdo = getDbConnection();
ensure_security_columns($pdo);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && in_array($u['role'], ['Administrateur', 'Employé commercial'], true)) {
    verify_csrf();
    $orderId = val_clean($_POST['order_id'] ?? '', 40);
    $newStatut = val_clean($_POST['statut'] ?? '', 40);
    $motifRaw = (string)($_POST['motif_refus'] ?? '');
    $allowed = ['en_attente', 'acceptee', 'en_preparation', 'prete', 'en_livraison', 'livree', 'refusee'];

    if ($orderId !== '' && in_array($newStatut, $allowed, true)) {
        $stmtCur = $pdo->prepare('SELECT * FROM orders WHERE id = ? LIMIT 1');
        $stmtCur->execute([$orderId]);
        $cur = $stmtCur->fetch();

        if ($cur) {
            if ($newStatut === 'refusee' && $cur['statut'] !== 'refusee') {
                $rMotif = $motifRaw !== '' ? val_required_text($motifRaw, 4, 500, 'Motif du refus') : ['ok' => true, 'value' => 'Refusée par le service commercial.', 'error' => null];
                if (!$rMotif['ok']) {
                    set_flash('danger', (string)$rMotif['error']);
                } else {
                    $stmtItems = $pdo->prepare('SELECT produit_nom, qty FROM order_items WHERE order_id = ?');
                    $stmtItems->execute([$orderId]);
                    foreach ($stmtItems->fetchAll() as $it) {
                        $pdo->prepare('UPDATE products SET stock = stock + ?, stock_comptable = stock_comptable + ? WHERE nom = ?')
                            ->execute([(int)$it['qty'], (int)$it['qty'], $it['produit_nom']]);
                    }
                    $finalMotif = (string)$rMotif['value'];
                    $pdo->prepare('UPDATE orders SET statut = ?, motif_refus = ? WHERE id = ?')->execute(['refusee', $finalMotif, $orderId]);
                    log_audit($pdo, $u, 'Refus commande', $orderId, "Commande refusée et stock restitué ({$finalMotif}).");
                    set_flash('warning', "Commande {$orderId} refusée (stock restitué).");
                }
            } else {
                $pdo->prepare('UPDATE orders SET statut = ?, motif_refus = NULL WHERE id = ?')->execute([$newStatut, $orderId]);
                if ($newStatut === 'en_livraison') {
                    $pdo->prepare("UPDATE deliveries SET statut = 'en_cours' WHERE cmd = ?")->execute([$orderId]);
                } elseif ($newStatut === 'livree') {
                    $pdo->prepare("UPDATE deliveries SET statut = 'livree' WHERE cmd = ?")->execute([$orderId]);
                }
                if ($newStatut === 'livree' || ($newStatut === 'acceptee' && in_array($cur['payment_method'], ['CIB / Edahabia', 'Chèque certifié'], true))) {
                    $pdo->prepare("UPDATE orders SET payment_status = 'payee' WHERE id = ?")->execute([$orderId]);
                    $pdo->prepare("UPDATE payments SET statut = 'payee' WHERE order_id = ?")->execute([$orderId]);
                }
                log_audit($pdo, $u, 'Changement statut commande', $orderId, "Nouveau statut : {$newStatut}.");
                set_flash('success', "Statut de {$orderId} mis à jour.");
            }
        }
    }
    header('Location: commandes.php' . (!empty($_GET['statut']) ? '?statut=' . urlencode($_GET['statut']) : ''));
    exit;
}

$statusFilter = trim((string)($_GET['statut'] ?? 'toutes'));
if ($statusFilter !== '' && $statusFilter !== 'toutes') {
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE statut = ? ORDER BY id DESC');
    $stmt->execute([$statusFilter]);
    $allOrders = $stmt->fetchAll();
} else {
    $allOrders = $pdo->query('SELECT * FROM orders ORDER BY id DESC')->fetchAll();
}

if (is_client_role($u)) {
    $orders = array_values(array_filter($allOrders, static fn(array $o): bool => client_matches_record($u, $o['client_code'] ?? null, $o['client'])));
} else {
    $orders = $allOrders;
}

$tabs = [
    'toutes' => 'Toutes',
    'en_attente' => 'En attente',
    'acceptee' => 'Confirmées',
    'en_preparation' => 'Préparation',
    'prete' => 'Prêtes',
    'en_livraison' => 'En livraison',
    'livree' => 'Livrées',
    'refusee' => 'Refusées',
];

require_once __DIR__ . '/includes/layout.php';
render_header('Commandes', 'commandes');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
  <h1 class="h2 fw-bold text-naftal-navy mb-0">Gestion des commandes (<?= count($orders) ?>)</h1>
  <a href="catalogue.php" class="btn btn-naftal-gold fw-semibold">+ Nouvelle commande</a>
</div>

<div class="d-flex flex-wrap gap-2 mb-4">
  <?php foreach ($tabs as $k => $lbl): ?>
    <a href="commandes.php?statut=<?= urlencode($k) ?>" class="btn btn-sm rounded-2 <?= $statusFilter === $k ? 'btn-naftal-navy' : 'btn-outline-secondary' ?>">
      <?= e($lbl) ?>
    </a>
  <?php endforeach; ?>
</div>

<div class="card shadow-sm">
  <div class="table-responsive">
    <table class="table table-hover align-middle mb-0">
      <thead class="table-light">
        <tr>
          <th>Commande</th>
          <th>Date</th>
          <th>Client</th>
          <th>Paiement</th>
          <th class="text-end">Total TTC</th>
          <th>Statut</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($orders as $o): ?>
          <tr>
            <td class="font-monospace fw-bold text-naftal-navy"><?= e($o['id']) ?></td>
            <td class="small"><?= e($o['date_cmd']) ?></td>
            <td>
              <div><?= e($o['client']) ?></div>
              <?php if ($o['statut'] === 'refusee' && !empty($o['motif_refus'])): ?>
                <div class="small text-danger">Motif : <?= e($o['motif_refus']) ?></div>
              <?php endif; ?>
            </td>
            <td class="small">
              <div><?= e($o['payment_method'] ?? 'Virement bancaire') ?></div>
              <?= status_badge_html($o['payment_status'] ?? 'en_attente') ?>
            </td>
            <td class="text-end font-monospace"><?= fmt_da($o['total']) ?></td>
            <td><?= status_badge_html($o['statut']) ?></td>
            <td>
              <div class="d-flex flex-wrap gap-1 align-items-center">
                <?php if (in_array($u['role'], ['Administrateur', 'Employé commercial'], true)): ?>
                  <?php if ($o['statut'] === 'en_attente'): ?>
                    <form method="post" class="d-inline">
                      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                      <input type="hidden" name="order_id" value="<?= e($o['id']) ?>">
                      <input type="hidden" name="statut" value="acceptee">
                      <button type="submit" class="btn btn-sm btn-success">✓ Accepter</button>
                    </form>
                    <form method="post" class="d-inline-flex flex-wrap gap-1 align-items-center" data-smart-form novalidate>
                      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                      <input type="hidden" name="order_id" value="<?= e($o['id']) ?>">
                      <input type="hidden" name="statut" value="refusee">
                      <input type="text" name="motif_refus" class="form-control form-control-sm input-motif-compact" placeholder="Motif refus *" required data-validate="requiredText" data-minlen="4" data-maxlen="500" data-feedback="compact" data-label="Motif du refus">
                      <button type="submit" class="btn btn-sm btn-outline-danger">✕ Refuser</button>
                    </form>
                  <?php else: ?>
                    <form method="post" class="d-flex gap-1">
                      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                      <input type="hidden" name="order_id" value="<?= e($o['id']) ?>">
                      <select name="statut" class="form-select form-select-sm">
                        <?php foreach (['en_attente' => 'En attente', 'acceptee' => 'Confirmée', 'en_preparation' => 'Préparation', 'prete' => 'Prête', 'en_livraison' => 'En livraison', 'livree' => 'Livrée', 'refusee' => 'Refusée'] as $k => $lbl): ?>
                          <option value="<?= e($k) ?>" <?= $o['statut'] === $k ? 'selected' : '' ?>><?= e($lbl) ?></option>
                        <?php endforeach; ?>
                      </select>
                      <button type="submit" class="btn btn-sm btn-naftal-navy">OK</button>
                    </form>
                  <?php endif; ?>
                <?php endif; ?>
                <a href="facture.php?id=<?= urlencode($o['id']) ?>" class="btn btn-sm btn-outline-secondary">Facture QR</a>
                <a href="facture.php?id=<?= urlencode($o['id']) ?>&mode=bl" class="btn btn-sm btn-outline-primary">BL</a>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>

<?php render_footer(); ?>
