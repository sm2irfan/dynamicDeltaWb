<?php
/** Projects list: show/hide, Home page on/off, edit, delete. Changes are live within a minute. */

declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';
require_login();

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    require_post_with_csrf();
    $id = (int) ($_POST['id'] ?? 0);
    $action = (string) ($_POST['action'] ?? '');

    if ($action === 'toggle') {
        db()->prepare('UPDATE projects SET is_active = 1 - is_active WHERE id = ?')->execute([$id]);
        flash('Project visibility updated.');
    } elseif ($action === 'home') {
        db()->prepare('UPDATE projects SET show_on_home = 1 - show_on_home WHERE id = ?')->execute([$id]);
        flash('Home page selection updated.');
    } elseif ($action === 'delete') {
        db()->prepare('DELETE FROM projects WHERE id = ?')->execute([$id]); // photos rows cascade
        delete_project_photo_dir($id);
        flash('Project and its photos deleted.');
    }
    redirect('projects.php');
}

$projects = db()->query(
    'SELECT p.*,
            (SELECT COUNT(*) FROM project_photos f WHERE f.project_id = p.id) AS photo_count,
            (SELECT CONCAT(f.file_base, ".", f.file_ext) FROM project_photos f
              WHERE f.project_id = p.id ORDER BY f.sort_order, f.id LIMIT 1) AS cover
       FROM projects p
      ORDER BY p.sort_order, p.id'
)->fetchAll();

$homeCount = count(array_filter($projects, static fn($p) => $p['show_on_home'] && $p['is_active']));

page_header('Projects');
?>
<div class="row between">
  <h1 style="margin:0">Projects</h1>
  <a class="btn primary" href="project-edit.php">+ Add project</a>
</div>

<?php if (!$projects): ?>
  <div class="card">No projects yet. Click <strong>Add project</strong> to create the first one.</div>
<?php else: ?>
<table>
  <thead>
    <tr><th></th><th>Order</th><th>Project</th><th>Type</th><th>Photos</th><th>Website</th><th>Home page</th><th></th></tr>
  </thead>
  <tbody>
  <?php foreach ($projects as $p): ?>
    <?php
      $cover = null;
      if ($p['cover']) {
          [$base, $ext] = explode('.', $p['cover'], 2);
          $cover = project_photo_url((int) $p['id'], $base, $ext, 'thumb');
      } elseif ($p['placeholder_image_url']) {
          $cover = $p['placeholder_image_url'];
      }
      $live = $p['is_active'] && $cover;
    ?>
    <tr>
      <td>
        <?php if ($cover): ?>
          <img src="<?= h($cover) ?>" alt="" class="thumb">
        <?php else: ?>
          <div class="thumb empty">No photo</div>
        <?php endif; ?>
      </td>
      <td><?= (int) $p['sort_order'] ?></td>
      <td>
        <strong><?= h($p['title']) ?></strong>
        <div class="muted"><?= h($p['location']) ?><?= $p['year'] ? ' · ' . h($p['year']) : '' ?></div>
      </td>
      <td><?= h($p['sector']) ?></td>
      <td>
        <?php if ((int) $p['photo_count'] > 0): ?>
          <?= (int) $p['photo_count'] ?>
        <?php elseif ($p['placeholder_image_url']): ?>
          <span class="badge pending">Stock photo</span>
        <?php else: ?>
          <span class="badge failed">None</span>
        <?php endif; ?>
      </td>
      <td>
        <?php if ($live): ?>
          <span class="badge on">Visible</span>
        <?php elseif (!$p['is_active']): ?>
          <span class="badge">Hidden</span>
        <?php else: ?>
          <span class="badge pending" title="Shown once it has a photo">Waiting for photos</span>
        <?php endif; ?>
      </td>
      <td>
        <form method="post" class="inline">
          <?= csrf_field() ?>
          <input type="hidden" name="id" value="<?= (int) $p['id'] ?>">
          <button type="submit" name="action" value="home" class="small <?= $p['show_on_home'] ? 'primary' : '' ?>">
            <?= $p['show_on_home'] ? '✓ On Home' : 'Add to Home' ?>
          </button>
        </form>
      </td>
      <td>
        <div class="row">
          <a class="btn small" href="project-edit.php?id=<?= (int) $p['id'] ?>">Edit &amp; photos</a>
          <form method="post" class="inline">
            <?= csrf_field() ?>
            <input type="hidden" name="id" value="<?= (int) $p['id'] ?>">
            <button type="submit" name="action" value="toggle" class="small"><?= $p['is_active'] ? 'Hide' : 'Show' ?></button>
          </form>
          <form method="post" class="inline" onsubmit="return confirm('Delete this project and all its photos? This cannot be undone.');">
            <?= csrf_field() ?>
            <input type="hidden" name="id" value="<?= (int) $p['id'] ?>">
            <button type="submit" name="action" value="delete" class="small danger">Delete</button>
          </form>
        </div>
      </td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
<p class="muted">
  Lower order numbers appear first. The Home page shows up to the first 4 projects marked “On Home”
  (currently <?= $homeCount ?>). A project appears on the website once it has at least one photo
  (or a stock placeholder photo).
</p>
<?php endif; ?>
<?php
page_footer();
