<?php
/**
 * Add a project (no ?id) or edit one (?id=N): details, plus its photos —
 * drag-and-drop upload, reorder, choose the cover, delete.
 */

declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';
require_login();

$id = (int) ($_GET['id'] ?? 0);
$project = [
    'title' => '', 'sector' => '', 'location' => '', 'year' => '', 'scope' => '',
    'description' => '', 'placeholder_image_url' => '', 'is_active' => 1, 'show_on_home' => 0, 'sort_order' => 0,
];

if ($id > 0) {
    $stmt = db()->prepare('SELECT * FROM projects WHERE id = ?');
    $stmt->execute([$id]);
    $found = $stmt->fetch();
    if (!$found) {
        flash('That project no longer exists.', 'error');
        redirect('projects.php');
    }
    $project = $found;
} else {
    $project['sort_order'] = (int) db()->query('SELECT COALESCE(MAX(sort_order), 0) + 1 FROM projects')->fetchColumn();
}

/** Renumbers a project's photos 1..n in their current order. */
function renumber_photos(int $projectId): void
{
    $stmt = db()->prepare('SELECT id FROM project_photos WHERE project_id = ? ORDER BY sort_order, id');
    $stmt->execute([$projectId]);
    $update = db()->prepare('UPDATE project_photos SET sort_order = ? WHERE id = ?');
    foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $i => $photoId) {
        $update->execute([$i + 1, $photoId]);
    }
}

$errors = [];

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    // An upload bigger than post_max_size arrives with $_POST and $_FILES emptied —
    // including the CSRF token — so explain that instead of "invalid form"
    if (empty($_POST) && empty($_FILES) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
        flash('Those photos were too large to send together. Upload fewer at a time (about 10).', 'error');
        redirect('project-edit.php?id=' . $id . '#photos');
    }
    require_post_with_csrf();
    $action = (string) ($_POST['action'] ?? 'save');

    // ---------------------------------------------------------------- details
    if ($action === 'save') {
        foreach (['title', 'sector', 'location', 'year', 'scope', 'description', 'placeholder_image_url'] as $f) {
            $project[$f] = trim((string) ($_POST[$f] ?? ''));
        }
        $project['is_active'] = isset($_POST['is_active']) ? 1 : 0;
        $project['show_on_home'] = isset($_POST['show_on_home']) ? 1 : 0;
        $project['sort_order'] = (int) ($_POST['sort_order'] ?? 0);

        foreach (['title' => 150, 'sector' => 60, 'location' => 150, 'scope' => 150] as $f => $max) {
            if ($project[$f] === '') {
                $errors[] = ucfirst($f === 'sector' ? 'type' : $f) . ' is required.';
            } elseif (mb_strlen($project[$f]) > $max) {
                $errors[] = ucfirst($f) . " must be at most {$max} characters.";
            }
        }
        if (mb_strlen($project['year']) > 10) {
            $errors[] = 'Year must be at most 10 characters.';
        }
        $url = $project['placeholder_image_url'];
        if ($url !== '' && (!filter_var($url, FILTER_VALIDATE_URL) || !preg_match('#^https://#i', $url) || strlen($url) > 500)) {
            $errors[] = 'Placeholder image must be an https:// link (or left empty).';
        }

        if (!$errors) {
            $params = [
                $project['title'], $project['sector'], $project['location'],
                $project['year'] === '' ? null : $project['year'], $project['scope'],
                $project['description'] === '' ? null : $project['description'],
                $url === '' ? null : $url,
                $project['is_active'], $project['show_on_home'], $project['sort_order'],
            ];
            if ($id > 0) {
                db()->prepare(
                    'UPDATE projects SET title = ?, sector = ?, location = ?, year = ?, scope = ?, description = ?,
                            placeholder_image_url = ?, is_active = ?, show_on_home = ?, sort_order = ?
                      WHERE id = ?'
                )->execute([...$params, $id]);
                flash('Project saved.');
                redirect('project-edit.php?id=' . $id);
            }
            db()->prepare(
                'INSERT INTO projects (title, sector, location, year, scope, description, placeholder_image_url,
                                       is_active, show_on_home, sort_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute($params);
            $newId = (int) db()->lastInsertId();
            flash('Project added — now upload its photos below.');
            redirect('project-edit.php?id=' . $newId . '#photos');
        }
    }

    // ----------------------------------------------------------------- photos
    if ($id > 0 && $action === 'upload') {
        $files = $_FILES['photos'] ?? null;
        $ok = 0;
        $problems = [];

        if (!is_array($files) || !is_array($files['name'] ?? null)) {
            $problems[] = 'No photos received. Please choose the photos again.';
        } else {
            $next = (int) db()->query('SELECT COALESCE(MAX(sort_order), 0) FROM project_photos WHERE project_id = ' . $id)->fetchColumn();
            $insert = db()->prepare(
                'INSERT INTO project_photos (project_id, file_base, file_ext, width, height, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
            );
            foreach ($files['name'] as $i => $name) {
                $label = '“' . basename((string) $name) . '”';
                $err = (int) $files['error'][$i];
                if ($err === UPLOAD_ERR_NO_FILE) {
                    continue;
                }
                if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE || $files['size'][$i] > PHOTO_MAX_BYTES) {
                    $problems[] = "{$label} is larger than 15 MB.";
                    continue;
                }
                if ($err !== UPLOAD_ERR_OK || !is_uploaded_file($files['tmp_name'][$i])) {
                    $problems[] = "{$label} did not upload completely.";
                    continue;
                }
                try {
                    $stored = store_project_photo($files['tmp_name'][$i], $id);
                    $insert->execute([$id, $stored['file_base'], $stored['file_ext'], $stored['width'], $stored['height'], ++$next]);
                    $ok++;
                } catch (InvalidArgumentException $e) {
                    $problems[] = "{$label} " . $e->getMessage() . '.';
                }
            }
        }

        if ($ok > 0) {
            flash($ok === 1 ? '1 photo uploaded.' : "{$ok} photos uploaded.");
        }
        foreach ($problems as $p) {
            flash($p, 'error');
        }
        redirect('project-edit.php?id=' . $id . '#photos');
    }

    if ($id > 0 && in_array($action, ['photo_left', 'photo_right', 'photo_cover', 'photo_delete'], true)) {
        $photoId = (int) ($_POST['photo_id'] ?? 0);
        $stmt = db()->prepare('SELECT * FROM project_photos WHERE id = ? AND project_id = ?');
        $stmt->execute([$photoId, $id]);
        $photo = $stmt->fetch();

        if ($photo) {
            renumber_photos($id);
            $stmt->execute([$photoId, $id]);
            $photo = $stmt->fetch();
            $pos = (int) $photo['sort_order'];

            if ($action === 'photo_delete') {
                db()->prepare('DELETE FROM project_photos WHERE id = ?')->execute([$photoId]);
                delete_project_photo_files($id, $photo['file_base'], $photo['file_ext']);
                flash('Photo deleted.');
            } elseif ($action === 'photo_cover') {
                // Move to the front; everything before it shifts one place back
                db()->prepare('UPDATE project_photos SET sort_order = sort_order + 1 WHERE project_id = ? AND sort_order < ?')
                    ->execute([$id, $pos]);
                db()->prepare('UPDATE project_photos SET sort_order = 1 WHERE id = ?')->execute([$photoId]);
                flash('Cover photo changed.');
            } else {
                $swapWith = $action === 'photo_left' ? $pos - 1 : $pos + 1;
                db()->prepare('UPDATE project_photos SET sort_order = ? WHERE project_id = ? AND sort_order = ?')
                    ->execute([$pos, $id, $swapWith]);
                db()->prepare('UPDATE project_photos SET sort_order = ? WHERE id = ?')->execute([$swapWith, $photoId]);
            }
            renumber_photos($id);
        }
        redirect('project-edit.php?id=' . $id . '#photos');
    }
}

$photos = [];
if ($id > 0) {
    $stmt = db()->prepare('SELECT * FROM project_photos WHERE project_id = ? ORDER BY sort_order, id');
    $stmt->execute([$id]);
    $photos = $stmt->fetchAll();
}
$sectors = db()->query('SELECT DISTINCT sector FROM projects ORDER BY sector')->fetchAll(PDO::FETCH_COLUMN);

page_header($id > 0 ? 'Edit project' : 'Add project');
?>
<div class="row between">
  <h1 style="margin:0"><?= $id > 0 ? h($project['title']) : 'Add project' ?></h1>
  <a class="btn" href="projects.php">← All projects</a>
</div>

<?php foreach ($errors as $e): ?><div class="flash error"><?= h($e) ?></div><?php endforeach; ?>

<form method="post" class="card">
  <?= csrf_field() ?>
  <input type="hidden" name="action" value="save">

  <label for="title">Project name</label>
  <input type="text" id="title" name="title" value="<?= h($project['title']) ?>" required maxlength="150" placeholder="e.g. Kyoto Residential Building">

  <div class="grid2">
    <div>
      <label for="sector">Type</label>
      <input type="text" id="sector" name="sector" value="<?= h($project['sector']) ?>" required maxlength="60" list="sectors" placeholder="e.g. Residential">
      <datalist id="sectors">
        <?php foreach ($sectors as $s): ?><option value="<?= h($s) ?>"><?php endforeach; ?>
      </datalist>
    </div>
    <div>
      <label for="location">Location</label>
      <input type="text" id="location" name="location" value="<?= h($project['location']) ?>" required maxlength="150" placeholder="e.g. Al Barsha South 3, Dubai">
    </div>
    <div>
      <label for="scope">Scope of work</label>
      <input type="text" id="scope" name="scope" value="<?= h($project['scope']) ?>" required maxlength="150" placeholder="e.g. Full MEP Package">
    </div>
    <div>
      <label for="year">Year (optional)</label>
      <input type="text" id="year" name="year" value="<?= h($project['year']) ?>" maxlength="10" placeholder="e.g. 2025">
    </div>
    <div>
      <label for="sort_order">Order on the page (lower shows first)</label>
      <input type="number" id="sort_order" name="sort_order" value="<?= (int) $project['sort_order'] ?>">
    </div>
    <div>
      <label for="placeholder_image_url">Placeholder photo link (optional)</label>
      <input type="text" id="placeholder_image_url" name="placeholder_image_url" value="<?= h($project['placeholder_image_url']) ?>" maxlength="500" placeholder="https://… — only used until real photos are uploaded">
    </div>
  </div>

  <label for="description">Description (optional)</label>
  <textarea id="description" name="description" placeholder="Shown in the photo gallery"><?= h($project['description']) ?></textarea>

  <label><input type="checkbox" name="is_active" value="1" <?= $project['is_active'] ? 'checked' : '' ?>> Show on the website</label>
  <label><input type="checkbox" name="show_on_home" value="1" <?= $project['show_on_home'] ? 'checked' : '' ?>> Also show on the Home page (“Selected Work”)</label>

  <p class="row">
    <button type="submit" class="primary"><?= $id > 0 ? 'Save details' : 'Add project & continue to photos' ?></button>
  </p>
</form>

<?php if ($id > 0): ?>
<h2 id="photos" style="margin:36px 0 12px">Photos <span class="muted">(<?= count($photos) ?>)</span></h2>

<form method="post" enctype="multipart/form-data" class="card" id="upload-form">
  <?= csrf_field() ?>
  <input type="hidden" name="action" value="upload">
  <label class="dropzone" id="dropzone">
    <input type="file" name="photos[]" id="photo-input" accept="image/jpeg,image/png,image/webp" multiple>
    <strong>Drop photos here, or click to choose</strong>
    <span class="muted">JPG, PNG or WebP · up to 15 MB each · many at once. They are resized, compressed and
      black bars are trimmed automatically.</span>
    <span class="uploading" id="uploading">Uploading and processing… please wait.</span>
  </label>
</form>

<?php if ($photos): ?>
<div class="photo-grid">
  <?php foreach ($photos as $i => $ph): ?>
    <div class="photo<?= $i === 0 ? ' cover' : '' ?>">
      <a href="<?= h(project_photo_url($id, $ph['file_base'], $ph['file_ext'], 'full')) ?>" target="_blank" rel="noopener">
        <img src="<?= h(project_photo_url($id, $ph['file_base'], $ph['file_ext'], 'thumb')) ?>" alt="" loading="lazy">
      </a>
      <?php if ($i === 0): ?><span class="badge on cover-badge">Cover</span><?php endif; ?>
      <form method="post" class="photo-actions">
        <?= csrf_field() ?>
        <input type="hidden" name="photo_id" value="<?= (int) $ph['id'] ?>">
        <button type="submit" name="action" value="photo_left" class="small" <?= $i === 0 ? 'disabled' : '' ?> title="Move earlier">◀</button>
        <button type="submit" name="action" value="photo_right" class="small" <?= $i === count($photos) - 1 ? 'disabled' : '' ?> title="Move later">▶</button>
        <?php if ($i > 0): ?>
          <button type="submit" name="action" value="photo_cover" class="small">Make cover</button>
        <?php endif; ?>
        <button type="submit" name="action" value="photo_delete" class="small danger" onclick="return confirm('Delete this photo?');">✕</button>
      </form>
    </div>
  <?php endforeach; ?>
</div>
<p class="muted">The first photo is the cover on the website. Order here = order in the gallery.</p>
<?php else: ?>
  <p class="muted">No photos yet. <?= $project['placeholder_image_url'] ? 'The placeholder stock photo is shown until you upload real ones.' : 'This project appears on the website once it has a photo.' ?></p>
<?php endif; ?>

<script>
  // Drag-and-drop onto the zone, or pick files — either way, upload straight away.
  (function () {
    var zone = document.getElementById('dropzone');
    var input = document.getElementById('photo-input');
    var form = document.getElementById('upload-form');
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
      input.files = e.dataTransfer.files;
      send();
    });
  })();
</script>
<?php endif; ?>
<?php
page_footer();
