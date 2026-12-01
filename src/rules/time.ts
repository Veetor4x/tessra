// Times for server-written text (proof pack, Jira comments): the acting user's local time
// with its zone, plus UTC. Pure, unit-tested. e.g. "2026-12-01 12:40 WAT (11:40 UTC)".

/** Common zones whose short name is missing from standard data (it gives "GMT+1" etc.). */
const ABBR: Record<string, string> = {
  'West Africa Time': 'WAT',
  'West Africa Standard Time': 'WAT',
  'Central Africa Time': 'CAT',
  'East Africa Time': 'EAT',
  'India Standard Time': 'IST',
  'Japan Standard Time': 'JST',
};

const validZone = (tz: string | null | undefined): tz is string => {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

function parts(d: Date, timeZone: string) {
  const get = (opts: Intl.DateTimeFormatOptions) =>
    Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, ...opts }).formatToParts(d).map((p) => [p.type, p.value]));
  const p = get({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' });
  const long = get({ timeZoneName: 'long' }).timeZoneName ?? '';
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, zone: ABBR[long] ?? p.timeZoneName };
}

/** "2026-12-01 12:40 WAT (11:40 UTC)"; just "2026-12-01 11:40 UTC" when the zone is unknown or UTC. */
export function localWithUtc(iso: string | null | undefined, timeZone?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const utc = parts(d, 'UTC');
  if (!validZone(timeZone)) return `${utc.date} ${utc.time} UTC`;
  const local = parts(d, timeZone);
  if (local.date === utc.date && local.time === utc.time) return `${utc.date} ${utc.time} UTC`;
  const utcPart = local.date === utc.date ? `${utc.time} UTC` : `${utc.date} ${utc.time} UTC`;
  return `${local.date} ${local.time} ${local.zone} (${utcPart})`;
}

/** Time only, for short lines: "12:40 WAT (11:40 UTC)". */
export function localTimeWithUtc(iso: string | null | undefined, timeZone?: string | null): string {
  return localWithUtc(iso, timeZone).replace(/^\d{4}-\d{2}-\d{2} /, '');
}
