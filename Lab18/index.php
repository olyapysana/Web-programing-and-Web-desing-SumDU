<?php
session_start();
if (isset($_SESSION['logged_user'])) {
    header("Location: secretplace.php");
    exit;
}
?>
<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Введіть пароль</title>
</head>
<body>
    <form action="authorize.php" method="post">
        Логін: <input type="text" name="user_name" required><br>
        Пароль: <input type="password" name="user_pass" required><br>
        <input type="submit" name="Submit" value="Увійти">
    </form>
    <?php if (isset($_SESSION['logged_user'])): ?>
        <form action="logout.php" method="post" style="margin-top: 10px;">
            <button type="submit">Logout</button>
        </form>
    <?php endif; ?>
</body>
</html>
