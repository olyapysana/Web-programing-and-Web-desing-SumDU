<?php
require_once __DIR__ . '/functions.php';

$db = mysqli_connect('127.0.0.1', 'root', 'Ola_Pu4444', 'portable_electronics');
if (!$db) {
    die('Помилка підключення до MySQL: ' . mysqli_connect_error());
}
mysqli_set_charset($db, 'utf8mb4');

$message = '';
$isError = false;

// Видалення товару
if (isset($_GET['delete'])) {
    $delId = (int) $_GET['delete'];
    if ($delId > 0) {
        $stmt = mysqli_prepare($db, 'DELETE FROM goods WHERE goodsid = ?');
        mysqli_stmt_bind_param($stmt, 'i', $delId);
        if (mysqli_stmt_execute($stmt)) {
            $message = "Товар #{$delId} видалено з бази даних.";
        } else {
            $message = 'Помилка видалення товару: ' . mysqli_error($db);
            $isError = true;
        }
        mysqli_stmt_close($stmt);
    }
}

// Додавання або редагування товару
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['save_product'])) {
    $editId = (int) ($_POST['goodsid'] ?? 0);
    $nameModel = trim($_POST['namemodel'] ?? '');
    $catId = (int) ($_POST['catid'] ?? 0);
    $manufacturer = trim($_POST['manufacturer'] ?? '');
    $price = (float) ($_POST['price'] ?? 0);
    $stock = (int) ($_POST['stock'] ?? 0);
    $description = trim($_POST['description'] ?? '');
    $isNew = isset($_POST['is_new']) ? 1 : 0;
    $imagePath = trim($_POST['existing_image'] ?? 'images/smartphone.jpg');

    if ($nameModel === '' || $catId <= 0 || $manufacturer === '' || $price < 0 || $stock < 0) {
        $message = 'Заповніть усі обов’язкові поля коректно.';
        $isError = true;
    } else {
        if (isset($_FILES['image_file']) && ($_FILES['image_file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $uploadRes = uploadProductImage($_FILES['image_file'], __DIR__ . '/images');
            if (!$uploadRes['ok']) {
                $message = $uploadRes['error'];
                $isError = true;
            } else {
                $imagePath = $uploadRes['path'];
            }
        }

        if (!$isError) {
            if ($editId > 0) {
                $stmt = mysqli_prepare(
                    $db,
                    'UPDATE goods
                     SET namemodel = ?, catid = ?, manufacturer = ?, image = ?, price = ?, stock = ?, is_new = ?, description = ?
                     WHERE goodsid = ?'
                );
                mysqli_stmt_bind_param(
                    $stmt,
                    'sissdiisi',
                    $nameModel,
                    $catId,
                    $manufacturer,
                    $imagePath,
                    $price,
                    $stock,
                    $isNew,
                    $description,
                    $editId
                );
                if (mysqli_stmt_execute($stmt)) {
                    $message = "Товар #{$editId} успішно оновлено.";
                } else {
                    $message = 'Помилка оновлення товару: ' . mysqli_error($db);
                    $isError = true;
                }
                mysqli_stmt_close($stmt);
            } else {
                $stmt = mysqli_prepare(
                    $db,
                    'INSERT INTO goods (namemodel, catid, manufacturer, image, price, stock, is_new, description)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
                );
                mysqli_stmt_bind_param(
                    $stmt,
                    'sissdiis',
                    $nameModel,
                    $catId,
                    $manufacturer,
                    $imagePath,
                    $price,
                    $stock,
                    $isNew,
                    $description
                );
                if (mysqli_stmt_execute($stmt)) {
                    $message = 'Новий товар успішно додано до бази даних!';
                } else {
                    $message = 'Помилка додавання товару: ' . mysqli_error($db);
                    $isError = true;
                }
                mysqli_stmt_close($stmt);
            }
        }
    }
}

$editing = null;
if (isset($_GET['edit'])) {
    $editTargetId = (int) $_GET['edit'];
    if ($editTargetId > 0) {
        $stmt = mysqli_prepare($db, 'SELECT * FROM goods WHERE goodsid = ?');
        mysqli_stmt_bind_param($stmt, 'i', $editTargetId);
        mysqli_stmt_execute($stmt);
        $resEdit = mysqli_stmt_get_result($stmt);
        $editing = mysqli_fetch_assoc($resEdit) ?: null;
        mysqli_stmt_close($stmt);
    }
}

$categories = [];
$catRes = mysqli_query($db, 'SELECT catid, catname FROM categories ORDER BY catid ASC');
while ($row = mysqli_fetch_assoc($catRes)) {
    $categories[] = $row;
}

$goods = [];
$goodsRes = mysqli_query(
    $db,
    'SELECT g.*, c.catname
     FROM goods g
     LEFT JOIN categories c ON g.catid = c.catid
     ORDER BY g.goodsid ASC'
);
while ($row = mysqli_fetch_assoc($goodsRes)) {
    $goods[] = $row;
}
?>
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <title>Адмін-панель (PHP + MySQL) — Портативна електроніка</title>
  <link rel="stylesheet" href="styles.css">
  <link rel="stylesheet" href="admin.css">
</head>
<body>
  <div class="page-wrapper">
    <header class="site-header">
      <img src="images/header-banner.jpg" alt="Банер" class="header-banner-img">
      <div class="header-overlay">
        <h1>Магазин «Портативна електроніка»</h1>
        <p class="header-subtitle">Адміністрування каталогу (PHP + MySQL)</p>
      </div>
    </header>

    <nav class="main-nav">
      <ul class="nav-list">
        <li><a href="index.html#home">Головна</a></li>
        <li><a href="catalog.html">Каталог товарів</a></li>
        <li><a href="admin.html">Адмін-панель (JS)</a></li>
        <li><a href="admin_db.php" class="active">Адмін-панель (PHP/MySQL)</a></li>
      </ul>
    </nav>

    <main class="main-content">
      <?php if ($message !== ''): ?>
        <p class="auth-message" style="color: <?= $isError ? '#991b1b' : '#166534' ?>; font-weight: bold;">
          <?= htmlspecialchars($message) ?>
        </p>
      <?php endif; ?>

      <section class="info-card">
        <h2><?= $editing ? 'Редагувати товар #' . (int) $editing['goodsid'] : 'Додати товар' ?></h2>

        <form method="post" action="admin_db.php" enctype="multipart/form-data">
          <input type="hidden" name="goodsid" value="<?= (int) ($editing['goodsid'] ?? 0) ?>">
          <input type="hidden" name="existing_image" value="<?= htmlspecialchars($editing['image'] ?? 'images/smartphone.jpg') ?>">

          <div class="form-row-2">
            <div class="form-group">
              <label for="namemodel">Назва товару</label>
              <input id="namemodel" name="namemodel" required value="<?= htmlspecialchars($editing['namemodel'] ?? '') ?>">
            </div>

            <div class="form-group">
              <label for="manufacturer">Виробник</label>
              <input id="manufacturer" name="manufacturer" required value="<?= htmlspecialchars($editing['manufacturer'] ?? '') ?>">
            </div>

            <div class="form-group">
              <label for="catid">Категорія</label>
              <select id="catid" name="catid" required>
                <?php foreach ($categories as $cat): ?>
                  <option value="<?= (int) $cat['catid'] ?>"
                    <?= ((int) ($editing['catid'] ?? 0) === (int) $cat['catid']) ? 'selected' : '' ?>>
                    <?= htmlspecialchars($cat['catname']) ?>
                  </option>
                <?php endforeach; ?>
              </select>
            </div>

            <div class="form-group">
              <label for="image_file">Фото товару (завантаження на сервер)</label>
              <input type="file" id="image_file" name="image_file" accept="image/*">
            </div>

            <div class="form-group">
              <label for="price">Ціна (грн)</label>
              <input type="number" step="0.01" min="0" id="price" name="price" required value="<?= htmlspecialchars($editing['price'] ?? '') ?>">
            </div>

            <div class="form-group">
              <label for="stock">Наявність (шт.)</label>
              <input type="number" min="0" id="stock" name="stock" required value="<?= htmlspecialchars($editing['stock'] ?? '1') ?>">
            </div>
          </div>

          <div class="form-group">
            <label for="description">Опис</label>
            <input id="description" name="description" required value="<?= htmlspecialchars($editing['description'] ?? '') ?>">
          </div>

          <label class="check-label">
            <input type="checkbox" name="is_new" value="1" <?= !empty($editing['is_new']) ? 'checked' : '' ?>> Новинка
          </label>

          <div class="info-actions">
            <button type="submit" name="save_product" class="btn btn-primary btn-sm">
              <?= $editing ? 'Оновити товар' : 'Зберегти товар' ?>
            </button>
            <?php if ($editing): ?>
              <a href="admin_db.php" class="btn btn-secondary btn-sm">Скасувати</a>
            <?php endif; ?>
          </div>
        </form>
      </section>

      <section class="info-card">
        <h2>Товари у базі даних (<?= count($goods) ?>)</h2>
        <div class="tbl-wrap">
          <table class="adm-tbl">
            <thead>
              <tr>
                <th>ID</th>
                <th>Фото</th>
                <th>Назва</th>
                <th>Категорія</th>
                <th>Виробник</th>
                <th>Ціна</th>
                <th>Наявність</th>
                <th>Дії</th>
              </tr>
            </thead>
            <tbody>
              <?php foreach ($goods as $item): ?>
                <tr>
                  <td><?= (int) $item['goodsid'] ?></td>
                  <td>
                    <img src="<?= htmlspecialchars($item['image']) ?>"
                         alt="<?= htmlspecialchars($item['namemodel']) ?>"
                         style="width:48px; height:36px; object-fit:cover; border-radius:6px;">
                  </td>
                  <td><?= htmlspecialchars($item['namemodel']) ?><?= !empty($item['is_new']) ? ' (Новинка)' : '' ?></td>
                  <td><?= htmlspecialchars($item['catname'] ?? '') ?></td>
                  <td><?= htmlspecialchars($item['manufacturer']) ?></td>
                  <td><?= number_format((float) $item['price'], 2, '.', ' ') ?> грн</td>
                  <td><?= (int) $item['stock'] ?> шт.</td>
                  <td>
                    <a href="admin_db.php?edit=<?= (int) $item['goodsid'] ?>" class="btn btn-secondary btn-sm">Редагувати</a>
                    <a href="admin_db.php?delete=<?= (int) $item['goodsid'] ?>"
                       class="btn btn-secondary btn-sm"
                       onclick="return confirm('Видалити цей товар?');">Видалити</a>
                  </td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      </section>
    </main>

    <footer class="site-footer">Писана Ольга &copy; 2026</footer>
  </div>
</body>
</html>
