<?php
session_start();

$login = $_POST['user_name'] ?? '';
$pass  = $_POST['user_pass'] ?? '';

if ($login === 'user' && $pass === '111') {
    session_regenerate_id(true);
    $_SESSION['logged_user'] = $login;
    header("Location: secretplace.php");
    exit;
}
?>
<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Помилка входу</title>
</head>
<body>
    <p>Ви ввели неправильний пароль!</p>
    <a href="index.php">Повернутися до форми входу</a>
</body>
</html>
