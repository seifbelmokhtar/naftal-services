<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$u = require_role(['Administrateur', 'Employé commercial', 'Client']);
$pdo = getDbConnection();
ensure_security_columns($pdo);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'create') {
        $rSujet = val_required_text((string)($_POST['sujet'] ?? ''), 3, 200, 'Objet');
        $rCmd = val_code((string)($_POST['cmd'] ?? ''), false, 3, 40, 'N° Commande');
        $rDesc = val_required_text((string)($_POST['desc'] ?? ''), 5, 1000, 'Description');
        $clLabel = $u['name'] . ' (' . $u['code'] . ')';
        if (!$rSujet['ok']) {
            set_flash('danger', (string)$rSujet['error']);
        } elseif (!$rCmd['ok']) {
            set_flash('danger', (string)$rCmd['error']);
        } elseif (!$rDesc['ok']) {
            set_flash('danger', (string)$rDesc['error']);
        } else {
            $cmdVal = $rCmd['value'] !== '' ? (string)$rCmd['value'] : 'Général';
            $pdo->prepare('INSERT INTO claims (id, sujet, client, client_code, date_rec, cmd, statut, description, reponse) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([(int)(microtime(true) * 1000), (string)$rSujet['value'], $clLabel, (string)$u['code'], date('d/m/Y H:i'), $cmdVal, 'en_cours', (string)$rDesc['value'], '']);
            log_audit($pdo, $u, 'Réclamation ouverte', $cmdVal, (string)$rSujet['value']);
            set_flash('success', 'Réclamation enregistrée.');
        }
    } elseif ($action === 'reply' && is_staff_role($u)) {
        $cid = (int)($_POST['claim_id'] ?? 0);
        $rRep = val_required_text((string)($_POST['reponse'] ?? ''), 3, 1000, 'Réponse');
        if (!$rRep['ok']) {
            set_flash('danger', (string)$rRep['error']);
        } else {
            $rep = (string)$rRep['value'];
            $pdo->prepare("UPDATE claims SET reponse = ?, statut = 'traitee' WHERE id = ?")->execute([$rep, $cid]);
            log_audit($pdo, $u, 'Réponse réclamation', "REC-#{$cid}", $rep);
            set_flash('success', 'Réponse envoyée.');
        }
    }
    header('Location: reclamations.php');
    exit;
}

$allClaims = $pdo->query('SELECT * FROM claims ORDER BY id DESC')->fetchAll();
if (is_client_role($u)) {
    $claims = array_values(array_filter($allClaims, static fn(array $c): bool => client_matches_record($u, $c['client_code'] ?? null, $c['client'])));
} else {
    $claims = $allClaims;
}

require_once __DIR__ . '/includes/layout.php';
render_header('Réclamations', 'reclamations');
?>

<h1 class="h2 fw-bold text-naftal-navy mb-4">Réclamations clients</h1>

<form method="post" class="card p-4 mb-4 shadow-sm" data-smart-form novalidate>
  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
  <input type="hidden" name="action" value="create">
  <h2 class="h6 fw-bold text-naftal-navy mb-3">+ Nouvelle réclamation</h2>
  <div class="row g-2 align-items-start">
    <div class="col-12 col-md-4"><input type="text" name="sujet" class="form-control" placeholder="Objet *" required data-validate="requiredText" data-minlen="3" data-maxlen="200" data-label="Objet"></div>
    <div class="col-12 col-md-3"><input type="text" name="cmd" class="form-control font-monospace" placeholder="N° Commande (ex. CMD-2026-0411)" data-validate="accountCode" data-minlen="3" data-maxlen="40" data-label="N° Commande"></div>
    <div class="col-12 col-md-3"><input type="text" name="desc" class="form-control" placeholder="Description *" required data-validate="requiredText" data-minlen="5" data-maxlen="1000" data-label="Description"></div>
    <div class="col-12 col-md-2"><button type="submit" class="btn btn-naftal-gold w-100 fw-semibold">Envoyer</button></div>
  </div>
</form>

<div class="d-flex flex-column gap-3">
  <?php foreach ($claims as $c): ?>
    <div class="card p-4 shadow-sm">
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div>
          <h3 class="h6 fw-bold text-naftal-navy mb-1"><?= e($c['sujet']) ?></h3>
          <div class="small text-muted"><?= e($c['client']) ?> · <?= e($c['date_rec']) ?> · <?= e($c['cmd']) ?></div>
        </div>
        <?= status_badge_html($c['statut']) ?>
      </div>
      <p class="mt-2 mb-2 small"><?= e($c['description']) ?></p>
      <?php if (!empty($c['reponse'])): ?>
        <div class="alert alert-light border mb-0 small"><strong>Réponse :</strong> <?= e($c['reponse']) ?></div>
      <?php elseif (in_array($u['role'], ['Administrateur', 'Employé commercial'], true)): ?>
        <form method="post" class="d-flex flex-column flex-sm-row gap-2 pt-2 border-top align-items-start" data-smart-form novalidate>
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="reply">
          <input type="hidden" name="claim_id" value="<?= (int)$c['id'] ?>">
          <div class="flex-grow-1 w-100">
            <input type="text" name="reponse" class="form-control form-control-sm" placeholder="Saisir la réponse..." required data-validate="requiredText" data-minlen="3" data-maxlen="1000" data-label="Réponse">
          </div>
          <button type="submit" class="btn btn-sm btn-naftal-navy text-nowrap">Répondre</button>
        </form>
      <?php endif; ?>
    </div>
  <?php endforeach; ?>
</div>

<?php render_footer(); ?>
