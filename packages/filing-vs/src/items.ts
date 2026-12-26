// The values to type on the Valais return, from the Valais engine (@taxpresso/rules-vs): every line
// its cantonal result (`icc`) gives, in the return's one column. The annexes first, whose totals carry
// to the return: annexe 1 (610, 720), annexe 2 (the home, to 1110), annexe 3 (1210, 1800, 3200),
// annexe 4 (1720, 3600, 3800) and annexe 5, a part per person (310, 1910 and 1920). Then page 2's
// income with its totals 140, 800 and 1600, page 3's deductions with 2300, 2400 and 2600, and page
// 4's wealth, only when there is wealth or a debt to declare. In whole francs, deductions and debts as
// positive amounts, totals with their sign. The two deductions the tax office works out itself after
// 2600 (LF art. 32 al. 3 let. b and d) and the federal tax are typed nowhere: the return has no line
// for them (vs-2025-form-personnes-physiques p. 3). Pure: it computes nothing but the sums the form
// prints. The copy panel (@taxpresso/filing-ge, buildCopyPanel) places the values on the form map
// (./form-map.ts).
import {
  COLUMN_LABELS,
  PART_LABELS,
  weakestStatus,
  type CopyLabels,
  type FormItem,
} from '@taxpresso/filing-ge';
import type { FactStatus, Owner } from '@taxpresso/ledger';
import type { Line } from '@taxpresso/rules-ch';
import { INCOME, OFFICE, type Item, type VsTaxResult } from '@taxpresso/rules-vs';
import { VS_FORM_KEYS } from './form-map.js';

/** How the Valais return names the people and its columns (vs-2025-form-personnes-physiques p. 2 to 4). */
export const VS_COPY_LABELS: CopyLabels = {
  columns: {
    ...COLUMN_LABELS,
    icc_ifd: {
      label: 'Montant',
      gloss: {
        en: 'amount, one column for the cantonal, communal and federal tax',
        fr: 'montant, une seule colonne pour l’impôt cantonal, communal et fédéral',
        de: 'Betrag, eine Spalte für Kantons-, Gemeinde- und Bundessteuer',
        it: 'importo, un’unica colonna per le imposte cantonale, comunale e federale',
      },
    },
    amount: {
      label: 'Montant',
      gloss: { en: 'amount', fr: 'montant', de: 'Betrag', it: 'importo' },
    },
    wealth: {
      label: 'Valeur fiscale au 31 décembre',
      gloss: {
        en: 'tax value on 31 December',
        fr: 'valeur fiscale au 31 décembre',
        de: 'Steuerwert am 31. Dezember',
        it: 'valore fiscale al 31 dicembre',
      },
    },
  },
  parts: {
    ...PART_LABELS,
    A: {
      label: 'Contribuable 1',
      gloss: { en: 'person 1', fr: 'personne 1', de: 'Person 1', it: 'persona 1' },
    },
    B: {
      label: 'Contribuable 2',
      gloss: { en: 'person 2', fr: 'personne 2', de: 'Person 2', it: 'persona 2' },
    },
    children: {
      label: 'Enfants',
      gloss: { en: 'children', fr: 'enfants', de: 'Kinder', it: 'figli' },
    },
  },
};

/** Not final while a value needs the user's OK, or rests on an estimate or a part only. */
function statusOf(l: Line): FactStatus {
  if (l.needsOk) return 'extracted';
  if (l.estimates?.length || l.incomplete) return 'estimate';
  return 'computed';
}

/** What a business's loss or a home (its upkeep) can take below zero: its sign is typed. */
const SIGNED = new Set(['100', '100a', '1110']);

const WEALTH = { column: 'wealth' } as const;

/** Lines added up into one value, typed without its sign unless `signed`. */
function sum(
  code: string,
  person: Owner,
  lines: readonly Line[],
  { signed, column }: { signed?: boolean; column?: 'wealth' } = {},
): FormItem {
  const facts = [...new Set(lines.flatMap((l) => l.facts ?? []))];
  const amount = lines.reduce((s, l) => s + l.amount, 0);
  return {
    code,
    person,
    ...(column ? { column } : {}),
    amount: signed ? amount : Math.abs(amount),
    status: weakestStatus(lines.map(statusOf)),
    source: {
      ...(facts.length ? { facts } : {}),
      rule: [...new Set(lines.flatMap((l) => l.sources))].join('; '),
    },
  };
}

const PEOPLE = ['p1', 'p2'] as const;
/** The code of a person on page 2: contribuable 2's carry an "a". */
const at = (code: string, person: (typeof PEOPLE)[number]) => (person === 'p2' ? `${code}a` : code);

/** Every value the Valais engine gives for the return, as form items, in the form's order. */
export function valaisFormItems(r: VsTaxResult): FormItem[] {
  const icc = r.icc;
  if (!icc) return [];
  const K = VS_FORM_KEYS;
  const out: FormItem[] = [];
  const lines = (code: string) => icc.items.filter((i) => i.code === code);
  const assets = (code: string) => icc.wealth.items.filter((i) => i.code === code);
  /** A total on an annex, when there is anything to add up. */
  const carry = (
    key: string,
    person: Owner,
    from: readonly Line[],
    o: Parameters<typeof sum>[3] = {},
  ) => {
    if (from.length) out.push(sum(key, person, from, o));
  };

  // Annexe 1: each person's pensions and daily allowances.
  for (const p of PEOPLE) carry(`A1-${at('610', p)}`, p, lines(at('610', p)));
  for (const p of PEOPLE) carry(`A1-${at('720', p)}`, p, lines(at('720', p)));

  // Annexe 2: the home its owners live in, its rental value less its upkeep, flat or listed.
  const home = r.home?.icc;
  if (home?.rental) {
    carry(K.rental, 'household', [home.rental]);
    if (home.upkeep) {
      carry(home.used === 'actual' ? K.upkeepActual : K.upkeepFlat, 'household', [home.upkeep]);
    }
  }
  carry(K.propertyNet, 'household', lines('1110'), { signed: true });

  // Annexe 3: the accounts and securities; annexe 4: the debts.
  carry(K.securitiesValue, 'household', assets('3200'), WEALTH);
  carry(K.securitiesIncome, 'household', lines('1210'));
  carry(K.securitiesCosts, 'household', lines('1800'));
  carry(K.privateDebts, 'household', assets('3800'), WEALTH);
  carry(K.privateInterest, 'household', lines('1720'));
  carry(K.businessDebts, 'household', assets('3600'), WEALTH);

  // Annexe 5: each person's net salaries, and their costs with the total carried to 1910 or 1920.
  for (const p of PEOPLE) {
    carry(`A5-${at('310', p)}`, p, lines(at('310', p)));
    const costs = icc.professional.filter((i) => i.person === p);
    for (const i of costs) out.push(sum(i.code, p, [i]));
    carry(p === 'p1' ? 'A5-1910' : 'A5-1920', p, costs);
  }

  // Page 2 and page 3, a code at a time, with the totals the form prints.
  const byCode = new Map<string, Item[]>();
  for (const i of icc.items) {
    if (OFFICE.has(i.code)) continue;
    const id = `${i.code}|${i.person}`;
    byCode.set(id, [...(byCode.get(id) ?? []), i]);
  }
  for (const same of byCode.values()) {
    const { code, person } = same[0]!;
    out.push(sum(code, person, same, { signed: SIGNED.has(code) }));
  }
  for (const p of PEOPLE) {
    const own = icc.items.filter((i) => i.person === p && INCOME.has(i.code));
    const business = ['100', '110', '120'].map((c) => at(c, p));
    carry(
      at('140', p),
      p,
      own.filter((i) => business.includes(i.code)),
      { signed: true },
    );
    carry(at('800', p), p, own, { signed: true });
  }
  const total = (code: string, l: Line, wealth = false) =>
    out.push(sum(code, 'household', [l], { signed: true, ...(wealth ? WEALTH : {}) }));
  total('1600', icc.grossIncome);
  total('2300', { ...icc.totalDeductions, amount: Math.abs(icc.totalDeductions.amount) });
  total('2400', icc.netIncome);
  total('2600', icc.netTaxableIncome);

  // Page 4, only when there is something to declare.
  const w = icc.wealth;
  const declared = w.items.filter((i) => i.code !== '3900');
  if (declared.length) {
    for (const i of w.items) out.push(sum(i.code, 'household', [i], WEALTH));
    total('3500', w.grossWealth, true);
    const debts = w.items.filter((i) => ['3600', '3800', '3900'].includes(i.code));
    carry('4000', 'household', debts, WEALTH);
    total('4100', w.taxableWealth, true);
  }
  return out;
}

/** The line a ledger value goes to on the return (the final check's titles). */
const LINE_OF_KEY: Record<string, string | { p1: string; p2: string }> = {
  'salary.base': { p1: '310', p2: '310a' },
  'salary.gross': { p1: '310', p2: '310a' },
  'salary.net': { p1: '310', p2: '310a' },
  'salary.social_contributions': { p1: '310', p2: '310a' },
  'salary.lpp_ordinary': { p1: '310', p2: '310a' },
  'salary.lpp_buyin': { p1: '310', p2: '310a' },
  'pillar3a.paid': { p1: '2210', p2: '2220' },
  'lpp.buyin': '2100',
  'replacement.amount': { p1: '720', p2: '720a' },
  'pension.amount': { p1: '610', p2: '610a' },
  'health.premiums': '2560',
  'health.subsidy': '2560',
  'avs.contributions_year': { p1: '120', p2: '120a' },
  'avs.contributions_earlier': { p1: '120', p2: '120a' },
  'avs.family_allowances': { p1: '220', p2: '220a' },
  'debt.interest': '1720',
  'debt.balance': '3800',
  'property.rental_value': VS_FORM_KEYS.rental,
  'property.tax_value': '2920',
  'property.upkeep': VS_FORM_KEYS.upkeepActual,
  'childcare.costs': '2512',
  'medical.costs': '2565a',
  'donation.amount': '2570a',
};

export function valaisLineOf(key: string, person: string): string | undefined {
  const line = LINE_OF_KEY[key];
  return typeof line === 'object' ? line[person === 'p2' ? 'p2' : 'p1'] : line;
}
