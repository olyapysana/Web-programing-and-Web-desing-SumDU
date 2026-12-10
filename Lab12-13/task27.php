<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Завдання 27</title>
</head>
<body>
<h1>Завдання 27</h1>
<?php

$N = [
    [10, 12, 14, 16, 18],
    [20, 22, 24, 26, 28],
    [30, 32, 34, 36, 4],
    [12, 16, 20, 24, 28],
    [8,  10, 12, 14, 16]
];

$x = $N[2][4];

$result = [];
foreach ($N as $rowIndex => $row) {
    foreach ($row as $colIndex => $val) {
        $result[$rowIndex][$colIndex] = round($val / $x, 2);
    }
}

echo "<strong>Елемент x [2; 4] = $x</strong><br><br>";

echo "<strong>Початковий масив N (5x5):</strong><br>";
foreach ($N as $row) {
    echo implode(" &nbsp; ", $row) . "<br>";
}

echo "<br><strong>Новий масив (елементи поділені на $x):</strong><br>";
foreach ($result as $row) {
    echo implode(" &nbsp; ", $row) . "<br>";
}
?>
</body>
</html>
