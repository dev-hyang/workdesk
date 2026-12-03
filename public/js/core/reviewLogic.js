// Review step of the wizard: which sections are open and which are checked (pure; the state is { open: [i], checked: [i] }).
const add = (list, i) => (list.includes(i) ? list : [...list, i]);

/** Click on a section header. Opening another one while exactly one was open closes it and marks it checked. */
export function toggleSection(r, i) {
  if (r.open.includes(i)) return { ...r, open: r.open.filter((x) => x !== i) };
  const checked = r.open.length === 1 ? add(r.checked, r.open[0]) : r.checked;
  return { open: [i], checked };
}

/** "This is right": mark checked, close it and open the next one (the last one just closes). */
export function finishSection(r, i, count) {
  const open = i + 1 < count ? [i + 1] : [];
  return { open, checked: add(r.checked, i) };
}

export const openAll = (r, count) => ({ ...r, open: Array.from({ length: count }, (_, i) => i) });
export const closeAll = (r) => ({ ...r, open: [] });
export const allChecked = (r, count) => r.checked.length >= count;
