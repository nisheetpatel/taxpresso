// Thurgau behind the canton interface (packages/rules-ch, canton.ts; docs/design/cantons.md, section
// 2): the household input becomes Thurgau's engine input, and computeReturn gives exactly what the
// engine gives (the cantonal, communal and church tax, and the federal tax the tax office derives from
// the same return, ./ifd.ts). The extension reads it through its canton registry. A fact that changes
// the tax and that Thurgau's engine does not read is refused, never dropped (fail closed). Left aside
// because they change neither tax: the withholding tax credit shown next to the tax, and the facts
// only Geneva's rules use (a person's or a child's age band, Geneva's meal rule, the commune of work).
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
  homeFields,
  homeReturn,
  lumpSumReturn,
  partYearReturn,
} from '@taxpresso/rules-ch';
import { TgInputError } from './assess.js';
import { TG_BUSINESS } from './business.js';
import { TG_LUMP_SUM } from './capital.js';
import { communesFor, slugOf, type Confession } from './communes.js';
import { computeReturn } from './compute.js';
import { TG_HOME } from './home.js';
import { tgKeys } from './keys.js';
import { TG_TAX_YEARS, tgParamsFor, type TgTaxYear } from './params.js';
import { TG_PART_YEAR } from './part-year.js';
import type {
  ChildBand,
  ChildInput,
  MovableOwner,
  PersonInput,
  SharedCare,
  TgEngineInput,
  TgTaxResult,
} from './types.js';

/** What only Thurgau asks for. */
export interface ThurgauCantonal {
  /**
   * For each child, in the order of `children`: its age and training (the child deduction), and
   * whether it was under 14 in the year (childcare).
   */
  children?: readonly { band?: ChildBand; under14?: boolean }[];
  /**
   * Childcare paid, by child, in the order of `children` (the limit is per child, StG § 34 Abs. 1
   * Ziff. 13): replaces childcare given for the household as a whole.
   */
  childcare?: readonly (Amount | undefined)[];
  /** Shared custody without child support: who counts the children (StV § 12a). */
  sharedCare?: SharedCare;
  /** Opt-in church tax: each adult's church. */
  church?: { p1?: Confession; p2?: Confession };
  /** Each adult: at the AHV age, or unable to work (the deduction of StG § 36 Abs. 2 Ziff. 3). */
  old?: { p1?: boolean; p2?: boolean };
}

function refuse(what: string): never {
  throw new TgInputError(`${what}: Thurgau's engine does not read it, so the tax would be wrong.`);
}

/** The object without the given keys. */
function without<T extends object, K extends keyof T>(o: T, keys: readonly K[]): Omit<T, K> {
  const drop = new Set<PropertyKey>(keys);
  return Object.fromEntries(Object.entries(o).filter(([k]) => !drop.has(k))) as Omit<T, K>;
}

function person(p: HouseholdPerson, c: ThurgauCantonal): PersonInput {
  const rest = without(p, ['employments', 'age', 'mealsIccAllowed']);
  const old = c.old?.[p.id];
  return {
    ...rest,
    ...(p.employments
      ? {
          employments: p.employments.map((e) =>
            without(e, ['workCommune', 'nonPeriodic', 'otherBenefits']),
          ),
        }
      : {}),
    ...(old !== undefined ? { old } : {}),
  };
}

const isOwner = (o: string): o is MovableOwner =>
  o === 'p1' || o === 'p2' || o === 'household' || /^child\d+$/.test(o);

/** Thurgau's engine input for a household; throws for what it cannot compute faithfully. */
export function thurgauInput(input: HouseholdInput<ThurgauCantonal>): TgEngineInput {
  tgParamsFor(input.taxYear); // throws for a year without official values
  if (typeof input.commune !== 'number') {
    throw new TgInputError(
      `Thurgau communes are given by their federal number, not ${input.commune}.`,
    );
  }
  const c = input.cantonal ?? {};
  const count = input.children?.length ?? 0;
  if (c.children && c.children.length !== count) {
    throw new TgInputError('cantonal.children needs one entry per child, in order.');
  }
  if (c.childcare && c.childcare.length > count) {
    refuse('Childcare for a child not in children (cantonal.childcare)');
  }
  const children: ChildInput[] | undefined = input.children?.map((ch, i) => {
    const { band, under14 } = c.children?.[i] ?? {};
    const care = c.childcare?.[i];
    return {
      ...without(ch, ['age', ...(c.childcare ? (['childcare'] as const) : [])]),
      ...(band !== undefined ? { band } : {}),
      ...(under14 !== undefined ? { under14 } : {}),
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
    taxYear: input.taxYear as TgTaxYear,
    communeBfs: input.commune,
    civilStatus: input.civilStatus,
    people: input.people.map((p) => person(p, c)),
    ...(children ? { children } : {}),
    ...(input.childSupport ? { childSupport: input.childSupport } : {}),
    ...(input.ifdParentalScale !== undefined ? { ifdParentalScale: input.ifdParentalScale } : {}),
    ...(c.sharedCare !== undefined ? { sharedCare: c.sharedCare } : {}),
    ...(c.church ? { church: c.church } : {}),
    ...(household && Object.keys(household).length ? { household } : {}),
    ...(movable ? { movable } : {}),
    ...(input.home ? { home: input.home } : {}),
  };
}

/**
 * Thurgau's communes for a tax year, by their federal number, with their multiplier in hundredths of
 * a percent of the einfache Steuer (142 % -> 14200), the school communes' part included, cited.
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
  tgParamsFor(taxYear);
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

export const rules: CantonRules<ThurgauCantonal, TgTaxResult> = {
  canton: 'TG',
  taxYears: TG_TAX_YEARS,
  communes,
  computeReturn: (input) =>
    lumpSumReturn(input, TG_LUMP_SUM, (all) =>
      businessReturn(all, TG_BUSINESS, (own) =>
        homeReturn(own, TG_HOME, (x) =>
          partYearReturn(x, TG_PART_YEAR, (h, run) => computeReturn(thurgauInput(h), run)),
        ),
      ),
    ),
  partYear: TG_PART_YEAR,
  home: TG_HOME,
  business: TG_BUSINESS,
  lumpSum: TG_LUMP_SUM,
  keys: (taxYear) => {
    tgParamsFor(taxYear);
    return tgKeys(taxYear);
  },
  documents,
  sourcesIndex: 'docs/sources/tg',
};
