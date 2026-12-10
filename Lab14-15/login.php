<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Авторизація — Портативна електроніка</title>
</head>
<body>
<h1>Авторизація користувача</h1>

<?php
$loginAttempts = [];

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $auth = [
        "login"    => trim($_POST["login"] ?? ""),
        "password" => $_POST["password"] ?? ""
    ];

    $loginAttempts[] = $auth;

    echo "<h2>Дані авторизації:</h2>";
    echo "Логін або Email: " . htmlspecialchars($auth["login"]) . "<br>";
    echo "Пароль: " . htmlspecialchars($auth["password"]) . "<br>";

    echo "<h3>Масив \$loginAttempts:</h3>";
    echo "<pre>";
    print_r($loginAttempts);
    echo "</pre>";
}
?>

<form method="post" action="login.php">
    Логін або Email: <input type="text" name="login" required><br><br>
    Пароль: <input type="password" name="password" required><br><br>
    <input type="submit" value="Увійти">
</form>

<p>
    <a href="register.php">Перейти до реєстрації</a> |
    <a href="add_product.php">Додавання товару</a>
</p>
</body>
</html>
