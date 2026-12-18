<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header('Location: auth.php');
    exit;
}
if (($_SESSION['user_role'] ?? 'user') !== 'admin') {
    http_response_code(403);
    echo 'Доступ заборонено: потрібні права адміністратора. <a href="catalog.php">Повернутися до каталогу</a>';
    exit;
}
?>
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Адмін-панель — Портативна електроніка</title>
  <link rel="stylesheet" href="../Lab11/styles.css">
</head>
<body>
  <div class="page-wrapper">
    <nav class="main-nav">
      <ul class="nav-list">
        <li><a href="catalog.php">Каталог товарів</a></li>
        <li><a href="admin.php" class="active">Адмін-панель</a></li>
        <li><a href="logout.php">Вийти</a></li>
      </ul>
    </nav>
    <main class="main-content">
      <section class="info-card">
        <h2>Адмін-панель</h2>
        <p>Вітаємо, <?= htmlspecialchars($_SESSION['user_name'] ?? '', ENT_QUOTES) ?>. Керування каталогом і ролями активне.</p>
      </section>
    </main>
    <footer class="site-footer">Писана Ольга &copy; 2026</footer>
  </div>
</body>
</html>
