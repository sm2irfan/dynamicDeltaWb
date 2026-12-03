<?php
/**
 * Careers settings — TEMPLATE.
 *
 * On the server, copy this into  /home4/dynamicd/careers-config.php
 * (the folder ABOVE public_html, so it can never be opened in a browser)
 * and fill in the values there. Never put real passwords in this repo.
 */

return [
    // cPanel → Manage My Databases
    'db' => [
        'host' => 'localhost',
        'name' => 'dynamicd_careers',
        'user' => 'dynamicd_careers',
        'pass' => 'PASTE-THE-DATABASE-PASSWORD-HERE',
    ],

    // Where CVs are kept on the server (outside public_html). Created automatically.
    'upload_dir' => '/home4/dynamicd/careers-uploads',

    // Project photos uploaded in the admin page. Public (inside public_html) but OUTSIDE the
    // site's /new folder, so uploading a new website zip never deletes them.
    'media_dir' => '/home4/dynamicd/public_html/media/projects',
    'media_url' => 'https://dynamicdelta.net/media/projects',

    // Websites allowed to load jobs / send applications from another address
    'allowed_origins' => [
        'https://dynamicdelta.net',
        'https://www.dynamicdelta.net',
        'https://sm2irfan.github.io',
        'http://localhost:5173',
    ],

    // Email sent when a CV still hasn't reached OneDrive after all automatic retries.
    // Leave '' for no email. alert_from should be an address on this domain so it isn't marked as spam.
    'alert_email' => 'PASTE-HR-EMAIL-HERE',
    'alert_from'  => 'no-reply@dynamicdelta.net',
    'admin_url'   => 'https://dynamicdelta.net/new/ddadmin/applications.php',

    // Copy CVs into the HR OneDrive folder (Microsoft Entra app registration).
    // Leave 'enabled' => false until the app is set up; CVs stay on the server meanwhile.
    'onedrive' => [
        'enabled'       => false,
        'tenant_id'     => 'PASTE-DIRECTORY-TENANT-ID',
        'client_id'     => 'PASTE-APPLICATION-CLIENT-ID',
        'client_secret' => 'PASTE-CLIENT-SECRET-VALUE',
        // The folder's sharing link (OneDrive → folder → Share → Copy link)
        'share_url'     => 'PASTE-THE-FOLDER-SHARING-LINK',
    ],
];
