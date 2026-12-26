// From the ledger to a person's business. The reading is the same in every canton: the answers to
// the questions about it (profile.business_form...), the values of its accounts and of the AVS
// compensation fund's statements, and the user's own rough profit until the accounts are in
// (`businessOfPerson`, which Geneva's engine uses too, with its own words). `businessFromFacts` is
// what the cantons other than Geneva make of it: an answer still open is `missing`, one outside the
// simple case is in the business's `refused`, with its reason in plain words (./in-canton.ts).
import type { Fact } from '@taxpresso/ledger';
import type { Amount, BusinessInput, EnginePerson, PersonInput, Text } from '../core/types.js';
import { businessYear } from './self-employment.js';

const NB = '\u00a0';
type Words = Required<Text>;
const w = (en: string, fr: string, de: string, it: string): Words => ({ en, fr, de, it });

/** The values of the business's accounts and AVS statements, by the field of the engine input. */
const VALUES: Readonly<Record<string, Exclude<keyof BusinessInput, 'priorLosses' | 'refused'>>> = {
  'business.turnover': 'turnover',
  'business.benefits': 'benefits',
  'business.financial_income': 'financialIncome',
  'business.other_income': 'otherIncome',
  'business.costs_goods': 'costsGoods',
  'business.costs_staff': 'costsStaff',
  'business.depreciation': 'depreciation',
  'business.provisions': 'provisions',
  'business.interest': 'interest',
  'business.costs_other': 'costsOther',
  'business.current_assets': 'currentAssets',
  'business.fixed_assets': 'fixedAssets',
  'business.liabilities': 'liabilities',
  'avs.contributions_year': 'avsYear',
  'avs.contributions_earlier': 'avsEarlier',
  'avs.family_allowances': 'familyAllowances',
};

/** The questions whose answers say whether the business is the simple case. */
const QUESTIONS = [
  'profile.business_form',
  'profile.business_year',
  'profile.business_place',
  'profile.business_special',
] as const;

/** The amounts of the facts together, with the least sure status (core/from-ledger.ts, amountOf). */
type Sum = (facts: readonly Fact[]) => Amount | undefined;

export interface PersonBusiness {
  /** The answers outside the simple case: the answer's value, `taxed_at_source` or `several`. */
  outside: string[];
  /** A question about the business is still open. */
  open: boolean;
  business: BusinessInput;
  /** The rough profit the user gave, while the accounts aren't in. */
  rough?: Amount;
}

/**
 * A person's business from the year's facts (factsOfYear), or undefined when they said they have
 * none.
 */
export function businessOfPerson(
  person: EnginePerson,
  facts: readonly Fact[],
  sum: Sum,
): PersonBusiness | undefined {
  const mine = facts.filter((f) => f.person === person);
  const answer = (key: string) =>
    mine.find((f) => f.key === key && f.status !== 'extracted')?.value;
  const sources = answer('profile.income_sources');
  if (!Array.isArray(sources) || !sources.includes('self_employment')) return undefined;

  const outside: string[] = [];
  let open = false;
  for (const key of QUESTIONS) {
    const v = answer(key);
    if (v === undefined) open = true;
    for (const value of Array.isArray(v) ? v : [v]) {
      if (typeof value === 'string' && !SIMPLE.has(value)) outside.push(value);
    }
  }
  if (answer('profile.taxed_at_source') === true) outside.push('taxed_at_source');

  const losses = answer('profile.business_losses');
  if (losses === undefined) open = true;
  const loss = (key: string) =>
    losses === true ? sum(mine.filter((f) => f.key === key)) : undefined;
  const cantonal = loss('business.losses_icc');
  const federal = loss('business.losses_ifd');
  if (losses === true && (!cantonal || !federal)) open = true;

  // One business, one set of accounts: a second one is a second business (or a duplicate).
  const accounts = new Set(
    mine.filter((f) => f.key.startsWith('business.') && f.instance).map((f) => f.instance),
  );
  if (accounts.size > 1 && !outside.includes('several')) outside.push('several');

  const business: BusinessInput = {};
  for (const [key, field] of Object.entries(VALUES)) {
    const a = sum(mine.filter((f) => f.key === key));
    if (a) business[field] = a;
  }
  if (cantonal || federal) {
    business.priorLosses = {
      ...(cantonal ? { cantonal } : {}),
      ...(federal ? { federal } : {}),
    };
  }
  // Before the year's accounts are in: the profit the user gave in their own words, an estimate
  // (the rough salary's way, core/from-ledger.ts).
  const rough = businessYear(business).hasAccounts
    ? undefined
    : sum(
        mine.filter(
          (f) => f.key === 'plan.business_profit' && typeof f.value === 'number' && f.value > 0,
        ),
      );
  return {
    outside,
    open,
    business,
    ...(rough ? { rough: { ...rough, status: 'estimate' as const } } : {}),
  };
}

/** The answers of a business Taxpresso prepares: everything else is outside the simple case. */
const SIMPLE: ReadonlySet<string> = new Set([
  'sole_proprietor',
  'calendar',
  'other_closing',
  'started',
  'home_commune',
]);

/** "Self-employment, X: Taxpresso can't prepare it yet, so no tax is computed." */
const cant = (what: Words): Words =>
  w(
    `Self-employment, ${what.en}: Taxpresso can’t prepare it yet, so no tax is computed.`,
    `Activité indépendante, ${what.fr}${NB}: Taxpresso ne peut pas encore le préparer, aucun impôt n’est donc calculé.`,
    `Selbständige Erwerbstätigkeit, ${what.de}: Das kann Taxpresso noch nicht vorbereiten, darum wird keine Steuer berechnet.`,
    `Attività indipendente, ${what.it}: Taxpresso non può ancora prepararlo, quindi non è calcolata alcuna imposta.`,
  );

/** Why each answer puts the business outside the simple case (the questions say so too). */
export const BUSINESS_OUTSIDE: Readonly<Record<string, Words>> = {
  // profile.business_form
  partnership: cant(
    w(
      'a partnership',
      'une société de personnes',
      'eine Personengesellschaft',
      'una società di persone',
    ),
  ),
  // profile.business_year
  no_closing: cant(
    w(
      'a first business year that closes next year',
      'un premier exercice clôturé l’année suivante',
      'ein erstes Geschäftsjahr, das erst nächstes Jahr abschliesst',
      'un primo esercizio che si chiude l’anno seguente',
    ),
  ),
  two_closings: cant(
    w(
      'two business years closing in the same year',
      'deux exercices clôturés la même année',
      'zwei Geschäftsabschlüsse im selben Jahr',
      'due esercizi chiusi nello stesso anno',
    ),
  ),
  stopped: cant(
    w(
      'a business stopped during the year (liquidation gains)',
      'une activité cessée dans l’année (bénéfice de liquidation)',
      'ein Geschäft, das du dieses Jahr aufgegeben hast (Liquidationsgewinne)',
      'un’attività cessata nell’anno (utili di liquidazione)',
    ),
  ),
  // profile.business_place
  other_commune: cant(
    w(
      'a business in another commune than your home (the communes share the tax)',
      'une activité dans une autre commune que celle de votre domicile (les communes se partagent l’impôt)',
      'ein Geschäft in einer anderen Gemeinde als deiner Wohngemeinde (die Gemeinden teilen sich die Steuer)',
      'un’attività in un Comune diverso da quello di domicilio (i Comuni si dividono l’imposta)',
    ),
  ),
  outside_canton: cant(
    w(
      'a business in another canton or abroad',
      'une activité dans un autre canton ou à l’étranger',
      'ein Geschäft in einem anderen Kanton oder im Ausland',
      'un’attività in un altro Cantone o all’estero',
    ),
  ),
  // profile.business_special
  real_estate: cant(
    w(
      'real estate in the business',
      'un immeuble commercial',
      'Liegenschaften im Geschäft',
      'un immobile dell’attività',
    ),
  ),
  vat: cant(w('VAT', 'la TVA', 'die Mehrwertsteuer (MWST)', 'l’IVA')),
  transfer: cant(
    w(
      'something moved between your business and your private wealth',
      'un transfert entre fortune commerciale et fortune privée',
      'eine Überführung zwischen Geschäfts- und Privatvermögen',
      'un trasferimento tra sostanza commerciale e sostanza privata',
    ),
  ),
  reserves: cant(
    w(
      'capital gains and hidden reserves',
      'des bénéfices en capital et des réserves latentes',
      'Kapitalgewinne und stille Reserven',
      'utili in capitale e riserve occulte',
    ),
  ),
  method_change: cant(
    w(
      'a change of accounting method',
      'un changement de méthode comptable',
      'ein Wechsel der Buchführungsmethode',
      'un cambiamento di metodo contabile',
    ),
  ),
  own_pension: cant(
    w(
      'your own pension fund as a self-employed person',
      'votre propre 2e pilier d’indépendant',
      'deine eigene 2. Säule als Selbständige oder Selbständiger',
      'il tuo 2° pilastro di indipendente',
    ),
  ),
  spouse_works: cant(
    w(
      'a spouse working in the business',
      'un conjoint qui collabore à l’activité',
      'eine Ehepartnerin oder ein Ehepartner, die oder der im Geschäft mitarbeitet',
      'un coniuge che collabora all’attività',
    ),
  ),
  private_costs: cant(
    w(
      'private costs left in the accounts',
      'des frais privés restés dans les comptes',
      'private Kosten, die noch in der Buchhaltung stehen',
      'spese private rimaste nei conti',
    ),
  ),
  avs_provision: cant(
    w(
      'a provision for your own AVS contributions, or a refund of them',
      'une provision pour vos propres cotisations AVS, ou leur remboursement',
      'eine Rückstellung für deine eigenen AHV-Beiträge oder ihre Rückerstattung',
      'un accantonamento per i tuoi contributi AVS, o il loro rimborso',
    ),
  ),
  participations: cant(
    w(
      'large shareholdings, the patent box or research deductions',
      'des participations qualifiées, la patent box ou des déductions de recherche',
      'massgebliche Beteiligungen, die Patentbox oder Forschungsabzüge',
      'partecipazioni qualificate, il patent box o deduzioni per la ricerca',
    ),
  ),
  farm: cant(
    w(
      'a farm or forestry',
      'une exploitation agricole ou forestière',
      'Land- oder Forstwirtschaft',
      'un’azienda agricola o forestale',
    ),
  ),
  several: cant(
    w(
      'more than one business',
      'plusieurs activités indépendantes',
      'mehrere Geschäfte',
      'più attività indipendenti',
    ),
  ),
  // profile.taxed_at_source
  taxed_at_source: cant(
    w(
      'when you are taxed at source',
      'quand vous êtes imposé à la source',
      'wenn du an der Quelle besteuert wirst',
      'quando sei tassato alla fonte',
    ),
  ),
};

/** What is asked for while an answer is open. */
export const BUSINESS_MISSING = w(
  'the questions about your self-employment',
  'les questions sur votre activité indépendante',
  'die Fragen zu deiner selbständigen Erwerbstätigkeit',
  'le domande sulla tua attività indipendente',
);

/** The rough profit stands in for the accounts. */
export const BUSINESS_ROUGH = w(
  'No business accounts yet: the rough profit is used as an estimate, after the owner’s own AVS contributions and without earlier losses or business wealth.',
  `Pas encore de comptes commerciaux${NB}: le bénéfice approximatif est utilisé comme estimation, après les cotisations AVS de la personne indépendante et sans pertes antérieures ni fortune commerciale.`,
  'Noch kein Geschäftsabschluss: Der ungefähre Gewinn zählt als Schätzung, nach den eigenen AHV-Beiträgen und ohne frühere Verluste oder Geschäftsvermögen.',
  'Ancora nessun conto dell’attività: l’utile approssimativo è usato come stima, dopo i contributi AVS personali e senza perdite precedenti né sostanza commerciale.',
);

export interface BusinessReading<P> {
  people: P[];
  /** What must be answered before anything can be computed. */
  missing: Text[];
  notes: Text[];
}

/**
 * Each person with their business, from the year's facts, in a canton whose rules read one
 * (CantonRules.business). An answer outside the simple case refuses it, whatever is still open.
 */
export function businessFromFacts<P extends Pick<PersonInput, 'id'>>(input: {
  facts: readonly Fact[];
  people: readonly P[];
  sum: Sum;
}): BusinessReading<P & Pick<PersonInput, 'business' | 'selfEmploymentProfit'>> {
  const missing: Text[] = [];
  const notes: Text[] = [];
  const say = (list: Text[], x: Text) => list.some((y) => y.en === x.en) || list.push(x);
  const people = input.people.map((p) => {
    const b = businessOfPerson(p.id, input.facts, input.sum);
    if (!b) return p;
    // An answer this canton's questions don't have (another canton's) is asked again.
    const refused = b.outside.flatMap((v) => BUSINESS_OUTSIDE[v] ?? []);
    if (refused.length) return { ...p, business: { refused } };
    if (b.open || b.outside.length) {
      say(missing, BUSINESS_MISSING);
      return p;
    }
    if (b.rough) say(notes, BUSINESS_ROUGH);
    return {
      ...p,
      business: b.business,
      ...(b.rough ? { selfEmploymentProfit: b.rough } : {}),
    };
  });
  return { people, missing, notes };
}
