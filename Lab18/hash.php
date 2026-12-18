<?php
foreach (['Admin123!', 'Manager123!', 'Buyer123!'] as $p) {
    echo htmlspecialchars($p) . ' => ' . password_hash($p, PASSWORD_DEFAULT) . "<br>";
}
