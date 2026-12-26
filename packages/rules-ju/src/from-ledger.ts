// From the ledger to Jura's household input. The reading every canton shares is packages/rules-ch's
// (core/from-ledger.ts, cantonInputFromFacts); Jura gives it its commune (by its federal number,
// which the canton's tables give), its form's lines, and what only Jura asks (./canton.ts,
// JuraCantonal): each person's work rate, whether a parent keeps house alone with their children,
// whether children who live elsewhere visit, each child's age band and the childcare paid for each
// child, each adult's church and the former commune where its Catholic rate still differs.
// Accounts, securities and the other movable wealth come from the caller, already read.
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
import type { JuraCantonal } from './canton.js';
import { communeOfAnswer, CONFESSIONS, partOfAnswer, type ChildAge } from './keys.js';
import { isJuTaxYear } from './params.js';
import type { ChildInput, Confession } from './types.js';

const NB = ' ';

/** Cash, precious metals and vehicles described together, as other assets (the shared reading). */
export const NOTE_VALUABLES: Text = t(
  'Cash, precious metals and vehicles you described are taken together on line 780 (Autres éléments de fortune); the return also has 760 for vehicles, at their price less 45 % a year: the taxable wealth is the same.',
  `Les espèces, métaux précieux et véhicules décrits sont pris ensemble au code 780 (Autres éléments de fortune)${NB}; la déclaration a aussi 760 pour les véhicules, à leur prix moins 45${NB}% par an${NB}: la fortune imposable est la même.`,
  'Bargeld, Edelmetalle und Fahrzeuge, die du beschrieben hast, werden zusammen unter Code 780 (Autres éléments de fortune) erfasst; die Steuererklärung hat auch 760 für Fahrzeuge, zum Preis minus 45 % pro Jahr: Das steuerbare Vermögen ist dasselbe.',
  'Contanti, metalli preziosi e veicoli che hai descritto sono raccolti insieme al codice 780 (Autres éléments de fortune); la dichiarazione ha anche 760 per i veicoli, al prezzo meno il 45 % l’anno: la sostanza imponibile è la stessa.',
);

export type JuraLedgerInput = CantonLedgerInput<JuraCantonal>;

const isConfession = (v: unknown): v is Confession =>
  typeof v === 'string' && (CONFESSIONS as readonly string[]).includes(v);

/** A child's age band as answered, as the engine reads it. */
const AGE: Record<ChildAge, { age: ChildInput['age']; under14: boolean }> = {
  under14: { age: 'child', under14: true },
  minor: { age: 'child', under14: false },
  young: { age: 'young', under14: false },
  adult: { age: 'adult', under14: false },
};

/** Jura's reading of the ledger: its communes and lines, and its own answers. */
export const JURA_READING: CantonLedgerReading<JuraCantonal> = {
  isTaxYear: isJuTaxYear,
  commune: (answer, year) => communeOfAnswer(year, answer),
  alimonyLines: {
    received: t('250', '250', '250', '250'),
    paid: t('540', '540', '540', '540'),
  },
  cantonal({ taxYear, input, answer, amount }) {
    const out: JuraCantonal = {};
    const couple = input.civilStatus === 'married';
    // Each person's work rate: the general costs are in proportion to it.
    const workRate: NonNullable<JuraCantonal['workRate']> = {};
    for (const p of input.people) {
      const rate = answer('ju.work_rate', p.id);
      if (typeof rate === 'number' && rate > 0) workRate[p.id] = rate;
    }
    if (Object.keys(workRate).length) out.workRate = workRate;
    const children = input.children ?? [];
    // A parent who isn't married: alone with the children, or with another adult; without children at
    // home, whether they visit.
    if (!couple) {
      const alone = answer('ju.alone');
      if (children.length && typeof alone === 'boolean') out.aloneWithChildren = alone;
      const visits = answer('ju.visiting_children');
      if (!children.length && typeof visits === 'boolean') out.visitingChildren = visits;
    }
    if (children.length) {
      // Each child's age band, in their order.
      const each = children.map((_, i) => {
        const a = answer('ju.child_age', `child${i + 1}`);
        return typeof a === 'string' && a in AGE ? AGE[a as ChildAge] : {};
      });
      if (each.some((c) => Object.keys(c).length)) out.children = each;
      // The childcare paid for each child (the limit is per child), once asked.
      if (children.length > 1) {
        const care = children.map((_, i): Amount | undefined => {
          const a = amount('ju.child_care', `child${i + 1}`);
          return a && a.value > 0 ? a : undefined;
        });
        if (care.some(Boolean)) out.childcare = care;
      }
    }
    // The church tax: each adult's church, only once every adult answered; until then the engine
    // says the church tax is not in the calculation. The former commune where the Catholic rate still
    // differs.
    const church: { p1?: Confession; p2?: Confession; parish?: string } = {};
    let answered = true;
    for (const p of input.people) {
      const c = answer('ju.church', p.id);
      if (isConfession(c)) church[p.id] = c;
      else answered = false;
    }
    if (answered) {
      const member = [church.p1, church.p2].find((c) => c && c !== 'none');
      if (member === 'catholic' && typeof input.commune === 'number') {
        const part = partOfAnswer(taxYear, answer('ju.commune_part'), input.commune);
        if (part) church.parish = part;
      }
      out.church = church;
    }
    return out;
  },
};

export function juraInputFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  wealth: MovableWealth = {},
): JuraLedgerInput {
  return cantonInputFromFacts(taxYear, facts, documents, JURA_READING, wealth);
}
