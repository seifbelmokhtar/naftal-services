<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$u = require_role(['Administrateur']);
$pdo = getDbConnection();
ensure_security_columns($pdo);

$profileRoleMap = [
    'Directeur' => ['role' => 'Administrateur', 'profil_type' => 'Directeur'],
    'Agent Commercial' => ['role' => 'Employé commercial', 'profil_type' => 'Agent Commercial'],
    'Livreur' => ['role' => 'Livreur', 'profil_type' => 'Livreur'],
    'Client PVA' => ['role' => 'Client', 'profil_type' => 'Client PVA'],
    'Client GL' => ['role' => 'Client', 'profil_type' => 'Client GL'],
    'Client GD' => ['role' => 'Client', 'profil_type' => 'Client GD'],
    'Station S/S GD' => ['role' => 'Client', 'profil_type' => 'Station S/S GD'],
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'create_user') {
        $rCode = val_code((string)($_POST['code'] ?? ''), true, 2, 32, 'Code compte');
        $rName = val_entity_name((string)($_POST['name'] ?? ''), true, 'Nom / Raison sociale');
        $rEmail = val_email((string)($_POST['email'] ?? ''), true);
        $rTel = val_phone_dz((string)($_POST['tel'] ?? ''), true);
        $rAdr = val_address((string)($_POST['adresse'] ?? ''), false);
        $rPwd = val_password_strong((string)($_POST['password'] ?? ''), 'Mot de passe');
        $profileChoice = (string)($_POST['profile_choice'] ?? 'Client PVA');
        $mapped = $profileRoleMap[$profileChoice] ?? $profileRoleMap['Client PVA'];
        $annexe = val_clean((string)($_POST['annexe'] ?? 'Annexe commerciale — Mostaganem (CDS 2278)'), 180);

        if (!$rCode['ok']) {
            set_flash('danger', (string)$rCode['error']);
        } elseif (!$rName['ok']) {
            set_flash('danger', (string)$rName['error']);
        } elseif (!$rEmail['ok']) {
            set_flash('danger', (string)$rEmail['error']);
        } elseif (!$rTel['ok']) {
            set_flash('danger', (string)$rTel['error']);
        } elseif (!$rAdr['ok']) {
            set_flash('danger', (string)$rAdr['error']);
        } elseif (!$rPwd['ok']) {
            set_flash('danger', (string)$rPwd['error']);
        } else {
            $dup = $pdo->prepare('SELECT id FROM users WHERE UPPER(code) = UPPER(?) OR LOWER(email) = LOWER(?) LIMIT 1');
            $dup->execute([(string)$rCode['value'], (string)$rEmail['value']]);
            if ($dup->fetchColumn()) {
                set_flash('danger', 'Un compte avec ce code ou cet e-mail existe déjà.');
            } else {
                $hash = password_hash((string)$rPwd['value'], PASSWORD_BCRYPT);
                $newId = (int)(microtime(true) * 1000);
                $pdo->prepare("INSERT INTO users (id, code, name, email, tel, password_plain_demo, password_hash, role, profil_type, annexe, adresse, actif) VALUES (?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, 1)")
                    ->execute([$newId, (string)$rCode['value'], (string)$rName['value'], (string)$rEmail['value'], (string)$rTel['value'], $hash, $mapped['role'], $mapped['profil_type'], $annexe, (string)$rAdr['value']]);
                log_audit($pdo, $u, 'Création utilisateur', (string)$rCode['value'], "Compte {$mapped['profil_type']} ({$mapped['role']}) créé.");
                set_flash('success', "Compte {$rCode['value']} ({$mapped['profil_type']}) créé avec succès.");
            }
        }
    } elseif ($action === 'reset_password') {
        $uid = (int)($_POST['user_id'] ?? 0);
        $rPwd = val_password_strong((string)($_POST['new_password'] ?? ''), 'Nouveau mot de passe');
        if (!$rPwd['ok']) {
            set_flash('danger', (string)$rPwd['error']);
        } else {
            $stmt = $pdo->prepare('SELECT code FROM users WHERE id = ? LIMIT 1');
            $stmt->execute([$uid]);
            $targetCode = (string)$stmt->fetchColumn();
            if ($targetCode !== '') {
                $hash = password_hash((string)$rPwd['value'], PASSWORD_BCRYPT);
                $pdo->prepare("UPDATE users SET password_hash = ?, password_plain_demo = '' WHERE id = ?")->execute([$hash, $uid]);
                log_audit($pdo, $u, 'Réinitialisation mot de passe', $targetCode, 'Mot de passe réinitialisé par l’administrateur.');
                set_flash('success', "Mot de passe réinitialisé pour {$targetCode}.");
            }
        }
    } elseif ($action === 'toggle') {
        $uid = (int)($_POST['user_id'] ?? 0);
        if ($uid === (int)($u['id'] ?? 0)) {
            set_flash('warning', 'Vous ne pouvez pas désactiver votre propre session Administrateur.');
            header('Location: utilisateurs.php');
            exit;
        }
        $stmt = $pdo->prepare('SELECT role, actif FROM users WHERE id = ?');
        $stmt->execute([$uid]);
        $target = $stmt->fetch();
        if ($target) {
            if ($target['role'] === 'Administrateur' && (int)$target['actif'] === 1) {
                $cnt = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'Administrateur' AND actif = 1")->fetchColumn();
                if ($cnt <= 1) {
                    set_flash('warning', 'Impossible de désactiver le dernier administrateur actif.');
                    header('Location: utilisateurs.php');
                    exit;
                }
            }
            $pdo->prepare('UPDATE users SET actif = 1 - actif WHERE id = ?')->execute([$uid]);
            log_audit($pdo, $u, 'Statut utilisateur', "USR-#{$uid}", 'Activation / désactivation du compte.');
            set_flash('success', 'Statut utilisateur modifié.');
        }
    } elseif ($action === 'change_role') {
        $uid = (int)($_POST['user_id'] ?? 0);
        $profileChoice = trim((string)($_POST['profile_choice'] ?? ''));
        if (isset($profileRoleMap[$profileChoice])) {
            if ($uid === (int)($u['id'] ?? 0) && $profileRoleMap[$profileChoice]['role'] !== 'Administrateur') {
                set_flash('warning', 'Vous ne pouvez pas rétrograder votre propre compte connecté.');
                header('Location: utilisateurs.php');
                exit;
            }
            $stmt = $pdo->prepare('SELECT code, role, actif, profil_type FROM users WHERE id = ?');
            $stmt->execute([$uid]);
            $target = $stmt->fetch();
            if ($target) {
                $newRole = $profileRoleMap[$profileChoice]['role'];
                $newProfil = $profileRoleMap[$profileChoice]['profil_type'];
                if ($target['role'] === 'Administrateur' && $newRole !== 'Administrateur') {
                    $cnt = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'Administrateur' AND actif = 1")->fetchColumn();
                    if ($cnt <= 1) {
                        set_flash('warning', 'Au moins un compte Administrateur doit rester actif.');
                        header('Location: utilisateurs.php');
                        exit;
                    }
                }
                $pdo->prepare('UPDATE users SET role = ?, profil_type = ? WHERE id = ?')->execute([$newRole, $newProfil, $uid]);
                log_audit($pdo, $u, 'Modification rôle', (string)$target['code'], "Profil changé vers {$newProfil} ({$newRole}).");
                set_flash('success', 'Rôle et profil utilisateur mis à jour.');
            }
        }
    }
    header('Location: utilisateurs.php');
    exit;
}

$users = $pdo->query('SELECT id, code, code_secondary, name, email, tel, role, profil_type, annexe, adresse, actif FROM users ORDER BY id ASC')->fetchAll();

require_once __DIR__ . '/includes/layout.php';
render_header('Utilisateurs', 'utilisateurs');
?>

<h1 class="h2 fw-bold text-naftal-navy mb-3">Comptes &amp; Utilisateurs MySQL (<?= count($users) ?>)</h1>

<form method="post" class="card p-4 mb-3 shadow-sm" data-smart-form novalidate>
  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
  <input type="hidden" name="action" value="create_user">
  <h2 class="h6 fw-bold text-naftal-navy mb-3">+ Créer un utilisateur (7 profils canoniques)</h2>
  <div class="row g-2 align-items-start">
    <div class="col-6 col-md-2">
      <input type="text" name="code" class="form-control font-monospace" placeholder="Code ex. PVA-99" required data-validate="code" data-label="Code compte">
    </div>
    <div class="col-6 col-md-2">
      <select name="profile_choice" class="form-select">
        <?php foreach (array_keys($profileRoleMap) as $pOpt): ?>
          <option value="<?= e($pOpt) ?>"><?= e($pOpt) ?></option>
        <?php endforeach; ?>
      </select>
    </div>
    <div class="col-12 col-md-3">
      <input type="text" name="name" class="form-control" placeholder="Nom / Raison sociale *" required data-validate="entityName" data-label="Nom / Raison sociale">
    </div>
    <div class="col-6 col-md-2">
      <input type="email" name="email" class="form-control" placeholder="E-mail *" required data-validate="email" data-label="E-mail">
    </div>
    <div class="col-6 col-md-3">
      <input type="tel" name="tel" class="form-control font-monospace" placeholder="0550 00 00 00 *" required data-validate="phone" data-label="Téléphone">
    </div>
    <div class="col-12 col-md-4">
      <input type="text" name="adresse" class="form-control" placeholder="Adresse / Station" data-validate="address" data-label="Adresse">
    </div>
    <div class="col-12 col-md-4">
      <input type="text" name="annexe" class="form-control" value="Annexe commerciale — Mostaganem (CDS 2278)">
    </div>
    <div class="col-8 col-md-2">
      <input type="password" name="password" class="form-control" placeholder="Mot de passe *" required data-validate="passwordStrong" data-label="Mot de passe">
    </div>
    <div class="col-4 col-md-2">
      <button type="submit" class="btn btn-naftal-gold w-100 fw-semibold">+ Créer</button>
    </div>
  </div>
</form>

<div class="card p-3 mb-3 shadow-sm">
  <input type="search" class="form-control" placeholder="Filtrer par code, nom, profil ou e-mail..." data-filter-target=".usr-row">
</div>

<div class="card shadow-sm">
  <div class="table-responsive table-scroll-cap">
    <table class="table table-hover table-sm align-middle mb-0">
      <thead class="table-light sticky-top">
        <tr>
          <th>Code</th>
          <th>Profil / Rôle</th>
          <th>Nom</th>
          <th>E-mail</th>
          <th>Statut</th>
          <th>Actions sécurité</th>
        </tr>
      </thead>
      <tbody>
        <?php foreach ($users as $usr): ?>
          <?php $curKey = canonical_role_label($usr); ?>
          <tr class="usr-row" data-search="<?= e($usr['code'] . ' ' . $usr['name'] . ' ' . $usr['email'] . ' ' . $usr['profil_type'] . ' ' . $usr['role']) ?>">
            <td class="font-monospace fw-bold text-naftal-navy small"><?= e($usr['code']) ?></td>
            <td class="small">
              <form method="post" class="d-inline">
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                <input type="hidden" name="action" value="change_role">
                <input type="hidden" name="user_id" value="<?= (int)$usr['id'] ?>">
                <select name="profile_choice" onchange="this.form.submit()" class="form-select form-select-sm py-0" aria-label="Profil de <?= e($usr['code']) ?>">
                  <?php foreach (array_keys($profileRoleMap) as $pOpt): ?>
                    <option value="<?= e($pOpt) ?>" <?= ($usr['profil_type'] === $pOpt || ($pOpt === 'Directeur' && $usr['role'] === 'Administrateur')) ? 'selected' : '' ?>><?= e($pOpt) ?></option>
                  <?php endforeach; ?>
                </select>
              </form>
            </td>
            <td class="small fw-semibold"><?= e($usr['name']) ?></td>
            <td class="small"><?= e($usr['email']) ?></td>
            <td>
              <span class="badge <?= (int)$usr['actif'] === 1 ? 'text-bg-success' : 'text-bg-secondary' ?>">
                <?= (int)$usr['actif'] === 1 ? 'Actif' : 'Désactivé' ?>
              </span>
            </td>
            <td class="text-end">
              <div class="d-flex flex-wrap justify-content-end gap-1">
                <form method="post" class="d-flex gap-1">
                  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                  <input type="hidden" name="action" value="reset_password">
                  <input type="hidden" name="user_id" value="<?= (int)$usr['id'] ?>">
                  <input type="password" name="new_password" class="form-control form-control-sm py-0" style="width: 135px" placeholder="Nouveau MDP" minlength="8" required>
                  <button type="submit" class="btn btn-sm btn-outline-primary py-0">MDP</button>
                </form>
                <form method="post">
                  <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                  <input type="hidden" name="action" value="toggle">
                  <input type="hidden" name="user_id" value="<?= (int)$usr['id'] ?>">
                  <button type="submit" class="btn btn-sm btn-outline-secondary py-0"><?= (int)$usr['actif'] === 1 ? 'Désactiver' : 'Activer' ?></button>
                </form>
              </div>
            </td>
          </tr>
        <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>

<?php render_footer(); ?>
