<?php
declare(strict_types=1); // Активація суворої типізації

if (session_status() === PHP_SESSION_NONE) { // Ініціалізація сесії, якщо вона ще не активна
    session_start([
        'cookie_httponly' => true, // Захист cookie сесії від доступу через JavaScript (XSS)
        'cookie_samesite' => 'Lax', // Базовий захист від міжсайтових запитів (CSRF)
        'cookie_path' => '/',
    ]);
}

header('Content-Type: application/json; charset=utf-8'); // Встановлення формату відповіді API

const DB_HOST = '127.0.0.1'; // Параметри підключення до бази даних MySQL
const DB_NAME = 'portable_electronics';
const DB_USER = 'root';
const DB_PASS = '';

function getPDO(): PDO // Singleton-ініціалізація з'єднання з БД через PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', DB_HOST, DB_NAME);
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, // Генерація винятків при помилках SQL
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, // Повернення рядків у вигляді асоціативних масивів
        PDO::ATTR_EMULATE_PREPARES => false, // Використання нативних підготовлених запитів СУБД
    ]);

    return $pdo;
}

function sendJson(array $payload, int $statusCode = 200): void // Уніфіковане повернення JSON-відповіді та завершення запиту
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function getRequestData(): array // Зчитування вхідних даних з JSON-тіла запиту або $_POST
{
    $raw = file_get_contents('php://input');
    if ($raw !== false && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            return $decoded;
        }
    }
    return $_POST ?: [];
}

function currentSessionUser(): ?array // Отримання даних поточного авторизованого користувача з сесії
{
    if (empty($_SESSION['user']) || !is_array($_SESSION['user'])) {
        return null;
    }
    return $_SESSION['user'];
}

function requireAuth(): array // Перевірка факту автентифікації користувача
{
    $user = currentSessionUser();
    if (!$user) {
        sendJson(['success' => false, 'message' => 'Необхідно увійти в обліковий запис.'], 401);
    }
    return $user;
}

function requireAdmin(): array // Серверна перевірка прав доступу адміністратора
{
    $user = requireAuth();
    if (($user['role'] ?? 'user') !== 'admin') {
        sendJson(['success' => false, 'message' => 'Доступ дозволено лише адміністратору.'], 403);
    }
    return $user;
}
