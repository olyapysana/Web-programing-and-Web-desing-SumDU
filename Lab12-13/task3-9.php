<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
</head>
<body>
    <h2>Завдання 3–4. Інтерполяція змінних</h2>
    <?php
    echo "Приймаємо кількість яблук - 1.<br>";
    $apples = 1;
    echo "Кількість яблук: ", $apples, "<br>";
    echo "Додаємо 3 яблука.<br>";
    $apples = $apples + 3;
    echo "Тепер кількість яблук: $apples<br>";
    ?>

    <hr>

    <h2>Завдання 5–6. Визначення типів змінних (gettype)</h2>
    <?php
    echo "Визначення типів змінних<br>";
    $a = 121;
    $b = "abc";
    $c = true;

    echo $a . " - " . gettype($a) . "<br>";
    echo $b . " - " . gettype($b) . "<br>";
    echo $c . " - " . gettype($c) . "<br>";
    ?>

    <hr>

    <h2>Завдання 7. Явна зміна типу даних</h2>
    <?php
    $str = "15000";
    $new_str = (integer) $str;
    $a = 10000;
    echo "Результат додавання: " . ($new_str + $a) . "<br>";
    ?>

    <hr>

    <h2>Завдання 8–9. Змінні, що містять імена інших змінних</h2>
    <?php
    $apples = 4;
    $oranges = 3;
    $fruitname = "oranges";
    echo "Кількість апельсинів: ${$fruitname}.<br>";

    $fruitname = "apples";
    echo "Кількість яблук: ${$fruitname}.<br>";
    ?>
</body>
</html>
