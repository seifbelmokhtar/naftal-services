<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$products = [];
$productCount = 0;
$clientCount = 0;
$orderCount = 0;
$dbReady = true;

try {
    $pdo = getDbConnection();
    $productCount = (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
    $clientCount = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'Client'")->fetchColumn();
    $orderCount = (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
    $products = $pdo->query('SELECT * FROM products ORDER BY id ASC LIMIT 6')->fetchAll();
} catch (Throwable $ex) {
    $dbReady = false;
}

require_once __DIR__ . '/includes/layout.php';
render_header('Accueil', 'index');
?>

<?php if (!$dbReady): ?>
  <div class="alert alert-warning d-flex justify-content-between align-items-center flex-wrap gap-2">
    <span><i class="bi bi-exclamation-triangle me-2"></i>La base MySQL <code>naftal_service</code> n’est pas encore importée dans XAMPP 8.2.</span>
    <a href="setup.php" class="btn btn-sm btn-naftal-navy">Lancer l’assistant d’installation BDD</a>
  </div>
<?php endif; ?>

<section class="rounded-4 bg-naftal-navy text-white p-4 p-lg-5 mb-4 shadow-sm">
  <div class="row align-items-center g-4">
    <div class="col-lg-8">
      <span class="badge bg-naftal-gold text-dark mb-3 px-3 py-2">
        <i class="bi bi-lightning-fill me-1"></i>Votre satisfaction, notre priorité
      </span>
      <h1 class="display-5 fw-bold mb-3">NAFTAL SERVICE</h1>
      <p class="lead text-white-50 mb-4">
        Portail commercial et logistique de l’annexe de Mostaganem (CDS 2278) sous PHP 8.2, Bootstrap 5 et MySQL XAMPP :
        tarifs officiels, confirmation OTP par e-mail et suivi vers les points PVA, GL et stations S/S GD.
      </p>
      <div class="d-grid d-sm-flex flex-wrap gap-2">
        <a href="catalogue.php" class="btn btn-naftal-gold btn-lg fw-semibold">
          Explorer le catalogue (<?= $productCount ?>)
        </a>
        <a href="connexion.php" class="btn btn-outline-light btn-lg">
          Connexion Client (Cod_clt)
        </a>
      </div>
    </div>
    <div class="col-lg-4 text-center">
      <img src="assets/images/naftal-logo.jpg" alt="NAFTAL SERVICE" class="img-fluid rounded-circle bg-white border border-4 border-warning hero-emblem">
    </div>
  </div>
</section>

<section class="row g-3 mb-5">
  <div class="col-sm-6 col-md-4">
    <a href="catalogue.php" class="card text-decoration-none text-dark h-100 shadow-sm">
      <div class="card-body">
        <div class="small text-muted fw-semibold">Inventaire CDS 2278</div>
        <div class="fs-3 fw-bold text-naftal-navy mt-1"><?= $productCount ?> produits</div>
        <div class="small text-muted">Lubrifiants, Pneumatiques, GPL, Batteries</div>
      </div>
    </a>
  </div>
  <div class="col-sm-6 col-md-4">
    <a href="localites.php" class="card text-decoration-none text-dark h-100 shadow-sm">
      <div class="card-body">
        <div class="small text-muted fw-semibold">Comptes clients actifs</div>
        <div class="fs-3 fw-bold text-naftal-navy mt-1"><?= $clientCount ?> clients</div>
        <div class="small text-muted">Réseau PVA · GL · GD &amp; Stations S/S GD</div>
      </div>
    </a>
  </div>
  <div class="col-12 col-md-4">
    <a href="suivi.php" class="card text-decoration-none text-dark h-100 shadow-sm">
      <div class="card-body">
        <div class="small text-muted fw-semibold">Commandes enregistrées</div>
        <div class="fs-3 fw-bold text-naftal-navy mt-1"><?= $orderCount ?> commandes</div>
        <div class="small text-muted">Validation OTP &amp; Facturation HT/TVA/TTC</div>
      </div>
    </a>
  </div>
</section>

<section class="mb-4">
  <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-end gap-2 mb-3">
    <div>
      <h2 class="h4 fw-bold text-naftal-navy mb-0">Produits phares CDS 2278</h2>
      <p class="text-muted small mb-0">Stock temps réel depuis la base MySQL locale.</p>
    </div>
    <a href="catalogue.php" class="fw-semibold text-decoration-none text-naftal-navy">Tout afficher <i class="bi bi-arrow-right"></i></a>
  </div>

  <div class="row g-4">
    <?php foreach ($products as $p): ?>
      <div class="col-sm-6 col-lg-4">
        <div class="card card-product h-100 shadow-sm">
          <img src="<?= e(get_product_image($p['cat'])) ?>" class="card-img-top" alt="<?= e($p['nom']) ?>">
          <div class="card-body d-flex flex-column">
            <div class="small text-muted mb-1"><?= e($p['cat']) ?> · Réf. <?= e($p['ref']) ?></div>
            <h3 class="h6 fw-bold text-naftal-navy"><?= e($p['nom']) ?></h3>
            <p class="small text-muted flex-grow-1"><?= e($p['description']) ?></p>
            <div class="d-flex justify-content-between align-items-center pt-2 border-top">
              <span class="fw-bold font-monospace text-naftal-navy"><?= fmt_da($p['prix']) ?></span>
              <a href="catalogue.php?q=<?= urlencode($p['ref']) ?>" class="btn btn-sm btn-naftal-navy">Commander</a>
            </div>
          </div>
        </div>
      </div>
    <?php endforeach; ?>
  </div>
</section>

<?php render_footer(); ?>
