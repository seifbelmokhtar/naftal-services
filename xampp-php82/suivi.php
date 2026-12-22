<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$pdo = getDbConnection();
ensure_security_columns($pdo);
$u = current_user();
if ($u !== null && is_driver_role($u)) {
    set_flash('warning', 'Le rôle Livreur accède à ses tournées via Mes livraisons.');
    header('Location: livraisons.php');
    exit;
}

$rawSearch = val_clean($_GET['id'] ?? '', 120);
$searchId = $rawSearch;
if ($rawSearch !== '' && preg_match('/CMD-\d{4}-\d+/i', $rawSearch, $m)) {
    $searchId = strtoupper($m[0]);
}

$orders = [];
if ($searchId !== '') {
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $stmt->execute([$searchId]);
    $fetched = $stmt->fetchAll();
    if ($u !== null && is_client_role($u)) {
        $orders = array_values(array_filter($fetched, static fn(array $o): bool => client_matches_record($u, $o['client_code'] ?? null, $o['client'])));
    } else {
        $orders = $fetched;
    }
} elseif ($u !== null) {
    $all = $pdo->query('SELECT * FROM orders ORDER BY id DESC')->fetchAll();
    if (is_client_role($u)) {
        $orders = array_values(array_filter($all, static fn(array $o): bool => client_matches_record($u, $o['client_code'] ?? null, $o['client'])));
    } else {
        $orders = $all;
    }
}

require_once __DIR__ . '/includes/layout.php';
render_header('Suivi & Vérification QR', 'suivi');
?>

<h1 class="h2 fw-bold text-naftal-navy mb-2">Suivi des commandes &amp; Vérification QR</h1>
<p class="text-muted small mb-4">Saisissez un N° de commande ou collez la chaîne scannée d’un Code QR (ex. <code>NAFTAL|FAC-CMD-2026-0411|CMD-2026-0411|...</code>).</p>

<form method="get" class="card p-3 mb-4 shadow-sm">
  <div class="row g-2">
    <div class="col-12 col-sm">
      <div class="input-group">
        <span class="input-group-text bg-white"><i class="bi bi-qr-code-scan"></i></span>
        <input type="search" name="id" value="<?= e($rawSearch) ?>" class="form-control font-monospace" placeholder="Ex. CMD-2026-0411 ou chaîne QR">
      </div>
    </div>
    <div class="col-12 col-sm-auto d-flex flex-wrap gap-2">
      <button type="submit" class="btn btn-naftal-navy flex-grow-1 flex-sm-grow-0">Rechercher / Vérifier</button>
      <?php if ($rawSearch !== ''): ?>
        <a href="suivi.php" class="btn btn-outline-secondary">Réinitialiser</a>
      <?php endif; ?>
    </div>
  </div>
</form>

<?php if ($u === null && $searchId === ''): ?>
  <div class="card p-5 text-center shadow-sm">
    <p class="mb-3">Saisissez un numéro de commande exact (ex. <code>CMD-2026-0411</code>) pour consulter son statut, ou connectez-vous pour accéder aux détails complets de votre compte.</p>
    <div><a href="connexion.php" class="btn btn-naftal-gold fw-semibold">Connexion client</a></div>
  </div>
<?php elseif (empty($orders)): ?>
  <div class="alert alert-light border">Aucune commande accessible trouvée pour « <?= e($searchId ?: $rawSearch) ?> ».</div>
<?php else: ?>
  <div class="d-flex flex-column gap-3">
    <?php foreach ($orders as $o): ?>
      <div class="card shadow-sm">
        <div class="card-body">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <div>
              <span class="font-monospace fw-bold text-naftal-navy fs-5"><?= e($o['id']) ?></span>
              <span class="ms-2"><?= status_badge_html($o['statut']) ?></span>
              <span class="ms-1"><?= status_badge_html($o['payment_status'] ?? 'en_attente') ?></span>
              <?php if ($u !== null): ?>
                <div class="small text-muted"><?= e($o['client']) ?> · <?= e($o['date_cmd']) ?> · <?= e($o['mode_reception']) ?> · <?= e($o['payment_method'] ?? 'Virement bancaire') ?></div>
              <?php else: ?>
                <div class="small text-muted"><?= e($o['date_cmd']) ?> · <?= e($o['mode_reception']) ?> · Données client masquées (connectez-vous pour voir la facture)</div>
              <?php endif; ?>
            </div>
            <?php if ($u !== null): ?>
              <div class="text-sm-end">
                <div class="fw-bold font-monospace text-naftal-navy"><?= fmt_da($o['total']) ?></div>
                <a href="facture.php?id=<?= urlencode($o['id']) ?>" class="btn btn-sm btn-outline-primary mt-1">Facture QR / BL</a>
              </div>
            <?php else: ?>
              <a href="connexion.php" class="btn btn-sm btn-outline-primary">Se connecter pour le détail</a>
            <?php endif; ?>
          </div>

          <?php if ($u !== null): ?>
            <?php if ($o['statut'] === 'refusee' && !empty($o['motif_refus'])): ?>
              <div class="alert alert-danger py-2 small mb-2">
                <strong>Motif du refus :</strong> <?= e($o['motif_refus']) ?> (Stock restitué)
              </div>
            <?php endif; ?>
            <?php
            $stmtIt = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ?');
            $stmtIt->execute([$o['id']]);
            $items = $stmtIt->fetchAll();
            ?>
            <ul class="list-group list-group-flush small">
              <?php foreach ($items as $it): ?>
                <li class="list-group-item px-0 d-flex justify-content-between">
                  <span><?= e($it['produit_nom']) ?> × <?= (int)$it['qty'] ?></span>
                  <span class="font-monospace"><?= fmt_da((float)$it['pu'] * (int)$it['qty']) ?></span>
                </li>
              <?php endforeach; ?>
            </ul>
          <?php endif; ?>
        </div>
      </div>
    <?php endforeach; ?>
  </div>
<?php endif; ?>

<?php render_footer(); ?>
