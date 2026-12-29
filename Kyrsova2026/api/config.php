<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
requireAuth();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'GET') {
    sendJson(['success' => false, 'message' => 'Дозволено лише GET-запити.'], 405);
}

try {
    $pdo = getPDO();

    if (isset($_GET['id']) && $_GET['id'] !== '') {
        $id = (int)$_GET['id'];
        $stmt = $pdo->prepare(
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
        $product['id'] = (int)$product['id'];
        $product['price'] = (float)$product['price'];
        $product['stock'] = (int)$product['stock'];
        $product['isNew'] = (bool)$product['isNew'];
        sendJson(['success' => true, 'product' => $product]);
    }

    $catsStmt = $pdo->query('SELECT id, name FROM categories ORDER BY name ASC');
    $categories = $catsStmt->fetchAll();

    $where = [];
    $params = [];

    $search = trim((string)($_GET['q'] ?? ''));
    if ($search !== '') {
        $where[] = '(p.name LIKE :q_name OR p.description LIKE :q_desc)';
        $params['q_name'] = '%' . $search . '%';
        $params['q_desc'] = '%' . $search . '%';
    }

    $category = trim((string)($_GET['category'] ?? 'all'));
    if ($category !== '' && $category !== 'all') {
        $where[] = 'p.category_id = :category';
        $params['category'] = $category;
    }

    $manufacturer = trim((string)($_GET['manufacturer'] ?? 'all'));
    if ($manufacturer !== '' && $manufacturer !== 'all') {
        $where[] = 'p.manufacturer = :manufacturer';
        $params['manufacturer'] = $manufacturer;
    }

    $onlyNew = (string)($_GET['only_new'] ?? '0');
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
    $sql .= ' ORDER BY p.is_new DESC, p.id ASC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $products = $stmt->fetchAll();

    foreach ($products as &$row) {
        $row['id'] = (int)$row['id'];
        $row['price'] = (float)$row['price'];
        $row['stock'] = (int)$row['stock'];
        $row['isNew'] = (bool)$row['isNew'];
    }
    unset($row);

    $manStmt = $pdo->query(
        "SELECT DISTINCT manufacturer FROM products WHERE manufacturer <> '' ORDER BY manufacturer ASC"
    );
    $manufacturers = array_values(array_filter(array_column($manStmt->fetchAll(), 'manufacturer')));

    sendJson([
        'success' => true,
        'categories' => $categories,
        'products' => $products,
        'manufacturers' => $manufacturers,
    ]);
} catch (Throwable $e) {
    error_log('Catalog API error: ' . $e->getMessage());
    sendJson(['success' => false, 'message' => 'Помилка завантаження каталогу.'], 500);
}
