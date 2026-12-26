// Amounts arrive as integer centimes (SPEC.md C3); the page only formats them, never computes.

const NB = String.fromCharCode(0xa0);

/** The one way the dashboard writes money, in every language: "CHF 7’258.50". */
function write(centimes: number, cents: boolean): string {
  const abs = Math.abs(centimes);
  const whole = String((abs - (abs % 100)) / 100).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
  const rest = cents ? `.${String(abs % 100).padStart(2, '0')}` : '';
  return `CHF${NB}${centimes < 0 ? '−' : ''}${whole}${rest}`;
}

/** Exactly, with centimes only when there are some: "CHF 7’258", "CHF 6’127.40". */
export const chf = (centimes: number): string => write(centimes, centimes % 100 !== 0);

/** Exactly, always with centimes: for a column of amounts, so that the figures line up. */
export const chfColumn = (centimes: number): string => write(centimes, true);

/** To the nearest franc: "CHF 8’944". */
export const francs = (centimes: number): string =>
  // "+ 0" turns a rounded -0 into 0.
  write(Math.round(centimes / 100) * 100 + 0, false);

/** To the nearest franc without the currency, for a table that names it: "8’944". */
export const amount = (centimes: number): string => francs(centimes).slice(`CHF${NB}`.length);

/** Francs that arrive as francs (the official PDF's figures): "CHF 6’286". */
export const wholeFrancs = (n: number): string => write(n * 100, false);

/** To the nearest CHF 10, as savings are said ("about CHF 1’820"). */
export const aboutFrancs = (centimes: number): string => francs(Math.round(centimes / 1000) * 1000);

/** To the nearest CHF 100, as a rough tax is said ("about CHF 8’900"). */
export const roughFrancs = (centimes: number): string =>
  francs(Math.round(centimes / 10_000) * 10_000);

/** "95000", "95'000", "CHF 95 000", "95k" -> whole francs; empty -> null; not a number -> undefined. */
export function parseFrancs(text: string): number | null | undefined {
  const s = text
    .trim()
    .toLowerCase()
    .replace(/[’'\s,\u00a0\u202f]/g, '')
    .replace(/^chf/, '')
    .replace(/\.[-–]$/, '');
  if (s === '') return null;
  const k = s.endsWith('k');
  const n = Number(k ? s.slice(0, -1) : s);
  return Number.isFinite(n) && n >= 0 ? Math.round(k ? n * 1000 : n) : undefined;
}
