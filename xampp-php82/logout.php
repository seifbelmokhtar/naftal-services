<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/helpers.php';

unset($_SESSION['user']);
set_flash('info', 'Vous êtes déconnecté.');
header('Location: connexion.php');
exit;
