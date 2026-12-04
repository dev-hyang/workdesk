// 2026-12-03: party.email and party.address are gone (people carry their own email / address on the Contacts step).
// Older databases: anything typed there is kept by appending it to the party's notes, then the two columns are dropped. Safe on every start
// (nothing to do once the columns are gone). Rows whose notes changed get a new updated_at so sync sends them.

/** notes + "Email: …" / "Address: …" (only the parts that are filled in). Pure: exported for tests. */
export function notesWithContact(notes, email, address) {
  const extra = [email && `Email: ${email}`, address && `Address: ${address}`].filter(Boolean).join("\n");
  return [notes, extra].filter((x) => x && String(x).trim()).join("\n\n");
}

/** Returns how many parties had something moved into their notes. */
export function dropPartyEmailAddress(db) {
  const cols = db.prepare("PRAGMA table_info(party)").all().map((c) => c.name);
  const drop = ["email", "address"].filter((c) => cols.includes(c));
  if (!drop.length) return 0;
  const rows = cols.includes("email") && cols.includes("address")
    ? db.prepare("SELECT id, notes, email, address FROM party WHERE COALESCE(email, '') <> '' OR COALESCE(address, '') <> ''").all() : [];
  const upd = db.prepare("UPDATE party SET notes = ?, updated_at = datetime('now') WHERE id = ?");
  db.exec("BEGIN");
  try {
    for (const r of rows) upd.run(notesWithContact(r.notes, r.email, r.address), r.id);
    for (const c of drop) db.exec(`ALTER TABLE party DROP COLUMN ${c}`);
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); throw e; }
  return rows.length;
}
