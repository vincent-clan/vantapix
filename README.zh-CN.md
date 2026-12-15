# Vantapix

简体中文 | [English](./README.md)

> [!WARNING]
> 仍在开发中。

一个基于 Nuxt 4 的自托管图床。根路径即登录页；所有图片、相册、用户、存储策略和设置都在会话之后。

开发者：[Vincent-the-gamer](https://github.com/Vincent-the-gamer)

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
- 多个本地存储策略，各自拥有独立目录和可选的公开访问基础 URL。
- 本地 JSON 元数据；无需数据库服务，单个 Node 进程即可运行。
- 登录页、控制台侧边栏和“关于”面板中展示开发者信息。

## 环境要求

- Bun 或 Node.js 22+。
- 一个可写的数据目录（默认为 `.data`）。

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

## 首次启动

如果 `db.json` 中没有任何用户，服务端会创建一个管理员：

- 用户名：`VANTAPIX_ADMIN_USERNAME`（默认 `admin`）
- 密码：`VANTAPIX_ADMIN_PASSWORD`（默认 `vantapix-demo`）
- 角色：`admin`，无限配额，使用默认存储策略

初始密码会以 scrypt 哈希保存。之后修改 `.env` 不会重写已存在账户的密码；请在登录后使用“账户”页面修改，或由管理员在用户页面重置密码。

默认本地策略名为 `本地磁盘`，根目录位于 `.data/uploads`。可以编辑它，也可以在“存储策略”下添加更多本地目录。未指定策略的用户会使用当前默认策略。

## 环境变量

| 变量                        | 默认值         | 用途                                                          |
| --------------------------- | -------------- | ------------------------------------------------------------- |
| `VANTAPIX_ADMIN_USERNAME`   | `admin`        | 初始化管理员的用户名。                                        |
| `VANTAPIX_ADMIN_PASSWORD`   | `vantapix-demo`| 初始化管理员的密码，请务必修改。                              |
| `VANTAPIX_SESSION_SECRET`   | 仅开发用回退值 | 会话 Cookie 的 HMAC 密钥，请使用 64 位随机字符。              |
| `VANTAPIX_API_TOKEN_PEPPER` | 仅开发用回退值 | 存储令牌哈希前添加的 pepper。                                 |
| `VANTAPIX_STORAGE_DIR`      | `.data`        | 元数据及默认本地策略所在目录。                                |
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
| `GET`          | `/api/site`               | 公开的站点名称、描述、ICP 及开发者信息        |
| `GET`          | `/api/options`            | 公开的上传限制与可接受格式                    |
| `GET/PATCH`    | `/api/settings`           | 仅管理员                                      |
| `GET/POST`     | `/api/users`              | 仅管理员                                      |
| `PATCH/DELETE` | `/api/users/:id`          | 仅管理员                                      |
| `GET/POST`     | `/api/storage`            | 仅管理员                                      |
| `PATCH/DELETE` | `/api/storage/:id`        | 仅管理员                                      |

## 安全提示

- 在对外开放实例前，请修改初始密码、会话密钥和令牌 pepper。
- 在 Node 进程前部署 HTTPS。请求为 HTTPS 时会话 Cookie 会设置 `Secure`。
- 图片直链按设计是公开的。请勿向公开实例上传私密内容。
- 默认密码只是本地便利，不能作为生产凭据。
- 管理员可以禁用用户或重置密码。系统始终至少保留一个启用状态的管理员。

## 限制

- 仅支持本地磁盘策略；S3、OSS、COS、七牛、又拍云、SFTP 和 WebDAV 尚未实现。
- 元数据为单个 JSON 文件，采用原子写入。适合个人或小团队实例，但不是多进程数据库。
- 没有公开注册页面；账号由管理员创建。
- 除配置的缩略图外，没有其他图片处理。
- 当前版本不会移除 EXIF。原始字节会原样保存。

## 致谢

演示图库和登录预览中的 18 张示例照片来自 Unsplash，列于 `/credits`。它们仅用于填充界面内容，并非作者以客服图库形式呈现的本人作品。
