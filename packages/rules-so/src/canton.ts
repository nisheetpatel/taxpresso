// Solothurn behind the canton interface (packages/rules-ch, canton.ts; docs/design/cantons.md,
// section 2): the household input becomes Solothurn's engine input, and computeReturn gives exactly
// what the engine gives (the cantonal, communal and church tax, and the federal tax, ./ifd.ts). The
// extension reads it through its canton registry. A fact that changes the tax and that Solothurn's
// engine does not read is refused, never dropped (fail closed). Left aside because they change
// neither tax: the withholding tax credit shown next to the tax, and the facts only Geneva's rules
// use (a person's or a child's age band, Geneva's meal rule, the commune of work).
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
  SALARY_CERTIFICATE_FIELDS_2026,
  type Amount,
  type CantonRules,
  type Commune,
  type DocumentRule,
  type HouseholdInput,
  type PersonInput as HouseholdPerson,
  partYearReturn,
} from '@taxpresso/rules-ch';
import { SoInputError } from './assess.js';
import { communesFor, slugOf } from './communes.js';
import { computeReturn } from './compute.js';
import { SO_BUSINESS } from './business.js';
import { SO_LUMP_SUM } from './capital.js';
import { SO_HOME } from './home.js';
import { soKeys } from './keys.js';
import { SO_TAX_YEARS, soParamsFor, type SoTaxYear } from './params.js';
import { SO_PART_YEAR } from './part-year.js';
import type {
  SoEngineInput,
  SoTaxResult,
  ChildAge,
  ChildInput,
  MovableOwner,
  PersonInput,
} from './types.js';

/** What only Solothurn asks for. */
export interface SolothurnCantonal extends Pick<
  SoEngineInput,
  'mainUpkeep' | 'church' | 'recentlyWidowed'
> {
  /** For each child, in the order of `children`: the age at the end of the year. */
  childAges?: readonly (ChildAge | undefined)[];
  /**
   * Childcare paid, by child, in the order of `children` (the limit is per child, StG § 41 Abs. 1
   * Bst. d): replaces childcare given for the household as a whole.
   */
  childcare?: readonly (Amount | undefined)[];
}

function refuse(what: string): never {
  throw new SoInputError(
    `${what}: Solothurn's engine does not read it, so the tax would be wrong.`,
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

/** Solothurn's engine input for a household; throws for what Solothurn cannot compute faithfully. */
export function solothurnInput(input: HouseholdInput<SolothurnCantonal>): SoEngineInput {
  soParamsFor(input.taxYear); // throws for a year without official values
  // A part year goes through rules.computeReturn, which runs the engine twice (./part-year.ts).
  if (input.period) refuse('Part of a year (period)');
  if (typeof input.commune !== 'number') {
    throw new SoInputError(
      `Solothurn communes are given by their federal number (BFS), not ${JSON.stringify(input.commune)}.`,
    );
  }
  const c = input.cantonal ?? {};
  const count = input.children?.length ?? 0;
  if (c.childAges && c.childAges.length !== count) {
    throw new SoInputError('cantonal.childAges needs one answer per child, in order.');
  }
  if (c.childcare && c.childcare.length > count) {
    refuse('Childcare for a child not in children (cantonal.childcare)');
  }
  const children: ChildInput[] | undefined = input.children?.map((ch, i) => {
    const age = c.childAges?.[i];
    const care = c.childcare?.[i];
    return {
      ...without(ch, ['age']),
      ...(age ? { age } : {}),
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
    taxYear: input.taxYear as SoTaxYear,
    commune: input.commune,
    civilStatus: input.civilStatus,
    people: input.people.map(person),
    ...(children ? { children } : {}),
    ...(input.childSupport ? { childSupport: input.childSupport } : {}),
    ...(input.ifdParentalScale !== undefined ? { ifdParentalScale: input.ifdParentalScale } : {}),
    ...(c.mainUpkeep !== undefined ? { mainUpkeep: c.mainUpkeep } : {}),
    ...(c.recentlyWidowed !== undefined ? { recentlyWidowed: c.recentlyWidowed } : {}),
    ...(c.church ? { church: c.church } : {}),
    ...(household && Object.keys(household).length ? { household } : {}),
    ...(movable ? { movable } : {}),
    ...(input.home ? { home: input.home } : {}),
  };
}

/**
 * Solothurn's communes for a tax year, with their Steuerfuss for natural persons in percent of the
 * ganze Staatssteuer (Solothurn 112 % -> 112), cited.
 */
function communes(taxYear: number): Commune[] {
  const table = communesFor(taxYear);
  return table.value.map((c) => ({
    bfs: c.bfs,
    slug: slugOf(c.name),
    name: c.name,
    rates: { value: [c.rateBp / 100], source: table.source },
  }));
}

/**
 * What each kind of document gives: the documents every canton asks for (packages/rules-ch keys/),
 * the salary certificate, the attestations and the bank and wealth documents. The tax assessment
 * is Geneva's only for now.
 */
function documents(taxYear: number): DocumentRule[] {
  soParamsFor(taxYear);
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

export const rules: CantonRules<SolothurnCantonal, SoTaxResult> = {
  canton: 'SO',
  taxYears: SO_TAX_YEARS,
  communes,
  computeReturn: (input) =>
    lumpSumReturn(input, SO_LUMP_SUM, (all) =>
      businessReturn(all, SO_BUSINESS, (own) =>
        homeReturn(own, SO_HOME, (x) =>
          partYearReturn(x, SO_PART_YEAR, (h, run) => computeReturn(solothurnInput(h), run)),
        ),
      ),
    ),
  partYear: SO_PART_YEAR,
  home: SO_HOME,
  business: SO_BUSINESS,
  lumpSum: SO_LUMP_SUM,
  keys: (taxYear) => {
    soParamsFor(taxYear);
    return soKeys(taxYear);
  },
  documents,
  sourcesIndex: 'docs/sources/so',
};
