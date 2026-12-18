CREATE DATABASE IF NOT EXISTS portable_electronics
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE portable_electronics;

CREATE TABLE IF NOT EXISTS categories (
  catid INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(50) NOT NULL UNIQUE,
  catname VARCHAR(120) NOT NULL
);

CREATE TABLE IF NOT EXISTS goods (
  goodsid INT AUTO_INCREMENT PRIMARY KEY,
  namemodel VARCHAR(150) NOT NULL,
  catid INT NOT NULL,
  manufacturer VARCHAR(100) NOT NULL,
  image VARCHAR(255) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  is_new TINYINT(1) NOT NULL DEFAULT 0,
  description TEXT,
  CONSTRAINT fk_goods_category
    FOREIGN KEY (catid) REFERENCES categories(catid)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

INSERT INTO categories (slug, catname) VALUES
  ('smartphones', 'Смартфони, планшети та ПК'),
  ('audio', 'Аудіо, відео та ТБ'),
  ('power', 'Живлення та мережа'),
  ('gaming', 'Ігри та гаджети');

INSERT INTO goods (namemodel, catid, manufacturer, image, price, stock, is_new, description) VALUES
  ('Смартфон Galaxy A55 5G', (SELECT catid FROM categories WHERE slug = 'smartphones'), 'Samsung', 'images/smartphone.jpg', 15499.00, 7, 0, 'Портативний смартфон з яскравим AMOLED-екраном, швидкою зарядкою та захистом від води.'),
  ('Ноутбук VivoBook Go 15', (SELECT catid FROM categories WHERE slug = 'smartphones'), 'ASUS', 'images/laptop.jpg', 21900.00, 4, 0, 'Легкий портативний ноутбук для навчання, офісної роботи та поїздок.'),
  ('Планшет iPad 10.9', (SELECT catid FROM categories WHERE slug = 'smartphones'), 'Apple', 'images/tablet.jpg', 18500.00, 5, 0, 'Мобільний планшет із великим дисплеєм, підтримкою стилуса та тривалою автономністю.'),
  ('Міні-ПК CompactBox Pro', (SELECT catid FROM categories WHERE slug = 'smartphones'), 'ASUS', 'images/comp.jpg', 16800.00, 5, 1, 'Надкомпактний комп''ютер для роботи, навчання та мультимедіа з низьким енергоспоживанням.'),
  ('Смартфон EdgePhone X1', (SELECT catid FROM categories WHERE slug = 'smartphones'), 'Xiaomi', 'images/phone.jpg', 14200.00, 8, 1, 'Сучасний смартфон із плавним дисплеєм, швидким процесором та ємною батареєю.'),

  ('Бездротові навушники SoundPro ANC', (SELECT catid FROM categories WHERE slug = 'audio'), 'Sony', 'images/headphones.jpg', 4200.00, 9, 0, 'Компактні бездротові навушники з активним шумозаглушенням та зарядним кейсом.'),
  ('Портативна колонка Pulse Mini', (SELECT catid FROM categories WHERE slug = 'audio'), 'JBL', 'images/speaker.jpg', 3650.00, 6, 0, 'Портативна акустика з чистим звучанням та зручним форматом для прогулянок.'),
  ('Екшн-камера ActionCam 4K', (SELECT catid FROM categories WHERE slug = 'audio'), 'DJI', 'images/actioncam.jpg', 11200.00, 3, 0, 'Компактна камера для зйомки в русі, подорожей та активного відпочинку.'),
  ('Портативний телевізор SmartTV Mini 14"', (SELECT catid FROM categories WHERE slug = 'audio'), 'Samsung', 'images/TV1.jpg', 8900.00, 6, 1, 'Компактний портативний телевізор з чітким екраном, вбудованими динаміками та зручним підключенням.'),
  ('Портативний телевізор TravelScreen 17"', (SELECT catid FROM categories WHERE slug = 'audio'), 'LG', 'images/TV2.jpg', 10600.00, 4, 1, 'Мобільний телевізор для кухні, дачі чи поїздок із підтримкою цифрового ТБ та медіаплеєра.'),

  ('PowerBank 20000mAh FastCharge', (SELECT catid FROM categories WHERE slug = 'power'), 'Anker', 'images/powerbank.jpg', 1890.00, 12, 0, 'Ємний портативний акумулятор з підтримкою швидкої зарядки та індикатором заряду.'),
  ('Сонячна панель SolarGo 30W', (SELECT catid FROM categories WHERE slug = 'power'), 'EcoFlow', 'images/solar.jpg', 4950.00, 4, 0, 'Складана портативна сонячна панель для підзарядки гаджетів поза домом.'),
  ('Мобільний роутер 4G/5G PocketWiFi', (SELECT catid FROM categories WHERE slug = 'power'), 'TP-Link', 'images/router.jpg', 2750.00, 8, 0, 'Кишеньковий Wi-Fi роутер для стабільного інтернету в дорозі чи відрядженні.'),

  ('Смарт-годинник Watch Fit 3', (SELECT catid FROM categories WHERE slug = 'gaming'), 'Xiaomi', 'images/smartwatch.jpg', 3100.00, 10, 0, 'Розумний годинник з моніторингом пульсу, сну та спортивних тренувань.'),
  ('Портативна консоль GamePocket', (SELECT catid FROM categories WHERE slug = 'gaming'), 'Nintendo', 'images/console.jpg', 9800.00, 5, 0, 'Портативна ігрова консоль для розваг у дорозі та вдома.'),
  ('Міні-проєктор BeamGo HD', (SELECT catid FROM categories WHERE slug = 'gaming'), 'Xiaomi', 'images/projector.jpg', 6400.00, 3, 0, 'Компактний портативний проєктор для перегляду фільмів і презентацій.'),
  ('Бездротова миша AirClick M1', (SELECT catid FROM categories WHERE slug = 'gaming'), 'Logitech', 'images/mouse1.jpg', 1350.00, 14, 1, 'Ергономічна бездротова миша з точним сенсором та тихим натисканням клавіш.'),
  ('Портативна миша GlidePro M2', (SELECT catid FROM categories WHERE slug = 'gaming'), 'ASUS', 'images/mouse2.jpg', 1590.00, 9, 1, 'Легка компактна миша для роботи з ноутбуком у дорозі та вдома.');
  
  
  CREATE DATABASE IF NOT EXISTS avto
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE avto;

CREATE TABLE IF NOT EXISTS `auto` (
  `key` VARCHAR(20) PRIMARY KEY,
  `marka` VARCHAR(50) NOT NULL,
  `year` DATE NOT NULL,
  `color` VARCHAR(30) NOT NULL,
  `cost` DECIMAL(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS `supplier` (
  `id_supplier` VARCHAR(20) PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `city` VARCHAR(60) NOT NULL
);

CREATE TABLE IF NOT EXISTS `auto_parts` (
  `id_part` VARCHAR(20) PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `price` DECIMAL(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS `supply` (
  `id_supply` INT AUTO_INCREMENT PRIMARY KEY,
  `id_supplier` VARCHAR(20) NOT NULL,
  `id_part` VARCHAR(20) NOT NULL,
  `qty` INT NOT NULL,
  CONSTRAINT fk_supply_supplier FOREIGN KEY (`id_supplier`) REFERENCES `supplier`(`id_supplier`),
  CONSTRAINT fk_supply_part FOREIGN KEY (`id_part`) REFERENCES `auto_parts`(`id_part`)
);

INSERT IGNORE INTO `auto` (`key`, `marka`, `year`, `color`, `cost`) VALUES
  ('A1', 'Toyota', '2018-05-12', 'white', 18000.00),
  ('A2', 'Audi', '2016-09-03', 'black', 22000.00);

INSERT IGNORE INTO `supplier` (`id_supplier`, `name`, `city`) VALUES
  ('S1', 'AutoParts UA', 'Київ'),
  ('S2', 'EuroDetail', 'Львів');

INSERT IGNORE INTO `auto_parts` (`id_part`, `name`, `price`) VALUES
  ('P1', 'Гальмівні колодки', 1450.00),
  ('P2', 'Масляний фільтр', 380.00);

INSERT INTO `supply` (`id_supplier`, `id_part`, `qty`) VALUES
  ('S1', 'P1', 20),
  ('S2', 'P2', 50);
