CREATE DATABASE IF NOT EXISTS portable_electronics
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE portable_electronics;

CREATE TABLE USER (
    ID INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(100) NOT NULL,
    Password VARCHAR(255) NOT NULL,
    `E-mail` VARCHAR(150) NOT NULL UNIQUE,
    Role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
    Created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


INSERT INTO USER (Name, Password, `E-mail`, Role) VALUES
('Ольга Адмін', '<HASH_ADMIN>', 'admin@electronics.ua', 'admin'),
('Менеджер Каталогу', '<HASH_MANAGER>', 'manager@electronics.ua', 'admin'),
('Покупець Олена', '<HASH_BUYER>', 'buyer@electronics.ua', 'user');
