<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$pdo = getDbConnection();
$u = current_user();
$isDriver = is_driver_role($u);
$pid = (int)($_GET['id'] ?? 1);

$stmt = $pdo->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
$stmt->execute([$pid]);
$prod = $stmt->fetch();

if (!$prod) {
    set_flash('warning', 'Produit introuvable.');
    header('Location: catalogue.php');
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    if ($isDriver) {
        set_flash('warning', 'Action non autorisée pour le rôle Livreur.');
        header('Location: livraisons.php');
        exit;
    }
    if ($action === 'add_cart') {
        $rQty = val_int($_POST['qty'] ?? '1', 1, max(1, (int)$prod['stock']), 'Quantité');
        if ((int)$prod['stock'] <= 0) {
            set_flash('warning', 'Produit en rupture de stock.');
        } elseif (!$rQty['ok']) {
            set_flash('danger', (string)$rQty['error']);
        } else {
            $qty = (int)$rQty['value'];
            $_SESSION['cart'][$pid] = min((int)$prod['stock'], (int)($_SESSION['cart'][$pid] ?? 0) + $qty);
            set_flash('success', $prod['nom'] . ' ajouté au panier.');
        }
        header('Location: produit.php?id=' . $pid);
        exit;
    }
    if ($action === 'add_review') {
        $uReq = require_login();
        $rating = max(1, min(5, (int)($_POST['rating'] ?? 5)));
        $rComment = val_required_text((string)($_POST['comment'] ?? ''), 3, 1000, 'Commentaire');
        if (!$rComment['ok']) {
            set_flash('danger', (string)$rComment['error']);
        } else {
            $clientLabel = $uReq['name'] . ' (' . $uReq['code'] . ')';
            $pdo->prepare('INSERT INTO reviews (id, product_id, product_name, client, rating, comment, date_rev) VALUES (?, ?, ?, ?, ?, ?, ?)')
                ->execute([(int)(microtime(true) * 1000), $pid, $prod['nom'], $clientLabel, $rating, (string)$rComment['value'], date('d/m/Y')]);
            log_audit($pdo, $uReq, 'Avis produit', $prod['nom'], "Note {$rating}/5 publiée.");
            set_flash('success', 'Merci pour votre avis !');
        }
        header('Location: produit.php?id=' . $pid);
        exit;
    }
}

$stmtRev = $pdo->prepare('SELECT * FROM reviews WHERE product_id = ? OR product_name = ? ORDER BY id DESC');
$stmtRev->execute([$pid, $prod['nom']]);
$reviews = $stmtRev->fetchAll();

require_once __DIR__ . '/includes/layout.php';
render_header($prod['nom'], 'catalogue');
?>

<div class="mb-3">
  <a href="catalogue.php" class="text-decoration-none fw-semibold text-naftal-navy small">← Retour au catalogue CDS 2278</a>
</div>

<div class="card shadow-sm p-4 mb-4">
  <div class="row g-4 align-items-center">
    <div class="col-md-5">
      <img src="<?= e(get_product_image($prod['cat'])) ?>" alt="<?= e($prod['nom']) ?>" class="img-fluid rounded border w-100 product-detail-img">
    </div>
    <div class="col-md-7">
      <div class="d-flex gap-2 align-items-center mb-2">
        <span class="badge bg-light text-dark border font-monospace"><?= e($prod['ref']) ?></span>
        <span class="badge bg-naftal-navy"><?= e($prod['cat']) ?></span>
      </div>
      <h1 class="h3 fw-bold text-naftal-navy"><?= e($prod['nom']) ?></h1>
      <p class="text-muted"><?= e($prod['description']) ?></p>
      <div class="d-flex flex-wrap gap-4 my-3 p-3 bg-light rounded border">
        <div>
          <div class="small text-muted">Prix TTC</div>
          <div class="fs-4 fw-bold font-monospace text-naftal-navy"><?= fmt_da($prod['prix']) ?> <small class="fs-6 text-muted">/ <?= e($prod['unite']) ?></small></div>
        </div>
        <div>
          <div class="small text-muted">Stock disponible</div>
          <div class="fs-4 fw-bold font-monospace <?= (int)$prod['stock'] < 20 ? 'text-danger' : 'text-success' ?>"><?= (int)$prod['stock'] ?></div>
        </div>
      </div>
      <?php if (!$isDriver): ?>
        <form method="post" class="d-flex flex-wrap gap-2 align-items-start" data-smart-form novalidate>
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="add_cart">
          <div>
            <input type="text" name="qty" value="1" min="1" max="<?= max(1, (int)$prod['stock']) ?>" class="form-control font-monospace input-qty-compact" required data-validate="integer" data-label="Quantité">
          </div>
          <button type="submit" class="btn btn-naftal-gold fw-semibold flex-grow-1 flex-sm-grow-0" <?= (int)$prod['stock'] <= 0 ? 'disabled' : '' ?>>
            <i class="bi bi-cart-plus me-1"></i>Ajouter au panier
          </button>
        </form>
      <?php endif; ?>
    </div>
  </div>
</div>

<div class="card shadow-sm p-4">
  <h2 class="h5 fw-bold text-naftal-navy mb-3">Avis clients &amp; évaluations (<?= count($reviews) ?>)</h2>
  <?php if ($u !== null && !$isDriver): ?>
    <form method="post" class="row g-2 mb-4 p-3 bg-light rounded border align-items-start" data-smart-form novalidate>
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
      <input type="hidden" name="action" value="add_review">
      <div class="col-md-3">
        <select name="rating" class="form-select">
          <option value="5">5 / 5 — Excellent</option>
          <option value="4">4 / 5 — Très bien</option>
          <option value="3">3 / 5 — Correct</option>
          <option value="2">2 / 5 — Moyen</option>
          <option value="1">1 / 5 — Insuffisant</option>
        </select>
      </div>
      <div class="col-md-7">
        <input type="text" name="comment" class="form-control" placeholder="Votre avis sur ce produit..." required data-validate="requiredText" data-minlen="3" data-maxlen="1000" data-label="Avis">
      </div>
      <div class="col-md-2">
        <button type="submit" class="btn btn-naftal-navy w-100">Publier</button>
      </div>
    </form>
  <?php endif; ?>
  <?php if (empty($reviews)): ?>
    <p class="small text-muted mb-0">Aucun avis enregistré pour ce produit.</p>
  <?php else: ?>
    <div class="list-group list-group-flush">
      <?php foreach ($reviews as $rv): ?>
        <div class="list-group-item px-0">
          <div class="d-flex justify-content-between align-items-center">
            <strong class="text-naftal-navy small"><?= e($rv['client']) ?></strong>
            <span class="badge bg-warning text-dark"><?= str_repeat('★', (int)$rv['rating']) ?> (<?= (int)$rv['rating'] ?>/5)</span>
          </div>
          <p class="small mb-1 mt-1"><?= e($rv['comment']) ?></p>
          <small class="text-muted font-monospace"><?= e($rv['date_rev']) ?></small>
        </div>
      <?php endforeach; ?>
    </div>
  <?php endif; ?>
</div>

<?php render_footer(); ?>
