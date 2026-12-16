export const LOCALES = ["en", "zh-CN"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "vantapix_locale";

export type MessageParams = Record<string, string | number>;
type Entry = string | ((params: MessageParams) => string);

export function normalizeLocale(value: unknown): Locale | null {
  return value === "en" || value === "zh-CN" ? value : null;
}

export function localeFromAcceptLanguage(value: unknown): Locale {
  const header = String(value || "").toLowerCase();
  return /\bzh(-|_|,|;|\s|$)/.test(header) ? "zh-CN" : "en";
}

export function resolveLocale(
  cookieValue: unknown,
  acceptLanguage?: unknown,
): Locale {
  return (
    normalizeLocale(cookieValue) ??
    localeFromAcceptLanguage(acceptLanguage) ??
    DEFAULT_LOCALE
  );
}

export function interpolate(template: string, params?: MessageParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] === undefined ? `{${key}}` : String(params[key]),
  );
}

/**
 * Message catalogs use the Chinese source string as the key. `zh-CN` returns the
 * source with placeholders filled; `en` looks up the English catalog. Entries for
 * messages that originate in English are present in the `zh-CN` catalog.
 */
export const catalogs: Record<Locale, Record<string, Entry>> = {
  en: {
    // language switcher
    切换语言: "Switch language",
    EN: "EN",
    中文: "中文",

    // common
    关闭提示: "Dismiss notification",
    从未: "Never",
    未知: "Unknown",
    复制: "Copy",
    已复制: "Copied",
    保存: "Save",
    取消: "Cancel",
    编辑: "Edit",
    删除: "Delete",
    重命名: "Rename",
    刷新: "Refresh",
    管理员: "Administrator",
    普通用户: "User",
    用户: "Users",
    "one:用户": "User",
    不限: "Unlimited",
    启用: "Enabled",
    停用: "Disabled",
    本地磁盘: "Local disk",
    本地磁盘策略: "Local disk strategy",
    Netlify_Blobs: "Netlify Blobs",
    "确认": "Confirm",

    // login
    "登录 {site}": "Sign in · {site}",
    "self-hosted image host": "self-hosted image host",
    "SELF-HOSTED IMAGE HOST": "SELF-HOSTED IMAGE HOST",
    "登录 {site} 控制台。": "Sign in to {site} console.",
    "管理图片、相册、用户、存储策略和站点设置。原图、缩略图与直链都留在自己的磁盘上。":
      "Manage images, albums, users, storage strategies and site settings. Originals, thumbnails and direct links stay on your own machine.",
    "localhost:3000 / 概览": "localhost:3000 / Overview",
    概览: "Overview",
    图片: "Images",
    相册: "Albums",
    存储: "Storage",
    设置: "Settings",
    "128 张图片": "128 images",
    图片_short: "Images",
    相册_short: "Albums",
    用户_short: "Users",
    "开发者 {name}": "Developer {name}",
    CONSOLE_ACCESS: "CONSOLE ACCESS",
    账号登录: "Account sign-in",
    "用管理员创建的账号进入控制台。": "Use an account created by an administrator.",
    用户名: "Username",
    密码: "Password",
    输入密码: "Enter password",
    进入控制台: "Enter console",
    "正在验证…": "Verifying…",
    "输入用户名。": "Enter a username.",
    "输入密码。": "Enter a password.",
    "账号或密码不正确。": "The username or password is incorrect.",
    "初始管理员为 admin，密码来自 .env 中的 VANTAPIX_ADMIN_PASSWORD；首次登录后请在“账户”页面修改。":
      "The initial administrator is admin; the password comes from VANTAPIX_ADMIN_PASSWORD in .env. Change it on the Account page after the first sign-in.",
    "自托管 · 本地磁盘": "Self-hosted · local disk",
    "Netlify · Blobs": "Netlify · Blobs",

    // console shell
    "控制台 · {site}": "Console · {site}",
    "图库": "Library",
    全部图片: "All images",
    未分类: "Uncategorized",
    "存储策略": "Storage strategies",
    "系统设置": "System settings",
    "API 令牌": "API tokens",
    "关于": "About",
    "账户": "Account",
    "图库读取失败。": "Could not load the library.",
    "相册读取失败。": "Could not load albums.",
    "令牌读取失败。": "Could not load tokens.",
    "用户读取失败。": "Could not load users.",
    "存储策略读取失败。": "Could not load storage strategies.",
    "设置读取失败。": "Could not load settings.",
    "一次最多 {count} 张图片。": "At most {count} images per upload.",
    "{name} 超过 {limit}。": "{name} is larger than {limit}.",
    "这批文件超过 {limit}。": "This batch is larger than {limit}.",
    "没有可上传的图片。": "There are no images to upload.",
    "上传失败（{status}）。": "Upload failed ({status}).",
    "上传失败，检查网络后重试。": "Upload failed. Check the network and try again.",
    "部分文件没有上传。": "Some files were not uploaded.",
    "上传失败。": "Upload failed.",
    "已复制到剪贴板。": "Copied to the clipboard.",
    "浏览器没有允许复制，请手动选择。": "The browser blocked copying. Select the text manually.",
    "删除选中的 {count} 张图片？原图会从磁盘移除。":
      "Delete the {count} selected images? Originals will be removed from disk.",
    "已删除 {count} 张图片。": "Deleted {count} images.",
    "删除失败。": "Delete failed.",
    "图片已移动到相册。": "Images moved to the album.",
    "移动失败。": "Move failed.",
    "已保存。": "Saved.",
    "保存失败。": "Save failed.",
    "删除这张图片？原图会从磁盘移除。":
      "Delete this image? The original will be removed from disk.",
    "图片已删除。": "Image deleted.",
    "已创建相册「{name}」。": "Album “{name}” created.",
    "创建相册失败。": "Could not create the album.",
    "相册已重命名。": "Album renamed.",
    "重命名失败。": "Rename failed.",
    "删除相册「{name}」？里面的图片会移到未分类。":
      "Delete album “{name}”? Its images will move to Uncategorized.",
    "相册已删除，图片已移到未分类。":
      "Album deleted. Its images moved to Uncategorized.",
    "删除相册失败。": "Could not delete the album.",
    "令牌已创建，复制后关闭提示。":
      "Token created. Copy it, then close the notice.",
    "创建令牌失败。": "Could not create the token.",
    "撤销令牌「{name}」？使用它的脚本会立即失效。":
      "Revoke token “{name}”? Scripts using it will stop immediately.",
    "令牌已撤销。": "Token revoked.",
    "撤销失败。": "Revoke failed.",
    "用户已创建。": "User created.",
    "创建用户失败。": "Could not create the user.",
    "用户已保存。": "User saved.",
    "保存用户失败。": "Could not save the user.",
    "删除用户 @{username}？": "Delete user @{username}?",
    "用户已删除。": "User deleted.",
    "删除用户失败。": "Could not delete the user.",
    "存储策略已创建。": "Storage strategy created.",
    "创建存储策略失败。": "Could not create the storage strategy.",
    "存储策略已保存。": "Storage strategy saved.",
    "保存存储策略失败。": "Could not save the storage strategy.",
    "删除存储策略「{name}」？": "Delete storage strategy “{name}”?",
    "存储策略已删除。": "Storage strategy deleted.",
    "删除存储策略失败。": "Could not delete the storage strategy.",
    "默认存储已切换为「{name}」。": "Default storage switched to “{name}”.",
    "切换默认存储失败。": "Could not switch the default storage.",
    "设置已保存。": "Settings saved.",
    "保存设置失败。": "Could not save the settings.",
    "密码已更新。": "Password updated.",
    "修改密码失败。": "Could not change the password.",
    "资料已保存。": "Profile saved.",
    "保存资料失败。": "Could not save the profile.",
    "头像已更新。": "Avatar updated.",
    "头像上传失败。": "Could not upload the avatar.",
    "头像已移除。": "Avatar removed.",
    "移除头像失败。": "Could not remove the avatar.",
    "当前账号仍在使用初始密码。": "This account still uses the initial password.",
    去账户修改: "Change it in Account",
    "→": "→",
    "搜索文件名": "Search filenames",
    全选本页: "Select page",
    取消选择: "Clear selection",
    排序: "Sort",
    最新优先: "Newest first",
    最早优先: "Oldest first",
    "共 {total} 张 · 第 {page} / {pages} 页": "{total} images · page {page} / {pages}",
    "已选 {count} 张": "Selected: {count}",
    复制直链: "Copy direct links",
    移动到相册: "Move to album",
    "移到相册…": "Move to album…",
    删除选中: "Delete selected",
    "正在读取磁盘…": "Reading the disk…",
    "列出文件、缩略图和相册。": "Listing files, thumbnails and albums.",
    这里还没有图片: "No images here yet",
    把第一张图片拖进来: "Drag in the first image",
    "换个搜索词或相册，或者把图片拖到上面的上传区。":
      "Try another search or album, or drop images in the upload zone above.",
    "拖入、粘贴或点击上传。原图、缩略图和直链会一起准备好。":
      "Drag, paste or click to upload. Originals, thumbnails and direct links are prepared together.",
    上一页: "Previous",
    下一页: "Next",
    "第 {page} / {pages} 页": "Page {page} / {pages}",

    // sidebar
    控制台导航: "Console navigation",
    关于与开发者: "About",
    退出登录: "Sign out",
    账户设置: "Account settings",
    相册_sidebar: "Albums",
    "张图片": "images",
    "个相册": "albums",
    "配额 {size}": "Quota {size}",
    "张图片 · {albums} 个相册": "{images} images · {albums} albums",

    // image card
    "打开 {name}": "Open {name}",
    "取消选择 {name}": "Unselect {name}",
    "选择 {name}": "Select {name}",
    直链: "Direct URL",

    // upload zone
    全部图片_default: "All images",
    选择或拖入图片上传: "Pick or drop images to upload",
    "正在写入磁盘…": "Writing to disk…",
    "拖入图片，或点击选择": "Drop images, or click to pick",
    "粘贴截图也可以。上传后自动生成缩略图与直链。":
      "You can also paste a screenshot. Thumbnails and direct links are created after upload.",
    "{album} · 单张 {single} · 单次 {batch} · 最多 {max} 张":
      "{album} · {single} per file · {batch} per batch · up to {max} images",
    "{count} 个文件": "{count} files",

    // dashboard
    当前可见的图片: "Images in view",
    分组归档: "Grouped archive",
    账号总数: "Total accounts",
    令牌: "Tokens",
    "API 访问": "API access",
    已用空间: "Used space",
    原图与缩略图: "Originals and thumbnails",
    "{name}，这是 {site} 的当前状态。上传、整理和权限都在左侧菜单里。":
      "{name}, this is the current state of {site}. Upload, organize and permissions live in the left menu.",
    上传图片: "Upload images",
    最近上传: "Recent uploads",
    全部图片_arrow: "All images",
    还没有图片: "No images yet",
    "把原图拖进图库，缩略图和直链会一起准备好。":
      "Drop originals into the library; thumbnails and direct links are prepared together.",
    "{size} 已写入磁盘": "{size} written to disk",
    "上限 {size}": "Limit {size}",
    没有设置账号配额: "No account quota set",
    "图片_统计": "Images",
    "相册_统计": "Albums",
    "令牌_统计": "Tokens",
    存储策略_统计: "Strategies",
    "API 令牌_arrow": "API tokens",

    // albums
    "按项目、客户或地点分开存放。删除相册不会删除图片。":
      "Group images by project, client or place. Deleting an album keeps its images.",
    新相册名称: "New album name",
    创建相册: "Create album",
    相册名称: "Album name",
    "{count} 张图片": "{count} images",
    查看图片: "View images",
    还没有相册: "No albums yet",
    "先建一个相册，再把图片拖进控制台；上传时选中的相册会直接归档。":
      "Create an album first, then drop images into the console; the selected album is used as the upload target.",

    // image detail
    "原图地址，适合直接分享或外链引用":
      "Original file URL for sharing or embedding",
    用于_Markdown_编辑器_笔记和_Issue:
      "For Markdown editors, notes and issues",
    "用于 Markdown 编辑器、笔记和 Issue": "For Markdown editors, notes and issues",
    嵌入网页或富文本内容: "Embed in a web page or rich-text content",
    用于论坛发帖: "For forum posts",
    缩略图: "Thumbnail",
    "尺寸更小的预览图，加载更快": "Smaller preview that loads faster",
    关闭图片详情: "Close image details",
    上传者: "Uploaded by",
    上传: "Upload",
    "when:上传": "Uploaded",
    文件名: "File name",
    链接格式: "Link formats",
    点击任意一项即可复制: "Click any item to copy",
    "新标签打开原图 ↗": "Open original in a new tab ↗",
    删除图片: "Delete image",
    完成: "Done",

    // tokens
    "给脚本、CI 或截图工具使用。令牌只显示一次，服务端只保存哈希。":
      "For scripts, CI or screenshot tools. The token is shown once; the server stores only its hash.",
    "例如：blog-deploy": "e.g. blog-deploy",
    令牌名称: "Token name",
    创建令牌: "Create token",
    "新令牌，只显示这一次": "New token — shown only this once",
    复制令牌: "Copy token",
    我已保存: "I saved it",
    "最近使用 {date}": "Last used {date}",
    "创建于 {date}": "Created {date}",
    撤销: "Revoke",
    还没有_API_令牌: "No API tokens yet",
    "创建一个令牌，然后用_Bearer_请求头上传。撤销后，使用它的脚本立即失效。":
      "Create a token, then upload with a Bearer request header. Revoking it stops scripts immediately.",
    从命令行上传: "Upload from the command line",
    "响应里包含 url、thumbUrl、尺寸和大小。单张 {single}，单次 {batch}，最多 {max} 张。":
      "The response contains url, thumbUrl, dimensions and size. Up to {single} per file, {batch} per batch and {max} images per upload.",
    "也支持网页会话：普通浏览器登录后，表单字段名用 files 或 files[] 均可。":
      "A browser session works too: sign in, then use files or files[] as the form field name.",

    // account
    "当前登录的账号、头像、配额和密码。修改密码后，其他浏览器里的旧会话仍会继续有效，直到退出。":
      "Current account, avatar, quota and password. Changing the password does not end existing sessions in other browsers until they sign out.",
    个人资料: "Profile",
    "头像会显示在侧边栏和用户列表。": "The avatar appears in the sidebar and the user list.",
    "上传中…": "Uploading…",
    上传头像: "Upload avatar",
    移除头像: "Remove avatar",
    "JPEG / PNG / WebP / GIF / AVIF，最大 5 MB，会自动裁成方形。":
      "JPEG / PNG / WebP / GIF / AVIF, up to 5 MB, cropped to a square.",
    "用户名需为 3–32 位小写字母、数字、下划线、点或短横线。":
      "Username must be 3–32 lowercase letters, digits, underscores, dots or hyphens.",
    "请选择图片文件。": "Pick an image file.",
    "头像图片不能超过 5 MB。": "Avatar image cannot exceed 5 MB.",
    "输入当前密码。": "Enter the current password.",
    "新密码至少 8 个字符。": "New password must be at least 8 characters.",
    "两次输入的新密码不一致。": "The new passwords do not match.",
    显示名称: "Display name",
    留空则使用用户名: "Leave empty to use the username",
    "修改用户名后，下次登录需使用新的用户名；当前会话不受影响。":
      "After changing the username, use the new one on the next sign-in; the current session stays active.",
    保存资料: "Save profile",
    修改密码: "Change password",
    当前密码: "Current password",
    新密码: "New password",
    确认新密码: "Confirm new password",
    保存新密码: "Save new password",
    账号信息: "Account details",
    角色: "Role",
    已用空间_账户: "Used space",
    "{size} · {count} 张图片": "{size} · {count} images",
    配额: "Quota",

    // users
    "编辑 @{username}": "Edit @{username}",
    新建用户: "New user",
    "新用户密码至少 8 个字符。": "New user password must be at least 8 characters.",
    "新密码至少 8 个字符，留空表示不修改。":
      "New password must be at least 8 characters; leave empty to keep the current one.",
    配额填正数_MB_留空表示不限: "Enter a positive number of MB, or leave empty for unlimited.",
    "创建账号、设置角色和存储配额。修改用户名后，该账号需用新用户名登录。":
      "Create accounts, assign roles and storage quotas. After a rename the account signs in with the new username.",
    "{count} 个账号": "{count} accounts",
    取消编辑: "Cancel edit",
    "例如 studio-1": "e.g. studio-1",
    "例如 设计组": "e.g. Design team",
    "重置密码（可选）": "Reset password (optional)",
    初始密码: "Initial password",
    留空不修改: "Leave empty to keep",
    "至少 8 个字符": "At least 8 characters",
    "配额（MB）": "Quota (MB)",
    留空不限: "Leave empty for unlimited",
    使用默认策略: "Use default strategy",
    启用这个账号: "Enable this account",
    保存用户: "Save user",
    创建用户: "Create user",
    "编辑_用户": "Edit",
    没有其他用户: "No other users",
    "用上面的表单创建账号，并把图片配额和存储策略一起分配好。":
      "Create accounts with the form above and assign an image quota and storage strategy.",

    // storage
    "编辑「{name}」": "Edit “{name}”",
    新建本地存储策略: "New local storage strategy",
    "给策略起一个名字。": "Give the strategy a name.",
    "填写一个本地目录。": "Enter a local directory.",
    "公开地址必须以_http_s_或_开头，留空则走_/i_代理。":
      "Public URL must start with http(s):// or /; leave empty to use the /i proxy.",
    "公开地址必须以 http(s):// 或 / 开头。":
      "Public URL must start with http(s):// or /.",
    Netlify_模式存储说明:
      "Netlify mode uses the default Netlify Blobs store. Originals, thumbnails, avatars and metadata stay in the site-scoped Blobs store.",
    "每个策略是一个本地目录。用户可以被分配到单独的策略，默认策略接收未指定的上传。":
      "Each strategy is a local directory. Users can be assigned a strategy; the default strategy receives uploads without one.",
    策略名称: "Strategy name",
    "例如 备份盘": "e.g. Backup disk",
    本地目录: "Local directory",
    "例如 uploads 或绝对路径": "e.g. uploads or an absolute path",
    "公开地址（可选）": "Public URL (optional)",
    "目录可相对 .data，也可写绝对路径。目录必须对当前进程可写。":
      "The directory may be relative to .data or absolute. It must be writable by the process.",
    保存策略: "Save strategy",
    创建策略: "Create strategy",
    默认: "Default",
    "{count} 张 · {size}": "{count} images · {size}",
    前缀: "Prefix",
    目录: "Directory",
    公开地址: "Public URL",
    "/i 代理": "/i proxy",
    驱动: "Driver",
    设为默认: "Set as default",

    // settings
    "站点名称不能为空。": "Site name cannot be empty.",
    "站点地址必须以 http(s):// 开头。": "Site URL must start with http(s)://.",
    "单文件上限至少 1 KB。": "Single-file limit must be at least 1 KB.",
    "单次上限不能小于单文件上限。": "Batch limit cannot be smaller than the file limit.",
    "至少允许一种图片格式。": "Allow at least one image format.",
    "站点信息、上传限制和默认存储。改动会在下一次上传时生效。":
      "Site details, upload limits and default storage. Changes apply to the next upload.",
    站点: "Site",
    站点名称: "Site name",
    站点地址: "Site URL",
    站点描述: "Site description",
    "ICP 备案号": "ICP filing",
    选填: "Optional",
    上传_legend: "Upload",
    "单文件上限（MB）": "File limit (MB)",
    "单次上限（MB）": "Batch limit (MB)",
    单次文件数: "Files per upload",
    "缩略图宽度（px）": "Thumbnail width (px)",
    允许格式: "Allowed formats",
    存储_legend: "Storage",
    默认存储策略: "Default storage strategy",
    "（当前默认）": " (current default)",
    "用户没有单独指定策略时，上传会写入这里。":
      "Uploads go here when a user has no strategy assigned.",
    "新上传会写入所选存储策略；旧图片仍从原策略读取。":
      "New uploads use the selected strategy; older images are still read from their original strategy.",
    保存设置: "Save settings",
    "读取设置…": "Loading settings…",
    "正在从_db_json_读取站点与上传配置。":
      "Reading the site and upload configuration from db.json.",

    // about
    关于_heading: "About",
    "{site} 是一个自有部署的图床控制台。功能、数据和账号都在自己的机器上。":
      "{site} is a self-hosted image host console. Features, data and accounts stay on your own machine.",
    DEVELOPER: "DEVELOPER",
    "项目作者与维护者。问题、建议和部署反馈都走 GitHub。":
      "Project author and maintainer. Questions, suggestions and deployment feedback go through GitHub.",
    项目信息: "Project information",
    版本: "Version",
    许可: "License",
    运行时: "Runtime",
    图片处理: "Image processing",
    Netlify_Blobs_db:
      "Netlify Blobs db.json + images and avatars",
    ".data/db.json + 原图目录": ".data/db.json + upload directories",
    数据: "Data",

    // legal pages
    返回登录: "Back to sign-in",
    "图片来源 · Vantapix": "Image credits · Vantapix",
    图片来源: "Image credits",
    "登录页预览和示例图库里的 18 张照片来自 Unsplash，只作为图库、直链和嵌入界面的示例内容。它们不代表客户、用户或项目。照片版权属于各摄影师，使用受 Unsplash License 约束。":
      "The 18 photographs on the login preview and in the demo library come from Unsplash and serve only as sample content for the library, direct links and embedding UI. They do not represent clients, users or projects. Copyright belongs to each photographer under the Unsplash License.",
    "山谷公路": "Valley road",
    "高山湖泊": "Alpine lake",
    "湖畔木屋": "Lakeside cabin",
    "海岸日落": "Coast sunset",
    "星空雪山": "Snow mountain under stars",
    "森林木桥": "Forest bridge",
    "日落山脊": "Ridge at sunset",
    "海面长浪": "Ocean swell",
    "雪山云海": "Snow mountain above clouds",
    "金色草坡": "Golden meadow",
    "雾中森林": "Forest in mist",
    "城市傍晚": "City at dusk",
    "雪山倒影": "Snow mountain reflection",
    "山谷云海": "Valley sea of clouds",
    "瀑布石桥": "Waterfall and stone bridge",
    "云雾雪山": "Cloud-wrapped snow mountain",
    "层叠山峦": "Layered ridges",
    "悬崖山脊": "Cliff ridge",
    隐私: "Privacy",
    条款: "Terms",
    许可_link: "License",
    "隐私 · Vantapix": "Privacy · Vantapix",
    "Vantapix 是一个自托管程序。部署它的人就是运营者，图片、元数据和访问日志都在那台机器上。":
      "Vantapix is self-hosted software. The person who deploys it is the operator; images, metadata and access logs stay on that machine.",
    这个程序收集什么: "What the software collects",
    "程序本身不接第三方分析、广告或追踪脚本。管理员登录会设置一个签名的会话 cookie；上传和图片地址会经过你的反向代理，代理可能记录 IP、时间和请求路径。":
      "The software does not load third-party analytics, ads or tracking scripts. Administrator sign-in sets a signed session cookie. Uploads and image URLs pass through your reverse proxy, which may log IP addresses, timestamps and request paths.",
    图片是公开的: "Images are public",
    "每张图片的直链都是公开地址。拿到 URL 的人可以打开它。不要把私密图片上传到公开实例；需要访问控制时，在反向代理或网络层加限制。":
      "Every image direct link is public. Anyone with the URL can open it. Do not upload private images to a public instance; add access control at the reverse proxy or network layer if needed.",
    密码与令牌: "Passwords and tokens",
    "管理员密码来自环境变量，API 令牌只保存 SHA-256 哈希。会话 cookie 是 HttpOnly、SameSite=Lax；HTTPS 部署时加 Secure。":
      "The administrator password comes from environment variables. API tokens are stored only as SHA-256 hashes. The session cookie is HttpOnly, SameSite=Lax and Secure on HTTPS deployments.",
    删除_legal: "Deletion",
    "在控制台删除图片会同时删除原图和缩略图。删除相册不会删除图片。备份由部署者负责。":
      "Deleting an image in the console removes the original and its thumbnail. Deleting an album keeps its images. Backups are the deployer's responsibility.",
    "条款 · Vantapix": "Terms · Vantapix",
    "Vantapix 以 GPL-3.0 发布。它不是托管服务，也不替任何实例的运营者承担责任。":
      "Vantapix is released under GPL-3.0. It is not a hosting service and takes no responsibility for any instance operator.",
    软件: "Software",
    "你可以运行、修改和分发它，条件见 GPL-3.0。软件按现状提供，没有可用性、数据保留或适销性的保证。":
      "You may run, modify and redistribute it under GPL-3.0. The software is provided as is, without warranties of availability, data retention or merchantability.",
    你的实例: "Your instance",
    "你负责服务器、域名、证书、备份和访问控制。上传内容的法律责任属于上传者和实例运营者。不要用公开实例存放违法内容或未经授权的他人作品。":
      "You are responsible for the server, domain, certificates, backups and access control. Legal responsibility for uploaded content belongs to the uploader and the instance operator. Do not use a public instance for illegal content or unauthorized third-party work.",
    数据_legal: "Data",
    "图片在 .data/uploads，元数据在 .data/db.json。删除前请先备份。程序没有内置的异地复制或对象存储同步。":
      "Images live in .data/uploads and metadata in .data/db.json. Back up before deleting. The software has no built-in off-site replication or object-storage sync.",
    没有托管承诺: "No hosting commitment",
    "这个仓库不提供公共上传端点。页面上的 localhost 地址只是部署示例；上线时换成你自己的域名。":
      "This repository provides no public upload endpoint. The localhost address shown on pages is only a deployment example; use your own domain in production.",
    "许可 · Vantapix": "License · Vantapix",
    "Vantapix 以 GNU General Public License 第 3 版发布。你可以运行、研究、修改和再分发它；分发修改版时保留同样的许可和源代码提供义务。":
      "Vantapix is released under GNU General Public License version 3. You may run, study, modify and redistribute it; redistributing a modified version keeps the same license and source-code obligations.",
    "软件按现状提供，不附带任何保证。完整条款以仓库根目录的许可文本为准。":
      "The software is provided as is without any warranty. The license text in the repository root is authoritative.",
    阅读完整_GPL_3_0_文本: "Read the full GPL-3.0 text",

    // server API messages (Chinese source -> English)
    "缺少相册_id。": "Missing album id.",
    "相册不存在。": "Album not found.",
    "相册不属于当前用户。": "This album does not belong to the current user.",
    "相册需要一个名字。": "The album needs a name.",
    "同名相册已经存在。": "An album with that name already exists.",
    "移除头像需要网页登录。": "Removing an avatar requires a browser session.",
    "设置头像需要网页登录。": "Setting an avatar requires a browser session.",
    "用户不存在。": "User not found.",
    "尝试次数过多，十分钟后再试。": "Too many attempts. Try again in ten minutes.",
    "修改密码需要网页登录。": "Changing a password requires a browser session.",
    "新密码太长。": "The new password is too long.",
    "当前密码不正确。": "The current password is incorrect.",
    "新密码不能与当前密码相同。": "The new password must differ from the current password.",
    "修改资料需要网页登录。": "Changing a profile requires a browser session.",
    "没有需要保存的修改。": "There are no changes to save.",
    "用户名已经存在。": "That username is already taken.",
    "缺少图片_id。": "Missing image id.",
    "图片不存在。": "Image not found.",
    "不能操作其他用户的图片。": "You cannot modify another user's images.",
    "文件名不能为空。": "File name cannot be empty.",
    "至少选择一张图片。": "Select at least one image.",
    "一次最多删除_100_张图片。": "You can delete at most 100 images at a time.",
    "这个相册不属于当前用户。": "This album does not belong to the current user.",
    "没有可用的存储策略。": "No storage strategy is available.",
    "存储配额不足：已用 {used} MB，上限 {limit} MB。":
      "Storage quota exceeded: {used} MB used, {limit} MB limit.",
    "{file}: 上传失败。": "{file}: upload failed.",
    "没有图片被保存。": "No image was saved.",
    "Netlify Functions 单次请求上限为 6 MB，这里最多允许 5 MB。":
      "Netlify Functions limit request bodies to 6 MB; at most 5 MB is allowed here.",
    "单文件上限需在_1_KB_到_1_GB_之间。": "The file limit must be between 1 KB and 1 GB.",
    "单次上限必须不小于单文件上限，且不超过_5_GB。":
      "The batch limit must be at least the file limit and at most 5 GB.",
    "单次文件数需在_1_到_100_之间。": "Files per upload must be between 1 and 100.",
    "缩略图宽度需在_160_到_1600_之间。": "Thumbnail width must be between 160 and 1600.",
    "默认存储策略不存在。": "The default storage strategy does not exist.",
    "Netlify_模式使用默认_Netlify_Blobs_存储，不能删除存储策略。":
      "Netlify mode uses the default Netlify Blobs store and cannot delete storage strategies.",
    "缺少存储策略_id。": "Missing storage strategy id.",
    "默认存储策略不能删除。": "The default storage strategy cannot be deleted.",
    "策略里还有图片，先删除或迁移。":
      "This strategy still contains images; delete or move them first.",
    "还有用户使用这个策略。": "A user still references this strategy.",
    "公开地址必须以_http_s_或_开头。": "Public URL must start with http(s):// or /.",
    "Netlify_模式使用默认_Netlify_Blobs_存储，不能修改存储策略。":
      "Netlify mode uses the default Netlify Blobs store and cannot edit storage strategies.",
    "策略需要一个名字。": "The strategy needs a name.",
    "策略需要一个本地目录。": "The strategy needs a local directory.",
    "这个策略里已有图片，不能直接改目录。先迁走图片。":
      "This strategy contains images, so its directory cannot be changed directly. Move the images first.",
    "同名存储策略已经存在。": "A storage strategy with that name already exists.",
    "无法创建这个存储目录，检查路径权限。":
      "Could not create this storage directory; check path permissions.",
    "Netlify_模式使用默认_Netlify_Blobs_存储，不能新增存储策略。":
      "Netlify mode uses the default Netlify Blobs store and cannot add storage strategies.",
    "缺少令牌_id。": "Missing token id.",
    "令牌不存在。": "Token not found.",
    "给令牌起一个名字。": "Give the token a name.",
    "缺少用户_id。": "Missing user id.",
    "不能删除当前登录的用户。": "You cannot delete the signed-in user.",
    "至少要保留一个启用的管理员。": "Keep at least one active administrator.",
    "这个用户还有图片、相册或令牌，先清理或转移。":
      "This user still has images, albums or tokens; clean them up or move them first.",
    "密码至少_8_个字符。": "Password must be at least 8 characters.",
    "配额至少_1_字节，留空表示不限。":
      "Quota must be at least 1 byte; leave empty for unlimited.",
    "头像只支持_JPEG_PNG_WebP_GIF_或_AVIF_图片。":
      "Avatars support only JPEG, PNG, WebP, GIF or AVIF images.",
    "无法读取这张图片。": "Could not read this image.",
    "头像处理失败。": "Avatar processing failed.",
    "头像写入_Netlify_Blobs_失败。": "Writing the avatar to Netlify Blobs failed.",
    "头像保存失败。": "Saving the avatar failed.",
    "头像不存在。": "Avatar not found.",
    "数据库初始化发生并发冲突，请重试。": "Database initialization conflicted; try again.",
    "数据库写入冲突，请重试。": "Database write conflicted; try again.",
    "{file}: 无法读取这张图片。": "{file}: could not read this image.",
    "{file}: 不支持的图片格式。": "{file}: unsupported image format.",
    "{file}: 图片缺少可读取的尺寸。": "{file}: the image has no readable dimensions.",
    "{file}: 图片无法生成缩略图。": "{file}: could not generate a thumbnail.",
    "{file}: 写入 Netlify Blobs 失败。": "{file}: writing to Netlify Blobs failed.",
    "{file}: 保存图片失败。": "{file}: saving the image failed.",
    "Netlify 部署缺少安全密钥：请设置 VANTAPIX_SESSION_SECRET 和 VANTAPIX_API_TOKEN_PEPPER（各至少 32 个字符）后重新部署。":
      "Netlify deployment is missing secrets: set VANTAPIX_SESSION_SECRET and VANTAPIX_API_TOKEN_PEPPER (at least 32 characters each) and redeploy.",
    "Netlify 首次启动需要设置 VANTAPIX_ADMIN_PASSWORD（至少 8 个字符，不能使用默认值）后重新部署。":
      "First Netlify boot needs VANTAPIX_ADMIN_PASSWORD (at least 8 characters, not the default) to be set before redeploying.",

    // additional UI messages
    "Netlify Blobs db.json + 图片与头像":
      "Netlify Blobs db.json + images and avatars",
    "Netlify Blobs · 默认存储": "Netlify Blobs · default storage",
    "Netlify 模式使用默认的 Netlify Blobs 存储，原图、缩略图、头像与元数据都保存在站点绑定的 Blobs 中。":
      "Netlify mode uses the default Netlify Blobs store. Originals, thumbnails, avatars and metadata stay in the site-scoped Blobs store.",
    "{images} 张图片 · {albums} 个相册": "{images} images · {albums} albums",
    "{images} 张图片 · {bytes} · {storage}":
      "{images} images · {bytes} · {storage}",
    "{count} 个账号 · 角色与配额": "{count} accounts · roles and quotas",
    "{count} 个本地策略": "{count} local strategies",
    "{count} 个令牌": "{count} tokens",
    "{count} 个相册": "{count} albums",
    "{count} 个策略": "{count} strategies",
    "站点信息、上传限制与默认存储":
      "Site details, upload limits and default storage",
    "v{version} · 开发者信息": "v{version} · developer information",
    "正在从 db.json 读取站点与上传配置。":
      "Reading the site and upload configuration from db.json.",
    "打开": "Open",
    "阅读完整 GPL-3.0 文本": "Read the full GPL-3.0 text",
    "已上传 {count} 张图片。": "Uploaded {count} images.",
    "公开地址必须以 http(s):// 或 / 开头，留空则走 /i 代理。":
      "Public URL must start with http(s):// or /; leave empty to use the /i proxy.",
    "还没有 API 令牌": "No API tokens yet",
    "创建一个令牌，然后用 Bearer 请求头上传。撤销后，使用它的脚本立即失效。":
      "Create a token, then upload with a Bearer request header. Revoking it stops scripts immediately.",
    "配额填正数 MB，留空表示不限。":
      "Enter a positive number of MB, or leave empty for unlimited.",
    "CONSOLE ACCESS": "CONSOLE ACCESS",
    "field:相册": "Album",
    "heading:删除": "Deletion",
    "This file": "This file",
    "缺少相册 id。": "Missing album id.",
    "一次最多删除 100 张图片。": "You can delete at most 100 images at a time.",
    "缺少图片 id。": "Missing image id.",
    "单文件上限需在 1 KB 到 1 GB 之间。":
      "The file limit must be between 1 KB and 1 GB.",
    "单次上限必须不小于单文件上限，且不超过 5 GB。":
      "The batch limit must be at least the file limit and at most 5 GB.",
    "单次文件数需在 1 到 100 之间。":
      "Files per upload must be between 1 and 100.",
    "缩略图宽度需在 160 到 1600 之间。":
      "Thumbnail width must be between 160 and 1600.",
    "Netlify 模式使用默认 Netlify Blobs 存储，不能新增存储策略。":
      "Netlify mode uses the default Netlify Blobs store and cannot add storage strategies.",
    "Netlify 模式使用默认 Netlify Blobs 存储，不能删除存储策略。":
      "Netlify mode uses the default Netlify Blobs store and cannot delete storage strategies.",
    "缺少存储策略 id。": "Missing storage strategy id.",
    "存储策略不存在。": "Storage strategy not found.",
    "Netlify 模式使用默认 Netlify Blobs 存储，不能修改存储策略。":
      "Netlify mode uses the default Netlify Blobs store and cannot edit storage strategies.",
    "缺少令牌 id。": "Missing token id.",
    "密码至少 8 个字符。": "Password must be at least 8 characters.",
    "密码太长。": "The password is too long.",
    "配额至少 1 字节，留空表示不限。":
      "Quota must be at least 1 byte; leave empty for unlimited.",
    "缺少用户 id。": "Missing user id.",
    "头像只支持 JPEG、PNG、WebP、GIF 或 AVIF 图片。":
      "Avatars support only JPEG, PNG, WebP, GIF or AVIF images.",
    "头像写入 Netlify Blobs 失败。": "Writing the avatar to Netlify Blobs failed.",

    // remote storage strategies
    "新建存储策略": "New storage strategy",
    "存储驱动": "Storage driver",
    "SFTP 主机": "SFTP host",
    "端口": "Port",
    "留空保持原密码": "Leave empty to keep the current password",
    "远程目录": "Remote directory",
    "WebDAV 地址": "WebDAV URL",
    "用户名（可选）": "Username (optional)",
    "匿名访问可留空": "Leave empty for anonymous access",
    "使用密码登录 SFTP，文件写入远程目录，并通过 /i 代理读取。编辑时密码留空表示不修改。":
      "Signs in to SFTP with a password, writes files to the remote directory and serves them through the /i proxy. Leave the password empty while editing to keep the current one.",
    "使用 Basic 认证连接 WebDAV，文件写入远程目录，并通过 /i 代理读取。编辑时密码留空表示不修改。":
      "Connects to WebDAV with Basic authentication, writes files to the remote directory and serves them through the /i proxy. Leave the password empty while editing to keep the current one.",
    "支持本地目录、SFTP 与 WebDAV 存储策略。用户可以被分配到单独的策略，默认策略接收未指定的上传。":
      "Supports local directory, SFTP and WebDAV storage strategies. Users can be assigned a strategy; the default strategy receives uploads without one.",
    "填写一个远程目录。": "Enter a remote directory.",
    "填写 SFTP 主机地址。": "Enter the SFTP host.",
    "填写 SFTP 用户名。": "Enter the SFTP username.",
    "填写 SFTP 密码。": "Enter the SFTP password.",
    "SFTP 端口需在 1 到 65535 之间。":
      "The SFTP port must be between 1 and 65535.",
    "WebDAV 地址必须以 http(s):// 开头。":
      "The WebDAV URL must start with http(s)://.",
    主机: "Host",
    地址: "URL",
    "远程目录不能包含 . 或 .. 路径。":
      "Remote directories cannot contain . or .. segments.",
    "不能修改已有存储策略的驱动。":
      "The driver of an existing storage strategy cannot be changed.",
    "存储驱动只能是 local、sftp 或 webdav。":
      "The storage driver must be local, sftp or webdav.",
    "策略需要一个远程目录。": "The strategy needs a remote directory.",
    "填写有效的 SFTP 主机地址。": "Enter a valid SFTP host.",
    "SFTP 需要一个用户名。": "SFTP requires a username.",
    "SFTP 需要一个密码。": "SFTP requires a password.",
    "无法连接 SFTP 存储，请检查主机、凭据和远程目录。":
      "Could not connect to SFTP storage; check the host, credentials and remote directory.",
    "无法连接 WebDAV 存储，请检查地址、凭据和远程目录。":
      "Could not connect to WebDAV storage; check the URL, credentials and remote directory.",
    "这个策略里已有图片，不能直接改存储位置。先迁走图片。":
      "This strategy contains images, so its storage location cannot be changed directly. Move the images first.",
    "{file}: 写入 {driver} 存储失败。":
      "{file}: writing to {driver} storage failed.",
    "读取远端存储失败。": "Could not read from remote storage.",

    // public registration
    "使用已有账号进入控制台。": "Sign in with an existing account.",
    "还没有账号？": "No account yet? ",
    注册账号: "Register",
    "注册 {site}": "Register · {site}",
    "创建 {site} 账号。": "Create an account for {site}.",
    "注册后即可管理自己的图片、相册和 API 令牌。":
      "After registering you can manage your own images, albums and API tokens.",
    "PUBLIC REGISTRATION": "PUBLIC REGISTRATION",
    注册: "Registration",
    "注册并登录": "Register and sign in",
    "正在注册…": "Registering…",
    确认密码: "Confirm password",
    再次输入密码: "Enter the password again",
    "两次输入的密码不一致。": "The passwords do not match.",
    "注册失败，请稍后再试。": "Registration failed; try again later.",
    "已有账号？": "Already have an account? ",
    "暂时未开放注册": "Registration is currently closed",
    "管理员尚未开启公开注册，请联系管理员创建账号。":
      "An administrator has not enabled public registration. Contact an administrator to create an account.",
    "创建一个普通用户账号，注册后会自动登录。":
      "Create a regular user account; you will be signed in automatically.",
    "显示名称（可选）": "Display name (optional)",
    "允许公开注册": "Allow public registration",
    "开启后登录页会显示注册入口；新账号为普通用户，使用默认存储策略且不设配额。":
      "When enabled, the sign-in page shows a registration link. New accounts are regular users with the default storage strategy and no quota.",
    "站点未开放公开注册。": "Public registration is disabled on this site.",

    // English-origin server messages -> English (identity)
    "Send a JSON object.": "Send a JSON object.",
    "Sign in or send a Bearer token.": "Sign in or send a Bearer token.",
    "Only an administrator can do this.": "Only an administrator can do this.",
    "db.json is missing from Netlify Blobs.": "db.json is missing from Netlify Blobs.",
    "Send a multipart/form-data upload.": "Send a multipart/form-data upload.",
    "The multipart body is malformed.": "The multipart body is malformed.",
    "Choose at least one image.": "Choose at least one image.",
    "The upload is over the batch limit. Send fewer files or smaller files.":
      "The upload is over the batch limit. Send fewer files or smaller files.",
    "{file} is too large for this instance.": "{file} is too large for this instance.",
    "A file stopped while it was being read.": "A file stopped while it was being read.",
    "Send {count} images at a time or fewer.": "Send {count} images at a time or fewer.",
    "Too many form fields.": "Too many form fields.",
    "Too many form parts.": "Too many form parts.",
    "The upload could not be read.": "The upload could not be read.",
    "The upload ended before every file was read.": "The upload ended before every file was read.",
    "The database file is not valid JSON. Restore db.json and restart.":
      "The database file is not valid JSON. Restore db.json and restart.",
    "The default admin user could not be created.": "The default admin user could not be created.",
  },
  "zh-CN": {
    "SELF-HOSTED IMAGE HOST": "自托管图床",
    "self-hosted image host": "自托管图床",
    "CONSOLE ACCESS": "控制台访问",
    "DEVELOPER": "开发者",
    "This file": "这个文件",
    // Messages that originate in English on the server need Chinese entries.
    "Send a JSON object.": "请发送 JSON 对象。",
    "Sign in or send a Bearer token.": "请先登录或提供 Bearer 令牌。",
    "Only an administrator can do this.": "只有管理员可以执行此操作。",
    "db.json is missing from Netlify Blobs.": "Netlify Blobs 中缺少 db.json。",
    "Send a multipart/form-data upload.": "请使用 multipart/form-data 上传。",
    "The multipart body is malformed.": "multipart 请求体格式不正确。",
    "Choose at least one image.": "请至少选择一张图片。",
    "The upload is over the batch limit. Send fewer files or smaller files.":
      "上传超过单次上限，请减少文件数量或压缩单文件大小。",
    "{file} is too large for this instance.": "{file} 超过当前实例的单文件上限。",
    "A file stopped while it was being read.": "读取文件时中断。",
    "Send {count} images at a time or fewer.": "单次最多上传 {count} 张图片。",
    "Too many form fields.": "表单字段过多。",
    "Too many form parts.": "表单分段过多。",
    "The upload could not be read.": "无法读取上传内容。",
    "The upload ended before every file was read.": "上传在文件读取完成前中断。",
    "The database file is not valid JSON. Restore db.json and restart.":
      "数据库文件不是有效的 JSON，请恢复 db.json 后重启。",
    "The default admin user could not be created.": "无法创建默认管理员账号。",
  },
};

export function translate(
  locale: Locale,
  source: string,
  params?: MessageParams,
  context?: string,
): string {
  const catalog = catalogs[locale] ?? catalogs[DEFAULT_LOCALE];
  const lookup = context ? `${context}:${source}` : source;
  const entry =
    locale === "en"
      ? (catalogs.en[lookup] ?? catalogs.en[source] ?? source)
      : (catalog[lookup] ?? catalog[source] ?? source);
  if (typeof entry === "function") return entry(params ?? {});
  return interpolate(entry, params);
}
