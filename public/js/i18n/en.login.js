// How you sign in: methods, providers, extra verification, the new credential kinds. Used by the portal form and the integration credential form.
export const enLogin = {
  "login.section": "Sign-in", "pref.mostUsed": "Links shown in Most used", "pref.mostUsedHint": "How many of your most-opened portals appear in Most used (Portals page and Today). Only links you have opened count, and older use fades over time, so the list does not keep growing. Saved on this device.", "login.method": "How you sign in", "login.idp": "Provider", "login.idpOther": "Provider name", "secret.group": "Encrypted details", "login.mfaNone": "No extra verification",
  "lm.password": "Username & password", "lm.social": "Sign in with Google / Apple / …", "lm.sso": "Company SSO (Okta, Entra…)", "lm.email": "Email link / one-time code",
  "lm.passkey": "Passkey", "lm.token": "Access token", "lm.none": "No account needed",
  "idp.google": "Google", "idp.apple": "Apple", "idp.microsoft": "Microsoft", "idp.facebook": "Facebook", "idp.github": "GitHub", "idp.linkedin": "LinkedIn",
  "idp.okta": "Okta", "idp.entra": "Microsoft Entra ID", "idp.onelogin": "OneLogin", "idp.other": "Other…",
  "f.account": "Account / email", "mfa.title": "Extra verification", "mfa.hint": "Tick what the site asks for after the password. Only what you tick is shown below.",
  "mfa.totp": "Authenticator app", "mfa.sms": "SMS code", "mfa.email": "Email code", "mfa.push": "Push approval", "mfa.key": "Security key",
  "mfa.note": "Which app / device", "mfa.notePh": "e.g. Okta Verify on my phone",
  "mfa.advTotp": "Also keep the authenticator setup key (advanced)", "mfa.advTotpWarn": "Keeping the setup key next to the password defeats the second factor if the vault is ever opened. Leave off unless you accept that.",
  "s.phone": "Phone number for the code", "s.recovery_codes": "Recovery codes (one per line)", "s.totp_secret": "Authenticator setup key",
  "s.private_key": "Private key", "s.passphrase": "Key passphrase", "s.signing_secret": "Signing secret",
  "ckind.sso": "SSO login", "ckind.sftp": "SFTP", "ckind.webhook": "Webhook", "ckind.cert": "Certificate",
};
