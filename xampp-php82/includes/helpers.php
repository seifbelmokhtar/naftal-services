<?php
declare(strict_types=1);

function e(string|int|float|null $val): string
{
    return htmlspecialchars((string)($val ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function fmt_da(float|int|string $amount): string
{
    return number_format((float)$amount, 2, ',', ' ') . ' DA';
}

function get_product_image(string $cat): string
{
    return match ($cat) {
        'Lubrifiants' => 'assets/images/naftal_naftilia_lubrifiant_1796757935666.jpg',
        'Pneumatiques' => 'assets/images/naftal_continental_pneu_1796757936861.jpg',
        'GPL & Butane' => 'assets/images/naftal_butane_b13_1796757936325.jpg',
        'Batteries' => 'assets/images/naftal_batterie_kit_1796757936080.jpg',
        'Liquides' => 'assets/images/naftal_glaceol_liquide_1796757936783.jpg',
        'Carburants' => 'assets/images/naftal_station_carburant_1796757937045.jpg',
        default => 'assets/images/naftal_naftilia_lubrifiant_1796757935666.jpg',
    };
}

function csv_safe_cell(string|int|float|null $val): string
{
    $str = str_replace(["\r\n", "\r", "\n"], ' ', (string)($val ?? ''));
    if ($str !== '' && preg_match('/^[=+\-@\t]/', $str) === 1) {
        $str = "'" . $str;
    }
    return '"' . str_replace('"', '""', $str) . '"';
}

function status_badge_html(string $status): string
{
    return match ($status) {
        'en_attente' => '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle"><i class="bi bi-hourglass-split me-1" aria-hidden="true"></i>En attente</span>',
        'acceptee' => '<span class="badge bg-primary-subtle text-primary-emphasis border border-primary-subtle"><i class="bi bi-check2-circle me-1" aria-hidden="true"></i>Confirmée</span>',
        'en_preparation' => '<span class="badge bg-info-subtle text-info-emphasis border border-info-subtle"><i class="bi bi-box-seam me-1" aria-hidden="true"></i>En préparation</span>',
        'prete' => '<span class="badge bg-info-subtle text-info-emphasis border border-info-subtle"><i class="bi bi-check-square me-1" aria-hidden="true"></i>Prête</span>',
        'en_livraison', 'en_cours' => '<span class="badge bg-primary-subtle text-primary-emphasis border border-primary-subtle"><i class="bi bi-truck me-1" aria-hidden="true"></i>En cours</span>',
        'livree' => '<span class="badge bg-success-subtle text-success-emphasis border border-success-subtle"><i class="bi bi-check-circle-fill me-1" aria-hidden="true"></i>Livrée</span>',
        'traitee' => '<span class="badge bg-success-subtle text-success-emphasis border border-success-subtle"><i class="bi bi-check-circle-fill me-1" aria-hidden="true"></i>Traitée</span>',
        'payee' => '<span class="badge bg-success-subtle text-success-emphasis border border-success-subtle"><i class="bi bi-shield-check me-1" aria-hidden="true"></i>Payée</span>',
        'refusee' => '<span class="badge bg-danger-subtle text-danger-emphasis border border-danger-subtle"><i class="bi bi-x-circle me-1" aria-hidden="true"></i>Refusée</span>',
        'echec' => '<span class="badge bg-danger-subtle text-danger-emphasis border border-danger-subtle"><i class="bi bi-exclamation-octagon me-1" aria-hidden="true"></i>Échec livraison</span>',
        'a_affecter' => '<span class="badge bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle"><i class="bi bi-person-plus me-1" aria-hidden="true"></i>À affecter</span>',
        default => '<span class="badge bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle">' . e($status) . '</span>',
    };
}

function canonical_role_key(?array $u): string
{
    if ($u === null) {
        return 'visiteur';
    }
    $role = (string)($u['role'] ?? '');
    $profil = strtolower((string)($u['profil_type'] ?? ''));
    if ($role === 'Administrateur') {
        return 'directeur_admin';
    }
    if ($role === 'Employé commercial') {
        return 'agent_commercial';
    }
    if ($role === 'Livreur') {
        return 'livreur';
    }
    if (str_contains($profil, 'station') || str_contains($profil, 's/s')) {
        return 'station_ss_gd';
    }
    if (str_contains($profil, 'gd')) {
        return 'client_gd';
    }
    if (str_contains($profil, 'gl')) {
        return 'client_gl';
    }
    return 'client_pva';
}

function canonical_role_label(string $key): string
{
    return match ($key) {
        'directeur_admin' => 'Directeur / Administrateur',
        'agent_commercial' => 'Agent Commercial',
        'livreur' => 'Livreur',
        'client_pva' => 'Client PVA',
        'client_gl' => 'Client GL',
        'client_gd' => 'Client GD',
        'station_ss_gd' => 'Station S/S GD',
        default => 'Visiteur',
    };
}

function is_staff_role(?array $u): bool
{
    return $u !== null && in_array($u['role'] ?? '', ['Administrateur', 'Employé commercial'], true);
}

function is_driver_role(?array $u): bool
{
    return $u !== null && ($u['role'] ?? '') === 'Livreur';
}

function is_client_role(?array $u): bool
{
    return $u !== null && ($u['role'] ?? '') === 'Client';
}

function extract_client_code(?string $label): string
{
    if (!$label) {
        return '';
    }
    if (preg_match('/\(([A-Z0-9_\-\/]+)\)/i', $label, $m)) {
        return strtoupper(trim($m[1]));
    }
    return '';
}

function client_matches_record(?array $u, ?string $recordCode, ?string $recordLabel): bool
{
    if ($u === null || !is_client_role($u)) {
        return false;
    }
    $userCode = strtoupper(trim((string)($u['code'] ?? '')));
    if ($userCode === '') {
        return false;
    }
    $recCode = strtoupper(trim((string)($recordCode ?? '')));
    if ($recCode !== '') {
        return $recCode === $userCode;
    }
    $extracted = extract_client_code($recordLabel);
    if ($extracted !== '') {
        return $extracted === $userCode;
    }
    $normUser = strtolower(trim((string)($u['name'] ?? '')));
    $normRec = strtolower(trim((string)($recordLabel ?? '')));
    return $normUser !== '' && $normRec === $normUser;
}

function driver_matches_delivery(?array $u, array $del): bool
{
    if ($u === null || !is_driver_role($u)) {
        return false;
    }
    $userCode = strtoupper(trim((string)($u['code'] ?? '')));
    $delCode = strtoupper(trim((string)($del['livreur_code'] ?? '')));
    if ($delCode !== '' && $userCode !== '') {
        return $delCode === $userCode;
    }
    $delName = strtolower(trim((string)($del['livreur'] ?? '')));
    $userName = strtolower(trim((string)($u['name'] ?? '')));
    return $delName !== '' && $userName !== '' && $delName === $userName;
}

function ensure_security_columns(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;
    try {
        $dbName = (string)$pdo->query('SELECT DATABASE()')->fetchColumn();
        if ($dbName === '') {
            return;
        }
        $needed = [
            ['users', 'password_hash', "ALTER TABLE `users` ADD COLUMN `password_hash` VARCHAR(255) NULL AFTER `tel`"],
            ['orders', 'client_code', "ALTER TABLE `orders` ADD COLUMN `client_code` VARCHAR(40) NULL AFTER `client`, ADD INDEX `idx_orders_client_code` (`client_code`)"],
            ['deliveries', 'client_code', "ALTER TABLE `deliveries` ADD COLUMN `client_code` VARCHAR(40) NULL AFTER `client`"],
            ['deliveries', 'livreur_code', "ALTER TABLE `deliveries` ADD COLUMN `livreur_code` VARCHAR(40) NULL AFTER `livreur`, ADD INDEX `idx_deliveries_livreur_code` (`livreur_code`)"],
            ['deliveries', 'echec_motif', "ALTER TABLE `deliveries` ADD COLUMN `echec_motif` TEXT NULL AFTER `statut`"],
            ['claims', 'client_code', "ALTER TABLE `claims` ADD COLUMN `client_code` VARCHAR(40) NULL AFTER `client`, ADD INDEX `idx_claims_client_code` (`client_code`)"],
            ['payments', 'client_code', "ALTER TABLE `payments` ADD COLUMN `client_code` VARCHAR(40) NULL AFTER `client`, ADD INDEX `idx_payments_client_code` (`client_code`)"],
        ];
        $chk = $pdo->prepare('SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1');
        foreach ($needed as [$tbl, $col, $alterSql]) {
            $chk->execute([$dbName, $tbl, $col]);
            if (!$chk->fetchColumn()) {
                $pdo->exec($alterSql);
            }
        }
    } catch (Throwable) {
        // Ignore if database isn't initialized yet
    }
}

function set_flash(string $type, string $message): void
{
    $_SESSION['flash'] = ['type' => $type, 'message' => $message];
}

function pop_flash(): ?array
{
    if (!isset($_SESSION['flash'])) {
        return null;
    }
    $flash = $_SESSION['flash'];
    unset($_SESSION['flash']);
    return $flash;
}

function render_qr_svg(string $payload, int $size = 112): string
{
    $n = 21;
    $hash = 2166136261;
    $len = strlen($payload);
    for ($i = 0; $i < $len; $i++) {
        $hash ^= ord($payload[$i]);
        $hash = ($hash * 16777619) & 0xFFFFFFFF;
    }
    $isFinder = static function (int $r, int $c) use ($n): ?bool {
        $inTopLeft = $r < 7 && $c < 7;
        $inTopRight = $r < 7 && $c >= $n - 7;
        $inBottomLeft = $r >= $n - 7 && $c < 7;
        if (!$inTopLeft && !$inTopRight && !$inBottomLeft) {
            return null;
        }
        $lr = $r >= $n - 7 ? $r - ($n - 7) : $r;
        $lc = $c >= $n - 7 ? $c - ($n - 7) : $c;
        if ($lr === 0 || $lr === 6 || $lc === 0 || $lc === 6) {
            return true;
        }
        if ($lr >= 2 && $lr <= 4 && $lc >= 2 && $lc <= 4) {
            return true;
        }
        return false;
    };

    $rects = '';
    for ($r = 0; $r < $n; $r++) {
        for ($c = 0; $c < $n; $c++) {
            $finder = $isFinder($r, $c);
            if ($finder !== null) {
                $dark = $finder;
            } elseif ($r === 6 || $c === 6) {
                $dark = (($r + $c) % 2) === 0;
            } else {
                $idx = $r * $n + $c;
                $charVal = $len > 0 ? ord($payload[$idx % $len]) : 17;
                $mix = ($hash ^ ($idx * 2654435761) ^ ($charVal * 31)) & 0xFFFFFFFF;
                $dark = (($mix >> 3) & 1) === 1;
            }
            if ($dark) {
                $rects .= '<rect x="' . $c . '" y="' . $r . '" width="1" height="1" fill="#002855"/>';
            }
        }
    }

    return '<svg xmlns="http://www.w3.org/2000/svg" width="' . $size . '" height="' . $size . '" viewBox="0 0 21 21" role="img" aria-label="Code QR ' . e($payload) . '" class="border rounded bg-white p-1">'
        . '<rect width="21" height="21" fill="#ffffff"/>'
        . $rects
        . '</svg>';
}

function log_audit(PDO $pdo, ?array $u, string $action, string $cible, string $details): void
{
    try {
        $actor = $u ? ($u['name'] . ' (' . $u['code'] . ')') : 'Visiteur';
        $role = $u ? $u['role'] : 'Système';
        $stmt = $pdo->prepare('INSERT INTO audit_logs (id, date_op, utilisateur, role, action, cible, details) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([
            (int)(microtime(true) * 1000) + random_int(1, 999),
            date('d/m/Y H:i'),
            $actor,
            $role,
            $action,
            $cible,
            $details,
        ]);
    } catch (Throwable) {
        // Ne pas bloquer le flux métier si la table d'audit n'est pas encore créée
    }
}
