// From the ledger to Geneva's engine (SPEC.md section 7: "Inputs: the current ledger view"). The
// part every canton shares is packages/rules-ch's (core/from-ledger.ts); Geneva gives it its commune
// (a slug of its list), the lines of its form for the alimony note, and adds its own: the securities
// list and the other movable wealth by rubric (the état des titres, ../2026/etat-des-titres.ts), and
// self-employment, the simple case (annexe B, ./business.ts), and the lump sums from the 2nd pillar
// and pillar 3a, taxed apart (./capital.ts).
import {
  parseMoney,
  type DocumentKind,
  type Fact,
  type Owner,
  type VaultDocument,
} from '@taxpresso/ledger';
import {
  amountOf,
  businessYear,
  factsOfYear,
  householdFromFacts,
  officialChfOrLatest,
  type Amount,
  type BusinessInput,
  type CantonReading,
  text as t,
} from '@taxpresso/rules-ch';
import type { CommuneSlug } from '../2026/communes.js';
import { COMMUNES_2026 } from '../2026/communes.js';
import { etatDesTitres } from '../2026/etat-des-titres.js';
import { isTaxYear } from './params.js';
import type {
  AbroadPropertyInput,
  CapitalBenefitInput,
  CapitalInput,
  CapitalReason,
  EngineInput,
  EnginePerson,
  PeriodInput,
  PersonInput,
  SwissPropertyInput,
  Text,
  WealthItemInput,
} from './types.js';

export interface LedgerInput {
  input: EngineInput | null;
  /** What must be answered before anything can be computed. */
  missing: Text[];
  /** How the ledger was read: what was left out or assumed. */
  notes: Text[];
  /** What the household said it has and no amount can be taken for (HouseholdReading.leftOut). */
  leftOut: Text[];
}

/** How Geneva reads the shared answers: its communes by slug, its form's lines. */
export const GENEVA_READING: CantonReading = {
  isTaxYear,
  commune: (answer) =>
    typeof answer === 'string' && COMMUNES_2026.some((c) => c.slug === answer) ? answer : undefined,
  alimonyLines: {
    received: { en: '13.10', fr: '13.10', de: '13.10', it: '13.10' },
    paid: { en: '53.10', fr: '53.10', de: '53.10', it: '53.10' },
  },
};

const NB = ' ';

/** The values of the business's accounts and AVS statements, by the field of the engine input. */
const BUSINESS_VALUES: Readonly<Record<string, keyof BusinessInput>> = {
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
};

/** Why an answer puts a business outside the simple case Taxpresso prepares (SPEC.md section 1). */
const UNSUPPORTED: Readonly<Record<string, Readonly<Record<string, Text>>>> = {
  'profile.business_form': {
    partnership: t(
      'a partnership (société de personnes)',
      'une société de personnes',
      'eine Personengesellschaft (société de personnes)',
      'una società di persone (société de personnes)',
    ),
  },
  'profile.business_year': {
    no_closing: t(
      'a first business year that closes next year',
      'un premier exercice clôturé l’année suivante',
      'ein erstes Geschäftsjahr, das erst im nächsten Jahr abschliesst',
      'un primo esercizio che si chiude l’anno prossimo',
    ),
    two_closings: t(
      'two business years closing in the same year',
      'deux exercices clôturés la même année',
      'zwei Geschäftsjahre, die im selben Jahr abschliessen',
      'due esercizi chiusi nello stesso anno',
    ),
    stopped: t(
      'stopping a business (cessation, liquidation gains)',
      'la cessation d’une activité (bénéfice de liquidation)',
      'die Aufgabe eines Betriebs (cessation, Liquidationsgewinne)',
      'la cessazione di un’attività (cessation, utili di liquidazione)',
    ),
  },
  'profile.business_place': {
    other_commune: t(
      'a business in another commune than your home (répartition intercommunale)',
      'une activité dans une autre commune que celle du domicile (répartition intercommunale)',
      'einen Betrieb in einer anderen Gemeinde als deiner Wohngemeinde (répartition intercommunale)',
      'un’attività in un comune diverso da quello di domicilio (répartition intercommunale)',
    ),
    outside_geneva: t(
      'a business outside Geneva',
      'une activité hors du canton de Genève',
      'einen Betrieb ausserhalb von Genf',
      'un’attività fuori da Ginevra',
    ),
  },
  'profile.business_special': {
    real_estate: t(
      'business real estate',
      'un immeuble commercial',
      'Geschäftsliegenschaften',
      'immobili aziendali',
    ),
    vat: t('VAT (TVA)', 'la TVA', 'MWST (TVA)', 'IVA (TVA)'),
    transfer: t(
      'a transfer between business and private wealth',
      'un transfert entre fortune commerciale et fortune privée',
      'eine Übertragung zwischen Geschäfts- und Privatvermögen',
      'un trasferimento tra sostanza aziendale e sostanza privata',
    ),
    reserves: t(
      'capital gains and hidden reserves (réserves latentes)',
      'des bénéfices en capital et des réserves latentes',
      'Kapitalgewinne und stille Reserven (réserves latentes)',
      'utili in capitale e riserve occulte (réserves latentes)',
    ),
    method_change: t(
      'a change of accounting method',
      'un changement de méthode comptable',
      'einen Wechsel der Buchführungsmethode',
      'un cambiamento del metodo contabile',
    ),
    own_pension: t(
      'a pension fund of the self-employed (32.12, 32.30)',
      'la prévoyance professionnelle de l’exploitant (32.12, 32.30)',
      'eine Vorsorge der selbständig erwerbenden Person (32.12, 32.30)',
      'una previdenza professionale dell’indipendente (32.12, 32.30)',
    ),
    spouse_works: t(
      'a spouse working in the business',
      'un conjoint qui collabore à l’activité',
      'einen im Betrieb mitarbeitenden Ehepartner',
      'un coniuge che collabora nell’attività',
    ),
    private_costs: t(
      'private shares and withdrawals in the accounts',
      'des parts privées et prélèvements dans les comptes',
      'Privatanteile und Bezüge in der Buchhaltung',
      'quote private e prelevamenti nei conti',
    ),
    avs_provision: t(
      'an AVS provision or refund (12.13, 12.14)',
      'une provision ou un remboursement AVS (12.13, 12.14)',
      'eine AHV-Rückstellung oder -Rückerstattung (12.13, 12.14)',
      'un accantonamento o un rimborso AVS (12.13, 12.14)',
    ),
    participations: t(
      'qualified participations, patent box or research deductions (12.18, 12.28, 12.29)',
      'des participations qualifiées, la patent box ou la déduction de recherche (12.18, 12.28, 12.29)',
      'qualifizierte Beteiligungen, Patentbox oder Forschungsabzüge (12.18, 12.28, 12.29)',
      'partecipazioni qualificate, patent box o deduzioni per la ricerca (12.18, 12.28, 12.29)',
    ),
    several: t(
      'more than one business',
      'plusieurs activités indépendantes',
      'mehr als einen Betrieb',
      'più di un’attività',
    ),
  },
};

const WHO: Record<'p1' | 'p2', Text> = {
  p1: t('you', 'vous', 'du', 'tu'),
  p2: t(
    'your spouse or partner',
    'votre conjoint ou partenaire',
    'dein Partner oder deine Partnerin',
    'il tuo coniuge o partner',
  ),
};

/**
 * Self-employment of each person who said so (profile.income_sources), read from their answers and
 * the values of their business's documents. Answers still open are `missing`; an answer outside the
 * simple case is `unsupported`, and then no tax is computed (fail closed).
 */
function selfEmployment(
  people: readonly PersonInput[],
  facts: readonly Fact[],
): { people: PersonInput[]; missing: Text[]; unsupported: Text[]; notes: Text[] } {
  const missing: Text[] = [];
  const unsupported: Text[] = [];
  const notes: Text[] = [];
  const couple = people.length > 1;
  const answer = (key: string, person: Owner) =>
    facts.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const out = people.map((p) => {
    const sources = answer('profile.income_sources', p.id);
    if (!Array.isArray(sources) || !sources.includes('self_employment')) return p;
    const who = couple ? WHO[p.id] : undefined;
    const whose = (x: Text) =>
      who
        ? t(
            `${x.en} (${who.en})`,
            `${x.fr} (${who.fr})`,
            `${x.de} (${who.de})`,
            `${x.it} (${who.it})`,
          )
        : x;
    const reasons: Text[] = [];
    let open = false;
    for (const key of [
      'profile.business_form',
      'profile.business_year',
      'profile.business_place',
      'profile.business_special',
    ]) {
      const v = answer(key, p.id);
      if (v === undefined) open = true;
      for (const value of Array.isArray(v) ? v : [v]) {
        const why = UNSUPPORTED[key]?.[String(value)];
        if (why) reasons.push(why);
      }
    }
    if (answer('profile.taxed_at_source', p.id) === true) {
      reasons.push(
        t(
          'self-employment of a person taxed at source',
          'l’activité indépendante d’une personne imposée à la source',
          'die selbständige Erwerbstätigkeit einer an der Quelle besteuerten Person',
          'l’attività indipendente di una persona tassata alla fonte',
        ),
      );
    }
    const losses = answer('profile.business_losses', p.id);
    if (losses === undefined) open = true;
    const lossIcc =
      losses === true
        ? amountOf(facts.filter((f) => f.key === 'business.losses_icc' && f.person === p.id))
        : undefined;
    const lossIfd =
      losses === true
        ? amountOf(facts.filter((f) => f.key === 'business.losses_ifd' && f.person === p.id))
        : undefined;
    if (losses === true && (!lossIcc || !lossIfd)) open = true;
    if (open) {
      missing.push(
        whose(
          t(
            'the questions about your self-employment',
            'les questions sur votre activité indépendante',
            'die Fragen zu deiner selbständigen Erwerbstätigkeit',
            'le domande sulla tua attività indipendente',
          ),
        ),
      );
    }
    // One business, one set of accounts: a second one is a second business (or a duplicate).
    const accounts = new Set(
      facts
        .filter((f) => f.person === p.id && f.key.startsWith('business.') && f.instance)
        .map((f) => f.instance),
    );
    if (accounts.size > 1)
      reasons.push(
        t(
          'more than one business',
          'plusieurs activités indépendantes',
          'mehr als einen Betrieb',
          'più di un’attività',
        ),
      );
    for (const r of reasons) {
      unsupported.push(
        t(
          `Self-employment${who ? ` of ${who.en}` : ''}: Taxpresso can’t prepare ${r.en} yet, so no tax is computed.`,
          `Activité indépendante${who ? ` (${who.fr})` : ''}${NB}: Taxpresso ne peut pas encore préparer ${r.fr}, aucun impôt n’est donc calculé.`,
          `Selbständige Erwerbstätigkeit${who ? ` (${who.de})` : ''}: Taxpresso kann ${r.de} noch nicht vorbereiten, deshalb wird keine Steuer berechnet.`,
          `Attività indipendente${who ? ` (${who.it})` : ''}: Taxpresso non può ancora preparare ${r.it}, quindi non viene calcolata alcuna imposta.`,
        ),
      );
    }
    const business: BusinessInput = {};
    for (const [key, field] of Object.entries(BUSINESS_VALUES)) {
      const a = amountOf(facts.filter((f) => f.key === key && f.person === p.id));
      if (a) (business as Record<string, unknown>)[field] = a;
    }
    if (lossIcc || lossIfd) {
      business.priorLosses = {
        ...(lossIcc ? { cantonal: lossIcc } : {}),
        ...(lossIfd ? { federal: lossIfd } : {}),
      };
    }
    // Before the year's accounts are in: the profit the user gave in their own words, as an
    // estimate (the rough salary's way, packages/rules-ch core/from-ledger.ts), on 12.01.
    if (!businessYear(business).hasAccounts) {
      const rough = amountOf(
        facts.filter(
          (f) =>
            f.key === 'plan.business_profit' &&
            f.person === p.id &&
            typeof f.value === 'number' &&
            f.value > 0,
        ),
      );
      if (rough) {
        notes.push(
          whose(
            t(
              'No business accounts yet: your rough profit is used as an estimate, after your own AVS contributions and without earlier losses or business wealth.',
              `Pas encore de comptes commerciaux${NB}: votre bénéfice approximatif est utilisé comme estimation, après vos cotisations AVS et sans pertes antérieures ni fortune commerciale.`,
              'Noch keine Geschäftsbuchhaltung: dein ungefährer Gewinn wird als Schätzung verwendet, nach deinen eigenen AHV-Beiträgen und ohne frühere Verluste oder Geschäftsvermögen.',
              'Non ci sono ancora conti aziendali: il tuo utile approssimativo è usato come stima, dopo i tuoi contributi AVS e senza perdite precedenti né sostanza aziendale.',
            ),
          ),
        );
        return { ...p, selfEmploymentProfit: { ...rough, status: 'estimate' as const } };
      }
    }
    return { ...p, business };
  });
  return { people: out, missing, unsupported, notes };
}

/**
 * The commune where each salaried person works (profile.work_commune), on each of their salaries: a
 * salary earned in another Geneva commune shares the communal tax with it (ge-na-law-lcp art. 293
 * let. A ch. 1 let. c and ch. 2 let. c, art. 295A; ./assess.ts). Outside the canton, the commune of
 * residence, as the guide asks the form to say (ge-2025-guide-declaration-pp p. 17). Not answered
 * yet: the commune of residence, said. Several communes at once: not supported (fail closed).
 */
function workCommunes(
  people: readonly PersonInput[],
  facts: readonly Fact[],
): { people: PersonInput[]; notes: Text[]; unsupported: Text[] } {
  const notes: Text[] = [];
  const unsupported: Text[] = [];
  const couple = people.length > 1;
  const answer = (key: string, person: Owner) =>
    facts.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const out = people.map((p): PersonInput => {
    const sources = answer('profile.income_sources', p.id);
    const salaried = Array.isArray(sources) && sources.includes('salary');
    const where = answer('profile.work_commune', p.id);
    const who = couple ? WHO[p.id] : undefined;
    if (!p.employments?.length || !salaried) return p;
    if (where === undefined) {
      notes.push(
        t(
          `Where ${who ? `${who.en} work${p.id === 'p2' ? 's' : ''}` : 'you work'} is not answered yet: the salary counts for your commune of residence, all its communal tax at that commune's centimes.`,
          `La commune où ${p.id === 'p2' ? 'votre conjoint ou partenaire travaille' : 'vous travaillez'} n’est pas encore indiquée${NB}: le salaire compte pour votre commune de domicile, tout son impôt communal à ses centimes.`,
          `Wo ${p.id === 'p2' ? 'dein Partner oder deine Partnerin arbeitet' : 'du arbeitest'}, ist noch nicht beantwortet: der Lohn zählt für deine Wohngemeinde, seine ganze Gemeindesteuer zu den Zusatzrappen dieser Gemeinde.`,
          `Il luogo in cui ${p.id === 'p2' ? 'lavora il tuo coniuge o partner' : 'lavori'} non è ancora indicato: il salario conta per il tuo comune di domicilio, tutta la sua imposta comunale ai centesimi addizionali di quel comune.`,
        ),
      );
      return p;
    }
    if (where === 'several_communes') {
      unsupported.push(
        t(
          `Work in more than one Geneva commune${who ? ` (${who.en})` : ''}: the communal tax is then shared between those communes by the income earned in each, which one answer can't say, so no tax is computed.`,
          `Travail dans plusieurs communes genevoises${who ? ` (${who.fr})` : ''}${NB}: l’impôt communal est alors réparti entre ces communes selon le revenu gagné dans chacune, ce qu’une seule réponse ne peut pas dire, aucun impôt n’est donc calculé.`,
          `Arbeit in mehr als einer Genfer Gemeinde${who ? ` (${who.de})` : ''}: die Gemeindesteuer wird dann nach dem in jeder verdienten Einkommen auf diese Gemeinden aufgeteilt, was eine einzige Antwort nicht sagen kann, deshalb wird keine Steuer berechnet.`,
          `Lavoro in più comuni ginevrini${who ? ` (${who.it})` : ''}: l’imposta comunale viene allora ripartita tra quei comuni secondo il reddito guadagnato in ciascuno, cosa che una sola risposta non può dire, quindi non viene calcolata alcuna imposta.`,
        ),
      );
      return p;
    }
    const workCommune =
      where === 'outside_geneva'
        ? ('outside' as const)
        : COMMUNES_2026.some((c) => c.slug === where)
          ? (where as CommuneSlug)
          : undefined;
    if (!workCommune) return p;
    return { ...p, employments: p.employments.map((e) => ({ ...e, workCommune })) };
  });
  return { people: out, notes, unsupported };
}

export function engineInputFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
): LedgerInput {
  const { input, missing, notes, leftOut } = householdFromFacts(
    taxYear,
    facts,
    documents,
    GENEVA_READING,
  );
  if (!input) return { input: null, missing, notes, leftOut };

  // Accounts, securities, other movable wealth, life insurance and private debts: the état des
  // titres as the securities rules compute it (../2026/etat-des-titres.ts), by rubric and person.
  // It is the only source of these amounts, so none of their facts is read here.
  const people = input.people.map((p) => p.id);
  const wealthItems: WealthItemInput[] = etatDesTitres({
    taxYear,
    people,
    facts,
    documents,
  }).items;

  // Self-employment (annexe B): only the values of this year's documents count.
  const counted = factsOfYear(taxYear, facts, documents, () => undefined);
  const work = workCommunes(input.people as PersonInput[], facts);
  notes.push(...work.notes);
  const self = selfEmployment(work.people, counted);
  if (self.missing.length)
    return { input: null, missing: [...missing, ...self.missing], notes, leftOut };
  notes.push(...self.notes);

  // Lump sums from the 2nd pillar and pillar 3a, taxed apart (./capital.ts).
  const capital = capitalFromFacts(taxYear, facts, documents, people, notes);
  // Capital paid by an employer (salary certificate box 4, 11.70) stays with the salary, as box 8
  // adds it in: the guide taxes it otherwise when it replaces regular payments or is a pension
  // benefit (ge-2025-guide-declaration-pp p. 17 and 18; ch-2026-ifd-instructions-personnes-
  // physiques p. 9), which Taxpresso can't tell. Said, not changed.
  const box4 = factsOfYear(taxYear, facts, documents, () => undefined).some(
    (f) => f.key === 'salary.capital' && typeof f.value === 'number' && f.value > 0,
  );
  if (box4) {
    notes.push({
      en: 'Capital paid by your employer (salary certificate box 4, 11.70) is counted with your salary, as box 8 adds it in. If it replaces regular payments or is a pension benefit, it is taxed otherwise (guide p. 17 and 18): ask the AFC.',
      fr: `Les prestations en capital versées par votre employeur (chiffre 4 du certificat de salaire, 11.70) sont comptées avec votre salaire, comme le chiffre 8 les inclut. Si elles remplacent des prestations périodiques ou relèvent de la prévoyance, elles sont imposées autrement (guide p. 17 et 18)${NB}: demandez à l’AFC.`,
      de: 'Von deinem Arbeitgeber ausbezahltes Kapital (Lohnausweis Ziffer 4, 11.70) wird mit deinem Lohn gezählt, da Ziffer 8 es einrechnet. Wenn es regelmässige Zahlungen ersetzt oder eine Vorsorgeleistung ist, wird es anders besteuert (Wegleitung S. 17 und 18): frag die AFC.',
      it: 'Il capitale versato dal tuo datore di lavoro (certificato di salario cifra 4, 11.70) è contato con il tuo salario, dato che la cifra 8 lo include. Se sostituisce pagamenti periodici o è una prestazione previdenziale, è tassato diversamente (guida p. 17 e 18): chiedi all’AFC.',
    });
  }

  // A home or land abroad (./abroad.ts): the answers, then its documents or the user's figures.
  const abroad = abroadFromFacts(taxYear, facts, documents, people, notes);
  if (abroad.missing.length) {
    return { input: null, missing: [...missing, ...abroad.missing], notes, leftOut };
  }

  // A property in Geneva (./property.ts): the answers, then its documents or the user's figures;
  // a mortgage known only from the user's words goes with the securities list's debts.
  const property = propertyFromFacts(taxYear, facts, documents, people, notes);
  if (property.missing.length) {
    return { input: null, missing: [...missing, ...property.missing], notes, leftOut };
  }
  wealthItems.push(...property.mortgage);
  // A year of arrival from abroad or of departure abroad (./part-year.ts): the day, the pay that
  // isn't monthly salary on each certificate, and what can't be prepared yet.
  const period = periodFromFacts(taxYear, counted, documents, self.people);
  if (period.missing.length) {
    return { input: null, missing: [...missing, ...period.missing], notes, leftOut };
  }
  if (period.input?.kind === 'departure') {
    // Lump sums of a year of departure: taxed at source around a departure (./capital.ts).
    if (capital) capital.leftSwitzerland = true;
  }
  const unsupported = [...work.unsupported, ...self.unsupported, ...period.unsupported];

  // Childcare paid for each child, asked when the invoices for the household need splitting
  // (data/ge/2026/questionnaire.yaml, ge.child_care): it takes the place of the household's total.
  const kids = input.children ?? [];
  const care = kids.map((_, i) =>
    amountOf(counted.filter((f) => f.key === 'ge.child_care' && f.person === `child${i + 1}`)),
  );
  const perChild = kids.length > 1 && care.some((a) => (a?.value ?? 0) > 0);
  const household = perChild
    ? Object.fromEntries(Object.entries(input.household ?? {}).filter(([k]) => k !== 'childcare'))
    : input.household;

  return {
    input: {
      ...input,
      ...(perChild
        ? {
            children: kids.map((ch, i) =>
              (care[i]?.value ?? 0) > 0 ? { ...ch, childcare: care[i]! } : ch,
            ),
          }
        : {}),
      ...(household ? { household } : {}),
      people: period.people,
      taxYear: input.taxYear as EngineInput['taxYear'],
      commune: input.commune as CommuneSlug,
      wealthItems,
      ...(unsupported.length ? { unsupported } : {}),
      ...(period.input ? { period: period.input } : {}),
      ...(capital ? { capital } : {}),
      ...(abroad.input ? { abroad: abroad.input } : {}),
      ...(property.input ? { property: property.input } : {}),
    },
    missing,
    notes,
    leftOut,
  };
}

/** Salary certificate boxes 3 to 7: pay that isn't monthly salary (./part-year.ts). */
const NON_PERIODIC_BOXES = [
  'salary.non_periodic',
  'salary.capital',
  'salary.participations',
  'salary.board_fees',
  'salary.other_benefits',
] as const;

/**
 * The year of arrival from abroad or of departure abroad, from the answers: the move (profile.moved)
 * and each person's day (profile.arrival_date, profile.departure_date). A couple taxed together
 * must have the same day: a spouse who arrived or left on another day is not spelled out in the
 * documents (fail closed). A salary certificate that starts before the arrival, or ends after the
 * departure, shows pay for a time abroad that Switzerland may tax at source (fail closed). Each
 * certificate's boxes 3 to 7 are read, for a part year only.
 */
export function periodFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  people: readonly PersonInput[],
): {
  input?: PeriodInput;
  people: PersonInput[];
  missing: Text[];
  unsupported: Text[];
} {
  const answer = (key: string, person: Fact['person']) =>
    facts.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const moved = answer('profile.moved', 'household');
  const kind =
    moved === 'from_abroad' ? 'arrival' : moved === 'leaving_switzerland' ? 'departure' : undefined;
  if (!kind) return { people: [...people], missing: [], unsupported: [] };
  const key = kind === 'arrival' ? 'profile.arrival_date' : 'profile.departure_date';
  const couple = people.length > 1;
  const dates = people.map((p) => answer(key, p.id));
  const missing: Text[] = [];
  const unsupported: Text[] = [];
  if (dates.some((d) => typeof d !== 'string')) {
    missing.push(
      kind === 'arrival'
        ? t(
            'the day you arrived in Switzerland',
            'le jour de votre arrivée en Suisse',
            'den Tag deines Zuzugs in die Schweiz',
            'il giorno del tuo arrivo in Svizzera',
          )
        : t(
            'the day you left Switzerland',
            'le jour de votre départ de Suisse',
            'den Tag deines Wegzugs aus der Schweiz',
            'il giorno della tua partenza dalla Svizzera',
          ),
    );
    return { people: [...people], missing, unsupported };
  }
  const date = dates[0] as string;
  if (couple && dates.some((d) => d !== date)) {
    unsupported.push(
      kind === 'arrival'
        ? t(
            'You and your spouse or partner arrived in Switzerland on different days: the documents don’t say how a couple taxed together is taxed then, so no tax is computed.',
            `Vous et votre conjoint ou partenaire êtes arrivés en Suisse à des dates différentes${NB}: les documents ne disent pas comment un couple imposé ensemble l’est alors, aucun impôt n’est donc calculé.`,
            'Du und dein Partner oder deine Partnerin seid an verschiedenen Tagen in die Schweiz gezogen: die Dokumente sagen nicht, wie ein gemeinsam besteuertes Paar dann besteuert wird, deshalb wird keine Steuer berechnet.',
            'Tu e il tuo coniuge o partner siete arrivati in Svizzera in giorni diversi: i documenti non dicono come viene tassata in quel caso una coppia tassata insieme, quindi non viene calcolata alcuna imposta.',
          )
        : t(
            'You and your spouse or partner left Switzerland on different days: the documents don’t say how a couple taxed together is taxed then, so no tax is computed.',
            `Vous et votre conjoint ou partenaire avez quitté la Suisse à des dates différentes${NB}: les documents ne disent pas comment un couple imposé ensemble l’est alors, aucun impôt n’est donc calculé.`,
            'Du und dein Partner oder deine Partnerin habt die Schweiz an verschiedenen Tagen verlassen: die Dokumente sagen nicht, wie ein gemeinsam besteuertes Paar dann besteuert wird, deshalb wird keine Steuer berechnet.',
            'Tu e il tuo coniuge o partner avete lasciato la Svizzera in giorni diversi: i documenti non dicono come viene tassata in quel caso una coppia tassata insieme, quindi non viene calcolata alcuna imposta.',
          ),
    );
  }
  // A certificate for days outside the period: pay for a time abroad (a cross-border worker before
  // arriving or after leaving), which Switzerland taxes at source and Taxpresso doesn't prepare.
  const docs = new Map(documents.map((d) => [d.id, d]));
  const outside = documents.some(
    (d) =>
      d.kind === 'salary_certificate' &&
      !d.replacedBy &&
      (d.taxYear === undefined || d.taxYear === taxYear) &&
      ((kind === 'arrival' && d.periodFrom !== undefined && d.periodFrom < date) ||
        (kind === 'departure' && d.periodTo !== undefined && d.periodTo > date)),
  );
  if (outside) {
    unsupported.push(
      kind === 'arrival'
        ? t(
            'A salary certificate starts before the day you arrived: pay for a time you lived abroad and worked in Switzerland is taxed at source, which Taxpresso doesn’t prepare yet, so no tax is computed.',
            `Un certificat de salaire commence avant le jour de votre arrivée${NB}: le salaire d’une période où vous viviez à l’étranger en travaillant en Suisse est imposé à la source, ce que Taxpresso ne prépare pas encore, aucun impôt n’est donc calculé.`,
            'Ein Lohnausweis beginnt vor dem Tag deines Zuzugs: Lohn für eine Zeit, in der du im Ausland gewohnt und in der Schweiz gearbeitet hast, wird an der Quelle besteuert, was Taxpresso noch nicht vorbereitet, deshalb wird keine Steuer berechnet.',
            'Un certificato di salario inizia prima del giorno del tuo arrivo: il salario per un periodo in cui abitavi all’estero e lavoravi in Svizzera è tassato alla fonte, cosa che Taxpresso non prepara ancora, quindi non viene calcolata alcuna imposta.',
          )
        : t(
            'A salary certificate ends after the day you left: pay for a time you lived abroad and worked in Switzerland is taxed at source, which Taxpresso doesn’t prepare yet, so no tax is computed.',
            `Un certificat de salaire se termine après le jour de votre départ${NB}: le salaire d’une période où vous viviez à l’étranger en travaillant en Suisse est imposé à la source, ce que Taxpresso ne prépare pas encore, aucun impôt n’est donc calculé.`,
            'Ein Lohnausweis endet nach dem Tag deines Wegzugs: Lohn für eine Zeit, in der du im Ausland gewohnt und in der Schweiz gearbeitet hast, wird an der Quelle besteuert, was Taxpresso noch nicht vorbereitet, deshalb wird keine Steuer berechnet.',
            'Un certificato di salario termina dopo il giorno della tua partenza: il salario per un periodo in cui abitavi all’estero e lavoravi in Svizzera è tassato alla fonte, cosa che Taxpresso non prepara ancora, quindi non viene calcolata alcuna imposta.',
          ),
    );
  }
  const withBoxes = people.map((p) => ({
    ...p,
    ...(p.employments
      ? {
          employments: p.employments.map((e) => {
            const box = amountOf(
              facts.filter(
                (f) =>
                  (NON_PERIODIC_BOXES as readonly string[]).includes(f.key) &&
                  f.person === p.id &&
                  (f.instance ?? f.id) === e.id &&
                  (!f.source.docId || docs.has(f.source.docId)),
              ),
            );
            return box && box.value > 0 ? { ...e, nonPeriodic: box } : e;
          }),
        }
      : {}),
  }));
  return { input: { kind, date }, people: withBoxes, missing, unsupported };
}

/** The French name of each country asked, as the form's Situation wants it ("nom du pays"). */
const COUNTRY: Readonly<Record<string, Text>> = {
  france: t('France', 'France', 'Frankreich', 'Francia'),
  italy: t('Italy', 'Italie', 'Italien', 'Italia'),
  spain: t('Spain', 'Espagne', 'Spanien', 'Spagna'),
  portugal: t('Portugal', 'Portugal', 'Portugal', 'Portogallo'),
  germany: t('Germany', 'Allemagne', 'Deutschland', 'Germania'),
  united_kingdom: t('United Kingdom', 'Royaume-Uni', 'Vereinigtes Königreich', 'Regno Unito'),
  united_states: t('United States', 'États-Unis', 'Vereinigte Staaten', 'Stati Uniti'),
};

/** The currency of each country asked: what its documents are printed in, unless they say. */
const CURRENCY: Readonly<Record<string, string>> = {
  france: 'EUR',
  italy: 'EUR',
  spain: 'EUR',
  portugal: 'EUR',
  germany: 'EUR',
  united_kingdom: 'GBP',
  united_states: 'USD',
};

/** "250000 EUR", "EUR 250'000", "250 000": the currency code (if any) and the amount as printed. */
function splitCurrency(printed: string): { currency?: string; amount: string } {
  const m = /^\s*([A-Za-z]{3})?\s*(.*?)\s*([A-Za-z]{3})?\s*$/.exec(printed);
  const code = (m?.[1] ?? m?.[3])?.toUpperCase();
  return { ...(code ? { currency: code } : {}), amount: m?.[2] ?? printed };
}

/** The least sure of several amounts' statuses. */
function weakest(list: readonly Amount[]): Amount['status'] {
  if (list.some((a) => a.status === 'extracted')) return 'extracted';
  if (list.some((a) => a.status === 'estimate')) return 'estimate';
  if (list.some((a) => a.status === 'stated')) return 'stated';
  return 'verified';
}

/**
 * The household's home or land abroad, from the answers (profile.special, profile.abroad_property,
 * its owner, country and age) and the values of its documents, or the user's own figures until
 * they are in (plan.abroad_value, plan.abroad_rent), flagged as estimates. Amounts are converted at
 * the official rate (the value at 31 December, the income at the year's average:
 * ge-na-valeur-fiscale-page; ge-2025-taux-donnees-fiscales); a year whose rates are not published
 * yet takes the latest year's, as an estimate. Answers still open are `missing`; what the simple
 * case doesn't cover is in the input's `unsupported` (fail closed). No input without one.
 */
export function abroadFromFacts(
  taxYear: number,
  allFacts: readonly Fact[],
  documents: readonly VaultDocument[],
  people: readonly EnginePerson[],
  notes: Text[] = [],
): { input?: AbroadPropertyInput; missing: Text[] } {
  const note = (x: Text) => notes.some((n) => n.en === x.en) || notes.push(x);
  const facts = factsOfYear(taxYear, allFacts, documents, () => undefined);
  const answer = (key: string, person: Fact['person'] = 'household') =>
    facts.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const special = answer('profile.special');
  if (!Array.isArray(special) || !special.includes('property_abroad')) return { missing: [] };
  const use = answer('profile.abroad_property');
  const owner = answer('profile.abroad_property_owner');
  const country = answer('profile.abroad_property_country');
  const old = answer('profile.abroad_property_old');
  // Several properties, something else, or owned with people outside the household: the
  // questionnaire says it isn't supported yet, and the property is left out.
  if (use === 'several' || use === 'other' || owner === 'others') return { missing: [] };
  const open =
    use === undefined ||
    owner === undefined ||
    country === undefined ||
    (use !== 'land' && typeof old !== 'boolean');
  if (open) {
    return {
      missing: [
        t(
          'the questions about your property abroad',
          'les questions sur votre immeuble à l’étranger',
          'die Fragen zu deiner Liegenschaft im Ausland',
          'le domande sul tuo immobile all’estero',
        ),
      ],
    };
  }
  const couple = people.length > 1;
  const whose: AbroadPropertyInput['owner'] =
    owner === 'p2' && couple ? 'p2' : owner === 'both' && couple ? 'household' : 'p1';

  // Outside the simple case, from the other answers (fail closed).
  const unsupported: Text[] = [];
  if (people.some((p) => answer('profile.taxed_at_source', p) === true)) {
    unsupported.push(
      t(
        'A property abroad of someone taxed at source: the source-tax directives don’t say how it counts (for TOU and the rate), so Taxpresso can’t prepare it yet and no tax is computed.',
        `Un immeuble à l’étranger d’une personne imposée à la source${NB}: les directives de l’impôt à la source ne disent pas comment il compte (pour la TOU et le taux)${NB}; Taxpresso ne peut pas encore le préparer, aucun impôt n’est donc calculé.`,
        'Eine Liegenschaft im Ausland einer an der Quelle besteuerten Person: die Quellensteuer-Richtlinien sagen nicht, wie sie zählt (für die NOV (TOU) und den Satz), deshalb kann Taxpresso sie noch nicht vorbereiten und es wird keine Steuer berechnet.',
        'Un immobile all’estero di una persona tassata alla fonte: le direttive sull’imposta alla fonte non dicono come conta (per la TOU e l’aliquota), quindi Taxpresso non può ancora prepararlo e non viene calcolata alcuna imposta.',
      ),
    );
  }
  const selfEmployed = people.some((p) => {
    const v = answer('profile.income_sources', p);
    return Array.isArray(v) && v.includes('self_employment');
  });
  if (selfEmployed) {
    unsupported.push(
      t(
        'Self-employment together with a property abroad: the business’s assets and debts would enter the split, which Taxpresso can’t prepare yet, so no tax is computed.',
        `Une activité indépendante avec un immeuble à l’étranger${NB}: les actifs et dettes de l’activité entreraient dans la répartition, que Taxpresso ne sait pas encore préparer${NB}; aucun impôt n’est donc calculé.`,
        'Selbständige Erwerbstätigkeit zusammen mit einer Liegenschaft im Ausland: die Aktiven und Schulden des Betriebs würden in die Aufteilung einfliessen, was Taxpresso noch nicht vorbereiten kann, deshalb wird keine Steuer berechnet.',
        'Attività indipendente insieme a un immobile all’estero: gli attivi e i debiti dell’attività entrerebbero nella ripartizione, che Taxpresso non può ancora preparare, quindi non viene calcolata alcuna imposta.',
      ),
    );
  }
  const moved = answer('profile.moved');
  if (moved === 'from_abroad' || moved === 'leaving_switzerland') {
    unsupported.push(
      t(
        'A property abroad in the year you arrived from abroad or left Switzerland: Taxpresso can’t prepare it yet, so no tax is computed.',
        `Un immeuble à l’étranger l’année d’une arrivée de l’étranger ou d’un départ de Suisse${NB}: Taxpresso ne peut pas encore le préparer, aucun impôt n’est donc calculé.`,
        'Eine Liegenschaft im Ausland in dem Jahr, in dem du aus dem Ausland zugezogen bist oder die Schweiz verlassen hast: Taxpresso kann das noch nicht vorbereiten, deshalb wird keine Steuer berechnet.',
        'Un immobile all’estero nell’anno in cui sei arrivato dall’estero o hai lasciato la Svizzera: Taxpresso non può ancora prepararlo, quindi non viene calcolata alcuna imposta.',
      ),
    );
  }

  // The values of its documents, one per document, as printed in the property's currency.
  const kinds = new Map(documents.map((d) => [d.id, d.kind]));
  const fallback = typeof country === 'string' ? CURRENCY[country] : undefined;
  let rateYear: number | undefined;
  /** A printed amount in francs at the official rate, with its fact's status and id. */
  const convert = (
    f: Fact,
    currency: string | undefined,
    use: 'income' | 'wealth',
  ): Amount | undefined => {
    if (typeof f.value !== 'string') return undefined;
    const split = splitCurrency(f.value);
    const code = split.currency ?? currency;
    const parsed = parseMoney(split.amount);
    if (!parsed.ok) {
      note(
        t(
          `Your property abroad: "${f.value}" is not an amount Taxpresso can read, so it is left out. Correct it.`,
          `Votre immeuble à l’étranger${NB}: «${NB}${f.value}${NB}» n’est pas un montant lisible, il est laissé de côté. Corrigez-le.`,
          `Deine Liegenschaft im Ausland: "${f.value}" ist kein Betrag, den Taxpresso lesen kann, deshalb wird er weggelassen. Korrigiere ihn.`,
          `Il tuo immobile all’estero: "${f.value}" non è un importo che Taxpresso può leggere, quindi viene tralasciato. Correggilo.`,
        ),
      );
      return undefined;
    }
    if (!code) {
      note(
        t(
          `Your property abroad: the currency of "${f.value}" is not known, so it is left out. Say which it is.`,
          `Votre immeuble à l’étranger${NB}: la monnaie de «${NB}${f.value}${NB}» n’est pas connue, il est laissé de côté. Indiquez-la.`,
          `Deine Liegenschaft im Ausland: die Währung von "${f.value}" ist nicht bekannt, deshalb wird er weggelassen. Sag, welche es ist.`,
          `Il tuo immobile all’estero: la moneta di "${f.value}" non è nota, quindi viene tralasciato. Indica quale è.`,
        ),
      );
      return undefined;
    }
    const c = officialChfOrLatest(parsed.value, code, taxYear, use);
    if (!c.ok) {
      note(
        t(
          `Your property abroad: Taxpresso has no official ${taxYear} rate for ${code}, so "${f.value}" is left out. Give the amount in francs at the official rate (ESTV, ICTax).`,
          `Votre immeuble à l’étranger${NB}: Taxpresso n’a pas de cours officiel ${taxYear} pour ${code}, «${NB}${f.value}${NB}» est donc laissé de côté. Indiquez le montant en francs au cours officiel (AFC, ICTax).`,
          `Deine Liegenschaft im Ausland: Taxpresso hat keinen offiziellen Kurs ${taxYear} für ${code}, deshalb wird "${f.value}" weggelassen. Gib den Betrag in Franken zum offiziellen Kurs an (ESTV, ICTax).`,
          `Il tuo immobile all’estero: Taxpresso non ha un corso ufficiale ${taxYear} per ${code}, quindi "${f.value}" viene tralasciato. Indica l’importo in franchi al corso ufficiale (AFC, ICTax).`,
        ),
      );
      return undefined;
    }
    if (c.estimate) rateYear = c.estimate.year;
    const status: Amount['status'] =
      f.status === 'extracted'
        ? 'extracted'
        : f.status === 'estimate' || c.estimate
          ? 'estimate'
          : f.status === 'stated'
            ? 'stated'
            : 'verified';
    return { value: c.centimes, status, facts: [f.id] };
  };
  /** The values of `key` on documents of `kind`, each in francs. */
  const fromDocuments = (key: string, kind: DocumentKind, use: 'income' | 'wealth'): Amount[] => {
    const out: Amount[] = [];
    for (const f of facts) {
      if (f.key !== key || !f.instance || kinds.get(f.instance) !== kind) continue;
      const printed = facts.find(
        (x) => x.key === 'abroad.currency' && x.instance === f.instance,
      )?.value;
      const currency = typeof printed === 'string' ? printed.trim().toUpperCase() : fallback;
      const a = convert(f, currency || fallback, use);
      if (a) out.push(a);
    }
    return out;
  };
  /** Several amounts of one kind, added up (two management accounts of one year). */
  const sum = (list: Amount[]): Amount | undefined =>
    list.length
      ? {
          value: list.reduce((s, a) => s + a.value, 0),
          status: weakest(list),
          facts: list.flatMap((a) => a.facts ?? []),
        }
      : undefined;
  /** The user's own figure, in the property's currency, as an estimate. */
  const plan = (key: string, use: 'income' | 'wealth'): Amount | undefined => {
    const f = facts.find((x) => x.key === key && x.person === 'household');
    const a = f ? convert(f, fallback, use) : undefined;
    return a ? { ...a, status: a.status === 'extracted' ? 'extracted' : 'estimate' } : undefined;
  };

  const taxValue = fromDocuments('abroad.tax_value', 'foreign_property_tax_notice', 'wealth')[0];
  const price = fromDocuments('abroad.purchase_price', 'foreign_property_deed', 'wealth')[0];
  const rough = taxValue || price ? undefined : plan('plan.abroad_value', 'wealth');
  const value = taxValue ?? price ?? rough;
  const out: AbroadPropertyInput = {
    owner: whose,
    use: use === 'let' ? 'let' : use === 'land' ? 'land' : 'own_use',
    ...(typeof country === 'string' && COUNTRY[country] ? { country: COUNTRY[country] } : {}),
    ...(country === 'france' ? { france: true } : {}),
    ...(typeof old === 'boolean' ? { old } : {}),
    ...(unsupported.length ? { unsupported } : {}),
  };
  if (value) {
    out.value = value;
    out.valueBasis = taxValue ? 'tax_value' : price ? 'purchase_price' : 'estimate';
  }
  if (use === 'own_use') {
    const rental = fromDocuments('abroad.rental_value', 'foreign_property_tax_notice', 'income')[0];
    const base = rental
      ? undefined
      : fromDocuments('abroad.land_tax_base', 'foreign_property_tax_notice', 'income')[0];
    if (rental) {
      out.rentalValue = rental;
      out.rentalBasis = country === 'france' ? 'france_habitation' : 'country';
    } else if (base && country === 'france') {
      out.rentalValue = base;
      out.rentalBasis = 'france_land_tax';
    }
  }
  if (use === 'let') {
    const rents =
      sum(fromDocuments('abroad.rents', 'foreign_property_rent_statement', 'income')) ??
      plan('plan.abroad_rent', 'income');
    const costs = sum(fromDocuments('abroad.costs', 'foreign_property_rent_statement', 'income'));
    if (rents) out.rents = rents;
    if (costs) out.costs = costs;
  }
  if (rateYear !== undefined) {
    note(
      t(
        `Your property abroad: its amounts are converted at the official ${rateYear} rates, as estimates, until the ${taxYear} rates are published (after 31 December).`,
        `Votre immeuble à l’étranger${NB}: ses montants sont convertis aux cours officiels ${rateYear}, comme estimations, jusqu’à la publication des cours ${taxYear} (après le 31 décembre).`,
        `Deine Liegenschaft im Ausland: ihre Beträge werden als Schätzungen zu den offiziellen Kursen ${rateYear} umgerechnet, bis die Kurse ${taxYear} veröffentlicht sind (nach dem 31. Dezember).`,
        `Il tuo immobile all’estero: i suoi importi sono convertiti ai corsi ufficiali ${rateYear}, come stime, finché non vengono pubblicati i corsi ${taxYear} (dopo il 31 dicembre).`,
      ),
    );
  }
  return { input: out, missing: [] };
}

/** Why an answer puts a property in Geneva outside the simple case (the questions say so too). */
const PROPERTY_SPECIAL: Readonly<Record<string, Text>> = {
  moved: t(
    'a property bought or sold during the year, or moved into or out of',
    'un immeuble acheté ou vendu dans l’année, ou dans lequel vous avez emménagé ou duquel vous êtes parti',
    'eine im Laufe des Jahres gekaufte, verkaufte, bezogene oder verlassene Liegenschaft',
    'un immobile comprato o venduto durante l’anno, o in cui ti sei trasferito o che hai lasciato',
  ),
  part_let: t(
    'a home partly let or let for holidays',
    'un logement loué en partie ou en location de vacances',
    'eine teilweise vermietete oder als Ferienwohnung vermietete Wohnung',
    'un’abitazione in parte locata o affittata per le vacanze',
  ),
  business: t(
    'a property used for a business',
    'un immeuble utilisé pour une activité',
    'eine für einen Betrieb genutzte Liegenschaft',
    'un immobile usato per un’attività',
  ),
  works: t(
    'works that add value, demolition or works on a listed building',
    'des travaux à plus-value, une démolition ou des travaux sur un monument historique',
    'wertvermehrende Arbeiten, einen Abbruch oder Arbeiten an einem denkmalgeschützten Gebäude',
    'lavori che aumentano il valore, una demolizione o lavori su un edificio protetto',
  ),
  subsidy: t(
    'a subsidy for works or a subsidised home (HLM, HBM, HM, épargne logement)',
    'une subvention pour travaux ou un logement subventionné (HLM, HBM, HM, épargne logement)',
    'eine Subvention für Arbeiten oder eine subventionierte Wohnung (HLM, HBM, HM, épargne logement)',
    'un sussidio per lavori o un’abitazione sussidiata (HLM, HBM, HM, épargne logement)',
  ),
  carried: t(
    'costs carried over from earlier years (frais immobiliers reportés)',
    'des frais immobiliers reportés des années précédentes',
    'aus früheren Jahren vorgetragene Kosten (frais immobiliers reportés)',
    'spese riportate da anni precedenti (frais immobiliers reportés)',
  ),
  usufruct: t(
    'a usufruct or a right of residence (usufruit, droit d’habitation)',
    'un usufruit ou un droit d’habitation',
    'eine Nutzniessung oder ein Wohnrecht (usufruit, droit d’habitation)',
    'un usufrutto o un diritto di abitazione (usufruit, droit d’habitation)',
  ),
};

/**
 * The household's property in Geneva, from the answers (profile.special, profile.swiss_property,
 * its owner, since when, its age, what is special about it, whether it is in the commune of a
 * property let) and the values of its documents (the AFC's letter or avis de taxation immobilier,
 * the management account, the upkeep invoices and PPE charges, the mortgage statement), or the
 * user's own figures until they are in (plan.property_*, plan.mortgage_*), flagged as estimates.
 * Answers still open are `missing`; what the simple case doesn't cover is in the input's
 * `unsupported` (fail closed), or the questionnaire already says it isn't supported. No input
 * without one.
 */
export function propertyFromFacts(
  taxYear: number,
  allFacts: readonly Fact[],
  documents: readonly VaultDocument[],
  people: readonly EnginePerson[],
  notes: Text[] = [],
): { input?: SwissPropertyInput; missing: Text[]; mortgage: WealthItemInput[] } {
  const note = (x: Text) => notes.some((n) => n.en === x.en) || notes.push(x);
  const facts = factsOfYear(taxYear, allFacts, documents, () => undefined);
  const answer = (key: string, person: Fact['person'] = 'household') =>
    facts.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const none = { missing: [], mortgage: [] };
  const special = answer('profile.special');
  if (!Array.isArray(special) || !special.includes('real_estate')) return none;
  const what = answer('profile.swiss_property');
  const owner = answer('profile.swiss_property_owner');
  // Another canton, several properties, something else, shared with someone outside the
  // household: the questionnaire says it isn't supported yet, and the property is left out.
  if (what === 'other_canton' || what === 'several' || what === 'other' || owner === 'others') {
    return none;
  }
  const own = what === 'own_house' || what === 'own_flat';
  const since = answer('profile.swiss_property_since');
  const old = answer('profile.swiss_property_old');
  const specials = answer('profile.swiss_property_special');
  const loan = answer('profile.swiss_property_loan');
  const otherCommune = answer('profile.swiss_property_other_commune');
  const open =
    what === undefined ||
    owner === undefined ||
    typeof old !== 'boolean' ||
    !Array.isArray(specials) ||
    typeof loan !== 'boolean' ||
    (own && typeof since !== 'number') ||
    (!own && typeof otherCommune !== 'boolean');
  if (open) {
    return {
      missing: [
        t(
          'the questions about your property in Geneva',
          'les questions sur votre immeuble à Genève',
          'die Fragen zu deiner Liegenschaft in Genf',
          'le domande sul tuo immobile a Ginevra',
        ),
      ],
      mortgage: [],
    };
  }
  if (specials.some((v) => PROPERTY_SPECIAL[String(v)]) || (!own && otherCommune === true)) {
    return none;
  }
  const couple = people.length > 1;
  const whose: SwissPropertyInput['owner'] =
    owner === 'p2' && couple ? 'p2' : owner === 'both' && couple ? 'household' : 'p1';

  // Outside the simple case, from the other answers (fail closed).
  const unsupported: Text[] = [];
  if (people.some((p) => answer('profile.taxed_at_source', p) === true)) {
    unsupported.push(
      t(
        'A property in Geneva of someone taxed at source: the source-tax directives make the ordinary taxation afterwards (TOU) compulsory for an owner (ge-2026-source-directives p. 6 and 51), which Taxpresso doesn’t prepare yet with a property, so no tax is computed.',
        `Un immeuble à Genève d’une personne imposée à la source${NB}: les directives de l’impôt à la source rendent la taxation ordinaire ultérieure (TOU) obligatoire pour un propriétaire (ge-2026-source-directives p. 6 et 51), ce que Taxpresso ne prépare pas encore avec un immeuble${NB}; aucun impôt n’est donc calculé.`,
        'Eine Liegenschaft in Genf einer an der Quelle besteuerten Person: die Quellensteuer-Richtlinien machen die nachträgliche ordentliche Veranlagung (TOU) für Eigentümer obligatorisch (ge-2026-source-directives p. 6 et 51), was Taxpresso mit einer Liegenschaft noch nicht vorbereitet, deshalb wird keine Steuer berechnet.',
        'Un immobile a Ginevra di una persona tassata alla fonte: le direttive sull’imposta alla fonte rendono obbligatoria la tassazione ordinaria ulteriore (TOU) per un proprietario (ge-2026-source-directives p. 6 e 51), cosa che Taxpresso non prepara ancora con un immobile, quindi non viene calcolata alcuna imposta.',
      ),
    );
  }
  if (own && typeof since === 'number' && since >= taxYear) {
    unsupported.push(
      t(
        `Your home in Geneva: you started living in it in ${since}, so ${taxYear} is not a whole year in it (the rental value counts from the move). Taxpresso can’t prepare that yet, so no tax is computed.`,
        `Votre logement à Genève${NB}: vous l’occupez depuis ${since}, ${taxYear} n’y est donc pas une année entière (la valeur locative compte dès l’emménagement). Taxpresso ne peut pas encore le préparer, aucun impôt n’est donc calculé.`,
        `Deine Wohnung in Genf: du wohnst seit ${since} darin, ${taxYear} ist also kein ganzes Jahr darin (der Eigenmietwert zählt ab dem Einzug). Taxpresso kann das noch nicht vorbereiten, deshalb wird keine Steuer berechnet.`,
        `La tua abitazione a Ginevra: hai iniziato ad abitarci nel ${since}, quindi ${taxYear} non è un anno intero (il valore locativo conta dal trasloco). Taxpresso non può ancora prepararlo, quindi non viene calcolata alcuna imposta.`,
      ),
    );
  }

  // The values of its documents (in francs), each document once.
  const kinds = new Map(documents.map((d) => [d.id, d.kind]));
  const fromDocuments = (key: string, kind: DocumentKind[]): Amount | undefined =>
    amountOf(
      facts.filter(
        (f) =>
          f.key === key &&
          f.instance !== undefined &&
          kind.includes(kinds.get(f.instance) as DocumentKind),
      ),
    );
  /** A value the AFC sets for the year: one document's (the latest added), never added up. */
  const single = (key: string, kind: DocumentKind[]): Amount | undefined => {
    const order = documents.map((d) => d.id);
    const own = facts.filter(
      (f) =>
        f.key === key &&
        f.instance !== undefined &&
        kind.includes(kinds.get(f.instance) as DocumentKind),
    );
    const last = own.reduce<string | undefined>(
      (best, f) =>
        best === undefined || order.indexOf(f.instance!) > order.indexOf(best) ? f.instance : best,
      undefined,
    );
    return amountOf(own.filter((f) => f.instance === last));
  };
  /** The user's own figure, in francs, as an estimate. */
  const plan = (key: string): Amount | undefined => {
    const a = amountOf(
      facts.filter((x) => x.key === key && x.person === 'household' && typeof x.value === 'number'),
    );
    return a && a.value > 0 ? { ...a, status: 'estimate' as const } : undefined;
  };
  const value = single('property.tax_value', ['property_values']) ?? plan('plan.property_value');
  const out: SwissPropertyInput = {
    owner: whose,
    use: own ? 'own_home' : 'let',
    ...(what === 'own_house' ? { kind: 'house' as const } : {}),
    ...(what === 'own_flat' ? { kind: 'flat' as const } : {}),
    ...(own && typeof since === 'number' ? { since } : {}),
    old,
    ...(value ? { value } : {}),
    ...(unsupported.length ? { unsupported } : {}),
  };
  if (own) {
    const rv =
      single('property.rental_value', ['property_values']) ?? plan('plan.property_rental_value');
    if (rv) out.rentalValue = rv;
    const upkeep = fromDocuments('property.upkeep', [
      'property_upkeep_invoices',
      'ppe_charges_statement',
    ]);
    if (upkeep) out.upkeep = upkeep;
  } else {
    const rents =
      fromDocuments('property.rents', ['property_rent_statement']) ?? plan('plan.property_rent');
    if (rents) out.rents = rents;
    // The management account's costs and any upkeep invoices of the year, added up.
    const costs = [
      fromDocuments('property.costs', ['property_rent_statement']),
      fromDocuments('property.upkeep', ['property_upkeep_invoices', 'ppe_charges_statement']),
    ].filter((a): a is Amount => !!a);
    if (costs.length) {
      out.upkeep = {
        value: costs.reduce((s, a) => s + a.value, 0),
        status: weakest(costs),
        facts: costs.flatMap((a) => a.facts ?? []),
      };
    }
  }
  // The mortgage: its statement (E1 55.20, read with the état des titres), or until it is in, the
  // user's rough figures as estimates. Its interest is the financing the taux d'effort looks at.
  const mortgage: WealthItemInput[] = [];
  if (loan === true) {
    const statement = documents.some(
      (d) =>
        d.kind === 'mortgage_statement' &&
        !d.replacedBy &&
        facts.some((f) => f.instance === d.id && f.key === 'debt.interest'),
    );
    const interest = statement
      ? fromDocuments('debt.interest', ['mortgage_statement'])
      : plan('plan.mortgage_interest');
    if (interest) out.mortgageInterest = interest;
    if (!statement) {
      const balance = plan('plan.mortgage_balance');
      const source = `ge-2025-declaration-specimen p. 3, 4 and 19 (E1, 55.20); ge-2025-guide-declaration-pp p. 37`;
      if (balance) {
        mortgage.push({
          code: '55.20',
          part: 'wealth_deduction',
          person: 'household',
          centimes: balance.value,
          taxes: ['icc'],
          estimate: true,
          complete: true,
          label: t(
            'Mortgage, your rough figure',
            'Dettes hypothécaires, votre estimation',
            'Hypothek, deine ungefähre Zahl',
            'Ipoteca, la tua cifra approssimativa',
          ),
          source,
        });
      }
      if (interest) {
        mortgage.push({
          code: '55.20',
          part: 'deduction',
          person: 'household',
          centimes: interest.value,
          taxes: ['icc', 'ifd'],
          estimate: true,
          complete: true,
          label: t(
            'Mortgage interest, your rough figure',
            'Intérêts hypothécaires, votre estimation',
            'Hypothekarzinsen, deine ungefähre Zahl',
            'Interessi ipotecari, la tua cifra approssimativa',
          ),
          source,
        });
      }
      if (!balance && !interest) {
        note(
          t(
            'Your mortgage: no statement and no rough figure yet, so neither the debt nor its interest is counted. The taxes are higher than they will be.',
            `Votre hypothèque${NB}: ni relevé ni montant approximatif pour l’instant, ni la dette ni ses intérêts ne sont donc comptés. Les impôts sont plus élevés qu’ils ne le seront.`,
            'Deine Hypothek: noch kein Auszug und keine ungefähre Zahl, deshalb werden weder die Schuld noch ihre Zinsen gezählt. Die Steuern sind höher, als sie sein werden.',
            'La tua ipoteca: non c’è ancora un estratto né un dato approssimativo, quindi non sono conteggiati né il debito né i suoi interessi. Le imposte sono più alte di quanto saranno.',
          ),
        );
      }
    }
  }
  return { input: out, missing: [], mortgage };
}

/** The pillar of each kind of attestation of a lump sum. */
const CAPITAL_KINDS: Partial<Record<DocumentKind, CapitalBenefitInput['pillar']>> = {
  lpp_capital_attestation: 'pillar2',
  pillar3a_capital_attestation: 'pillar3a',
};

const REASONS: readonly CapitalReason[] = [
  'retirement',
  'home',
  'self_employment',
  'leaving',
  'other',
];

/**
 * The household's lump sums of the year, one per attestation (capital.amount, capital.date,
 * capital.reason), with the answers that decide whether Taxpresso can tax them: a salary taxed at
 * source, an arrival from abroad. Undefined when there is none.
 */
export function capitalFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  people: readonly EnginePerson[],
  notes: Text[] = [],
): CapitalInput | undefined {
  const note = (x: Text) => notes.some((n) => n.en === x.en) || notes.push(x);
  const year = factsOfYear(taxYear, facts, documents, () => undefined);
  const docs = new Map(documents.map((d) => [d.id, d]));
  const owner = (p: Fact['person']): EnginePerson | undefined =>
    p === 'p1' || p === 'p2' ? p : people.length === 1 ? 'p1' : undefined;
  const benefits: CapitalBenefitInput[] = [];
  const instances = [
    ...new Set(year.filter((f) => f.key === 'capital.amount').map((f) => f.instance)),
  ];
  for (const instance of instances) {
    const doc = instance ? docs.get(instance) : undefined;
    const pillar = doc?.kind ? CAPITAL_KINDS[doc.kind] : undefined;
    const own = year.filter((f) => f.key === 'capital.amount' && f.instance === instance);
    for (const person of new Set(own.map((f) => owner(f.person)))) {
      if (!pillar || !person) continue;
      const amount = amountOf(own.filter((f) => owner(f.person) === person));
      if (!amount) continue;
      const read = (key: string) =>
        year.find((f) => f.key === key && f.instance === instance && owner(f.person) === person)
          ?.value;
      const date = read('capital.date');
      const reason = read('capital.reason');
      benefits.push({
        ...(instance ? { id: instance } : {}),
        person,
        pillar,
        amount,
        ...(typeof date === 'string' ? { date } : {}),
        ...(typeof reason === 'string' && REASONS.includes(reason as CapitalReason)
          ? { reason: reason as CapitalReason }
          : {}),
      });
    }
  }
  // An answer the user gave, not a suggestion read from a document.
  const answer = (key: string, person: Fact['person']) =>
    year.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const said = people.filter((p) => {
    const v = answer('profile.pension_capital', p);
    return Array.isArray(v) && v.length > 0;
  });
  if (said.some((p) => !benefits.some((b) => b.person === p))) {
    note({
      en: 'Pension capital: no attestation read yet for a lump sum you said you received, so its separate tax is not computed for it.',
      fr: `Prestations en capital${NB}: aucune attestation lue pour un capital que vous avez dit avoir reçu, son impôt séparé n’est donc pas calculé.`,
      de: 'Kapitalleistungen der Vorsorge: noch keine Bescheinigung für eine Kapitalleistung gelesen, die du laut eigener Angabe erhalten hast, deshalb wird ihre separate Steuer dafür nicht berechnet.',
      it: 'Prestazioni in capitale: non è ancora stata letta un’attestazione per un capitale che hai detto di aver ricevuto, quindi la sua imposta separata non è calcolata.',
    });
  }
  if (!benefits.length) return undefined;
  const atSource = people.filter((p) => answer('profile.taxed_at_source', p) === true);
  return {
    benefits,
    ...(atSource.length ? { atSource } : {}),
    ...(answer('profile.moved', 'household') === 'from_abroad' ? { arrivedFromAbroad: true } : {}),
  };
}
