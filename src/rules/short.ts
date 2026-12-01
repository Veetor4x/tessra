// One short line (~45 chars) per reason, for the card only (pure, unit-tested).
// The full sentences stay in the check, the proof pack and Rovo answers.

export const SHORT_MAX = 48;

const cut = (s: string) => (s.length > SHORT_MAX ? `${s.slice(0, SHORT_MAX - 1)}…` : s);
/** "Poland (PL)" → "poland"; "PL" → "pl" */
const place = (s: string) => s.replace(/\s*\([A-Z]{2}\)/, '').toLowerCase();

const RULES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Sent from (\S+), which looks like/, (m) => `look-alike domain: ${m[1]}`],
  [/^Sent from (\S+), not/, (m) => `unusual sender: ${m[1]}`],
  [/^Replies go to (\S+), not/, (m) => `replies go to ${m[1]}`],
  [/^The new IBAN is not valid/, () => 'iban check digits are wrong'],
  [/^The new bank is in (.+?), but .+ is based in (.+?)(?: \(past banks|\.$)/, (m) => {
    const code = m[2].match(/\(([A-Z]{2})\)/)?.[1]?.toLowerCase() ?? place(m[2]);
    return `new bank in ${place(m[1])} · supplier in ${code}`;
  }],
  [/^Asks for secrecy: (.+)\.$/, (m) => `secrecy: ${m[1]}`],
  [/^Uses pressure words: (.+)\.$/, (m) => `pressure: ${m[1]}`],
  [/^Arrived (.+?) the (.+?) payment\.$/, (m) => `${m[1]} the ${m[2]} payment`],
  [/^Arrived (.+?) the next payment\.$/, (m) => `${m[1]} the next payment`],
  [/phone or email on file changed (today|\d+ day\(s\) ago)/, (m) => `contact details changed ${m[1].replace('(s)', 's')}`],
  [/^The request gives a different phone number/, () => 'new phone number in the request'],
  [/^Bank details already changed (\d+) day\(s\) ago/, (m) => `bank already changed ${m[1]} days ago`],
  [/has used the same bank since (\d{4})/, (m) => `same bank since ${m[1]}`],
  [/^New bank account(?: ending (\w+))?\./, (m) => (m[1] ? `new account •••• ${m[1]}` : 'new bank account')],
  [/^Couldn't match this request to a known supplier/, () => 'unknown supplier'],
  [/is frozen after a scam attempt/, () => 'supplier frozen after a scam'],
];

export function shortReason(reason: string): string {
  for (const [re, fmt] of RULES) {
    const m = reason.match(re);
    if (m) return cut(fmt(m));
  }
  return cut(reason.replace(/\.$/, '').toLowerCase());
}
