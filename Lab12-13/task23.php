<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Завдання 23</title>
</head>
<body>
<h1>Завдання 23</h1>
<?php
$valute = 2;

do {
    echo "Число " . $valute . "<br>";
    if ($valute == 4) {
        echo "Кінець циклу";
        break;
    }
    $valute += 2;
} while ($valute <= 20);
?>
</body>
</html>
