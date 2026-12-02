// Bulk-add quick links from pasted text. One link per line:  Title | URL | Group | tags
// Group and tags are optional; tags are comma separated (currently "vpn" is the one with a badge). Lines starting with # are ignored.

export const KNOWN_TAGS = ["vpn"];

/** -> { items: [{ title, url, group_name, tags }], errors: [lineNumber] } */
export function parseLinks(text) {
  const items = [], errors = [];
  String(text ?? "").split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const [title, url, group, tags] = line.split(/\s*\|\s*|\t/).map((s) => s.trim());
    let ok = !!title && /^https?:\/\/\S+$/i.test(url || "");
    if (ok) { try { new URL(url); } catch { ok = false; } }
    if (!ok) { errors.push(i + 1); return; }
    items.push({
      title, url, group_name: group || null,
      tags: (tags || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
    });
  });
  return { items, errors };
}
