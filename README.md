# Dynamic Delta Group — website

React + TypeScript + Vite site for Dynamic Delta Group.

- **Repository:** https://github.com/sm2irfan/dynamicDeltaWb
- **Live site:** https://sm2irfan.github.io/dynamicDeltaWb/

## Running locally

```
npm install      # first time only
npm run dev
```

Open http://localhost:5173/. Edits reload in the browser on save; stop with Ctrl+C.

If the browser console shows `504 (Outdated Optimize Dep)`, restart with `npm run dev -- --force`
and hard-refresh the page (Ctrl+Shift+R).

## Building

```
npm run build    # outputs to dist/
npm run preview  # serves dist/ locally to check the production build
```

## Deploying to GitHub Pages

```
npm run deploy
```

This builds the site (`predeploy`) and publishes `dist/` to the `gh-pages` branch of this repo.
GitHub Pages serves that branch at https://sm2irfan.github.io/dynamicDeltaWb/ — make sure
**Settings → Pages** is set to *Deploy from a branch*, `gh-pages`, `/ (root)`.

## Deploying to cPanel

```
npm run build:cpanel
```

This builds the site for the domain root (`/`) and packs `dist/` into `site-cpanel.zip`
in the project folder. Then in cPanel:

1. **File Manager** → open `public_html` (or the domain's document root). Back up and remove the
   old site files there first.
2. **Upload** `site-cpanel.zip`, then right-click it → **Extract** into `public_html`, and delete
   the zip.
3. Check **Settings → Show Hidden Files (dotfiles)** and confirm `.htaccess` is present — it makes
   page links like `/about` work on reload.

### In the `new` subfolder (alongside an existing site)

```
npm run build:cpanel-new
```

Builds for `https://yourdomain.com/new/` and creates `site-cpanel-new.zip`. In File Manager create
`public_html/new`, upload the zip **into that folder** and extract it there. Nothing in
`public_html` itself is touched, so the existing site keeps working. To update later, delete the
contents of `public_html/new` only and extract the new zip.

## Careers backend (PHP + MySQL on cPanel)

Jobs and applications live in the `dynamicd_careers` MySQL database. The PHP code is in
[server/](server/) and is added to the cPanel zips by `scripts/package-cpanel.mjs`:

| Path on the server | Purpose |
|---|---|
| `new/api/jobs.php` | Active jobs + currency list for the Careers page (read-only) |
| `new/api/apply.php` | Receives an application: CV (PDF/DOC/DOCX ≤ 5 MB) + expected salary |
| `new/ddadmin/` | Admin: log in, manage jobs, review applications, download CVs |
| `/home4/dynamicd/careers-config.php` | Settings & secrets — **outside public_html**, created by hand from [server/careers-config.sample.php](server/careers-config.sample.php) |
| `/home4/dynamicd/careers-uploads/` | Stored CVs — outside public_html, downloadable only by logged-in admins |

First admin account: open `/new/ddadmin/setup.php` once (it disables itself afterwards).

**OneDrive:** set `onedrive.enabled` and the Microsoft app details in `careers-config.php`. Each CV is
uploaded right after the applicant submits; once it is in OneDrive the server copy is deleted. A failed
upload is retried automatically after 15 min, 1 h and 6 h by a cPanel Cron Job (every 15 minutes):

```
/usr/local/bin/php -q /home4/dynamicd/public_html/new/api/_retry-cron.php
```

After the last attempt it is marked *Failed*, an email goes to `alert_email`, and HR can press
**Retry now** on the Applications page. Database changes are kept in [server/sql/](server/sql/).

The Careers page calls the API relatively on dynamicdelta.net, and calls
`https://dynamicdelta.net/new/api` from anywhere else (GitHub Pages, `npm run dev`) — those
origins must be listed in `allowed_origins` in the config.

### Testing the careers backend locally

1. Install **XAMPP** (for MySQL + phpMyAdmin), open the XAMPP Control Panel and **Start** *Apache* and *MySQL*.
2. In http://localhost/phpmyadmin create a database `dynamicd_careers` and run the same SQL as on the server.
3. Create `careers-config.php` in the project root (git-ignored) from
   [server/careers-config.sample.php](server/careers-config.sample.php), with
   `'user' => 'root', 'pass' => ''` and `'upload_dir' => __DIR__ . '/careers-uploads'`.
4. Create `.env.local` (git-ignored) containing `VITE_API_BASE=http://localhost:8000/api`.
5. Run `npm run dev:api` in one terminal and `npm run dev` in another.
   - Site: http://localhost:5173/careers
   - Admin: http://localhost:8000/ddadmin/setup.php (first time), then http://localhost:8000/ddadmin/

Delete `.env.local` (and restart `npm run dev`) to point the local site back at the live API.

### URL paths

The built site lives under `/dynamicDeltaWb/`, set as `base` in [vite.config.ts](vite.config.ts)
(the dev server uses `/` instead, so it runs at http://localhost:5173/). Everything else follows from it:

- Vite prefixes built asset URLs (scripts, styles, images, favicon) with the base.
- The router reads it via `import.meta.env.BASE_URL` in [src/App.tsx](src/App.tsx).
- Import images from `src/assets` (e.g. `import img from '../assets/images/gas.jpg'`) rather than
  writing paths like `/images/gas.jpg`, so they get the base automatically.

If the repository is ever renamed, update `base` in `vite.config.ts` and `homepage` in
`package.json` to match the new name, then redeploy.

### Deep links

GitHub Pages has no SPA fallback, so a reload on e.g. `/dynamicDeltaWb/about` would 404.
[public/404.html](public/404.html) (copied into `dist/` on every build) handles this: it fetches the
app's real `index.html` and swaps it in place without changing the URL, so the router opens the
requested page. It reads the project name from the URL, so it keeps working after a rename.
