// The federal deductions (IFD), the same in every canton: each rule takes the federal constants of
// the year (./params.ts) and the household's amounts, and gives a deduction keyed by concept, not by
// a form's code. Each canton puts it on its own line (Geneva: '31.20' for the flat professional
// costs; Zurich: its Bundessteuer column) and records the limits it applied, in the order its form
// computes them. Sources: ch-na-law-lifd (art. 26, 33, 33a, 35, 36), the ESTV circulars of the
// year, Form. 2a (ch-2026-ifd-instructions-personnes-physiques) and ESTV circular 30 on spouses and
// the family (ch-na-circulaire-30-epoux-famille).
import { chf, roundFranc, Trace } from '../core/calc.js';
import { francTotal, type RuleResult } from '../core/items.js';
import type { FormBase } from '../core/items.js';
import {
  donationDeduction,
  flatProfessional,
  pillar3aCapWithoutFund,
  twoEarnerFederal,
} from '../core/rules.js';
import type { Amount, IfdScale, Line, PersonInput, Text } from '../core/types.js';
import type { IfdParams } from './params.js';
import { text as t, say, inEach } from '../core/text.js';

const NB = '\u00a0';
/** ESTV circular 30 on the taxation of spouses and the family: separated parents, the scales. */
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';

/** What a federal deduction is, whatever line the canton's form gives it. */
export type FederalConcept =
  | 'pillar3a'
  | 'professional.flat'
  | 'professional.other'
  | 'commute'
  | 'meals'
  | 'training'
  | 'two_earner'
  | 'insurance'
  | 'debt_interest'
  | 'childcare'
  | 'married'
  | 'medical'
  | 'donations'
  | 'party'
  | 'child';

/** Plain-words notes on federal rules (SPEC.md section 11b). */
export const IFD_NOTE = {
  bikeFlat: {
    en: 'Bike or moped: the federal flat amount is for a year of trips; the federal instructions reduce it for part of a year or part-time work without saying how (Form. 2a 2026 p. 6), so it is counted in full.',
    fr: `Vélo ou cyclomoteur${NB}: le forfait fédéral vaut pour une année de trajets${NB}; les instructions fédérales le réduisent pour une partie de l’année ou un temps partiel sans dire comment (formule 2a 2026 p. 6), il est donc compté en entier.`,
    de: 'Velo oder Mofa: Die Bundespauschale gilt für ein Jahr Fahrten; die Weisungen des Bundes kürzen sie bei einem Teil des Jahres oder Teilzeitarbeit, ohne zu sagen wie (Form. 2a 2026 S. 6), deshalb wird sie voll gezählt.',
    it: 'Bicicletta o ciclomotore: il forfait federale vale per un anno di tragitti; le istruzioni federali lo riducono per una parte dell’anno o per il lavoro a tempo parziale senza dire come (Form. 2a 2026 pag. 6), quindi è contato per intero.',
  },
  childcareAge: {
    en: 'Childcare, federal tax: only the care of a child up to their 14th birthday counts (LIFD art. 33 al. 3; ESTV circular 30). The costs given for a child of 14 or more at the end of the year are not counted here.',
    fr: `Frais de garde, impôt fédéral${NB}: seule compte la garde d’un enfant jusqu’à ses 14 ans (LIFD art. 33 al. 3${NB}; circulaire AFC n° 30). Les frais indiqués pour un enfant de 14 ans ou plus à la fin de l’année ne sont pas comptés ici.`,
    de: 'Kinderbetreuung, Bundessteuer: Es zählt nur die Betreuung eines Kindes bis zu seinem 14. Geburtstag (LIFD art. 33 al. 3; ESTV-Kreisschreiben 30). Die Kosten, die für ein Kind angegeben sind, das am Jahresende 14 oder älter ist, werden hier nicht gezählt.',
    it: 'Custodia dei figli, imposta federale: conta solo la custodia di un figlio fino al suo 14° compleanno (LIFD art. 33 al. 3; circolare AFC 30). Le spese indicate per un figlio di 14 anni o più alla fine dell’anno qui non sono contate.',
  },
  childcareSplit: {
    en: 'Federal tax not computed: the childcare maximum is per child (LIFD art. 33 al. 3), and the childcare you gave for the household is above one child’s maximum, so how it splits between your children decides the deduction. Give what you paid for each child.',
    fr: `Impôt fédéral non calculé${NB}: le maximum des frais de garde est par enfant (LIFD art. 33 al. 3), et les frais de garde indiqués pour le ménage dépassent le maximum d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Indiquez ce que vous avez payé pour chaque enfant.`,
    de: 'Bundessteuer nicht berechnet: Das Maximum für die Kinderbetreuung gilt pro Kind (LIFD art. 33 al. 3), und die Betreuungskosten, die du für den Haushalt angegeben hast, liegen über dem Maximum für ein Kind. Deshalb entscheidet die Aufteilung auf deine Kinder über den Abzug. Gib an, was du für jedes Kind bezahlt hast.',
    it: 'Imposta federale non calcolata: il massimo per la custodia vale per figlio (LIFD art. 33 al. 3), e le spese di custodia che hai indicato per l’economia domestica superano il massimo per un figlio: la ripartizione tra i tuoi figli decide quindi la deduzione. Indica quanto hai pagato per ogni figlio.',
  },
  ifdShared: {
    en: 'Federal tax not computed: with shared custody, the parental scale (barème parental) goes to the parent who receives child support or, without child support, to the parent who earns more (ESTV circular 30). Answer the question on child support so Taxpresso knows which parent you are.',
    fr: `Impôt fédéral non calculé${NB}: en garde alternée, le barème parental revient au parent qui reçoit la contribution d’entretien ou, sans contribution, au parent qui gagne le plus (circulaire AFC n° 30). Répondez à la question sur la contribution d’entretien pour que Taxpresso sache quel parent vous êtes.`,
    de: 'Bundessteuer nicht berechnet: Bei alternierender Obhut steht der Elterntarif (barème parental) dem Elternteil zu, der die Kinderalimente erhält, oder ohne Kinderalimente dem Elternteil, der mehr verdient (ESTV-Kreisschreiben 30). Beantworte die Frage zu den Kinderalimenten, damit Taxpresso weiss, welcher Elternteil du bist.',
    it: 'Imposta federale non calcolata: con la custodia alternata, la tariffa per genitori (barème parental) spetta al genitore che riceve gli alimenti per il figlio o, senza alimenti, al genitore che guadagna di più (circolare AFC 30). Rispondi alla domanda sugli alimenti affinché Taxpresso sappia quale genitore sei.',
  },
} as const satisfies Record<string, Text>;

const none = <C extends string>(): RuleResult<C> => ({
  limits: [],
  notCounted: [],
  unverified: [],
});

/** The way to work priced before the caps. */
export interface CommuteBase {
  /** The yearly cost of getting to work before the caps, to the franc. */
  cost: number;
  /** How it was found, in words, with the numbers (no final full stop). */
  how: Text;
  /** Priced by a federal rule a canton's guide may not repeat (a bike, the kilometres). */
  federalPricing: boolean;
}

/**
 * Travel to work before the caps (ch-2026-ifd-instructions-personnes-physiques p. 6; ge-2025-
 * guide-declaration-pp p. 20): the public transport paid, or for a driver who could have used it,
 * its price; a flat amount for a bike or a moped with a yellow plate; per kilometre, there and back
 * once a day, for a car or a motorbike when no public transport can be used. Undefined when nothing
 * is known, or nothing is spent (on foot, from home).
 */
export function commuteBase(
  F: Pick<IfdParams, 'commuteBike' | 'commuteKm'>,
  p: Pick<PersonInput, 'commuteCost' | 'commuteMode'>,
  tr: Trace,
): CommuteBase | undefined {
  const mode = p.commuteMode;
  if (mode)
    tr.a({ value: 0, facts: mode.facts ?? [], ...(mode.status ? { status: mode.status } : {}) });
  const vehicle = mode?.by === 'car' || mode?.by === 'motorbike' ? mode.by : undefined;
  const by =
    vehicle &&
    (vehicle === 'car'
      ? t('car', 'voiture', 'Auto', 'auto')
      : t('motorbike', 'moto', 'Motorrad', 'moto'));
  if (p.commuteCost) {
    const cost = francTotal(tr, [p.commuteCost]);
    return {
      cost,
      federalPricing: false,
      how: by
        ? t(
            `By ${by.en}, public transport possible: what it would have cost, ${chf(cost)}`,
            `En ${by.fr}, transports publics possibles${NB}: ce qu’ils auraient coûté, ${chf(cost)}`,
            `Mit ${by.de}, öffentlicher Verkehr möglich: was er gekostet hätte, ${chf(cost)}`,
            `Con ${by.it}, trasporto pubblico possibile: quanto sarebbe costato, ${chf(cost)}`,
          )
        : mode?.by === 'public_transport'
          ? t(
              `Public transport paid: ${chf(cost)}`,
              `Transports publics payés${NB}: ${chf(cost)}`,
              `Bezahlter öffentlicher Verkehr: ${chf(cost)}`,
              `Trasporto pubblico pagato: ${chf(cost)}`,
            )
          : t(
              `Commuting costs: ${chf(cost)}`,
              `Frais de déplacement${NB}: ${chf(cost)}`,
              `Fahrkosten: ${chf(cost)}`,
              `Spese di trasferta: ${chf(cost)}`,
            ),
    };
  }
  if (mode?.by === 'bike') {
    const cost = tr.p(F.commuteBike);
    return {
      cost,
      federalPricing: true,
      how: t(
        `Bike, e-bike or moped with a yellow plate: the flat amount of ${chf(cost)}`,
        `Vélo, vélo électrique ou cyclomoteur à plaque jaune${NB}: le forfait de ${chf(cost)}`,
        `Velo, E-Bike oder Mofa mit gelbem Kontrollschild: die Pauschale von ${chf(cost)}`,
        `Bicicletta, bicicletta elettrica o ciclomotore con targa gialla: il forfait di ${chf(cost)}`,
      ),
    };
  }
  if (vehicle && by && mode?.transitUsable === false && mode.kmOneWay && mode.days) {
    const rate = tr.p(F.commuteKm)[vehicle];
    const cost = roundFranc(mode.kmOneWay * 2 * mode.days * rate);
    return {
      cost,
      federalPricing: true,
      how: t(
        `By ${by.en}, no public transport you can use: ${mode.kmOneWay} km x 2 x ${mode.days} days x ${chf(rate)} a km = ${chf(cost)}`,
        `En ${by.fr}, sans transport public utilisable${NB}: ${mode.kmOneWay} km x 2 x ${mode.days} jours x ${chf(rate)} le km = ${chf(cost)}`,
        `Mit ${by.de}, kein benutzbarer öffentlicher Verkehr: ${mode.kmOneWay} km x 2 x ${mode.days} Tage x ${chf(rate)} pro km = ${chf(cost)}`,
        `Con ${by.it}, nessun trasporto pubblico utilizzabile: ${mode.kmOneWay} km x 2 x ${mode.days} giorni x ${chf(rate)} al km = ${chf(cost)}`,
      ),
    };
  }
  return undefined;
}

/**
 * Pillar 3a (OPP 3 art. 7, Form. 2a 2026 p. 7): what was paid, at most the limit with a pension
 * fund or, without one, a share of earned income up to a maximum; a 3a catch-up payment (rachat 3a,
 * from 2026, Form. 2a p. 8) on top, its own limits checked by the planner. The same limits serve the
 * cantonal tax: `cantonalLaw` is the canton's article that says so (Geneva: LIPP art. 31 let. c).
 * `earnedFrom` are the traces of the salary and contributions the limit without a fund rests on.
 *
 * A self-employed person (`business`): the earned income adds the business result less the owner's
 * AVS/AI/APG contributions, and when the activities make a loss in all, nothing is deducted (Form. 2a
 * p. 7, chiffre 13: "Aucune déduction ne peut être faite lorsqu'il résulte une perte de l'activité
 * lucrative"; `instructions` is that year's Form. 2a). `losses`: the business's losses of earlier
 * years already off that income, where a canton's document says so.
 */
export function pillar3a(
  F: Pick<IfdParams, 'pillar3a'>,
  a: {
    paid?: Amount;
    catchUp?: Amount;
    hasFund: boolean;
    gross: number;
    social: number;
    self: number;
    earnedFrom: readonly Trace[];
    cantonalLaw?: readonly string[];
    business?: {
      earned: number;
      known: boolean;
      trace: Trace;
      instructions?: string;
      losses?: { amount: number; source: string };
    };
  },
): RuleResult<'pillar3a'> & { paid: number } {
  const tTrace = new Trace();
  const paid = francTotal(tTrace, [a.paid]);
  const catchUp = francTotal(tTrace, [a.catchUp]);
  if (!(paid > 0 || catchUp > 0)) return { ...none(), paid };
  const out: RuleResult<'pillar3a'> & { paid: number } = { ...none(), paid };
  const lim = tTrace.p(F.pillar3a);
  tTrace.src(...(a.cantonalLaw ?? []));
  if (a.business) {
    // Every activity counts, the business's result after the owner's AVS contributions included.
    tTrace.with(...a.earnedFrom, a.business.trace);
    if (a.business.instructions) tTrace.src(`${a.business.instructions} p. 7`);
    const earned = a.gross - a.social + a.self + a.business.earned;
    const losses = a.business.losses;
    if (losses) tTrace.src(losses.source);
    if (a.business.known && earned <= 0) {
      const carried = losses && earned + losses.amount > 0;
      out.notCounted.push(
        carried
          ? t(
              `Pillar 3a: your losses of earlier years take up what your activities earn this year (${chf(earned)}), so no 3a payment can be deducted.`,
              `3e pilier A${NB}: vos pertes des années précédentes absorbent le revenu de vos activités de cette année (${chf(earned)}), aucun versement au 3e pilier A ne peut donc être déduit.`,
              `Säule 3a: Deine früheren Verluste brauchen auf, was deine Tätigkeiten dieses Jahr einbringen (${chf(earned)}), deshalb kann keine 3a-Einzahlung abgezogen werden.`,
              `Pilastro 3a: le tue perdite degli anni precedenti assorbono quello che le tue attività rendono quest’anno (${chf(earned)}), quindi nessun versamento 3a può essere dedotto.`,
            )
          : t(
              `Pillar 3a: your activities make a loss in all this year (${chf(earned)}), so no 3a payment can be deducted.`,
              `3e pilier A${NB}: vos activités se soldent par une perte cette année (${chf(earned)}), aucun versement au 3e pilier A ne peut donc être déduit.`,
              `Säule 3a: Deine Tätigkeiten ergeben dieses Jahr insgesamt einen Verlust (${chf(earned)}), deshalb kann keine 3a-Einzahlung abgezogen werden.`,
              `Pilastro 3a: quest’anno le tue attività nel loro insieme sono in perdita (${chf(earned)}), quindi nessun versamento 3a può essere dedotto.`,
            ),
      );
      out.limits.push({
        concept: 'pillar3a',
        param: F.pillar3a,
        kind: 'cap',
        given: paid,
        limit: 0,
        counted: 0,
      });
      return out;
    }
    if (!a.hasFund) {
      const cap = pillar3aCapWithoutFund(earned, lim);
      const capHow = t(
        `without a pension fund, 20 % of the income of all your activities (${chf(earned)}: salary after social contributions, business result after your AVS contributions${losses ? `, less ${chf(losses.amount)} of losses of earlier years` : ''}) up to ${chf(lim.withoutFundMax)}: ${chf(cap)}`,
        `sans caisse de pension, 20${NB}% du revenu de toutes vos activités (${chf(earned)}${NB}: salaire après cotisations sociales, résultat de l’activité indépendante après vos cotisations AVS${losses ? `, moins ${chf(losses.amount)} de pertes des années précédentes` : ''}) jusqu’à ${chf(lim.withoutFundMax)}${NB}: ${chf(cap)}`,
        `ohne Pensionskasse 20 % des Einkommens aus allen deinen Tätigkeiten (${chf(earned)}: Lohn nach Sozialbeiträgen, Geschäftsergebnis nach deinen AHV-Beiträgen${losses ? `, minus ${chf(losses.amount)} Verluste früherer Jahre` : ''}) bis ${chf(lim.withoutFundMax)}: ${chf(cap)}`,
        `senza cassa pensione, 20 % del reddito di tutte le tue attività (${chf(earned)}: salario dopo i contributi sociali, risultato aziendale dopo i tuoi contributi AVS${losses ? `, meno ${chf(losses.amount)} di perdite degli anni precedenti` : ''}) fino a ${chf(lim.withoutFundMax)}: ${chf(cap)}`,
      );
      if (earned <= 0) {
        out.notCounted.push(
          t(
            'Pillar 3a needs earned income: none was given, so nothing is deducted.',
            `Le 3e pilier A suppose un revenu d’activité${NB}: aucun n’est indiqué, rien n’est déduit.`,
            'Die Säule 3a setzt ein Erwerbseinkommen voraus: Es wurde keines angegeben, also wird nichts abgezogen.',
            'Il pilastro 3a richiede un reddito da attività lucrativa: non ne è stato indicato nessuno, quindi non si deduce nulla.',
          ),
        );
      }
      return capped(out, F, tTrace, paid, catchUp, cap, capHow);
    }
  }
  let cap = lim.withFund;
  let capHow = t(
    `the limit with a pension fund, ${chf(cap)}`,
    `la limite avec caisse de pension, ${chf(cap)}`,
    `die Grenze mit Pensionskasse, ${chf(cap)}`,
    `il limite con cassa pensione, ${chf(cap)}`,
  );
  if (!a.hasFund) {
    tTrace.with(...a.earnedFrom);
    const earned = Math.max(0, a.gross - a.social + a.self);
    cap = pillar3aCapWithoutFund(earned, lim);
    capHow = t(
      `without a pension fund, 20 % of earned income (${chf(earned)}) up to ${chf(lim.withoutFundMax)}: ${chf(cap)}`,
      `sans caisse de pension, 20${NB}% du revenu d’activité (${chf(earned)}) jusqu’à ${chf(lim.withoutFundMax)}${NB}: ${chf(cap)}`,
      `ohne Pensionskasse 20 % des Erwerbseinkommens (${chf(earned)}) bis ${chf(lim.withoutFundMax)}: ${chf(cap)}`,
      `senza cassa pensione, 20 % del reddito da attività lucrativa (${chf(earned)}) fino a ${chf(lim.withoutFundMax)}: ${chf(cap)}`,
    );
    if (earned === 0) {
      out.notCounted.push(
        t(
          'Pillar 3a needs earned income: none was given, so nothing is deducted.',
          `Le 3e pilier A suppose un revenu d’activité${NB}: aucun n’est indiqué, rien n’est déduit.`,
          'Die Säule 3a setzt ein Erwerbseinkommen voraus: Es wurde keines angegeben, also wird nichts abgezogen.',
          'Il pilastro 3a richiede un reddito da attività lucrativa: non ne è stato indicato nessuno, quindi non si deduce nulla.',
        ),
      );
    }
  }
  return capped(out, F, tTrace, paid, catchUp, cap, capHow);
}

/** The 3a deduction: what was paid up to the limit (`capHow` says which), plus a catch-up. */
function capped(
  out: RuleResult<'pillar3a'> & { paid: number },
  F: Pick<IfdParams, 'pillar3a'>,
  tTrace: Trace,
  paid: number,
  catchUp: number,
  cap: number,
  capHow: Text,
): RuleResult<'pillar3a'> & { paid: number } {
  const v = Math.min(paid, cap);
  if (paid)
    out.limits.push({
      concept: 'pillar3a',
      param: F.pillar3a,
      kind: 'cap',
      given: paid,
      limit: cap,
      counted: v,
    });
  if (catchUp) tTrace.src('ch-2026-ifd-instructions-personnes-physiques p. 8');
  out.deduction = {
    concept: 'pillar3a',
    amount: -(v + catchUp),
    trace: tTrace,
    how: t(
      `Paid ${chf(paid)}; at most ${capHow.en}: ${chf(v)}.${catchUp ? ` Plus a catch-up payment for earlier years (rachat 3a) of ${chf(catchUp)}.` : ''}`,
      `Versé ${chf(paid)}${NB}; au plus ${capHow.fr}${NB}: ${chf(v)}.${catchUp ? ` Plus un rachat 3a pour des années précédentes de ${chf(catchUp)}.` : ''}`,
      `Bezahlt ${chf(paid)}; höchstens ${capHow.de}: ${chf(v)}.${catchUp ? ` Plus eine Nachzahlung für frühere Jahre (Einkauf 3a) von ${chf(catchUp)}.` : ''}`,
      `Versati ${chf(paid)}; al massimo ${capHow.it}: ${chf(v)}.${catchUp ? ` Più un riscatto 3a per anni precedenti di ${chf(catchUp)}.` : ''}`,
    ),
  };
  return out;
}

/**
 * Professional costs other than travel and meals (LIFD art. 26): the flat share of the net salary
 * (`net`: salary less the social and pension fund contributions), between a minimum and a maximum,
 * or the actual costs (`other`) when higher. `salary` are the traces of the salary and
 * contributions, `costs` the trace of the actual costs.
 */
export function professionalCosts(
  F: Pick<IfdParams, 'professionalFlat'>,
  net: number,
  other: number,
  salary: readonly Trace[],
  costs: Trace,
): RuleResult<'professional.flat' | 'professional.other'> {
  const out = none<'professional.flat' | 'professional.other'>();
  const fTrace = new Trace().with(...salary);
  const ff = fTrace.p(F.professionalFlat);
  const flatIfd = flatProfessional(net, ff);
  const usedIfd = Math.max(other, flatIfd);
  if (other)
    out.limits.push({
      concept: 'professional.flat',
      param: F.professionalFlat,
      kind: 'choice',
      given: other,
      limit: flatIfd,
      counted: usedIfd,
    });
  out.deduction =
    other > flatIfd
      ? {
          concept: 'professional.other',
          amount: -other,
          trace: new Trace().with(costs),
          how: t(
            `Other actual costs, higher than the flat deduction: ${chf(other)}.`,
            `Autres frais effectifs, supérieurs au forfait${NB}: ${chf(other)}.`,
            `Übrige effektive Kosten, höher als der Pauschalabzug: ${chf(other)}.`,
            `Altre spese effettive, superiori alla deduzione forfettaria: ${chf(other)}.`,
          ),
        }
      : {
          concept: 'professional.flat',
          amount: -flatIfd,
          trace: fTrace,
          how: t(
            `3 % of the salary after social and pension fund contributions (${chf(net)}), to the franc, between ${chf(ff.min)} and ${chf(ff.max)}: ${chf(flatIfd)}.`,
            `3${NB}% du salaire après cotisations AVS et 2e pilier (${chf(net)}), au franc, entre ${chf(ff.min)} et ${chf(ff.max)}${NB}: ${chf(flatIfd)}.`,
            `3 % des Lohns nach Sozial- und Pensionskassenbeiträgen (${chf(net)}), auf den Franken, zwischen ${chf(ff.min)} und ${chf(ff.max)}: ${chf(flatIfd)}.`,
            `3 % del salario dopo i contributi sociali e di cassa pensione (${chf(net)}), al franco, tra ${chf(ff.min)} e ${chf(ff.max)}: ${chf(flatIfd)}.`,
          ),
        };
  return out;
}

/**
 * The bike note of each tax year, citing that year's document (docs/design/tax-years.md): the 2026
 * federal instructions; for 2025, whose instructions are not in the library, the 2025 Geneva guide
 * that gives the flat amount, and no rule on reducing it.
 */
const BIKE_FLAT_NOTE: Readonly<Record<number, Text>> = {
  2025: {
    en: 'Bike or moped: the federal flat amount (ge-2025-guide-declaration-pp p. 20) is counted in full: no 2025 document Taxpresso has says how to reduce it for part of a year or part-time work.',
    fr: `Vélo ou cyclomoteur${NB}: le forfait fédéral (guide 2025 p. 20) est compté en entier${NB}: aucun document 2025 dont Taxpresso dispose ne dit comment le réduire pour une partie de l’année ou un temps partiel.`,
    de: 'Velo oder Mofa: Die Bundespauschale (ge-2025-guide-declaration-pp S. 20) wird voll gezählt: Kein Dokument 2025, das Taxpresso hat, sagt, wie sie bei einem Teil des Jahres oder Teilzeitarbeit zu kürzen ist.',
    it: 'Bicicletta o ciclomotore: il forfait federale (ge-2025-guide-declaration-pp pag. 20) è contato per intero: nessun documento 2025 di cui Taxpresso dispone dice come ridurlo per una parte dell’anno o per il lavoro a tempo parziale.',
  },
  2026: IFD_NOTE.bikeFlat,
};

/** A full year's bike note, which doesn't hold for part of a year: the flat amount is reduced then. */
export const isBikeFlatNote = (note: Text) =>
  Object.values(BIKE_FLAT_NOTE).some((x) => x.en === note.en);

/**
 * Travel to work (LIFD art. 26 al. 1 let. a): the cost before the caps (commuteBase), at most the
 * federal maximum. `costs` is the trace commuteBase read into.
 */
export function commuteCosts(
  /** `partOfYear`: the bike's flat amount is already that of the period (./part-year.ts). */
  F: Pick<IfdParams, 'commuteMax'> & { partOfYear?: true },
  p: Pick<PersonInput, 'commuteCost' | 'commuteMode'>,
  way: CommuteBase,
  costs: Trace,
  /** The tax year, for the note's source (BIKE_FLAT_NOTE); without it, the 2026 instructions'. */
  taxYear?: number,
): RuleResult<'commute'> {
  const out = none<'commute'>();
  if (p.commuteMode?.by === 'bike' && !p.commuteCost && !F.partOfYear) {
    out.unverified.push(
      (taxYear !== undefined ? BIKE_FLAT_NOTE[taxYear] : undefined) ?? IFD_NOTE.bikeFlat,
    );
  }
  const tr = new Trace().with(costs).src(...costs.sources);
  const v = Math.min(way.cost, tr.p(F.commuteMax));
  out.limits.push({
    concept: 'commute',
    param: F.commuteMax,
    kind: 'cap',
    given: way.cost,
    limit: F.commuteMax.value,
    counted: v,
  });
  out.deduction = {
    concept: 'commute',
    amount: -v,
    trace: tr,
    how: t(
      `${way.how.en}, at most ${chf(F.commuteMax.value)}: ${chf(v)}.`,
      `${way.how.fr}, au plus ${chf(F.commuteMax.value)}${NB}: ${chf(v)}.`,
      `${way.how.de}, höchstens ${chf(F.commuteMax.value)}: ${chf(v)}.`,
      `${way.how.it}, al massimo ${chf(F.commuteMax.value)}: ${chf(v)}.`,
    ),
  };
  return out;
}

/** Professional training paid (LIFD art. 33 al. 1 let. j), at most the federal maximum. */
export function trainingCosts(
  F: Pick<IfdParams, 'trainingMax'>,
  training: number,
  input: Trace,
): RuleResult<'training'> {
  const tf = new Trace().with(input);
  const vf = Math.min(training, tf.p(F.trainingMax));
  return {
    deduction: {
      concept: 'training',
      amount: -vf,
      trace: tf,
      how: t(
        `Paid ${chf(training)}, at most ${chf(F.trainingMax.value)}: ${chf(vf)}.`,
        `Payé ${chf(training)}, au plus ${chf(F.trainingMax.value)}${NB}: ${chf(vf)}.`,
        `Bezahlt ${chf(training)}, höchstens ${chf(F.trainingMax.value)}: ${chf(vf)}.`,
        `Pagati ${chf(training)}, al massimo ${chf(F.trainingMax.value)}: ${chf(vf)}.`,
      ),
    },
    limits: [
      {
        concept: 'training',
        param: F.trainingMax,
        kind: 'cap',
        given: training,
        limit: F.trainingMax.value,
        counted: vf,
      },
    ],
    notCounted: [],
    unverified: [],
  };
}

/**
 * Both spouses earn (LIFD art. 33 al. 2): a share of the lower earned income, between a minimum and
 * a maximum (twoEarnerFederal). `from` are the lower earner's lines, whose estimates it rests on.
 */
export function twoEarner(
  F: Pick<IfdParams, 'twoEarner'>,
  earned: number,
  from: readonly Line[],
): RuleResult<'two_earner'> {
  const tr = new Trace().from(...from);
  const te = tr.p(F.twoEarner);
  const v = twoEarnerFederal(earned, te);
  return {
    deduction: {
      concept: 'two_earner',
      amount: -v,
      trace: tr,
      how: t(
        `Both spouses work: 50 % of the lower earned income (${chf(earned)}), at least ${chf(te.min)} (never more than that income), at most ${chf(te.max)}: ${chf(v)}.`,
        `Les deux conjoints travaillent${NB}: 50${NB}% du revenu d’activité le plus bas (${chf(earned)}), au moins ${chf(te.min)} (jamais plus que ce revenu), au plus ${chf(te.max)}${NB}: ${chf(v)}.`,
        `Beide arbeiten: 50 % des tieferen Erwerbseinkommens (${chf(earned)}), mindestens ${chf(te.min)} (nie mehr als dieses Einkommen), höchstens ${chf(te.max)}: ${chf(v)}.`,
        `Entrambi i coniugi lavorano: 50 % del reddito da attività più basso (${chf(earned)}), almeno ${chf(te.min)} (mai più di quel reddito), al massimo ${chf(te.max)}: ${chf(v)}.`,
      ),
    },
    limits: [],
    notCounted: [],
    unverified: [],
  };
}

/**
 * Insurance premiums and savings interest (LIFD art. 33 al. 1 let. g, al. 1bis): the premiums left
 * after any subsidy plus the savings interest and life insurance, at most the amount for spouses or
 * others (higher when nobody pays into the 2nd pillar or 3a) plus so much per child; half of it for
 * a child in shared custody, where each parent has half the child deduction (circular 30, ch. 7 and
 * 14.4.1). `inputs` are the traces of the premiums, the life insurance and the subsidy.
 */
export function insurancePremiums(
  F: Pick<IfdParams, 'insurance'>,
  a: {
    premiums: number;
    subsidy: number;
    life: number;
    couple: boolean;
    /** Someone in the household pays into the 2nd pillar or 3a. */
    contributing: boolean;
    full: number;
    shared: number;
    inputs: readonly Trace[];
  },
): RuleResult<'insurance'> {
  const insTrace = new Trace().with(...a.inputs);
  const insurance = Math.max(0, a.premiums - a.subsidy) + a.life;
  if (!(insurance > 0)) return none();
  const { full, shared } = a;
  const ins = insTrace.p(F.insurance);
  const base = a.couple
    ? a.contributing
      ? ins.married
      : ins.marriedNone
    : a.contributing
      ? ins.other
      : ins.otherNone;
  const halfChild = ins.perChild / 2;
  if (shared) insTrace.src(`${CIRCULAR30} p. 11 and 32 (ch. 7, 14.4.1)`);
  // Whole francs already for a full year; for part of one, the sum is rounded (./part-year.ts).
  const cap = roundFranc(base + ins.perChild * full + halfChild * shared);
  const v = Math.min(insurance, cap);
  const plus = (perChild: number, n: number, who: Text): Text =>
    inEach((l) => (n ? ` + ${chf(perChild)} x ${n} ${say(who, l)}` : ''));
  const fullPart = plus(
    ins.perChild,
    full,
    full > 1 ? t('children', 'enfants', 'Kinder', 'figli') : t('child', 'enfant', 'Kind', 'figlio'),
  );
  const sharedPart = plus(
    halfChild,
    shared,
    shared > 1
      ? t(
          'children in shared custody',
          'enfants en garde alternée',
          'Kinder in gemeinsamer Obhut',
          'figli in custodia condivisa',
        )
      : t(
          'child in shared custody',
          'enfant en garde alternée',
          'Kind in gemeinsamer Obhut',
          'figlio in custodia condivisa',
        ),
  );
  return {
    deduction: {
      concept: 'insurance',
      amount: -v,
      trace: insTrace,
      how: t(
        `Premiums and savings interest ${chf(insurance)}${a.subsidy ? ' (after the subsidy)' : ''}; at most ${chf(base)}${fullPart.en}${sharedPart.en}: ${chf(v)}.`,
        `Primes et intérêts d’épargne ${chf(insurance)}${a.subsidy ? ' (après subside)' : ''}${NB}; au plus ${chf(base)}${fullPart.fr}${sharedPart.fr}${NB}: ${chf(v)}.`,
        `Prämien und Sparzinsen ${chf(insurance)}${a.subsidy ? ' (nach der Verbilligung)' : ''}; höchstens ${chf(base)}${fullPart.de}${sharedPart.de}: ${chf(v)}.`,
        `Premi e interessi da risparmi ${chf(insurance)}${a.subsidy ? ' (dopo il sussidio)' : ''}; al massimo ${chf(base)}${fullPart.it}${sharedPart.it}: ${chf(v)}.`,
      ),
    },
    limits: [
      {
        concept: 'insurance',
        param: F.insurance,
        kind: 'cap',
        given: insurance,
        limit: cap,
        counted: v,
      },
    ],
    notCounted: [],
    unverified: [],
  };
}

/** Private debt interest (LIFD art. 33 al. 1 let. a): up to the income from wealth plus a fixed amount. */
export function debtInterest(
  F: Pick<IfdParams, 'debtInterestExtra'>,
  interest: number,
  wealthIncome: number,
  input: Trace,
): RuleResult<'debt_interest'> {
  const cf = new Trace().with(input);
  const ef = cf.p(F.debtInterestExtra);
  const vf = Math.min(interest, wealthIncome + ef);
  const capF = wealthIncome + ef;
  return {
    deduction: {
      concept: 'debt_interest',
      amount: -vf,
      trace: cf,
      how: t(
        `Interest ${chf(interest)}; at most the income from wealth (${chf(wealthIncome)}) + ${chf(ef)}: ${chf(vf)}.`,
        `Intérêts ${chf(interest)}${NB}; au plus le rendement de la fortune (${chf(wealthIncome)}) + ${chf(ef)}${NB}: ${chf(vf)}.`,
        `Zinsen ${chf(interest)}; höchstens der Vermögensertrag (${chf(wealthIncome)}) + ${chf(ef)}: ${chf(vf)}.`,
        `Interessi ${chf(interest)}; al massimo il reddito della sostanza (${chf(wealthIncome)}) + ${chf(ef)}: ${chf(vf)}.`,
      ),
    },
    limits: [
      {
        concept: 'debt_interest',
        param: F.debtInterestExtra,
        kind: 'cap',
        given: interest,
        limit: capF,
        counted: vf,
      },
    ],
    notCounted: [],
    unverified: [],
  };
}

/** A child as the federal childcare deduction sees it. */
export interface CaredChild {
  /** Under 14 at the end of the year; not given, taken as under 14. */
  under14?: boolean;
  /** The childcare paid for this child. */
  childcare?: Amount;
}

/** One child's childcare before the maximum, in centimes. */
export interface ChildCare {
  amount: number;
}

/** The childcare the federal deduction counts, before its maximum (`federalChildcare`). */
export interface FederalChildcare {
  /** All the costs counted, to the franc. */
  care: number;
  /**
   * Each child's costs, the children under 14 with costs in their order; a household amount as
   * one child's where that is exact (one child under 14, or within one child's maximum).
   */
  perChild: ChildCare[];
  /** Costs were given for a child of 14 or more (IFD_NOTE.childcareAge). */
  older: boolean;
  /**
   * A household amount for several children under 14, above one child's maximum: how it splits
   * between them decides the deduction, so it is not computed (IFD_NOTE.childcareSplit).
   */
  split: boolean;
}

/**
 * The childcare the federal deduction counts, before its maximum: the costs of each child under 14
 * (LIFD art. 33 al. 3, ch-na-law-lifd p. 27: "si l’enfant a moins de 14 ans"; Form. 2a,
 * ch-2025-ifd-instructions-personnes-physiques and ch-2026-ifd-instructions-personnes-physiques
 * p. 8: "chaque enfant (jusqu’à 14 ans)"), with a household amount that can't be split by child.
 * The costs given for a child of 14 or more at the end of the year are left out, and `older` says
 * there were some (IFD_NOTE.childcareAge): the care before a 14th birthday in the year would count
 * (ch-na-circulaire-30-epoux-famille p. 13, 8.2), but only the age at the end of the year is known.
 * The maximum is per child (the same page: "25 800 fr. par enfant"): a household amount is one
 * child's when there is one child under 14, or when the whole of it is within `within`, the
 * smallest maximum per child that applies (the federal one, or a canton's lower one); otherwise
 * how it splits decides, and `split` says so.
 */
export function federalChildcare(
  children: readonly CaredChild[],
  household: Amount | undefined,
  tr: Trace,
  within?: number,
): FederalChildcare {
  const isOlder = (c: CaredChild) => c.under14 === false && (c.childcare?.value ?? 0) > 0;
  const care = francTotal(tr, [
    ...children.map((c) => (isOlder(c) ? undefined : c.childcare)),
    household,
  ]);
  const young = children.filter((c) => c.under14 !== false);
  const whole = (household?.value ?? 0) > 0;
  const exact = young.length <= 1 || within === undefined || care <= within;
  return {
    care,
    perChild: whole
      ? exact
        ? [{ amount: care }]
        : []
      : young
          .map((c) => c.childcare?.value ?? 0)
          .filter((v) => v > 0)
          .map((amount) => ({ amount })),
    older: children.some(isOlder),
    split: whole && !exact,
  };
}

/**
 * Each child's childcare at most the maximum, then added up (LIFD art. 33 al. 3: "par enfant";
 * ch-2026-ifd-instructions-personnes-physiques p. 8: "la déduction maximale est de 25 800 fr. par
 * enfant"). In words: each child's costs, and for those above the maximum what counts of them.
 */
export function capPerChild(
  max: number,
  perChild: readonly ChildCare[],
): { counted: number; capped: ChildCare[]; how: Text } {
  const counted = roundFranc(perChild.reduce((s, c) => s + Math.min(c.amount, max), 0));
  const part = (c: ChildCare, counts: string) =>
    c.amount > max ? `${chf(c.amount)}, ${counts} ${chf(max)}` : chf(c.amount);
  const parts = (counts: string) => perChild.map((c) => part(c, counts)).join(' + ');
  return {
    counted,
    capped: perChild.filter((c) => c.amount > max),
    how: t(
      `Per child under 14, what was paid, at most ${chf(max)}: ${parts('counted')} = ${chf(counted)}.`,
      `Par enfant de moins de 14 ans, ce qui a été payé, au plus ${chf(max)}${NB}: ${parts('compté')} = ${chf(counted)}.`,
      `Pro Kind unter 14 Jahren, was bezahlt wurde, höchstens ${chf(max)}: ${parts('counted')} = ${chf(counted)}.`,
      `Per figlio sotto i 14 anni, quanto pagato, al massimo ${chf(max)}: ${parts('counted')} = ${chf(counted)}.`,
    ),
  };
}

/**
 * Childcare (LIFD art. 33 al. 3): each child's costs at most the federal maximum, then added up
 * (`capPerChild`). Where that gives what the maximum times the number of children under 14
 * (`children`) gives, as when no child's costs pass the maximum next to another child's under
 * it, it is said that way; otherwise child by child, with the costs that passed the maximum.
 */
export function childcareCosts(
  F: Pick<IfdParams, 'childcareMax'>,
  care: number,
  children: number,
  input: Trace,
  perChild: readonly ChildCare[] = [{ amount: care }],
): RuleResult<'childcare'> {
  const cf = new Trace().with(input);
  const maxF = cf.p(F.childcareMax);
  const vf = Math.min(care, maxF * children);
  const capF = maxF * children;
  const each = capPerChild(maxF, perChild);
  if (each.counted < vf) {
    return {
      deduction: { concept: 'childcare', amount: -each.counted, trace: cf, how: each.how },
      limits: each.capped.map((c) => ({
        concept: 'childcare' as const,
        param: F.childcareMax,
        kind: 'cap' as const,
        given: c.amount,
        limit: maxF,
        counted: maxF,
      })),
      notCounted: [],
      unverified: [],
    };
  }
  return {
    deduction: {
      concept: 'childcare',
      amount: -vf,
      trace: cf,
      how: t(
        `Paid ${chf(care)}; at most ${chf(maxF)} per child under 14 (${children}): ${chf(vf)}.`,
        `Payé ${chf(care)}${NB}; au plus ${chf(maxF)} par enfant de moins de 14 ans (${children})${NB}: ${chf(vf)}.`,
        `Bezahlt ${chf(care)}; höchstens ${chf(maxF)} pro Kind unter 14 Jahren (${children}): ${chf(vf)}.`,
        `Pagati ${chf(care)}; al massimo ${chf(maxF)} per figlio sotto i 14 anni (${children}): ${chf(vf)}.`,
      ),
    },
    limits: [
      {
        concept: 'childcare',
        param: F.childcareMax,
        kind: 'cap',
        given: care,
        limit: capF,
        counted: vf,
      },
    ],
    notCounted: [],
    unverified: [],
  };
}

/** Married couples living together (LIFD art. 35 al. 1 let. c). */
export function marriedCouple(F: Pick<IfdParams, 'married'>): RuleResult<'married'> {
  const tr = new Trace();
  const v = tr.p(F.married);
  return {
    deduction: {
      concept: 'married',
      amount: -v,
      trace: tr,
      how: t(
        `Married couple living together: ${chf(v)}.`,
        `Époux vivant en ménage commun${NB}: ${chf(v)}.`,
        `Ehepaar in gemeinsamem Haushalt: ${chf(v)}.`,
        `Coniugi che vivono in comunione domestica: ${chf(v)}.`,
      ),
    },
    limits: [],
    notCounted: [],
    unverified: [],
  };
}

/**
 * Donations (LIFD art. 33a): only once they reach the minimum in the year, at most a share of the
 * form's base (Geneva: the subtotal 92.40).
 */
export function donations(
  F: Pick<IfdParams, 'donations'>,
  gifts: number,
  base: FormBase,
  input: Trace,
): RuleResult<'donations'> {
  const out = none<'donations'>();
  const tf = new Trace().with(input).from(base.line);
  const d = tf.p(F.donations);
  const { cap: capF, deduction: vf } = donationDeduction(gifts, base.line.amount, d.shareBp, d.min);
  out.limits.push({
    concept: 'donations',
    param: F.donations,
    kind: 'minimum',
    given: gifts,
    limit: d.min,
    counted: vf,
  });
  if (gifts >= d.min)
    out.limits.push({
      concept: 'donations',
      param: F.donations,
      kind: 'cap',
      given: gifts,
      limit: capF,
      counted: vf,
    });
  if (vf > 0)
    out.deduction = {
      concept: 'donations',
      amount: -vf,
      trace: tf,
      how: t(
        `Donations ${chf(gifts)} (at least ${chf(d.min)} in the year); at most 20 % of ${base.name.en} (${chf(base.line.amount)}), ${chf(capF)}: ${chf(vf)}.`,
        `Dons ${chf(gifts)} (au moins ${chf(d.min)} dans l’année)${NB}; au plus 20${NB}% ${base.name.fr} (${chf(base.line.amount)}), ${chf(capF)}${NB}: ${chf(vf)}.`,
        `Spenden ${chf(gifts)} (mindestens ${chf(d.min)} im Jahr); höchstens 20 % von ${base.name.de} (${chf(base.line.amount)}), ${chf(capF)}: ${chf(vf)}.`,
        `Donazioni ${chf(gifts)} (almeno ${chf(d.min)} nell’anno); al massimo 20 % di ${base.name.it} (${chf(base.line.amount)}), ${chf(capF)}: ${chf(vf)}.`,
      ),
    };
  else if (gifts < d.min)
    out.notCounted.push(
      t(
        `Donations under ${chf(d.min)} in the year are not deducted for the federal tax.`,
        `Les dons de moins de ${chf(d.min)} dans l’année ne sont pas déduits pour l’impôt fédéral.`,
        `Spenden unter ${chf(d.min)} im Jahr werden bei der Bundessteuer nicht abgezogen.`,
        `Le donazioni inferiori a ${chf(d.min)} nell’anno non sono dedotte per l’imposta federale.`,
      ),
    );
  return out;
}

/** Payments to political parties (LIFD art. 33 al. 1 let. i), at most the federal maximum. */
export function politicalParty(
  F: Pick<IfdParams, 'partyMax'>,
  party: number,
  input: Trace,
): RuleResult<'party'> {
  const tf = new Trace().with(input);
  const vf = Math.min(party, tf.p(F.partyMax));
  return {
    deduction: {
      concept: 'party',
      amount: -vf,
      trace: tf,
      how: t(
        `Paid ${chf(party)}, at most ${chf(F.partyMax.value)}: ${chf(vf)}.`,
        `Versé ${chf(party)}, au plus ${chf(F.partyMax.value)}${NB}: ${chf(vf)}.`,
        `Bezahlt ${chf(party)}, höchstens ${chf(F.partyMax.value)}: ${chf(vf)}.`,
        `Versati ${chf(party)}, al massimo ${chf(F.partyMax.value)}: ${chf(vf)}.`,
      ),
    },
    limits: [
      {
        concept: 'party',
        param: F.partyMax,
        kind: 'cap',
        given: party,
        limit: F.partyMax.value,
        counted: vf,
      },
    ],
    notCounted: [],
    unverified: [],
  };
}

/**
 * The deduction per child (LIFD art. 35 al. 1 let. a): in full for a child counted here, half for a
 * child in shared custody (circular 30). `sources` say whose the children are, when separated
 * parents' child support decided it.
 */
export function childDeduction(
  F: Pick<IfdParams, 'child'>,
  full: number,
  shared: number,
  sources: readonly string[],
): RuleResult<'child'> {
  const tf = new Trace().src(...sources);
  const per = tf.p(F.child);
  const vf = roundFranc(per * full + (per / 2) * shared);
  return {
    deduction: {
      concept: 'child',
      amount: -vf,
      trace: tf,
      how: t(
        `${chf(per)} per child${shared ? ', half in shared custody' : ''}: ${chf(vf)}.`,
        `${chf(per)} par enfant${shared ? ', moitié en garde alternée' : ''}${NB}: ${chf(vf)}.`,
        `${chf(per)} pro Kind${shared ? ', die Hälfte bei geteilter Obhut' : ''}: ${chf(vf)}.`,
        `${chf(per)} per figlio${shared ? ', la metà in custodia condivisa' : ''}: ${chf(vf)}.`,
      ),
    },
    limits: [],
    notCounted: [],
    unverified: [],
  };
}

/**
 * The federal scale (art. 36 LIFD): married couples on the married scale, a parent with a child
 * counted in full on the parental scale (the married scale), anyone else on the single scale. With
 * shared custody and no partner, the parent who earns more has the parental scale when there is no
 * child support (circular 30, ch. 13.4.2 and 14.4.2): unknown, the federal tax is not computed
 * (fail closed). The parental scale can't be split: its parent has the whole reduction per child
 * (ch. 13.4.1).
 */
export function federalScale(a: {
  couple: boolean;
  /** Children counted in full here. */
  full: number;
  /** Children in shared custody, half here. */
  shared: number;
  /** Shared custody without child support: this parent earns more. */
  parentalScale?: boolean;
}): { scale: IfdScale; childReductions: number; unsupported: Text[] } {
  let scale: IfdScale = a.couple ? 'married' : a.full > 0 ? 'parental' : 'single';
  const unsupported: Text[] = [];
  if (a.shared > 0 && !a.couple && a.full === 0) {
    if (a.parentalScale === undefined) unsupported.push(IFD_NOTE.ifdShared);
    else if (a.parentalScale) scale = 'parental';
  }
  return { scale, childReductions: scale === 'single' ? 0 : a.full + a.shared, unsupported };
}
