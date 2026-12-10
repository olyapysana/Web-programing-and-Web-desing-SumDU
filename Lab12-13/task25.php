<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Завдання 25</title>
</head>
<body>
<h1>Завдання 25 (Варіант 12)</h1>
<?php
$a = 4;
$b = 6;

if ($a < $b) {
    $x = $b / $a + 1;
} elseif ($a == $b) {
    $x = 25;
} else {
    $x = (pow($a, 3) - 5) / $b;
}

echo "a = $a, b = $b<br>";
echo "X = $x";
?>
</body>
</html>
