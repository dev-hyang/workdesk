// 登录方式：方式、第三方账号、额外验证、新增的凭证类型。门户表单和集成凭证表单共用。
export const zhLogin = {
  "login.section": "登录", "pref.mostUsed": "「最常用」显示的条数", "pref.mostUsedHint": "门户网址页和今日页的「最常用」最多显示几个（只统计你点开过的链接，较早的使用次数会随时间淡出，所以不会越积越多）。只保存在这台设备上。", "login.method": "登录方式", "login.idp": "登录提供方", "login.idpOther": "提供方名称", "secret.group": "加密的详细信息", "login.mfaNone": "没有额外验证",
  "lm.password": "用户名 + 密码", "lm.social": "用 Google / Apple 等账号登录", "lm.sso": "公司 SSO（Okta、Entra…）", "lm.email": "邮箱链接 / 一次性验证码",
  "lm.passkey": "Passkey 通行密钥", "lm.token": "访问令牌", "lm.none": "不需要账号",
  "idp.google": "Google", "idp.apple": "Apple", "idp.microsoft": "Microsoft", "idp.facebook": "Facebook", "idp.github": "GitHub", "idp.linkedin": "LinkedIn",
  "idp.okta": "Okta", "idp.entra": "Microsoft Entra ID", "idp.onelogin": "OneLogin", "idp.other": "其他…",
  "f.account": "账号 / 邮箱", "mfa.title": "额外验证", "mfa.hint": "勾选输入密码之后网站还会要求的验证，只显示你勾选的那些。",
  "mfa.totp": "验证器 App", "mfa.sms": "短信验证码", "mfa.email": "邮箱验证码", "mfa.push": "推送确认", "mfa.key": "安全密钥",
  "mfa.note": "哪个 App / 设备", "mfa.notePh": "例如：手机上的 Okta Verify",
  "mfa.advTotp": "同时保存验证器的设置密钥（高级）", "mfa.advTotpWarn": "把设置密钥和密码放在一起，保险库一旦被打开，第二重验证就形同虚设。不确定就不要勾选。",
  "s.phone": "接收验证码的手机号", "s.recovery_codes": "恢复码（一行一个）", "s.totp_secret": "验证器设置密钥",
  "s.private_key": "私钥", "s.passphrase": "私钥口令", "s.signing_secret": "签名密钥",
  "ckind.sso": "SSO 登录", "ckind.sftp": "SFTP", "ckind.webhook": "Webhook", "ckind.cert": "证书",
};
