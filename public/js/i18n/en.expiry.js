// Expiry dates and reminders (portals, DB connections, credentials).
export const enExpiry = {
  "exp.section": "Expiry", "exp.rotate": "Renew every", "exp.rotateNone": "Not fixed", "exp.days": "{n} days",
  "exp.rotateHint": "How often it has to be renewed. Renewed then moves the date on by itself; with no date, counting starts today.",
  "exp.remind": "Warn ahead", "exp.remindDefault": "Default ({n} days)", "exp.remindN": "{n} days before", "exp.remind0": "On the day",
  "exp.renew": "Renewed", "exp.renewed": "Next expiry: {date}", "exp.every": "renewed every {n} days",
  "rem.today": "expires today", "rem.more": "+{n} more", "rem.credential": "Credential", "rem.quick_link": "Portal", "rem.vault_item": "DB connection", "rem.host": "Machine",
  "rem.ignore": "Ignore", "rem.ignoreName": "Ignore {name} (stays quiet until its date changes)", "rem.restore": "Restore", "rem.restoreName": "Remind me about {name} again",
  "rem.ignored": "Ignored ({n})", "rem.ignoredToast": "Ignored. It reminds again if the date changes.", "rem.restoredToast": "Reminding again",
  "rem.allIgnored": "Nothing else needs you: the rest is ignored.",
  "notify.title": "Workdesk: {n} expiring soon", "pref.notify": "Notify me on this device", "pref.notifyHint": "One notification a day listing what is due, while Workdesk is open in this browser.",
  "pref.notifyDenied": "This browser blocks notifications for Workdesk. Allow them in the site settings (the lock icon by the address), then tick again.", "pref.notifyUnsupported": "This browser cannot show notifications. Use the calendar file instead.",
  "pref.ics": "Add to my calendar (.ics)", "pref.icsHint": "Import it into Outlook, Google or Apple Calendar: the reminders then come even when Workdesk is closed. Import again after changing dates (events are updated, not doubled). The file holds names and dates only, never passwords.",
  "pref.icsNone": "Nothing has a future expiry date yet.", "pref.icsDone": "{n} dates downloaded", "cal.summary": "Expires: {name} ({kind})", "cal.alarm": "{name} expires soon",
  "pref.expiry": "Expiry reminders", "pref.window": "Warn by default", "pref.windowHint": "For this employer. Each portal, DB connection or credential can set its own.",
};
