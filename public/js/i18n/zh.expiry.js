// 到期日与提醒（门户、DB 连接、凭证）。
export const zhExpiry = {
  "exp.section": "到期", "exp.rotate": "续期周期", "exp.rotateNone": "不固定", "exp.days": "{n} 天",
  "exp.rotateHint": "多久需要续一次。点「已续期」会自动顺延到期日；不填到期日时从今天开始算。",
  "exp.remind": "提前提醒", "exp.remindDefault": "默认（{n} 天）", "exp.remindN": "提前 {n} 天", "exp.remind0": "当天",
  "exp.renew": "已续期", "exp.renewed": "下次到期：{date}", "exp.every": "每 {n} 天续期",
  "rem.today": "今天到期", "rem.more": "还有 {n} 项", "rem.credential": "凭证", "rem.quick_link": "门户", "rem.vault_item": "DB 连接", "rem.host": "主机",
  "rem.ignore": "忽略", "rem.ignoreName": "忽略「{name}」（到期日改了才会再提醒）", "rem.restore": "恢复", "rem.restoreName": "恢复提醒「{name}」",
  "rem.ignored": "已忽略（{n}）", "rem.ignoredToast": "已忽略。到期日改了会再提醒。", "rem.restoredToast": "已恢复提醒",
  "rem.allIgnored": "没有别的要处理了，剩下的都已忽略。",
  "notify.title": "Workdesk：{n} 项即将到期", "pref.notify": "在这台设备上通知我", "pref.notifyHint": "这个浏览器开着 Workdesk 时，每天一条系统通知，列出需要处理的项目。",
  "pref.notifyDenied": "浏览器禁止了 Workdesk 的通知。请在网站设置里允许（地址栏左边的锁形图标），再勾选一次。", "pref.notifyUnsupported": "这个浏览器不能显示通知，请改用日历文件。",
  "pref.ics": "加入我的日历（.ics）", "pref.icsHint": "导入 Outlook、Google 或 Apple 日历后，即使没打开 Workdesk 也会按时提醒。改了日期后再导入一次即可（会更新，不会重复）。文件里只有名称和日期，没有密码。",
  "pref.icsNone": "还没有设置了未来到期日的项目。", "pref.icsDone": "已下载 {n} 个到期日", "cal.summary": "到期：{name}（{kind}）", "cal.alarm": "{name} 即将到期",
  "pref.expiry": "到期提醒", "pref.window": "默认提前提醒", "pref.windowHint": "对当前雇主生效。每个门户、DB 连接或凭证也可以单独设置。",
};
