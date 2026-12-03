<?php
/** Home page background picture: see the current one, upload a new one, or go back to the default. */

declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';
require_login();

/** The built-in picture used when none is uploaded (keep in sync with src/pages/Home.tsx). */
const DEFAULT_HERO_URL = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80';

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    // Upload bigger than post_max_size: $_POST (and the CSRF token) arrive empty
    if (empty($_POST) && empty($_FILES) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
        flash('That picture is too large. Please use one under 15 MB.', 'error');
        redirect('home.php');
    }
    require_post_with_csrf();
    $action = (string) ($_POST['action'] ?? '');

    if ($action === 'upload') {
        $file = $_FILES['picture'] ?? null;
        $err = is_array($file) ? (int) $file['error'] : UPLOAD_ERR_NO_FILE;

        if ($err === UPLOAD_ERR_NO_FILE) {
            flash('Please choose a picture.', 'error');
        } elseif ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE || $file['size'] > PHOTO_MAX_BYTES) {
            flash('That picture is larger than 15 MB.', 'error');
        } elseif ($err !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'])) {
            flash('The upload did not complete. Please try again.', 'error');
        } else {
            try {
                $stored = store_media_photo($file['tmp_name'], SITE_MEDIA_FOLDER, HERO_SIZES);
                set_home_hero($stored);
                $note = $stored['width'] < 1600
                    ? ' Note: it is only ' . $stored['width'] . ' px wide, so it may look soft on large screens — a picture at least 2000 px wide is best.'
                    : '';
                flash('Home page background updated. It shows on the website within about a minute.' . $note);
            } catch (InvalidArgumentException $e) {
                flash('That file ' . $e->getMessage() . '.', 'error');
            }
        }
    } elseif ($action === 'reset') {
        set_home_hero(null);
        flash('Home page background set back to the default picture.');
    }
    redirect('home.php');
}

$hero = home_hero();
$current = $hero ? home_hero_urls($hero)['medium'] : DEFAULT_HERO_URL;

page_header('Home page');
?>
<h1>Home page background</h1>
<p class="muted">The big picture at the top of the Home page, behind “Engineering the standard…”.
  The website shows it with a light wash on the left so the headline stays readable.</p>

<div class="card">
  <div class="hero-preview">
    <img src="<?= h($current) ?>" alt="Current Home page background">
    <span class="badge <?= $hero ? 'on' : '' ?>"><?= $hero ? 'Your picture' : 'Default picture' ?></span>
  </div>

  <form method="post" enctype="multipart/form-data" id="hero-form">
    <?= csrf_field() ?>
    <input type="hidden" name="action" value="upload">
    <label class="dropzone" id="dropzone" style="margin-top:18px">
      <input type="file" name="picture" id="picture-input" accept="image/jpeg,image/png,image/webp">
      <strong>Drop a new picture here, or click to choose</strong>
      <span class="muted">JPG, PNG or WebP · up to 15 MB · landscape (wide) pictures at least 2000 px wide look best.
        It is compressed automatically and replaces the current one.</span>
      <span class="uploading">Uploading and processing… please wait.</span>
    </label>
  </form>

  <?php if ($hero): ?>
    <form method="post" style="margin-top:14px" onsubmit="return confirm('Go back to the default picture? Your uploaded picture will be deleted.');">
      <?= csrf_field() ?>
      <button type="submit" name="action" value="reset">Use the default picture again</button>
    </form>
  <?php endif; ?>
</div>

<script>
  // Drop or pick a file — upload straight away
  (function () {
    var zone = document.getElementById('dropzone');
    var input = document.getElementById('picture-input');
    var form = document.getElementById('hero-form');
    function send() {
      if (!input.files.length) return;
      zone.classList.add('busy');
      form.submit();
    }
    input.addEventListener('change', send);
    ['dragenter', 'dragover'].forEach(function (t) {
      zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (t) {
      zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.remove('over'); });
    });
    zone.addEventListener('drop', function (e) {
      if (!e.dataTransfer.files.length) return;
      var dt = new DataTransfer();
      dt.items.add(e.dataTransfer.files[0]); // one picture only
      input.files = dt.files;
      send();
    });
  })();
</script>
<?php
page_footer();
