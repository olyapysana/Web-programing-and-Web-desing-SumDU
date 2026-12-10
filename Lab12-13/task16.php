<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Використання оператора if</title>
</head>
<body>
    <h1>Використання оператора if</h1>
    <?php
    $minutes = 4;

    if ($minutes > 3) {
        echo "Ваш час вичерпано!<BR>";
        echo "Будь ласка, покладіть слухавку.";
        $hang_up_now = true;
    }
    ?>
</body>
</html>
