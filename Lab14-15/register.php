<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Реєстрація — Портативна електроніка</title>
</head>
<body>
<h1>Реєстрація користувача</h1>

<?php
$registeredUsers = [];

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $user = [
        "username" => trim($_POST["username"] ?? ""),
        "email"    => trim($_POST["email"] ?? ""),
        "password" => $_POST["password"] ?? ""
    ];

    $registeredUsers[] = $user;

    echo "<h2>Дані реєстрації:</h2>";
    echo "Логін: " . htmlspecialchars($user["username"]) . "<br>";
    echo "Email: " . htmlspecialchars($user["email"]) . "<br>";
    echo "Пароль: " . htmlspecialchars($user["password"]) . "<br>";

    echo "<h3>Масив \$registeredUsers:</h3>";
    echo "<pre>";
    print_r($registeredUsers);
    echo "</pre>";
}
?>

<form method="post" action="register.php">
    Логін: <input type="text" name="username" required><br><br>
    Email: <input type="email" name="email" required><br><br>
    Пароль: <input type="password" name="password" required><br><br>
    <input type="submit" value="Зареєструватися">
</form>

<p>
    <a href="login.php">Перейти до авторизації</a> |
    <a href="add_product.php">Додавання товару</a>
</p>
</body>
</html>
