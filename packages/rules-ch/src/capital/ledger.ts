// The household's lump sums from the 2nd pillar and pillar 3a, read from the ledger, in every
// canton: one per attestation, with the answers that decide whether Taxpresso can tax them
// (./in-canton.ts; Geneva's engine/capital.ts). The keys are ../keys/capital.ts's.
import type { DocumentKind, Fact, VaultDocument } from '@taxpresso/ledger';
import { amountOf, factsOfYear } from '../core/from-ledger.js';
import type {
  CapitalBenefitInput,
  CapitalInput,
  CapitalReason,
  EnginePerson,
  Text,
} from '../core/types.js';

const NB = '\u00a0';

/** The pillar of each kind of attestation of a lump sum. */
const CAPITAL_KINDS: Partial<Record<DocumentKind, CapitalBenefitInput['pillar']>> = {
  lpp_capital_attestation: 'pillar2',
  pillar3a_capital_attestation: 'pillar3a',
};

/** Roughly what someone took out of each, as they say it, until its attestation is in. */
const ROUGH: readonly [key: string, pillar: CapitalBenefitInput['pillar']][] = [
  ['plan.capital_pillar2', 'pillar2'],
  ['plan.capital_pillar3a', 'pillar3a'],
];

const REASONS: readonly CapitalReason[] = [
  'retirement',
  'home',
  'self_employment',
  'leaving',
  'other',
];

/** What the ledger's reading says when a lump sum was said and its attestation isn't read yet. */
export const CAPITAL_UNREAD: Text = {
  en: 'Pension capital: no attestation read yet for a lump sum you said you received, so its separate tax is not computed for it.',
  fr: `Prestations en capital${NB}: aucune attestation lue pour un capital que vous avez dit avoir reçu, son impôt séparé n’est donc pas calculé.`,
  de: 'Kapitalleistungen der Vorsorge: noch keine Bescheinigung für eine Kapitalleistung gelesen, die du laut eigener Angabe erhalten hast, deshalb wird ihre separate Steuer dafür nicht berechnet.',
  it: 'Prestazioni in capitale: non è ancora stata letta un’attestazione per un capitale che hai detto di aver ricevuto, quindi la sua imposta separata non è calcolata.',
};

/** Said while a rough amount stands for an attestation. */
export const CAPITAL_ROUGH: Text = {
  en: 'Pension capital: the lump sum you said is used as an estimate, counted as paid this year for retirement, a home or self-employment, until its attestation shows the amount, the date and the reason. If you left Switzerland, or it was for another reason, say so: its tax is then not computed.',
  fr: `Prestations en capital${NB}: le capital que vous avez dit est utilisé comme estimation, compté comme versé cette année pour la retraite, un logement ou une activité indépendante, jusqu’à ce que l’attestation en montre le montant, la date et le motif. Si vous avez quitté la Suisse ou si le motif est autre, dites-le${NB}: son impôt n’est alors pas calculé.`,
  de: 'Kapitalleistungen der Vorsorge: Das Kapital, das du genannt hast, wird als Schätzung verwendet und als dieses Jahr für die Pensionierung, Wohneigentum oder eine selbständige Erwerbstätigkeit ausbezahlt gezählt, bis die Bescheinigung Betrag, Datum und Grund zeigt. Wenn du die Schweiz verlassen hast oder der Grund ein anderer ist, sag es: Dann wird die Steuer darauf nicht berechnet.',
  it: 'Prestazioni in capitale: il capitale che hai detto è usato come stima, contato come versato quest’anno per il pensionamento, un’abitazione o un’attività indipendente, finché l’attestazione non ne mostra l’importo, la data e il motivo. Se hai lasciato la Svizzera o il motivo è un altro, dillo: in tal caso la sua imposta non è calcolata.',
};

/** A rough amount someone said, before its attestation is in: no paper to say anything about yet. */
export const saidRoughly = (b: CapitalBenefitInput): boolean => b.amount.status === 'estimate';
/** Where a lump sum's amount comes from: its attestation, or what they said. */
export const lumpSumFrom = (b: CapitalBenefitInput): Text =>
  saidRoughly(b)
    ? {
        en: 'roughly, as you said',
        fr: 'environ, selon ce que vous avez dit',
        de: 'ungefähr, wie du gesagt hast',
        it: 'più o meno, come hai detto',
      }
    : {
        en: 'as on its attestation',
        fr: 'selon son attestation',
        de: 'laut Bescheinigung',
        it: 'secondo l’attestazione',
      };

/**
 * The household's lump sums of the year, one per attestation (capital.amount, capital.date,
 * capital.reason), with the answers that decide whether Taxpresso can tax them: a salary taxed at
 * source, a move during the year. Undefined when there is none.
 */
export function capitalFromFacts(
  taxYear: number,
  facts: readonly Fact[],
  documents: readonly VaultDocument[],
  people: readonly EnginePerson[],
  notes: Text[] = [],
): CapitalInput | undefined {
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
  // No attestation of that pillar yet: the rough amount they said, as an estimate; 0 is none.
  for (const person of people) {
    for (const [key, pillar] of ROUGH) {
      if (benefits.some((b) => b.person === person && b.pillar === pillar)) continue;
      const amount = amountOf(
        year.filter(
          (f) => f.key === key && f.person === person && typeof f.value === 'number' && f.value > 0,
        ),
      );
      if (!amount) continue;
      benefits.push({ person, pillar, amount: { ...amount, status: 'estimate' } });
      if (!notes.some((n) => n.en === CAPITAL_ROUGH.en)) notes.push(CAPITAL_ROUGH);
    }
  }
  // An answer the user gave, not a suggestion read from a document.
  const answer = (key: string, person: Fact['person']) =>
    year.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const said = people.filter((p) => {
    const v = answer('profile.pension_capital', p);
    return Array.isArray(v) && v.length > 0;
  });
  if (
    said.some((p) => !benefits.some((b) => b.person === p)) &&
    !notes.some((n) => n.en === CAPITAL_UNREAD.en)
  ) {
    notes.push(CAPITAL_UNREAD);
  }
  if (!benefits.length) return undefined;
  const atSource = people.filter((p) => answer('profile.taxed_at_source', p) === true);
  const moved = answer('profile.moved', 'household');
  return {
    benefits,
    ...(atSource.length ? { atSource } : {}),
    ...(moved === 'from_abroad' ? { arrivedFromAbroad: true } : {}),
    ...(moved === 'leaving_switzerland' ? { leftSwitzerland: true } : {}),
    ...(moved === 'from_other_canton' ? { moved: 'from_other_canton' as const } : {}),
    ...(typeof moved === 'string' && moved.startsWith('within_')
      ? { moved: 'within_canton' as const }
      : {}),
  };
}
