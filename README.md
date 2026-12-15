# Vantapix

English | [简体中文](./README.zh-CN.md)

> [!WARNING]
> In development.

A self-hosted image host built on Nuxt 4. The root URL is the login page; every image, album, user, storage strategy and setting lives behind the session.

Developer: [Vincent-the-gamer](https://github.com/Vincent-the-gamer)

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
- Multiple local storage strategies with independent directories and optional public base URLs.
- Local JSON metadata; no database service. One Node process.
- Developer information in the login page, console sidebar and About panel.

## Requirements

- Bun or Node.js 22+.
- A writable data directory (defaults to `.data`).

## Run locally

```bash
cp .env.example .env
# change VANTAPIX_ADMIN_PASSWORD and VANTAPIX_SESSION_SECRET first
bun install
bun run dev
```

Open `http://localhost:3000`. It is the login page. The default account is `admin`; the initial password is `VANTAPIX_ADMIN_PASSWORD` (the example uses `vantapix-demo`). Change it after the first login from the sidebar “账户” page.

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

## First boot

If `db.json` has no users, the server creates one administrator:

- username: `VANTAPIX_ADMIN_USERNAME` (default `admin`)
- password: `VANTAPIX_ADMIN_PASSWORD` (default `vantapix-demo`)
- role: `admin`, unlimited quota, default storage strategy

The initial password is hashed with scrypt. Changing `.env` later does not rewrite an existing account password; use “账户” after login, or an administrator can reset the password from the Users page.

The default local strategy is `本地磁盘`, with its root at `.data/uploads`. It can be edited, or extra local directories can be added under “存储策略”. A user without a strategy uses the current default strategy.

## Environment

| Variable                    | Default           | Purpose                                                                                     |
| --------------------------- | ----------------- | ------------------------------------------------------------------------------------------- |
| `VANTAPIX_ADMIN_USERNAME`   | `admin`           | Username for the seeded administrator.                                                      |
| `VANTAPIX_ADMIN_PASSWORD`   | `vantapix-demo`   | Password for the seeded administrator. Change it.                                           |
| `VANTAPIX_SESSION_SECRET`   | dev-only fallback | HMAC key for the session cookie. Use 64 random characters.                                  |
| `VANTAPIX_API_TOKEN_PEPPER` | dev-only fallback | Pepper added before token hashes are stored.                                                |
| `VANTAPIX_STORAGE_DIR`      | `.data`           | Metadata and the default local strategy.                                                    |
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

Back up by copying `.data` and every additional strategy directory. Restore by putting them back and restarting the process. Deleting an image removes both files and its metadata; deleting an album moves its images to “未分类”.

## API

Create a token in the console under “API 令牌”. A token uploads as its owner and uses that user’s storage strategy and quota.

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
| `GET`          | `/api/site`               | Public site name, description, ICP and developer       |
| `GET`          | `/api/options`            | Public upload limits and accepted formats              |
| `GET/PATCH`    | `/api/settings`           | Administrator only                                     |
| `GET/POST`     | `/api/users`              | Administrator only                                     |
| `PATCH/DELETE` | `/api/users/:id`          | Administrator only                                     |
| `GET/POST`     | `/api/storage`            | Administrator only                                     |
| `PATCH/DELETE` | `/api/storage/:id`        | Administrator only                                     |

## Security notes

- Change the initial password, session secret and token pepper before exposing the instance.
- Put HTTPS in front of the Node process. The session cookie sets `Secure` when the request is HTTPS.
- Direct image URLs are public by design. Do not upload private material to a public instance.
- The default password is a local convenience, not a production credential.
- An administrator can disable users or reset passwords. At least one active administrator is always kept.

## Limitations

- Local disk strategies only; S3, OSS, COS, Qiniu, Upyun, SFTP and WebDAV are not implemented.
- Metadata is a single JSON file, written atomically. It is fine for a personal or small-team instance; it is not a multi-process database.
- No public registration page; administrators create accounts.
- No image transformations beyond the configured thumbnail.
- No EXIF stripping in this version. The original bytes are stored unchanged.

## Credits

The 18 sample photographs in the demo library and login preview are from Unsplash and are listed on `/credits`. They are stand-ins for interface content, not the author’s work presented as a customer gallery.
