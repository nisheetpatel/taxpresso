// When the tax return is due, canton by canton, from the canton's own documents
// (docs/sources/<canton>). Three kinds: a day the canton gives every year or for this very year; a
// day its documents only give for an earlier year (`of`); no day, because the canton prints it on
// the return. The words are the app's (extension/src/return-due.ts).
import type { SupportedCanton } from './keys/canton.js';

type Day = readonly [month: number, day: number];

interface Rule {
  /** The day, in the year after the tax year. None: it is printed on the return. */
  day?: Day;
  /** The self-employed's own, where the canton gives them longer. */
  selfEmployed?: Day;
  /** The only tax year the document gives the day for; none when it holds every year. */
  of?: number;
  /** Someone who arrived from abroad finds theirs in the letter that asks for the return. */
  arrivalOnLetter?: true;
  /** Manifest id and page (SPEC.md 7b). */
  source: string;
}

export const FILING_DEADLINES: Readonly<Record<SupportedCanton, Rule>> = {
  GE: { day: [3, 31], source: 'ge-na-other-demander-delai' },
  VD: { day: [3, 15], of: 2025, source: 'vd-2025-delais-directive p. 1' },
  ZH: { day: [3, 31], source: 'zh-na-efiling-zstb-132-1' },
  BE: {
    day: [3, 15],
    selfEmployed: [5, 15],
    arrivalOnLetter: true,
    source: 'be-2025-wegleitung-np-de p. 15',
  },
  AG: {
    day: [3, 31],
    selfEmployed: [6, 30],
    source: 'ag-na-efiling-steuererklaerung-einreichen',
  },
  ZG: { day: [4, 30], of: 2025, source: 'zg-2025-guide-wegleitung p. 9' },
  BS: { day: [3, 31], of: 2026, source: 'bs-2026-guide-wegleitung-b p. 6' },
  BL: { source: 'bl-2026-guide-informationen-neuerungen p. 2' },
  SG: { source: 'sg-2025-guide-wegleitung p. 8' },
  LU: { source: 'lu-2025-guide-informationen-steuererklaerung p. 1' },
  FR: { day: [3, 31], of: 2025, source: 'fr-2025-guide-instructions-generales p. 7' },
  TI: { day: [4, 30], of: 2025, source: 'ti-2025-press-release-declaration' },
  // "Jusqu'à la fin du mois de février qui suit l'année fiscale": a day later in a leap year.
  JU: { day: [2, 28], source: 'ju-2026-law-li p. 83 (art. 154 al. 1)' },
  NE: { source: 'ne-2026-guide-depart-deces-pp p. 2' },
  // "jusqu'au 31 mars de l'année suivant la période fiscale": every year's.
  VS: { day: [3, 31], source: 'vs-2025-guide-declaration p. 8' },
  // As a rule 30 days after the office asks for the return: no document gives a day of the year.
  SO: { source: 'so-2026-law-vollzugsverordnung § 52 (p. 14)' },
  // "bis am 30. April des auf die Steuerperiode folgenden Kalenderjahres": every year's.
  TG: { day: [4, 30], source: 'tg-na-stp-155-1-steuererklaerung (3.2)' },
};

export interface FilingDeadline {
  /**
   * `day`: the canton gives it. `last_known`: its documents give the day of an earlier year only.
   * `printed`: on the return, or the letter that asks for it.
   */
  kind: 'day' | 'last_known' | 'printed';
  /** YYYY-MM-DD, the year after the tax year; none when it is printed. */
  date?: string;
  /** For `last_known`: the tax year whose day it is. */
  of?: number;
  source: string;
}

/** When the return of `taxYear` is due in this canton. */
export function filingDeadline(
  canton: SupportedCanton,
  taxYear: number,
  person: { selfEmployed?: boolean; arrival?: boolean } = {},
): FilingDeadline {
  const rule = FILING_DEADLINES[canton];
  const day = (person.selfEmployed ? rule.selfEmployed : undefined) ?? rule.day;
  if (!day || (person.arrival && rule.arrivalOnLetter)) {
    return { kind: 'printed', source: rule.source };
  }
  const [m, d] = day.map((n) => String(n).padStart(2, '0'));
  const date = `${taxYear + 1}-${m}-${d}`;
  return rule.of === undefined || rule.of === taxYear
    ? { kind: 'day', date, source: rule.source }
    : { kind: 'last_known', date, of: rule.of, source: rule.source };
}
