// From the ledger to Valais's household input. The reading every canton shares is packages/rules-ch's
// (core/from-ledger.ts, cantonInputFromFacts); Valais gives it its commune (by its federal number),
// its form's lines, and what only Valais asks (./canton.ts, ValaisCantonal). Accounts, securities and
// the other movable wealth come from the caller, already read.
import type { Fact, VaultDocument } from '@taxpresso/ledger';
import {
  cantonInputFromFacts,
  text as t,
  type Amount,
  type CantonLedgerInput,
  type CantonLedgerReading,
  type CapitalInput,
  type MovableWealth,
  type Text,
} from '@taxpresso/rules-ch';
import type { ValaisCantonal } from './canton.js';
import { communeOfAnswer, CONFESSIONS, LIVING, type ChildAge, type Living } from './keys.js';
import { isVsTaxYear } from './params.js';
import type { ChildBand, Confession } from './types.js';

const NB = '\u00a0';

/** Cash, precious metals and vehicles described together, as other assets (the shared reading). */
export const NOTE_VALUABLES: Text = t(
  'Cash, precious metals and vehicles you described are taken together under code 3300 (Autre fortune), as on the return. The guide values vehicles, art and jewellery at 80 % of their insurance value: check the value you gave.',
  `Les espèces, métaux précieux et véhicules décrits sont pris ensemble au code 3300 (Autre fortune), comme dans la déclaration. Le guide estime les véhicules, objets d’art et bijoux à 80${NB}% de leur valeur d’assurance${NB}: vérifiez la valeur indiquée.`,
  'Bargeld, Edelmetalle und Fahrzeuge, die du beschrieben hast, stehen zusammen unter Code 3300 (Autre fortune), wie in der Steuererklärung. Die Wegleitung bewertet Fahrzeuge, Kunst und Schmuck zu 80 % ihres Versicherungswerts: Prüfe den angegebenen Wert.',
  'Contanti, metalli preziosi e veicoli che hai descritto stanno insieme al codice 3300 (Autre fortune), come nella dichiarazione. La guida valuta veicoli, opere d’arte e gioielli all’80 % del loro valore assicurato: controlla il valore indicato.',
);

export type ValaisLedgerInput = CantonLedgerInput<ValaisCantonal>;

/** A child's age as answered, as the engine reads it. */
const AGE: Record<ChildAge, { band: ChildBand; under14: boolean }> = {
  under6: { band: 'under6', under14: true },
  from6: { band: 'from6', under14: true },
  from14: { band: 'from6', under14: false },
  from16: { band: 'from16', under14: false },
};

const isConfession = (v: unknown): v is Confession =>
  (CONFESSIONS as readonly unknown[]).includes(v);
const isLiving = (v: unknown): v is Living => (LIVING as readonly unknown[]).includes(v);

/** Valais's reading of the ledger: its communes and lines, and its own answers. */
export const VALAIS_READING: CantonLedgerReading<ValaisCantonal> = {
  isTaxYear: isVsTaxYear,
  commune: (answer, year) => communeOfAnswer(year, answer),
  alimonyLines: {
    received: t('1410', '1410', '1410', '1410'),
    paid: t('2531', '2531', '2531', '2531'),
  },
  // Unemployment benefits have their own line (320), the daily allowances theirs (720).
  unemploymentApart: true,
  cantonal({ input, answer, amount }) {
    const out: ValaisCantonal = {};
    const living = answer('vs.living');
    if (input.civilStatus !== 'married' && isLiving(living)) out.living = living;
    // Each adult's church, asked where the commune levies a church tax.
    const church: NonNullable<ValaisCantonal['church']> = {};
    for (const { id } of input.people) {
      const c = answer('vs.church', id);
      if (isConfession(c)) church[id] = c;
    }
    if (Object.keys(church).length) out.church = church;
    const children = input.children ?? [];
    if (children.length) {
      const each = children.map((_, i) => {
        const a = answer('vs.child_age', `child${i + 1}`);
        return typeof a === 'string' && a in AGE ? AGE[a as ChildAge] : {};
      });
      if (each.some((c) => Object.keys(c).length)) out.children = each;
      // The childcare paid for each child (the limit is per child), once asked.
      if (children.length > 1) {
        const care = children.map((_, i): Amount | undefined => {
          const a = amount('vs.child_care', `child${i + 1}`);
          return a && a.value > 0 ? a : undefined;
        });
        if (care.some(Boolean)) out.childcare = care;
      }
      if (answer('vs.own_childcare') === true) out.ownChildcare = true;
    }
    const referenceAge: NonNullable<ValaisCantonal['referenceAge']> = {};
    for (const { id } of input.people) {
      const reached = answer('vs.avs_age', id);
      if (typeof reached === 'boolean') referenceAge[id] = reached;
    }
    if (Object.keys(referenceAge).length) out.referenceAge = referenceAge;
    return out;
  },
  // A lump sum's rate goes by the age and sex of the person who received it (./capital.ts).
  annuitant({ input, answer }) {
    const out: NonNullable<CapitalInput['annuitant']> = {};
    for (const { id } of input.people) {
      const age = answer('vs.capital_age', id);
      const column = answer('vs.capital_column', id);
      if (typeof age === 'number' || column === 'men' || column === 'women')
        out[id] = {
          ...(typeof age === 'number' ? { age } : {}),
          ...(column === 'men' || column === 'women' ? { column } : {}),
        };
    }
    return out;
  },
};

export function valaisInputFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  wealth: MovableWealth = {},
): ValaisLedgerInput {
  return cantonInputFromFacts(taxYear, facts, documents, VALAIS_READING, wealth);
}
