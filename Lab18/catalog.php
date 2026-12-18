<?php
session_start();
if (!isset($_SESSION['user_id'])) {
    header('Location: auth.php');
    exit;
}
$role = $_SESSION['user_role'] ?? 'user';
$name = htmlspecialchars($_SESSION['user_name'] ?? '', ENT_QUOTES);
?>
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Каталог — Портативна електроніка</title>
  <link rel="stylesheet" href="../Lab11/styles.css">
  <link rel="stylesheet" href="../Lab11/catalog.css">
</head>
<body>
  <div class="page-wrapper">
    <nav class="main-nav">
      <ul class="nav-list">
        <li><a href="catalog.php" class="active">Каталог товарів</a></li>
        <li><a href="#cartSection">Кошик</a></li>
        <?php if ($role === 'admin'): ?>
          <li><a href="admin.php">Адмін-панель</a></li>
        <?php endif; ?>
        <li><a href="logout.php">Вийти (<?= $name ?>)</a></li>
      </ul>
    </nav>
    <main class="main-content">
      <section class="info-card">
        <h2>Каталог портативної електроніки</h2>
        <p>
          <?php if ($role === 'admin'): ?>
            Режим адміністратора: доступне керування товарами, категоріями та користувачами.
          <?php else: ?>
            Режим покупця: доступні пошук, фільтрація каталогу та кошик.
          <?php endif; ?>
        </p>
      </section>
      <aside class="info-card" id="cartSection">
        <h3>Кошик</h3>
        <p>Сесія активна для <?= $name ?>.</p>
      </aside>
    </main>
    <footer class="site-footer">Писана Ольга &copy; 2026</footer>
  </div>
</body>
</html>
