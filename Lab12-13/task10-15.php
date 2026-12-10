<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
</head>
<body>
    <h2>Завдання 10–11. Прості арифметичні обчислення</h2>
    <?php
    function runTask10_11() {
        $a = 5;
        $b = 3;
        $c = 4;
        $d = $a + $b - $c;
        echo "Результат: " . $d . "<br>";
    }
    runTask10_11();
    ?>

    <hr>

    <h2>Завдання 12–13. Арифметичні операції, інкремент та математичні оператори</h2>
    <?php
    function runTask12_13() {
        $b = $a = 5;
        $c = $a++;
        $e = $d = ++$b;
        $d = 2 * ($d++);
        $g = 2 * (++$e);
        $h = $g += 10;
        echo "Результат обчислень з інкрементом: " . $h . "<br><br>";

        $a = 5;
        $b = 2;

        $d = $a + $b;
        echo $a, "+", $b, "=", $d, "<br>";

        $d = $a - $b;
        echo $a, "-", $b, "=", $d, "<br>";

        $d = $a * $b;
        echo $a, "*", $b, "=", $d, "<br>";

        $d = $a / $b;
        echo $a, "/", $b, "=", $d, "<br>";

        $d = $a % $b;
        echo $a, "%", $b, "=", $d, "<br>";
    }
    runTask12_13();
    ?>

    <hr>

    <h2>Завдання 14. Константи та керування порядком виконання операторів</h2>
    <?php
    define("pi", 3.14);
    define("adresa", "Sumy, Kirova Street, 10");
    echo "Математична константа Пі дорівнює ", pi, "<br>";
    echo "Рядкова константа адреса приймає значення ", adresa, "<br><br>";

    function runTask14Order() {
        $a = 4;
        $b = 2;
        $c = 9;

        $d = $a + $b * $c;
        echo $a, "+", $b, "*", $c, "=", $d, "<br>";

        $d = ($a + $b) * $c;
        echo "(", $a, "+", $b, ")", "*", $c, "=", $d, "<br>";

        $d = $a + ($b * $c);
        echo $a, "+", "(", $b, "*", $c, ")", "=", $d, "<br>";
    }
    runTask14Order();
    ?>

    <hr>

    <h2>Завдання 15. Функції обробки рядкових змінних</h2>
    <?php
    function runTask15Strings() {
        echo trim("Життя прекрасне"), "<br>";
        echo substr("Життя прекрасне", 6, 9), "<br>";

        $x = "Hello";
        echo "кількість літер у слові Hello=", strlen($x), "<br>";

        echo ucfirst("життя прекрасне"), "<br>";
        echo substr_replace("Життя прекрасне", "чудове", 6, 9), "<br>";
        echo strtoupper("життя прекрасне"), "<br>";
        echo chr(65), chr(67), chr(69), "<br>";

        $appl = "яблук";
        $kol = 10;
        $format = "Вчора я купив %2\$d стиглих %1\$s в магазині неподалік від власного будинку <br>
Сьогодні 5 %1\$s я віддав сестрі. Завтра, скоріш за все, куплю %2\$d апельсинів <br>";
        printf($format, $appl, $kol);

        $number = 362525200;
        echo sprintf("%.2e <br>", $number);

        $money = 2.5;
        echo $money, "<br>";
        $formatted = sprintf("%01.2f <br>", $money);
        echo $formatted;

        $float = 1.23456;
        echo $float, "<br>";
        echo strval($float), "<br>";
    }
    runTask15Strings();
    ?>
</body>
</html>
