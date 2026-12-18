<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <title>Інформація про автомобілі</title>
</head>
<body>
<?php
$db = mysqli_connect('localhost', 'root', 'Ola_Pu4444');
if (!$db) {
    die('Помилка з’єднання з MySQL: ' . mysqli_connect_error());
}
mysqli_set_charset($db, 'utf8mb4');

$a = mysqli_select_db($db, 'avto');
if (!$a) {
    die('Помилка вибору БД avto');
}

echo '<h3>Інформація про автомобілі</h3>';

$ggg = 'SELECT * FROM auto';
$result = mysqli_query($db, $ggg);
if (!$result) {
    die('Помилка запиту: ' . mysqli_error($db));
}

echo '<table border="3">';
$p = 1;
while ($myrow = mysqli_fetch_array($result, MYSQLI_ASSOC)) {
    if ($p === 1) {
        echo '<tr>';
        foreach ($myrow as $ind => $buf) {
            echo '<td>' . htmlspecialchars((string) $ind) . '</td>';
        }
        echo '</tr>';
        $p = 2;
    }

    echo '<tr>';
    foreach ($myrow as $buf) {
        echo '<td>' . htmlspecialchars((string) $buf) . '</td>';
    }
    echo '</tr>';
}
echo '</table>';

mysqli_close($db);
?>
</body>
</html>
