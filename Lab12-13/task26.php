<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Завдання 26</title>
</head>
<body>
<h1>Завдання 26</h1>
<?php
$sum = 0;
for ($i = 500; $i <= 1000; $i += 5) {
    $sum += $i;
}
echo "Сума чисел, кратних 5, від 500 до 1000: " . $sum . "<br>";

$N = 300;
$n = 1;
$res = 4;

while (pow(4, $n + 1) < $N) {
    $n++;
    $res = pow(4, $n);
}
echo "Найбільше число 4^n < $N: " . $res . " (при n = $n)";
?>
</body>
</html>
