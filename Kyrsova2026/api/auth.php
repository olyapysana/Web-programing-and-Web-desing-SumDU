<?php
declare(strict_types=1); // Активація суворої типізації

require_once __DIR__ . '/config.php'; // Підключення конфігурації (PDO, сесії, допоміжні функції)

// Визначення запитуваної дії з GET-параметра або тіла запиту
$action = $_GET['action'] ?? '';
$data = getRequestData();
if ($action === '' && isset($data['action'])) {
    $action = (string)$data['action'];
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $pdo = getPDO(); // Отримання підключення до бази даних

    if ($action === 'me' && $method === 'GET') { // Повернення даних поточного користувача з сесії
        $user = currentSessionUser();
        sendJson(['success' => true, 'user' => $user]);
    }

    if ($action === 'logout' && $method === 'POST') { // Завершення сесії та очищення cookie автентифікації
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                time() - 42000,
                $params['path'],
                $params['domain'],
                $params['secure'],
                $params['httponly']
            );
        }
        session_destroy();
        sendJson(['success' => true, 'message' => 'Вихід виконано.']);
    }

    if ($action === 'login' && $method === 'POST') { // Автентифікація користувача за обліковими даними
        $email = mb_strtolower(trim((string)($data['email'] ?? '')));
        $password = (string)($data['password'] ?? '');

        if ($email === '' || $password === '') { // Валідація обов'язкових полів входу
            sendJson(['success' => false, 'message' => 'Заповніть електронну пошту та пароль.'], 422);
        }

        $stmt = $pdo->prepare( // Параметризований запит для захисту від SQL-ін'єкцій
            'SELECT id, login, email, password_hash, role FROM users WHERE LOWER(email) = :email LIMIT 1'
        );
        $stmt->execute(['email' => $email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, (string)$user['password_hash'])) { // Перевірка пароля за хешем
            sendJson(['success' => false, 'message' => 'Невірна електронна пошта або пароль.'], 401);
        }

        session_regenerate_id(true); // Оновлення ідентифікатора сесії (захист від session fixation)
        $sessionUser = [
            'id' => (int)$user['id'],
            'login' => (string)$user['login'],
            'email' => (string)$user['email'],
            'role' => (string)$user['role'],
        ];
        $_SESSION['user'] = $sessionUser;

        sendJson(['success' => true, 'user' => $sessionUser]);
    }

    if ($action === 'register' && $method === 'POST') { // Реєстрація нового облікового запису
        $login = trim((string)($data['login'] ?? ''));
        $email = mb_strtolower(trim((string)($data['email'] ?? '')));
        $password = (string)($data['password'] ?? '');

        if (mb_strlen($login) < 4) { // Серверна валідація логіна, email та складності пароля
            sendJson(['success' => false, 'message' => 'Логін має містити щонайменше 4 символи.'], 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            sendJson(['success' => false, 'message' => 'Введіть коректну електронну пошту.'], 422);
        }
        if (
            mb_strlen($password) < 6 ||
            !preg_match('/[[:alpha:]]/u', $password) ||
            !preg_match('/\d/', $password)
        ) {
            sendJson(['success' => false, 'message' => 'Пароль має бути від 6 символів і містити літери та цифри.'], 422);
        }

        $checkStmt = $pdo->prepare('SELECT id, email, login FROM users WHERE LOWER(email) = :email OR LOWER(login) = :login'); // Перевірка унікальності email та логіна
        $checkStmt->execute([
            'email' => $email,
            'login' => mb_strtolower($login),
        ]);
        $existing = $checkStmt->fetchAll();

        foreach ($existing as $row) {
            if (mb_strtolower((string)$row['email']) === $email) {
                sendJson(['success' => false, 'message' => 'Користувач з такою електронною поштою вже зареєстрований.'], 409);
            }
            if (mb_strtolower((string)$row['login']) === mb_strtolower($login)) {
                sendJson(['success' => false, 'message' => 'Цей логін уже зайнятий.'], 409);
            }
        }

        $passwordHash = password_hash($password, PASSWORD_DEFAULT); // Одностороннє хешування пароля перед збереженням
        $insertStmt = $pdo->prepare(
            'INSERT INTO users (login, email, password_hash, role) VALUES (:login, :email, :password_hash, :role)'
        );
        $insertStmt->execute([
            'login' => $login,
            'email' => $email,
            'password_hash' => $passwordHash,
            'role' => 'user',
        ]);

        $newId = (int)$pdo->lastInsertId();
        session_regenerate_id(true); // Ініціалізація захищеної сесії для нового користувача
        $sessionUser = [
            'id' => $newId,
            'login' => $login,
            'email' => $email,
            'role' => 'user',
        ];
        $_SESSION['user'] = $sessionUser;

        sendJson(['success' => true, 'user' => $sessionUser], 201);
    }

    sendJson(['success' => false, 'message' => 'Невідома дія або метод запиту.'], 400);
} catch (Throwable $e) {
    error_log('Auth API error: ' . $e->getMessage()); // Журналювання помилки без розкриття деталей клієнту
    sendJson(['success' => false, 'message' => 'Помилка сервера під час авторизації.'], 500);
}
