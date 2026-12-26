// From the ledger to the household input (SPEC.md section 7: "Inputs: the current ledger view"),
// the part every canton shares (docs/design/cantons.md, section 1): the answers to the shared
// questions and the values of the documents every canton asks for. Pure: facts and documents in,
// the household input out, with every value's facts and status carried along, so the result flags
// what is an estimate and what still needs the user's OK. Values the user confirmed (stated) or
// that came from a barcode (verified) count as such; extracted values are used but flagged "Needs
// your OK"; estimates are flagged "Estimate". Each canton reads its own answers (the commune and
// what only it asks) and its form's wealth, and words what it can't take on its own lines.
import type { Fact, FactStatus, FactValue, Owner, VaultDocument } from '@taxpresso/ledger';
import type { SelfEmploymentLaw } from '../business/in-canton.js';
import { businessFromFacts } from '../business/ledger.js';
import { capitalFromFacts } from '../capital/ledger.js';
import type { OwnHomeLaw } from '../property/home.js';
import { pensionFundAssumed } from '../pension/pillar3a.js';
import { homeFromFacts } from '../property/home-ledger.js';
import type {
  Amount,
  CapitalInput,
  ChildInput,
  EmploymentInput,
  EnginePerson,
  HouseholdAmounts,
  HouseholdInput,
  InputStatus,
  MovableAsset,
  PeriodInput,
  PersonInput,
  Text,
} from './types.js';
import { text as t } from './text.js';

const NB = ' ';

/** What a canton's reading of the ledger gives. */
export interface HouseholdReading {
  /** The household without the canton's own part (`cantonal`), or null when answers are missing. */
  input: Omit<HouseholdInput, 'cantonal'> | null;
  /** What must be answered before anything can be computed. */
  missing: Text[];
  /** How the ledger was read: what was left out or assumed. */
  notes: Text[];
  /** What the household said it has and no amount can be taken for: the tax result says it. */
  leftOut: Text[];
}

/** Alimony and child support received: income (ch-na-law-lifd p. 19, art. 23 let. f). */
const alimonyReceived = (line: Text): Text => ({
  en: `The alimony or child support you receive (contribution d’entretien): Taxpresso can’t take its amount yet, so it is not in this tax. What you get for yourself and for children who are minors is income for the federal tax (LIFD art. 23 let. f), and it has its line on your form (${line.en}).`,
  fr: `La pension alimentaire ou la contribution d’entretien que vous recevez${NB}: Taxpresso ne peut pas encore en reprendre le montant, il n’est donc pas dans cet impôt. Ce que vous recevez pour vous et pour vos enfants mineurs est un revenu pour l’impôt fédéral (LIFD art. 23 let. f), et a sa ligne sur votre formulaire (${line.fr}).`,
  de: `Die Unterhaltsbeiträge, die du erhältst (contribution d’entretien): Taxpresso kann den Betrag noch nicht übernehmen, er ist also nicht in dieser Steuer. Was du für dich und für minderjährige Kinder erhältst, ist bei der direkten Bundessteuer Einkommen (LIFD art. 23 let. f) und hat eine Zeile in deinem Formular (${line.de}).`,
  it: `Gli alimenti che ricevi (contribution d’entretien): Taxpresso non può ancora riprenderne l’importo, quindi non sono in questa imposta. Quello che ricevi per te e per i figli minorenni è reddito per l’imposta federale (LIFD art. 23 let. f) e ha una riga nel tuo modulo (${line.it}).`,
});

/** Alimony and child support paid: a deduction (ch-na-law-lifd p. 25, art. 33 al. 1 let. c). */
const alimonyPaid = (line: Text): Text => ({
  en: `The alimony or child support you pay (contribution d’entretien): Taxpresso can’t take its amount yet, so it is not deducted in this tax. The federal tax deducts what you pay a divorced or separated spouse, and the other parent for children who are minors (LIFD art. 33 al. 1 let. c); it has its line on your form (${line.en}).`,
  fr: `La pension alimentaire ou la contribution d’entretien que vous versez${NB}: Taxpresso ne peut pas encore en reprendre le montant, il n’est donc pas déduit dans cet impôt. L’impôt fédéral déduit ce que vous versez à un conjoint divorcé ou séparé, et à l’autre parent pour des enfants mineurs (LIFD art. 33 al. 1 let. c)${NB}; cela a sa ligne sur votre formulaire (${line.fr}).`,
  de: `Die Unterhaltsbeiträge, die du zahlst (contribution d’entretien): Taxpresso kann den Betrag noch nicht übernehmen, er ist in dieser Steuer also nicht abgezogen. Bei der direkten Bundessteuer abziehbar ist, was du einem geschiedenen oder getrennten Ehegatten zahlst, und dem anderen Elternteil für minderjährige Kinder (LIFD art. 33 al. 1 let. c); in deinem Formular gibt es dafür eine Zeile (${line.de}).`,
  it: `Gli alimenti che versi (contribution d’entretien): Taxpresso non può ancora riprenderne l’importo, quindi non sono dedotti in questa imposta. L’imposta federale deduce quello che versi a un coniuge divorziato o separato, e all’altro genitore per i figli minorenni (LIFD art. 33 al. 1 let. c); c’è una riga nel tuo modulo (${line.it}).`,
});

export interface CantonReading {
  /** Whether the canton has official values for the tax year. */
  isTaxYear(taxYear: number): boolean;
  /** The commune of the answer, as the canton's engine takes it; undefined when not one of its own. */
  commune(answer: FactValue | undefined, taxYear: number): string | number | undefined;
  /** The canton's lines for alimony and child support, received and paid (HouseholdReading.leftOut). */
  alimonyLines: { received: Text; paid: Text };
  /**
   * Unemployment benefits on their own line (Zurich, 140/141) rather than with the other benefits
   * replacing a salary (Geneva, 11.50).
   */
  unemploymentApart?: boolean;
  /**
   * With `unemploymentApart`, the kinds of benefits (replacement.type) on that line: unemployment
   * alone by default; Vaud's 200 also takes the allowances for military service (APG).
   */
  unemploymentKinds?: readonly string[];
  /**
   * The canton's rules take a year of arrival from abroad or of departure abroad (./part-year.ts):
   * the day is read, and asked for when it isn't answered.
   */
  partYear?: boolean;
  /**
   * What the canton's documents say about the home its owners live in (../property/home.ts): the
   * answers and documents about it are read, and asked for while they are open.
   */
  home?: OwnHomeLaw;
  /**
   * What the canton's documents say about self-employment, the simple case
   * (../business/in-canton.ts). Without it, no business is read.
   */
  business?: SelfEmploymentLaw;
  /**
   * The canton's rules tax lump sums from the 2nd pillar and pillar 3a (../capital/in-canton.ts):
   * their attestations and the answers about them are read. Without it, none is.
   */
  lumpSum?: boolean;
}

const statusOf = (s: FactStatus): InputStatus => (s === 'computed' ? 'verified' : s);

/** The least sure of several statuses: extracted, then estimate, then stated, then verified. */
function worst(statuses: InputStatus[]): InputStatus {
  for (const s of ['extracted', 'estimate', 'stated'] as const) if (statuses.includes(s)) return s;
  return 'verified';
}

/** Salary certificate boxes 1 to 7, whose sum is box 8 (ge-2025-declaration-specimen p. 5). */
const BOXES_1_TO_7 = [
  'salary.base',
  'salary.board_lodging',
  'salary.company_car',
  'salary.other_fringe',
  'salary.non_periodic',
  'salary.capital',
  'salary.participations',
  'salary.board_fees',
  'salary.other_benefits',
] as const;

/** The sum of the money facts, with their least sure status and their ids. */
export function amountOf(facts: readonly Fact[]): Amount | undefined {
  const money = facts.filter((f) => typeof f.value === 'number');
  if (!money.length) return undefined;
  return {
    value: money.reduce((s, f) => s + (f.value as number), 0),
    status: worst(money.map((f) => statusOf(f.status))),
    facts: money.map((f) => f.id),
  };
}

/** Two amounts together, with the least sure status. */
function plus(a: Amount | undefined, b: Amount): Amount {
  if (!a) return b;
  return {
    value: a.value + b.value,
    status: worst([a.status ?? 'stated', b.status ?? 'stated']),
    facts: [...(a.facts ?? []), ...(b.facts ?? [])],
    ...(a.complete === false || b.complete === false ? { complete: false } : {}),
  };
}

/** The ledger facts that count for the tax year: values from documents of another year are left out. */
export function factsOfYear(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  note: (x: Text) => void,
): Fact[] {
  const otherYear = new Set(
    documents.filter((d) => d.taxYear !== undefined && d.taxYear !== taxYear).map((d) => d.id),
  );
  return facts.filter((f) => {
    if (f.source.docId && otherYear.has(f.source.docId)) {
      note(
        t(
          'Values from documents of another tax year are left out.',
          `Les montants de documents d’une autre année fiscale sont laissés de côté.`,
          'Werte aus Dokumenten eines anderen Steuerjahres werden weggelassen.',
          'I valori di documenti di un altro anno fiscale sono tralasciati.',
        ),
      );
      return false;
    }
    return true;
  });
}

/**
 * Share of a gross salary assumed to remain after social insurance and pension fund contributions,
 * when only the gross is known. A product assumption the user sees and can replace with their net
 * salary; not a tax constant.
 */
export const NET_SHARE_OF_GROSS_BP = 8800;

/** What an assumed amount of health premiums rests on: no fact of the user's. */
export const ASSUMED_PREMIUMS = 'assumed:health.premiums';

/**
 * Health premiums of a year for a household that hasn't given them yet: what the federal tax
 * calculator puts down before its user changes anything (ch-na-simulateur-fiscal; recorded in
 * test/golden/estv/premiums.json), CHF 380 a month for an adult and CHF 100 for a child. Everyone
 * living in Switzerland pays them, and without any the tax comes out several hundred francs too
 * high. Only for an estimate and the plans' savings, never a value to file; each canton's own limit
 * applies.
 */
export const assumedPremiums = (adults: number, children: number): Amount => ({
  value: (adults * 380_00 + children * 100_00) * 12,
  status: 'estimate',
  facts: [ASSUMED_PREMIUMS],
});

/** Nothing is known of the household's deductions, but for premiums nobody gave. */
export const onlyAssumed = (household: HouseholdAmounts | undefined): boolean =>
  Object.entries(household ?? {}).every(
    ([k, a]: [string, Amount | undefined]) =>
      !a || (k === 'healthPremiums' && a.facts?.[0] === ASSUMED_PREMIUMS),
  );

export function householdFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  canton: CantonReading,
): HouseholdReading {
  const missing: Text[] = [];
  const notes: Text[] = [];
  const leftOut: Text[] = [];
  const note = (x: Text) => notes.some((n) => n.en === x.en) || notes.push(x);
  if (!canton.isTaxYear(taxYear)) {
    return {
      input: null,
      missing: [
        t(
          `Tax year ${taxYear} is not supported.`,
          `L’année fiscale ${taxYear} n’est pas prise en charge.`,
          `Das Steuerjahr ${taxYear} wird nicht unterstützt.`,
          `L’anno fiscale ${taxYear} non è supportato.`,
        ),
      ],
      notes,
      leftOut,
    };
  }

  const counted = factsOfYear(taxYear, facts, documents, note);
  const answer = (key: string) =>
    counted.find((f) => f.key === key && f.person === 'household')?.value;
  const of = (key: string, person?: Owner) =>
    counted.filter((f) => f.key === key && (person === undefined || f.person === person));
  // A rough yearly figure the user gave for a person's income (plan.*), as an estimate; 0 is none.
  const rough = (key: string, person: Owner): Amount | undefined => {
    const a = amountOf(of(key, person).filter((f) => typeof f.value === 'number' && f.value > 0));
    return a ? { ...a, status: 'estimate' } : undefined;
  };

  const status = answer('profile.civil_status');
  const commune = canton.commune(answer('profile.commune'), taxYear);
  if (status === undefined)
    missing.push(
      t('your civil status', 'votre état civil', 'dein Zivilstand', 'il tuo stato civile'),
    );
  if (commune === undefined) {
    missing.push(
      t(
        'your commune on 31 December',
        'votre commune au 31 décembre',
        'deine Gemeinde am 31. Dezember',
        'il tuo comune al 31 dicembre',
      ),
    );
  }
  if (missing.length || commune === undefined) return { input: null, missing, notes, leftOut };

  const couple = status === 'married' || status === 'registered_partnership';
  const civilStatus: HouseholdInput['civilStatus'] = couple
    ? 'married'
    : (status as 'single' | 'separated' | 'divorced' | 'widowed');
  const ids: EnginePerson[] = couple ? ['p1', 'p2'] : ['p1'];

  // Children.
  const count = Number(answer('profile.children_count') ?? 0);
  const custody = answer('profile.children_custody');
  const children: ChildInput[] = [];
  if (count > 0 && custody === 'elsewhere') {
    note(
      t(
        'Your children live elsewhere: they are not counted as family charges here.',
        `Vos enfants vivent ailleurs${NB}: ils ne sont pas comptés comme charges de famille ici.`,
        'Deine Kinder leben anderswo: Sie werden hier nicht als Familienlasten gezählt.',
        'I tuoi figli vivono altrove: qui non sono contati come oneri familiari.',
      ),
    );
  } else {
    for (let i = 0; i < count; i++)
      children.push({ custody: custody === 'shared' ? 'shared' : 'full' });
  }
  // Shared custody without a partner: child support, and without it who earns more, decide who
  // gets the parental scale and the child deductions (ch-na-circulaire-30-epoux-famille p. 24).
  const support =
    count > 0 && custody === 'shared' && !couple ? answer('profile.child_support') : undefined;
  const sharing: Pick<HouseholdInput, 'childSupport' | 'ifdParentalScale'> =
    support === 'i_receive'
      ? { childSupport: 'receives' }
      : support === 'i_pay'
        ? { childSupport: 'pays' }
        : support === 'none_i_earn_more'
          ? { childSupport: 'none', ifdParentalScale: true }
          : support === 'none_other_earns_more'
            ? { childSupport: 'none', ifdParentalScale: false }
            : support === 'none_unsure'
              ? { childSupport: 'none' }
              : {};
  // Alimony and child support amounts have no key yet: the result itself says which way they are
  // missing (income received, a deduction paid), with the federal rule and the form's line.
  const payments = answer('profile.payments');
  const receivesAlimony =
    support === 'i_receive' ||
    counted.some(
      (f) =>
        f.key === 'profile.income_sources' && Array.isArray(f.value) && f.value.includes('alimony'),
    );
  const paysAlimony =
    support === 'i_pay' || (Array.isArray(payments) && payments.includes('alimony_paid'));
  if (receivesAlimony) leftOut.push(alimonyReceived(canton.alimonyLines.received));
  if (paysAlimony) leftOut.push(alimonyPaid(canton.alimonyLines.paid));

  const people: PersonInput[] = ids.map((id) => {
    // One employment per salary certificate (the instance is the document id): any certificate
    // with its total (box 8) or one of the boxes it adds up.
    const certs = new Set(
      [...of('salary.gross', id), ...BOXES_1_TO_7.flatMap((k) => of(k, id))].map(
        (f) => f.instance ?? f.id,
      ),
    );
    const box = (key: string, doc: string) =>
      amountOf(of(key, id).filter((f) => (f.instance ?? f.id) === doc));
    const tick = (key: string, doc: string) =>
      of(key, id).some((f) => (f.instance ?? f.id) === doc && f.value === true);
    const employments: EmploymentInput[] = [...certs].map((doc) => {
      let gross = box('salary.gross', doc);
      if (!gross) {
        // Box 8 not read: it is the sum of boxes 1 to 7 (ge-2025-declaration-specimen p. 5).
        gross = amountOf(
          BOXES_1_TO_7.flatMap((k) => of(k, id).filter((f) => (f.instance ?? f.id) === doc)),
        )!;
        note(
          t(
            'A salary certificate’s total (box 8) isn’t read: Taxpresso adds up boxes 1 to 7, as box 8 does. Check the total on the certificate.',
            `Le total d’un certificat de salaire (chiffre 8) n’est pas lu${NB}: Taxpresso additionne les chiffres 1 à 7, comme le chiffre 8. Vérifiez le total sur le certificat.`,
            'Das Total eines Lohnausweises (Ziffer 8) wird nicht gelesen: Taxpresso zählt die Ziffern 1 bis 7 zusammen, wie Ziffer 8. Prüfe das Total auf dem Ausweis.',
            'Il totale di un certificato di salario (cifra 8) non viene letto: Taxpresso somma le cifre da 1 a 7, come fa la cifra 8. Controlla il totale sul certificato.',
          ),
        );
      }
      const e: EmploymentInput = { id: doc, gross };
      const social = box('salary.social_contributions', doc);
      const lpp = box('salary.lpp_ordinary', doc);
      const buy = box('salary.lpp_buyin', doc);
      if (social) e.socialContributions = social;
      if (lpp) e.pensionFund = lpp;
      if (buy) e.pensionBuyIn = buy;
      if (tick('salary.canteen', doc)) e.canteen = true;
      if (tick('salary.free_transport', doc)) e.freeTransport = true;
      return e;
    });
    // Before the salary certificate is in: the user's rough figure, as an estimate. A salary is taxed
    // after its social insurance and pension fund contributions: a net figure is taken as it is, a
    // gross one at the share the savings plans assume, so the first tax is the one the plans start
    // from.
    if (!employments.length) {
      const gross = rough('plan.gross_salary', id);
      const net = rough('plan.net_salary', id);
      if (net) {
        const off = gross ? gross.value - net.value : 0;
        employments.push(
          gross && off >= 0
            ? { gross, socialContributions: { ...net, value: off } }
            : { gross: net },
        );
        note(
          t(
            'No salary certificate yet: your rough net salary is used as an estimate.',
            `Pas encore de certificat de salaire${NB}: votre salaire net approximatif est utilisé comme estimation.`,
            'Noch kein Lohnausweis: Dein ungefährer Nettolohn wird als Schätzung verwendet.',
            'Ancora nessun certificato di salario: il tuo salario netto approssimativo è usato come stima.',
          ),
        );
      } else if (gross) {
        const left = Math.round((gross.value * NET_SHARE_OF_GROSS_BP) / 10_000);
        employments.push({
          gross,
          socialContributions: { ...gross, value: gross.value - left },
        });
        note(
          t(
            'No salary certificate yet: Taxpresso counts about 88 % of your rough gross salary, what it assumes is left after social insurance and your pension fund. The certificate gives the real figure.',
            `Pas encore de certificat de salaire${NB}: Taxpresso compte environ 88${NB}% de votre salaire brut approximatif, ce qui reste selon lui après les assurances sociales et la caisse de pension. Le certificat donne le vrai montant.`,
            'Noch kein Lohnausweis: Taxpresso rechnet mit rund 88 % deines ungefähren Bruttolohns, dem, was nach seiner Annahme nach den Sozialversicherungen und der Pensionskasse übrig bleibt. Der Lohnausweis gibt die wirkliche Zahl.',
            'Ancora nessun certificato di salario: Taxpresso conta circa l’88 % del tuo salario lordo approssimativo, cioè quanto suppone che resti dopo le assicurazioni sociali e la cassa pensione. Il certificato dà la cifra reale.',
          ),
        );
      }
    }
    const roughSalary = !certs.size && employments.length > 0;
    const p: PersonInput = { id, employments };

    // Benefits not already paid with the salary (replacement.paid_to_employer).
    const viaEmployer = new Set(
      of('replacement.paid_to_employer', id)
        .filter((f) => f.value === true)
        .map((f) => f.instance),
    );
    const benefits = of('replacement.amount', id).filter((f) => !viaEmployer.has(f.instance));
    // Before any benefits attestation is in: the user's rough figure, as an estimate, the rough
    // salary's way (above), with the other benefits: the attestation says which kind they are.
    const roughBenefits = of('replacement.amount', id).length
      ? undefined
      : rough('plan.replacement_income', id);
    if (roughBenefits) {
      p.replacementIncome = roughBenefits;
      note(
        t(
          'No benefits attestation yet: your rough benefits are used as an estimate, until the attestation shows their amount and kind.',
          `Pas encore d’attestation d’indemnités${NB}: vos indemnités approximatives sont utilisées comme estimation, jusqu’à ce que l’attestation en montre le montant et le type.`,
          'Noch keine Bescheinigung über die Taggelder: Deine ungefähren Leistungen werden als Schätzung verwendet, bis die Bescheinigung ihren Betrag und ihre Art zeigt.',
          'Ancora nessuna attestazione delle indennità: le tue indennità approssimative sono usate come stima, finché l’attestazione non ne mostra l’importo e il tipo.',
        ),
      );
    } else if (canton.unemploymentApart) {
      // Unemployment benefits paid directly have their own line; the other benefits theirs.
      const kinds = canton.unemploymentKinds ?? ['unemployment'];
      const unemployment = new Set(
        of('replacement.type', id)
          .filter((f) => kinds.includes(String(f.value)))
          .map((f) => f.instance),
      );
      const fromFund = amountOf(benefits.filter((f) => unemployment.has(f.instance)));
      const other = amountOf(benefits.filter((f) => !unemployment.has(f.instance)));
      if (fromFund) p.unemploymentBenefits = fromFund;
      if (other) p.replacementIncome = other;
    } else {
      const replacement = amountOf(benefits);
      if (replacement) p.replacementIncome = replacement;
    }

    // Pensions by type.
    const typeOf = (doc: string | undefined) =>
      of('pension.type', id).find((f) => f.instance === doc)?.value;
    const pensions = of('pension.amount', id);
    const byType = (ty: string) => amountOf(pensions.filter((f) => typeOf(f.instance) === ty));
    const avs = byType('avs_ai');
    const occupational = byType('occupational');
    const other = amountOf(
      pensions.filter((f) => !['avs_ai', 'occupational'].includes(String(typeOf(f.instance)))),
    );
    if (pensions.some((f) => typeOf(f.instance) === undefined)) {
      note(
        t(
          'A pension of unknown kind is counted as an other pension (autres rentes).',
          `Une rente de type inconnu est comptée parmi les autres rentes.`,
          'Eine Rente unbekannter Art wird als übrige Rente (autres rentes) gezählt.',
          'Una rendita di tipo sconosciuto è contata come altra rendita (autres rentes).',
        ),
      );
    }
    if (avs) p.pensionAvs = avs;
    if (occupational) p.pensionOccupational = occupational;
    if (other) p.pensionOther = other;
    // Before any pension attestation is in: the user's rough figure, as an estimate, counted in
    // full as an other pension (autres rentes), so no deduction for one kind of pension is assumed.
    const roughPension = pensions.length ? undefined : rough('plan.pension_income', id);
    if (roughPension) {
      p.pensionOther = roughPension;
      note(
        t(
          'No pension attestation yet: your rough pension is used as an estimate, counted in full as an other pension, until the attestation shows its amount and kind.',
          `Pas encore d’attestation de rente${NB}: votre rente approximative est utilisée comme estimation, comptée en entier parmi les autres rentes, jusqu’à ce que l’attestation en montre le montant et le type.`,
          'Noch keine Rentenbescheinigung: Deine ungefähre Rente wird als Schätzung verwendet, voll als übrige Rente gezählt, bis die Bescheinigung ihren Betrag und ihre Art zeigt.',
          'Ancora nessuna attestazione della rendita: la tua rendita approssimativa è usata come stima, contata per intero come altra rendita, finché l’attestazione non ne mostra l’importo e il tipo.',
        ),
      );
    }

    // The way to work and lunches away from home: the answers, read only along the questions that
    // apply to them (an amount left from an earlier answer doesn't count).
    const one = (key: string) => of(key, id)[0];
    const way = one('profile.commute');
    const by = way?.value;
    const usable = one('commute.transit_usable');
    if (by === 'public_transport' || by === 'public_transport_long') {
      p.commuteMode = { by: 'public_transport', facts: [way!.id] };
      const paid = amountOf(of('commute.transit_cost', id));
      if (paid) p.commuteCost = paid;
    } else if (by === 'car' || by === 'motorbike') {
      const facts = [way!.id, ...(usable ? [usable.id] : [])];
      if (usable?.value === 'yes' || usable?.value === 'yes_long') {
        p.commuteMode = { by, transitUsable: true, facts };
        const price = amountOf(of('commute.transit_equivalent', id));
        if (price) p.commuteCost = price;
      } else if (usable?.value === 'no') {
        const km = one('commute.distance_km');
        const days = one('commute.drive_days');
        p.commuteMode = {
          by,
          transitUsable: false,
          ...(typeof km?.value === 'number' ? { kmOneWay: km.value } : {}),
          ...(typeof days?.value === 'number' ? { days: days.value } : {}),
          status: worst([km, days].flatMap((f) => (f ? [statusOf(f.status)] : []))),
          facts: [...facts, ...[km, days].flatMap((f) => (f ? [f.id] : []))],
        };
      } else {
        p.commuteMode = { by, facts };
      }
    } else if (by === 'bike' || by === 'walk') {
      p.commuteMode = { by, facts: [way!.id] };
    } else if (by === 'mostly_home') {
      p.commuteMode = { by: 'home', facts: [way!.id] };
    }
    const mealDays = one('meals.days');
    if (by !== undefined && by !== 'mostly_home' && typeof mealDays?.value === 'number') {
      p.mealDays = mealDays.value;
      p.mealFacts = [mealDays.id];
      // Geneva counts meals only when the trip by public transport takes over 2 hours a day
      // (ge-2025-guide-declaration-pp p. 19); the other cantons leave this aside.
      p.mealsIccAllowed =
        by === 'public_transport_long' ||
        ((by === 'car' || by === 'motorbike') && usable?.value === 'yes_long');
    }

    const pillar3a = amountOf(of('pillar3a.paid', id));
    if (pillar3a) p.pillar3a = pillar3a;
    const buyIn = amountOf(of('lpp.buyin', id));
    if (buyIn) p.pensionBuyIn = buyIn;
    const fund = of('plan.has_pension_fund', id)[0]?.value;
    if (typeof fund === 'boolean') p.hasPensionFund = fund;
    // From a rough salary, nothing says it: the plans' assumption, so both count the same tax. With
    // a certificate, its box 10.1 does.
    else if (roughSalary) {
      const sources = of('profile.income_sources', id)[0]?.value;
      const moved = answer('profile.moved');
      p.hasPensionFund = pensionFundAssumed({
        sources: Array.isArray(sources) ? sources.map(String) : undefined,
        grossCentimes: rough('plan.gross_salary', id)?.value,
        partYear: moved === 'from_abroad' || moved === 'leaving_switzerland',
      });
    }
    return p;
  });

  const hh: HouseholdAmounts = {};
  const put = (key: string, field: keyof HouseholdAmounts) => {
    const a = amountOf(of(key, 'household'));
    if (a) hh[field] = a;
  };
  put('health.premiums', 'healthPremiums');
  put('health.subsidy', 'healthSubsidy');
  put('medical.costs', 'medicalCosts');
  put('childcare.costs', 'childcare');
  put('donation.amount', 'donations');

  return {
    input: {
      taxYear,
      commune,
      civilStatus,
      people,
      children,
      ...sharing,
      household: hh,
    },
    missing,
    notes,
    leftOut,
  };
}

/** Box 3 of a salary certificate, and boxes 4 to 7: pay that isn't monthly salary. */
const BOX_3 = ['salary.non_periodic'] as const;
const BOXES_4_TO_7 = [
  'salary.capital',
  'salary.participations',
  'salary.board_fees',
  'salary.other_benefits',
] as const;

/** A year of arrival from abroad or of departure abroad, read from the answers and documents. */
export interface PeriodReading {
  period?: PeriodInput;
  /** The people, each certificate's boxes 3 to 7 read apart. */
  people: PersonInput[];
  missing: Text[];
}

/**
 * The year of arrival from abroad or of departure abroad, from the answers: the move (profile.moved)
 * and each person's day (profile.arrival_date, profile.departure_date). A couple taxed together
 * must have the same day: how a couple is taxed when they came or left on different days is not
 * spelled out (fail closed). A salary certificate that starts before the arrival, or ends after the
 * departure, shows pay for a time abroad that Switzerland may tax at source (fail closed). Each
 * certificate's boxes 3 to 7 are read, for a part year only.
 */
export function periodFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  people: readonly PersonInput[],
): PeriodReading {
  const answer = (key: string, person: Fact['person']) =>
    facts.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const moved = answer('profile.moved', 'household');
  const kind =
    moved === 'from_abroad' ? 'arrival' : moved === 'leaving_switzerland' ? 'departure' : undefined;
  if (!kind) return { people: [...people], missing: [] };
  const arrival = kind === 'arrival';
  const dates = people.map((p) =>
    answer(arrival ? 'profile.arrival_date' : 'profile.departure_date', p.id),
  );
  if (dates.some((d) => typeof d !== 'string')) {
    return {
      people: [...people],
      missing: [
        arrival
          ? {
              en: 'the day you arrived in Switzerland',
              fr: 'le jour de votre arrivée en Suisse',
              de: 'der Tag, an dem du in die Schweiz gezogen bist',
              it: 'il giorno del tuo arrivo in Svizzera',
            }
          : {
              en: 'the day you left Switzerland',
              fr: 'le jour de votre départ de Suisse',
              de: 'der Tag, an dem du die Schweiz verlassen hast',
              it: 'il giorno della tua partenza dalla Svizzera',
            },
      ],
    };
  }
  const date = dates[0] as string;
  const refused: Text[] = [];
  if (dates.some((d) => d !== date)) {
    refused.push(
      arrival
        ? {
            en: 'You and your spouse or partner arrived in Switzerland on different days: the documents don’t say how a couple taxed together is taxed then, so no tax is computed.',
            fr: `Vous et votre conjoint ou partenaire êtes arrivés en Suisse à des dates différentes${NB}: les documents ne disent pas comment un couple imposé ensemble l’est alors, aucun impôt n’est donc calculé.`,
            de: 'Ihr seid nicht am gleichen Tag in die Schweiz gezogen: Die Dokumente sagen nicht, wie ein gemeinsam besteuertes Paar dann besteuert wird, darum wird keine Steuer berechnet.',
            it: 'Tu e il tuo coniuge o partner siete arrivati in Svizzera in giorni diversi: i documenti non dicono come è tassata allora una coppia tassata insieme, quindi non è calcolata alcuna imposta.',
          }
        : {
            en: 'You and your spouse or partner left Switzerland on different days: the documents don’t say how a couple taxed together is taxed then, so no tax is computed.',
            fr: `Vous et votre conjoint ou partenaire avez quitté la Suisse à des dates différentes${NB}: les documents ne disent pas comment un couple imposé ensemble l’est alors, aucun impôt n’est donc calculé.`,
            de: 'Ihr habt die Schweiz nicht am gleichen Tag verlassen: Die Dokumente sagen nicht, wie ein gemeinsam besteuertes Paar dann besteuert wird, darum wird keine Steuer berechnet.',
            it: 'Tu e il tuo coniuge o partner avete lasciato la Svizzera in giorni diversi: i documenti non dicono come è tassata allora una coppia tassata insieme, quindi non è calcolata alcuna imposta.',
          },
    );
  }
  // A certificate for days outside the period: pay for a time abroad (a cross-border worker before
  // arriving or after leaving), which Switzerland taxes at source and Taxpresso doesn't prepare.
  const outside = documents.some(
    (d) =>
      d.kind === 'salary_certificate' &&
      !d.replacedBy &&
      (d.taxYear === undefined || d.taxYear === taxYear) &&
      (arrival
        ? d.periodFrom !== undefined && d.periodFrom < date
        : d.periodTo !== undefined && d.periodTo > date),
  );
  if (outside) {
    refused.push(
      arrival
        ? {
            en: 'A salary certificate starts before the day you arrived: pay for a time you lived abroad and worked in Switzerland is taxed at source, which Taxpresso doesn’t prepare yet, so no tax is computed.',
            fr: `Un certificat de salaire commence avant le jour de votre arrivée${NB}: le salaire d’une période où vous viviez à l’étranger en travaillant en Suisse est imposé à la source, ce que Taxpresso ne prépare pas encore, aucun impôt n’est donc calculé.`,
            de: 'Ein Lohnausweis beginnt vor dem Tag deines Zuzugs: Lohn aus einer Zeit, in der du im Ausland gewohnt und in der Schweiz gearbeitet hast, wird an der Quelle besteuert. Das bereitet Taxpresso noch nicht vor, darum wird keine Steuer berechnet.',
            it: 'Un certificato di salario inizia prima del giorno del tuo arrivo: il salario di un periodo in cui abitavi all’estero e lavoravi in Svizzera è tassato alla fonte, ciò che Taxpresso non prepara ancora, quindi non è calcolata alcuna imposta.',
          }
        : {
            en: 'A salary certificate ends after the day you left: pay for a time you lived abroad and worked in Switzerland is taxed at source, which Taxpresso doesn’t prepare yet, so no tax is computed.',
            fr: `Un certificat de salaire se termine après le jour de votre départ${NB}: le salaire d’une période où vous viviez à l’étranger en travaillant en Suisse est imposé à la source, ce que Taxpresso ne prépare pas encore, aucun impôt n’est donc calculé.`,
            de: 'Ein Lohnausweis endet nach dem Tag deines Wegzugs: Lohn aus einer Zeit, in der du im Ausland gewohnt und in der Schweiz gearbeitet hast, wird an der Quelle besteuert. Das bereitet Taxpresso noch nicht vor, darum wird keine Steuer berechnet.',
            it: 'Un certificato di salario termina dopo il giorno della tua partenza: il salario di un periodo in cui abitavi all’estero e lavoravi in Svizzera è tassato alla fonte, ciò che Taxpresso non prepara ancora, quindi non è calcolata alcuna imposta.',
          },
    );
  }
  const docs = new Set(documents.map((d) => d.id));
  const boxes = (keys: readonly string[], p: PersonInput, e: EmploymentInput) => {
    const a = amountOf(
      facts.filter(
        (f) =>
          keys.includes(f.key) &&
          f.person === p.id &&
          (f.instance ?? f.id) === e.id &&
          (!f.source.docId || docs.has(f.source.docId)),
      ),
    );
    return a && a.value > 0 ? a : undefined;
  };
  return {
    period: { kind, date, ...(refused.length ? { refused } : {}) },
    people: people.map((p) => {
      if (!p.employments) return p;
      return {
        ...p,
        employments: p.employments.map((e) => {
          const once = boxes(BOX_3, p, e);
          const other = boxes(BOXES_4_TO_7, p, e);
          return {
            ...e,
            ...(once ? { nonPeriodic: once } : {}),
            ...(other ? { otherBenefits: other } : {}),
          };
        }),
      };
    }),
    missing: [],
  };
}

/**
 * Accounts, securities and the other movable wealth, read for a canton's lines by the caller (the
 * securities rules are the same in every canton; the extension reads them with the état des titres
 * and puts their totals on the shared household fields).
 */
export interface MovableWealth {
  /** Value on 31 December and gross income, per owner. */
  movable?: readonly MovableAsset[];
  /** Costs, savings interest, life insurance, other assets, private debts and their interest. */
  household?: Pick<
    HouseholdAmounts,
    | 'bankFees'
    | 'savingsInterest'
    | 'lifeInsurancePremiums'
    | 'debtInterest'
    | 'debts'
    | 'lifeInsuranceValue'
    | 'otherAssets'
  >;
  /** How they were read: what was assumed. */
  notes?: readonly Text[];
}

/** What a canton's own answers can read: the household so far, its answers, a note. */
export interface CantonAnswers {
  taxYear: number;
  /** The household read from the shared answers and documents. */
  input: Omit<HouseholdInput, 'cantonal'>;
  /** An answer the user gave (never a value still waiting for their OK), the household's by default. */
  answer: (key: string, person?: Owner) => FactValue | undefined;
  /** An amount the user gave (a money answer, or a child's), with its facts and status. */
  amount: (key: string, person?: Owner) => Amount | undefined;
  /** Adds a note on how the ledger was read, once. */
  note: (x: Text) => void;
}

/**
 * A canton's reading of the ledger (docs/design/cantons.md, section 2): the shared reading's
 * commune and lines, and what only this canton asks (`cantonal`, the household input's canton part).
 */
export interface CantonLedgerReading<Cantonal extends object> extends CantonReading {
  /** The home makes the ordinary assessment after tax at source due, or not: nothing settles it. */
  homeAtSourceOpen?: boolean;
  /** The canton's own part of the household input; undefined or empty when there is none. */
  cantonal(answers: CantonAnswers): Cantonal | undefined;
  /** Ticino: what its tax on a lump sum needs of each person (CapitalInput.annuitant). */
  annuitant?(answers: CantonAnswers): CapitalInput['annuitant'];
}

export interface CantonLedgerInput<Cantonal> {
  input: HouseholdInput<Cantonal> | null;
  missing: Text[];
  notes: Text[];
  /** HouseholdReading.leftOut. */
  leftOut: Text[];
}

/**
 * The ledger read into a canton's household input: the shared answers and documents
 * (householdFromFacts), the canton's own answers, then the movable wealth the caller read.
 */
export function cantonInputFromFacts<Cantonal extends object>(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  canton: CantonLedgerReading<Cantonal>,
  wealth: MovableWealth = {},
): CantonLedgerInput<Cantonal> {
  const {
    input: read,
    missing,
    notes,
    leftOut,
  } = householdFromFacts(taxYear, facts, documents, canton);
  // Part of the year only: its day, and what the certificates show for it. Without the day, no input.
  const part = canton.partYear
    ? periodFromFacts(taxYear, facts, documents, read?.people ?? [])
    : undefined;
  if (!read || part?.missing.length) {
    return {
      input: null,
      missing: [...missing, ...(read && part ? part.missing : [])],
      notes,
      leftOut,
    };
  }
  const input = part?.period ? { ...read, people: part.people, period: part.period } : read;
  const note = (x: Text) => notes.some((n) => n.en === x.en) || notes.push(x);
  const people = input.people.map((p) => p.id);
  const answer = (key: string, person: Owner = 'household') =>
    facts.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const amount = (key: string, person: Owner = 'household') =>
    amountOf(facts.filter((f) => f.key === key && f.person === person));
  // Self-employment, the simple case: each person's business, its answers and its documents.
  const counted = factsOfYear(taxYear, facts, documents, note);
  const self = canton.business
    ? businessFromFacts({ facts: counted, people: input.people, sum: amountOf })
    : undefined;
  for (const n of self?.notes ?? []) note(n);
  if (self?.missing.length) {
    return { input: null, missing: [...missing, ...self.missing], notes, leftOut };
  }
  const own = canton.home
    ? homeFromFacts({
        taxYear,
        law: canton.home,
        facts: counted,
        all: facts,
        documents,
        people: input.people,
        sum: amountOf,
        ...(canton.homeAtSourceOpen ? { atSourceOpen: true } : {}),
      })
    : undefined;
  if (own?.missing.length) {
    return { input: null, missing: [...missing, ...own.missing], notes, leftOut };
  }
  const answers: CantonAnswers = { taxYear, input, answer, amount, note };
  const cantonal = canton.cantonal(answers);
  const lumpSums = canton.lumpSum
    ? capitalFromFacts(taxYear, facts, documents, people, notes)
    : undefined;
  const annuitant = lumpSums ? canton.annuitant?.(answers) : undefined;
  for (const n of wealth.notes ?? []) note(n);
  const household = { ...input.household, ...wealth.household };
  // The user's rough mortgage, with the debts already read, while its statement isn't in.
  for (const k of ['debts', 'debtInterest'] as const) {
    const more = own?.mortgage?.[k];
    if (more) household[k] = plus(household[k], more);
  }
  return {
    input: {
      ...input,
      ...(self ? { people: self.people } : {}),
      household,
      ...(wealth.movable?.length ? { movable: wealth.movable } : {}),
      ...(cantonal !== undefined && Object.keys(cantonal).length ? { cantonal } : {}),
      ...(own?.home ? { home: own.home } : {}),
      ...(lumpSums ? { capital: { ...lumpSums, ...(annuitant ? { annuitant } : {}) } } : {}),
    },
    missing,
    notes,
    leftOut,
  };
}
