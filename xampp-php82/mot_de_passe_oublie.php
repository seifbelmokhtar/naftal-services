<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$pdo = getDbConnection();
ensure_security_columns($pdo);
$error = null;
$step = 'lookup';
$devOtpEcho = '';
$devOtpEnabled = getenv('NAFTAL_DEV_OTP_ECHO') === '1';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    $identifier = val_clean($_POST['identifier'] ?? '', 160);

    if ($action === 'lookup') {
        $waitSec = check_rate_limit('reset_otp_req', 5, 300);
        if ($waitSec !== null) {
            $error = "Trop de demandes de réinitialisation. Réessayez dans {$waitSec} secondes.";
        } elseif (strlen($identifier) < 3) {
            $error = 'Saisissez un code compte (ex. N7619) ou un e-mail valide.';
        } else {
            record_rate_failure('reset_otp_req', 300);
            $stmt = $pdo->prepare('SELECT id, code, name, email FROM users WHERE (LOWER(code) = LOWER(?) OR LOWER(email) = LOWER(?) OR LOWER(code_secondary) = LOWER(?)) AND actif = 1 LIMIT 1');
            $stmt->execute([$identifier, $identifier, $identifier]);
            $foundUser = $stmt->fetch();

            $otpCode = $foundUser ? (string)random_int(100000, 999999) : bin2hex(random_bytes(8));
            $_SESSION['reset_otp'] = [
                'user_id' => $foundUser ? (int)$foundUser['id'] : 0,
                'code_hash' => hash('sha256', $otpCode),
                'ident' => $foundUser ? (string)$foundUser['code'] : $identifier,
                'expires_at' => time() + 600,
                'attempts' => 0,
            ];
            if ($foundUser && $devOtpEnabled) {
                $devOtpEcho = $otpCode;
            }
            $step = 'reset';
        }
    } elseif ($action === 'reset') {
        $sessionOtp = $_SESSION['reset_otp'] ?? null;
        $otpInput = trim((string)($_POST['otp_input'] ?? ''));
        $newPass = (string)($_POST['new_password'] ?? '');
        $confirmPass = (string)($_POST['confirm_password'] ?? '');
        $rOtp = val_otp($otpInput);
        $rPwd = val_password_strong($newPass, 'Nouveau mot de passe');

        if (!is_array($sessionOtp) || time() > (int)($sessionOtp['expires_at'] ?? 0)) {
            unset($_SESSION['reset_otp']);
            $error = 'Le code OTP a expiré (validité 10 min). Veuillez redemander un code.';
            $step = 'lookup';
        } elseif ((int)($sessionOtp['attempts'] ?? 0) >= 5) {
            unset($_SESSION['reset_otp']);
            $error = 'Nombre maximal de tentatives OTP atteint. Demandez un nouveau code.';
            $step = 'lookup';
        } elseif (
            !$rOtp['ok']
            || (int)($sessionOtp['user_id'] ?? 0) <= 0
            || !hash_equals((string)($sessionOtp['code_hash'] ?? ''), hash('sha256', (string)$rOtp['value']))
        ) {
            $_SESSION['reset_otp']['attempts'] = (int)($sessionOtp['attempts'] ?? 0) + 1;
            $error = $rOtp['ok'] ? 'Code OTP invalide. Vérifiez le code reçu.' : $rOtp['error'];
            $step = 'reset';
        } elseif (!$rPwd['ok']) {
            $error = $rPwd['error'];
            $step = 'reset';
        } elseif ($confirmPass !== $newPass) {
            $error = 'Les deux mots de passe ne correspondent pas.';
            $step = 'reset';
        } else {
            $hashed = password_hash($newPass, PASSWORD_BCRYPT);
            $pdo->prepare('UPDATE users SET password_hash = ?, password_plain_demo = ? WHERE id = ?')
                ->execute([$hashed, '', (int)$sessionOtp['user_id']]);
            log_audit($pdo, ['name' => (string)$sessionOtp['ident'], 'code' => (string)$sessionOtp['ident'], 'role' => 'Compte'], 'Réinitialisation mot de passe', (string)$sessionOtp['ident'], 'Mot de passe réinitialisé par OTP.');
            unset($_SESSION['reset_otp']);
            reset_rate_limit('reset_otp_req');
            if (session_status() === PHP_SESSION_ACTIVE) {
                session_regenerate_id(true);
            }
            set_flash('success', 'Mot de passe réinitialisé avec succès. Connectez-vous maintenant.');
            header('Location: connexion.php');
            exit;
        }
    }
}

require_once __DIR__ . '/includes/layout.php';
render_header('Mot de passe oublié', 'connexion');
?>

<div class="row justify-content-center">
  <div class="col-lg-5">
    <div class="card shadow-sm p-4">
      <h1 class="h4 fw-bold text-naftal-navy mb-2">Réinitialisation du mot de passe</h1>
      <p class="small text-muted mb-3">Saisissez votre code client (<code>Cod_clt</code>) ou votre e-mail pour recevoir un code de vérification OTP.</p>

      <?php if ($error): ?>
        <div class="alert alert-danger small"><?= e($error) ?></div>
      <?php endif; ?>

      <?php if ($step === 'lookup'): ?>
        <form method="post" class="d-flex flex-column gap-3" data-smart-form novalidate>
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="lookup">
          <div>
            <label class="form-label small fw-semibold">Code compte ou E-mail *</label>
            <input type="text" name="identifier" class="form-control font-monospace" required data-validate="identifier" data-label="Identifiant" placeholder="Ex. N7619 ou k.benali@naftal-service.dz">
          </div>
          <button type="submit" class="btn btn-naftal-gold fw-semibold">Envoyer le code OTP</button>
        </form>
      <?php else: ?>
        <div class="alert alert-info small">
          Si un compte actif correspond à cet identifiant, un code OTP valide 10 minutes a été généré.
          <?php if ($devOtpEcho !== ''): ?>
            <div class="mt-2 font-monospace">Mode développement (<code>NAFTAL_DEV_OTP_ECHO=1</code>) : <strong><?= e($devOtpEcho) ?></strong></div>
          <?php endif; ?>
        </div>
        <form method="post" class="d-flex flex-column gap-3" data-smart-form novalidate>
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
          <input type="hidden" name="action" value="reset">
          <div>
            <label class="form-label small fw-semibold">Code OTP (6 chiffres) *</label>
            <input type="text" name="otp_input" class="form-control font-monospace" required data-validate="otp" data-label="Code OTP" placeholder="123456">
          </div>
          <div>
            <label class="form-label small fw-semibold">Nouveau mot de passe (8 car. min.) *</label>
            <input type="password" id="reset-new-pwd" name="new_password" class="form-control" required data-validate="passwordStrong" data-label="Nouveau mot de passe" placeholder="Ex. Naftal@2026">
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
            <input type="password" name="confirm_password" class="form-control" required data-validate="confirmPassword" data-match-target="#reset-new-pwd" data-label="Confirmation" data-valid-hint="Mots de passe identiques" placeholder="Répétez le mot de passe">
          </div>
          <button type="submit" class="btn btn-naftal-navy fw-semibold">Valider le nouveau mot de passe</button>
        </form>
      <?php endif; ?>

      <hr>
      <div class="text-center small">
        <a href="connexion.php" class="text-decoration-none fw-semibold text-naftal-navy">← Retour à la connexion</a>
      </div>
    </div>
  </div>
</div>

<?php render_footer(); ?>
