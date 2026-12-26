// Jura behind the canton interface (packages/rules-ch, canton.ts; docs/design/cantons.md, section
// 2): the household input becomes Jura's engine input, and computeReturn gives exactly what the
// engine gives (the cantonal, communal and church tax, and the federal tax the tax office derives
// from the return, ./ifd.ts). The extension reads it through its canton registry. A fact that changes
// the tax and that Jura's engine does not read is refused, never dropped (fail closed). Left aside
// because they change neither tax: Geneva's age bands (Jura's own come under `cantonal`), Geneva's
// meal rule, the commune of work, the withholding tax credit shown next to the tax.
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
import { JuInputError } from './assess.js';
import { communesFor } from './communes.js';
import { computeReturn } from './compute.js';
import { JU_BUSINESS } from './business.js';
import { JU_LUMP_SUM } from './capital.js';
import { JU_HOME } from './home.js';
import { juKeys } from './keys.js';
import { JU_TAX_YEARS, juParamsFor, type JuTaxYear } from './params.js';
import type { ChildInput, JuEngineInput, JuTaxResult, MovableOwner, PersonInput } from './types.js';
import { JU_PART_YEAR } from './part-year.js';

/** What only Jura asks for. */
export interface JuraCantonal extends Pick<
  JuEngineInput,
  'church' | 'aloneWithChildren' | 'visitingChildren'
> {
  /** Each person's work rate over the year, in percent (the general costs, form 7). */
  workRate?: { p1?: number; p2?: number };
  /**
   * For each child, in the order of `children`: their age band at the end of the year (the insurance
   * maximum, code 525: 'child' up to the year they turn 18, 'young' after it, up to 25 and in
   * training, 'adult' over 25, not supported) and whether under 14 (childcare, code 555), when
   * answered.
   */
  children?: readonly { age?: ChildInput['age']; under14?: boolean }[];
  /**
   * Childcare paid, by child, in the order of `children` (555: the limit is per child): replaces
   * childcare given for the household as a whole.
   */
  childcare?: readonly (Amount | undefined)[];
}

function refuse(what: string): never {
  throw new JuInputError(`${what}: Jura's engine does not read it, so the tax would be wrong.`);
}

/** The object without the given keys. */
function without<T extends object, K extends keyof T>(o: T, keys: readonly K[]): Omit<T, K> {
  const drop = new Set<PropertyKey>(keys);
  return Object.fromEntries(Object.entries(o).filter(([k]) => !drop.has(k))) as Omit<T, K>;
}

function person(p: HouseholdPerson, workRate: number | undefined): PersonInput {
  const rest = without(p, ['employments', 'age', 'mealsIccAllowed']);
  return {
    ...rest,
    ...(workRate !== undefined ? { workRate } : {}),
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

/** Jura's engine input for a household; throws for what Jura cannot compute faithfully. */
export function juraInput(input: HouseholdInput<JuraCantonal>): JuEngineInput {
  juParamsFor(input.taxYear); // throws for a year without official values
  // A part year goes through rules.computeReturn, which runs the engine twice (./part-year.ts).
  if (input.period) refuse('Part of a year (period)');
  const c = input.cantonal ?? {};
  const count = input.children?.length ?? 0;
  if (c.children && c.children.length !== count) {
    throw new JuInputError('cantonal.children needs one answer per child, in order.');
  }
  if (c.childcare && c.childcare.length > count) {
    refuse('Childcare for a child not in children (cantonal.childcare)');
  }
  // Geneva's age band (household input) is not Jura's: the canton part gives Jura's.
  const children: ChildInput[] | undefined = input.children?.map((ch, i) => {
    const own = c.children?.[i] ?? {};
    const care = c.childcare?.[i];
    return {
      ...without(ch, ['age']),
      ...(own.age !== undefined ? { age: own.age } : {}),
      ...(own.under14 !== undefined ? { under14: own.under14 } : {}),
      ...(care ? { childcare: care } : {}),
    };
  });
  const movable = input.movable?.map((m) => {
    const owner: string = m.owner;
    if (!isOwner(owner)) refuse(`Accounts or securities of ${owner} (movable[].owner)`);
    return { ...without(m, ['owner', 'withholdingSwiss']), owner };
  });
  // Childcare split per child replaces the household's total. Code 5250 takes the health and the
  // accident insurance premiums together (guide p. 30).
  let household: JuEngineInput['household'];
  if (input.household) {
    const { accidentPremiums, childcare, ...rest } = input.household;
    household = {
      ...rest,
      ...(accidentPremiums ? { accidentPremiums } : {}),
      ...(childcare && !c.childcare ? { childcare } : {}),
    };
  }
  return {
    taxYear: input.taxYear as JuTaxYear,
    commune: input.commune,
    civilStatus: input.civilStatus,
    people: input.people.map((p) => person(p, c.workRate?.[p.id])),
    ...(children ? { children } : {}),
    ...(input.childSupport ? { childSupport: input.childSupport } : {}),
    // The parent with the lower income has the family scale, in both taxes (guide p. 12): the other
    // way round from the shared question's federal rule (circular 30), whose answer says who earns more.
    ...(input.ifdParentalScale !== undefined ? { familyScaleParent: !input.ifdParentalScale } : {}),
    ...(c.aloneWithChildren !== undefined ? { aloneWithChildren: c.aloneWithChildren } : {}),
    ...(c.visitingChildren !== undefined ? { visitingChildren: c.visitingChildren } : {}),
    ...(c.church ? { church: c.church } : {}),
    ...(household && Object.keys(household).length ? { household } : {}),
    ...(movable ? { movable } : {}),
    ...(input.home ? { home: input.home } : {}),
  };
}

/** Jura's communes for a tax year, by their BFS number, with their quotité in hundredths, cited. */
function communes(taxYear: number): Commune[] {
  const table = communesFor(taxYear);
  return table.value.communes.map((c) => ({
    bfs: c.bfs,
    slug: String(c.bfs),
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
  juParamsFor(taxYear);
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

export const rules: CantonRules<JuraCantonal, JuTaxResult> = {
  canton: 'JU',
  taxYears: JU_TAX_YEARS,
  communes,
  computeReturn: (input) =>
    lumpSumReturn(input, JU_LUMP_SUM, (all) =>
      businessReturn(all, JU_BUSINESS, (own) =>
        homeReturn(own, JU_HOME, (x) =>
          partYearReturn(x, JU_PART_YEAR, (h, run) => computeReturn(juraInput(h), run)),
        ),
      ),
    ),
  partYear: JU_PART_YEAR,
  home: JU_HOME,
  business: JU_BUSINESS,
  lumpSum: JU_LUMP_SUM,
  keys: (taxYear) => {
    juParamsFor(taxYear);
    return juKeys(taxYear);
  },
  documents,
  sourcesIndex: 'docs/sources/ju',
};
