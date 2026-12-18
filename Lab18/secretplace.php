<?php
session_start();
if (!isset($_SESSION['logged_user'])) {
    header("Location: index.php");
    exit;
}
?>
<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Закрита сторінка</title>
</head>
<body>
    Вітаємо, <?php echo htmlspecialchars($_SESSION['logged_user'], ENT_QUOTES); ?>, ви перейшли на закриту сторінку сайта!!! :)
    <form action="logout.php" method="post" style="display:inline;">
        <button type="submit">Logout</button>
    </form>
</body>
</html>
