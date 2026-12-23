<?php
declare(strict_types=1); // Активація суворої типізації

require_once __DIR__ . '/config.php'; // Підключення конфігурації (PDO, сесії, допоміжні функції)
requireAuth(); // Перевірка автентифікації користувача на боці сервера

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'GET') { // Обмеження кінцевої точки лише GET-запитами
    sendJson(['success' => false, 'message' => 'Дозволено лише GET-запити.'], 405);
}

try {
    $pdo = getPDO(); // Отримання підключення до бази даних

    if (isset($_GET['id']) && $_GET['id'] !== '') { // Отримання детальної картки одного товару
        $id = (int)$_GET['id'];
        $stmt = $pdo->prepare( // Параметризований запит з приєднанням назви категорії
            'SELECT p.id, p.name, p.category_id AS categoryId, c.name AS categoryName,
                    p.manufacturer, p.price, p.stock, p.is_new AS isNew, p.image, p.description
             FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             WHERE p.id = :id
             LIMIT 1'
        );
        $stmt->execute(['id' => $id]);
        $product = $stmt->fetch();
        if (!$product) {
            sendJson(['success' => false, 'message' => 'Товар не знайдено.'], 404);
        }
        $product['id'] = (int)$product['id']; // Нормалізація типів даних перед серіалізацією у JSON
        $product['price'] = (float)$product['price'];
        $product['stock'] = (int)$product['stock'];
        $product['isNew'] = (bool)$product['isNew'];
        sendJson(['success' => true, 'product' => $product]);
    }

    $catsStmt = $pdo->query('SELECT id, name FROM categories ORDER BY name ASC'); // Завантаження довідника категорій
    $categories = $catsStmt->fetchAll();

    $where = []; // Динамічне формування умов фільтрації та параметрів запиту
    $params = [];

    $search = trim((string)($_GET['q'] ?? '')); // Пошук за назвою або описом товару
    if ($search !== '') {
        $where[] = '(p.name LIKE :q_name OR p.description LIKE :q_desc)';
        $params['q_name'] = '%' . $search . '%';
        $params['q_desc'] = '%' . $search . '%';
    }

    $category = trim((string)($_GET['category'] ?? 'all')); // Фільтрація за категорією
    if ($category !== '' && $category !== 'all') {
        $where[] = 'p.category_id = :category';
        $params['category'] = $category;
    }

    $manufacturer = trim((string)($_GET['manufacturer'] ?? 'all')); // Фільтрація за виробником
    if ($manufacturer !== '' && $manufacturer !== 'all') {
        $where[] = 'p.manufacturer = :manufacturer';
        $params['manufacturer'] = $manufacturer;
    }

    $onlyNew = (string)($_GET['only_new'] ?? '0'); // Фільтрація лише нових надходжень
    if ($onlyNew === '1' || $onlyNew === 'true') {
        $where[] = 'p.is_new = 1';
    }

    $sql = 'SELECT p.id, p.name, p.category_id AS categoryId, c.name AS categoryName,
                   p.manufacturer, p.price, p.stock, p.is_new AS isNew, p.image, p.description
            FROM products p
            LEFT JOIN categories c ON c.id = p.category_id';
    if ($where) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }
    $sql .= ' ORDER BY p.is_new DESC, p.id ASC'; // Пріоритетне відображення новинок

    $stmt = $pdo->prepare($sql); // Виконання підготовленого запиту (захист від SQL-ін'єкцій)
    $stmt->execute($params);
    $products = $stmt->fetchAll();

    foreach ($products as &$row) { // Приведення полів товарів до коректних типів для клієнта
        $row['id'] = (int)$row['id'];
        $row['price'] = (float)$row['price'];
        $row['stock'] = (int)$row['stock'];
        $row['isNew'] = (bool)$row['isNew'];
    }
    unset($row);

    $manStmt = $pdo->query( // Формування унікального переліку виробників для фільтра
        "SELECT DISTINCT manufacturer FROM products WHERE manufacturer <> '' ORDER BY manufacturer ASC"
    );
    $manufacturers = array_values(array_filter(array_column($manStmt->fetchAll(), 'manufacturer')));

    sendJson([ // Повернення каталогу та метаданих у форматі JSON
        'success' => true,
        'categories' => $categories,
        'products' => $products,
        'manufacturers' => $manufacturers,
    ]);
} catch (Throwable $e) {
    error_log('Catalog API error: ' . $e->getMessage()); // Журналювання помилки без розкриття деталей клієнту
    sendJson(['success' => false, 'message' => 'Помилка завантаження каталогу.'], 500);
}
