<?php
/** Applications: review status, CV download, OneDrive link / retry, delete. */

declare(strict_types=1);

require __DIR__ . '/_bootstrap.php';
require_login();

const REVIEW_STATUSES = ['new', 'reviewed', 'shortlisted', 'rejected'];

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    require_post_with_csrf();
    $id = (int) ($_POST['id'] ?? 0);
    $action = (string) ($_POST['action'] ?? '');

    $stmt = db()->prepare('SELECT * FROM applications WHERE id = ?');
    $stmt->execute([$id]);
    $app = $stmt->fetch();

    if (!$app) {
        flash('That application no longer exists.', 'error');
    } elseif ($action === 'status') {
        $status = (string) ($_POST['review_status'] ?? '');
        if (in_array($status, REVIEW_STATUSES, true)) {
            db()->prepare('UPDATE applications SET review_status = ? WHERE id = ?')->execute([$status, $id]);
            flash("Application #{$id} marked {$status}.");
        }
    } elseif ($action === 'retry') {
        if (!onedrive_enabled()) {
            flash('OneDrive upload is switched off in careers-config.php.', 'error');
        } elseif (push_application_to_onedrive($id, false)) {
            flash("Application #{$id} uploaded to OneDrive (server copy removed).");
        } else {
            flash("Upload of #{$id} failed again — see the reason in the OneDrive column.", 'error');
        }
    } elseif ($action === 'delete') {
        $file = upload_dir() . DIRECTORY_SEPARATOR . basename($app['cv_stored_name']);
        $hadServerCopy = is_file($file);
        if ($hadServerCopy) {
            unlink($file);
        }
        db()->prepare('DELETE FROM applications WHERE id = ?')->execute([$id]);
        flash($app['upload_status'] === 'uploaded'
            ? "Application #{$id} deleted here. Its CV is in OneDrive — delete it there too if needed."
            : "Application #{$id} and its stored CV were deleted.");
    }

    // Return to the same filtered view
    redirect('applications.php' . (isset($_POST['back']) ? '?' . (string) $_POST['back'] : ''));
}

// --- Filters ---------------------------------------------------------------
$where = [];
$params = [];
$jobFilter = (int) ($_GET['job'] ?? 0);
$statusFilter = (string) ($_GET['status'] ?? '');
if ($jobFilter > 0) {
    $where[] = 'a.job_id = ?';
    $params[] = $jobFilter;
}
if (in_array($statusFilter, REVIEW_STATUSES, true)) {
    $where[] = 'a.review_status = ?';
    $params[] = $statusFilter;
}

// Notice-period filter: value => [label, SQL condition].
// Keys must not look like numbers — PHP would turn '30' into the integer 30.
$noticeFilters = [
    'immediate' => ['Immediate', 'a.notice_days = 0'],
    'within1m'  => ['Within 1 month', 'a.notice_days <= 30'],
    'within2m'  => ['Within 2 months', 'a.notice_days <= 60'],
    'over2m'    => ['More than 2 months', 'a.notice_days > 60'],
];
$noticeFilter = (string) ($_GET['notice'] ?? '');
if (isset($noticeFilters[$noticeFilter])) {
    $where[] = $noticeFilters[$noticeFilter][1];
}

$sql = 'SELECT a.* FROM applications a'
    . ($where ? ' WHERE ' . implode(' AND ', $where) : '')
    . ' ORDER BY a.created_at DESC, a.id DESC LIMIT 500';
$stmt = db()->prepare($sql);
$stmt->execute($params);
$apps = $stmt->fetchAll();

$jobs = db()->query('SELECT id, title FROM jobs ORDER BY sort_order, id')->fetchAll();
$back = http_build_query(array_filter([
    'job'    => $jobFilter ?: null,
    'status' => $statusFilter ?: null,
    'notice' => isset($noticeFilters[$noticeFilter]) ? $noticeFilter : null,
]));

page_header('Applications');
?>
<div class="row between">
  <h1 style="margin:0">Applications</h1>
  <form method="get" class="row">
    <select name="job" onchange="this.form.submit()">
      <option value="">All jobs</option>
      <?php foreach ($jobs as $j): ?>
        <option value="<?= (int) $j['id'] ?>" <?= $jobFilter === (int) $j['id'] ? 'selected' : '' ?>><?= h($j['title']) ?></option>
      <?php endforeach; ?>
    </select>
    <select name="status" onchange="this.form.submit()">
      <option value="">All statuses</option>
      <?php foreach (REVIEW_STATUSES as $s): ?>
        <option value="<?= $s ?>" <?= $statusFilter === $s ? 'selected' : '' ?>><?= ucfirst($s) ?></option>
      <?php endforeach; ?>
    </select>
    <select name="notice" onchange="this.form.submit()">
      <option value="">Any notice period</option>
      <?php foreach ($noticeFilters as $value => [$label]): ?>
        <option value="<?= h($value) ?>" <?= $noticeFilter === $value ? 'selected' : '' ?>><?= h($label) ?></option>
      <?php endforeach; ?>
    </select>
    <noscript><button type="submit">Filter</button></noscript>
  </form>
</div>

<?php if (!$apps): ?>
  <div class="card">No applications<?= $where ? ' match this filter' : ' yet' ?>.</div>
<?php else: ?>
<table>
  <thead>
    <tr><th>#</th><th>Received</th><th>Position</th><th>Expected salary</th><th>Notice period</th><th>CV</th><th>OneDrive</th><th>Status</th><th></th></tr>
  </thead>
  <tbody>
  <?php foreach ($apps as $a): ?>
    <tr>
      <td><?= (int) $a['id'] ?></td>
      <td><?= h(date('d M Y, H:i', strtotime($a['created_at']))) ?></td>
      <td><?= h($a['job_title']) ?><?= $a['job_id'] === null ? ' <span class="muted">(job deleted)</span>' : '' ?></td>
      <td><strong><?= number_format((int) $a['expected_salary']) ?></strong> <?= h($a['salary_currency']) ?> <span class="muted">/ month</span></td>
      <td>
        <?php $notice = $a['notice_days'] === null ? null : (int) $a['notice_days']; ?>
        <span class="badge <?= $notice === 0 ? 'on' : '' ?>"><?= h(notice_label($notice)) ?></span>
      </td>
      <td>
        <?php if (is_file(upload_dir() . DIRECTORY_SEPARATOR . basename($a['cv_stored_name']))): ?>
          <a href="cv.php?id=<?= (int) $a['id'] ?>" title="<?= h($a['cv_original_name']) ?>">Download</a>
        <?php elseif ($a['upload_status'] === 'uploaded' && $a['cv_sharepoint_url']): ?>
          <a href="<?= h($a['cv_sharepoint_url']) ?>" target="_blank" rel="noopener" title="<?= h($a['cv_original_name']) ?>">Open in OneDrive</a>
        <?php else: ?>
          <span class="muted">Missing</span>
        <?php endif; ?>
      </td>
      <td>
        <?php if ($a['upload_status'] === 'uploaded' && $a['cv_sharepoint_url']): ?>
          <a href="<?= h($a['cv_sharepoint_url']) ?>" target="_blank" rel="noopener"><span class="badge uploaded">Uploaded</span></a>
        <?php else: ?>
          <span class="badge <?= h($a['upload_status']) ?>"><?= h(ucfirst($a['upload_status'])) ?></span>
          <?php if ((int) $a['upload_attempts'] > 0): ?>
            <div class="muted">
              Attempt <?= (int) $a['upload_attempts'] ?> of <?= MAX_UPLOAD_ATTEMPTS ?>
              <?php if ($a['upload_status'] === 'pending' && $a['next_retry_at']): ?>
                · next try <?= h(date('d M, H:i', strtotime($a['next_retry_at']))) ?>
              <?php endif; ?>
            </div>
          <?php endif; ?>
          <?php if ($a['upload_error']): ?>
            <div class="error-reason"><?= h($a['upload_error']) ?></div>
          <?php endif; ?>
          <?php if (onedrive_enabled()): ?>
            <form method="post" class="inline">
              <?= csrf_field() ?>
              <input type="hidden" name="id" value="<?= (int) $a['id'] ?>">
              <input type="hidden" name="back" value="<?= h($back) ?>">
              <button type="submit" name="action" value="retry" class="small">Retry now</button>
            </form>
          <?php endif; ?>
        <?php endif; ?>
      </td>
      <td>
        <form method="post" class="inline">
          <?= csrf_field() ?>
          <input type="hidden" name="id" value="<?= (int) $a['id'] ?>">
          <input type="hidden" name="action" value="status">
          <input type="hidden" name="back" value="<?= h($back) ?>">
          <select name="review_status" onchange="this.form.submit()" aria-label="Review status">
            <?php foreach (REVIEW_STATUSES as $s): ?>
              <option value="<?= $s ?>" <?= $a['review_status'] === $s ? 'selected' : '' ?>><?= ucfirst($s) ?></option>
            <?php endforeach; ?>
          </select>
        </form>
      </td>
      <td>
        <form method="post" class="inline" onsubmit="return confirm('Delete this application and its stored CV? This cannot be undone.');">
          <?= csrf_field() ?>
          <input type="hidden" name="id" value="<?= (int) $a['id'] ?>">
          <input type="hidden" name="back" value="<?= h($back) ?>">
          <button type="submit" name="action" value="delete" class="small danger">Delete</button>
        </form>
      </td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
<p class="muted">
  OneDrive: <strong><?= onedrive_enabled() ? 'on' : 'off' ?></strong>.
  <?= onedrive_enabled()
      ? 'New CVs go to OneDrive automatically and the server copy is removed. If an upload fails it is retried after 15 min, 1 h and 6 h; after that it shows “Failed” (an alert email is sent) and stays safely on the server until you fix the reason and press Retry now.'
      : '“Pending” CVs are stored on the server; once OneDrive is switched on they upload automatically within 15 minutes.' ?>
</p>
<?php endif; ?>
<?php
page_footer();
