<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Присвоєння значень змінним</title>
</head>
<body>
    <center>
        <font color="green"><h1>Присвоєння значення змінним</h1></font>
    </center>
    <font size="5">
        <?php
        echo "Приймаємо кількість яблук - 1.<br>";
        $apples = 1;
        echo "Кількість яблук: ", $apples, "<br>";
        echo "Додаємо 3 яблука.<br>";
        $apples += 3;
        echo "Тепер кількість яблук: ", $apples, "<br>";
        ?>
    </font>
</body>
</html>
