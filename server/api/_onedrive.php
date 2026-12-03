<?php
/**
 * Uploads CVs to the HR OneDrive/SharePoint folder through Microsoft Graph.
 *
 * Uses an Entra ID (Azure AD) app registration with the *application*
 * permission Files.ReadWrite.All (admin consent granted). The target folder
 * is found from its sharing link, so no folder path or IDs are needed —
 * just the link HR already uses. Settings live in careers-config.php under
 * 'onedrive'; while 'enabled' is false nothing here is called.
 */

declare(strict_types=1);

const GRAPH = 'https://graph.microsoft.com/v1.0';

function onedrive_enabled(): bool
{
    return !empty(config()['onedrive']['enabled']);
}

/**
 * Uploads a local file into the shared folder and returns its web URL.
 * Throws on any failure; the caller records the status.
 */
function onedrive_upload(string $localPath, string $fileName): string
{
    $token  = onedrive_token();
    $folder = onedrive_folder($token);

    // An upload session handles files of any size (simple PUT is capped at 4 MB).
    $session = graph_request(
        'POST',
        GRAPH . "/drives/{$folder['driveId']}/items/{$folder['id']}:/" . rawurlencode($fileName) . ':/createUploadSession',
        $token,
        json_encode(['item' => ['@microsoft.graph.conflictBehavior' => 'rename']]),
        ['Content-Type: application/json']
    );
    if (empty($session['uploadUrl'])) {
        throw new RuntimeException('OneDrive: no upload URL returned');
    }

    // Whole file in one chunk (CVs are capped at 5 MB, well under Graph's 60 MB chunk limit).
    $bytes = file_get_contents($localPath);
    if ($bytes === false) {
        throw new RuntimeException('OneDrive: cannot read stored CV');
    }
    $size = strlen($bytes);
    $item = graph_request(
        'PUT',
        $session['uploadUrl'],
        null, // the upload URL is pre-authorised; sending a token here is rejected
        $bytes,
        ['Content-Length: ' . $size, 'Content-Range: bytes 0-' . ($size - 1) . '/' . $size]
    );

    if (empty($item['webUrl'])) {
        throw new RuntimeException('OneDrive: upload finished without a file URL');
    }
    return $item['webUrl'];
}

/** App-only access token (client-credentials flow), cached for this request. */
function onedrive_token(): string
{
    static $token = null;
    if ($token !== null) {
        return $token;
    }

    $c = config()['onedrive'];
    $res = http_call(
        'POST',
        'https://login.microsoftonline.com/' . rawurlencode($c['tenant_id']) . '/oauth2/v2.0/token',
        http_build_query([
            'grant_type'    => 'client_credentials',
            'client_id'     => $c['client_id'],
            'client_secret' => $c['client_secret'],
            'scope'         => 'https://graph.microsoft.com/.default',
        ]),
        ['Content-Type: application/x-www-form-urlencoded']
    );
    $data = json_decode($res['body'], true);
    if ($res['status'] !== 200 || empty($data['access_token'])) {
        throw new RuntimeException('OneDrive: sign-in failed (' . $res['status'] . ') ' . ($data['error_description'] ?? ''));
    }
    return $token = $data['access_token'];
}

/** Resolves the configured sharing link to the folder's drive + item IDs. */
function onedrive_folder(string $token): array
{
    $shareUrl = config()['onedrive']['share_url'];
    // Graph "shares" API: 'u!' + unpadded base64url of the sharing URL
    $shareId = 'u!' . rtrim(strtr(base64_encode($shareUrl), '+/', '-_'), '=');
    $item = graph_request('GET', GRAPH . '/shares/' . $shareId . '/driveItem', $token);

    if (empty($item['id']) || empty($item['parentReference']['driveId']) || !isset($item['folder'])) {
        throw new RuntimeException('OneDrive: sharing link does not point to a folder');
    }
    return ['id' => $item['id'], 'driveId' => $item['parentReference']['driveId']];
}

/** Graph call returning decoded JSON; throws with Graph's error message on failure. */
function graph_request(string $method, string $url, ?string $token, ?string $body = null, array $headers = []): array
{
    if ($token !== null) {
        $headers[] = 'Authorization: Bearer ' . $token;
    }
    $res = http_call($method, $url, $body, $headers);
    $data = json_decode($res['body'], true) ?? [];
    if ($res['status'] < 200 || $res['status'] >= 300) {
        $msg = $data['error']['message'] ?? substr($res['body'], 0, 300);
        throw new RuntimeException("OneDrive: {$method} failed ({$res['status']}) {$msg}");
    }
    return $data;
}

/** @return array{status:int, body:string} */
function http_call(string $method, string $url, ?string $body, array $headers): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST  => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT        => 60,
    ]);
    if ($body !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    }
    // (No curl_close: handles are freed automatically since PHP 8, and it is deprecated.)
    $responseBody = curl_exec($ch);
    if ($responseBody === false) {
        throw new RuntimeException('OneDrive: network error ' . curl_error($ch));
    }
    $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    return ['status' => $status, 'body' => (string) $responseBody];
}

/* ----------------------------- Upload + retries ------------------------------
 *
 * Attempt 1 happens right after the applicant submits. If it fails, the cron
 * job (_retry-cron.php, every 15 min) makes up to 3 more attempts, spaced out
 * so a temporary Microsoft problem has time to clear:
 *
 *   attempt 1 → now      attempt 2 → +15 min    attempt 3 → +1 h    attempt 4 → +6 h
 *
 * While retries remain, upload_status stays 'pending'. After the last one it
 * becomes 'failed', an alert email is sent, and HR can press Retry in admin.
 * Once a CV is safely in OneDrive, the server copy is deleted.
 * --------------------------------------------------------------------------- */

const MAX_UPLOAD_ATTEMPTS = 4;
/** Minutes to wait after attempt N (index N-1) before the next automatic try. */
const RETRY_DELAYS_MINUTES = [15, 60, 360];

/**
 * Tries to send one application's CV to OneDrive and records the outcome.
 *
 * @param bool $automatic true for apply.php and the cron job (schedules the
 *                        next retry, sends the alert on final failure);
 *                        false for the admin's manual Retry button.
 */
function push_application_to_onedrive(int $id, bool $automatic = true): bool
{
    $stmt = db()->prepare('SELECT * FROM applications WHERE id = ?');
    $stmt->execute([$id]);
    $app = $stmt->fetch();
    if (!$app || $app['upload_status'] === 'uploaded') {
        return (bool) $app;
    }

    $local = upload_dir() . DIRECTORY_SEPARATOR . basename($app['cv_stored_name']);
    $attempt = (int) $app['upload_attempts'] + 1;

    try {
        if (!is_file($local)) {
            throw new RuntimeException('Stored CV file is missing on the server');
        }

        // Name the file so HR can tell applications apart without opening them
        $slug = trim((string) preg_replace('/[^A-Za-z0-9]+/', '-', $app['job_title']), '-');
        $orig = (string) preg_replace('/[^A-Za-z0-9._-]+/', '_', $app['cv_original_name']);
        $notice = $app['notice_days'] === null ? '' : '_notice-' . ((int) $app['notice_days'] === 0 ? 'immediate' : (int) $app['notice_days'] . 'd');
        $name = sprintf('%05d_%s_%s%s%s_%s', $app['id'], $slug, $app['expected_salary'], $app['salary_currency'], $notice, $orig);

        $url = onedrive_upload($local, $name);

        db()->prepare(
            "UPDATE applications
                SET upload_status = 'uploaded', cv_sharepoint_url = ?, upload_attempts = ?,
                    upload_error = NULL, next_retry_at = NULL
              WHERE id = ?"
        )->execute([$url, $attempt, $id]);

        // OneDrive now holds the CV; the server copy is no longer needed
        if (!@unlink($local)) {
            error_log("[careers] Uploaded application {$id} but could not delete the server copy {$local}");
        }
        return true;
    } catch (Throwable $e) {
        error_log("[careers] OneDrive upload for application {$id} (attempt {$attempt}) failed: " . $e->getMessage());
        $reason = friendly_upload_error($e->getMessage());

        // Keep the automatic schedule going while attempts remain — also when HR
        // pressed "Retry now" on a still-pending item. Already-failed items stay failed.
        $retriesLeft = $attempt < MAX_UPLOAD_ATTEMPTS;
        if ($retriesLeft && ($automatic || $app['upload_status'] === 'pending')) {
            $delay = RETRY_DELAYS_MINUTES[$attempt - 1] ?? RETRY_DELAYS_MINUTES[count(RETRY_DELAYS_MINUTES) - 1];
            db()->prepare(
                "UPDATE applications
                    SET upload_status = 'pending', upload_attempts = ?, upload_error = ?,
                        next_retry_at = NOW() + INTERVAL ? MINUTE
                  WHERE id = ?"
            )->execute([$attempt, $reason, $delay, $id]);
        } else {
            // Out of automatic retries (or a manual retry failed): HR takes over
            db()->prepare(
                "UPDATE applications
                    SET upload_status = 'failed', upload_attempts = ?, upload_error = ?, next_retry_at = NULL
                  WHERE id = ?"
            )->execute([$attempt, $reason, $id]);

            if ($automatic) {
                send_upload_failed_alert($app, $attempt, $reason);
            }
        }
        return false;
    }
}

/** Turns Microsoft / network errors into a reason HR can act on (raw detail is in the error log). */
function friendly_upload_error(string $raw): string
{
    $map = [
        'AADSTS7000222'               => 'The OneDrive client secret has EXPIRED. Create a new secret in Entra (Certificates & secrets) and put its Value in careers-config.php.',
        'AADSTS7000215'               => 'The OneDrive client secret is wrong. Check client_secret in careers-config.php (use the Value, not the Secret ID).',
        'AADSTS700016'                => 'The app (client_id) was not found. Check client_id and tenant_id in careers-config.php.',
        'AADSTS90002'                 => 'The tenant_id in careers-config.php is wrong.',
        'invalid_client'              => 'Microsoft rejected the app login. Check client_id and client_secret in careers-config.php.',
        'Authorization_RequestDenied' => 'Permission missing. In Entra → API permissions, add Files.ReadWrite.All (Application) and Grant admin consent.',
        'accessDenied'                => 'Permission missing. In Entra → API permissions, add Files.ReadWrite.All (Application) and Grant admin consent.',
        '(403)'                       => 'Permission missing. In Entra → API permissions, add Files.ReadWrite.All (Application) and Grant admin consent.',
        '(401)'                       => 'Microsoft refused the login token. Check the app details and admin consent.',
        'does not point to a folder'  => 'share_url in careers-config.php is not a folder link (it must contain /:f:/).',
        '(404)'                       => 'The OneDrive folder was not found. Check share_url in careers-config.php.',
        'network error'               => 'Could not reach Microsoft (network problem). Usually temporary.',
        '(429)'                       => 'Microsoft is limiting requests right now. Usually temporary.',
        '(503)'                       => 'Microsoft OneDrive is temporarily unavailable.',
        '(502)'                       => 'Microsoft OneDrive is temporarily unavailable.',
        '(500)'                       => 'Microsoft OneDrive had an internal error. Usually temporary.',
        'Stored CV file is missing'   => 'The CV file is missing on the server, so it cannot be uploaded.',
    ];
    foreach ($map as $needle => $message) {
        if (stripos($raw, $needle) !== false) {
            return $message;
        }
    }
    return mb_substr('Upload failed: ' . $raw, 0, 480);
}

/**
 * Emails the configured address once an application has failed every
 * automatic attempt. Uses the server's own mail (cPanel). Never throws.
 */
function send_upload_failed_alert(array $app, int $attempts, string $reason): void
{
    $to = trim((string) (config()['alert_email'] ?? ''));
    if ($to === '' || !filter_var($to, FILTER_VALIDATE_EMAIL)) {
        return;
    }

    $from = (string) (config()['alert_from'] ?? 'no-reply@dynamicdelta.net');
    $adminUrl = (string) (config()['admin_url'] ?? 'https://dynamicdelta.net/new/ddadmin/applications.php');
    $oneLine = static fn(string $s): string => trim((string) preg_replace('/[\r\n]+/', ' ', $s));

    $subject = $oneLine("CV upload to OneDrive failed - application #{$app['id']} ({$app['job_title']})");
    $body = implode("\n", [
        'A job application could not be copied to OneDrive after ' . $attempts . ' attempts.',
        '',
        'Application: #' . $app['id'],
        'Position:    ' . $oneLine($app['job_title']),
        'Salary:      ' . number_format((int) $app['expected_salary']) . ' ' . $app['salary_currency'] . ' / month',
        'Notice:      ' . notice_label($app['notice_days'] === null ? null : (int) $app['notice_days']),
        'Received:    ' . $app['created_at'],
        '',
        'Reason: ' . $reason,
        '',
        'The CV is safe on the server. Fix the reason above, then press Retry here:',
        $adminUrl,
    ]);

    $headers = implode("\r\n", [
        'From: Dynamic Delta Careers <' . $oneLine($from) . '>',
        'Content-Type: text/plain; charset=UTF-8',
    ]);

    try {
        if (!mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers)) {
            error_log("[careers] Alert email for application {$app['id']} could not be sent");
        }
    } catch (Throwable $e) {
        error_log('[careers] Alert email error: ' . $e->getMessage());
    }
}
