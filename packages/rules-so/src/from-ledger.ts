// From the ledger to Solothurn's household input. The reading every canton shares is
// packages/rules-ch's (core/from-ledger.ts, cantonInputFromFacts); Solothurn gives it its commune (by
// its federal number), its return's lines, and what only Solothurn asks (./canton.ts,
// SolothurnCantonal): each adult's and child's church; each child's age band; who mainly bears a
// shared child's upkeep; the childcare paid for each child; and whether a widowed person's spouse
// died in one of the two years before. Accounts, securities and the other movable wealth come from
// the caller, already read.
import type { Fact, VaultDocument } from '@taxpresso/ledger';
import {
  cantonInputFromFacts,
  type Amount,
  type CantonLedgerInput,
  type CantonLedgerReading,
  type MovableWealth,
  type Text,
  text as t,
} from '@taxpresso/rules-ch';
import type { SolothurnCantonal } from './canton.js';
import type { Confession } from './communes.js';
import { CHILD_AGES, communeOfAnswer, CONFESSIONS } from './keys.js';
import { isSoTaxYear } from './params.js';
import type { ChildAge } from './types.js';

const NB = '\u00a0';

/** Cash, precious metals and vehicles described together, as other assets (the shared reading). */
export const NOTE_VALUABLES: Text = t(
  'Cash, precious metals and vehicles you described are taken together as other assets (Übrige bewegliche Aktiven): the taxable wealth is the same wherever the return asks for them.',
  `Les espèces, métaux précieux et véhicules décrits sont pris ensemble comme autres éléments de fortune (Übrige bewegliche Aktiven)${NB}: la fortune imposable est la même, où que la déclaration les demande.`,
  'Bargeld, Edelmetalle und Fahrzeuge, die du beschrieben hast, werden zusammen als übrige bewegliche Aktiven genommen: Das steuerbare Vermögen ist dasselbe, wo immer die Steuererklärung danach fragt.',
  'Contanti, metalli preziosi e veicoli che hai descritto sono presi insieme come altri elementi della sostanza (Übrige bewegliche Aktiven): la sostanza imponibile è la stessa, ovunque la dichiarazione li chieda.',
);

export type SolothurnLedgerInput = CantonLedgerInput<SolothurnCantonal>;

const oneOf = <T extends string>(all: readonly T[], v: unknown): T | undefined =>
  all.find((x) => x === v);

/** Solothurn's reading of the ledger: its communes and lines, and its own answers. */
export const SOLOTHURN_READING: CantonLedgerReading<SolothurnCantonal> = {
  isTaxYear: isSoTaxYear,
  commune: (answer, year) => communeOfAnswer(year, answer),
  alimonyLines: {
    received: t(
      'Unterhaltsbeiträge (income)',
      'Unterhaltsbeiträge (revenus)',
      'Unterhaltsbeiträge (Einkünfte)',
      'Unterhaltsbeiträge (redditi)',
    ),
    paid: t(
      'Unterhaltsbeiträge (deductions)',
      'Unterhaltsbeiträge (déductions)',
      'Unterhaltsbeiträge (Abzüge)',
      'Unterhaltsbeiträge (deduzioni)',
    ),
  },
  // Unemployment benefits have their own line; the other daily allowances theirs.
  unemploymentApart: true,
  cantonal({ input, answer, amount }) {
    const out: SolothurnCantonal = {};
    const children = input.children ?? [];
    if (children.length) {
      const ages = children.map((_, i): ChildAge | undefined =>
        oneOf(CHILD_AGES, answer('so.child_age', `child${i + 1}`)),
      );
      if (ages.some(Boolean)) out.childAges = ages;
    }
    // The childcare paid for each child (the limit is per child), once asked.
    if (children.length > 1) {
      const care = children.map((_, i): Amount | undefined => {
        const a = amount('so.child_care', `child${i + 1}`);
        return a && a.value > 0 ? a : undefined;
      });
      if (care.some(Boolean)) out.childcare = care;
    }
    // Shared custody: who mainly bears the children's upkeep.
    if (input.childSupport !== undefined) {
      const main = answer('so.main_upkeep');
      if (typeof main === 'boolean') out.mainUpkeep = main;
    }
    if (input.civilStatus === 'widowed') {
      const recent = answer('so.widowed_recent');
      if (typeof recent === 'boolean') out.recentlyWidowed = recent;
    }
    // The church tax: each adult's church, and each child's, only once every adult answered; until
    // then the engine says the church tax is not in the calculation, and the church of a child under
    // 16 not answered stops it (fail closed).
    const church: { p1?: Confession; p2?: Confession; children?: (Confession | undefined)[] } = {};
    let answered = true;
    for (const p of input.people) {
      const c = oneOf(CONFESSIONS, answer('so.church', p.id));
      if (c) church[p.id] = c;
      else answered = false;
    }
    if (answered) {
      if (children.length) {
        church.children = children.map((_, i) =>
          oneOf(CONFESSIONS, answer('so.child_church', `child${i + 1}`)),
        );
      }
      out.church = church;
    }
    return out;
  },
};

export function solothurnInputFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  wealth: MovableWealth = {},
): SolothurnLedgerInput {
  return cantonInputFromFacts(taxYear, facts, documents, SOLOTHURN_READING, wealth);
}
