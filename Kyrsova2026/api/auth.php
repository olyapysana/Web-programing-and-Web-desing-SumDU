<?php
declare(strict_types=1); // Сувора типізація

require_once __DIR__ . '/config.php'; // PDO, сесії, хелпери

$action = $_GET['action'] ?? ''; // Дія з GET або тіла запиту
$data = getRequestData();
if ($action === '' && isset($data['action'])) {
    $action = (string)$data['action'];
}
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $pdo = getPDO();

    if ($action === 'me' && $method === 'GET') { // Поточний користувач із сесії
        sendJson(['success' => true, 'user' => currentSessionUser()]);
    }

    if ($action === 'logout' && $method === 'POST') { // Очищення сесії та cookie
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
        sendJson(['success' => true, 'message' => 'Вихід виконано.']);
    }

    if ($action === 'login' && $method === 'POST') { // Вхід і перевірка хешу пароля
        $email = mb_strtolower(trim((string)($data['email'] ?? '')));
        $password = (string)($data['password'] ?? '');
        if ($email === '' || $password === '') {
            sendJson(['success' => false, 'message' => 'Заповніть електронну пошту та пароль.'], 422);
        }

        $stmt = $pdo->prepare('SELECT id, login, email, password_hash, role FROM users WHERE LOWER(email) = :email LIMIT 1'); // Захист від SQLi
        $stmt->execute(['email' => $email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, (string)$user['password_hash'])) {
            sendJson(['success' => false, 'message' => 'Невірна електронна пошта або пароль.'], 401);
        }

        session_regenerate_id(true); // Захист від session fixation
        $_SESSION['user'] = [
            'id' => (int)$user['id'],
            'login' => (string)$user['login'],
            'email' => (string)$user['email'],
            'role' => (string)$user['role'],
        ];
        sendJson(['success' => true, 'user' => $_SESSION['user']]);
    }

    if ($action === 'register' && $method === 'POST') { // Реєстрація з валідацією та хешуванням
        $login = trim((string)($data['login'] ?? ''));
        $email = mb_strtolower(trim((string)($data['email'] ?? '')));
        $password = (string)($data['password'] ?? '');

        if (mb_strlen($login) < 4) {
            sendJson(['success' => false, 'message' => 'Логін має містити щонайменше 4 символи.'], 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            sendJson(['success' => false, 'message' => 'Введіть коректну електронну пошту.'], 422);
        }
        if (mb_strlen($password) < 6 || !preg_match('/[[:alpha:]]/u', $password) || !preg_match('/\d/', $password)) {
            sendJson(['success' => false, 'message' => 'Пароль має бути від 6 символів і містити літери та цифри.'], 422);
        }

        $checkStmt = $pdo->prepare('SELECT id, email, login FROM users WHERE LOWER(email) = :email OR LOWER(login) = :login'); // Перевірка дублів
        $checkStmt->execute(['email' => $email, 'login' => mb_strtolower($login)]);
        foreach ($checkStmt->fetchAll() as $row) {
            if (mb_strtolower((string)$row['email']) === $email) {
                sendJson(['success' => false, 'message' => 'Користувач з такою електронною поштою вже зареєстрований.'], 409);
            }
            if (mb_strtolower((string)$row['login']) === mb_strtolower($login)) {
                sendJson(['success' => false, 'message' => 'Цей логін уже зайнятий.'], 409);
            }
        }

        $insertStmt = $pdo->prepare('INSERT INTO users (login, email, password_hash, role) VALUES (:login, :email, :password_hash, :role)');
        $insertStmt->execute([
            'login' => $login,
            'email' => $email,
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
            'role' => 'user',
        ]);

        session_regenerate_id(true);
        $_SESSION['user'] = ['id' => (int)$pdo->lastInsertId(), 'login' => $login, 'email' => $email, 'role' => 'user'];
        sendJson(['success' => true, 'user' => $_SESSION['user']], 201);
    }

    sendJson(['success' => false, 'message' => 'Невідома дія або метод запиту.'], 400);
} catch (Throwable $e) {
    error_log('Auth API error: ' . $e->getMessage()); // Лог без витоку деталей клієнту
    sendJson(['success' => false, 'message' => 'Помилка сервера під час авторизації.'], 500);
}
