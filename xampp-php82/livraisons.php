<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$u = require_role(['Administrateur', 'Employé commercial', 'Livreur']);
$pdo = getDbConnection();
ensure_security_columns($pdo);
$isDriver = is_driver_role($u);
$isStaff = is_staff_role($u);
$viewMode = ($_GET['view'] ?? 'liste') === 'calendrier' ? 'calendrier' : 'liste';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    $did = (int)($_POST['delivery_id'] ?? 0);

    $stmtDelCur = $pdo->prepare('SELECT * FROM deliveries WHERE id = ? LIMIT 1');
    $stmtDelCur->execute([$did]);
    $delRow = $stmtDelCur->fetch();

    if (!$delRow) {
        set_flash('danger', 'Livraison introuvable.');
    } elseif ($action === 'assign' && $isStaff) {
        $driverInput = val_clean($_POST['driver'] ?? '', 120);
        if ($driverInput !== '') {
            $stmtDrv = $pdo->prepare("SELECT code, name FROM users WHERE role = 'Livreur' AND (name = ? OR code = ?) LIMIT 1");
            $stmtDrv->execute([$driverInput, $driverInput]);
            $drvRow = $stmtDrv->fetch();
            $drvName = $drvRow ? (string)$drvRow['name'] : $driverInput;
            $drvCode = $drvRow ? (string)$drvRow['code'] : '';
            $pdo->prepare("UPDATE deliveries SET livreur = ?, livreur_code = ?, statut = 'en_cours', echec_motif = NULL WHERE id = ?")
                ->execute([$drvName, $drvCode, $did]);
            $pdo->prepare("UPDATE orders SET statut = 'en_livraison' WHERE id = ?")->execute([$delRow['cmd']]);
            log_audit($pdo, $u, 'Affectation livreur', (string)$delRow['cmd'], "Livreur {$drvName} ({$drvCode}) affecté.");
            set_flash('success', "Livreur {$drvName} affecté.");
        }
    } elseif ($action === 'schedule' && $isStaff) {
        $rDate = val_date_fr((string)($_POST['prevue'] ?? ''), true);
        $creneau = val_clean($_POST['creneau'] ?? '08:00 - 12:00', 40);
        if (!in_array($creneau, ['08:00 - 12:00', '13:00 - 17:00'], true)) {
            $creneau = '08:00 - 12:00';
        }
        if (!$rDate['ok']) {
            set_flash('danger', (string)$rDate['error']);
        } else {
            $prevue = (string)$rDate['value'];
            $pdo->prepare('UPDATE deliveries SET prevue = ?, creneau = ? WHERE id = ?')->execute([$prevue, $creneau, $did]);
            log_audit($pdo, $u, 'Planification livraison', "LIV-#{$did}", "Date {$prevue} ({$creneau}).");
            set_flash('success', "Livraison planifiée le {$prevue} ({$creneau}).");
        }
    } elseif ($action === 'complete') {
        if ($isDriver && !driver_matches_delivery($u, $delRow)) {
            http_response_code(403);
            set_flash('danger', 'Accès refusé : cette livraison est assignée à un autre livreur.');
        } elseif ($delRow['statut'] !== 'en_cours') {
            set_flash('warning', 'Seule une tournée en cours peut être clôturée.');
        } else {
            $pdo->prepare("UPDATE deliveries SET statut = 'livree', echec_motif = NULL WHERE id = ?")->execute([$did]);
            $cmd = (string)$delRow['cmd'];
            if ($cmd !== '') {
                $pdo->prepare("UPDATE orders SET statut = 'livree', payment_status = 'payee' WHERE id = ?")->execute([$cmd]);
                $pdo->prepare("UPDATE payments SET statut = 'payee' WHERE order_id = ?")->execute([$cmd]);
                log_audit($pdo, $u, 'Livraison clôturée', $cmd, 'Livraison confirmée sur le terrain.');
            }
            set_flash('success', 'Livraison clôturée.');
        }
    } elseif ($action === 'fail') {
        if ($isDriver && !driver_matches_delivery($u, $delRow)) {
            http_response_code(403);
            set_flash('danger', 'Accès refusé : cette livraison est assignée à un autre livreur.');
        } elseif ($delRow['statut'] !== 'en_cours') {
            set_flash('warning', 'Seule une tournée en cours peut être signalée en échec.');
        } else {
            $rMotif = val_required_text((string)($_POST['echec_motif'] ?? ''), 5, 300, "Motif d'échec");
            if (!$rMotif['ok']) {
                set_flash('danger', (string)$rMotif['error']);
            } else {
                $motif = (string)$rMotif['value'];
                $pdo->prepare("UPDATE deliveries SET statut = 'echec', echec_motif = ? WHERE id = ?")->execute([$motif, $did]);
                log_audit($pdo, $u, 'Échec livraison', (string)$delRow['cmd'], "Incident signalé : {$motif}");
                set_flash('warning', "Échec signalé pour {$delRow['cmd']}.");
            }
        }
    }
    header('Location: livraisons.php?view=' . urlencode($viewMode));
    exit;
}

$drivers = $pdo->query("SELECT code, name FROM users WHERE role = 'Livreur' AND actif = 1 ORDER BY name ASC")->fetchAll();
$allDeliveries = $pdo->query('SELECT * FROM deliveries ORDER BY id DESC')->fetchAll();
if ($isDriver) {
    $deliveries = array_values(array_filter($allDeliveries, static fn(array $d): bool => driver_matches_delivery($u, $d)));
} else {
    $deliveries = $allDeliveries;
}

$groupedByDate = [];
foreach ($deliveries as $d) {
    $key = $d['prevue'] ?: 'À planifier';
    $groupedByDate[$key][] = $d;
}

require_once __DIR__ . '/includes/layout.php';
render_header('Livraisons & Planning', 'livraisons');
?>

<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
  <div>
    <h1 class="h2 fw-bold text-naftal-navy mb-0"><?= $isDriver ? 'Mes tournées de livraison' : 'Planification &amp; Livraisons' ?></h1>
    <p class="small text-muted mb-0"><?= $isDriver ? 'Tournées assignées à votre compte uniquement — clôture ou signalement d’échec.' : 'Calendrier des tournées, créneaux horaires et affectation des livreurs.' ?></p>
  </div>
  <div class="btn-group" role="group" aria-label="Mode d'affichage">
    <a href="livraisons.php?view=liste" class="btn btn-sm <?= $viewMode === 'liste' ? 'btn-naftal-navy' : 'btn-outline-primary' ?>">Liste</a>
    <a href="livraisons.php?view=calendrier" class="btn btn-sm <?= $viewMode === 'calendrier' ? 'btn-naftal-navy' : 'btn-outline-primary' ?>">Planning Calendrier</a>
  </div>
</div>

<?php if ($viewMode === 'calendrier'): ?>
  <div class="row g-4">
    <?php if (empty($groupedByDate)): ?>
      <div class="col-12"><div class="alert alert-light border text-center py-4">Aucune livraison planifiée.</div></div>
    <?php endif; ?>
    <?php foreach ($groupedByDate as $dateLabel => $dayItems): ?>
      <div class="col-md-6">
        <div class="card shadow-sm h-100">
          <div class="card-header bg-white d-flex justify-content-between align-items-center fw-bold text-naftal-navy">
            <span><i class="bi bi-calendar-event text-naftal-gold me-2"></i><?= e($dateLabel) ?></span>
            <span class="badge bg-light text-dark border"><?= count($dayItems) ?> tournée(s)</span>
          </div>
          <div class="card-body d-flex flex-column gap-2">
            <?php foreach ($dayItems as $d): ?>
              <div class="p-3 bg-light rounded border">
                <div class="d-flex justify-content-between align-items-center mb-1">
                  <div>
                    <span class="font-monospace fw-bold text-naftal-navy"><?= e($d['cmd']) ?></span>
                    <span class="badge bg-white text-dark border font-monospace ms-1"><?= e($d['creneau'] ?? '08:00 - 12:00') ?></span>
                  </div>
                  <?= status_badge_html($d['statut']) ?>
                </div>
                <div class="small fw-semibold"><?= e($d['client']) ?></div>
                <div class="small text-muted mb-2"><?= e($d['adresse']) ?> · Livreur : <?= e($d['livreur'] ?: 'À affecter') ?></div>
                <?php if ($d['statut'] === 'echec' && !empty($d['echec_motif'])): ?>
                  <div class="alert alert-danger py-1 px-2 small mb-2"><strong>Motif d’échec :</strong> <?= e($d['echec_motif']) ?></div>
                <?php endif; ?>
                <div class="d-flex flex-wrap gap-1 align-items-center">
                  <a href="facture.php?id=<?= urlencode($d['cmd']) ?>&mode=bl" class="btn btn-sm btn-outline-primary">Bon de livraison</a>
                  <?php if ($d['statut'] === 'en_cours'): ?>
                    <form method="post" class="d-inline">
                      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                      <input type="hidden" name="action" value="complete">
                      <input type="hidden" name="delivery_id" value="<?= (int)$d['id'] ?>">
                      <button type="submit" class="btn btn-sm btn-success">Confirmer</button>
                    </form>
                    <form method="post" class="d-inline-flex gap-1 align-items-center" data-smart-form novalidate>
                      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                      <input type="hidden" name="action" value="fail">
                      <input type="hidden" name="delivery_id" value="<?= (int)$d['id'] ?>">
                      <input type="text" name="echec_motif" class="form-control form-control-sm input-motif-compact" placeholder="Motif d'échec *" required data-validate="requiredText" data-minlen="5" data-maxlen="300" data-feedback="compact" data-label="Motif d'échec">
                      <button type="submit" class="btn btn-sm btn-outline-danger">Échec</button>
                    </form>
                  <?php endif; ?>
                </div>
              </div>
            <?php endforeach; ?>
          </div>
        </div>
      </div>
    <?php endforeach; ?>
  </div>
<?php else: ?>
  <div class="card shadow-sm">
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th>Commande</th>
            <th>Client &amp; Adresse</th>
            <th>Date &amp; Créneau</th>
            <th>Livreur</th>
            <th>Statut</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <?php if (empty($deliveries)): ?>
            <tr><td colspan="6" class="text-center text-muted py-4">Aucune livraison trouvée.</td></tr>
          <?php endif; ?>
          <?php foreach ($deliveries as $d): ?>
            <tr>
              <td class="font-monospace fw-bold text-naftal-navy"><?= e($d['cmd']) ?></td>
              <td>
                <div class="fw-semibold small"><?= e($d['client']) ?></div>
                <div class="small text-muted"><?= e($d['adresse']) ?> · <?= e($d['tel']) ?></div>
                <?php if ($d['statut'] === 'echec' && !empty($d['echec_motif'])): ?>
                  <div class="small text-danger mt-1"><strong>Motif :</strong> <?= e($d['echec_motif']) ?></div>
                <?php endif; ?>
              </td>
              <td>
                <?php if ($d['statut'] !== 'livree' && $isStaff): ?>
                  <form method="post" class="d-flex flex-wrap gap-1 align-items-center" data-smart-form novalidate>
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="schedule">
                    <input type="hidden" name="delivery_id" value="<?= (int)$d['id'] ?>">
                    <input type="text" name="prevue" value="<?= e($d['prevue']) ?>" class="form-control form-control-sm font-monospace input-sched-date" placeholder="JJ/MM/AAAA" required data-validate="dateFr" data-feedback="compact" data-label="Date">
                    <select name="creneau" class="form-select form-select-sm input-sched-slot">
                      <option value="08:00 - 12:00" <?= ($d['creneau'] ?? '') === '08:00 - 12:00' ? 'selected' : '' ?>>08:00 - 12:00</option>
                      <option value="13:00 - 17:00" <?= ($d['creneau'] ?? '') === '13:00 - 17:00' ? 'selected' : '' ?>>13:00 - 17:00</option>
                    </select>
                    <button type="submit" class="btn btn-sm btn-outline-secondary">OK</button>
                  </form>
                <?php else: ?>
                  <div class="small font-monospace"><?= e($d['prevue']) ?></div>
                  <div class="small text-muted font-monospace"><?= e($d['creneau'] ?? '08:00 - 12:00') ?></div>
                <?php endif; ?>
              </td>
              <td class="small"><?= e($d['livreur'] ?: 'À affecter') ?></td>
              <td><?= status_badge_html($d['statut']) ?></td>
              <td>
                <div class="d-flex flex-wrap gap-1 align-items-center">
                  <?php if ($d['statut'] === 'a_affecter' && $isStaff): ?>
                    <form method="post" class="d-flex gap-1">
                      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                      <input type="hidden" name="action" value="assign">
                      <input type="hidden" name="delivery_id" value="<?= (int)$d['id'] ?>">
                      <select name="driver" class="form-select form-select-sm">
                        <?php foreach ($drivers as $dr): ?>
                          <option value="<?= e($dr['name']) ?>"><?= e($dr['name']) ?> (<?= e($dr['code']) ?>)</option>
                        <?php endforeach; ?>
                      </select>
                      <button type="submit" class="btn btn-sm btn-naftal-navy">Affecter</button>
                    </form>
                  <?php elseif ($d['statut'] === 'en_cours'): ?>
                    <form method="post">
                      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                      <input type="hidden" name="action" value="complete">
                      <input type="hidden" name="delivery_id" value="<?= (int)$d['id'] ?>">
                      <button type="submit" class="btn btn-sm btn-success">Confirmer livraison</button>
                    </form>
                    <form method="post" class="d-inline-flex gap-1 align-items-center" data-smart-form novalidate>
                      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                      <input type="hidden" name="action" value="fail">
                      <input type="hidden" name="delivery_id" value="<?= (int)$d['id'] ?>">
                      <input type="text" name="echec_motif" class="form-control form-control-sm input-motif-compact" placeholder="Motif d'échec *" required data-validate="requiredText" data-minlen="5" data-maxlen="300" data-feedback="compact" data-label="Motif d'échec">
                      <button type="submit" class="btn btn-sm btn-outline-danger">Signaler échec</button>
                    </form>
                  <?php endif; ?>
                  <a href="facture.php?id=<?= urlencode($d['cmd']) ?>&mode=bl" class="btn btn-sm btn-outline-primary">BL</a>
                </div>
              </td>
            </tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </div>
<?php endif; ?>

<?php render_footer(); ?>
