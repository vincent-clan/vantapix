# Vantapix

English | [简体中文](./README.zh-CN.md)

> [!WARNING]
> In development.

A self-hosted image host built on Nuxt 4. The root URL is the login page; every image, album, user, storage strategy and setting lives behind the session.

Developer: [Vincent-the-gamer](https://github.com/Vincent-the-gamer)

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/vincent-clan/vantapix)

Documentation: [`docs/index.html`](./docs/index.html) (English) · [`docs/zh/index.html`](./docs/zh/index.html) (Chinese).

## What works

- Login with a username and password. A default administrator is seeded on the first boot from `.env`.
- Multiple users: roles, enable/disable, per-user storage quota, and a storage strategy per user.
- Avatars and editable profiles: each user can upload an avatar and change their own username and display name; administrators can rename any user.
- Dashboard, images, albums, users, storage strategies, system settings and an account page.
- Drag, paste, or pick images; the accepted formats, per-file limit, batch limit and file count come from system settings.
- JPEG, PNG, WebP, GIF and AVIF input; Sharp writes a WebP thumbnail at the configured width.
- Albums, name search, bulk copy, bulk move, bulk delete.
- Direct URL, Markdown, HTML and BBCode copies, plus a thumbnail URL.
- Bearer API tokens per user; tokens are shown once and stored as SHA-256 hashes.
- Storage strategies: local disk directories, SFTP and WebDAV remotes (password/Basic auth with optional public base URLs), plus Netlify Blobs (one default site-scoped store).
- Optional public registration page at `/register`. It is disabled by default and toggled under System settings; self-registered accounts are regular users.
- Local JSON metadata; no database service. On Netlify the same `db.json` lives in Netlify Blobs with conditional writes.
- Developer information in the login page, console sidebar and About panel.
- English and Simplified Chinese interface: switch with the language control on the login page, console sidebar and legal pages. The selected locale is stored in `vantapix_locale`; without it the app follows `Accept-Language`. Console messages and API errors use the same locale.

## Requirements

- Bun or Node.js 22+.
- Local mode: a writable data directory (defaults to `.data`).
- Netlify mode: no writable disk is needed; Netlify Blobs is used automatically.

## Run locally

```bash
cp .env.example .env
# change VANTAPIX_ADMIN_PASSWORD and VANTAPIX_SESSION_SECRET first
bun install
bun run dev
```

Open `http://localhost:3000`. It is the login page. The default account is `admin`; the initial password is `VANTAPIX_ADMIN_PASSWORD` (the example uses `vantapix-demo`). Change it after the first login from the Account page in the sidebar.

Build and run:

```bash
bun run build
bun start
```

Docker:

```bash
docker build -t vantapix .
docker run -p 3000:3000 --env-file .env -v vantapix-data:/app/.data vantapix
```

## Deploy to Netlify

Click the **Deploy to Netlify** button above. The `repository=` parameter only names the template source: Netlify connects to your GitHub/GitLab account, **clones the repository into your own account**, and then shows a deploy configuration step where you fill in the required variables declared under `[template.environment]` in `netlify.toml`. Nothing is deployed from the upstream repository directly. If you prefer to use an existing fork, replace the `repository=` value with your fork's URL.

Fill these values in the Netlify configuration form (or set them under **Site configuration → Environment variables** and redeploy):

- `VANTAPIX_ADMIN_USERNAME` — initial administrator username (default `admin`).
- `VANTAPIX_ADMIN_PASSWORD` — initial administrator password, at least 8 characters. The local default `vantapix-demo` is rejected in Netlify mode.
- `VANTAPIX_SESSION_SECRET` and `VANTAPIX_API_TOKEN_PEPPER` — two independent random strings, at least 32 characters each (for example with `openssl rand -hex 32`).

Netlify then builds your cloned repository with `bun run build` using the `netlify` Nitro preset (see `netlify.toml`) and deploys the serverless function and static assets.

How Netlify mode works:

- `NETLIFY=true` selects `VANTAPIX_STORAGE_MODE=netlify` automatically. Everything lives in the site's Netlify Blobs store: `db.json`, originals and thumbnails under `uploads/`, and avatars under `avatars/`.
- Netlify mode uses the single default `Netlify Blobs` storage strategy. Creating, editing and deleting local storage strategies is disabled in the console and API.
- Netlify Functions limit synchronous request bodies to 6 MB. Netlify mode defaults uploads to 5 MB per file and per request, with at most 10 files per upload, and the settings API refuses larger values.
- Metadata writes use Netlify Blobs conditional writes (ETag compare-and-swap) with retries, so concurrent function instances do not silently overwrite each other.
- Production and deploy previews share the same site-scoped Blobs store. Set `VANTAPIX_BLOBS_STORE` to a different store name if you want isolated data.

## First boot

If `db.json` has no users, the server creates one administrator:

- username: `VANTAPIX_ADMIN_USERNAME` (default `admin`)
- password: `VANTAPIX_ADMIN_PASSWORD` (default `vantapix-demo`)
- role: `admin`, unlimited quota, default storage strategy

The initial password is hashed with scrypt. Changing `.env` later does not rewrite an existing account password; use the Account page after login, or an administrator can reset the password from the Users page.

The default local strategy is `Local disk`, with its root at `.data/uploads`. It can be edited, or extra strategies can be added under Storage strategies: local directories, SFTP (host, port, username, password, remote directory) or WebDAV (URL, optional username/password, remote directory). Remote credentials are stored in `db.json` and are never returned by the API. A user without a strategy uses the current default strategy.

In Netlify mode the default strategy is `Netlify Blobs` with the `uploads` prefix. It is created automatically on the first request; no filesystem directory is used.

## Environment

| Variable                    | Default           | Purpose                                                                                     |
| --------------------------- | ----------------- | ------------------------------------------------------------------------------------------- |
| `VANTAPIX_ADMIN_USERNAME`   | `admin`           | Username for the seeded administrator.                                                      |
| `VANTAPIX_ADMIN_PASSWORD`   | `vantapix-demo`   | Password for the seeded administrator. Change it.                                           |
| `VANTAPIX_SESSION_SECRET`   | dev-only fallback | HMAC key for the session cookie. Use 64 random characters.                                  |
| `VANTAPIX_API_TOKEN_PEPPER` | dev-only fallback | Pepper added before token hashes are stored.                                                |
| `VANTAPIX_STORAGE_DIR`      | `.data`           | Metadata and the default local strategy.                                                    |
| `VANTAPIX_STORAGE_MODE`     | auto              | `local` or `netlify`. When unset, `NETLIFY=true` selects `netlify`; otherwise `local`.        |
| `VANTAPIX_BLOBS_STORE`      | `vantapix`        | Netlify Blobs store name used in Netlify mode.                                               |
| `VANTAPIX_BLOBS_CONSISTENCY`| `strong`          | Netlify Blobs consistency mode: `strong` or `eventual`.                                      |
| `VANTAPIX_PUBLIC_BASE_URL`  | request origin    | Fallback origin for image links when neither the site URL nor a strategy public URL is set. |

## Data and backup

```text
.data/
  db.json                  users, settings, strategies, albums, image metadata, token hashes
  avatars/                 uploaded user avatars (WebP)
  uploads/                 default local strategy
    <id>.<ext>             original
    <id>-thumb.webp        thumbnail
  <other-strategy-root>/   any additional local strategy
```

Back up by copying `.data` and every additional strategy directory. Restore by putting them back and restarting the process. Deleting an image removes both files and its metadata; deleting an album moves its images to Uncategorized.

On Netlify the same data lives in Netlify Blobs instead: `db.json`, `uploads/<id>.<ext>`, `uploads/<id>-thumb.webp` and `avatars/<name>.webp`. The store is scoped to the Netlify site and survives deploys; local `.data` and Netlify Blobs are separate stores. Use the Netlify Blobs API if you need to export a backup.

## API

Create a token in the console under API tokens. A token uploads as its owner and uses that user’s storage strategy and quota.

```bash
curl -X POST http://localhost:3000/api/images/upload \
  -H "Authorization: Bearer vtp_your_token" \
  -F "files[]=@photo.jpg" \
  -F "albumId=optional_album_id"
```

The response contains `url`, `thumbUrl`, `width`, `height`, `size`, `mime`, `albumId`, `ownerName` and `storageName` for each saved image.

| Method         | Path                      | Purpose                                                |
| -------------- | ------------------------- | ------------------------------------------------------ |
| `POST`         | `/api/auth/login`         | Body `{ username, password }`; sets the session cookie |
| `POST`         | `/api/auth/register`      | Public when registration is enabled; body `{ username, password, displayName? }` |
| `POST`         | `/api/auth/logout`        | Clear the session                                      |
| `GET`          | `/api/auth/session`       | Current user and site name                             |
| `POST`         | `/api/auth/password`      | Body `{ current, next }`                               |
| `PATCH`        | `/api/auth/profile`       | Body `{ username, displayName }` for your own account  |
| `POST/DELETE`  | `/api/auth/avatar`        | Upload or remove your own avatar (max 5 MB)            |
| `GET`          | `/api/images`             | List with `page`, `limit`, `search`, `album`, `order`  |
| `POST`         | `/api/images/upload`      | Multipart upload; session cookie or Bearer token       |
| `PATCH`        | `/api/images/:id`         | Rename or set `albumId`                                |
| `DELETE`       | `/api/images/:id`         | Remove the record and both files                       |
| `POST`         | `/api/images/bulk-delete` | Body `{ ids }`                                         |
| `POST`         | `/api/images/bulk-album`  | Body `{ ids, albumId }`                                |
| `GET/POST`     | `/api/albums`             | List or create                                         |
| `PATCH/DELETE` | `/api/albums/:id`         | Rename or delete                                       |
| `GET/POST`     | `/api/tokens`             | List or create a token                                 |
| `DELETE`       | `/api/tokens/:id`         | Revoke                                                 |
| `GET`          | `/api/stats`              | Counts, bytes and quota                                |
| `GET`          | `/api/site`               | Public site name, description, ICP, storage mode and developer |
| `GET`          | `/api/options`            | Public upload limits and accepted formats              |
| `GET/PATCH`    | `/api/settings`           | Administrator only                                     |
| `GET/POST`     | `/api/users`              | Administrator only                                     |
| `PATCH/DELETE` | `/api/users/:id`          | Administrator only                                     |
| `GET/POST`     | `/api/storage`            | Administrator only                                     |
| `PATCH/DELETE` | `/api/storage/:id`        | Administrator only                                     |

## Security notes

- Change the initial password, session secret and token pepper before exposing the instance.
- Put HTTPS in front of the Node process. The session cookie sets `Secure` when the request is HTTPS; Netlify mode detects HTTPS from `x-forwarded-proto` and adds HSTS.
- Netlify mode fails closed on startup if `VANTAPIX_SESSION_SECRET` or `VANTAPIX_API_TOKEN_PEPPER` is missing, a default/placeholder, or shorter than 32 characters, or if the first-boot admin password is missing, the local default/placeholder, or shorter than 8 characters. Fill real values in the Netlify deploy form and change the password after the first login.
- Login throttling in Netlify mode keys on `x-nf-client-connection-ip`; the counter is in memory per function instance and resets on cold starts, so it is not a global rate limiter.
- Netlify Blobs is only accessed server-side through Netlify's runtime credentials; the console API never exposes store credentials or blob URLs.
- Direct image URLs are public by design. Do not upload private material to a public instance.
- The default password is a local convenience, not a production credential.
- An administrator can disable users or reset passwords. At least one active administrator is always kept.
- Public registration is off by default. When enabled, `/register` creates regular user accounts, is throttled per client IP, and can be turned off again under System settings.

## Limitations

- Local disk, SFTP, WebDAV and Netlify Blobs storage are implemented; S3, OSS, COS, Qiniu and Upyun are not.
- On Netlify only the default Netlify Blobs strategy is available; local, SFTP and WebDAV strategies and their management UI are disabled.
- Netlify Functions reject request bodies over 6 MB, so Netlify mode caps uploads at 5 MB per file/batch. Responses are also bounded by the function payload limit, which is why originals are capped.
- Metadata is a single JSON object, written atomically on disk and with ETag conditional writes on Netlify Blobs. It is fine for a personal or small-team instance; it is not a general-purpose database, and sustained write contention on Netlify returns a 503 after retries.
- Registration is opt-in and only creates regular users with the default storage strategy and no quota; administrators manage roles, quotas and accounts.
- No image transformations beyond the configured thumbnail.
- No EXIF stripping in this version. The original bytes are stored unchanged.

## Credits

The 18 sample photographs in the demo library and login preview are from Unsplash and are listed on `/credits`. They are stand-ins for interface content, not the author’s work presented as a customer gallery.
