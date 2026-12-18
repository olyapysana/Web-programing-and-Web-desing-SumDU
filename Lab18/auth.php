<?php
session_start();
require 'db.php';

$error = '';
$success = '';
$mode = $_POST['mode'] ?? 'login';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($mode === 'register') {
        $name = trim($_POST['name'] ?? '');
        $email = trim($_POST['email'] ?? '');
        $password = (string)($_POST['password'] ?? '');
        $confirm = (string)($_POST['confirm_password'] ?? '');

        if (mb_strlen($name) < 4) {
            $error = 'Логін має містити щонайменше 4 символи.';
        } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $error = 'Введіть коректну електронну пошту.';
        } elseif (mb_strlen($password) < 6 || !preg_match('/[A-Za-zА-Яа-яІіЇїЄє]/u', $password) || !preg_match('/\d/', $password)) {
            $error = 'Пароль має бути від 6 символів і містити літери та цифри.';
        } elseif ($password !== $confirm) {
            $error = 'Паролі не збігаються.';
        } else {
            $hash = password_hash($password, PASSWORD_DEFAULT);
            try {
                $stmt = $pdo->prepare(
                    'INSERT INTO USER (Name, Password, `E-mail`, Role) VALUES (:name, :pass, :email, :role)'
                );
                $stmt->execute([
                    'name' => $name,
                    'pass' => $hash,
                    'email' => $email,
                    'role' => 'user',
                ]);
                $success = 'Реєстрація успішна! Тепер увійдіть у свій акаунт.';
                $mode = 'login';
            } catch (PDOException $e) {
                $error = 'Користувач з таким E-mail уже зареєстрований.';
            }
        }
    } else {
        $email = trim($_POST['email'] ?? '');
        $password = (string)($_POST['password'] ?? '');

        if ($email === '' || $password === '') {
            $error = 'Заповніть електронну пошту та пароль.';
        } else {
            $stmt = $pdo->prepare(
                'SELECT ID, Name, Password, `E-mail`, Role FROM USER WHERE `E-mail` = :email LIMIT 1'
            );
            $stmt->execute(['email' => $email]);
            $user = $stmt->fetch();

            if ($user && password_verify($password, $user['Password'])) {
                session_regenerate_id(true);
                $_SESSION['user_id'] = (int)$user['ID'];
                $_SESSION['user_name'] = $user['Name'];
                $_SESSION['user_email'] = $user['E-mail'];
                $_SESSION['user_role'] = $user['Role'];

                header('Location: ' . ($user['Role'] === 'admin' ? 'admin.php' : 'catalog.php'));
                exit;
            }
            $error = 'Невірна електронна пошта або пароль.';
        }
    }
}

$currentRole = $_SESSION['user_role'] ?? null;
?>
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Вхід / Реєстрація — Портативна електроніка</title>
  <link rel="stylesheet" href="../Lab11/styles.css">
</head>
<body>
  <div class="page-wrapper">
    <nav class="main-nav">
      <ul class="nav-list">
        <li><a href="catalog.php">Каталог товарів</a></li>
        <?php if ($currentRole === 'admin'): ?>
          <li><a href="admin.php">Адмін-панель</a></li>
        <?php endif; ?>
        <li><a href="auth.php" class="active">Вхід / Реєстрація</a></li>
        <?php if ($currentRole !== null): ?>
          <li><a href="logout.php">Вийти</a></li>
        <?php endif; ?>
      </ul>
    </nav>

    <main class="main-content">
      <div class="auth-container">
        <div class="auth-tabs">
          <button type="button" id="tabLoginBtn" class="auth-tab-btn <?= $mode === 'login' ? 'active' : '' ?>">Вхід</button>
          <button type="button" id="tabRegisterBtn" class="auth-tab-btn <?= $mode === 'register' ? 'active' : '' ?>">Реєстрація</button>
        </div>

        <section id="loginSection" class="auth-box <?= $mode === 'register' ? 'hidden' : '' ?>">
          <h2>Вхід до облікового запису</h2>
          <?php if ($mode === 'login' && $error): ?>
            <p class="auth-message" style="color:#991b1b;"><?= htmlspecialchars($error, ENT_QUOTES) ?></p>
          <?php endif; ?>
          <?php if ($success): ?>
            <p class="auth-message" style="color:#166534;"><?= htmlspecialchars($success, ENT_QUOTES) ?></p>
          <?php endif; ?>
          <form method="post" action="auth.php">
            <input type="hidden" name="mode" value="login">
            <div class="form-group">
              <label for="loginEmail">Електронна пошта:</label>
              <input type="email" id="loginEmail" name="email" required>
            </div>
            <div class="form-group">
              <label for="loginPassword">Пароль:</label>
              <input type="password" id="loginPassword" name="password" required>
            </div>
            <button type="submit" class="btn btn-primary auth-submit-btn">Увійти</button>
          </form>
        </section>

        <section id="registerSection" class="auth-box <?= $mode === 'register' ? '' : 'hidden' ?>">
          <h2>Реєстрація покупця</h2>
          <?php if ($mode === 'register' && $error): ?>
            <p class="auth-message" style="color:#991b1b;"><?= htmlspecialchars($error, ENT_QUOTES) ?></p>
          <?php endif; ?>
          <form method="post" action="auth.php">
            <input type="hidden" name="mode" value="register">
            <div class="form-group">
              <label for="regLogin">Логін:</label>
              <input type="text" id="regLogin" name="name" minlength="4" required>
            </div>
            <div class="form-group">
              <label for="regEmail">Електронна пошта:</label>
              <input type="email" id="regEmail" name="email" required>
            </div>
            <div class="form-group">
              <label for="regPassword">Пароль:</label>
              <input type="password" id="regPassword" name="password" minlength="6" required>
            </div>
            <div class="form-group">
              <label for="regConfirmPassword">Підтвердження пароля:</label>
              <input type="password" id="regConfirmPassword" name="confirm_password" minlength="6" required>
            </div>
            <button type="submit" class="btn btn-primary auth-submit-btn">Зареєструватися</button>
          </form>
        </section>
      </div>
    </main>

    <footer class="site-footer">Писана Ольга &copy; 2026</footer>
  </div>

  <script>
    const tabLogin = document.getElementById('tabLoginBtn');
    const tabReg = document.getElementById('tabRegisterBtn');
    const loginSec = document.getElementById('loginSection');
    const regSec = document.getElementById('registerSection');
    tabLogin.addEventListener('click', () => {
      tabLogin.classList.add('active'); tabReg.classList.remove('active');
      loginSec.classList.remove('hidden'); regSec.classList.add('hidden');
    });
    tabReg.addEventListener('click', () => {
      tabReg.classList.add('active'); tabLogin.classList.remove('active');
      regSec.classList.remove('hidden'); loginSec.classList.add('hidden');
    });
  </script>
</body>
</html>
