// Pure: is a page title too long for the phone header? (CJK characters are about twice as wide as Latin ones.)
export const TITLE_MAX = 18;
export const titleWidth = (s) => [...String(s ?? "")].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 2 : 1), 0);
export const titleIsLong = (s) => titleWidth(s) > TITLE_MAX;
