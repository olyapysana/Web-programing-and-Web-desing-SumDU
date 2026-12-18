<?php
session_start();
$_SESSION['temperature'] = "36.6";
?>
<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Передача ідентифікатора сеансу без cookies</title>
</head>
<body>
    <center>
        <h1>Передача ідентифікатора сеансу без cookies</h1>
        <?php echo "Температура: " . $_SESSION['temperature']; ?><br>
        Для відображення температури на наступній сторінці натисніть OK:<br>
        <form action="phpsession2.php" method="POST">
            <input type="hidden" name="PHPSESSID" value="<?php echo htmlspecialchars(session_id(), ENT_QUOTES); ?>">
            <input type="submit" value="OK">
        </form>
    </center>
</body>
</html>
