// From the ledger to Thurgau's household input. The reading every canton shares is packages/
// rules-ch's (core/from-ledger.ts, cantonInputFromFacts); Thurgau gives it its commune (by its federal
// number), its lines, and what only Thurgau asks (./canton.ts, ThurgauCantonal): each child's age and
// training and the childcare paid for it, who counts a shared child, each adult's church, and whether
// the AHV age is reached. Accounts, securities and the other movable wealth come from the caller,
// already read.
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
import type { ThurgauCantonal } from './canton.js';
import type { Confession } from './communes.js';
import { CHILD_BANDS, communeOfAnswer, CONFESSIONS, SHARED_CARE } from './keys.js';
import { isTgTaxYear } from './params.js';

// The return asks for the wealth by kind: say they are together.
export const NOTE_VALUABLES: Text = t(
  'Cash, precious metals and vehicles you described are taken together as other assets (Übrige Vermögenswerte): the return also has lines for cash and gold and for vehicles.',
  'Les espèces, métaux précieux et véhicules que vous avez décrits sont pris ensemble comme autres éléments de fortune (Übrige Vermögenswerte) : la déclaration a aussi des lignes pour l’argent liquide et l’or et pour les véhicules.',
  'Bargeld, Edelmetalle und Fahrzeuge, die du beschrieben hast, sind zusammen als übrige Vermögenswerte erfasst: Die Steuererklärung hat auch Zeilen für Bargeld und Gold und für Fahrzeuge.',
  'Contanti, metalli preziosi e veicoli che hai descritto sono raccolti insieme come altri beni (Übrige Vermögenswerte): la dichiarazione ha anche righe per contanti e oro e per i veicoli.',
);

export type ThurgauLedgerInput = CantonLedgerInput<ThurgauCantonal>;

/** The answer when it is one of the values the key takes. */
const oneOf = <T extends string>(values: readonly T[], x: unknown): T | undefined =>
  values.find((v) => v === x);

/** Thurgau's reading of the ledger: its communes and lines, and its own answers. */
export const THURGAU_READING: CantonLedgerReading<ThurgauCantonal> = {
  isTaxYear: isTgTaxYear,
  commune: (answer, year) => communeOfAnswer(year, answer),
  // No Ziffer: the 2026 guide and forms aren't in docs/sources/tg (its NOTES.md, Gaps).
  alimonyLines: {
    received: t(
      'Unterhaltsbeiträge',
      'Unterhaltsbeiträge',
      'Unterhaltsbeiträge',
      'Unterhaltsbeiträge',
    ),
    paid: t(
      'bezahlte Unterhaltsbeiträge',
      'bezahlte Unterhaltsbeiträge',
      'bezahlte Unterhaltsbeiträge',
      'bezahlte Unterhaltsbeiträge',
    ),
  },
  unemploymentApart: true,
  cantonal({ input, answer, amount }) {
    const out: ThurgauCantonal = {};
    const children = input.children ?? [];
    if (children.length) {
      const each = children.map((_, i) => {
        const who = `child${i + 1}` as const;
        const band = oneOf(CHILD_BANDS, answer('tg.child_band', who));
        // Childcare counts up to the month of the 14th birthday (StP 34 Nr. 24).
        const age = answer('profile.child_age', who);
        return {
          ...(band ? { band } : {}),
          ...(typeof age === 'number' ? { under14: age <= 14 } : {}),
        };
      });
      if (each.some((c) => Object.keys(c).length)) out.children = each;
    }
    // The childcare paid for each child (the limit is per child).
    if (children.length > 1) {
      const care = children.map((_, i): Amount | undefined => {
        const a = amount('tg.child_care', `child${i + 1}`);
        return a && a.value > 0 ? a : undefined;
      });
      if (care.some(Boolean)) out.childcare = care;
    }
    if (input.childSupport === 'none') {
      const care = oneOf(SHARED_CARE, answer('tg.shared_children'));
      if (care) out.sharedCare = care;
    }
    // The church tax only for a member (opt-in), and only once everyone answered; until then the
    // engine says it is not in the calculation. Each person's age for the deduction, when asked.
    const church: { p1?: Confession; p2?: Confession } = {};
    const old: { p1?: boolean; p2?: boolean } = {};
    let answered = true;
    for (const p of input.people) {
      const confession = oneOf(CONFESSIONS, answer('tg.church', p.id));
      if (confession) church[p.id] = confession;
      else answered = false;
      const o = answer('tg.old_age', p.id);
      if (typeof o === 'boolean') old[p.id] = o;
    }
    if (answered) out.church = church;
    if (Object.keys(old).length) out.old = old;
    return out;
  },
};

export function thurgauInputFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  wealth: MovableWealth = {},
): ThurgauLedgerInput {
  return cantonInputFromFacts(taxYear, facts, documents, THURGAU_READING, wealth);
}
