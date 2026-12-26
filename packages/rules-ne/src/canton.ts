// Neuchâtel behind the canton interface (packages/rules-ch, canton.ts; docs/design/cantons.md,
// section 2): the household input becomes Neuchâtel's engine input, and computeReturn gives exactly
// what the engine gives (the cantonal and communal tax, and the federal tax the tax office derives
// from the return, ./ifd.ts). The extension reads it through its canton registry. A fact that changes
// the tax and that Neuchâtel's engine does not read is refused, never dropped (fail closed). Left
// aside because they change neither tax: Geneva's age bands (Neuchâtel's own come under `cantonal`),
// Geneva's meal rule, the commune of work, the withholding tax credit shown next to the tax.
import type { DocumentKind } from '@taxpresso/ledger';
import {
  ATTESTATION_FIELDS_2026,
  BUSINESS_DOCUMENT_FIELDS_2026,
  businessReturn,
  CAPITAL_FIELDS_2026,
  DOCUMENT_FIELDS_WEALTH_2026,
  SALARY_CERTIFICATE_FIELDS_2026,
  type Amount,
  type CantonRules,
  type Commune,
  type DocumentRule,
  type HouseholdInput,
  type PersonInput as HouseholdPerson,
  partYearReturn,
  homeFields,
  homeReturn,
  lumpSumReturn,
} from '@taxpresso/rules-ch';
import { NeInputError } from './assess.js';
import { communesFor, slugOf } from './communes.js';
import { computeReturn } from './compute.js';
import { NE_BUSINESS } from './business.js';
import { NE_LUMP_SUM } from './capital.js';
import { NE_HOME } from './home.js';
import { neKeys } from './keys.js';
import { NE_TAX_YEARS, neParamsFor, type NeTaxYear } from './params.js';
import { NE_PART_YEAR } from './part-year.js';
import type { ChildInput, MovableOwner, NeEngineInput, NeTaxResult, PersonInput } from './types.js';

/** What only Neuchâtel asks for. */
export interface NeuchatelCantonal {
  /**
   * For each child, in the order of `children`: their age band on 31 December (the child deduction,
   * 7.2: three amounts; childcare, 6.13: under 14), when answered.
   */
  children?: readonly { band?: ChildInput['band'] }[];
  /**
   * Childcare paid, by child, in the order of `children` (6.13: the limit is per child): replaces
   * childcare given for the household as a whole.
   */
  childcare?: readonly (Amount | undefined)[];
}

function refuse(what: string): never {
  throw new NeInputError(
    `${what}: Neuchâtel's engine does not read it, so the tax would be wrong.`,
  );
}

/** The object without the given keys. */
function without<T extends object, K extends keyof T>(o: T, keys: readonly K[]): Omit<T, K> {
  const drop = new Set<PropertyKey>(keys);
  return Object.fromEntries(Object.entries(o).filter(([k]) => !drop.has(k))) as Omit<T, K>;
}

function person(p: HouseholdPerson): PersonInput {
  const rest = without(p, ['employments', 'age', 'mealsIccAllowed']);
  return {
    ...rest,
    ...(p.employments
      ? {
          employments: p.employments.map((e) =>
            without(e, ['workCommune', 'nonPeriodic', 'otherBenefits']),
          ),
        }
      : {}),
  };
}

const isOwner = (o: string): o is MovableOwner =>
  o === 'p1' || o === 'p2' || o === 'household' || /^child\d+$/.test(o);

/** Neuchâtel's engine input for a household; throws for what it cannot compute faithfully. */
export function neuchatelInput(input: HouseholdInput<NeuchatelCantonal>): NeEngineInput {
  neParamsFor(input.taxYear); // throws for a year without official values
  // A part year goes through rules.computeReturn, which runs the engine twice (./part-year.ts).
  if (input.period) refuse('Part of a year (period)');
  const c = input.cantonal ?? {};
  const count = input.children?.length ?? 0;
  if (c.children && c.children.length !== count) {
    throw new NeInputError('cantonal.children needs one answer per child, in order.');
  }
  if (c.childcare && c.childcare.length > count) {
    refuse('Childcare for a child not in children (cantonal.childcare)');
  }
  // Geneva's age band (household input) is not Neuchâtel's: the canton part gives Neuchâtel's.
  const children: ChildInput[] | undefined = input.children?.map((ch, i) => {
    const band = c.children?.[i]?.band;
    const care = c.childcare?.[i];
    return {
      ...without(ch, ['age']),
      ...(band !== undefined ? { band } : {}),
      ...(care ? { childcare: care } : {}),
    };
  });
  const movable = input.movable?.map((m) => {
    const owner: string = m.owner;
    if (!isOwner(owner)) refuse(`Accounts or securities of ${owner} (movable[].owner)`);
    return { ...without(m, ['owner', 'withholdingSwiss']), owner };
  });
  // Childcare split per child replaces the household's total.
  const household =
    input.household && c.childcare ? without(input.household, ['childcare']) : input.household;
  return {
    taxYear: input.taxYear as NeTaxYear,
    commune: input.commune,
    civilStatus: input.civilStatus,
    people: input.people.map(person),
    ...(children ? { children } : {}),
    ...(input.childSupport ? { childSupport: input.childSupport } : {}),
    ...(input.ifdParentalScale !== undefined ? { ifdParentalScale: input.ifdParentalScale } : {}),
    ...(household && Object.keys(household).length ? { household } : {}),
    ...(movable ? { movable } : {}),
    ...(input.home ? { home: input.home } : {}),
  };
}

/**
 * Neuchâtel's communes for a tax year, by their BFS number, with their coefficient on income and
 * wealth in hundredths of a percent of the base tax (65 % -> 6500), cited.
 */
function communes(taxYear: number): Commune[] {
  const table = communesFor(taxYear);
  return table.value.map((c) => ({
    bfs: c.bfs,
    slug: slugOf(c.name),
    name: c.name,
    rates: { value: [c.rate], source: table.source },
  }));
}

/**
 * What each kind of document gives: the documents every canton asks for (packages/rules-ch keys/),
 * the salary certificate, the attestations and the bank and wealth documents. The tax assessment
 * is Geneva's only for now.
 */
function documents(taxYear: number): DocumentRule[] {
  neParamsFor(taxYear);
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

export const rules: CantonRules<NeuchatelCantonal, NeTaxResult> = {
  canton: 'NE',
  taxYears: NE_TAX_YEARS,
  communes,
  computeReturn: (input) =>
    lumpSumReturn(input, NE_LUMP_SUM, (all) =>
      businessReturn(all, NE_BUSINESS, (own) =>
        homeReturn(own, NE_HOME, (x) =>
          partYearReturn(x, NE_PART_YEAR, (h, run) => computeReturn(neuchatelInput(h), run)),
        ),
      ),
    ),
  partYear: NE_PART_YEAR,
  home: NE_HOME,
  business: NE_BUSINESS,
  lumpSum: NE_LUMP_SUM,
  keys: (taxYear) => {
    neParamsFor(taxYear);
    return neKeys(taxYear);
  },
  documents,
  sourcesIndex: 'docs/sources/ne',
};
