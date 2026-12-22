<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';
require_once __DIR__ . '/includes/validator.php';
require_once __DIR__ . '/config/db.php';

$pdo = getDbConnection();
ensure_security_columns($pdo);
$error = null;
$identVal = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $ident = val_clean($_POST['identifier'] ?? '', 160);
    $identVal = $ident;
    $pass = (string)($_POST['password'] ?? '');
    $bucket = 'login:' . strtolower($ident !== '' ? $ident : 'anon');
    $waitSec = check_rate_limit($bucket, 5, 300);

    if ($waitSec !== null) {
        $error = "Trop de tentatives échouées. Réessayez dans {$waitSec} secondes.";
    } elseif ($ident === '' || strlen($ident) < 2) {
        $error = 'Saisissez un code compte (ex. N7619) ou une adresse e-mail valide.';
    } elseif (str_contains($ident, '@') && !val_email($ident)['ok']) {
        $error = 'Format e-mail invalide.';
    } elseif (strlen($pass) < 4) {
        $error = 'Mot de passe requis (4 caractères minimum).';
    } else {
        $stmt = $pdo->prepare('SELECT * FROM users WHERE LOWER(code) = LOWER(?) OR LOWER(email) = LOWER(?) OR LOWER(code_secondary) = LOWER(?) LIMIT 1');
        $stmt->execute([$ident, $ident, $ident]);
        $matched = $stmt->fetch();

        if (!$matched || !verify_user_password($pdo, $matched, $pass)) {
            record_rate_failure($bucket, 300);
            $error = 'Identifiant ou mot de passe incorrect.';
        } elseif ((int)$matched['actif'] !== 1) {
            record_rate_failure($bucket, 300);
            $error = 'Ce compte est désactivé. Contactez l’administrateur.';
        } else {
            reset_rate_limit($bucket);
            login_session_user($matched);
            log_audit($pdo, current_user(), 'Connexion', (string)$matched['code'], 'Ouverture de session (' . $matched['profil_type'] . ').');
            set_flash('success', 'Bienvenue ' . $matched['name']);
            $target = match (canonical_role_key($matched)) {
                'livreur' => 'livraisons.php',
                'directeur_admin', 'agent_commercial' => 'dashboard.php',
                default => 'dashboard.php',
            };
            header('Location: ' . $target);
            exit;
        }
    }
}

$presets = [
    ['ADM-2278', 'Directeur / Administrateur'],
    ['EMP-2278', 'Agent Commercial'],
    ['LIV-01', 'Livreur (Yacine)'],
    ['N7619', 'Client PVA'],
    ['C3454', 'Client GL'],
    ['R2736', 'Client GD (K2164)'],
    ['R3121', 'Station S/S GD Arzew'],
];

require_once __DIR__ . '/includes/layout.php';
render_header('Connexion', 'connexion');
?>

<div class="row g-4 justify-content-center">
  <div class="col-lg-5">
    <div class="card shadow-sm p-4">
      <h1 class="h3 fw-bold text-naftal-navy mb-2">Connexion NAFTAL SERVICE</h1>
      <p class="small text-muted mb-3">Saisissez votre code compte (ex. <code>N7619</code>, <code>K2164</code>, <code>EMP-2278</code>, <code>ADM-2278</code>) ou votre e-mail et votre mot de passe.</p>
      <?php if ($error): ?>
        <div class="alert alert-danger small"><?= e($error) ?></div>
      <?php endif; ?>
      <form method="post" class="d-flex flex-column gap-3" data-smart-form novalidate>
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
        <div>
          <label class="form-label small fw-semibold">Code compte (Cod_clt) ou E-mail *</label>
          <input type="text" name="identifier" value="<?= e($identVal) ?>" class="form-control font-monospace" required data-validate="identifier" data-label="Identifiant" placeholder="N7619 ou k.benali@naftal-service.dz">
        </div>
        <div>
          <label class="form-label small fw-semibold">Mot de passe *</label>
          <input type="password" name="password" class="form-control" required data-validate="passwordLogin" data-label="Mot de passe" placeholder="••••••••">
        </div>
        <button type="submit" class="btn btn-naftal-gold fw-semibold">Se connecter</button>
      </form>
      <hr>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 small">
        <a href="mot_de_passe_oublie.php" class="text-decoration-none fw-semibold text-naftal-navy">Mot de passe oublié ?</a>
        <span>Pas encore de compte ? <a href="inscription.php" class="fw-semibold text-naftal-navy">Créer un compte</a></span>
      </div>
    </div>
  </div>

  <div class="col-lg-6">
    <div class="card shadow-sm p-4">
      <h2 class="h5 fw-bold text-naftal-navy mb-2">Répertoire des 7 profils métier</h2>
      <p class="small text-muted mb-3">Sélectionnez un identifiant pour pré-remplir le code compte, puis saisissez le mot de passe associé.</p>
      <div class="row g-2">
        <?php foreach ($presets as [$code, $label]): ?>
          <div class="col-sm-6">
            <button type="button" class="btn btn-outline-primary w-100 text-start" data-fill-identifier="<?= e($code) ?>">
              <div class="fw-bold small"><?= e($label) ?></div>
              <div class="font-monospace small text-muted"><?= e($code) ?></div>
            </button>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
  </div>
</div>

<?php render_footer(); ?>
