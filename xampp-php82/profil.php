<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$u = require_login();
$pdo = getDbConnection();
ensure_security_columns($pdo);
$isStaff = is_staff_role($u);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'update_info') {
        $rName = $isStaff ? val_person_name((string)($_POST['name'] ?? ''), true, 'Nom complet') : val_entity_name((string)($_POST['name'] ?? ''), true, 'Nom complet');
        $rEmail = val_email((string)($_POST['email'] ?? ''), true);
        $rTel = val_phone_dz((string)($_POST['tel'] ?? ''), true);
        $rAdr = val_address((string)($_POST['adresse'] ?? ''), false);

        $dupStmt = $pdo->prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND id != ? LIMIT 1');
        $dupStmt->execute([(string)($rEmail['value'] ?? ''), (int)$u['id']]);
        $emailTaken = (bool)$dupStmt->fetchColumn();

        if (!$rName['ok']) {
            set_flash('danger', (string)$rName['error']);
        } elseif (!$rEmail['ok']) {
            set_flash('danger', (string)$rEmail['error']);
        } elseif ($emailTaken) {
            set_flash('danger', 'Cette adresse e-mail est déjà utilisée par un autre compte.');
        } elseif (!$rTel['ok']) {
            set_flash('danger', (string)$rTel['error']);
        } elseif (!$rAdr['ok']) {
            set_flash('danger', (string)$rAdr['error']);
        } else {
            $pdo->prepare('UPDATE users SET name = ?, email = ?, tel = ?, adresse = ? WHERE id = ?')
                ->execute([(string)$rName['value'], (string)$rEmail['value'], (string)$rTel['value'], (string)$rAdr['value'], (int)$u['id']]);
            $_SESSION['user']['name'] = (string)$rName['value'];
            $_SESSION['user']['email'] = (string)$rEmail['value'];
            $_SESSION['user']['tel'] = (string)$rTel['value'];
            $_SESSION['user']['adresse'] = (string)$rAdr['value'];
            log_audit($pdo, $_SESSION['user'], 'Mise à jour profil', $u['code'], 'Coordonnées mises à jour.');
            set_flash('success', 'Profil mis à jour.');
        }
    } elseif ($action === 'change_pwd') {
        $curPwd = (string)($_POST['current_password'] ?? '');
        $newPwd = (string)($_POST['new_password'] ?? '');
        $confirmPwd = (string)($_POST['confirm_password'] ?? '');
        $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([(int)$u['id']]);
        $dbUser = $stmt->fetch();
        $valid = $dbUser ? verify_user_password($pdo, $dbUser, $curPwd) : false;
        $rPwd = val_password_strong($newPwd, 'Nouveau mot de passe');

        if (!$valid) {
            set_flash('danger', 'Mot de passe actuel incorrect.');
        } elseif (!$rPwd['ok']) {
            set_flash('danger', (string)$rPwd['error']);
        } elseif ($confirmPwd !== $newPwd) {
            set_flash('danger', 'Les deux mots de passe ne correspondent pas.');
        } else {
            $hashed = password_hash($newPwd, PASSWORD_BCRYPT);
            $pdo->prepare("UPDATE users SET password_hash = ?, password_plain_demo = '' WHERE id = ?")->execute([$hashed, (int)$u['id']]);
            $_SESSION['user'] = sanitize_session_user($_SESSION['user']);
            log_audit($pdo, $u, 'Changement mot de passe', $u['code'], 'Mot de passe modifié.');
            set_flash('success', 'Mot de passe mis à jour de manière sécurisée.');
        }
    }
    header('Location: profil.php');
    exit;
}

require_once __DIR__ . '/includes/layout.php';
render_header('Mon profil', 'profil');
?>

<h1 class="h2 fw-bold text-naftal-navy mb-4">Mon profil — <?= e($u['code']) ?></h1>

<div class="row g-4">
  <div class="col-lg-6">
    <form method="post" class="card p-4 shadow-sm d-flex flex-column gap-3" data-smart-form novalidate>
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
      <input type="hidden" name="action" value="update_info">
      <h2 class="h5 fw-bold text-naftal-navy mb-1">Informations du compte</h2>
      <div>
        <label class="form-label small fw-semibold">Nom complet *</label>
        <input type="text" name="name" value="<?= e($u['name']) ?>" class="form-control" required data-validate="<?= $isStaff ? 'personName' : 'entityName' ?>" data-label="Nom complet">
      </div>
      <div>
        <label class="form-label small fw-semibold">E-mail *</label>
        <input type="email" name="email" value="<?= e($u['email']) ?>" class="form-control" required data-validate="email" data-label="E-mail">
      </div>
      <div>
        <label class="form-label small fw-semibold">Téléphone (Algérie 10 chiffres) *</label>
        <input type="tel" name="tel" value="<?= e($u['tel']) ?>" class="form-control font-monospace" required data-validate="phone" data-label="Téléphone" data-valid-hint="Numéro algérien valide">
      </div>
      <div>
        <label class="form-label small fw-semibold">Adresse</label>
        <input type="text" name="adresse" value="<?= e($u['adresse'] ?? '') ?>" class="form-control" data-validate="address" data-label="Adresse">
      </div>
      <button type="submit" class="btn btn-naftal-navy fw-semibold">Enregistrer</button>
    </form>
  </div>

  <div class="col-lg-6">
    <form method="post" class="card p-4 shadow-sm d-flex flex-column gap-3" data-smart-form novalidate>
      <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
      <input type="hidden" name="action" value="change_pwd">
      <h2 class="h5 fw-bold text-naftal-navy mb-1">Sécurité &amp; mot de passe</h2>
      <div>
        <label class="form-label small fw-semibold">Mot de passe actuel *</label>
        <input type="password" name="current_password" class="form-control" required data-validate="passwordLogin" data-label="Mot de passe actuel">
      </div>
      <div>
        <label class="form-label small fw-semibold">Nouveau mot de passe (8 car. min.) *</label>
        <input type="password" id="prof-new-pwd" name="new_password" class="form-control" required data-validate="passwordStrong" data-label="Nouveau mot de passe">
        <div class="mt-2 d-none" data-password-strength>
          <div class="d-flex justify-content-between small mb-1">
            <span class="text-muted">Sécurité</span>
            <span data-pwd-label>Faible</span>
          </div>
          <div class="pwd-strength-bars mb-1">
            <div class="pwd-strength-bar"></div>
            <div class="pwd-strength-bar"></div>
            <div class="pwd-strength-bar"></div>
            <div class="pwd-strength-bar"></div>
          </div>
          <div class="pwd-checklist">
            <span data-pwd-check="len">• 8+ caractères</span>
            <span data-pwd-check="mix">• Lettre + Chiffre</span>
            <span data-pwd-check="sym">• Majuscule + Symbole</span>
          </div>
        </div>
      </div>
      <div>
        <label class="form-label small fw-semibold">Confirmer le nouveau mot de passe *</label>
        <input type="password" name="confirm_password" class="form-control" required data-validate="confirmPassword" data-match-target="#prof-new-pwd" data-label="Confirmation" data-valid-hint="Mots de passe identiques">
      </div>
      <button type="submit" class="btn btn-naftal-gold fw-semibold">Mettre à jour le mot de passe</button>
    </form>
  </div>
</div>

<?php render_footer(); ?>
