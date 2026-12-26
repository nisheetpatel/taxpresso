// Valais behind the canton interface (packages/rules-ch, canton.ts; docs/design/cantons.md, section
// 2): the household input becomes Valais's engine input, and computeReturn gives exactly what the
// engine gives (the cantonal and communal tax, and the federal tax the authority derives from the
// same return, ./ifd.ts). The extension reads it through its canton registry. A fact that changes
// the tax and that Valais's engine does not read is refused, never dropped (fail closed). Left aside
// because they change neither tax: the withholding tax credit shown next to the tax, and the facts
// only Geneva's rules use (a person's or a child's age band, Geneva's meal rule, the commune of
// work).
import type { DocumentKind } from '@taxpresso/ledger';
import {
  ATTESTATION_FIELDS_2026,
  BUSINESS_DOCUMENT_FIELDS_2026,
  businessReturn,
  CAPITAL_FIELDS_2026,
  DOCUMENT_FIELDS_WEALTH_2026,
  homeFields,
  homeReturn,
  lumpSumReturn,
  partYearReturn,
  SALARY_CERTIFICATE_FIELDS_2026,
  type Amount,
  type CantonRules,
  type Commune,
  type DocumentRule,
  type EnginePerson,
  type HouseholdInput,
  type PersonInput as HouseholdPerson,
} from '@taxpresso/rules-ch';
import { VsInputError } from './assess.js';
import { VS_BUSINESS } from './business.js';
import { VS_LUMP_SUM } from './capital.js';
import { communesFor, slugOf } from './communes.js';
import { computeReturn } from './compute.js';
import { VS_HOME } from './home.js';
import { vsKeys } from './keys.js';
import { VS_TAX_YEARS, vsParamsFor, type VsTaxYear } from './params.js';
import { VS_PART_YEAR } from './part-year.js';
import type { ChildInput, MovableOwner, PersonInput, VsEngineInput, VsTaxResult } from './types.js';

/** What only Valais asks for. */
export interface ValaisCantonal extends Pick<VsEngineInput, 'living' | 'ownChildcare' | 'church'> {
  /**
   * For each child, in the order of `children`: the age band of the child deduction (2510) and
   * whether under 14 (childcare, 2512), when answered.
   */
  children?: readonly { band?: ChildInput['band']; under14?: boolean }[];
  /**
   * Childcare paid, by child, in the order of `children` (2512: the limit is per child): replaces
   * childcare given for the household as a whole.
   */
  childcare?: readonly (Amount | undefined)[];
  /** Each person who receives an AVS or AI pension: has reached the AVS reference age. */
  referenceAge?: Partial<Record<EnginePerson, boolean>>;
}

function refuse(what: string): never {
  throw new VsInputError(`${what}: Valais's engine does not read it, so the tax would be wrong.`);
}

/** The object without the given keys. */
function without<T extends object, K extends keyof T>(o: T, keys: readonly K[]): Omit<T, K> {
  const drop = new Set<PropertyKey>(keys);
  return Object.fromEntries(Object.entries(o).filter(([k]) => !drop.has(k))) as Omit<T, K>;
}

function person(p: HouseholdPerson, c: ValaisCantonal): PersonInput {
  const rest = without(p, ['employments', 'age', 'mealsIccAllowed']);
  const referenceAge = c.referenceAge?.[p.id];
  return {
    ...rest,
    ...(p.employments
      ? {
          employments: p.employments.map((e) =>
            without(e, ['workCommune', 'nonPeriodic', 'otherBenefits']),
          ),
        }
      : {}),
    ...(referenceAge !== undefined ? { referenceAge } : {}),
  };
}

const isOwner = (o: string): o is MovableOwner =>
  o === 'p1' || o === 'p2' || o === 'household' || /^child\d+$/.test(o);

/** Valais's engine input for a household; throws for what it cannot compute faithfully. */
export function valaisInput(input: HouseholdInput<ValaisCantonal>): VsEngineInput {
  vsParamsFor(input.taxYear); // throws for a year without official values
  // A part year goes through rules.computeReturn, which runs the engine twice (./part-year.ts).
  if (input.period) refuse('Part of a year (period)');
  if (typeof input.commune !== 'number') {
    throw new VsInputError(
      `Valais communes are given by their federal number, not ${input.commune}.`,
    );
  }
  const c = input.cantonal ?? {};
  const count = input.children?.length ?? 0;
  if (c.children && c.children.length !== count) {
    throw new VsInputError('cantonal.children needs one answer per child, in order.');
  }
  if (c.childcare && c.childcare.length > count) {
    refuse('Childcare for a child not in children (cantonal.childcare)');
  }
  const children: ChildInput[] | undefined = input.children?.map((ch, i) => {
    const own = c.children?.[i] ?? {};
    const care = c.childcare?.[i];
    return {
      ...without(ch, ['age', ...(c.childcare ? (['childcare'] as const) : [])]),
      ...(own.band !== undefined ? { band: own.band } : {}),
      ...(own.under14 !== undefined ? { under14: own.under14 } : {}),
      ...(care ? { childcare: care } : {}),
    };
  });
  const movable = input.movable?.map((m) => {
    const owner: string = m.owner;
    if (!isOwner(owner)) refuse(`Accounts or securities of ${owner} (movable[].owner)`);
    return { ...without(m, ['owner', 'withholdingSwiss']), owner };
  });
  // Childcare split per child replaces the household's total.
  const household = input.household
    ? c.childcare
      ? without(input.household, ['childcare'])
      : input.household
    : undefined;
  return {
    taxYear: input.taxYear as VsTaxYear,
    commune: input.commune,
    civilStatus: input.civilStatus,
    people: input.people.map((p) => person(p, c)),
    ...(children ? { children } : {}),
    ...(input.childSupport ? { childSupport: input.childSupport } : {}),
    ...(input.ifdParentalScale !== undefined ? { ifdParentalScale: input.ifdParentalScale } : {}),
    ...(c.living !== undefined ? { living: c.living } : {}),
    ...(c.church ? { church: c.church } : {}),
    ...(c.ownChildcare !== undefined ? { ownChildcare: c.ownChildcare } : {}),
    ...(household && Object.keys(household).length ? { household } : {}),
    ...(movable ? { movable } : {}),
    ...(input.home ? { home: input.home } : {}),
  };
}

/**
 * The communes of Valais for a tax year, by their federal number, with their coefficient in
 * hundredths of a percent (110 % -> 11000), cited. Their indexation of the scale, which also makes
 * their tax, is in ./communes.ts.
 */
function communes(taxYear: number): Commune[] {
  const table = communesFor(taxYear);
  return table.value.map((c) => ({
    bfs: c.bfs,
    slug: slugOf(c.name),
    name: c.name,
    rates: { value: [c.coefficient * 100], source: table.source },
  }));
}

/**
 * What each kind of document gives: the documents every canton asks for (packages/rules-ch keys/),
 * the salary certificate, the attestations and the bank and wealth documents. The tax assessment
 * is Geneva's only for now.
 */
function documents(taxYear: number): DocumentRule[] {
  vsParamsFor(taxYear);
  const fields: Partial<Record<DocumentKind, readonly string[]>> = {
    salary_certificate: SALARY_CERTIFICATE_FIELDS_2026,
    ...ATTESTATION_FIELDS_2026,
    ...DOCUMENT_FIELDS_WEALTH_2026,
    ...homeFields(false),
    ...BUSINESS_DOCUMENT_FIELDS_2026,
    ...CAPITAL_FIELDS_2026,
  };
  return (Object.entries(fields) as [DocumentKind, readonly string[]][]).map(([kind, keys]) => ({
    kind,
    keys,
  }));
}

export const rules: CantonRules<ValaisCantonal, VsTaxResult> = {
  canton: 'VS',
  taxYears: VS_TAX_YEARS,
  communes,
  computeReturn: (input) =>
    lumpSumReturn(input, VS_LUMP_SUM, (all) =>
      businessReturn(all, VS_BUSINESS, (own) =>
        homeReturn(own, VS_HOME, (x) =>
          partYearReturn(x, VS_PART_YEAR, (h, run) => computeReturn(valaisInput(h), run)),
        ),
      ),
    ),
  partYear: VS_PART_YEAR,
  home: VS_HOME,
  business: VS_BUSINESS,
  lumpSum: VS_LUMP_SUM,
  keys: (taxYear) => {
    vsParamsFor(taxYear);
    return vsKeys(taxYear);
  },
  documents,
  sourcesIndex: 'docs/sources/vs',
};
