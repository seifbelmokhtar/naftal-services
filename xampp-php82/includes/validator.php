<?php
declare(strict_types=1);

/**
 * NAFTAL SERVICE — Validation & Normalisation côté serveur (PHP 8.2)
 * Protège toutes les entrées avant exécution des requêtes SQL préparées.
 */

function val_strlen(string $str): int
{
    return function_exists('mb_strlen') ? mb_strlen($str, 'UTF-8') : strlen($str);
}

function val_substr(string $str, int $start, int $length): string
{
    return function_exists('mb_substr') ? mb_substr($str, $start, $length, 'UTF-8') : substr($str, $start, $length);
}

function val_clean(mixed $raw, int $maxLen = 255): string
{
    $s = (string)($raw ?? '');
    $s = preg_replace('/[\x00-\x1F\x7F]/u', '', $s) ?? $s;
    $s = preg_replace('/[<>{}$\\\\^`~]/u', '', $s) ?? $s;
    $s = preg_replace('/\s+/u', ' ', $s) ?? $s;
    $s = trim($s);
    if (val_strlen($s) > $maxLen) {
        $s = val_substr($s, 0, $maxLen);
    }
    return $s;
}

function val_phone_dz(string $raw, bool $required = true, string $label = 'Téléphone'): array
{
    $cleaned = trim(preg_replace('/\s+/u', ' ', (string)($raw ?? '')) ?? '');
    if ($cleaned === '') {
        return $required
            ? ['ok' => false, 'value' => '', 'error' => "{$label} requis (ex. 0550 88 12 00)."]
            : ['ok' => true, 'value' => '', 'error' => null];
    }

    if (preg_match('/[^\d+\s.\-()]/', $cleaned)) {
        return ['ok' => false, 'value' => $cleaned, 'error' => 'Caractères non autorisés : utilisez uniquement des chiffres (et + au début).'];
    }

    $compact = preg_replace('/[\s.\-()]/', '', $cleaned) ?? '';
    if (substr_count($compact, '+') > 1 || (str_contains($compact, '+') && !str_starts_with($compact, '+'))) {
        return ['ok' => false, 'value' => $cleaned, 'error' => 'Le signe + est uniquement autorisé au début du numéro.'];
    }

    if (str_starts_with($compact, '+213')) {
        $nat = substr($compact, 4);
        if (preg_match('/^[567]\d{8}$/', $nat)) {
            $fmt = '+213 ' . $nat[0] . substr($nat, 1, 2) . ' ' . substr($nat, 3, 2) . ' ' . substr($nat, 5, 2) . ' ' . substr($nat, 7, 2);
            return ['ok' => true, 'value' => $fmt, 'error' => null];
        }
        if (preg_match('/^[234]\d{7,8}$/', $nat)) {
            return ['ok' => true, 'value' => '+213 ' . $nat, 'error' => null];
        }
        return ['ok' => false, 'value' => $cleaned, 'error' => 'Numéro +213 incomplet ou invalide (ex. +213 550 88 12 00).'];
    }

    if (str_starts_with($compact, '+')) {
        if (preg_match('/^\+\d{8,15}$/', $compact)) {
            return ['ok' => true, 'value' => $compact, 'error' => null];
        }
        return ['ok' => false, 'value' => $cleaned, 'error' => 'Numéro international invalide (8 à 15 chiffres attendus après +).'];
    }

    if (str_starts_with($compact, '05') || str_starts_with($compact, '06') || str_starts_with($compact, '07')) {
        if (!preg_match('/^0[567]\d{8}$/', $compact)) {
            return ['ok' => false, 'value' => $cleaned, 'error' => 'Un numéro mobile algérien doit contenir exactement 10 chiffres (ex. 0550 88 12 00).'];
        }
        $fmt = substr($compact, 0, 4) . ' ' . substr($compact, 4, 2) . ' ' . substr($compact, 6, 2) . ' ' . substr($compact, 8, 2);
        return ['ok' => true, 'value' => $fmt, 'error' => null];
    }

    if (str_starts_with($compact, '02') || str_starts_with($compact, '03') || str_starts_with($compact, '04')) {
        if (!preg_match('/^0[234]\d{7,8}$/', $compact)) {
            return ['ok' => false, 'value' => $cleaned, 'error' => 'Un numéro fixe algérien doit contenir 9 ou 10 chiffres (ex. 045 21 44 80).'];
        }
        if (strlen($compact) === 9) {
            $fmt = substr($compact, 0, 3) . ' ' . substr($compact, 3, 2) . ' ' . substr($compact, 5, 2) . ' ' . substr($compact, 7, 2);
        } else {
            $fmt = substr($compact, 0, 4) . ' ' . substr($compact, 4, 2) . ' ' . substr($compact, 6, 2) . ' ' . substr($compact, 8, 2);
        }
        return ['ok' => true, 'value' => $fmt, 'error' => null];
    }

    return ['ok' => false, 'value' => $cleaned, 'error' => 'Format algérien attendu : mobile 05/06/07 (10 chiffres), fixe 02/03/04 (9 chiffres) ou +213.'];
}

function val_email(string $raw, bool $required = true, string $label = 'E-mail'): array
{
    $v = strtolower(trim($raw));
    if ($v === '') {
        return $required
            ? ['ok' => false, 'value' => '', 'error' => "{$label} requis (ex. nom@naftal-service.dz)."]
            : ['ok' => true, 'value' => '', 'error' => null];
    }
    if (preg_match('/\s/', $v)) {
        return ['ok' => false, 'value' => $v, 'error' => "L’adresse e-mail ne doit contenir aucun espace."];
    }
    if (val_strlen($v) > 160 || filter_var($v, FILTER_VALIDATE_EMAIL) === false || !preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/', $v)) {
        return ['ok' => false, 'value' => $v, 'error' => 'Format e-mail invalide (ex. utilisateur@domaine.dz).'];
    }
    return ['ok' => true, 'value' => $v, 'error' => null];
}

function val_person_name(string $raw, bool $required = true, string $label = 'Nom complet'): array
{
    $v = val_clean($raw, 160);
    if ($v === '') {
        return $required
            ? ['ok' => false, 'value' => '', 'error' => "{$label} requis."]
            : ['ok' => true, 'value' => '', 'error' => null];
    }
    if (val_strlen($v) < 2) {
        return ['ok' => false, 'value' => $v, 'error' => "{$label} trop court (2 caractères minimum)."];
    }
    if (preg_match('/\d/', $v)) {
        return ['ok' => false, 'value' => $v, 'error' => 'Les chiffres ne sont pas autorisés dans un nom de personne.'];
    }
    if (!preg_match('/^[\p{Arabic}\p{L}\s\'\-’\.]+$/u', $v)) {
        return ['ok' => false, 'value' => $v, 'error' => 'Utilisez uniquement des lettres (arabe, français, anglais), espaces, apostrophes ou tirets.'];
    }
    return ['ok' => true, 'value' => $v, 'error' => null];
}

function val_entity_name(string $raw, bool $required = true, string $label = 'Nom / Raison sociale'): array
{
    $v = val_clean($raw, 200);
    if ($v === '') {
        return $required
            ? ['ok' => false, 'value' => '', 'error' => "{$label} requis."]
            : ['ok' => true, 'value' => '', 'error' => null];
    }
    if (val_strlen($v) < 2) {
        return ['ok' => false, 'value' => $v, 'error' => "{$label} trop court (2 caractères minimum)."];
    }
    $lettersDigits = preg_replace('/[^\p{Arabic}\p{L}\d]/u', '', $v) ?? '';
    if (val_strlen($lettersDigits) < 2) {
        return ['ok' => false, 'value' => $v, 'error' => "{$label} doit contenir des lettres ou chiffres valides."];
    }
    return ['ok' => true, 'value' => $v, 'error' => null];
}

function val_code(string $raw, bool $required = true, int $min = 2, int $max = 32, string $label = 'Code'): array
{
    $v = strtoupper(trim($raw));
    if ($v === '') {
        return $required
            ? ['ok' => false, 'value' => '', 'error' => "{$label} requis."]
            : ['ok' => true, 'value' => '', 'error' => null];
    }
    if (!preg_match('/^[A-Z0-9_\-\/]+$/', $v)) {
        return ['ok' => false, 'value' => $v, 'error' => "{$label} : lettres majuscules, chiffres, tirets (-) ou (_) uniquement."];
    }
    $len = strlen($v);
    if ($len < $min || $len > $max) {
        return ['ok' => false, 'value' => $v, 'error' => "{$label} doit contenir entre {$min} et {$max} caractères."];
    }
    return ['ok' => true, 'value' => $v, 'error' => null];
}

function val_otp(string $raw): array
{
    $v = trim($raw);
    if ($v === '') {
        return ['ok' => false, 'value' => '', 'error' => 'Code OTP requis (6 chiffres).'];
    }
    if (!preg_match('/^\d{6}$/', $v)) {
        return ['ok' => false, 'value' => $v, 'error' => 'Le code OTP doit contenir exactement 6 chiffres.'];
    }
    return ['ok' => true, 'value' => $v, 'error' => null];
}

function val_date_fr(string $raw, bool $required = true): array
{
    $v = trim($raw);
    if ($v === '') {
        return $required
            ? ['ok' => false, 'value' => '', 'error' => 'Date requise au format JJ/MM/AAAA.']
            : ['ok' => true, 'value' => '', 'error' => null];
    }
    if (!preg_match('/^(\d{2})\/(\d{2})\/(\d{4})$/', $v, $m)) {
        return ['ok' => false, 'value' => $v, 'error' => 'Format de date attendu : JJ/MM/AAAA (ex. 25/05/2026).'];
    }
    $day = (int)$m[1];
    $month = (int)$m[2];
    $year = (int)$m[3];
    if ($year < 2020 || $year > 2035) {
        return ['ok' => false, 'value' => $v, 'error' => 'L’année doit être comprise entre 2020 et 2035.'];
    }
    if (!checkdate($month, $day, $year)) {
        return ['ok' => false, 'value' => $v, 'error' => 'Date calendaire invalide (vérifiez le jour et le mois).'];
    }
    return ['ok' => true, 'value' => $v, 'error' => null];
}

function val_int(mixed $raw, int $min = 1, int $max = 1000000, string $label = 'Quantité'): array
{
    $s = trim((string)($raw ?? ''));
    if ($s === '' || !preg_match('/^-?\d+$/', $s)) {
        return ['ok' => false, 'value' => 0, 'error' => "{$label} doit être un nombre entier valide."];
    }
    $n = (int)$s;
    if ($n < $min) {
        return ['ok' => false, 'value' => $n, 'error' => "{$label} minimale : {$min}."];
    }
    if ($n > $max) {
        return ['ok' => false, 'value' => $n, 'error' => "{$label} maximale : {$max}."];
    }
    return ['ok' => true, 'value' => $n, 'error' => null];
}

function val_password_strong(string $raw, string $label = 'Mot de passe'): array
{
    if ($raw === '') {
        return ['ok' => false, 'value' => '', 'error' => "{$label} requis."];
    }
    if (strlen($raw) < 8) {
        return ['ok' => false, 'value' => $raw, 'error' => "{$label} : minimum 8 caractères requis."];
    }
    if (strlen($raw) > 120) {
        return ['ok' => false, 'value' => $raw, 'error' => "{$label} trop long (120 caractères max)."];
    }
    if (!preg_match('/[A-Za-z]/', $raw) || !preg_match('/\d/', $raw)) {
        return ['ok' => false, 'value' => $raw, 'error' => "{$label} doit contenir au moins une lettre et un chiffre."];
    }
    return ['ok' => true, 'value' => $raw, 'error' => null];
}

function val_address(string $raw, bool $required = true, int $min = 4, int $max = 255, string $label = 'Adresse'): array
{
    $v = val_clean($raw, $max);
    if ($v === '') {
        return $required
            ? ['ok' => false, 'value' => '', 'error' => "{$label} requise."]
            : ['ok' => true, 'value' => '', 'error' => null];
    }
    if (val_strlen($v) < $min) {
        return ['ok' => false, 'value' => $v, 'error' => "{$label} trop courte ({$min} caractères minimum)."];
    }
    $lettersDigits = preg_replace('/[^\p{Arabic}\p{L}\d]/u', '', $v) ?? '';
    if (val_strlen($lettersDigits) < 2) {
        return ['ok' => false, 'value' => $v, 'error' => "{$label} doit contenir un texte descriptif valide."];
    }
    return ['ok' => true, 'value' => $v, 'error' => null];
}

function val_required_text(string $raw, int $min = 2, int $max = 1000, string $label = 'Champ'): array
{
    $v = val_clean($raw, $max);
    if ($v === '') {
        return ['ok' => false, 'value' => '', 'error' => "{$label} requis."];
    }
    if (val_strlen($v) < $min) {
        return ['ok' => false, 'value' => $v, 'error' => "{$label} doit contenir au moins {$min} caractères."];
    }
    $lettersDigits = preg_replace('/[^\p{Arabic}\p{L}\d]/u', '', $v) ?? '';
    if (val_strlen($lettersDigits) < 1) {
        return ['ok' => false, 'value' => $v, 'error' => "{$label} doit contenir du texte valide."];
    }
    return ['ok' => true, 'value' => $v, 'error' => null];
}
