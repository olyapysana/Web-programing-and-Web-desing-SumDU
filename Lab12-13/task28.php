<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Завдання 28</title>
</head>
<body>
<h1>Завдання 28</h1>
<?php
$students = [
    "Єлек"       => 88.5,
    "Борзаниця"  => 91.0,
    "Ганжара"    => 82.4,
    "Грінченко"  => 84.2,
    "Зякун"      => 81.8,
    "Лозовська"  => 94.5,
    "Лєпіхін"    => 83.0,
    "Медведь"    => 89.6,
    "Мізерний"   => 80.5,
    "Писана"     => 95.2,
    "Пушкар"     => 90.0,
    "Сагайдак"   => 81.3,
    "Снаговська" => 92.4,
    "Статівка"   => 86.7,
    "Тахтай"     => 85.1
];

function printStudentsTable(array $data): void {
    echo "<table border='1'>";
    echo "<tr><th>Прізвище</th><th>Середній бал</th></tr>";
    foreach ($data as $surname => $avg) {
        echo "<tr><td>" . htmlspecialchars($surname) . "</td><td>" . $avg . "</td></tr>";
    }
    echo "</table>";
}

function getGroupAverage(array $data): float {
    if (empty($data)) {
        return 0.0;
    }
    return round(array_sum($data) / count($data), 2);
}

printStudentsTable($students);


$groupAverage = getGroupAverage($students);
file_put_contents(__DIR__ . "/group_avg.txt", "Середній бал групи: " . $groupAverage . PHP_EOL);

echo "<strong>Середній бал групи:</strong> " . $groupAverage;
?>
</body>
</html>
