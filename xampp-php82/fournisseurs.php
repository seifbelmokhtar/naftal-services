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
    if ($action === 'add') {
        $rCode = val_code((string)($_POST['code'] ?? ''), true, 2, 32, 'Code fournisseur');
        $rNom = val_entity_name((string)($_POST['nom'] ?? ''), true, 'Raison sociale');
        $rCat = val_entity_name((string)($_POST['categorie'] ?? 'Lubrifiants'), true, 'Catégorie');
        $rTel = val_phone_dz((string)($_POST['telephone'] ?? ''), false);
        $rEmail = val_email((string)($_POST['email'] ?? ''), false);
        $rWilaya = val_person_name((string)($_POST['wilaya'] ?? 'Mostaganem'), true, 'Wilaya');

        $dupStmt = $pdo->prepare('SELECT id FROM suppliers WHERE UPPER(code) = UPPER(?) LIMIT 1');
        $dupStmt->execute([(string)($rCode['value'] ?? '')]);
        $codeExists = (bool)$dupStmt->fetchColumn();

        if (!$rCode['ok']) {
            set_flash('danger', (string)$rCode['error']);
        } elseif ($codeExists) {
            set_flash('danger', 'Un fournisseur avec ce code existe déjà.');
        } elseif (!$rNom['ok']) {
            set_flash('danger', (string)$rNom['error']);
        } elseif (!$rCat['ok']) {
            set_flash('danger', (string)$rCat['error']);
        } elseif (!$rTel['ok']) {
            set_flash('danger', (string)$rTel['error']);
        } elseif (!$rEmail['ok']) {
            set_flash('danger', (string)$rEmail['error']);
        } elseif (!$rWilaya['ok']) {
            set_flash('danger', (string)$rWilaya['error']);
        } else {
            $pdo->prepare('INSERT INTO suppliers (id, code, nom, categorie, telephone, email, wilaya, actif) VALUES (?, ?, ?, ?, ?, ?, ?, 1)')
                ->execute([(int)(microtime(true) * 1000), (string)$rCode['value'], (string)$rNom['value'], (string)$rCat['value'], (string)$rTel['value'], (string)$rEmail['value'], (string)$rWilaya['value']]);
            log_audit($pdo, $u, 'Ajout fournisseur', (string)$rCode['value'], "Fournisseur {$rNom['value']} ajouté.");
            set_flash('success', "Fournisseur {$rNom['value']} ajouté.");
        }
    } elseif ($action === 'toggle') {
        $sid = (int)($_POST['supplier_id'] ?? 0);
        $pdo->prepare('UPDATE suppliers SET actif = 1 - actif WHERE id = ?')->execute([$sid]);
        log_audit($pdo, $u, 'Statut fournisseur', "FRN-#{$sid}", 'Statut modifié.');
        set_flash('info', 'Statut du fournisseur mis à jour.');
    }
    header('Location: fournisseurs.php');
    exit;
}

$suppliers = $pdo->query('SELECT * FROM suppliers ORDER BY id ASC')->fetchAll();

require_once __DIR__ . '/includes/layout.php';
render_header('Gestion des fournisseurs', 'fournisseurs');
?>

<h1 class="h2 fw-bold text-naftal-navy mb-4">Gestion des fournisseurs (<?= count($suppliers) ?>)</h1>

<form method="post" class="card p-4 mb-4 shadow-sm" data-smart-form novalidate>
  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
  <input type="hidden" name="action" value="add">
  <h2 class="h6 fw-bold text-naftal-navy mb-3">+ Nouveau fournisseur</h2>
  <div class="row g-2 align-items-start">
    <div class="col-6 col-md-2"><input type="text" name="code" class="form-control font-monospace" placeholder="Code FRN-*" required data-validate="supplierCode" data-label="Code"></div>
    <div class="col-12 col-md-3"><input type="text" name="nom" class="form-control" placeholder="Raison sociale *" required data-validate="entityName" data-label="Raison sociale"></div>
    <div class="col-6 col-md-2"><input type="text" name="categorie" class="form-control" placeholder="Catégorie *" value="Lubrifiants" required data-validate="entityName" data-label="Catégorie"></div>
    <div class="col-6 col-md-2"><input type="tel" name="telephone" class="form-control font-monospace" placeholder="045 21 44 80" data-validate="phone" data-label="Téléphone"></div>
    <div class="col-6 col-md-3"><input type="email" name="email" class="form-control" placeholder="contact@fournisseur.dz" data-validate="email" data-label="E-mail"></div>
    <div class="col-6 col-md-2"><input type="text" name="wilaya" class="form-control" placeholder="Wilaya" value="Mostaganem" required data-validate="personName" data-label="Wilaya"></div>
    <div class="col-12 col-md-2"><button type="submit" class="btn btn-naftal-gold w-100 fw-semibold">+ Ajouter</button></div>
  </div>
</form>

<div class="card shadow-sm">
  <div class="table-responsive">
    <table class="table table-hover align-middle mb-0">
      <thead class="table-light">
        <tr>
          <th>Code</th>
          <th>Fournisseur</th>
          <th>Catégorie</th>
          <th>Contact</th>
          <th>Wilaya</th>
          <th>Statut</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($suppliers as $s): ?>
          <tr>
            <td class="font-monospace fw-bold text-naftal-navy"><?= e($s['code']) ?></td>
            <td class="fw-semibold"><?= e($s['nom']) ?></td>
            <td class="small"><?= e($s['categorie']) ?></td>
            <td class="small"><?= e($s['telephone']) ?><br><span class="text-muted"><?= e($s['email']) ?></span></td>
            <td class="small"><?= e($s['wilaya']) ?></td>
            <td><span class="badge <?= (int)$s['actif'] === 1 ? 'text-bg-success' : 'text-bg-secondary' ?>"><?= (int)$s['actif'] === 1 ? 'Actif' : 'Suspendu' ?></span></td>
            <td class="text-end">
              <form method="post">
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                <input type="hidden" name="action" value="toggle">
                <input type="hidden" name="supplier_id" value="<?= (int)$s['id'] ?>">
                <button type="submit" class="btn btn-sm btn-outline-primary"><?= (int)$s['actif'] === 1 ? 'Suspendre' : 'Activer' ?></button>
              </form>
            </td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>

<?php render_footer(); ?>
