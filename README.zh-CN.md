# Vantapix

简体中文 | [English](./README.md)

> [!WARNING]
> 仍在开发中。

一个基于 Nuxt 4 的自托管图床。根路径即登录页；所有图片、相册、用户、存储策略和设置都在会话之后。

开发者：[Vincent-the-gamer](https://github.com/Vincent-the-gamer)

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/vincent-clan/vantapix)

文档：[`docs/zh/index.html`](./docs/zh/index.html)（简体中文）· [`docs/index.html`](./docs/index.html)（英文）。

## 已完成的功能

- 使用用户名和密码登录。首次启动时根据 `.env` 初始化一个默认管理员。
- 多用户：角色、启用/禁用、每个用户的存储配额，以及每个用户的存储策略。
- 头像与资料：每个用户都可以上传头像、修改自己的用户名和显示名称；管理员也可以修改任意用户的用户名。
- 仪表盘、图片、相册、用户、存储策略、系统设置和账户页面。
- 支持拖拽、粘贴或选择图片；可接受的格式、单文件上限、批量上限和文件数量均来自系统设置。
- 支持 JPEG、PNG、WebP、GIF 和 AVIF 输入；Sharp 按配置宽度生成 WebP 缩略图。
- 相册、名称搜索、批量复制、批量移动、批量删除。
- 复制直链、Markdown、HTML 和 BBCode，以及缩略图链接。
- 每个用户可创建 Bearer API 令牌；令牌只展示一次，并以 SHA-256 哈希存储。
- 存储策略：本地目录、SFTP 与 WebDAV 远端（密码 / Basic 认证，可选公开访问基础 URL），以及 Netlify Blobs（默认单个站点级存储）。
- 可选的公开注册页 `/register`。默认关闭，可在“系统设置”中开启；自助注册的账号为普通用户。
- 本地 JSON 元数据；无需数据库服务。Netlify 上同一份 `db.json` 存在 Netlify Blobs 中，并通过条件写避免并发覆盖。
- 登录页、控制台侧边栏和“关于”面板中展示开发者信息。
- 界面支持简体中文与英文：可在登录页、控制台侧栏和法律页面使用 `EN` / `中文` 控件切换语言；所选语言保存在 `vantapix_locale` Cookie 中，未设置时跟随浏览器的 `Accept-Language`。控制台提示与 API 错误使用同一语言。

## 环境要求

- Bun 或 Node.js 22+。
- 本地模式：一个可写的数据目录（默认为 `.data`）。
- Netlify 模式：不需要可写磁盘，自动使用 Netlify Blobs。

## 本地运行

```bash
cp .env.example .env
# 先修改 VANTAPIX_ADMIN_PASSWORD 和 VANTAPIX_SESSION_SECRET
bun install
bun run dev
```

打开 `http://localhost:3000`，这就是登录页。默认账号为 `admin`，初始密码为 `VANTAPIX_ADMIN_PASSWORD`（示例中使用 `vantapix-demo`）。首次登录后请在侧边栏的“账户”页面修改密码。

构建并运行：

```bash
bun run build
bun start
```

Docker：

```bash
docker build -t vantapix .
docker run -p 3000:3000 --env-file .env -v vantapix-data:/app/.data vantapix
```

## 部署到 Netlify

点击上方的 **Deploy to Netlify** 按钮。`repository=` 参数只是模板源地址：Netlify 会连接你的 GitHub/GitLab 账号，**把仓库克隆到你自己账号下**，随后进入部署配置页，让你填写 `netlify.toml` 中 `[template.environment]` 声明的必填部署参数后再部署，不会直接从上游仓库部署。如果你想使用已有的 fork，把 `repository=` 后面的地址换成你的 fork 地址即可。

请在 Netlify 配置表单中填写以下参数（也可以之后在 **Site configuration → Environment variables** 中设置并重新部署）：

- `VANTAPIX_ADMIN_USERNAME`：初始管理员用户名（默认 `admin`）。
- `VANTAPIX_ADMIN_PASSWORD`：初始管理员密码，至少 8 个字符。Netlify 模式会拒绝本地默认值 `vantapix-demo`。
- `VANTAPIX_SESSION_SECRET` 和 `VANTAPIX_API_TOKEN_PEPPER`：两个独立的随机字符串，各至少 32 个字符（例如使用 `openssl rand -hex 32`）。

之后 Netlify 会用 `netlify` Nitro 预设对你克隆出来的仓库执行 `bun run build`（配置见 `netlify.toml`），并部署无服务器函数和静态资源。

Netlify 模式说明：

- 运行时 `NETLIFY=true` 会自动选择 `VANTAPIX_STORAGE_MODE=netlify`。所有数据都在站点绑定的 Netlify Blobs 存储中：`db.json`、`uploads/` 下的原图和缩略图，以及 `avatars/` 下的头像。
- Netlify 模式只使用默认的 `Netlify Blobs` 存储策略，控制台和 API 都禁用新增、编辑、删除本地存储策略。
- Netlify Functions 的同步请求体上限为 6 MB。Netlify 模式默认将单文件和单次上传上限设为 5 MB，单次最多 10 个文件；设置 API 也会拒绝更大的值。
- 元数据写入使用 Netlify Blobs 条件写（ETag compare-and-swap）和重试，避免多个函数实例并发覆盖。
- 生产环境和部署预览共享同一个站点级 Blobs 存储；需要隔离数据时可设置不同的 `VANTAPIX_BLOBS_STORE`。

## 首次启动

如果 `db.json` 中没有任何用户，服务端会创建一个管理员：

- 用户名：`VANTAPIX_ADMIN_USERNAME`（默认 `admin`）
- 密码：`VANTAPIX_ADMIN_PASSWORD`（默认 `vantapix-demo`）
- 角色：`admin`，无限配额，使用默认存储策略

初始密码会以 scrypt 哈希保存。之后修改 `.env` 不会重写已存在账户的密码；请在登录后使用“账户”页面修改，或由管理员在用户页面重置密码。

默认本地策略名为 `本地磁盘`，根目录位于 `.data/uploads`。可以编辑它，也可以在“存储策略”下添加更多策略：本地目录、SFTP（主机、端口、用户名、密码、远程目录）或 WebDAV（地址、可选用户名/密码、远程目录）。远端凭据保存在 `db.json` 中，API 不会返回。未指定策略的用户会使用当前默认策略。

Netlify 模式下默认策略为 `Netlify Blobs`，前缀为 `uploads`，在首次请求时自动创建，不使用文件系统目录。

## 环境变量

| 变量                        | 默认值         | 用途                                                          |
| --------------------------- | -------------- | ------------------------------------------------------------- |
| `VANTAPIX_ADMIN_USERNAME`   | `admin`        | 初始化管理员的用户名。                                        |
| `VANTAPIX_ADMIN_PASSWORD`   | `vantapix-demo`| 初始化管理员的密码，请务必修改。                              |
| `VANTAPIX_SESSION_SECRET`   | 仅开发用回退值 | 会话 Cookie 的 HMAC 密钥，请使用 64 位随机字符。              |
| `VANTAPIX_API_TOKEN_PEPPER` | 仅开发用回退值 | 存储令牌哈希前添加的 pepper。                                 |
| `VANTAPIX_STORAGE_DIR`      | `.data`        | 元数据及默认本地策略所在目录。                                |
| `VANTAPIX_STORAGE_MODE`     | 自动           | `local` 或 `netlify`。未设置时 `NETLIFY=true` 选择 `netlify`，否则 `local`。 |
| `VANTAPIX_BLOBS_STORE`      | `vantapix`     | Netlify 模式下使用的 Netlify Blobs 存储名。                    |
| `VANTAPIX_BLOBS_CONSISTENCY`| `strong`       | Netlify Blobs 一致性模式：`strong` 或 `eventual`。             |
| `VANTAPIX_PUBLIC_BASE_URL`  | 请求来源       | 当站点 URL 和策略公开 URL 都未设置时，图片链接的回退来源。    |

## 数据与备份

```text
.data/
  db.json                  用户、设置、策略、相册、图片元数据、令牌哈希
  avatars/                 上传的用户头像（WebP）
  uploads/                 默认本地策略
    <id>.<ext>             原图
    <id>-thumb.webp        缩略图
  <其他策略根目录>/         任何额外的本地策略
```

备份时复制 `.data` 以及每个额外的策略目录；恢复时放回原处并重启进程即可。删除图片会同时移除两个文件及其元数据；删除相册会将其中的图片移动到“未分类”。

Netlify 上相同的数据存在 Netlify Blobs 中：`db.json`、`uploads/<id>.<ext>`、`uploads/<id>-thumb.webp` 和 `avatars/<name>.webp`。存储按 Netlify 站点隔离，重新部署不会清空；本地 `.data` 与 Netlify Blobs 是两套独立数据。需要导出备份时可通过 Netlify Blobs API 读取。

## API

在控制台的“API 令牌”中创建令牌。令牌以其所属用户的身份上传，并使用该用户的存储策略和配额。

```bash
curl -X POST http://localhost:3000/api/images/upload \
  -H "Authorization: Bearer vtp_your_token" \
  -F "files[]=@photo.jpg" \
  -F "albumId=optional_album_id"
```

响应中会为每张已保存的图片返回 `url`、`thumbUrl`、`width`、`height`、`size`、`mime`、`albumId`、`ownerName` 和 `storageName`。

| 方法           | 路径                      | 用途                                          |
| -------------- | ------------------------- | --------------------------------------------- |
| `POST`         | `/api/auth/login`         | 请求体 `{ username, password }`；设置会话 Cookie |
| `POST`         | `/api/auth/register`      | 开启公开注册后公开；请求体 `{ username, password, displayName? }` |
| `POST`         | `/api/auth/logout`        | 清除会话                                      |
| `GET`          | `/api/auth/session`       | 当前用户及站点名称                            |
| `POST`         | `/api/auth/password`      | 请求体 `{ current, next }`                    |
| `PATCH`        | `/api/auth/profile`       | 修改自己的用户名和显示名称                    |
| `POST/DELETE`  | `/api/auth/avatar`        | 上传或移除自己的头像（最大 5 MB）             |
| `GET`          | `/api/images`             | 列表，支持 `page`、`limit`、`search`、`album`、`order` |
| `POST`         | `/api/images/upload`      | 多部分上传；会话 Cookie 或 Bearer 令牌        |
| `PATCH`        | `/api/images/:id`         | 重命名或设置 `albumId`                        |
| `DELETE`       | `/api/images/:id`         | 删除记录及两个文件                            |
| `POST`         | `/api/images/bulk-delete` | 请求体 `{ ids }`                              |
| `POST`         | `/api/images/bulk-album`  | 请求体 `{ ids, albumId }`                     |
| `GET/POST`     | `/api/albums`             | 列出或创建                                    |
| `PATCH/DELETE` | `/api/albums/:id`         | 重命名或删除                                  |
| `GET/POST`     | `/api/tokens`             | 列出或创建令牌                                |
| `DELETE`       | `/api/tokens/:id`         | 吊销令牌                                      |
| `GET`          | `/api/stats`              | 数量、字节数与配额                            |
| `GET`          | `/api/site`               | 公开的站点名称、描述、ICP、存储模式及开发者信息 |
| `GET`          | `/api/options`            | 公开的上传限制与可接受格式                    |
| `GET/PATCH`    | `/api/settings`           | 仅管理员                                      |
| `GET/POST`     | `/api/users`              | 仅管理员                                      |
| `PATCH/DELETE` | `/api/users/:id`          | 仅管理员                                      |
| `GET/POST`     | `/api/storage`            | 仅管理员                                      |
| `PATCH/DELETE` | `/api/storage/:id`        | 仅管理员                                      |

## 安全提示

- 在对外开放实例前，请修改初始密码、会话密钥和令牌 pepper。
- 在 Node 进程前部署 HTTPS。请求为 HTTPS 时会话 Cookie 会设置 `Secure`；Netlify 模式通过 `x-forwarded-proto` 判断 HTTPS 并发送 HSTS。
- Netlify 模式下如果缺少 `VANTAPIX_SESSION_SECRET` 或 `VANTAPIX_API_TOKEN_PEPPER`、仍为默认值/占位值或短于 32 个字符，或首次启动管理员密码缺失/为本地默认值/占位值/短于 8 个字符，服务会直接拒绝初始化。请在 Netlify 部署表单中填写真实值，首次登录后修改密码。
- Netlify 模式的登录限流按 `x-nf-client-connection-ip` 计数；计数保存在单个函数实例内存中，冷启动会重置，不是全局限流器。
- Netlify Blobs 只通过 Netlify 运行时凭据在服务端访问，控制台 API 不会暴露存储凭据或 Blobs 地址。
- 图片直链按设计是公开的。请勿向公开实例上传私密内容。
- 默认密码只是本地便利，不能作为生产凭据。
- 管理员可以禁用用户或重置密码。系统始终至少保留一个启用状态的管理员。
- 公开注册默认关闭。开启后 `/register` 会创建普通用户账号，按客户端 IP 限流，也可在“系统设置”中重新关闭。

## 限制

- 已实现本地磁盘、SFTP、WebDAV 和 Netlify Blobs 存储；S3、OSS、COS、七牛和又拍云尚未实现。
- Netlify 上仅提供默认的 Netlify Blobs 策略，本地、SFTP 和 WebDAV 策略及其管理界面被禁用。
- Netlify Functions 拒绝超过 6 MB 的请求体，因此 Netlify 模式将单文件/单次上传限制在 5 MB；函数响应也受同一负载上限约束，因此原图必须限大小。
- 元数据为单个 JSON 对象，本地磁盘采用原子写，Netlify Blobs 采用 ETag 条件写。适合个人或小团队实例，不是通用数据库；Netlify 上持续写冲突重试后可能返回 503。
- 注册需要手动开启，且只创建使用默认存储策略、无配额的普通用户；角色、配额和账号仍由管理员管理。
- 除配置的缩略图外，没有其他图片处理。
- 当前版本不会移除 EXIF。原始字节会原样保存。

## 致谢

演示图库和登录预览中的 18 张示例照片来自 Unsplash，列于 `/credits`。它们仅用于填充界面内容，并非作者以客服图库形式呈现的本人作品。
