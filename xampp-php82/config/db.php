<?php
declare(strict_types=1);

/**
 * NAFTAL SERVICE — Configuration Base de Données PDO (XAMPP 8.2 / PHP 8.2 + MariaDB)
 */
const DB_HOST = '127.0.0.1';
const DB_PORT = 3306;
const DB_NAME = 'naftal_service';
const DB_USER = 'root';
const DB_PASS = '';
const DB_CHARSET = 'utf8mb4';

function getDbConnection(bool $selectDatabase = true): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO && $selectDatabase) {
        return $pdo;
    }

    $dsn = $selectDatabase
        ? sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', DB_HOST, DB_PORT, DB_NAME, DB_CHARSET)
        : sprintf('mysql:host=%s;port=%d;charset=%s', DB_HOST, DB_PORT, DB_CHARSET);

    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    $conn = new PDO($dsn, DB_USER, DB_PASS, $options);
    if ($selectDatabase) {
        $pdo = $conn;
    }
    return $conn;
}
