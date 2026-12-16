# AGENTS.md

## Scope

Work confined to this repository. Reads, writes, and commands all stay inside the project root; anything above it is off-limits, and reaching outside it is something to ask about first.

Scratch lives in `.tmp/` at the project root — one directory, already gitignored. Every temporary artifact (drafts, generated output, debug logs, probe scripts) goes there, so the worktree ends up exactly as the user left it. Files that are part of the change itself go to their real home in the tree, not to `.tmp/`.

## Project map

Read this before exploring. Nuxt 4 + Vue 3 SFC frontend, Nitro server, sharp for images, a single JSON file as the database. No test suite and no linter; correctness is checked with `bun run typecheck` and a manual `bun run dev`.

```text
app/                        Nuxt frontend (Nuxt 4 srcDir, so `~/` = app/)
  app.vue                   <NuxtPage /> shell
  assets/app.css            the only stylesheet; console design system, no CSS framework
  pages/index.vue           login page at "/"
  pages/login.vue           redirects to "/" (legacy path)
  pages/register.vue        public registration page when enabled in settings
  pages/app/index.vue       console SPA: owns nearly all view state and data fetching (~990 lines)
  pages/credits.vue         sample-photo credits
  pages/license.vue         GPL text page
  pages/privacy.vue         static legal page
  pages/terms.vue           static legal page
  components/               presentational panels rendered by pages/app/index.vue
    AppSidebar              nav + user menu; switches ConsoleView
    DashboardPanel          overview cards and stats
    UploadZone              drag / paste / pick upload
    ImageCard               one grid tile
    ImageDetailModal        detail, copy links, rename, move, delete
    AlbumsPanel             album list and CRUD
    UsersPanel              admin user CRUD (exposes reset())
    StoragePanel            admin storage strategy CRUD (exposes reset())
    SettingsPanel           admin site/upload settings
    TokensPanel             API token list and creation
    AccountPanel            own profile and password
    AboutPanel              developer/version info
    ToastStack              transient notifications
  utils/format.ts           formatBytes, formatDate, apiMessage
server/                     Nitro server; files under api/ and routes/ are auto-routed
  middleware/security.ts    security headers
  middleware/auth.ts        page redirects for "/", "/login", "/register", "/app" only
  api/**                    REST endpoints; path maps to URL
    auth/                   login, logout, session, password
    images/                 list, upload, patch, delete, bulk-delete, bulk-album
    albums/ users/ storage/ tokens/ settings/  resource CRUD
    site.get.ts options.get.ts stats.get.ts    standalone public/stat endpoints
  routes/i/[file].get.ts    public original/thumbnail file serving (+ .head.ts)
  utils/                    auto-imported in server code
    db.ts                   paths, defaults, normalization, admin seeding, readDatabase/mutateDatabase
    auth.ts                 HMAC session cookie, Bearer tokens, requireAuth/requireAdmin, login throttle
    access.ts               permission checks and record → view mapping
    storage.ts              sharp validation + thumbnail, save/remove files, public URLs, resolveImageFile
    remote-storage.ts       SFTP (ssh2-sftp-client) and WebDAV file operations and connection checks
    storage-strategy.ts     storage strategy payload validation and driver-specific fields
    avatar.ts               avatar processing and storage (local disk or Blobs)
    blobs.ts                Netlify Blobs wrapper (db, images, avatars, conditional writes)
    runtime-mode.ts         local vs netlify storage mode detection and Netlify safety checks
    url.ts                  forwarded-aware origin/protocol and trusted client IP
    multipart.ts            busboy parser with file/batch limits; handles web-request body streams
    password.ts             scrypt hash/verify
shared/                     imported by both app/ and server/ (`~~/shared/...`)
  types.ts                  every record, view and DTO type
  site.ts                   DEVELOPER and APP_VERSION constants
public/                     static assets
  demo/*.webp               sample photos used by the login preview and /credits
  favicon.svg gpl-3.0.txt
netlify.toml                Netlify build template (bun build, dist, NITRO_PRESET=netlify)
.data/                      runtime state, gitignored — never commit or hand-edit
  db.json                   users, images, albums, tokens, strategies, settings
  uploads/                  default local storage strategy
```

## Conventions

- Path aliases: `~/` = `app/`, `~~/` = repo root. Shared types are imported as `~~/shared/types`.
- Endpoint naming follows Nitro: `server/api/<resource>/index.<method>.ts` and `<resource>/[id].<method>.ts`. Return plain objects; throw `createError({ statusCode, statusMessage })`. User-facing messages are Chinese.
- Every console endpoint calls `requireAuth` or `requireAdmin` from `server/utils/auth.ts`. Public by design: `api/site`, `api/options`, `api/auth/login`, `api/auth/register` (when `settings.registrationEnabled` is true), and `/i/:file`. Admin-only resources: settings, users, storage.
- Ownership goes through `server/utils/access.ts`: admins see everything, regular users only their own images/albums. Reuse these helpers instead of re-implementing role checks.
- All metadata goes through `readDatabase` / `mutateDatabase` (`mutateDatabase` serializes writes and rewrites the file atomically; in Netlify mode it uses Blobs ETag conditional writes with retries). Do not read or patch `.data/db.json` directly; the database is normalized on every read.
- Storage mode is `local` by default and switches to `netlify` automatically when `NETLIFY=true` (override with `VANTAPIX_STORAGE_MODE`). In local mode strategies can use `local`, `sftp` or `webdav` drivers with per-strategy credentials (`password` stays server-side and is stripped from `StorageStrategyView`). Netlify mode keeps `db.json`, `uploads/*` and `avatars/*` in Netlify Blobs and exposes only the default `Netlify Blobs` strategy; strategy mutation APIs are disabled there.
- The console UI is a single SPA at `app/pages/app/index.vue`: data fetching, view state and actions live there, and components receive props/emits. Put new global styles in `app/assets/app.css`.
- UI copy is Chinese while code, comments and identifiers are English. Keep new user-facing strings Chinese. Public registration is off by default and toggled through `settings.registrationEnabled`; new accounts are regular users.
- `README.md` (English) and `README.zh-CN.md` (Chinese) are mirrors; update both when changing documented behavior.
- Environment defaults and runtime config live in `nuxt.config.ts`; `.env.example` lists them. `.data`, `.nuxt`, `.output` are generated and gitignored.
