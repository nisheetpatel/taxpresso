// From the ledger to Neuchâtel's household input. The reading every canton shares is packages/rules-ch's
// (core/from-ledger.ts, cantonInputFromFacts); Neuchâtel gives it its commune (by its federal
// number, which the canton's table gives), its form's lines, and what only Neuchâtel asks
// (./canton.ts, NeuchatelCantonal): each child's age band and the childcare paid for each child.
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
import type { NeuchatelCantonal } from './canton.js';
import { CHILD_AGES, communeOfAnswer } from './keys.js';
import { isNeTaxYear } from './params.js';
import type { ChildBand } from './types.js';

const NB = '\u00a0';

/** Cash, precious metals and vehicles described together, as other assets (the shared reading). */
export const NOTE_VALUABLES: Text = t(
  'Cash, precious metals and vehicles you described are taken together on line 5.4 (Autres éléments de fortune); the return also has 3.2 for cash and gold and 5.3 for vehicles, rounded down to whole CHF 1,000.',
  `Les espèces, métaux précieux et véhicules décrits sont pris ensemble au chiffre 5.4 (Autres éléments de fortune)${NB}; la déclaration a aussi 3.2 pour le numéraire et l’or et 5.3 pour les véhicules, arrondis au millier de francs inférieur.`,
  'Bargeld, Edelmetalle und Fahrzeuge, die du beschrieben hast, werden zusammen unter Ziffer 5.4 (Autres éléments de fortune) erfasst; die Steuererklärung hat auch 3.2 für Bargeld und Gold und 5.3 für Fahrzeuge, auf ganze CHF 1,000 abgerundet.',
  'Contanti, metalli preziosi e veicoli che hai descritto sono raccolti insieme alla cifra 5.4 (Autres éléments de fortune); la dichiarazione ha anche 3.2 per contanti e oro e 5.3 per i veicoli, arrotondati ai CHF 1,000 inferiori.',
);

export type NeuchatelLedgerInput = CantonLedgerInput<NeuchatelCantonal>;

const isBand = (v: unknown): v is ChildBand =>
  typeof v === 'string' && (CHILD_AGES as readonly string[]).includes(v);

/** Neuchâtel's reading of the ledger: its communes and lines, and its own answers. */
export const NEUCHATEL_READING: CantonLedgerReading<NeuchatelCantonal> = {
  isTaxYear: isNeTaxYear,
  commune: (answer, year) => communeOfAnswer(year, answer),
  alimonyLines: {
    received: t('2.5', '2.5', '2.5', '2.5'),
    paid: t('6.10', '6.10', '6.10', '6.10'),
  },
  unemploymentApart: true,
  // 1.41: unemployment, the allowances for military and civil service and for maternity; 1.42: the
  // daily allowances of sickness, accident and disability insurance (guide p. 18).
  unemploymentKinds: ['unemployment', 'apg_service', 'maternity_paternity'],
  cantonal({ input, answer, amount }) {
    const out: NeuchatelCantonal = {};
    const children = input.children ?? [];
    if (children.length) {
      // Each child's age band, in their order.
      const each = children.map((_, i) => {
        const a = answer('ne.child_age', `child${i + 1}`);
        return isBand(a) ? { band: a } : {};
      });
      if (each.some((c) => 'band' in c)) out.children = each;
      // The childcare paid for each child (the limit is per child), once asked.
      if (children.length > 1) {
        const care = children.map((_, i): Amount | undefined => {
          const a = amount('ne.child_care', `child${i + 1}`);
          return a && a.value > 0 ? a : undefined;
        });
        if (care.some(Boolean)) out.childcare = care;
      }
    }
    return out;
  },
};

export function neuchatelInputFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  wealth: MovableWealth = {},
): NeuchatelLedgerInput {
  return cantonInputFromFacts(taxYear, facts, documents, NEUCHATEL_READING, wealth);
}
