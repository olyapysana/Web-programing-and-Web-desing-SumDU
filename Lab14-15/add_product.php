<!DOCTYPE html>
<html lang="uk">
<head>
    <meta charset="UTF-8">
    <title>Додавання товару — Портативна електроніка</title>
</head>
<body>
<h1>Додавання товару в каталог </h1>

<?php
$electronicsCatalog = [];

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $product = [
        "model"       => trim($_POST["model"] ?? ""),
        "category"    => trim($_POST["category"] ?? ""),
        "brand"       => trim($_POST["brand"] ?? ""),
        "battery_mah" => trim($_POST["battery_mah"] ?? ""),
        "price"       => trim($_POST["price"] ?? ""),
        "quantity"    => trim($_POST["quantity"] ?? "")
    ];

    $electronicsCatalog[] = $product;

    echo "<h2>Доданий пристрій:</h2>";
    echo "Модель: " . htmlspecialchars($product["model"]) . "<br>";
    echo "Категорія: " . htmlspecialchars($product["category"]) . "<br>";
    echo "Бренд: " . htmlspecialchars($product["brand"]) . "<br>";
    echo "Ємність акумулятора / автономність: " . htmlspecialchars($product["battery_mah"]) . "<br>";
    echo "Ціна: " . htmlspecialchars($product["price"]) . " грн<br>";
    echo "Кількість: " . htmlspecialchars($product["quantity"]) . "<br>";

    echo "<h3>Масив \$electronicsCatalog:</h3>";
    echo "<pre>";
    print_r($electronicsCatalog);
    echo "</pre>";
}
?>

<form method="post" action="add_product.php">
    Модель пристрою: <input type="text" name="model" placeholder="Наприклад, JBL Charge 5" required><br><br>
    Категорія: <input type="text" name="category" placeholder="Навушники / Павербанк / Смарт-годинник / Колонка" required><br><br>
    Бренд: <input type="text" name="brand" required><br><br>
    Акумулятор / автономність: <input type="text" name="battery_mah" placeholder="Наприклад, 7500 mAh / до 20 год"><br><br>
    Ціна (грн): <input type="text" name="price" required><br><br>
    Кількість: <input type="text" name="quantity" required><br><br>
    <input type="submit" value="Додати товар">
</form>

<p>
    <a href="register.php">Перейти до реєстрації</a> |
    <a href="login.php">Перейти до авторизації</a>
</p>
</body>
</html>
