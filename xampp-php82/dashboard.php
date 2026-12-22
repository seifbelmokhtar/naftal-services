<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/config/db.php';

$u = require_login();
$pdo = getDbConnection();
ensure_security_columns($pdo);
$roleKey = canonical_role_key($u);
$isDriver = $roleKey === 'livreur';
$isStaff = is_staff_role($u);
$isAdmin = $roleKey === 'directeur_admin';
$isClient = is_client_role($u);

$roleBanner = match ($roleKey) {
    'directeur_admin' => 'Direction & Administration — Supervision globale CDS 2278, audit et comptes.',
    'agent_commercial' => 'Service Commercial — Validation des commandes, stocks, paiements et tournées.',
    'livreur' => 'Espace Chauffeur-Livreur — Tournées assignées et bons de livraison (sans tarification).',
    'client_pva' => 'Point de Vente Agréé (PVA) — Réapprovisionnement lubrifiants, GPL B13, batteries et liquides.',
    'client_gl' => 'Gérance Libre (GL) — Commandes de lot, suivi des livraisons et facturation QR.',
    'client_gd' => 'Gestion Directe (GD) — Approvisionnement réseau et suivi multi-dépôts.',
    'station_ss_gd' => 'Station-Service S/S GD — Carburants, lubrifiants flotte et règlement centralisé.',
    default => $u['profil_type'],
};

$orders = [];
$deliveries = [];
$topProducts = [];
$lowStockCount = 0;
$openClaimsCount = 0;
$pendingAssignCount = 0;
$auditCount = 0;

if ($isDriver) {
    $allDel = $pdo->query('SELECT * FROM deliveries ORDER BY id DESC')->fetchAll();
    $deliveries = array_values(array_filter($allDel, static fn(array $d): bool => driver_matches_delivery($u, $d)));
} else {
    $allOrders = $pdo->query('SELECT * FROM orders ORDER BY id DESC')->fetchAll();
    if ($isClient) {
        $orders = array_values(array_filter($allOrders, static fn(array $o): bool => client_matches_record($u, $o['client_code'] ?? null, $o['client'])));
    } else {
        $orders = $allOrders;
        $lowStockCount = (int)$pdo->query('SELECT COUNT(*) FROM products WHERE stock < 20')->fetchColumn();
        $openClaimsCount = (int)$pdo->query("SELECT COUNT(*) FROM claims WHERE statut != 'traitee'")->fetchColumn();
        $pendingAssignCount = (int)$pdo->query("SELECT COUNT(*) FROM deliveries WHERE statut = 'a_affecter'")->fetchColumn();
        if ($isAdmin) {
            $auditCount = (int)$pdo->query('SELECT COUNT(*) FROM audit_logs')->fetchColumn();
        }
        $topProducts = $pdo->query('SELECT produit_nom, SUM(qty) AS total_qty, SUM(qty * pu) AS total_ca FROM order_items GROUP BY produit_nom ORDER BY total_ca DESC LIMIT 5')->fetchAll();
    }
}

$activeOrders = array_filter($orders, static fn(array $o): bool => $o['statut'] !== 'refusee');
$totalVolume = array_sum(array_map(static fn(array $o): float => (float)$o['total'], $activeOrders));
$pendingCount = count(array_filter($orders, static fn(array $o): bool => $o['statut'] === 'en_attente'));
$deliveredCount = count(array_filter($orders, static fn(array $o): bool => $o['statut'] === 'livree'));

require_once __DIR__ . '/includes/layout.php';
render_header('Tableau de bord', 'dashboard');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
      <h1 class="h2 fw-bold text-naftal-navy mb-0">Bonjour <?= e($u['name']) ?></h1>
      <span class="badge bg-naftal-gold text-dark"><?= e(canonical_role_label($roleKey)) ?></span>
    </div>
    <p class="text-muted small mb-0"><?= e($roleBanner) ?></p>
    <p class="text-muted small mb-0 font-monospace">Code <?= e($u['code']) ?> · <?= e($u['annexe']) ?></p>
  </div>
  <div class="d-flex flex-wrap gap-2">
    <?php if ($isDriver): ?>
      <a href="livraisons.php" class="btn btn-naftal-gold btn-sm fw-semibold">Mes tournées</a>
      <a href="notifications.php" class="btn btn-outline-primary btn-sm">Notifications</a>
      <a href="profil.php" class="btn btn-outline-secondary btn-sm">Mon profil</a>
    <?php else: ?>
      <a href="commandes.php" class="btn btn-outline-primary btn-sm"><?= $isClient ? 'Mes commandes' : 'Commandes' ?></a>
      <a href="paiements.php" class="btn btn-outline-primary btn-sm"><?= $isClient ? 'Mes paiements' : 'Paiements' ?></a>
      <a href="avis.php" class="btn btn-outline-primary btn-sm">Avis</a>
      <a href="reclamations.php" class="btn btn-outline-primary btn-sm">Réclamations</a>
      <a href="notifications.php" class="btn btn-outline-primary btn-sm">Notifications</a>
      <?php if ($isStaff): ?>
        <a href="livraisons.php" class="btn btn-outline-primary btn-sm">Planning Livraisons</a>
        <a href="stocks.php" class="btn btn-outline-primary btn-sm">Stocks CDS 2278</a>
        <a href="rapports.php" class="btn btn-naftal-gold btn-sm fw-semibold">Rapports &amp; Exports</a>
      <?php endif; ?>
      <?php if ($isAdmin): ?>
        <a href="journal.php" class="btn btn-outline-dark btn-sm">Journal d’audit</a>
        <a href="utilisateurs.php" class="btn btn-naftal-navy btn-sm">Utilisateurs</a>
      <?php endif; ?>
    <?php endif; ?>
  </div>
</div>

<?php if ($isDriver): ?>
  <?php
  $inProgressDel = count(array_filter($deliveries, static fn(array $d): bool => $d['statut'] === 'en_cours'));
  $doneDel = count(array_filter($deliveries, static fn(array $d): bool => $d['statut'] === 'livree'));
  $failedDel = count(array_filter($deliveries, static fn(array $d): bool => $d['statut'] === 'echec'));
  ?>
  <div class="row g-3 mb-4">
    <div class="col-6 col-md-3">
      <div class="card p-3 shadow-sm h-100">
        <div class="small text-muted fw-semibold">Tournées assignées</div>
        <div class="fs-2 fw-bold text-naftal-navy"><?= count($deliveries) ?></div>
      </div>
    </div>
    <div class="col-6 col-md-3">
      <div class="card p-3 shadow-sm h-100">
        <div class="small text-muted fw-semibold">En cours</div>
        <div class="fs-2 fw-bold text-primary"><?= $inProgressDel ?></div>
      </div>
    </div>
    <div class="col-6 col-md-3">
      <div class="card p-3 shadow-sm h-100">
        <div class="small text-muted fw-semibold">Livrées</div>
        <div class="fs-2 fw-bold text-success"><?= $doneDel ?></div>
      </div>
    </div>
    <div class="col-6 col-md-3">
      <div class="card p-3 shadow-sm h-100">
        <div class="small text-muted fw-semibold">Échecs signalés</div>
        <div class="fs-2 fw-bold text-danger"><?= $failedDel ?></div>
      </div>
    </div>
  </div>

  <div class="card shadow-sm">
    <div class="card-header bg-white fw-bold text-naftal-navy d-flex justify-content-between align-items-center">
      <span>Mes livraisons assignées</span>
      <a href="livraisons.php" class="small text-decoration-none">Gérer mes tournées</a>
    </div>
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th>Commande</th>
            <th>Client &amp; Adresse</th>
            <th>Date &amp; Créneau</th>
            <th>Statut</th>
            <th>Document</th>
          </tr>
        </thead>
        <tbody>
          <?php if (empty($deliveries)): ?>
            <tr><td colspan="5" class="text-center text-muted py-4">Aucune livraison assignée pour le moment.</td></tr>
          <?php else: ?>
            <?php foreach ($deliveries as $d): ?>
              <tr>
                <td class="font-monospace fw-bold text-naftal-navy"><?= e($d['cmd']) ?></td>
                <td class="small">
                  <div class="fw-semibold"><?= e($d['client']) ?></div>
                  <div class="text-muted"><?= e($d['adresse']) ?> · <?= e($d['tel']) ?></div>
                  <?php if ($d['statut'] === 'echec' && !empty($d['echec_motif'])): ?>
                    <div class="text-danger mt-1">Motif : <?= e($d['echec_motif']) ?></div>
                  <?php endif; ?>
                </td>
                <td class="small font-monospace"><?= e($d['prevue']) ?><br><span class="text-muted"><?= e($d['creneau'] ?? '08:00 - 12:00') ?></span></td>
                <td><?= status_badge_html($d['statut']) ?></td>
                <td><a href="facture.php?id=<?= urlencode($d['cmd']) ?>&mode=bl" class="btn btn-sm btn-outline-primary">Bon de livraison</a></td>
              </tr>
            <?php endforeach; ?>
          <?php endif; ?>
        </tbody>
      </table>
    </div>
  </div>

<?php else: ?>

  <?php if ($lowStockCount > 0 && $isStaff): ?>
    <div class="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div><strong>Alerte stock bas :</strong> <?= $lowStockCount ?> référence(s) sous le seuil de 20 unités au CDS 2278.</div>
      <a href="stocks.php" class="btn btn-sm btn-outline-dark">Gérer les stocks</a>
    </div>
  <?php endif; ?>

  <div class="row g-3 mb-4">
    <div class="col-6 col-md-3">
      <div class="card p-3 shadow-sm h-100">
        <div class="small text-muted fw-semibold"><?= $isClient ? 'Mes commandes' : 'Commandes totales' ?></div>
        <div class="fs-2 fw-bold text-naftal-navy"><?= count($orders) ?></div>
      </div>
    </div>
    <div class="col-6 col-md-3">
      <div class="card p-3 shadow-sm h-100">
        <div class="small text-muted fw-semibold">En attente</div>
        <div class="fs-2 fw-bold text-warning"><?= $pendingCount ?></div>
      </div>
    </div>
    <div class="col-6 col-md-3">
      <div class="card p-3 shadow-sm h-100">
        <div class="small text-muted fw-semibold"><?= $isClient ? 'Livrées' : ($isAdmin ? 'Journal d’audit' : 'À affecter') ?></div>
        <div class="fs-2 fw-bold text-success"><?= $isClient ? $deliveredCount : ($isAdmin ? $auditCount : $pendingAssignCount) ?></div>
      </div>
    </div>
    <div class="col-6 col-md-3">
      <div class="card p-3 shadow-sm h-100">
        <div class="small text-muted fw-semibold"><?= $isClient ? 'Mon volume TTC' : 'Volume financier' ?></div>
        <div class="kpi-amount fw-bold text-naftal-navy mt-2 font-monospace text-break"><?= fmt_da($totalVolume) ?></div>
      </div>
    </div>
  </div>

  <?php if ($isClient): ?>
    <div class="card p-3 mb-4 shadow-sm">
      <h2 class="h6 fw-bold text-naftal-navy mb-2">Raccourcis <?= e(canonical_role_label($roleKey)) ?></h2>
      <div class="d-flex flex-wrap gap-2">
        <a href="catalogue.php" class="btn btn-sm btn-outline-secondary">Catalogue</a>
        <a href="panier.php" class="btn btn-sm btn-outline-secondary">Panier</a>
        <a href="commandes.php" class="btn btn-sm btn-outline-secondary">Mes commandes</a>
        <a href="suivi.php" class="btn btn-sm btn-outline-secondary">Suivi &amp; QR</a>
        <a href="paiements.php" class="btn btn-sm btn-outline-secondary">Mes paiements</a>
        <a href="notifications.php" class="btn btn-sm btn-outline-secondary">Notifications</a>
        <a href="reclamations.php" class="btn btn-sm btn-outline-secondary">Réclamations</a>
        <a href="avis.php" class="btn btn-sm btn-outline-secondary">Avis clients</a>
        <a href="profil.php" class="btn btn-sm btn-outline-secondary">Mon profil</a>
      </div>
    </div>
  <?php elseif ($isStaff): ?>
    <div class="row g-3 mb-4">
      <div class="col-md-4"><div class="card p-3 shadow-sm"><div class="small text-muted">Réclamations ouvertes</div><div class="fs-4 fw-bold text-naftal-navy"><?= $openClaimsCount ?></div></div></div>
      <div class="col-md-4"><div class="card p-3 shadow-sm"><div class="small text-muted">Livraisons à affecter</div><div class="fs-4 fw-bold text-naftal-navy"><?= $pendingAssignCount ?></div></div></div>
      <div class="col-md-4"><div class="card p-3 shadow-sm"><div class="small text-muted">Alertes stock (&lt; 20 u.)</div><div class="fs-4 fw-bold text-danger"><?= $lowStockCount ?></div></div></div>
    </div>
  <?php endif; ?>

  <div class="row g-4">
    <div class="<?= $isStaff ? 'col-lg-8' : 'col-12' ?>">
      <div class="card shadow-sm h-100">
        <div class="card-header bg-white fw-bold text-naftal-navy d-flex justify-content-between align-items-center">
          <span><?= $isClient ? 'Mes commandes récentes' : 'Commandes récentes' ?></span>
          <a href="commandes.php" class="small text-decoration-none">Tout voir</a>
        </div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>N°</th>
                <th>Date</th>
                <th>Client</th>
                <th class="text-end">Total</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <?php if (empty($orders)): ?>
                <tr><td colspan="6" class="text-center text-muted py-4">Aucune commande enregistrée pour votre compte.</td></tr>
              <?php else: ?>
                <?php foreach (array_slice($orders, 0, 8) as $o): ?>
                  <tr>
                    <td class="font-monospace fw-semibold text-naftal-navy"><?= e($o['id']) ?></td>
                    <td class="small"><?= e($o['date_cmd']) ?></td>
                    <td class="small"><?= e($o['client']) ?></td>
                    <td class="text-end font-monospace small"><?= fmt_da($o['total']) ?></td>
                    <td><?= status_badge_html($o['statut']) ?></td>
                    <td class="text-end"><a href="facture.php?id=<?= urlencode($o['id']) ?>" class="btn btn-sm btn-outline-primary">Facture QR</a></td>
                  </tr>
                <?php endforeach; ?>
              <?php endif; ?>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <?php if ($isStaff): ?>
      <div class="col-lg-4">
        <div class="card shadow-sm h-100">
          <div class="card-header bg-white fw-bold text-naftal-navy">Produits les plus demandés</div>
          <ul class="list-group list-group-flush">
            <?php foreach ($topProducts as $tp): ?>
              <li class="list-group-item">
                <div class="d-flex justify-content-between small fw-semibold text-naftal-navy">
                  <span class="text-truncate me-2"><?= e($tp['produit_nom']) ?></span>
                  <span class="font-monospace"><?= (int)$tp['total_qty'] ?> u.</span>
                </div>
                <div class="small text-muted font-monospace"><?= fmt_da($tp['total_ca']) ?></div>
              </li>
            <?php endforeach; ?>
          </ul>
        </div>
      </div>
    <?php endif; ?>
  </div>

<?php endif; ?>

<?php render_footer(); ?>
