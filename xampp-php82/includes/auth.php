<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'path' => '/',
    ]);
    session_start();
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf_token(?string $token = null): bool
{
    $candidate = $token ?? ($_POST['csrf_token'] ?? '');
    return is_string($candidate) && $candidate !== '' && hash_equals(csrf_token(), $candidate);
}

function verify_csrf(): void
{
    if (!verify_csrf_token()) {
        http_response_code(403);
        exit('Jeton CSRF invalide. Actualisez la page.');
    }
}

function sanitize_session_user(array $user): array
{
    return [
        'id' => (int)($user['id'] ?? 0),
        'code' => (string)($user['code'] ?? ''),
        'code_secondary' => $user['code_secondary'] ?? null,
        'name' => (string)($user['name'] ?? ''),
        'email' => (string)($user['email'] ?? ''),
        'tel' => (string)($user['tel'] ?? ''),
        'role' => (string)($user['role'] ?? 'Client'),
        'profil_type' => (string)($user['profil_type'] ?? 'Client PVA'),
        'annexe' => (string)($user['annexe'] ?? ''),
        'adresse' => (string)($user['adresse'] ?? ''),
        'actif' => (int)($user['actif'] ?? 1),
    ];
}

function login_session_user(array $user): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
    }
    $_SESSION['user'] = sanitize_session_user($user);
}

function verify_user_password(PDO $pdo, array $user, string $password): bool
{
    $hash = trim((string)($user['password_hash'] ?? ''));
    if ($hash !== '' && (str_starts_with($hash, '$2y$') || str_starts_with($hash, '$2a$') || str_starts_with($hash, '$argon2'))) {
        if (!password_verify($password, $hash)) {
            return false;
        }
        if (password_needs_rehash($hash, PASSWORD_BCRYPT)) {
            try {
                $newHash = password_hash($password, PASSWORD_BCRYPT);
                $pdo->prepare('UPDATE users SET password_hash = ?, password_plain_demo = ? WHERE id = ?')
                    ->execute([$newHash, '', (int)$user['id']]);
            } catch (Throwable) {
                // Non-blocking rehash
            }
        }
        return true;
    }

    $legacy = (string)($user['password_plain_demo'] ?? '');
    if ($legacy !== '' && hash_equals($legacy, $password)) {
        try {
            $newHash = password_hash($password, PASSWORD_BCRYPT);
            $pdo->prepare('UPDATE users SET password_hash = ?, password_plain_demo = ? WHERE id = ?')
                ->execute([$newHash, '', (int)$user['id']]);
        } catch (Throwable) {
            // Non-blocking migration
        }
        return true;
    }
    return false;
}

function check_rate_limit(string $bucket, int $maxAttempts = 5, int $windowSec = 300): ?int
{
    $entry = $_SESSION['rate_limits'][$bucket] ?? null;
    if (!is_array($entry)) {
        return null;
    }
    $now = time();
    if ($now >= (int)($entry['reset_at'] ?? 0)) {
        unset($_SESSION['rate_limits'][$bucket]);
        return null;
    }
    if ((int)($entry['count'] ?? 0) >= $maxAttempts) {
        return max(1, (int)$entry['reset_at'] - $now);
    }
    return null;
}

function record_rate_failure(string $bucket, int $windowSec = 300): void
{
    $now = time();
    $entry = $_SESSION['rate_limits'][$bucket] ?? null;
    if (!is_array($entry) || $now >= (int)($entry['reset_at'] ?? 0)) {
        $_SESSION['rate_limits'][$bucket] = ['count' => 1, 'reset_at' => $now + $windowSec];
        return;
    }
    $_SESSION['rate_limits'][$bucket]['count'] = (int)$entry['count'] + 1;
}

function reset_rate_limit(string $bucket): void
{
    unset($_SESSION['rate_limits'][$bucket]);
}

function is_db_initialized(PDO $pdo): bool
{
    try {
        $count = (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
        return $count > 0;
    } catch (Throwable) {
        return false;
    }
}

function current_user(): ?array
{
    return $_SESSION['user'] ?? null;
}

function is_logged_in(): bool
{
    return isset($_SESSION['user']) && is_array($_SESSION['user']);
}

function has_role(array $roles): bool
{
    $u = current_user();
    return $u !== null && in_array($u['role'], $roles, true);
}

function require_login(): array
{
    $u = current_user();
    if ($u === null) {
        set_flash('warning', 'Veuillez vous connecter pour accéder à cette page.');
        header('Location: connexion.php');
        exit;
    }
    return $u;
}

function require_role(array $roles): array
{
    $u = require_login();
    if (!in_array($u['role'], $roles, true)) {
        set_flash('danger', 'Accès refusé pour votre profil (' . $u['profil_type'] . ').');
        header('Location: ' . (($u['role'] === 'Livreur') ? 'livraisons.php' : 'dashboard.php'));
        exit;
    }
    return $u;
}

function cart_count(): int
{
    $cart = $_SESSION['cart'] ?? [];
    $sum = 0;
    foreach ($cart as $qty) {
        $sum += (int)$qty;
    }
    return $sum;
}
