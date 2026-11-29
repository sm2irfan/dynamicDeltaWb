<?php
/**
 * Project photo storage & processing (PHP GD).
 *
 * Photos are public, so they live under public_html — but OUTSIDE the site's
 * /new folder (config 'media_dir', e.g. /home4/dynamicd/public_html/media/projects),
 * so uploading a new website zip never deletes them. Each upload is saved as
 * three web sizes, like the build-time galleries:
 *
 *   <media_dir>/<project id>/<file_base>-full.webp   ≤ 2000px wide (gallery)
 *                            <file_base>-card.webp   ≤ 1200px wide (project card)
 *                            <file_base>-thumb.webp  ≤  400px wide (thumbnail strip)
 *
 * WebP when the server's GD supports it, otherwise JPEG.
 */

declare(strict_types=1);

/** Upload limits for a single project photo. */
const PHOTO_MAX_BYTES = 15 * 1024 * 1024;
const PHOTO_MAX_PIXELS = 50_000_000; // guards memory against huge images

/** Output sizes: name => [max width, quality]. Never enlarged. */
const PHOTO_SIZES = [
    'full'  => [2000, 80],
    'card'  => [1200, 78],
    'thumb' => [400, 70],
];

function media_dir(): string
{
    $dir = rtrim((string) (config()['media_dir'] ?? ''), '/\\');
    if ($dir === '') {
        throw new RuntimeException("'media_dir' is missing in careers-config.php");
    }
    if (!is_dir($dir)) {
        if (!mkdir($dir, 0755, true) && !is_dir($dir)) {
            throw new RuntimeException('Cannot create media folder ' . $dir);
        }
    }
    // Long browser caching (file names are unique per upload) and no script execution here
    $htaccess = $dir . '/.htaccess';
    if (!is_file($htaccess)) {
        file_put_contents($htaccess, implode("\n", [
            '# Project photos — written by the careers backend (_images.php)',
            'Options -Indexes',
            '<FilesMatch "\.(php|phtml|phar|pl|py|cgi|sh)$">',
            '  Require all denied',
            '</FilesMatch>',
            '<IfModule mod_headers.c>',
            '  Header set Cache-Control "public, max-age=31536000, immutable"',
            '</IfModule>',
            '',
        ]));
    }
    return $dir;
}

/** Site-wide pictures (e.g. the Home page background) live in this subfolder of media_dir. */
const SITE_MEDIA_FOLDER = '_site';

/** Home page background: [max width, quality] per size — big for desktops, smaller for phones. */
const HERO_SIZES = [
    'full'   => [2400, 80],
    'medium' => [1200, 78],
];

/** Public URL for one size of a stored photo. */
function project_photo_url(int $projectId, string $fileBase, string $ext, string $size): string
{
    return media_file_url((string) $projectId, $fileBase, $ext, $size);
}

/** Public URL for one size of a picture in a media subfolder. */
function media_file_url(string $folder, string $fileBase, string $ext, string $size): string
{
    $base = rtrim((string) (config()['media_url'] ?? ''), '/');
    return "{$base}/{$folder}/{$fileBase}-{$size}.{$ext}";
}

/**
 * Validates and processes one uploaded project photo into the three web sizes.
 *
 * @return array{file_base:string, file_ext:string, width:int, height:int}
 * @throws InvalidArgumentException with a message the admin can act on
 */
function store_project_photo(string $tmpPath, int $projectId): array
{
    return store_media_photo($tmpPath, (string) $projectId, PHOTO_SIZES);
}

/**
 * Validates an uploaded image, fixes its rotation, trims black bars and saves
 * it as WebP (or JPEG) in each requested size under media_dir/<folder>/.
 *
 * @param array<string, array{int,int}> $sizes name => [max width, quality]; the first is the "main" size
 * @return array{file_base:string, file_ext:string, width:int, height:int} width/height of the first size
 * @throws InvalidArgumentException with a message the admin can act on
 */
function store_media_photo(string $tmpPath, string $folder, array $sizes): array
{
    if (!function_exists('imagecreatetruecolor')) {
        throw new RuntimeException('The PHP GD extension is not enabled on this server');
    }

    $info = @getimagesize($tmpPath);
    $type = $info[2] ?? 0;
    if (!$info || !in_array($type, [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
        throw new InvalidArgumentException('is not a JPG, PNG or WebP image');
    }
    if ($info[0] * $info[1] > PHOTO_MAX_PIXELS) {
        throw new InvalidArgumentException('is too large (over 50 megapixels)');
    }

    $img = match ($type) {
        IMAGETYPE_JPEG => @imagecreatefromjpeg($tmpPath),
        IMAGETYPE_PNG  => @imagecreatefrompng($tmpPath),
        IMAGETYPE_WEBP => @imagecreatefromwebp($tmpPath),
    };
    if (!$img) {
        throw new InvalidArgumentException('could not be read (damaged file?)');
    }
    if (!imageistruecolor($img)) {
        imagepalettetotruecolor($img);
    }
    imagealphablending($img, false);
    imagesavealpha($img, true);

    if ($type === IMAGETYPE_JPEG) {
        $img = apply_exif_orientation($img, $tmpPath);
    }
    $img = trim_black_bars($img);

    $useWebp = function_exists('imagewebp');
    $ext = $useWebp ? 'webp' : 'jpg';
    $base = date('Ymd') . '-' . bin2hex(random_bytes(6));
    $dir = media_dir() . '/' . basename($folder);
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
        throw new RuntimeException('Cannot create folder ' . $dir);
    }

    $srcW = imagesx($img);
    $fullW = $fullH = 0;
    $first = array_key_first($sizes);
    foreach ($sizes as $name => [$maxW, $quality]) {
        $out = $srcW > $maxW ? imagescale($img, $maxW, -1, IMG_BICUBIC) : $img;
        if (!$out) {
            throw new RuntimeException("Resizing to {$maxW}px failed");
        }
        $path = "{$dir}/{$base}-{$name}.{$ext}";
        $ok = $useWebp ? imagewebp($out, $path, $quality) : imagejpeg($out, $path, $quality + 5);
        if (!$ok) {
            throw new RuntimeException('Saving ' . $path . ' failed');
        }
        @chmod($path, 0644);
        if ($name === $first) {
            [$fullW, $fullH] = [imagesx($out), imagesy($out)];
        }
        // (GD images are freed automatically; imagedestroy() is deprecated since PHP 8.5)
    }

    return ['file_base' => $base, 'file_ext' => $ext, 'width' => $fullW, 'height' => $fullH];
}

/** Phones store "rotate me" in EXIF instead of rotating pixels; apply it. */
function apply_exif_orientation(GdImage $img, string $path): GdImage
{
    if (!function_exists('exif_read_data')) {
        return $img;
    }
    $exif = @exif_read_data($path);
    $angle = match ((int) ($exif['Orientation'] ?? 1)) {
        3 => 180,
        6 => -90, // imagerotate turns counter-clockwise
        8 => 90,
        default => 0,
    };
    if ($angle === 0) {
        return $img;
    }
    $rotated = imagerotate($img, $angle, 0);
    if ($rotated) {
        return $rotated;
    }
    return $img;
}

/**
 * Removes solid black bands around a picture (typical of phone screenshots).
 * Only trims when the remaining picture is still at least 30% of each side.
 */
function trim_black_bars(GdImage $img): GdImage
{
    $w = imagesx($img);
    $h = imagesy($img);
    $isDarkRow = static function (int $y) use ($img, $w): bool {
        for ($x = 0; $x < $w; $x += max(1, intdiv($w, 64))) {
            if (luminance(imagecolorat($img, $x, $y)) > 28) {
                return false;
            }
        }
        return true;
    };
    $isDarkCol = static function (int $x) use ($img, $h): bool {
        for ($y = 0; $y < $h; $y += max(1, intdiv($h, 64))) {
            if (luminance(imagecolorat($img, $x, $y)) > 28) {
                return false;
            }
        }
        return true;
    };

    $top = 0;
    while ($top < $h - 1 && $isDarkRow($top)) $top++;
    $bottom = $h - 1;
    while ($bottom > $top && $isDarkRow($bottom)) $bottom--;
    $left = 0;
    while ($left < $w - 1 && $isDarkCol($left)) $left++;
    $right = $w - 1;
    while ($right > $left && $isDarkCol($right)) $right--;

    $newW = $right - $left + 1;
    $newH = $bottom - $top + 1;
    $nothingToTrim = $newW === $w && $newH === $h;
    $wouldLoseTooMuch = $newW < $w * 0.3 || $newH < $h * 0.3; // e.g. a genuinely dark photo
    if ($nothingToTrim || $wouldLoseTooMuch) {
        return $img;
    }

    $cropped = imagecrop($img, ['x' => $left, 'y' => $top, 'width' => $newW, 'height' => $newH]);
    if ($cropped) {
        return $cropped;
    }
    return $img;
}

function luminance(int $rgb): int
{
    return (int) (0.299 * (($rgb >> 16) & 0xFF) + 0.587 * (($rgb >> 8) & 0xFF) + 0.114 * ($rgb & 0xFF));
}

/** Deletes the three stored sizes of one photo. */
function delete_project_photo_files(int $projectId, string $fileBase, string $ext): void
{
    delete_media_files((string) $projectId, $fileBase, $ext, PHOTO_SIZES);
}

/** Deletes every stored size of one picture in a media subfolder. */
function delete_media_files(string $folder, string $fileBase, string $ext, array $sizes): void
{
    $dir = media_dir() . '/' . basename($folder);
    foreach (array_keys($sizes) as $size) {
        @unlink("{$dir}/" . basename($fileBase) . "-{$size}.{$ext}");
    }
}

/* ------------------------- Home page background ------------------------- */

/**
 * The admin-chosen Home page background, or null for the built-in default.
 * Stored in site_settings as JSON: {"file_base":…, "file_ext":…, "width":…, "height":…}.
 */
function home_hero(): ?array
{
    $stmt = db()->prepare("SELECT setting_value FROM site_settings WHERE setting_key = 'home_hero_image'");
    $stmt->execute();
    $value = $stmt->fetchColumn();
    $hero = $value ? json_decode((string) $value, true) : null;
    return is_array($hero) && isset($hero['file_base'], $hero['file_ext']) ? $hero : null;
}

/** Public URLs of the Home background in each size, e.g. ['full' => …, 'medium' => …]. */
function home_hero_urls(array $hero): array
{
    $urls = [];
    foreach (array_keys(HERO_SIZES) as $size) {
        $urls[$size] = media_file_url(SITE_MEDIA_FOLDER, $hero['file_base'], $hero['file_ext'], $size);
    }
    return $urls;
}

/** Saves (or, with null, clears) the Home background and deletes the previous picture's files. */
function set_home_hero(?array $hero): void
{
    $old = home_hero();
    if ($hero === null) {
        db()->prepare("DELETE FROM site_settings WHERE setting_key = 'home_hero_image'")->execute();
    } else {
        db()->prepare(
            "INSERT INTO site_settings (setting_key, setting_value) VALUES ('home_hero_image', ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)"
        )->execute([json_encode($hero)]);
    }
    if ($old) {
        delete_media_files(SITE_MEDIA_FOLDER, $old['file_base'], $old['file_ext'], HERO_SIZES);
    }
}

/** Deletes a project's whole photo folder (after the project itself is deleted). */
function delete_project_photo_dir(int $projectId): void
{
    $dir = media_dir() . '/' . $projectId;
    if (!is_dir($dir)) {
        return;
    }
    foreach (glob($dir . '/*') ?: [] as $file) {
        @unlink($file);
    }
    @rmdir($dir);
}
