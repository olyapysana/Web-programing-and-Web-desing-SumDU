<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Завдання 18</title>
</head>
<body>
<h1>Завдання 18</h1>
<?php
$temp = 25;

switch (true) {
    case ($temp >= 23 && $temp <= 26):
        echo "Приємна погода";
        break;
    case ($temp >= 27 && $temp <= 30):
        echo "Все ще приємна погода";
        break;
    case ($temp >= 31 && $temp <= 33):
        echo "Становится жарковато";
        break;
}
?>
</body>
</html>
