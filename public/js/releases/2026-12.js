/* Release notes of 2026-12 (我的 → 发布日志), newest first. A new month: create js/releases/YYYY-MM.js and add one line at the top of MONTHS in js/releases/index.js.
 * Every release: bump js/core/version.js (node scripts/bump-version.mjs) and add one entry with the SAME version at the top of the current month's file.
 * One-line title + 1–4 short points. k = new | better | fix. Plain words, no tech jargon. */
export const RELEASES = [
  { v: "2026-12-18.1", title: { zh: "手机上表单底部的按钮文字不再被截断", en: "Form buttons on a phone no longer cut their text" }, items: [
    { k: "fix", zh: "手机上「保存并继续添加」按钮的文字放不下时会换成两行，不再显示成半截。", en: "On a phone, Save & add more wraps to two lines when it does not fit, instead of being cut off." },
    { k: "better", zh: "手机上表单底部的按钮一样高，也更好点。", en: "On a phone the buttons at the bottom of a form are all the same height and easier to tap." },
  ] },
  { v: "2026-12-17.1", title: { zh: "保存凭证后不再跳到别的页面", en: "Saving a credential no longer jumps to another page" }, items: [
    { k: "fix", zh: "先编辑过客户 / 供应商（比如 Yardi），再在里面保存凭证或其他表单时，会多后退一步，跳回首页甚至离开工作台（比如 LessenPro）。现在保存后一定回到打开表单的那一页。", en: "After editing a client or vendor (e.g. Yardi), saving a credential or another form inside it went back one page too many: to Today, or out of Workdesk entirely (e.g. to LessenPro). Saving now always returns to the page the form was opened from." },
    { k: "fix", zh: "同一情况下，之前编辑的客户资料不会再被悄悄地重新保存一遍。", en: "In the same case, the client you edited before is no longer silently saved a second time." },
  ] },
  { v: "2026-12-14.4", title: { zh: "今日页「需要关注」：可以忽略某一项", en: "Today's Needs attention: ignore an item" }, items: [
    { k: "new", zh: "「需要关注」每一行右边多了 ⊘ 按钮。不再关心或已经不用的门户、数据库、主机、凭证，点一下就不再提醒，也不会进日历文件和桌面通知。", en: "Each row of Needs attention has a ⊘ button. Tap it for a portal, database, machine or credential you no longer care about or use: it stops reminding, and leaves the calendar file and desktop notifications too." },
    { k: "better", zh: "忽略的只是这一次到期：到期日改了，或者点了「已续期」，会重新提醒。", en: "Only the current expiry date is ignored: changing the date or pressing Renewed reminds again." },
    { k: "better", zh: "忽略的条目收在下面的「已忽略（n）」里，展开后可以「恢复」。", en: "Ignored items fold into Ignored (n) below the list; open it to restore one." },
  ] },
  { v: "2026-12-14.3", title: { zh: "「需要关注」可以忽略某一项（准备）", en: "Needs attention can ignore an item (groundwork)" }, items: [
    { k: "new", zh: "门户、保险库条目和凭证可以记住「这次到期我不管了」。本机和云端都能存，下一版在今日页加上忽略按钮。", en: "Portals, vault entries and credentials can remember that you chose to ignore their current expiry date, on this computer and in the cloud. The Ignore button on Today comes next." },
  ] },
  { v: "2026-12-14.2", title: { zh: "保险库新页面：主机与系统账号", en: "New Vaults page: Machines & systems" }, items: [
    { k: "new", zh: "保险库菜单下多了「主机与系统账号」，用来存没有网址的登录信息，比如本机电脑、跳板机、VPN、Wi-Fi：名称、主机名或 IP（可不填）、用户名，还有加密保存的密码、私钥和到期日。可以从「+ 新建」里添加。", en: "Vaults gets a Machines & systems page for sign-ins that have no web address, such as this laptop, a jump server, a VPN or Wi-Fi: a name, an optional host name or IP, the user name, plus an encrypted password, private key and expiry date. Add one from + New." },
    { k: "better", zh: "旧账号里没有网址、没法并进门户的，在「把账号并进门户」页上可以一键「转为主机账号」，密码保持加密。", en: "Old accounts without a web address that could not be merged into a portal now have Make it a machine on the merge page. The password stays encrypted." },
    { k: "better", zh: "手机上保险库的三个标签用短名称（凭证 · 数据库 · 主机），排在一行。到期提醒会标明是「主机」，点开直接到这个页面。", en: "On a phone the three Vaults tabs use short names (Credentials · Databases · Machines) so they fit on one line. Expiry reminders say Machine and open this page." },
  ] },
  { v: "2026-12-14.1", title: { zh: "保险库可以存「主机与系统账号」了（准备）", en: "Vaults can now hold machines & systems (groundwork)" }, items: [
    { k: "new", zh: "保险库多了一种条目：没有网址的主机或系统，比如本机电脑、跳板机、VPN。只记名称、用户名、加密的密码和到期日。这一版先让本机和云端都能存，下一版加上页面。", en: "Vaults get a new kind of entry: a machine or system without a web address, such as this laptop, a jump server or a VPN, with a name, user name, encrypted password and expiry date. This release lets this computer and the cloud store it; the page comes next." },
  ] },
  { v: "2026-12-11.12", title: { zh: "数据库类型：数据仓库、云数据库，可分组搜索", en: "DB types: warehouses and cloud databases, grouped and searchable" }, items: [
    { k: "new", zh: "数据库连接的「类型」从 6 种扩到 26 种，分成关系型、云托管（Aurora、Azure SQL、AlloyDB…）、数据仓库 / 分析（Redshift、Snowflake、BigQuery、Databricks、Synapse…）、NoSQL / 缓存 / 搜索（DocumentDB、DynamoDB、Cosmos DB、ElastiCache…）几组。", en: "A DB connection's Type grows from 6 to 26, grouped as relational, cloud managed (Aurora, Azure SQL, AlloyDB…), data warehouse / analytics (Redshift, Snowflake, BigQuery, Databricks, Synapse…) and NoSQL / cache / search (DocumentDB, DynamoDB, Cosmos DB, ElastiCache…)." },
    { k: "better", zh: "类型下拉可以直接打字筛选，也认厂商名：输入 aws 就列出 Aurora、Redshift、DocumentDB、DynamoDB、ElastiCache。手机上从底部弹出带搜索框的列表。", en: "Type to filter the Type dropdown, vendor names included: aws lists Aurora, Redshift, DocumentDB, DynamoDB and ElastiCache. On a phone it opens as a sheet with a search box." },
    { k: "new", zh: "兼容的类型也能生成连接串，并用各自的默认端口：Aurora / AlloyDB / CockroachDB 按 PostgreSQL 或 MySQL，Redshift 有自己的 JDBC 和 Python 写法，Azure SQL / Synapse 按 SQL Server，DocumentDB 按 MongoDB，ElastiCache 按 Redis。Snowflake、BigQuery 这类用 SDK 配置的不提供连接串。", en: "Compatible types get connection strings too, with their own default port: Aurora / AlloyDB / CockroachDB as PostgreSQL or MySQL, Redshift with its own JDBC and Python forms, Azure SQL / Synapse as SQL Server, DocumentDB as MongoDB, ElastiCache as Redis. Snowflake, BigQuery and other SDK-configured ones have no connection string." },
  ] },
  { v: "2026-12-11.11", title: { zh: "数据库卡片的 ⋯ 菜单；复制按钮统一成图标", en: "A ⋯ menu on DB cards; every Copy button is the icon" }, items: [
    { k: "better", zh: "数据库连接卡片右上角是「编辑」和 ⋯，「连接串」「复制环境」收进 ⋯ 里，卡片上不再多出一行按钮。手机上 ⋯ 里第一项也是「编辑」（点卡片同样是编辑）。", en: "DB connection cards show Edit and ⋯ top right, with Connection string and Copy env inside ⋯, so no extra row of buttons. On a phone ⋯ starts with Edit too (tapping the card still edits)." },
    { k: "better", zh: "所有复制按钮在电脑和手机上都是 ⧉ 图标（鼠标停上去显示「复制」，读屏会读出复制的是哪一项）：保险库、门户、环境与凭证、显示后的密码。", en: "Every Copy button is the ⧉ icon on laptops and phones (hover says Copy; screen readers hear which field): Vaults, portals, environments and credentials, revealed secrets." },
  ] },
  { v: "2026-12-11.10", title: { zh: "保险库卡片：编辑固定在右上角，手机上点卡片就能编辑", en: "Vault cards: Edit stays top-right; tap a card to edit on a phone" }, items: [
    { k: "better", zh: "电脑上凭证和数据库连接卡片的「编辑」固定在右上角，名称再长也不会被挤到下一行；「连接串」「复制环境」移到名称下面单独一行。", en: "On a laptop, Edit stays in the top-right corner of credential and DB connection cards however long the name; Connection string and Copy env move to their own row under the name." },
    { k: "new", zh: "手机上点卡片的空白处或文字就打开编辑（右上角的 › 表示可以点）；复制、显示密码、连接串等按钮照旧。长按仍是选中复制文字。", en: "On a phone, tap a card's plain area or text to edit it (the › top right says so); Copy, Show, Connection string and the other buttons work as before. Long-press still selects text to copy." },
  ] },
  { v: "2026-12-11.9", title: { zh: "保险库：宽屏工具栏固定在顶部，凭证按客户 / 供应商分组", en: "Vaults: sticky toolbar on wide screens, credentials grouped by client / vendor" }, items: [
    { k: "better", zh: "电脑上保险库两页的标题、「+ 新建」、搜索和筛选固定在顶部，往下滑也一直在；标题行里直接放两个页签（有侧栏时页签由侧栏代替）。手机上不变。", en: "On a laptop, both Vaults pages keep the title, + New, search and filters on top while you scroll; the two tabs sit in the title row (the sidebar replaces them where it shows). Phones are unchanged." },
    { k: "new", zh: "客户 / 供应商凭证按客户、供应商分组，每组标题带数量和「打开」；点标题可以收起或展开，这台设备会记住。长分组先显示 8 个，下面有「再显示 N 个」；搜索或筛选时全部展开。", en: "Client / vendor credentials are grouped by client or vendor, each heading with a count and Open; tap a heading to fold or open it, and this device remembers. A long group shows 8 first with Show N more; searching or filtering opens everything." },
    { k: "better", zh: "凭证按名称的自然顺序排列（key 2 在 key 10 前面）。", en: "Credentials sort in natural order (key 2 before key 10)." },
  ] },
  { v: "2026-12-11.8", title: { zh: "数据库连接：同一个项目合成一张卡片", en: "DB connections: one card per project" }, items: [
    { k: "new", zh: "「所属项目」相同的连接合成一张卡片，上面一排 Dev / Stage / Prod 切换，像门户的同类卡片一样；每个环境仍有自己的连接串、编辑和密码。切换后停留在你选的环境（刷新页面后回到 Dev）。", en: "Connections with the same Project become one card with a Dev / Stage / Prod switch on top, like portal cards; each environment keeps its own connection string, edit and password. It stays on the environment you picked until the page reloads (then Dev)." },
    { k: "better", zh: "「复制为另一环境」改名「复制环境」，手机上按钮排成一行；三个环境都有了就不再显示。", en: "Copy as another env is now Copy env, so the buttons fit one row on a phone; it hides once a project has all three environments." },
  ] },
  { v: "2026-12-11.7", title: { zh: "数据库连接：复制为另一个环境", en: "DB connections: copy as another environment" }, items: [
    { k: "new", zh: "每个数据库连接多了「复制为另一环境」：类型、端口、库名、用户名照搬，主机和密码留空（另一个环境有自己的服务器和密码），环境自动选还没有的那个。", en: "Each DB connection gets Copy as another env: engine, port, database and user are kept, host and password are left empty (another environment has its own server and secret), and the environment it does not have yet is picked." },
    { k: "new", zh: "连接多了「所属项目」：同一个项目的 Dev / Stage / Prod 连接用同一个名字（复制时自动带上，原连接也会一起归入），可以按项目名搜索。", en: "Connections get a Project: the Dev / Stage / Prod connections of one project share the name (a copy fills it in and the original joins too), and search finds them by it." },
  ] },
  { v: "2026-12-11.6", title: { zh: "数据库连接：按编程语言生成连接串", en: "DB connections: connection strings per language" }, items: [
    { k: "new", zh: "每个数据库连接卡片多了「连接串」：选 C#、Python、Node.js、Java 或 Go，按 PostgreSQL / MySQL / SQL Server / MongoDB / Redis 生成对应驱动的连接串，一键复制。", en: "Each DB connection card gets Connection string: pick C#, Python, Node.js, Java or Go for a ready string in that driver's format (PostgreSQL, MySQL, SQL Server, MongoDB, Redis), one click to copy." },
    { k: "new", zh: "可以设置 SSL、连接超时；密码默认是占位符 {password}，也可以选「已保存的密码」（要先解锁保险库，20 秒后自动换回占位符）。语言和选项这台设备会记住。", en: "Set SSL and the connect timeout; the password is a {password} placeholder unless you pick Saved password (unlocks the vault, back to the placeholder after 20 seconds). This device remembers the language and options." },
  ] },
  { v: "2026-12-11.5", title: { zh: "宽屏：分组计数只留在侧栏，侧栏多了「已归档」", en: "Wide screens: group counts live in the sidebar, plus Archived" }, items: [
    { k: "better", zh: "有侧栏的宽屏上不再显示「按分组」统计格子（侧栏已有同样的分组和计数），列表直接接在工具栏下面。中等宽度和手机上照旧。", en: "Where the sidebar shows (wide screens), the Links by group tiles are gone: the sidebar already lists the same groups and counts, so the list starts right under the toolbar. Medium widths and phones are unchanged." },
    { k: "new", zh: "侧栏门户下方多了「已归档 (N)」，点一下看已归档的门户；点侧栏的分组会回到页面顶部，不再被工具栏挡住。", en: "The sidebar gets Archived (N) under the portal groups; clicking a sidebar group now goes back to the top of the page instead of hiding under the toolbar." },
  ] },
  { v: "2026-12-11.4", title: { zh: "门户分组可以收起", en: "Portal groups fold" }, items: [
    { k: "new", zh: "门户页每个分组的标题可以点一下收起或展开，这台设备会记住。门户多于 30 个时，从没打开过的分组默认收起（还什么都没打开过时全部展开）。", en: "Tap a portal group's heading to fold or open it; this device remembers. With more than 30 portals, groups you never opened start folded (all open until you have opened something)." },
    { k: "better", zh: "长分组先显示 8 个，下面有「再显示 N 个」；搜索、选了分组或看已归档时全部展开、不截断。", en: "A long group shows 8 at first with Show N more below; searching, picking a group or viewing archived ones shows everything." },
    { k: "better", zh: "手机上往下滑一个长分组时，分组标题会停在顶部。", en: "On a phone, a long group's heading stays on top while you scroll through it." },
  ] },
  { v: "2026-12-11.3", title: { zh: "宽屏：门户页工具栏固定在顶部", en: "Wide screens: the portal toolbar stays on top" }, items: [
    { k: "better", zh: "电脑上门户页的搜索、筛选、「添加链接」和 ⋯ 合成一条工具栏，往下滑也一直固定在顶部，不用再滑回去找按钮。手机上不变（仍是右下角的 +）。", en: "On a laptop, the portal page's search, filters, Add link and ⋯ form one toolbar that stays at the top while you scroll, so you never scroll back for them. Phones are unchanged (the + button bottom right)." },
    { k: "better", zh: "点分组统计格子后，列表滚到工具栏正下方。", en: "Tapping a group tile scrolls the list to just under the toolbar." },
  ] },
  { v: "2026-12-11.2", title: { zh: "门户可以归档", en: "Archive portals you no longer use" }, items: [
    { k: "new", zh: "门户详情页底部新增「归档」：过期不再用、或不再合作的 vendor 的链接，归档后不出现在门户列表、今日页、搜索、统计和到期提醒（含日历文件）里，但保留备查；详情页顶部有「恢复」。", en: "An Archive button at the bottom of a portal's page: a link that expired for good or belongs to a vendor you no longer work with leaves the portal list, Today, search, counts and expiry reminders (the calendar file too), but is kept; its page shows Restore at the top." },
    { k: "new", zh: "门户页筛选多了「显示：使用中 / 已归档」（有归档时才出现）；搜索也命中已归档的门户时，列表上方会提示并可一键查看。", en: "The portal filters get Show: In use / Archived (once something is archived); when a search also hits archived portals, a note above the list says so and opens them." },
    { k: "new", zh: "管理分组里停用一个分组时，如果组内还有使用中的门户，会问是否一起归档。", en: "Disabling a link group that still has portals in use asks whether to archive them too." },
  ] },
  { v: "2026-12-11.1", title: { zh: "门户可以归档（准备）", en: "Portals can be archived (groundwork)" }, items: [
    { k: "new", zh: "数据库为门户加了「归档日期」：过期不再用、或不再合作的 vendor 的链接，下一版起可以归档隐藏，但保留备查。现有链接都不受影响。", en: "Portals get an archive date in the database: links that expired for good or belong to a vendor you no longer work with can be hidden from the next version on, but kept for reference. Existing links are unchanged." },
  ] },
  { v: "2026-12-10.6", title: { zh: "到期提醒：系统通知和日历", en: "Expiry reminders: notifications and your calendar" }, items: [
    { k: "new", zh: "我的 › 设置 › 到期提醒 › 「在这台设备上通知我」：浏览器开着 Workdesk 时，每天一条系统通知列出快到期和已过期的项目；点通知回到今日页。只在勾选的设备上生效。", en: "Me › Settings › Expiry reminders › Notify me on this device: while Workdesk is open in the browser, one system notification a day lists what is due or overdue; clicking it opens Today. Only on the devices where you tick it." },
    { k: "new", zh: "「加入我的日历（.ics）」：下载后导入 Outlook、Google 或 Apple 日历，每个到期日一个全天事件，按提前天数提醒，Workdesk 没打开也会提醒。再次导入只会更新，不会重复。文件里只有名称和日期。", en: "Add to my calendar (.ics): import it into Outlook, Google or Apple Calendar for an all-day event per expiry date with an alert at its warning window, even when Workdesk is closed. Importing again updates instead of doubling. Names and dates only." },
  ] },
  { v: "2026-12-10.5", title: { zh: "门户、DB 连接、凭证都有到期提醒", en: "Expiry reminders for portals, DB connections and credentials" }, items: [
    { k: "new", zh: "门户和 DB 连接的表单新增「到期」：到期日、续期周期（30 / 60 / 90 / 180 / 365 天）、提前提醒（当天到 90 天，或用默认）。凭证的「日期与备注」里也多了这两项。只填续期周期不填日期时，从今天开始算。", en: "Portal and DB connection forms get an Expiry part: date, renew every (30 / 60 / 90 / 180 / 365 days) and warn ahead (on the day up to 90 days, or the default). Credentials get the same two in Dates & notes. A renew period with no date starts counting today." },
    { k: "new", zh: "设了续期周期的，到期处有「已续期」按钮：点一下到期日顺延一个周期（凭证同时把最近验证记为今天）。今日页、门户详情、DB 连接和凭证卡片上都有。", en: "Anything with a renew period shows a Renewed button: one tap moves the date on by one period (a credential also records today as last verified). On Today, the portal page and the DB connection and credential cards." },
    { k: "better", zh: "今日页「需要关注」现在列出三类（标明是门户、DB 连接还是凭证），各按自己的提前天数；没开「集成」模块的雇主也会显示。", en: "Today's Needs attention now lists all three kinds (marked portal, DB connection or credential), each by its own warning window, also for employers without Integrations." },
    { k: "new", zh: "我的 › 设置 › 到期提醒：设当前雇主的默认提前天数（默认 30 天）。", en: "Me › Settings › Expiry reminders: the current employer's default warning window (30 days unless changed)." },
  ] },
  { v: "2026-12-10.4", title: { zh: "到期提醒的数据准备", en: "Groundwork for expiry reminders" }, items: [
    { k: "better", zh: "门户和 DB 连接也能记录到期日；门户、DB 连接和凭证都能记「每 N 天续期一次」和「提前几天提醒」；每个雇主有一个默认提醒天数。本地和云端都已加好，现有数据不变。下一个版本在页面上用起来。", en: "Portals and DB connections can now store an expiry date; portals, DB connections and credentials can store how often they are renewed and how early to warn; each employer gets a default warning window. Added locally and in the cloud, existing data unchanged. The next version puts it on the pages." },
  ] },
  { v: "2026-12-10.3", title: { zh: "环境与凭证：显示密钥后不再挤成一团", en: "Environments & credentials: shown secrets no longer cramped" }, items: [
    { k: "better", zh: "点「显示」后，密钥在这一行下方展开成一整块：每项一行，名称、等宽字体的值、复制按钮对齐，长密钥在自己的框里换行；底部是「20 秒后自动隐藏」和「隐藏」。电脑和手机都一样清楚。", en: "After Show, the secrets open as a full-width panel under the row: one line each with name, value in a fixed-width font and a copy button, long values wrap inside their own box; the auto-hide hint and Hide sit at the bottom. Clear on laptop and phone." },
  ] },
  { v: "2026-12-10.2", title: { zh: "同一个工具的几个环境合成一张卡片", en: "One card per tool, with a button per environment" }, items: [
    { k: "new", zh: "门户页：工具名相同的链接合成一张卡片，下面固定按 Dev → Stage → Prod 排列打开按钮；Prod 是红色、带 ⚠，和前面用竖线隔开。点工具名进详情，不会直接打开网站。", en: "Portals: links with the same tool show as one card with Open buttons always in the order Dev → Stage → Prod; Prod is red with a ⚠ and set apart by a divider. The tool name opens the details, never the site." },
    { k: "new", zh: "详情页顶部可以在同一工具的各个环境之间切换，当前环境高亮。", en: "A portal's page lets you switch between the tool's environments; the current one is highlighted." },
    { k: "better", zh: "今日页的门户分组也按工具合并；「最常用」小卡片标出环境（Prod 为红色）。", en: "Today groups portals by tool too, and Most used tiles show the environment (Prod in red)." },
  ] },
  { v: "2026-12-10.1", title: { zh: "门户可以标明「工具」和「环境」（Dev / Stage / Prod）", en: "Portals can say which tool and which environment (Dev / Stage / Prod)" }, items: [
    { k: "new", zh: "门户表单新增「工具与环境」：填同一个工具名（如 Grafana），再选 Dev / Stage / Prod。", en: "The portal form has a new Tool & environment part: give the same tool name (e.g. Grafana) and pick Dev / Stage / Prod." },
    { k: "new", zh: "门户详情页新增「复制为另一个环境」：网址、分组、登录方式一起带过来，密码不复制，原来那条也会归到同一个工具。", en: "New on a portal's page: Copy as another environment. Address, group and sign-in way come along, the password does not, and the original joins the same tool." },
    { k: "better", zh: "搜索「grafana prod」就能直接找到生产环境那一条。", en: "Searching \"grafana prod\" finds the production one directly." },
  ] },
  { v: "2026-12-08.9", title: { zh: "门户：「最常用」单独一行、分组柔和底色、侧栏二级目录", en: "Portals: Most used as its own row, soft group colours, sidebar sub-menus" }, items: [
    { k: "better", zh: "「最常用」从分组里移出，放在顶部分组卡片下面，单独一行；点一下直接打开网站。显示几条可以在 我的 › 设置 里选（5 / 6 / 8 / 10 / 12 / 20，默认 6）。", en: "Most used moved out of the groups into its own row under the group cards; a tap opens the site. Pick how many it shows in Me › Settings (5 / 6 / 8 / 10 / 12 / 20, default 6)." },
    { k: "better", zh: "每个大类有一个淡淡的底色，分组卡片、顶部小卡片、今日页的门户和最常用都用同一套，容易区分又不刺眼。", en: "Each top-level group has a quiet tint, shared by the group cards, the top tiles and the Today page, easy to tell apart without being loud." },
    { k: "new", zh: "宽屏侧栏：门户下列出全部和各大类（带条数，点一下筛选），保险库下列出「客户 / 供应商凭证」和「数据库连接」。", en: "Wide-screen sidebar: Portals lists All and each group (with counts, a click filters), Vaults lists Client / vendor credentials and DB connections." },
  ] },
  { v: "2026-12-08.8", title: { zh: "登录方式可选：密码、Google / Apple、公司 SSO、额外验证", en: "Pick how you sign in: password, Google / Apple, company SSO, extra verification" }, items: [
    { k: "new", zh: "门户表单里先选「登录方式」（用户名密码、第三方账号、公司 SSO 如 Okta、邮箱验证码、通行密钥、令牌、不需要账号），只显示这种方式要填的内容。", en: "The portal form starts with How you sign in (password, Google / Apple…, company SSO such as Okta, email code, passkey, token, no account) and shows only what that way needs." },
    { k: "new", zh: "可勾选额外验证（验证器 App、短信、邮箱验证码、推送、安全密钥），并加密保存恢复码和手机号；验证器的设置密钥默认不保存，需要时在高级选项里自己打开。", en: "Tick extra verification (authenticator, SMS, email code, push, security key) and keep recovery codes and the phone number encrypted; the authenticator setup key is off by default, an advanced option you turn on yourself." },
    { k: "better", zh: "集成的凭证表单用同一套选择；新增 SSO 登录、SFTP、Webhook、证书四种类型。门户列表上的小钥匙会提示登录方式，详情页也会显示。", en: "The integration credential form uses the same choices, with four new types: SSO login, SFTP, Webhook and Certificate. The key badge on the portal list shows the way, and the detail page lists it." },
  ] },
  { v: "2026-12-08.7", title: { zh: "保险库不再有「账号」页：网站登录都放在门户里", en: "Vaults no longer has an Accounts page: website logins live on the portals" }, items: [
    { k: "better", zh: "保险库里的「我的账号与数据库」改为「数据库连接」，不再有「账号」标签；新建菜单里的「账号 / 网址」改为「门户（可带登录）」。", en: "Vaults › My accounts & databases is now just DB connections, with no Accounts tab; the New menu entry Account / URL became Portal with login." },
    { k: "new", zh: "「把账号并进门户」页现在可以删除已并入的旧账号（弹窗里列出名单，确认后才删）；没能并入的账号（没网址、已有另一个登录）留在这一页，仍可编辑。", en: "The Merge accounts page can now delete the old accounts that already live on a portal (a dialog lists them and you confirm); accounts that could not be merged (no URL, or the portal has another login) stay on that page and remain editable." },
  ] },
  { v: "2026-12-08.6", title: { zh: "把「我的账号」的登录信息并进门户", en: "Fold your My accounts logins into the portals" }, items: [
    { k: "new", zh: "门户网址页右上角 ⋯ 菜单新增「把账号并进门户」：先列出每个账号会发生什么（并入同一网站的门户 / 新建门户 / 已有登录则跳过），勾选后才写入。", en: "A new Merge accounts into portals entry in the Portals ⋯ menu first lists what would happen to each account (merge into the portal of the same site, make a new portal, or skip when the portal already has a login); only the ticked rows are written." },
    { k: "better", zh: "密码保持加密、不会被解密；旧账号不会被删除，确认没问题后再清理。", en: "Passwords stay encrypted and are never decrypted; the old accounts are not deleted, so you can retire them once you are happy." },
  ] },
  { v: "2026-12-08.5", title: { zh: "门户网址可以保存登录用户名和密码", en: "A portal can now keep its username and password" }, items: [
    { k: "new", zh: "新建或编辑门户时可以填用户名和密码（都是可选的）。密码在浏览器里加密后才保存，云端只看到密文；详情页可以复制用户名、显示或复制密码。", en: "When adding or editing a portal you can fill in a username and password (both optional). The password is encrypted in your browser before saving, so the cloud only sees ciphertext; the detail page can copy the username and show or copy the password." },
    { k: "better", zh: "存了登录信息的门户在列表里带一个 🔑 标记，一眼能看出来。", en: "A portal with a saved login shows a 🔑 mark in the list." },
  ] },
  { v: "2026-12-08.4", title: { zh: "门户网址选了一个大类后，小类分成多列显示", en: "Portals: picking a group now shows its sub-groups in columns" }, items: [
    { k: "better", zh: "选中「运维」「人事」这类大类后，每个小类（日志、CI/CD…）各占一张卡片，宽屏下排成两列，不再是一张又长又窄的单列。手机仍是一列。", en: "After picking a group such as DevOps or HR, each sub-group (Logs, CI/CD…) gets its own card and a wide screen lays them out in columns instead of one tall column. The phone keeps one column." },
  ] },
  { v: "2026-12-08.3", title: { zh: "保险库宽屏下一行放两张卡片", en: "Vault cards sit two per row on a wide screen" }, items: [
    { k: "better", zh: "宽屏下客户/供应商凭据和「我的账号与数据库」每行放两张（很宽的屏幕三张），不再一条记录占满整行；手机仍是一行一张。", en: "On a wide screen, client / vendor credentials and My accounts & databases show two cards per row (three on a very wide screen) instead of one full-width card; the phone keeps one per row." },
  ] },
  { v: "2026-12-08.2", title: { zh: "所有列表的筛选条统一样式，已筛选的条件显示成标签", en: "One filter bar style everywhere, with chips for what is filtered" }, items: [
    { k: "better", zh: "宽屏：搜索框和下拉在同一行，下面一行显示当前筛选标签，点标签去掉那一项，「清除全部」一键重置。", en: "Laptop: search and dropdowns share one row; a row of chips shows what is filtered, tap a chip to remove it, Clear all resets everything." },
    { k: "better", zh: "窄屏：搜索框 + 「筛选」按钮，面板里放下拉，手机上是底部弹窗带「完成」按钮。和 home-pantry 的筛选保持一致。", en: "Narrow: search + a Filters button; the dropdowns open in a panel, a bottom sheet with a Done button on a phone. Same pattern as home-pantry." },
  ] },
  { v: "2026-12-08.1", title: { zh: "「快捷链接」改名为「门户网址」，左侧菜单只留一级目录", en: "Quick Links is now Portals, and the side menu keeps only the top level" }, items: [
    { k: "better", zh: "菜单和页面标题改为「门户网址」（英文 Portals）。", en: "The menu and page title now read Portals (门户网址)." },
    { k: "better", zh: "宽屏左侧菜单不再展开「全部 / 运维 / 人事…」这些分组，它们不是独立页面；按分组查看请用页面里的分组卡片或筛选。", en: "The wide-screen side menu no longer lists the groups (All, DevOps, HR…) since they are not pages; use the group tiles or the Group filter on the page." },
  ] },
  { v: "2026-12-07.16", title: { zh: "保险库口令可以加一句只有你看得懂的提示", en: "Add a hint to your vault passphrase that only you can read" }, items: [
    { k: "new", zh: "创建保险库时可以写一句提示；以后解锁时会显示出来。已有保险库的话，在解锁窗口点「添加或修改提示」，输对口令后保存。", en: "When creating the vault you can write a hint, shown whenever you unlock. With an existing vault, open Add or change the hint in the unlock window; it is saved once the right passphrase is entered." },
    { k: "better", zh: "提示是明文保存的（包括云端），所以写了口令本身会被拒绝；窗口里也有提醒。", en: "The hint is stored as plain text (also in the cloud), so one that contains the passphrase is refused, and the window says so." },
    { k: "better", zh: "新增自动检查：公开的代码库里不能出现密钥、令牌、口令、连接串，也不能在日志里打印它们。", en: "A new automatic check makes sure the public repository never holds a key, token, passphrase or connection string, and never logs one." },
  ] },
  { v: "2026-12-07.15", title: { zh: "网页版也有「我的账号与数据库」：任何网址、账号、密码都能集中存放", en: "The web version has My accounts & databases too: keep any URL, login or password in one place" }, items: [
    { k: "new", zh: "保险库里的「我的账号与数据库」在网页版（手机）也能用，新建菜单里有「账号 / 网址」和「数据库连接」，不必挂在客户或供应商下面。", en: "Vaults › My accounts & databases now works on the web (phone) too; the New menu offers Account / URL and Database connection, with no client or vendor needed." },
    { k: "better", zh: "「账号」页的提示改为：密码在浏览器里加密，云端只看到密文（原来写着不同步）。", en: "The Accounts page note now says passwords are encrypted in your browser and the cloud sees only ciphertext (it used to say nothing syncs)." },
    { k: "fix", zh: "网页版新建的客户、链接等现在会记在当前雇主名下，换雇主后不会「消失」。", en: "Clients, links and the like created on the web are now filed under the current employer, so they no longer disappear after switching employer." },
  ] },
  { v: "2026-12-07.14", title: { zh: "我的账号与数据库连接可以同步到云端（密码仍只以密文保存）", en: "Personal accounts and database connections can sync to the cloud (passwords stay ciphertext only)" }, items: [
    { k: "new", zh: "「我的账号与数据库」不再只留在本机：同步后云端也有一份，网页版页面随后的版本会加入。", en: "My accounts and databases no longer stay on this computer only: sync now keeps a copy in the cloud, and the web page for them comes in the next version." },
    { k: "better", zh: "密码、令牌、连接串在浏览器里加密后才离开页面，云端和服务器只见到密文；云端表只接受密文。", en: "Passwords, tokens and connection strings are encrypted in the browser before they leave the page; the cloud and the server only see ciphertext, and the cloud table accepts nothing else." },
  ] },
  { v: "2026-12-07.13", title: { zh: "每个雇主有自己的报告链接和 Jira 前缀；已结束的雇主只读，可导出或清除数据", en: "Each employer has its own report link and Jira prefix; an ended employer is read-only and can be exported or erased" }, items: [
    { k: "new", zh: "今日报告链接和 Jira 前缀现在属于当前雇主，换雇主就换一套（原来的设置已归入第一个雇主）。", en: "The report link and the Jira prefix now belong to the current employer; switching employer switches them (the old settings went to the first employer)." },
    { k: "new", zh: "已结束的雇主变成只读：页面顶部有提示，不能再改数据；在「我的 › 雇主」改回使用中即可恢复编辑。", en: "An ended employer is read-only: a note shows at the top and its data cannot be changed; set it back to Active in Me › Employers to edit again." },
    { k: "new", zh: "已结束的雇主可以「导出」成一个文件（密码仍是加密的），也可以「清除数据」（要输入雇主名称确认，本机和云端一起删除）。", en: "An ended employer can be exported to one file (secrets stay encrypted) or have its data erased (type the employer name to confirm; removed here and in the cloud)." },
  ] },
  { v: "2026-12-07.12", title: { zh: "网页版也能用多个雇主：同步会带上所有雇主和各自的数据", en: "The web version supports several employers too: sync now carries every employer and its data" }, items: [
    { k: "new", zh: "云端现在记得每个雇主（名称、状态、功能模块、报告链接、Jira 前缀）；网页版和电脑版一样可以切换雇主、新建雇主。", en: "The cloud now keeps every employer (name, status, modules, report link, Jira prefix); the web version can switch and add employers like the computer version." },
    { k: "better", zh: "同步不再只带第一个雇主，所有雇主的客户、链接、状态名都会同步，并保持各自分开。", en: "Sync no longer carries only the first employer: every employer's clients, links and status names sync and stay separate." },
    { k: "better", zh: "云端已有的数据已归入一个叫「My employer」的雇主，可以在「我的 › 雇主」里改名。", en: "Data already in the cloud was put under one employer called My employer; rename it in Me › Employers." },
  ] },
  { v: "2026-12-07.11", title: { zh: "保险库两个标签页都有「新建」：账号 / 网址、数据库连接、客户或供应商凭证", en: "Both Vaults tabs have New: account / URL, database connection, client or vendor credential" }, items: [
    { k: "new", zh: "保险库页右上角（手机是右下角圆形 +）有「新建」菜单：账号 / 网址（网址、登录名、密码填哪几项都行，只存一个网址也可以）、数据库连接、客户或供应商凭证。", en: "A New menu at the top right of Vaults (the round + on a phone): account / URL (a URL, a login, a password: any of them, even just a URL), database connection, client or vendor credential." },
    { k: "fix", zh: "保险库默认的「客户 / 供应商凭证」标签以前没有任何新建入口；现在两个标签页都有。", en: "The default Client / vendor credentials tab used to have no way to add anything; both tabs have it now." },
    { k: "fix", zh: "手机底栏有 4 个菜单时会折成两行，盖住右下角的 + 按钮，现在一行排下。", en: "With four menus the phone tab bar wrapped into two rows and covered the + button; it now stays on one row." },
  ] },
  { v: "2026-12-07.10", title: { zh: "每个雇主可以只开用得到的功能：菜单、今日页和搜索随之变化；保险库升为一级菜单", en: "Each employer uses only the features it needs: menus, Today and search follow; Vaults becomes a main menu" }, items: [
    { k: "new", zh: "新建 / 编辑雇主时可勾选「使用的功能」：快捷链接、保险库、集成。没勾的功能从菜单、今日页、快速添加和搜索里隐藏，数据保留，随时可以再勾上。", en: "When you add or edit an employer you tick the features it uses: Quick Links, Vaults, Integrations. Unticked ones disappear from the menus, Today, Quick add and search; their data stays and you can tick them again." },
    { k: "better", zh: "保险库成为独立的一级菜单（不再藏在「集成」里）；没有集成的雇主，保险库只显示「我的账号与数据库」。", en: "Vaults is now a main menu of its own (no longer inside Integrations); an employer without Integrations sees only My accounts & databases there." },
    { k: "better", zh: "直接打开已关闭功能的网址会回到今日页；云同步入口移到「我的」菜单，关掉集成后也能找到。", en: "Opening the address of a switched-off feature takes you to Today; the cloud sync entry moved to the Me menu so it stays reachable when Integrations is off." },
  ] },
  { v: "2026-12-07.9", title: { zh: "多个雇主：顶栏切换，每个雇主有自己的客户、供应商、链接和保险库", en: "Several employers: switch in the top bar, each with its own clients, vendors, links and vault" }, items: [
    { k: "new", zh: "顶栏多了雇主切换（本机版）：选一个雇主，页面只显示它的客户、供应商、链接、保险库账号和状态名称；也可以在这里新建雇主。", en: "An employer switcher in the top bar (this computer): pick one and every page shows only its clients, vendors, links, vault accounts and status names; add a new employer there too." },
    { k: "new", zh: "我的 › 雇主：改名、标为「已结束」（以往的雇主会单独列出，数据保留，不删除）。", en: "Me › Employers: rename, or mark as Ended (past employers are listed separately, their data stays and is never deleted)." },
    { k: "better", zh: "已有的数据自动归到第一个雇主「My employer」，可以改名；新雇主从空白开始，只带默认的链接分组和状态名称。", en: "Your existing data moves into the first employer, My employer, which you can rename; a new employer starts empty with the default link groups and status names." },
    { k: "better", zh: "云端同步目前只同步第一个雇主的数据；今日报告链接和 Jira 前缀暂时各雇主共用。", en: "Cloud sync currently covers only the first employer; the report link and Jira prefix are still shared by all employers for now." },
  ] },
  { v: "2026-12-07.8", title: { zh: "今日页：报告变成一行放在最上面，手机上快速添加改成右下角圆形 +，只显示常用链接", en: "Today: report is a flat row on top, Quick add is a round + button on phones, only most-used links shown" }, items: [
    { k: "better", zh: "「今日报告」改成扁平的一行，放在快速添加上面，不再占右侧一整块。", en: "Today's report is now one flat row above Quick add instead of a card in the side column." },
    { k: "new", zh: "手机上，快速添加是右下角的圆形 +，点开选要新建什么；电脑上仍是一排按钮。", en: "On a phone, Quick add is the round + at the bottom right: tap it and pick what to create. Laptops keep the row of buttons." },
    { k: "better", zh: "手机上，今日页只显示常用链接，完整的链接在「快捷链接」里。", en: "On a phone, Today shows only your most-used links; the full list is under Quick Links." },
  ] },
  { v: "2026-12-07.7", title: { zh: "点「显示」就同时把密码复制到剪贴板", en: "Clicking Show also copies the password to the clipboard" }, items: [
    { k: "new", zh: "点某一条的「显示」，密码显示出来的同时自动复制，并提示「已复制到剪贴板」，直接去目标网站粘贴即可。", en: "Click Show on one record and the password appears and is copied at once, with a Copied to the clipboard message; just paste it on the site." },
    { k: "better", zh: "「显示密文」（全部显示）不会自动复制，避免一次覆盖剪贴板；密码仍然 20 秒后自动隐藏。", en: "Show all secrets does not copy anything, so the clipboard is not overwritten in bulk; passwords still hide again after 20 seconds." },
  ] },
  { v: "2026-12-07.6", title: { zh: "保险库多了「我的账号与数据库」：记录网址、登录账号和密码，不必属于任何客户", en: "Vaults gets My accounts & databases: keep a URL, login and password that belong to no client" }, items: [
    { k: "new", zh: "保险库页顶部有两个标签：客户 / 供应商凭证，和「我的账号与数据库」。后者用来存自己的测试账号（比如内部门户），带网址、账号、密码，不用挂在客户下面。", en: "Vaults now has two tabs: client / vendor credentials, and My accounts & databases for your own test accounts (an internal portal, say): URL, login and password, no client needed." },
    { k: "better", zh: "「我的账号与数据库」只保存在这台电脑上（和之前一样，不上云）；网页版不显示这个标签。", en: "My accounts & databases stay on this computer only, as before; the web version does not show the tab." },
  ] },
  { v: "2026-12-07.5", title: { zh: "今日页新增「快速添加」：链接、客户、供应商、集成、凭证、我的账号一键新建", en: "Today gets Quick add: new link, client, vendor, integration, credential or personal account in one tap" }, items: [
    { k: "new", zh: "今日页搜索框下面多了一排「快速添加」：链接、客户、供应商、集成、凭证、我的账号。", en: "A Quick add row under the search box on Today: link, client, vendor, integration, credential, my account." },
    { k: "better", zh: "集成和凭证要先选是哪个客户 / 供应商，选好再继续，不用先跑到客户页面。", en: "For an integration or credential you pick the client / vendor right there, no need to open its page first." },
  ] },
  { v: "2026-12-07.4", title: { zh: "宽屏收尾：平台客户卡片占整行，表单和新建向导不再拉满整屏", en: "Wide-screen polish: platform cards take a full row, forms and the new-client wizard stop stretching" }, items: [
    { k: "fix", zh: "带租户的平台客户卡片在列表里占整行，租户名不再被挤得换行。", en: "A platform client card with tenants takes a full row in the list, so tenant names no longer wrap." },
    { k: "better", zh: "宽屏上，添加 / 编辑表单和新建客户向导最宽 880px，输入框不再拉到一屏那么长。", en: "On wide screens the add / edit forms and the new-client wizard are at most 880px wide, so a text box no longer runs across the whole screen." },
  ] },
  { v: "2026-12-07.3", title: { zh: "宽屏下常用入口、客户 / 供应商列表和客户页的版面", en: "Wide-screen layout for Quick Links, the client / vendor lists and the client page" }, items: [
    { k: "better", zh: "常用入口页：各分组并排成多列，一眼看到更多链接（窄屏仍是一列）。", en: "Quick Links page: groups sit side by side in several columns, so more links are in view (still one column on narrow screens)." },
    { k: "better", zh: "客户 / 供应商列表：卡片排成多列网格，不再一条拉得很长。", en: "Client / vendor lists: cards are laid out in a grid instead of one long stretched row each." },
    { k: "better", zh: "客户页：左边是固定的资料卡，右边是各个栏目入口；资料页等键值列表不再拉满整行。", en: "Client page: the profile card stays on the left with the section entries on the right; key / value lists such as the profile no longer stretch across the whole row." },
  ] },
  { v: "2026-12-07.2", title: { zh: "今天页重新排版：常用链接放最前面，概览、常用客户和报告收到右栏", en: "Today page rearranged: quick links first, overview, frequent clients and report in a side column" }, items: [
    { k: "better", zh: "常用链接成为今天页的主角：最常用的链接做成大按钮，下面按分组列出所有链接，屏幕越宽排的列越多。点链接直接在新标签页打开；某个分组放不下时点「另外 n 个」跳到该分组。", en: "Quick links are the main part of Today: the most used ones are big buttons, then every group below, in more columns on wider screens. A click opens the link in a new tab; when a group has more than fit, \"+n more\" jumps to that group." },
    { k: "better", zh: "右栏集中放概览（各阶段的集成数量、客户 / 供应商 / 保险库 / 链接的数量，点一下就进入）、常用客户和每日报告链接。", en: "A side column holds the overview (integrations per stage and counts for clients / vendors / vaults / links, each one a shortcut), frequently opened clients and the report link." },
    { k: "better", zh: "手机上的顺序也改了：常用链接在最前面，其次是概览、常用客户和报告；原来的四个大入口按钮合并进了概览。", en: "On a phone the order changed too: quick links come first, then the overview, frequent clients and the report; the four big entry buttons were folded into the overview." },
  ] },
  { v: "2026-12-07.1", title: { zh: "宽屏新外壳：左侧菜单栏 + 顶栏搜索，内容铺满屏幕", en: "New wide-screen shell: left sidebar and top-bar search, content fills the screen" }, items: [
    { k: "new", zh: "屏幕够宽（1200px 以上）时，三个主菜单移到左侧菜单栏：集成下面直接列出客户 / 供应商 / 保险库 / 设置，常用入口下面列出各分组和数量，点分组就筛选。菜单栏可以收成图标条，下次打开仍记得。", en: "On wide screens (1200px and up) the three menus move to a left sidebar: Integrations lists Clients / Vendors / Vaults / Settings, Quick Links lists its groups with counts and a click filters by group. The sidebar can collapse to an icon strip and remembers it." },
    { k: "new", zh: "顶栏中间新增搜索框，任何页面都能搜客户、供应商和链接；按 / 键直接跳到搜索框，回车打开第一条结果。", en: "A search box in the top bar finds clients, vendors and links from any page; press / to jump to it and Enter to open the first result." },
    { k: "better", zh: "内容不再挤在中间，铺满菜单栏右边的整个空间。手机和中等宽度的屏幕保持原样。", en: "Content no longer sits in a narrow middle column; it fills the space beside the sidebar. Phones and mid-width screens look the same as before." },
  ] },
  { v: "2026-12-06.1", title: { zh: "下拉框：手机上分类层级更清楚，多选支持关键词搜索", en: "Dropdowns: clearer category levels on phones; multi-select supports keyword search" }, items: [
    { k: "better", zh: "下拉面板里，分组和层级的缩进在手机上恢复；多选下拉里输入关键词也能找到选项（和爱家小助手同步）。其余界面和用法不变。", en: "Dropdown panels show group and level indents again on phones, and multi-select dropdowns can be searched by keyword (synced with Home Pantry). Nothing else changes." },
  ] },
  { v: "2026-12-04.10", title: { zh: "环境与凭证页重新设计：可搜索 / 筛选 / 排序，租户可折叠，账户一行一条", en: "Environments & credentials redesigned: search, filter, sort, collapsible tenants, one compact row per account" }, items: [
    { k: "new", zh: "页面顶部新增搜索框（账户、租户、链接都能搜），可按环境、凭证类型筛选，可按名称 / 即将到期 / 最近修改排序，显示「符合 x / 共 y 个账户」。", en: "A toolbar on top: search (accounts, tenants and links), filters by environment and by type, sort by name / expiring soon / recently changed, and a count such as 2 of 6 accounts." },
    { k: "new", zh: "平台和每个租户映射各是一个可折叠的区块，标题上显示账户数和环境；有「全部折叠 / 全部展开」，折叠状态在本次浏览中会记住。", en: "The platform and each tenant mapping are collapsible sections showing the account count and environments; Collapse all / Expand all is there, and the state is remembered for this visit." },
    { k: "better", zh: "每个环境下的账户改成紧凑的一行：名称、账户、密码（点「显示」）、到期日、编辑；链接和复制按钮放在环境标题行。即将到期（30 天内）标黄，已过期标红。手机上自动变成卡片。", en: "Accounts under an environment are one compact row: name, account, password (Show), expiry, Edit; links and copy sit on the environment line. Expiring within 30 days is yellow, expired is red. On a phone the rows become cards." },
  ] },
  { v: "2026-12-04.9", title: { zh: "手机上字段名与值之间不再有固定分隔：按内容自适应，邮箱等不再无谓换行", en: "On a phone the split between field name and value is no longer fixed: it follows the content, so emails stop wrapping needlessly" }, items: [
    { k: "better", zh: "字段名那一列的宽度改为按最长字段名自适应（最多占 48%），不再是固定的 45%；值拿到剩下的全部空间。", en: "The name column is now as wide as the longest name (up to 48%) instead of a fixed 45%; the value gets all the rest." },
    { k: "better", zh: "手机上，带「复制」的值（邮箱、账号、ID）把复制按钮缩成方形小图标并排在值右侧，值不再因为按钮而提前换行。", en: "On a phone, a value with Copy (email, account, ID) keeps a small square copy button beside it, so the value stops wrapping early because of the button." },
  ] },
  { v: "2026-12-04.8", title: { zh: "环境也分平台和租户：租户可以有自己的 Dev / Stage / Prod 链接，没有就用平台的", en: "Environments belong to the platform or to a tenant: a tenant can have its own Dev / Stage / Prod links, or use the platform's" }, items: [
    { k: "new", zh: "环境（登录网址、API 网址）现在可以属于「平台」或「某一个租户映射」。同一个租户可以有自己的 Dev / Stage / Prod，各有各的链接。", en: "An environment (login URL, API URL) now belongs to the platform or to one tenant mapping, so a tenant can have its own Dev / Stage / Prod, each with its own links." },
    { k: "new", zh: "租户没有某类自己的环境时，自动使用平台同类环境的链接（标注「平台链接」），账户仍然是自己的；点「改用自己的链接」或新建环境，它的账户会自动切到自己的链接。", en: "A tenant with no environment of its own for a type uses the platform's links (tagged Platform links) but keeps its own accounts; use own links or add an environment and its accounts switch over by themselves." },
    { k: "better", zh: "环境与凭证页分成「平台（共用链接）」和每个租户各一张卡；添加凭证时，环境下拉会跟着所选的归属变化，可直接为该租户新建环境。「保存并继续」按钮缩短，手机上不再被截断。", en: "The page now has a Platform card and one card per tenant; in Add credential the environment list follows the chosen relationship and can create the tenant's own environment on the spot. The Save & add more button is shorter so it fits on a phone." },
    { k: "better", zh: "旧环境不受影响，都仍是平台的；删除租户映射时，只会带走它自己的环境和凭证。", en: "Existing environments stay with the platform; removing a tenant mapping removes only its own environments and credentials." },
  ] },
  { v: "2026-12-04.7", title: { zh: "凭证：密码行与用户名对齐；编辑表单标题下显示所属客户和租户", en: "Credentials: the password row lines up with Username; the form header shows the client and tenant" }, items: [
    { k: "better", zh: "凭证卡片里，密码（或 Client secret / API key / 令牌）现在和用户名一样是字段列表的一行：字段名靠左、值靠右（电脑上都靠左），不再单独一块。按钮改为更短的「显示」。", en: "On a credential card the password (or client secret / API key / token) is now a row of the same field list as Username, so names and values line up. The button is the shorter Show." },
    { k: "new", zh: "添加 / 编辑凭证的表单标题下，会显示这是哪个客户或供应商的凭证，以及它属于整个平台还是某个租户；切换「归属关系」时标签随之变化。", en: "Under the Add / Edit credential title the form now shows which client or vendor it is for, and whether it covers the whole platform or one tenant; the tag follows the relationship you pick." },
  ] },
  { v: "2026-12-04.6", title: { zh: "重新设计「添加凭证」：关系 → 环境 → 账户，一张表单搞定", en: "Add credential redesigned: relationship → environment → account, in one form" }, items: [
    { k: "new", zh: "凭证可以选择归属：整个平台通用，或只属于某一个租户映射。凭证上会显示租户标签，Vaults 里也能按租户名搜到；每个租户下多了「添加凭证」。", en: "A credential can now belong to the whole platform or to one tenant mapping. It shows the tenant as a tag, Vaults search finds it by tenant name, and each tenant has its own Add credential." },
    { k: "better", zh: "表单按业务顺序分三步：1 归属关系 → 2 环境（可直接新建）→ 3 账户。账户部分随凭证类型变化：账号密码、OAuth、API Key、令牌各只显示自己需要的字段，不再共用一套密文。", en: "The form follows the real order: 1 relationship, 2 environment (can be created right there), 3 account. The account part follows the type: password, OAuth, API key and token each show only their own fields instead of one shared secret block." },
    { k: "new", zh: "同一个环境可以有多个账户：新增时点「保存并继续添加账户」，归属和环境保持不变，直接填下一个。", en: "One environment can hold several accounts: use Save & add another account to keep the relationship and environment and fill in the next one." },
    { k: "better", zh: "旧凭证不受影响，仍是「整个平台」。删除某个租户映射时，只会一并删掉它自己的凭证。", en: "Existing credentials are unchanged and stay platform-wide. Removing a tenant mapping removes only its own credentials." },
  ] },
  { v: "2026-12-04.5", title: { zh: "集成概览的小卡片全部可点：总数、在用、单租户 / 多租户也能筛选了", en: "Every overview tile now filters: Total, Active, Single-tenant and Multi-tenant too" }, items: [
    { k: "better", zh: "客户 / 供应商页顶部的数字卡片以前只有四个阶段卡能点。现在「在用」按状态筛选，「单租户 / 多租户」按平台类型筛选，「总数」一键清掉这些筛选；再点一次已选中的卡片就取消筛选，下面的下拉框同步显示。", en: "Only the four stage tiles used to work. Now Active filters by status, Single-tenant and Multi-tenant filter by platform type, and Total clears those filters; tapping a selected tile again removes the filter, and the dropdowns below follow." },
    { k: "fix", zh: "手机上小卡片里的「已发布」不再被拆成两行（「已发 / 布」式的断字）。", en: "On a phone the tile label Released no longer breaks into Release / d." },
  ] },
  { v: "2026-12-04.4", title: { zh: "电脑上字段靠左；上一个 / 下一个挪到页面底部并更显眼；子页标题不换行", en: "Laptop fields left-aligned; Previous / Next moved to the bottom and easier to see; sub-page title on one line" }, items: [
    { k: "better", zh: "电脑上，字段名和值都靠左对齐，不再一左一右显得散；手机上仍是字段名靠左、值靠右。", en: "On a laptop the field name and value are both left-aligned instead of far apart; on a phone it stays name-left, value-right." },
    { k: "better", zh: "「上一个 / 下一个」挪到页面底部（客户、集成、链接详情页都一样），不会和右上角的 ⋯ 挨在一起误点；按钮加了底色和边框，一眼看得出是按钮。", en: "Previous / Next now sits at the bottom of the page (client, integration and link details alike) so it is not next to the ⋯ button, and the buttons have a background and border so they look like buttons." },
    { k: "fix", zh: "电脑上，子页标题和名字放在同一行，如「基本信息 (officetrax)」，不再折成两行。", en: "On a laptop a sub-page title and the name share one line, like Profile (officetrax), instead of wrapping." },
  ] },
  { v: "2026-12-04.3", title: { zh: "客户页顶部只留名字；基本信息整卡可点；字段统一左名右值", en: "Client page header is just the name; the info card is one tap; fields are name-left, value-right" }, items: [
    { k: "better", zh: "客户 / 供应商页顶部只放返回键和名字（手机上名字太长就只显示「客户」或「供应商」），「编辑」移进 ⋯ 菜单。具体名字和标签放进「基本信息」卡，整张卡点一下进入详情页，不再有「全部信息」链接。", en: "The page header is now just Back and the name (on a phone a very long name shows Client or Vendor instead), and Edit moved into the ⋯ menu. The name and tags sit in the Profile card, and the whole card opens the details page; the All details link is gone." },
    { k: "better", zh: "所有字段列表（基本信息、凭证、链接详情、我的资料）统一成「字段名靠左、值靠右」，备注这类长文字单独占一行。", en: "Every field list (profile, credentials, link details, Me) now shows the field name on the left and the value on the right; long text such as notes gets its own full-width row." },
    { k: "better", zh: "⋯ 菜单按钮加了底色和边框，更容易看到（全站）。", en: "The ⋯ menu button now has a background and border so it is easier to spot (everywhere)." },
  ] },
  { v: "2026-12-04.2", title: { zh: "客户 / 供应商页面改成「首页 + 分区入口」，手机上更清爽", en: "Client / vendor page is now a hub with section entries, cleaner on a phone" }, items: [
    { k: "new", zh: "客户 / 供应商页只保留一张信息卡和几行入口（集成流程、租户映射、环境与凭证、开发追踪、联系人），每行显示数量和概况，点进去才是完整内容。", en: "The page now shows one info card and a few entry rows (Integrations, Tenants, Environments, Trace, Contacts) with counts, and each opens its full content." },
    { k: "new", zh: "右上角 ⋯ 菜单里可以直接添加联系人、环境、凭证、追踪条目和租户映射。", en: "The ⋯ menu can add a contact, environment, credential, trace item or tenant mapping straight away." },
  ] },
  { v: "2026-12-04.1", title: { zh: "新增「姐妹站点」页：homeworks / sideworks 所有站点的链接", en: "New Sister sites page: links to every homeworks / sideworks site" }, items: [
    { k: "new", zh: "我的菜单里新增「姐妹站点」：按 homeworks（家庭应用）和 sideworks（个人小工具）两组列出所有站点，点一下就能打开。", en: "The Me menu has a new Sister sites page that lists every site in two groups, homeworks (family apps) and sideworks (side projects), one tap to open." },
  ] },
  { v: "2026-12-03.36", title: { zh: "租户映射箭头：宽屏横着、窄屏竖着，状态跟在箭头旁", en: "Mapping arrow: horizontal on wide screens, vertical on narrow ones, status beside it" }, items: [
    { k: "fix", zh: "宽屏：长横箭头，状态放在箭头下面；窄屏：竖箭头，状态放在箭头右边（映射卡片和客户页的租户行都一样）。", en: "Wide: long horizontal arrow with the status under it. Narrow: vertical arrow with the status to its right (mapping cards and Clients rows alike)." },
  ] },
  { v: "2026-12-03.35", title: { zh: "租户可以设置类型：住宅 / 商业", en: "Tenants can be residential or commercial" }, items: [
    { k: "new", zh: "租户映射多了「租户类型」（住宅 / 商业，可不填）；映射卡片、客户页的租户行、确认页和搜索里都能看到。", en: "A tenant mapping now has an optional Tenant type (Residential / Commercial), shown on the mapping cards, the Clients rows and the review page, and searchable." },
    { k: "better", zh: "已有数据不受影响（新增一个可空字段，启动时自动加上）；线上库需要另跑一次迁移 015。", en: "Existing data is untouched (one new empty field, added automatically on start); the online database needs migration 015 once." },
  ] },
  { v: "2026-12-03.34", title: { zh: "联系人可直接选已有的人（可搜索）", en: "Pick an existing contact (searchable)" }, items: [
    { k: "new", zh: "新建联系人时，顶部有个可输入搜索的下拉：选该平台已添加过的联系人（Lessen 侧选已有的 Lessen 联系人），不用重复录入；第一项始终是「添加新联系人」。", en: "A new contact now starts with a searchable dropdown of people already added on this platform (Lessen side: known Lessen contacts), so no retyping; the first option is always Add new contact." },
    { k: "better", zh: "下拉控件与 home-pantry 统一（同一份共享代码）。", en: "The dropdown is the same shared control as home-pantry." },
  ] },
  { v: "2026-12-03.33", title: { zh: "租户映射：箭头更长、左右对齐；卡片显示上线日期", en: "Tenant mapping: longer arrow, left/right aligned; cards show the onboarding date" }, items: [
    { k: "better", zh: "租户映射一行：来源信息靠左、Lessen 信息靠右，中间是一条长双向箭头（向导和详情页一致）。", en: "A mapping row now has the source on the left, Lessen on the right and a long two-headed arrow between them (wizard and details alike)." },
    { k: "new", zh: "客户首页的租户卡片显示上线日期：取该租户集成里 Go live 步骤的日期，没有就用平台的集成上线日期。", en: "Tenant cards on the Clients page show the onboarding date: the Go live date of the tenant's integration, else the platform's live date." },
  ] },
  { v: "2026-12-03.32", title: { zh: "客户 / 供应商不再有自己的邮箱和地址", en: "Clients / vendors no longer have their own email and address" }, items: [
    { k: "better", zh: "客户 / 供应商的邮箱和地址彻底去掉（联系人各自有邮箱和地址）；详情页、搜索、确认页都不再出现。", en: "A client's or vendor's own email and address are gone for good (each contact has its own); they no longer appear on the detail page, in search or on the review page." },
    { k: "better", zh: "以前填过的邮箱和地址不会丢：第一次打开新版本时自动追加到该客户的备注里（「Email: …」「Address: …」）。", en: "Anything entered before is kept: the first time the new version opens, it is added to that client's notes (\"Email: …\", \"Address: …\")." },
  ] },
  { v: "2026-12-03.31", title: { zh: "步骤条统一：走过的变绿、线变实，铺满页面宽度；表单不再靠左", en: "One step bar: finished steps turn green, the line turns solid, full page width; forms no longer hug the left" }, items: [
    { k: "new", zh: "新建客户 / 供应商的向导和集成详情页用同一种步骤条：走过的步骤变绿并打勾，已走过的连线变实线，后面的仍是虚线，当前步骤高亮；所有步骤平均铺满页面宽度（手机上可左右滑动）。", en: "The new client / vendor wizard and the integration page share one step bar: finished steps turn green with a check, the line behind them turns solid while the rest stay dashed, the current step is highlighted; all steps share the page width (swipe sideways on a phone)." },
    { k: "better", zh: "集成详情页的「流程」顶部多了整条流程的总览。", en: "The integration Procedure tab now starts with an overview of the whole lifecycle." },
    { k: "fix", zh: "新建 / 编辑表单在电脑上不再缩在左边，和页头同宽。", en: "Create / edit forms on a laptop no longer sit narrow on the left; they are as wide as the page header." },
    { k: "better", zh: "向导第 2 步去掉了邮箱和地址（联系人那一步本来就有）；步骤被没完成的联系人 / 租户映射挡住时，提示说清楚并自动滚到那个编辑框。", en: "The wizard's Details step no longer asks for an email and address (the Contacts step has them); when an unfinished contact or mapping blocks the next step, the message says so and scrolls to it." },
  ] },
  { v: "2026-12-03.30", title: { zh: "发布日志按月分文件，打开发布日志页才读取", en: "Release notes are split by month and read only when you open the page" }, items: [
    { k: "better", zh: "发布日志数据按月分文件存放（和 home-pantry 一致），只有打开「我的 › 发布日志」时才加载，页面内容和以前一样。", en: "Release notes are now stored one file per month, like home-pantry, and are loaded only when you open Me › Release notes; the page looks the same." },
  ] },
  { v: "2026-12-03.29", title: { zh: "链接详情页按卡片头排版", en: "Link page laid out like the other cards" }, items: [
    { k: "better", zh: "上一个 / 下一个放回卡片外的右上角，字号稍大；编辑按钮放进卡片头右侧，和其他详情卡片一致。", en: "Previous / Next is back at the top right, outside the card, in a slightly larger font; Edit sits in the card header like on the other detail cards." },
    { k: "fix", zh: "名称、网址、用途的字号一致，不再因为按钮把名称那一行撑大。", en: "Name, address and description share one font size; the Name row is no longer enlarged by the buttons." },
  ] },
  { v: "2026-12-03.28", title: { zh: "集成 › 设置：补上默认的状态名称", en: "Integrations › Settings: default status names added" }, items: [
    { k: "fix", zh: "网页版「平台 / 客户的集成阶段」和「租户映射状态」原来是空的、点不了，现在已有默认值：4 个集成阶段，8 个租户状态（启动中、需求确认、开发中、测试中、待上线、已上线、暂停、已完成/下线），都可以改名。", en: "On the web version the integration stages and tenant mapping statuses were empty and not clickable; they now have defaults: 4 stages and 8 tenant statuses, all renamable." },
    { k: "better", zh: "租户状态里的「已发布」改叫「待上线」；你自己改过的名字不会被覆盖。", en: "The tenant status Released is now called Ready to go live; names you changed yourself are kept." },
  ] },
  { v: "2026-12-03.27", title: { zh: "常用入口：分组数量一目了然，详情页更紧凑", en: "Quick links: group counts at a glance, a tidier detail page" }, items: [
    { k: "new", zh: "常用入口页顶部多了「各分组链接数」，点一个分组就直接筛选并跳到下面的列表，再点一次取消。", en: "The Quick links page has a Links by group card on top; tap a group to filter and jump down to the list, tap again to clear." },
    { k: "better", zh: "分组和子分组名字后面的数量改成小圆点。", en: "The number behind each group and sub-group name is now a small circle." },
    { k: "better", zh: "链接详情页卡片里多了「名称」一行，编辑按钮和上一个 / 下一个放在这一行右边；原来的大「打开链接」按钮去掉，改成网址后面的小按钮。", en: "The link page card has a Name row with Edit and Previous / Next on its right; the big Open link button is gone, replaced by a small one right behind the address." },
  ] },
  { v: "2026-12-03.26", title: { zh: "详情页可以翻上一个 / 下一个，筛选面板更整齐", en: "Previous / Next on detail pages, tidier filter panel" }, items: [
    { k: "new", zh: "客户 / 供应商、快捷链接、集成的详情页多了「上一个 / 下一个」（电脑在右上角，手机在底部），顺序和你进来时的列表一致；键盘 ← → 也可以。", en: "Client / vendor, quick link and integration pages have Previous / Next (top right on laptop, at the bottom on phone), in the order of the list you came from; the ← → keys work too." },
    { k: "better", zh: "从详情页退回列表时，会停在刚才那一行，不再跳回最开头。", en: "Going back from a detail page lands on the row you were just on instead of the top of the list." },
    { k: "fix", zh: "筛选面板第一行补上「筛选」标题和靠右的「清除筛选」，下面是分隔线，和 home-pantry 一致。", en: "The filter panel now starts with a Filters title and a right-aligned Clear filters, then a divider, like home-pantry." },
  ] },
  { v: "2026-12-03.25", title: { zh: "网页版保存只发一次请求", en: "Saving on the web version is now a single request" }, items: [
    { k: "better", zh: "保存或删除后，页面直接用刚保存的内容更新，不再把已加载的表重新读一遍；一次保存从十几个请求变成 1 个。", en: "After a save or delete the page updates from what was just saved instead of re-reading every loaded table: one request instead of a dozen or more." },
    { k: "better", zh: "删除时，删除记录和防止其他设备恢复的标记同时发送。", en: "On delete, the removal and the marker that stops other devices bringing it back are sent at the same time." },
  ] },
  { v: "2026-12-03.24", title: { zh: "网页版打开更快：按页面加载数据", en: "The web version opens faster: data loads per page" }, items: [
    { k: "better", zh: "网页版只加载当前页面用到的数据，其他页面第一次打开时才加载，不再一开始就把所有表都读进来。", en: "The web version loads only what the current page needs; other pages load their data the first time you open them." },
    { k: "better", zh: "需要的数据现在同时请求，不再一张一张排队等。", en: "The data it needs is now requested at the same time instead of one table after another." },
    { k: "fix", zh: "网页版的快捷链接默认分组（运维、人事、项目、知识库、AI 及小类）已补上，你自己建的分组排在它们后面。", en: "The default quick-link groups (DevOps, HR, Project, Wikis, AI and their sub-groups) are now on the web version; your own groups come after them." },
  ] },
  { v: "2026-12-03.23", title: { zh: "详情页的联系人显示地址和备注", en: "Contacts on the detail page show their address and notes" }, items: [
    { k: "better", zh: "客户 / 供应商详情页的联系人（包括租户联系人）下面会显示地址和备注，不用点开编辑才能看到。", en: "Contacts on the client / vendor page, tenant contacts included, now show their address and notes without opening Edit." },
  ] },
  { v: "2026-12-03.22", title: { zh: "顶部栏和页面内容在笔记本上对齐了", en: "The top bar and the page content now line up on a laptop" }, items: [
    { k: "better", zh: "顶部栏、二级菜单和正文用同一个内容宽度（最宽 1100px）并居中，宽屏上左右边线一致；顶部栏的背景和底线仍然铺满。", en: "The top bar, sub-menu and page body share one content width (up to 1100px), centered, so their left and right edges match on wide screens; the bar's background and line still span the full width." },
    { k: "better", zh: "手机上没有变化。", en: "Nothing changes on a phone." },
  ] },
  { v: "2026-12-03.21", title: { zh: "集成状态有了更全的默认值，没人用的状态可以删除", en: "A fuller set of default integration statuses; unused statuses can be deleted" }, items: [
    { k: "new", zh: "租户状态默认多了「需求确认」「测试中」「暂停」，按生命周期顺序排列：启动中 → 需求确认 → 开发中 → 测试中 → 已发布 → 已上线，「暂停」放最后。", en: "Tenant statuses now also include Requirements, Testing and On hold, in lifecycle order: Initiated → Requirements → Building → Testing → Released → Live, with On hold last." },
    { k: "new", zh: "没有映射在用的租户状态可以删除（打开它，「更多」里选「删除」）；在用的只能禁用。四个固定阶段只能改名。", en: "A tenant status no mapping uses can be deleted (open it, More › Delete); one in use can only be disabled. The four fixed stages can only be renamed." },
    { k: "better", zh: "原来的四个状态保持原样（包括你改过的名字），新增的三个只会添加一次。", en: "Your existing four statuses stay as they were, including any names you changed; the three new ones are added only once." },
  ] },
  { v: "2026-12-03.20", title: { zh: "快捷链接有了默认的大类 / 小类，没人用的分组可以删除", en: "Quick links get default groups and sub-groups; unused groups can be deleted" }, items: [
    { k: "new", zh: "默认小类：运维下有日志、CI/CD、监控告警、云与集群；人事下有人事系统、薪酬与股权、报销、福利；项目下有代码仓库、任务、看板。知识库和 AI 不分小类。", en: "Default sub-groups: DevOps has Logs, CI/CD, Monitoring and Cloud & clusters; HR has HR systems, Pay & equity, Expenses and Benefits; Project has Repos, Tasks and Dashboards. Wikis and AI stay flat." },
    { k: "new", zh: "没有链接、也没有小类的分组可以删除（打开分组，右上角「更多」里选「删除」）；还在使用的只能禁用。", en: "A group with no links and no sub-groups can be deleted (open it, More › Delete); one still in use can only be disabled." },
    { k: "better", zh: "默认小类只会在第一次添加；改名、禁用或删除它们之后不会被恢复。", en: "The default sub-groups are added only once; after you rename, disable or delete them they are not brought back." },
  ] },
  { v: "2026-12-03.19", title: { zh: "租户映射可以加租户联系人：来源方联系人和 Lessen 负责人", en: "Tenant mappings can have contacts: a source contact and a Lessen owner" }, items: [
    { k: "new", zh: "新建 / 编辑里，每条租户映射下面可以选填「添加来源方联系人」和「添加 Lessen 负责人」，用同一套联系人表单。", en: "Each tenant mapping can optionally get a source contact and a Lessen owner, using the same contact form." },
    { k: "new", zh: "客户 / 供应商详情页里，每条租户映射下面也能看到并添加这些联系人；确认页会一起列出。", en: "The detail page shows and adds them under each mapping too, and the Review page lists them." },
    { k: "better", zh: "租户联系人不再混进整个客户 / 供应商的联系人里；删掉映射时它的联系人一起删除。", en: "Tenant contacts no longer mix into the client / vendor's own contacts, and deleting a mapping deletes its contacts." },
    { k: "better", zh: "以前写在映射里的「来源租户联系人」自动变成联系人，不会丢；搜索也能按他们的名字和邮箱找到租户。", en: "The old source-tenant contact written on a mapping becomes a contact automatically, nothing is lost; search also finds a tenant by their name and email." },
  ] },
  { v: "2026-12-03.18", title: { zh: "新建客户 / 供应商改成 5 步：多了联系人，租户映射放到最后，再加确认页", en: "New client / vendor is now 5 steps: contacts added, tenant mapping last, plus a review page" }, items: [
    { k: "new", zh: "新增「联系人」一步：平台 / 客户 / 供应商一边、Lessen 一边，各自可以添加多位，用同一套表单（姓名、角色、邮箱、电话、地址、备注）。", en: "New Contacts step: the platform / client / vendor side and the Lessen side, any number of each, one shared form (name, role, email, phone, address, notes)." },
    { k: "new", zh: "新增「确认」页：每一步是一个可折叠的区块，默认展开第一个；展开下一个会折叠上一个并标「已核对」，也可以全部展开 / 折叠。", en: "New Review page: one foldable block per step, the first open; opening the next folds the previous and marks it Checked; Open all and Close all are there too." },
    { k: "better", zh: "去掉「直接映射成一个客户」的勾选，租户映射单独成为第 4 步，数量不限；详细信息里去掉了 Client Code 和 Client ID 两个输入框。", en: "Removed the “maps directly” tick: tenant mapping is its own step 4, any number; Client Code and Client ID are no longer asked on the Details step." },
    { k: "better", zh: "详细信息里「状态」旁加了说明：它表示这条记录是否在用，进度看「基本信息」里的阶段。", en: "Status on the Details step now says it means whether the record is in use; progress is the stage on the Basics step." },
  ] },
  { v: "2026-12-03.17", title: { zh: "常用入口分组可以有小类", en: "Quick-link groups can have sub-groups" }, items: [
    { k: "new", zh: "分组下面可以建小类（例如「开发」下面的 Dev 环境、Stage 环境），页面上按大类、小类分块显示。", en: "A group can hold sub-groups (for example Dev environment and Stage environment under Development); the page shows them in blocks under the group." },
    { k: "new", zh: "「管理分组」里每个大类有「新建小类」；批量导入的分组可以写成「大类 > 小类」。", en: "Manage groups has New sub-group on each group; Import accepts Group > Sub-group." },
    { k: "better", zh: "按大类筛选时，也会显示它小类里的链接。", en: "Filtering by a group also shows the links in its sub-groups." },
  ] },
  { v: "2026-12-03.16", title: { zh: "常用入口改成卡片行，可以写说明，并有详情页", en: "Quick links are row cards with a description and a detail page" }, items: [
    { k: "new", zh: "每个链接是一张卡片行，点开进入详情页，右上角有「编辑」，详情页里有「打开链接」。", en: "Each link is a row card; tap it for its detail page, with Edit in the top-right corner and an Open link button." },
    { k: "new", zh: "链接可以写「说明」，记录这个入口是做什么用的；搜索也会查说明。", en: "A link can have a description saying what the portal is used for; search looks at it too." },
    { k: "better", zh: "去掉了 ⋯ 菜单里的「编辑链接」，不再需要进入编辑模式。", en: "Removed Edit links from the ⋯ menu: no more edit mode." },
  ] },
  { v: "2026-12-03.15", title: { zh: "集成的「链接」页：搜索、按步骤和类型筛选、按时间排序", en: "Integration Links tab: search, filter by step and type, sort by time" }, items: [
    { k: "new", zh: "每个集成多了「链接」标签：汇总它所有的文档和链接（Jira 工单、Confluence 文档、客户 API、GitLab 仓库等），已上线之后也能继续添加。", en: "Each integration has a Links tab that gathers all its documents and links (Jira tickets, Confluence docs, client API, GitLab repos and more); you can keep adding after it is live." },
    { k: "new", zh: "可以搜索，按所属步骤、类型筛选，按创建时间（最新在前 / 最早在前）或名称排序；手机上「添加」是右下角的圆形「＋」。", en: "Search, filter by step and type, and sort by creation time (newest or oldest first) or name; on a phone Add is the round + button." },
    { k: "better", zh: "客户 / 供应商 / 平台详情页多了「集成链接」：显示最近的链接，并直达每个集成的链接页。", en: "Client / vendor / platform pages show Integration links: the latest ones, with a shortcut to each integration's Links tab." },
  ] },
  { v: "2026-12-03.14", title: { zh: "集成每一步可以记录干系人、需求、技术支持、文档、会议纪要和链接", en: "Each integration step can hold stakeholders, requirements, tech support, documents, meeting wrap-ups and links" }, items: [
    { k: "new", zh: "每个步骤下多了「内容」：干系人 / 联系人、需求、技术支持、文档、会议纪要、链接，每一步可以有不同的人和资料；当前步骤默认展开。", en: "Every step now has Items: stakeholders and contacts, requirements, tech support, documents, meeting wrap-ups and links, so each step can have its own people and material; the current step opens by default." },
    { k: "new", zh: "文档和链接可以标注类型（Jira 工单、Confluence 文档、客户 API、GitLab 仓库、其他），网址必须是 http 或 https。", en: "Documents and links can be typed (Jira ticket, Confluence doc, client API, GitLab repo, other); addresses must start with http or https." },
  ] },
  { v: "2026-12-03.13", title: { zh: "集成流程：每个集成走同样的八步生命周期", en: "Integration procedure: every integration runs the same eight-step lifecycle" }, items: [
    { k: "new", zh: "客户、供应商、平台和每个租户都可以「开始集成」：发现 → 需求 → 设计 → 开发 → 测试 → 发布 → 上线 → 持续支持，每一步有状态、起止日期和小结。", en: "Clients, vendors, platforms and each tenant can Start integration: Discovery → Requirements → Design → Build → Test → Release → Go-live → Support, each step with a state, dates and a summary." },
    { k: "new", zh: "已经在进行或已上线的集成可以直接从当前步骤开始，之前的步骤标成「此前已完成」，不用从头走一遍；还能写一段历史备注。", en: "An integration that is already under way or live starts at its current step, earlier steps are marked finished before this tool, and you can add a history note." },
    { k: "better", zh: "平台自身的集成用淡色背景和租户的集成区分；集成页有「流程」和「资料」两个标签。", en: "A platform's own integration has a tinted background to tell it from its tenants'; an integration page has Procedure and Profile tabs." },
  ] },
  { v: "2026-12-03.12", title: { zh: "客户 / 供应商列表有两种看法：按平台、按客户", en: "Clients / Vendors lists have two views: by platform and by client" }, items: [
    { k: "new", zh: "「按平台」：每个平台一张卡片，它的租户嵌套在卡片里（单租户一行，多租户多行）。", en: "By platform: one card per platform with its tenants nested inside (one row for single-tenant, several for multi-tenant)." },
    { k: "new", zh: "「按客户」：每个租户映射一张卡片，卡片上带平台标签；没有映射的客户 / 供应商仍显示为自己的卡片。", en: "By client: one card per tenant mapping with the platform as a tag; clients and vendors without mappings still show as their own card." },
    { k: "better", zh: "两种看法用筛选面板里的开关切换，客户和供应商页面都有，并记住你的选择；搜索也能搜到租户信息。", en: "Switch between them with the switch in the filter panel, on both Clients and Vendors; your choice is remembered and search also finds tenant details." },
  ] },
  { v: "2026-12-03.11", title: { zh: "新建客户 / 供应商改成分步向导，平台可以映射多个租户", en: "New client / vendor is now a step-by-step wizard; platforms can map many tenants" }, items: [
    { k: "new", zh: "新建和编辑都改成两步：第一步填类型、名称、简称、平台类型和平台状态；第二步填日期、联系邮箱、备注等。", en: "Create and edit are now two steps: type, name, short name, platform type and platform status first; dates, email and notes second." },
    { k: "new", zh: "选了平台类型后可以勾选「直接映射成 Lessen 的一个客户 / 供应商」：勾选时只有一条映射（来源租户 ID 必填）；不勾选时可以用「添加租户映射」添加任意多条。", en: "Once a platform type is chosen, tick “maps directly to ONE Lessen client / vendor”: then there is exactly one mapping (source tenant ID required); otherwise add as many tenant mappings as you need." },
    { k: "new", zh: "每条映射是一张行卡片：来源租户、联系人、Lessen 代码和 ID，以及它自己的状态（和平台状态是两套）；点击卡片就能编辑，详情页里也能看到并编辑。", en: "Each mapping is a row card: source tenant, contact, Lessen code and ID, and its own status (separate from the platform's). Click a card to edit it; the detail page shows them too." },
  ] },
  { v: "2026-12-03.10", title: { zh: "状态名称可以自己改（中文 + 英文）", en: "Status names can be edited (Chinese + English)" }, items: [
    { k: "new", zh: "集成 › 设置 › 状态名称：可以给四个集成阶段改名，也可以为租户映射新增自己的状态；名称可以重复。", en: "Integrations › Settings › Status names: rename the four integration stages and add your own statuses for tenant mappings; names may repeat." },
    { k: "better", zh: "状态只能禁用，不会被删除；每个状态对应一个基础阶段，颜色和统计保持一致。", en: "Statuses are disabled, never deleted; each one stands for a base stage so colours and counts stay consistent." },
  ] },
  { v: "2026-12-03.9", title: { zh: "打开表单时也能切换语言", en: "The language switch works while a form is open" }, items: [
    { k: "fix", zh: "新建 / 编辑页面打开时点语言开关原来没反应；现在整页立刻换成新语言，已经输入的内容不会丢。", en: "The language switch did nothing on create / edit pages; the page now switches right away and what you typed is kept." },
  ] },
  { v: "2026-12-03.8", title: { zh: "快捷链接分组：默认分组和分组管理", en: "Quick-link groups: default groups and a management page" }, items: [
    { k: "new", zh: "新增默认分组：运维、人事、项目、知识库、AI；新建链接时从列表里选择分组，原来手写的分组会自动转成正式分组。", en: "New default groups: DevOps, HR, Project, Wikis, AI. Pick a group from a list when adding a link; the group names you typed before were converted into real groups." },
    { k: "new", zh: "快捷链接页的「⋯」菜单里有「管理分组」：可以新建分组、改中英文名，并用复选框启用或禁用。", en: "The ⋯ menu on Quick links has Manage groups: add groups, edit the Chinese and English names, and enable or disable them with a checkbox." },
    { k: "better", zh: "已禁用的分组不会出现在新建链接的选项里，但只要还有链接在用，筛选里仍然能找到；分组只能禁用，不会被删除。", en: "A disabled group no longer shows up when adding links, but stays in the filter while links still use it; groups are disabled, never deleted." },
  ] },
  { v: "2026-12-03.7", title: { zh: "快捷链接可以搜索、按分组筛选和排序", en: "Quick links can be searched, filtered by group and sorted" }, items: [
    { k: "new", zh: "快捷链接页加了搜索框和「筛选」按钮：按分组筛选，按创建时间（最新在前 / 最早在前）或名称排序。", en: "The Quick links page has a search box and a Filters button: filter by group, sort by creation time (newest or oldest first) or by name." },
    { k: "better", zh: "手机上「添加链接」变成右下角的圆形「＋」。", en: "On a phone, Add link is the round + button at the bottom-right." },
  ] },
  { v: "2026-12-03.6", title: { zh: "集成概览卡片全部显示；发布日志的视图改成开关", en: "Overview tiles all visible; Release notes view is now a switch" }, items: [
    { k: "better", zh: "手机上客户 / 供应商顶部的统计小卡片不再需要左右滑动，全部排在两行里。", en: "On a phone the statistics tiles on Clients / Vendors no longer scroll sideways; they all fit in two rows." },
    { k: "better", zh: "发布日志里「按天 / 逐条」改成和语言切换一样的开关，不再挤在一起。", en: "\"By day / Just lines\" in Release notes is now a switch like the language one, no longer cramped." },
  ] },
  { v: "2026-12-03.5", title: { zh: "详情页和表单页统一的「返回」，未保存提醒更完整", en: "One Back button for detail and form pages; fuller unsaved-changes warning" }, items: [
    { k: "better", zh: "客户和供应商详情页的「返回」改成和表单页一样的按钮，放在标题左边；手机上只显示「‹」，更省地方。", en: "The Back link on client and vendor pages is now the same button as on forms, left of the title; on a phone it shows just ‹ to save space." },
    { k: "fix", zh: "表单里有未保存的修改时，点顶部菜单或底部标签也会先问一声，不会悄悄丢掉输入。", en: "With unsaved changes in a form, tapping the top menu or the bottom tabs now asks first instead of silently dropping what you typed." },
  ] },
  { v: "2026-12-03.4", title: { zh: "新建、编辑改成整页；发布日志可搜索和筛选", en: "Create and edit are full pages; Release notes can be searched and filtered" }, items: [
    { k: "better", zh: "新建和编辑不再弹窗，而是整页：顶部「返回」，内容分成几块，手机上「取消 / 保存」固定在底部标签栏上方，电脑上表单更宽。", en: "Create and edit open as full pages instead of pop-ups: a Back button on top, content in sections, and on a phone Cancel / Save stay above the bottom tabs; wider forms on a laptop." },
    { k: "new", zh: "有未保存的修改时，返回或取消会先问一声；刷新页面不会留下半个表单。", en: "Going back with unsaved changes asks first, and refreshing never leaves a half-filled form behind." },
    { k: "new", zh: "发布日志加了搜索框、类型和时间筛选，可按天分组查看，也可逐条查看。", en: "Release notes got a search box, type and time filters, and two views: grouped by day or just lines." },
  ] },
  { v: "2026-12-03.3", title: { zh: "手机列表更整洁：一个「筛选」按钮、右下角「＋」", en: "Tidier phone lists: one Filters button and a round + button" }, items: [
    { k: "better", zh: "客户、供应商和保险库的所有筛选合并成「搜索框 + 筛选」一行，点开才展开选项，不再把列表挤到屏幕下方；电脑上仍然直接铺开。", en: "Clients, Vendors and Vaults now share one search + Filters row; the options open on demand instead of pushing the list down, and stay inline on a laptop." },
    { k: "better", zh: "手机上「新建」变成右下角的圆形「＋」；统计数字收成一行，可以左右滑动。", en: "On a phone, New is a round + button at the bottom-right, and the statistics scroll sideways in one row." },
    { k: "better", zh: "保险库的锁移进「我的」菜单，在那里查看状态或立刻上锁，顶部更清爽。", en: "The vault lock moved into the Me menu, where you see its state or lock it right away, leaving the top bar cleaner." },
  ] },
  { v: "2026-12-03.2", title: { zh: "新增「我的」菜单、语言开关和版本号", en: "New Me menu, language switch and version number" }, items: [
    { k: "new", zh: "右上角多了「我的」：个人资料（账号、邮箱、登录记录）、设置（暂时空白）、发布日志和退出登录。", en: "A Me menu in the top-right: Profile (account, email, sign-in log), Settings (blank for now), Release notes and Sign out." },
    { k: "better", zh: "语言切换改成一个开关，放在「我的」左边。", en: "The language choice is now a switch, placed to the left of Me." },
    { k: "new", zh: "标题旁显示当前版本号；每次更新会在发布日志里写明改了什么。", en: "The current version is shown beside the title; every update is described in the Release notes." },
  ] },
  { v: "2026-12-03.1", title: { zh: "新导航：今日、快捷链接、集成（客户 / 供应商 / 保险库 / 设置）", en: "New navigation: Today, Quick Links, Integrations (Clients / Vendors / Vaults / Settings)" }, items: [
    { k: "new", zh: "客户和供应商有了集成阶段（启动中 / 开发中 / 已发布 / 已上线）和平台类型（单租户 / 多租户），列表顶部有统计卡片和时间筛选。", en: "Clients and vendors have an integration stage and a platform type, with a statistics card and time filter on top of each list." },
    { k: "new", zh: "保险库页面集中显示所有客户和供应商的凭据，可搜索、筛选，并可一键显示或隐藏密文。", en: "The Vaults page lists every credential of every client and vendor, with search, filters and a show/hide secrets button." },
    { k: "better", zh: "手机用底部标签栏，电脑用顶部菜单；客户和供应商不再删除，只能下线。", en: "Phones get a bottom tab bar, laptops a top menu; clients and vendors are deactivated, never deleted." },
  ] },
  // ── Earlier versions, rebuilt from the git history (all 2026-12-02) ──
  { v: "2026-12-02.4", title: { zh: "网页版上线（GitHub Pages）", en: "Web version published (GitHub Pages)" }, items: [
    { k: "new", zh: "网页版可以直接在手机上打开；连接信息只保存公开的项目地址，数据库脚本和密钥不会上传。", en: "The web version opens on your phone; only the public project address is stored, database scripts and keys are never uploaded." },
    { k: "better", zh: "补充了说明文档：独立的云端项目、数据库脚本已执行，以及网页的发布方式。", en: "Docs now explain the dedicated cloud project, that the database script has been applied, and how the web page is published." },
  ] },
  { v: "2026-12-02.3", title: { zh: "云端模式：两步验证登录和双向同步", en: "Cloud mode: two-step sign-in and two-way sync" }, items: [
    { k: "new", zh: "网页版需要邮箱密码加验证器（两步验证）登录，通过之后才会显示任何数据。", en: "The web version requires email, password and an authenticator code before any data is shown." },
    { k: "new", zh: "本机和云端的客户、供应商、凭据（已加密）、链接和开发记录可以双向同步，以最新修改为准，删除也会同步。", en: "Clients, vendors, credentials (encrypted), links and development traces sync both ways between this computer and the cloud; the newest change wins and deletions carry over." },
    { k: "better", zh: "个人测试账号和数据库连接始终只留在本机，不会同步。", en: "Personal test accounts and DB connections always stay on this computer and are never synced." },
  ] },
  { v: "2026-12-02.2", title: { zh: "开发记录和「内部系统」类型", en: "Development trace and the Internal system type" }, items: [
    { k: "new", zh: "每个客户或供应商可以记录相关的 Jira 工单、服务、代码仓库、负责人、开发人员和文档，状态分为计划中、进行中、已完成。", en: "Each client or vendor can list its Jira tickets, services, repositories, owners, developers and documents, with a Planned / In progress / Done status." },
    { k: "new", zh: "新增「内部 / 管理后台」类型，内部系统也能像客户一样管理。", en: "A new Internal / admin portal type lets internal systems be managed like clients." },
  ] },
  { v: "2026-12-02.1", title: { zh: "第一版：客户 / 供应商、凭据保险库、今日页和个人账号", en: "First version: clients / vendors, credential vault, Today page and personal accounts" }, items: [
    { k: "new", zh: "客户和供应商档案：联系人、环境和登录地址；密码、密钥等在浏览器里加密后才保存，用口令解锁。", en: "Client and vendor profiles with contacts, environments and login URLs; passwords and keys are encrypted in the browser before saving and unlocked with a passphrase." },
    { k: "new", zh: "今日页：搜索客户和链接、今日报告链接、按使用频率排序的快捷链接和常用客户。", en: "A Today page: search clients and links, a link to today's report, and quick links and frequent clients ranked by use." },
    { k: "new", zh: "个人测试账号和数据库连接页（仅本机，密文加密）；中英文切换，手机和电脑都能用。", en: "A page for personal test accounts and DB connections (this computer only, encrypted); English / Chinese switch, works on phone and laptop." },
  ] },
];
