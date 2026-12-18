<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <title>Інформація про автомобільні запчастини</title>
</head>
<body>
<?php
$db = mysqli_connect('127.0.0.1', 'root', 'Ola_Pu4444');
if (!$db) {
    die('Помилка з’єднання з MySQL: ' . mysqli_connect_error());
}
mysqli_set_charset($db, 'utf8mb4');

$a = mysqli_select_db($db, 'avto');
if (!$a) {
    die('Помилка вибору БД avto');
}

echo '<h3>Інформація про автомобілі</h3>';

$insertSql = "INSERT IGNORE INTO `auto` (`key`, `marka`, `year`, `color`, `cost`)
              VALUES ('A7', 'BMW', '2007-01-11', 'grey', '30000')";
if (!mysqli_query($db, $insertSql)) {
    echo '<p>error! ' . htmlspecialchars(mysqli_error($db)) . '</p>';
}

function renderDbTable(string $sql, mysqli $db): void
{
    $result = mysqli_query($db, $sql);
    if (!$result) {
        echo '<p>error! ' . htmlspecialchars(mysqli_error($db)) . '</p>';
        return;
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
}

renderDbTable('SELECT * FROM auto', $db);
echo '<br>';
renderDbTable('SELECT * FROM supplier', $db);
echo '<br>';
renderDbTable('SELECT * FROM auto_parts', $db);
echo '<br>';
renderDbTable('SELECT * FROM supply', $db);

mysqli_close($db);
?>
</body>
</html>
