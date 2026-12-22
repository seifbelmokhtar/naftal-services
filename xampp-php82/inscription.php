<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$pdo = getDbConnection();
ensure_security_columns($pdo);
$error = null;
$formVals = [
    'code' => '',
    'profil_type' => 'Client PVA',
    'name' => '',
    'email' => '',
    'tel' => '',
    'adresse' => '',
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $codeRaw = (string)($_POST['code'] ?? '');
    $profilType = val_clean($_POST['profil_type'] ?? 'Client PVA', 60);
    $nameRaw = (string)($_POST['name'] ?? '');
    $emailRaw = (string)($_POST['email'] ?? '');
    $telRaw = (string)($_POST['tel'] ?? '');
    $adrRaw = (string)($_POST['adresse'] ?? '');
    $password = (string)($_POST['password'] ?? '');
    $confirmPwd = (string)($_POST['confirm_password'] ?? '');

    $formVals = [
        'code' => strtoupper(trim($codeRaw)),
        'profil_type' => $profilType,
        'name' => val_clean($nameRaw, 160),
        'email' => strtolower(trim($emailRaw)),
        'tel' => val_clean($telRaw, 40),
        'adresse' => val_clean($adrRaw, 255),
    ];

    $allowedProfils = ['Client PVA', 'Client GL', 'Client GD', 'Station S/S GD'];
    if (!in_array($profilType, $allowedProfils, true)) {
        $profilType = 'Client PVA';
    }

    $rCode = $formVals['code'] === '' ? ['ok' => true, 'value' => 'CLT-' . substr((string)time(), -4), 'error' => null] : val_code($codeRaw, false, 2, 32, 'Code client');
    $rName = val_entity_name($nameRaw, true, 'Nom / Raison sociale');
    $rEmail = val_email($emailRaw, true);
    $rTel = val_phone_dz($telRaw, true);
    $rAdr = val_address($adrRaw, false, 4, 255);
    $rPwd = val_password_strong($password);

    if (!$rCode['ok']) {
        $error = $rCode['error'];
    } elseif (!$rName['ok']) {
        $error = $rName['error'];
    } elseif (!$rEmail['ok']) {
        $error = $rEmail['error'];
    } elseif (!$rTel['ok']) {
        $error = $rTel['error'];
    } elseif (!$rAdr['ok']) {
        $error = $rAdr['error'];
    } elseif (!$rPwd['ok']) {
        $error = $rPwd['error'];
    } elseif ($confirmPwd !== $password) {
        $error = 'Les deux mots de passe ne correspondent pas.';
    } else {
        $code = (string)$rCode['value'];
        $stmtChk = $pdo->prepare('SELECT id FROM users WHERE LOWER(code) = LOWER(?) OR LOWER(email) = LOWER(?)');
        $stmtChk->execute([$code, (string)$rEmail['value']]);
        if ($stmtChk->fetch()) {
            $error = 'Un compte existe déjà avec ce code ou cet e-mail.';
        } else {
            $role = 'Client';
            $hashed = password_hash($password, PASSWORD_BCRYPT);
            $id = (int)(microtime(true) * 1000);
            $annexe = 'Annexe commerciale — Mostaganem (CDS 2278)';
            $stmtIns = $pdo->prepare('INSERT INTO users (id, code, name, email, tel, password_hash, password_plain_demo, role, profil_type, annexe, adresse, actif) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)');
            $stmtIns->execute([$id, $code, (string)$rName['value'], (string)$rEmail['value'], (string)$rTel['value'], $hashed, '', $role, $profilType, $annexe, (string)$rAdr['value']]);

            $stmtGet = $pdo->prepare('SELECT * FROM users WHERE id = ?');
            $stmtGet->execute([$id]);
            $newUser = $stmtGet->fetch();
            if ($newUser) {
                login_session_user($newUser);
            }
            log_audit($pdo, $newUser ?: null, 'Inscription compte', $code, "Nouveau compte {$profilType} créé.");
            set_flash('success', "Compte {$code} créé et connecté.");
            header('Location: catalogue.php');
            exit;
        }
    }
}

require_once __DIR__ . '/includes/layout.php';
render_header('Inscription', 'inscription');
?>

<div class="row justify-content-center">
  <div class="col-lg-6">
    <div class="card shadow-sm p-4">
      <h1 class="h3 fw-bold text-naftal-navy mb-3">Créer un compte NAFTAL SERVICE</h1>
      <?php if ($error): ?>
        <div class="alert alert-danger small"><?= e($error) ?></div>
      <?php endif; ?>
      <form method="post" class="row g-3" data-smart-form novalidate>
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
        <div class="col-md-6">
          <label class="form-label small fw-semibold">Code client (optionnel)</label>
          <input type="text" name="code" value="<?= e($formVals['code']) ?>" class="form-control font-monospace" data-validate="accountCode" data-label="Code client" placeholder="Ex. N8810">
        </div>
        <div class="col-md-6">
          <label class="form-label small fw-semibold">Type de profil</label>
          <select name="profil_type" class="form-select" data-name-target="#insc-name">
            <?php foreach (['Client PVA', 'Client GL', 'Client GD', 'Station S/S GD'] as $pt): ?>
              <option value="<?= e($pt) ?>" <?= $formVals['profil_type'] === $pt ? 'selected' : '' ?>><?= e($pt) ?></option>
            <?php endforeach; ?>
          </select>
        </div>
        <div class="col-12">
          <label class="form-label small fw-semibold">Nom / Raison sociale *</label>
          <input type="text" id="insc-name" name="name" value="<?= e($formVals['name']) ?>" class="form-control" required data-validate="entityName" data-label="Nom / Raison sociale" placeholder="Ex. Karim Benali ou Station R2736">
        </div>
        <div class="col-md-6">
          <label class="form-label small fw-semibold">E-mail *</label>
          <input type="email" name="email" value="<?= e($formVals['email']) ?>" class="form-control" required data-validate="email" data-label="E-mail" placeholder="nom@domaine.dz">
        </div>
        <div class="col-md-6">
          <label class="form-label small fw-semibold">Téléphone (Algérie 10 chiffres) *</label>
          <input type="tel" name="tel" value="<?= e($formVals['tel']) ?>" class="form-control font-monospace" required data-validate="phone" data-label="Téléphone" data-valid-hint="Numéro algérien valide" placeholder="0550 88 12 00">
        </div>
        <div class="col-12">
          <label class="form-label small fw-semibold">Adresse</label>
          <input type="text" name="adresse" value="<?= e($formVals['adresse']) ?>" class="form-control" data-validate="address" data-label="Adresse" placeholder="Ex. Route d'Oran, Mostaganem">
        </div>
        <div class="col-md-6">
          <label class="form-label small fw-semibold">Mot de passe (8 car. min.) *</label>
          <input type="password" id="insc-password" name="password" class="form-control" required data-validate="passwordStrong" data-label="Mot de passe" placeholder="Ex. Naftal@2026">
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
        <div class="col-md-6">
          <label class="form-label small fw-semibold">Confirmer le mot de passe *</label>
          <input type="password" name="confirm_password" class="form-control" required data-validate="confirmPassword" data-match-target="#insc-password" data-label="Confirmation" data-valid-hint="Mots de passe identiques" placeholder="Répétez le mot de passe">
        </div>
        <div class="col-12">
          <button type="submit" class="btn btn-naftal-gold w-100 fw-semibold">Créer et ouvrir mon espace</button>
        </div>
      </form>
    </div>
  </div>
</div>

<?php render_footer(); ?>
