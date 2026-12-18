<?php

function getRandomFileName(string $targetDir, string $prefix = 'electro'): string
{
    $dir = rtrim($targetDir, '/\\');
    if ($dir !== '' && !is_dir($dir)) {
        mkdir($dir, 0775, true);
    }

    do {
        $randomPart = substr(bin2hex(random_bytes(3)), 0, 6);
        $name = $prefix . '_' . date('Ymd_His') . '_' . $randomPart;
        $matches = $dir !== '' ? glob($dir . DIRECTORY_SEPARATOR . $name . '.*') : [];
    } while (!empty($matches));

    return $name;
}

function uploadProductImage(array $file, string $uploadDir = __DIR__ . '/images'): array
{
    if (!isset($file['error']) || is_array($file['error'])) {
        return ['ok' => false, 'error' => 'Некоректні дані завантажуваного файлу.'];
    }

    $errorMessages = [
        UPLOAD_ERR_INI_SIZE   => 'Розмір файлу перевищив значення upload_max_filesize в конфігурації PHP.',
        UPLOAD_ERR_FORM_SIZE  => 'Розмір завантажуваного файлу перевищив значення MAX_FILE_SIZE в HTML-формі.',
        UPLOAD_ERR_PARTIAL    => 'Завантажуваний файл був одержаний тільки частково.',
        UPLOAD_ERR_NO_FILE    => 'Файл не був завантажений.',
        UPLOAD_ERR_NO_TMP_DIR => 'Відсутня тимчасова папка.',
        UPLOAD_ERR_CANT_WRITE => 'Не вдалося записати файл на диск.',
        UPLOAD_ERR_EXTENSION  => 'PHP-розширення зупинило завантаження файлу.',
    ];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        $msg = $errorMessages[$file['error']] ?? 'При завантаженні файлу виникла невідома помилка.';
        return ['ok' => false, 'error' => $msg];
    }

    if (!is_uploaded_file($file['tmp_name'])) {
        return ['ok' => false, 'error' => 'Файл не пройшов перевірку HTTP-завантаження.'];
    }

    $limitBytes = 1024 * 1024 * 5;
    if (filesize($file['tmp_name']) > $limitBytes) {
        return ['ok' => false, 'error' => 'Розмір зображення не повинен перевищувати 5 Мбайт.'];
    }

    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = $finfo ? (string) finfo_file($finfo, $file['tmp_name']) : '';
    if ($finfo) {
        finfo_close($finfo);
    }

    $allowedExtensions = [
        'image/jpeg' => '.jpg',
        'image/png'  => '.png',
        'image/webp' => '.webp',
        'image/gif'  => '.gif',
    ];

    if (!isset($allowedExtensions[$mime]) || @getimagesize($file['tmp_name']) === false) {
        return ['ok' => false, 'error' => 'Можна завантажувати лише коректні зображення (JPG, PNG, WEBP, GIF).'];
    }

    $baseName = getRandomFileName($uploadDir, 'electro');
    $ext = $allowedExtensions[$mime];
    $fileName = $baseName . $ext;
    $targetPath = rtrim($uploadDir, '/\\') . DIRECTORY_SEPARATOR . $fileName;

    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        return ['ok' => false, 'error' => 'Помилка запису на диск.'];
    }

    return ['ok' => true, 'path' => 'images/' . $fileName];
}
