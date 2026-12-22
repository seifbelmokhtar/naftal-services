<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$u = require_role(['Administrateur', 'Employé commercial']);
$pdo = getDbConnection();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'movement') {
        $pid = (int)($_POST['product_id'] ?? 0);
        $type = ($_POST['type'] ?? 'entree') === 'sortie' ? 'sortie' : 'entree';
        $rQty = val_int($_POST['qty'] ?? '', 1, 100000, 'Quantité');
        $depot = val_clean($_POST['depot'] ?? 'Dépôt Principal', 140);
        $rMotif = val_required_text((string)($_POST['motif'] ?? ''), 2, 255, 'Motif');

        if (!$rQty['ok']) {
            set_flash('danger', (string)$rQty['error']);
        } elseif (!$rMotif['ok']) {
            set_flash('danger', (string)$rMotif['error']);
        } else {
            $qty = (int)$rQty['value'];
            $motif = (string)$rMotif['value'];
            $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
            $stmt->execute([$pid]);
            $prod = $stmt->fetch();
            if ($prod) {
                if ($type === 'sortie' && $qty > (int)$prod['stock']) {
                    set_flash('danger', 'Stock insuffisant pour effectuer cette sortie.');
                } else {
                    $nextStock = $type === 'entree' ? (int)$prod['stock'] + $qty : (int)$prod['stock'] - $qty;
                    $pdo->prepare('UPDATE products SET stock = ? WHERE id = ?')->execute([$nextStock, $pid]);
                    $pdo->prepare('INSERT INTO stock_movements (id, date_mvt, produit, depot, type_mvt, qty, motif) VALUES (?, ?, ?, ?, ?, ?, ?)')
                        ->execute([(int)(microtime(true) * 1000), date('d/m/Y H:i'), $prod['nom'], $depot, $type, $qty, $motif]);
                    log_audit($pdo, $u, 'Mouvement stock', $prod['nom'], ($type === 'entree' ? "+{$qty}" : "-{$qty}") . " ({$depot}) — {$motif}.");
                    set_flash('success', 'Mouvement de stock enregistré.');
                }
            }
        }
    } elseif ($action === 'reconcile') {
        $pid = (int)($_POST['product_id'] ?? 0);
        $stmt = $pdo->prepare('SELECT nom, stock, stock_comptable FROM products WHERE id = ?');
        $stmt->execute([$pid]);
        $prod = $stmt->fetch();
        if ($prod) {
            $pdo->prepare('UPDATE products SET stock_comptable = stock WHERE id = ?')->execute([$pid]);
            $diff = (int)$prod['stock'] - (int)$prod['stock_comptable'];
            if ($diff !== 0) {
                $pdo->prepare('INSERT INTO stock_movements (id, date_mvt, produit, depot, type_mvt, qty, motif) VALUES (?, ?, ?, ?, ?, ?, ?)')
                    ->execute([(int)(microtime(true) * 1000), date('d/m/Y H:i'), $prod['nom'], 'CDS 2278 — Inventaire Comparé', $diff > 0 ? 'entree' : 'sortie', abs($diff), 'Régularisation écart inventaire physique/comptable']);
            }
            log_audit($pdo, $u, 'Régularisation inventaire', $prod['nom'], 'Stock comptable aligné sur stock physique (' . (int)$prod['stock'] . ').');
        }
        set_flash('success', 'Écart inventaire régularisé.');
    }
    header('Location: stocks.php');
    exit;
}

$products = $pdo->query('SELECT * FROM products ORDER BY id ASC')->fetchAll();
$movements = $pdo->query('SELECT * FROM stock_movements ORDER BY id DESC LIMIT 20')->fetchAll();

require_once __DIR__ . '/includes/layout.php';
render_header('Inventaire Comparé CDS 2278', 'stocks');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0">Inventaire Comparé &amp; Stocks (CDS 2278)</h1>
    <p class="text-muted small mb-0">Stock Physique, Stock Comptable et Écarts en temps réel.</p>
  </div>
  <button type="button" onclick="window.print()" class="btn btn-naftal-gold btn-sm fw-semibold no-print"><i class="bi bi-printer me-1"></i>Imprimer Inventaire</button>
</div>

<form method="post" class="card p-3 mb-4 shadow-sm no-print" data-smart-form novalidate>
  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
  <input type="hidden" name="action" value="movement">
  <div class="row g-2 align-items-start">
    <div class="col-12 col-md-4">
      <label class="form-label small fw-semibold">Produit</label>
      <select name="product_id" class="form-select form-select-sm">
        <?php foreach ($products as $p): ?>
          <option value="<?= (int)$p['id'] ?>"><?= e($p['nom']) ?> (<?= (int)$p['stock'] ?>)</option>
        <?php endforeach; ?>
      </select>
    </div>
    <div class="col-6 col-md-2">
      <label class="form-label small fw-semibold">Type</label>
      <select name="type" class="form-select form-select-sm">
        <option value="entree">Entrée (+)</option>
        <option value="sortie">Sortie (-)</option>
      </select>
    </div>
    <div class="col-6 col-md-2">
      <label class="form-label small fw-semibold">Quantité *</label>
      <input type="text" name="qty" min="1" max="100000" value="10" class="form-control form-control-sm font-monospace" required data-validate="integer" data-label="Quantité">
    </div>
    <div class="col-12 col-md-3">
      <label class="form-label small fw-semibold">Motif *</label>
      <input type="text" name="motif" value="Réapprovisionnement" class="form-control form-control-sm" required data-validate="requiredText" data-minlen="2" data-maxlen="255" data-label="Motif">
    </div>
    <div class="col-12 col-md-1 pt-md-4">
      <button type="submit" class="btn btn-naftal-navy btn-sm w-100 mt-md-1">OK</button>
    </div>
  </div>
</form>

<div class="card shadow-sm mb-4">
  <div class="table-responsive table-scroll-cap">
    <table class="table table-hover table-sm align-middle mb-0">
      <thead class="table-light sticky-top">
        <tr>
          <th>CDS</th>
          <th>Réf.</th>
          <th>Désignation</th>
          <th class="text-end">Physique</th>
          <th class="text-end">Comptable</th>
          <th class="text-end">Écart</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($products as $p): ?>
          <?php $ecart = (int)$p['stock'] - (int)$p['stock_comptable']; ?>
          <tr>
            <td class="font-monospace small"><?= e($p['cds']) ?></td>
            <td class="font-monospace small text-muted"><?= e($p['ref']) ?></td>
            <td class="small fw-semibold"><?= e($p['nom']) ?></td>
            <td class="text-end font-monospace fw-bold <?= (int)$p['stock'] < 20 ? 'text-danger' : 'text-naftal-navy' ?>"><?= (int)$p['stock'] ?></td>
            <td class="text-end font-monospace text-muted"><?= (int)$p['stock_comptable'] ?></td>
            <td class="text-end font-monospace fw-bold <?= $ecart === 0 ? 'text-success' : 'text-danger' ?>"><?= $ecart > 0 ? '+' . $ecart : $ecart ?></td>
            <td class="text-end no-print">
              <?php if ($ecart !== 0): ?>
                <form method="post" class="d-inline">
                  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                  <input type="hidden" name="action" value="reconcile">
                  <input type="hidden" name="product_id" value="<?= (int)$p['id'] ?>">
                  <button type="submit" class="btn btn-outline-primary btn-sm py-0 px-2">Régulariser</button>
                </form>
              <?php endif; ?>
            </td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>

<div class="card shadow-sm">
  <div class="card-header bg-white fw-bold text-naftal-navy">Derniers mouvements</div>
  <div class="table-responsive">
    <table class="table table-sm mb-0">
      <tbody>
        <?php foreach ($movements as $m): ?>
          <tr>
            <td class="font-monospace small text-muted"><?= e($m['date_mvt']) ?></td>
            <td class="small"><?= e($m['produit']) ?> <span class="text-muted">· <?= e($m['motif']) ?></span></td>
            <td class="text-end font-monospace fw-bold <?= $m['type_mvt'] === 'entree' ? 'text-success' : 'text-danger' ?>">
              <?= $m['type_mvt'] === 'entree' ? '+' : '-' ?><?= (int)$m['qty'] ?>
            </td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>

<?php render_footer(); ?>
