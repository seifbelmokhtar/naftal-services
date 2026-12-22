<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$u = require_login();
$pdo = getDbConnection();
$canPostReview = !is_driver_role($u);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    if (!$canPostReview) {
        set_flash('danger', 'Le profil Livreur ne peut pas publier d’évaluation commerciale.');
        header('Location: avis.php');
        exit;
    }
    $productId = (int)($_POST['product_id'] ?? 0);
    $rating = max(1, min(5, (int)($_POST['rating'] ?? 5)));
    $rComment = val_required_text((string)($_POST['comment'] ?? ''), 3, 1000, 'Commentaire');

    $stmtP = $pdo->prepare('SELECT id, nom FROM products WHERE id = ? LIMIT 1');
    $stmtP->execute([$productId]);
    $prod = $stmtP->fetch();
    $prodName = $prod ? $prod['nom'] : 'Service Annexe Mostaganem';

    if (!$rComment['ok']) {
        set_flash('danger', (string)$rComment['error']);
    } else {
        $clientLabel = $u['name'] . ' (' . $u['code'] . ')';
        $pdo->prepare('INSERT INTO reviews (id, product_id, product_name, client, rating, comment, date_rev) VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([(int)(microtime(true) * 1000), $prod ? (int)$prod['id'] : null, $prodName, $clientLabel, $rating, (string)$rComment['value'], date('d/m/Y')]);
        log_audit($pdo, $u, 'Publication avis', $prodName, "Note {$rating}/5.");
        set_flash('success', 'Votre évaluation a été publiée.');
    }
    header('Location: avis.php');
    exit;
}

$products = $pdo->query('SELECT id, nom FROM products ORDER BY nom ASC')->fetchAll();
$reviews = $pdo->query('SELECT * FROM reviews ORDER BY id DESC')->fetchAll();
$avg = count($reviews) > 0
    ? array_sum(array_map(static fn(array $r): int => (int)$r['rating'], $reviews)) / count($reviews)
    : 5.0;

require_once __DIR__ . '/includes/layout.php';
render_header('Avis & Évaluations', 'avis');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0">Avis &amp; Évaluations clients</h1>
    <p class="small text-muted mb-0">Retours qualité sur les produits CDS 2278 et les services commerciaux.</p>
  </div>
  <div class="card px-3 py-2 shadow-sm text-center">
    <div class="small text-muted">Note moyenne</div>
    <div class="fs-5 fw-bold text-naftal-navy"><?= number_format($avg, 1) ?> / 5 ★ (<?= count($reviews) ?>)</div>
  </div>
</div>

<?php if ($canPostReview): ?>
<form method="post" class="card p-4 mb-4 shadow-sm" data-smart-form novalidate>
  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
  <h2 class="h6 fw-bold text-naftal-navy mb-3">Publier un nouvel avis</h2>
  <div class="row g-2 align-items-start">
    <div class="col-md-4">
      <select name="product_id" class="form-select">
        <option value="0">Service global Annexe Mostaganem</option>
        <?php foreach ($products as $p): ?>
          <option value="<?= (int)$p['id'] ?>"><?= e($p['nom']) ?></option>
        <?php endforeach; ?>
      </select>
    </div>
    <div class="col-md-2">
      <select name="rating" class="form-select">
        <option value="5">5 ★</option>
        <option value="4">4 ★</option>
        <option value="3">3 ★</option>
        <option value="2">2 ★</option>
        <option value="1">1 ★</option>
      </select>
    </div>
    <div class="col-md-4">
      <input type="text" name="comment" class="form-control" placeholder="Votre commentaire *" required data-validate="requiredText" data-minlen="3" data-maxlen="1000" data-label="Commentaire">
    </div>
    <div class="col-md-2">
      <button type="submit" class="btn btn-naftal-gold w-100 fw-semibold">Publier</button>
    </div>
  </div>
</form>
<?php endif; ?>

<div class="row g-3">
  <?php foreach ($reviews as $rv): ?>
    <div class="col-md-6">
      <div class="card p-3 shadow-sm h-100">
        <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
          <div>
            <div class="fw-bold text-naftal-navy"><?= e($rv['product_name']) ?></div>
            <div class="small text-muted"><?= e($rv['client']) ?> · <?= e($rv['date_rev']) ?></div>
          </div>
          <span class="badge bg-warning text-dark"><?= str_repeat('★', (int)$rv['rating']) ?> (<?= (int)$rv['rating'] ?>/5)</span>
        </div>
        <p class="small mb-0 mt-2"><?= e($rv['comment']) ?></p>
      </div>
    </div>
  <?php endforeach; ?>
</div>

<?php render_footer(); ?>
