<?php
declare(strict_types=1); // Активація суворої типізації

require_once __DIR__ . '/config.php'; // Підключення конфігурації (PDO, сесії, допоміжні функції)

requireAdmin(); // Авторизаційна перевірка прав адміністратора на боці сервера

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$data = getRequestData();
$action = (string)($_GET['action'] ?? ($data['action'] ?? '')); // Визначення запитуваної дії

function slugifyCategoryId(string $name): string // Генерація ідентифікатора категорії у форматі slug
{
    $lower = mb_strtolower(trim($name), 'UTF-8');
    $slug = preg_replace('/[^a-zа-яіїєґ0-9]+/u', '-', $lower) ?? '';
    $slug = trim($slug, '-');
    return $slug !== '' ? $slug : 'category-' . time();
}

function resolveUploadedProductImage(string $fallbackImage): string // Валідація та збереження зображення товару
{
    $cleanFallback = trim($fallbackImage) !== '' ? trim($fallbackImage) : 'images/smartphone.jpg';

    if (
        empty($_FILES['image_file']) ||
        !is_array($_FILES['image_file']) ||
        (int)($_FILES['image_file']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE
    ) {
        return $cleanFallback;
    }

    $file = $_FILES['image_file'];
    if ((int)($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        sendJson(['success' => false, 'message' => 'Помилка завантаження файлу зображення.'], 400);
    }

    $size = (int)($file['size'] ?? 0);
    if ($size <= 0 || $size > 5 * 1024 * 1024) { // Обмеження максимального розміру файлу (5 МБ)
        sendJson(['success' => false, 'message' => 'Розмір файлу має бути до 5 МБ.'], 422);
    }

    $tmpName = (string)($file['tmp_name'] ?? '');
    if ($tmpName === '' || !is_uploaded_file($tmpName)) {
        sendJson(['success' => false, 'message' => 'Некоректний завантажений файл.'], 400);
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE); // Перевірка фактичного MIME-типу вмісту файлу
    $mime = (string)$finfo->file($tmpName);
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
    if (!isset($allowed[$mime])) {
        sendJson(['success' => false, 'message' => 'Дозволено лише JPG, PNG, WEBP або GIF.'], 422);
    }

    $imagesDir = dirname(__DIR__) . '/images';
    if (!is_dir($imagesDir) && !mkdir($imagesDir, 0775, true)) {
        sendJson(['success' => false, 'message' => 'Не вдалося створити каталог images.'], 500);
    }

    $filename = 'prod_' . bin2hex(random_bytes(6)) . '.' . $allowed[$mime]; // Формування унікального імені файлу
    if (!move_uploaded_file($tmpName, $imagesDir . '/' . $filename)) {
        sendJson(['success' => false, 'message' => 'Не вдалося зберегти файл на сервері.'], 500);
    }

    return 'images/' . $filename;
}

try {
    $pdo = getPDO();

    if ($action === 'create_category' && $method === 'POST') { // Створення нової категорії товарів
        $name = trim((string)($data['name'] ?? ''));
        if (mb_strlen($name) < 2) {
            sendJson(['success' => false, 'message' => 'Назва категорії має містити мінімум 2 символи.'], 422);
        }

        $check = $pdo->prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(:name) LIMIT 1'); // Перевірка на дублювання назви
        $check->execute(['name' => $name]);
        if ($check->fetch()) {
            sendJson(['success' => false, 'message' => 'Така категорія вже існує.'], 409);
        }

        $id = slugifyCategoryId($name);
        $idCheck = $pdo->prepare('SELECT id FROM categories WHERE id = :id LIMIT 1');
        $idCheck->execute(['id' => $id]);
        if ($idCheck->fetch()) {
            $id .= '-' . random_int(100, 999);
        }

        $stmt = $pdo->prepare('INSERT INTO categories (id, name) VALUES (:id, :name)');
        $stmt->execute(['id' => $id, 'name' => $name]);
        sendJson(['success' => true, 'category' => ['id' => $id, 'name' => $name]], 201);
    }

    if ($action === 'delete_category' && $method === 'POST') { // Видалення категорії за ідентифікатором
        $id = trim((string)($data['id'] ?? ''));
        if ($id === '') {
            sendJson(['success' => false, 'message' => 'Не вказано категорію.'], 422);
        }

        $cntStmt = $pdo->prepare('SELECT COUNT(*) AS cnt FROM products WHERE category_id = :id'); // Перевірка наявності пов'язаних товарів
        $cntStmt->execute(['id' => $id]);
        if ((int)($cntStmt->fetch()['cnt'] ?? 0) > 0) {
            sendJson(['success' => false, 'message' => 'Неможливо видалити категорію, до якої прив’язані товари.'], 409);
        }

        $stmt = $pdo->prepare('DELETE FROM categories WHERE id = :id');
        $stmt->execute(['id' => $id]);
        sendJson(['success' => true, 'message' => 'Категорію видалено.']);
    }

    if (($action === 'create_product' || $action === 'update_product') && $method === 'POST') { // Додавання або оновлення картки товару
        $name = trim((string)($data['name'] ?? ''));
        $manufacturer = trim((string)($data['manufacturer'] ?? ''));
        $categoryId = trim((string)($data['categoryId'] ?? $data['category_id'] ?? ''));
        $description = trim((string)($data['description'] ?? ''));
        $price = (float)($data['price'] ?? -1);
        $stock = (int)($data['stock'] ?? -1);
        $isNew = !empty($data['isNew']) || !empty($data['is_new']) ? 1 : 0;

        $image = resolveUploadedProductImage(trim((string)($data['image'] ?? 'images/smartphone.jpg')));

        if ($name === '' || $manufacturer === '' || $categoryId === '' || $image === '' || $price < 0 || $stock < 0) { // Валідація вхідних параметрів
            sendJson(['success' => false, 'message' => 'Перевірте правильність заповнення всіх полів товару.'], 422);
        }

        $catStmt = $pdo->prepare('SELECT id FROM categories WHERE id = :id LIMIT 1'); // Перевірка існування обраної категорії
        $catStmt->execute(['id' => $categoryId]);
        if (!$catStmt->fetch()) {
            sendJson(['success' => false, 'message' => 'Обрана категорія не існує.'], 422);
        }

        if ($action === 'create_product') {
            $stmt = $pdo->prepare(
                'INSERT INTO products (name, category_id, manufacturer, price, stock, is_new, image, description)
                 VALUES (:name, :category_id, :manufacturer, :price, :stock, :is_new, :image, :description)'
            );
            $stmt->execute([
                'name' => $name, 'category_id' => $categoryId, 'manufacturer' => $manufacturer,
                'price' => $price, 'stock' => $stock, 'is_new' => $isNew, 'image' => $image, 'description' => $description,
            ]);
            sendJson(['success' => true, 'id' => (int)$pdo->lastInsertId(), 'image' => $image], 201);
        }

        $id = (int)($data['id'] ?? 0);
        if ($id <= 0) {
            sendJson(['success' => false, 'message' => 'Некоректний ID товару.'], 422);
        }

        $stmt = $pdo->prepare(
            'UPDATE products
             SET name = :name, category_id = :category_id, manufacturer = :manufacturer, price = :price,
                 stock = :stock, is_new = :is_new, image = :image, description = :description
             WHERE id = :id'
        );
        $stmt->execute([
            'id' => $id, 'name' => $name, 'category_id' => $categoryId, 'manufacturer' => $manufacturer,
            'price' => $price, 'stock' => $stock, 'is_new' => $isNew, 'image' => $image, 'description' => $description,
        ]);
        sendJson(['success' => true, 'id' => $id, 'image' => $image]);
    }

    if ($action === 'delete_product' && $method === 'POST') { // Видалення товару з каталогу
        $id = (int)($data['id'] ?? 0);
        if ($id <= 0) {
            sendJson(['success' => false, 'message' => 'Некоректний ID товару.'], 422);
        }

        $stmt = $pdo->prepare('DELETE FROM products WHERE id = :id');
        $stmt->execute(['id' => $id]);
        sendJson(['success' => true, 'message' => 'Товар видалено.']);
    }

    sendJson(['success' => false, 'message' => 'Невідома дія.'], 400);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) { // Відкат активної транзакції у разі винятку
        $pdo->rollBack();
    }
    error_log('Admin API error: ' . $e->getMessage());
    sendJson(['success' => false, 'message' => 'Помилка сервера під час операції.'], 500);
}
