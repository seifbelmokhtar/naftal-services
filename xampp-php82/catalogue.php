<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$pdo = getDbConnection();
$u = current_user();
$isDriver = is_driver_role($u);

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'add_cart') {
    verify_csrf();
    if ($isDriver) {
        set_flash('warning', 'Le rôle Livreur n’est pas autorisé à commander.');
        header('Location: livraisons.php');
        exit;
    }
    $pid = (int)($_POST['product_id'] ?? 0);
    $rQty = val_int($_POST['qty'] ?? '1', 1, 100000, 'Quantité');
    $qty = $rQty['ok'] ? (int)$rQty['value'] : 1;

    $stmt = $pdo->prepare('SELECT id, nom, stock FROM products WHERE id = ?');
    $stmt->execute([$pid]);
    $prod = $stmt->fetch();

    if (!$prod || (int)$prod['stock'] <= 0) {
        set_flash('warning', 'Produit en rupture de stock.');
    } else {
        $currentQty = (int)($_SESSION['cart'][$pid] ?? 0);
        $_SESSION['cart'][$pid] = min((int)$prod['stock'], $currentQty + $qty);
        set_flash('success', $prod['nom'] . ' ajouté au panier.');
    }
    header('Location: catalogue.php' . (!empty($_GET['cat']) ? '?cat=' . urlencode((string)$_GET['cat']) : ''));
    exit;
}

$catFilter = val_clean($_GET['cat'] ?? 'Toutes', 100);
$query = val_clean($_GET['q'] ?? '', 120);

$categories = $pdo->query('SELECT * FROM categories ORDER BY id ASC')->fetchAll();

$sql = 'SELECT * FROM products WHERE 1=1';
$params = [];
if ($catFilter !== '' && $catFilter !== 'Toutes') {
    $sql .= ' AND cat = ?';
    $params[] = $catFilter;
}
if ($query !== '') {
    $sql .= ' AND (nom LIKE ? OR ref LIKE ? OR sub LIKE ?)';
    $like = '%' . $query . '%';
    $params[] = $like;
    $params[] = $like;
    $params[] = $like;
}
$sql .= ' ORDER BY id ASC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$products = $stmt->fetchAll();

require_once __DIR__ . '/includes/layout.php';
render_header('Catalogue CDS 2278', 'catalogue');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0">Catalogue des produits (<?= count($products) ?>)</h1>
    <p class="text-muted small mb-0">Inventaire officiel CDS 2278 — Mostaganem.</p>
  </div>
  <?php if (!$isDriver): ?>
    <a href="panier.php" class="btn btn-naftal-gold fw-semibold">
      <i class="bi bi-cart3 me-1"></i>Voir mon panier (<?= cart_count() ?>)
    </a>
  <?php endif; ?>
</div>

<div class="d-flex flex-wrap gap-2 mb-3">
  <a href="catalogue.php?cat=Toutes" class="btn btn-sm rounded-2 <?= $catFilter === 'Toutes' ? 'btn-naftal-navy' : 'btn-outline-secondary' ?>">Toutes</a>
  <?php foreach ($categories as $c): ?>
    <a href="catalogue.php?cat=<?= urlencode($c['nom']) ?>" class="btn btn-sm rounded-2 <?= $catFilter === $c['nom'] ? 'btn-naftal-navy' : 'btn-outline-secondary' ?>">
      <?= e($c['nom']) ?>
    </a>
  <?php endforeach; ?>
</div>

<form method="get" class="card p-3 mb-4 shadow-sm">
  <input type="hidden" name="cat" value="<?= e($catFilter) ?>">
  <div class="input-group">
    <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
    <input type="search" name="q" value="<?= e($query) ?>" class="form-control" placeholder="Rechercher par nom, référence ou dimension (ex. Naftilia, Glaceol, B13)..." data-filter-target=".product-item">
    <button type="submit" class="btn btn-naftal-navy">Filtrer</button>
  </div>
</form>

<div class="row g-4">
  <?php if (empty($products)): ?>
    <div class="col-12">
      <div class="alert alert-light border text-center py-5">Aucun produit trouvé pour ce filtre.</div>
    </div>
  <?php endif; ?>
  <?php foreach ($products as $p): ?>
    <div class="col-sm-6 col-lg-4 product-item" data-search="<?= e($p['nom'] . ' ' . $p['ref'] . ' ' . $p['sub']) ?>">
      <div class="card card-product h-100 shadow-sm">
        <div class="position-relative">
          <img src="<?= e(get_product_image($p['cat'])) ?>" class="card-img-top" alt="<?= e($p['nom']) ?>">
          <span class="badge bg-white text-dark border position-absolute bottom-0 end-0 m-2 font-monospace"><?= e($p['ref']) ?></span>
        </div>
        <div class="card-body d-flex flex-column">
          <div class="d-flex justify-content-between small mb-1">
            <span class="text-muted"><?= e($p['cat']) ?></span>
            <span class="fw-semibold <?= (int)$p['stock'] < 20 ? 'text-danger' : 'text-success' ?>">Stock : <?= (int)$p['stock'] ?></span>
          </div>
          <h2 class="h6 fw-bold text-naftal-navy">
            <a href="produit.php?id=<?= (int)$p['id'] ?>" class="text-decoration-none text-naftal-navy"><?= e($p['nom']) ?></a>
          </h2>
          <p class="small text-muted flex-grow-1"><?= e($p['description']) ?></p>
          <div class="d-flex flex-wrap justify-content-between align-items-center pt-2 border-top gap-2">
            <div>
              <span class="fw-bold font-monospace text-naftal-navy"><?= fmt_da($p['prix']) ?></span>
              <span class="small text-muted">/ <?= e($p['unite']) ?></span>
            </div>
            <div class="d-flex gap-1">
              <a href="produit.php?id=<?= (int)$p['id'] ?>" class="btn btn-sm btn-outline-secondary" title="Détails & avis">Détails</a>
              <?php if (!$isDriver): ?>
                <form method="post">
                  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                  <input type="hidden" name="action" value="add_cart">
                  <input type="hidden" name="product_id" value="<?= (int)$p['id'] ?>">
                  <button type="submit" class="btn btn-sm btn-naftal-navy" <?= (int)$p['stock'] <= 0 ? 'disabled' : '' ?>>
                    + Panier
                  </button>
                </form>
              <?php endif; ?>
            </div>
          </div>
        </div>
      </div>
    </div>
  <?php endforeach; ?>
</div>

<?php render_footer(); ?>
