// Pure: archived portals (quick_link.archived_on = the day it was retired). They leave the list, Today, search, stats and
// expiry reminders, but stay stored so they can be looked up or restored. null / "" = in use.
import { localDate } from "./expiry.js";

export const isArchived = (l) => !!l?.archived_on;
/** Portals still in use (what every list, count and reminder works from). */
export const inUse = (links) => (links || []).filter((l) => !isArchived(l));
export const archivedOf = (links) => (links || []).filter(isArchived);

/** The row to save when archiving (today, local calendar) or restoring (null). */
export const archiveBody = (l, archive, now = new Date()) => ({ ...l, archived_on: archive ? localDate(now) : null });

/** In-use portals of one group (and its sub-groups when `subIds` lists them): what "archive the whole group" would touch. */
export const groupLinksInUse = (links, groupId, subIds = []) => inUse(links).filter((l) => l.group_id === groupId || subIds.includes(l.group_id));
