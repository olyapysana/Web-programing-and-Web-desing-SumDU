<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Завдання 29</title>
</head>
<body>
<h1>Завдання 29</h1>
<?php
$text = "Сьогодні чудовий день для програмування та нових ідей";
$fontSize = 5;

function printFormattedText(string $str, int $size): void {
    $parts = explode(" ", trim($str));
    $formatted = implode("_", $parts);
    echo "<font size=\"{$size}\">" . htmlspecialchars($formatted) . "</font>";
}

printFormattedText($text, $fontSize);
?>
</body>
</html>
