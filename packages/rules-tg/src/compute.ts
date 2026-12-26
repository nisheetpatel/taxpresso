// The one entry point: computeReturn(input) gives the lines of the Thurgau return by code and
// person, the totals and the cantonal, communal and (on request) church tax, and the federal tax the
// tax office derives from the same return (./ifd.ts), each line explained with its sources. First
// stage here (household figures to the lines, every cap, floor and excess of the law, its ordinances
// and the tax office's practice, with the limits each applied for the final check), second stage in
// ./assess.ts (lines to taxes). The same two stages, with the same names, as packages/rules-sg.
import {
  answered,
  chf,
  daysText,
  homeLimits,
  ifdParamsOf,
  medicalDeduction,
  mealsDeduction,
  ownHome,
  pillar3a as federalPillar3a,
  roundFranc,
  shareFranc,
  Trace,
  type Amount,
  type HomeFigures,
  type LimitApplied,
  type PartYearRun,
  wealthDay,
  text as t,
  addParts,
  type BusinessFigures,
  businessLines,
  businessOf,
  federalLines,
  forDaysTax,
  joinItems,
} from '@taxpresso/rules-ch';
import {
  assess,
  communeOf,
  communeRef,
  subtotals,
  TgInputError,
  type TgAssessInput,
} from './assess.js';
import type { Confession, TgCommune } from './communes.js';
import { ESTIMATE_TEXT, NOTE } from './explain.js';
import { TG_BUSINESS, TG_BUSINESS_WEALTH } from './business.js';
import { TG_HOME } from './home.js';
import { federalReturn, type FederalChild } from './ifd.js';
import {
  buyInRule,
  childcareRule,
  childRule,
  familySituation,
  otherCostsRule,
  sharedCustody,
  sideJobRule,
  splittingRule,
} from './law.js';
import { tgParamsFor, type TgTaxYear, type TgYearParams } from './params.js';
import { INCOME, ORDER, PERSON_CODES, RUBRICS, WEALTH_ORDER, WEALTH_RUBRICS } from './rubrics.js';
import {
  childcareDeduction,
  childDeduction,
  donations,
  insuranceCap,
  isMinor,
  oldDeduction,
  otherFlat,
  sideJobFlat,
  vehicleCost,
} from './rules.js';
import type {
  ChildBand,
  ChildInput,
  ChurchShare,
  EmploymentInput,
  Item,
  ItemPerson,
  Line,
  PersonInput,
  TgEngineInput,
  TgIccResult,
  TgTaxResult,
  Text,
} from './types.js';
import { tgPeriodParams } from './part-year.js';

const NB = '\u00a0';
/** Centimes per km as francs: 70 -> "0.70". */
const perKm = (c: number) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;

/** 12000 -> "12’000". */
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '’');

class Notes {
  readonly assumptions: Text[] = [];
  readonly notCounted: Text[] = [];
  readonly unsupported: Text[] = [];
  readonly unverified: Text[] = [];
  readonly limits: LimitApplied[] = [];
  add(list: Text[], text: Text) {
    if (!list.some((x) => x.en === text.en)) list.push(text);
  }
  /**
   * A limit a cantonal rule applied (SPEC.md 10.0), on `code` for `person`, cited by the constant
   * that sets it: `given` before the rule, `counted` after it. `rule` names it as the federal
   * concepts are (packages/rules-ch, ifd/items.ts).
   */
  limit(
    rule: string,
    p: { source: string },
    code: string,
    person: LimitApplied['person'],
    given: number,
    limit: number,
    counted: number,
    kind: LimitApplied['kind'] = 'cap',
  ) {
    this.limits.push({
      code,
      person,
      tax: 'icc',
      kind,
      given,
      limit,
      counted,
      source: p.source,
      rule,
    });
  }
}

/** An item for this line and person; its label and its source come from the catalogue. */
function item(code: string, person: ItemPerson, tr: Trace, amount: number, how: Text): Item {
  const r = RUBRICS[code]!;
  tr.src(r.source);
  return { code, person, ...tr.line(amount, r.label, how) };
}

function wealthItem(code: string, tr: Trace, amount: number, how: Text): Item {
  const r = WEALTH_RUBRICS[code]!;
  tr.src(r.source);
  return { code, person: 'household', ...tr.line(amount, r.label, how) };
}

/** Sum of amounts read into a trace, to the franc. */
function total(tr: Trace, amounts: readonly (Amount | undefined)[]): number {
  return roundFranc(amounts.reduce((s, a) => s + tr.a(a), 0));
}

const given = (value: number) =>
  t(
    `As given: ${chf(value)}.`,
    `Tel que donné${NB}: ${chf(value)}.`,
    `Wie angegeben: ${chf(value)}.`,
    `Come indicato: ${chf(value)}.`,
  );

interface Salary {
  /** Box 11: box 8 less boxes 9 and 10, to the franc. */
  net: number;
  gross: number;
  social: number;
  /** Box 10.1 or 10.2 shows a pension fund. */
  fund: boolean;
  tr: Trace;
}

function salary(employments: readonly EmploymentInput[]): Salary {
  const tr = new Trace();
  let gross = 0;
  let social = 0;
  let fund = 0;
  let buyIn = 0;
  for (const e of employments) {
    gross += tr.a(e.gross);
    social += tr.a(e.socialContributions);
    fund += tr.a(e.pensionFund);
    buyIn += tr.a(e.pensionBuyIn);
  }
  return {
    net: roundFranc(Math.max(0, gross - social - fund - buyIn)),
    gross,
    social,
    fund: fund > 0 || buyIn > 0,
    tr,
  };
}

/** Travel to work (BKV § 1) before the cap, and how it was found (no full stop). */
function travel(
  P: TgYearParams,
  p: PersonInput,
  main: readonly EmploymentInput[],
  tr: Trace,
  notes: Notes,
): { cost: number; how: Text } {
  const mode = p.commuteMode;
  if (mode) tr.with(answered(mode.facts, mode.status));
  const none = (how: Text) => ({ cost: 0, how });
  if (main.length && main.every((e) => e.freeTransport)) {
    notes.add(notes.assumptions, NOTE.freeTransport);
    return none(
      t(
        'travel: transport provided',
        `transport${NB}: fourni par l’employeur`,
        'Arbeitsweg: Transport wird gestellt',
        'tragitto: trasporto fornito',
      ),
    );
  }
  if (mode?.by === 'home' || mode?.by === 'walk') {
    return none(
      t('travel: none', `transport${NB}: aucun`, 'Arbeitsweg: keiner', 'tragitto: nessuno'),
    );
  }
  const v = P.amounts.travel;
  const vehicle = mode?.by === 'car' || mode?.by === 'motorbike';
  if (vehicle && mode.transitUsable === false) {
    const car = mode.by === 'car';
    // No usable public transport: per km, there and back each working day.
    if (!mode.kmOneWay || !mode.days) {
      notes.add(notes.notCounted, NOTE.drivingDetails);
      return none(
        t(
          'travel: not counted',
          `transport${NB}: non compté`,
          'Arbeitsweg: nicht gezählt',
          'tragitto: non conteggiato',
        ),
      );
    }
    notes.add(notes.assumptions, NOTE.vehicleReason);
    const rates = tr.p(v);
    const steps = car ? rates.car : [{ km: null, perKm: rates.motorbikePerKm }];
    const cost = vehicleCost(mode.kmOneWay, mode.days, steps);
    const km = `${mode.kmOneWay} km x 2 x ${mode.days}`;
    const at = (upTo: string, above: string) =>
      steps
        .map((x) =>
          x.km !== null
            ? `CHF ${perKm(x.perKm)} ${upTo} ${thousands(x.km)} km`
            : `CHF ${perKm(x.perKm)}${steps.length > 1 ? ` ${above}` : ''}`,
        )
        .join(', ');
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (${car ? 'car' : 'motorbike'}, no usable public transport: ${km} days, per km ${at('up to', 'above')})`,
        `transport ${chf(cost)} (${car ? 'voiture' : 'moto'}, sans transports publics utilisables${NB}: ${km} jours, par km ${at('jusqu’à', 'au-delà')})`,
        `Arbeitsweg ${chf(cost)} (${car ? 'Auto' : 'Motorrad'}, keine nutzbaren öffentlichen Verkehrsmittel: ${km} Tage, pro km ${at('bis', 'darüber')})`,
        `tragitto ${chf(cost)} (${car ? 'auto' : 'moto'}, senza mezzi pubblici utilizzabili: ${km} giorni, al km ${at('fino a', 'oltre')})`,
      ),
    };
  }
  if (mode?.by === 'bike') {
    const year = tr.p(v).bikePerYear;
    notes.add(notes.assumptions, NOTE.bikeFlat);
    return {
      cost: year,
      how: t(
        `travel ${chf(year)} (bike, moped or small motorbike with a yellow plate, the flat amount a year)`,
        `transport ${chf(year)} (vélo, cyclomoteur ou petite moto à plaque jaune, le forfait annuel)`,
        `Arbeitsweg ${chf(year)} (Velo, Mofa oder Kleinmotorrad mit gelbem Kontrollschild, die Jahrespauschale)`,
        `tragitto ${chf(year)} (bicicletta, ciclomotore o piccola moto con targa gialla, il forfait annuo)`,
      ),
    };
  }
  // Public transport: what it cost; a car or a motorbike when public transport could be used: what
  // public transport would have cost (BKV § 1 Abs. 1 Ziff. 1 and 3).
  if (!mode && !p.commuteCost) {
    return none(
      t(
        'travel: nothing given',
        `transport${NB}: rien d’indiqué`,
        'Arbeitsweg: nichts angegeben',
        'tragitto: nessuna indicazione',
      ),
    );
  }
  if (!p.commuteCost) {
    notes.add(notes.notCounted, vehicle ? NOTE.drivingDetails : NOTE.transitDetails);
    return none(
      t(
        'travel: not counted',
        `transport${NB}: non compté`,
        'Arbeitsweg: nicht gezählt',
        'tragitto: non conteggiato',
      ),
    );
  }
  const cost = total(tr, [p.commuteCost]);
  return {
    cost,
    how: vehicle
      ? t(
          `travel ${chf(cost)} (what public transport would have cost)`,
          `transport ${chf(cost)} (ce qu’auraient coûté les transports publics)`,
          `Arbeitsweg ${chf(cost)} (was die öffentlichen Verkehrsmittel gekostet hätten)`,
          `tragitto ${chf(cost)} (quanto sarebbero costati i mezzi pubblici)`,
        )
      : t(
          `travel ${chf(cost)} (public transport, what it cost)`,
          `transport ${chf(cost)} (transports publics, frais effectifs)`,
          `Arbeitsweg ${chf(cost)} (öffentlicher Verkehr, was er gekostet hat)`,
          `tragitto ${chf(cost)} (mezzi pubblici, quanto sono costati)`,
        ),
  };
}

interface PersonFigures {
  id: 'p1' | 'p2';
  /** Alimony received for oneself (one line for the household). */
  alimony: { amount: number; tr: Trace } | null;
  /** Salaries, allowances and the business's result, less the professional costs (childcare). */
  earned: number;
  /** Earns, or runs a business, also in a year of loss (childcare). */
  works: boolean;
  business?: BusinessFigures;
}

function personItems(P: TgYearParams, p: PersonInput, items: Item[], notes: Notes): PersonFigures {
  const A = P.amounts;
  const id = p.id;
  const all = p.employments ?? [];
  // A side job needs a main job next to it (StP 29 Nr. 18 ch. 3.1): alone, it is the main job.
  const sideOnly = all.length > 0 && all.every((e) => e.side);
  if (sideOnly) notes.add(notes.assumptions, NOTE.sideOnly);
  const main = sideOnly ? all : all.filter((e) => !e.side);
  const side = sideOnly ? [] : all.filter((e) => e.side);
  const mainSalary = salary(main);
  const sideSalary = salary(side);
  // Self-employment (./business.ts).
  const business = businessOf(TG_BUSINESS, p, P.taxYear);
  const salaryHow = (net: number) =>
    t(
      `Gross salary less social and pension fund contributions and buy-ins (salary certificate boxes 8 - 9 - 10 = box 11): ${chf(net)}.`,
      `Salaire brut moins cotisations sociales, cotisations et rachats de prévoyance (certificat de salaire, chiffres 8 - 9 - 10 = chiffre 11)${NB}: ${chf(net)}.`,
      `Bruttolohn minus Sozialbeiträge, Pensionskassenbeiträge und Einkäufe (Lohnausweis Ziffern 8 - 9 - 10 = Ziffer 11): ${chf(net)}.`,
      `Salario lordo meno contributi sociali, contributi alla cassa pensione e riscatti (certificato di salario, cifre 8 - 9 - 10 = cifra 11): ${chf(net)}.`,
    );
  if (main.length) {
    items.push(
      item(PERSON_CODES.main[id], id, mainSalary.tr, mainSalary.net, salaryHow(mainSalary.net)),
    );
  }
  if (side.length) {
    items.push(
      item(PERSON_CODES.side[id], id, sideSalary.tr, sideSalary.net, salaryHow(sideSalary.net)),
    );
  }

  // Professional costs of the main job (StG § 29; BKV).
  const costs = items.length;
  if (main.length) {
    const trTravel = new Trace().with(mainSalary.tr);
    const tv = travel(P, p, main, trTravel, notes);
    if (tv.cost > 0) {
      const max = trTravel.p(A.travel).max;
      const v = Math.min(tv.cost, max);
      notes.limit('commute', A.travel, PERSON_CODES.travel[id], id, tv.cost, max, v);
      const how =
        v < tv.cost
          ? t(
              `${tv.how.en}; at most ${chf(max)} a year: ${chf(v)}.`,
              `${tv.how.fr}${NB}; au plus ${chf(max)} par an${NB}: ${chf(v)}.`,
              `${tv.how.de}; höchstens ${chf(max)} pro Jahr: ${chf(v)}.`,
              `${tv.how.it}; al massimo ${chf(max)} all’anno: ${chf(v)}.`,
            )
          : t(`${tv.how.en}.`, `${tv.how.fr}.`, `${tv.how.de}.`, `${tv.how.it}.`);
      items.push(item(PERSON_CODES.travel[id], id, trTravel, -v, how));
    }

    if (p.commuteMode?.by === 'home') {
      notes.add(notes.assumptions, NOTE.workFromHome);
    } else if ((p.mealDays ?? 0) > 0) {
      const tr = new Trace();
      tr.a({ value: 0, facts: p.mealFacts ?? [] });
      const m = tr.p(A.meals);
      const canteen = main.some((e) => e.canteen);
      const days = p.mealDays ?? 0;
      const meals = mealsDeduction(days, canteen, m);
      const [perDay, perYear] = canteen ? [m.halfPerDay, m.halfPerYear] : [m.perDay, m.perYear];
      notes.limit(
        'meals',
        A.meals,
        canteen ? PERSON_CODES.mealsHalf[id] : PERSON_CODES.meals[id],
        id,
        days * perDay,
        perYear,
        meals,
      );
      if (meals > 0) {
        items.push(
          item(
            canteen ? PERSON_CODES.mealsHalf[id] : PERSON_CODES.meals[id],
            id,
            tr,
            -meals,
            t(
              `${days} days of lunch away from home x ${chf(perDay)}${canteen ? ' (half: canteen or meal vouchers, box G)' : ''}, at most ${chf(perYear)} a year: ${chf(meals)}.`,
              `${days} jours de repas hors du domicile x ${chf(perDay)}${canteen ? ` (moitié${NB}: cantine ou bons de repas, case G)` : ''}, au plus ${chf(perYear)} par an${NB}: ${chf(meals)}.`,
              `${days} Tage mit Mittagessen auswärts x ${chf(perDay)}${canteen ? ' (die Hälfte: Kantine oder Lunch-Checks, Feld G)' : ''}, höchstens ${chf(perYear)} pro Jahr: ${chf(meals)}.`,
              `${days} giorni di pranzo fuori casa x ${chf(perDay)}${canteen ? ' (la metà: mensa o buoni pasto, casella G)' : ''}, al massimo ${chf(perYear)} all’anno: ${chf(meals)}.`,
            ),
          ),
        );
      }
    }

    // Other costs: the flat amount, or the actual costs when higher (BKV § 4a).
    const tr = new Trace().with(mainSalary.tr).src(otherCostsRule.source);
    const o = tr.p(A.otherFlat);
    const flat = otherFlat(mainSalary.net, o);
    const actual = p.otherProfessionalCosts ? total(tr, [p.otherProfessionalCosts]) : 0;
    if (actual) {
      notes.limit(
        'professional.flat',
        A.otherFlat,
        actual > flat ? PERSON_CODES.otherActual[id] : PERSON_CODES.otherFlat[id],
        id,
        actual,
        flat,
        Math.max(actual, flat),
        'choice',
      );
    }
    if (actual <= flat && flat > 0) notes.add(notes.assumptions, NOTE.costsFullYear);
    if (actual > flat) {
      items.push(
        item(
          PERSON_CODES.otherActual[id],
          id,
          tr,
          -actual,
          t(
            `The actual costs ${chf(actual)} are higher than the flat amount ${chf(flat)}: ${chf(actual)}.`,
            `Les frais effectifs ${chf(actual)} dépassent le forfait ${chf(flat)}${NB}: ${chf(actual)}.`,
            `Die effektiven Kosten ${chf(actual)} sind höher als die Pauschale ${chf(flat)}: ${chf(actual)}.`,
            `Le spese effettive ${chf(actual)} superano il forfait ${chf(flat)}: ${chf(actual)}.`,
          ),
        ),
      );
    } else if (flat > 0) {
      items.push(
        item(
          PERSON_CODES.otherFlat[id],
          id,
          tr,
          -flat,
          t(
            `3 % of the net salary ${chf(mainSalary.net)}, at least ${chf(o.min)}, at most ${chf(o.max)}: ${chf(flat)}.${actual ? ` The actual costs given, ${chf(actual)}, are lower.` : ''}`,
            `3${NB}% du salaire net ${chf(mainSalary.net)}, au moins ${chf(o.min)}, au plus ${chf(o.max)}${NB}: ${chf(flat)}.${actual ? ` Les frais effectifs indiqués, ${chf(actual)}, sont inférieurs.` : ''}`,
            `3 % des Nettolohns ${chf(mainSalary.net)}, mindestens ${chf(o.min)}, höchstens ${chf(o.max)}: ${chf(flat)}.${actual ? ` Die angegebenen tatsächlichen Kosten, ${chf(actual)}, sind tiefer.` : ''}`,
            `3 % del salario netto ${chf(mainSalary.net)}, almeno ${chf(o.min)}, al massimo ${chf(o.max)}: ${chf(flat)}.${actual ? ` Le spese effettive indicate, ${chf(actual)}, sono più basse.` : ''}`,
          ),
        ),
      );
    }
  }

  // Side jobs (BKV § 4b): a flat share of their income together, never more than it.
  if (side.length) {
    const tr = new Trace().with(sideSalary.tr).src(sideJobRule.source);
    const sp = tr.p(A.sideJob);
    const flat = sideJobFlat(sideSalary.net, sp);
    if (flat > 0) {
      notes.add(notes.unverified, NOTE.sideShare);
      items.push(
        item(
          PERSON_CODES.sideCosts[id],
          id,
          tr,
          -flat,
          t(
            `20 % of the side job’s net income ${chf(sideSalary.net)}, at least ${chf(sp.min)}, at most ${chf(sp.max)}, never more than the income: ${chf(flat)}.`,
            `20${NB}% du revenu net de l’activité accessoire ${chf(sideSalary.net)}, au moins ${chf(sp.min)}, au plus ${chf(sp.max)}, jamais plus que ce revenu${NB}: ${chf(flat)}.`,
            `20 % des Nettoeinkommens aus dem Nebenerwerb ${chf(sideSalary.net)}, mindestens ${chf(sp.min)}, höchstens ${chf(sp.max)}, nie mehr als dieses Einkommen: ${chf(flat)}.`,
            `20 % del reddito netto dell’attività accessoria ${chf(sideSalary.net)}, almeno ${chf(sp.min)}, al massimo ${chf(sp.max)}, mai più di questo reddito: ${chf(flat)}.`,
          ),
        ),
      );
    }
  }
  const professionalCosts = -items.slice(costs).reduce((x, i) => x + i.amount, 0);

  // Pensions and allowances.
  const own = (code: string, amounts: readonly (Amount | undefined)[], note?: Text) => {
    if (!amounts.some(Boolean)) return 0;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value <= 0) return 0;
    if (note) notes.add(notes.assumptions, note);
    items.push(item(code, id, tr, value, given(value)));
    return value;
  };
  own(PERSON_CODES.avs[id], [p.pensionAvs]);
  own(PERSON_CODES.pension[id], [p.pensionOccupational, p.pensionOther], NOTE.pensions);
  const allowances =
    own(PERSON_CODES.allowances[id], [p.replacementIncome]) +
    own(PERSON_CODES.unemployment[id], [p.unemploymentBenefits]);

  // Pension fund buy-ins paid directly.
  if (p.pensionBuyIn) {
    const tr = new Trace().src(buyInRule.source);
    const paid = total(tr, [p.pensionBuyIn]);
    if (paid > 0) items.push(item(PERSON_CODES.buyIn[id], id, tr, -paid, given(paid)));
  }

  // Pillar 3a: the federal limits (StG § 34 Abs. 1 Ziff. 7); a catch-up from 2026, at most the
  // small maximum.
  const hasPensionFund = p.hasPensionFund ?? (mainSalary.fund || sideSalary.fund);
  let catchUp: Amount | undefined;
  if (p.pillar3aCatchUp && (p.pillar3aCatchUp.value ?? 0) > 0) {
    const max = A.pillar3a.value.withFund;
    if (p.pillar3aCatchUp.value > max) notes.add(notes.notCounted, NOTE.catchUpCap);
    catchUp = { ...p.pillar3aCatchUp, value: Math.min(p.pillar3aCatchUp.value, max) };
  }
  const r3a = federalPillar3a(
    { pillar3a: A.pillar3a },
    {
      ...(p.pillar3a ? { paid: p.pillar3a } : {}),
      ...(catchUp ? { catchUp } : {}),
      hasFund: hasPensionFund,
      gross: mainSalary.gross + sideSalary.gross,
      social: mainSalary.social + sideSalary.social,
      self: 0,
      earnedFrom: [mainSalary.tr, sideSalary.tr],
      ...(business ? { business: business.for3a('icc') } : {}),
      ...(catchUp ? { cantonalLaw: ['tg-na-stp-34-16-saeule-3a-hoehe'] } : {}),
    },
  );
  for (const n of r3a.notCounted) notes.add(notes.notCounted, n);
  for (const l of r3a.limits) {
    notes.limits.push({
      code: PERSON_CODES.pillar3a[id],
      person: id,
      tax: 'icc',
      kind: l.kind,
      given: l.given,
      limit: l.limit,
      counted: l.counted,
      source: l.param.source,
      ...(l.param.estimate ? { estimate: true } : {}),
      rule: 'pillar3a',
    });
  }
  if (r3a.deduction && r3a.deduction.amount < 0) {
    items.push(
      item(
        PERSON_CODES.pillar3a[id],
        id,
        r3a.deduction.trace,
        r3a.deduction.amount,
        r3a.deduction.how,
      ),
    );
  }

  // Professional training: at most per person.
  if (p.trainingCosts) {
    const tr = new Trace();
    const paid = total(tr, [p.trainingCosts]);
    const max = tr.p(A.training);
    if (paid > 0) {
      const amount = Math.min(paid, max);
      notes.limit('training', A.training, PERSON_CODES.training[id], id, paid, max, amount);
      items.push(
        item(
          PERSON_CODES.training[id],
          id,
          tr,
          -amount,
          t(
            `Paid ${chf(paid)}, at most ${chf(max)}: ${chf(amount)}.`,
            `Payé ${chf(paid)}, au plus ${chf(max)}${NB}: ${chf(amount)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(max)}: ${chf(amount)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(max)}: ${chf(amount)}.`,
          ),
        ),
      );
    }
  }

  let alimony: PersonFigures['alimony'] = null;
  if (p.alimonyReceived) {
    const tr = new Trace();
    const amount = total(tr, [p.alimonyReceived]);
    if (amount > 0) alimony = { amount, tr };
  }

  const earned = mainSalary.net + sideSalary.net + allowances + (business?.earned ?? 0);
  return {
    id,
    earned: Math.max(0, earned - professionalCosts),
    works: earned > 0 || business !== undefined,
    ...(business ? { business } : {}),
    alimony,
  };
}

/** A child as the deductions read it. */
interface CountedChild {
  /** Its place in the children given, from 1. */
  n: number;
  /** What of its deductions this household has: all, half in alternating custody, or none. */
  weight: 1 | 0.5 | 0;
  /** Lives with you: Vollsplitting for a single parent, childcare. */
  lives: boolean;
  band?: ChildBand;
  minor: boolean;
  input: ChildInput;
}

const SHARED_NOTE = {
  together_more: NOTE.shared_together_more,
  together_less: NOTE.shared_together_less,
  apart_more: NOTE.shared_apart_more,
  apart_less: NOTE.shared_apart_less,
} as const;

/**
 * Who counts the children, and whether the household has Vollsplitting: spouses, or a parent living
 * with a child they mainly support (StG § 36, § 37 Abs. 2; StV § 12a; StP 36 Nr. 6, 37 Nr. 1 ch. 3).
 */
function familyOf(
  input: TgEngineInput,
  given: readonly ChildInput[],
  couple: boolean,
  notes: Notes,
): { splitting: boolean; children: CountedChild[]; sources: string[] } {
  const children: CountedChild[] = [];
  const sources = [familySituation.source];
  let mainlyMine = true;
  for (const [i, ch] of given.entries()) {
    const lives = ch.livesWithYou ?? true;
    const minor = ch.band === undefined || isMinor(ch.band);
    let weight: CountedChild['weight'];
    if (ch.custody === 'full') {
      weight = 1;
      if (!lives) notes.add(notes.assumptions, NOTE.childNotWithYou);
    } else if (couple) {
      notes.add(notes.unsupported, NOTE.marriedShared);
      continue;
    } else {
      sources.push(sharedCustody.source);
      if (!minor) {
        notes.add(notes.unsupported, NOTE.adultShared);
        continue;
      }
      if (input.childSupport === 'receives') {
        weight = 1;
        notes.add(notes.assumptions, NOTE.childSupportReceived);
      } else if (input.childSupport === 'pays') {
        weight = 0;
        notes.add(notes.assumptions, NOTE.childSupportPaid);
      } else if (input.childSupport === 'none') {
        const care = input.sharedCare;
        if (care === undefined) {
          notes.add(notes.unsupported, NOTE.sharedCare);
          continue;
        }
        weight = care === 'together_more' ? 1 : care === 'together_less' ? 0 : 0.5;
        mainlyMine = care === 'together_more' || care === 'apart_more';
        notes.add(notes.assumptions, SHARED_NOTE[care]);
      } else {
        notes.add(notes.unsupported, NOTE.childSupport);
        continue;
      }
    }
    if (weight && !ch.band) notes.add(notes.unsupported, NOTE.childBand);
    children.push({
      n: i + 1,
      weight,
      lives,
      ...(ch.band ? { band: ch.band } : {}),
      minor,
      input: ch,
    });
  }
  const counted = children.filter((c) => c.weight);
  if (counted.length) {
    notes.add(notes.assumptions, NOTE.childrenAtCharge);
    sources.push(childRule.source);
  }
  const splitting =
    couple || counted.some((c) => c.lives && (c.input.custody === 'full' || mainlyMine));
  if (splitting) sources.push(splittingRule.source);
  return { splitting, children, sources: [...new Set(sources)] };
}

/** The church tax's shares, when asked for: [] when nobody is a member, undefined when not asked. */
function churchOf(
  input: TgEngineInput,
  couple: boolean,
  commune: TgCommune,
  notes: Notes,
): ChurchShare[] | undefined {
  const church = input.church;
  if (!church) {
    notes.add(notes.notCounted, NOTE.churchNotAsked);
    return undefined;
  }
  const members: ['p1' | 'p2', Confession][] = couple
    ? [
        ['p1', church.p1 ?? 'none'],
        ['p2', church.p2 ?? 'none'],
      ]
    : [['p1', church.p1 ?? 'none']];
  const confessions = members.map(([, c]) => c);
  if (confessions.every((c) => c === 'none')) return [];
  notes.add(notes.unverified, NOTE.churchRates);
  const mixed = new Set(confessions).size > 1;
  if (mixed) notes.add(notes.assumptions, NOTE.churchMixed);
  const shares: ChurchShare[] = [];
  for (const [person, c] of members) {
    if (c === 'none') continue;
    if (!mixed && shares.length) break; // one church for the household
    shares.push({
      person: mixed ? person : 'household',
      confession: c,
      rate: commune[c],
      share: mixed ? 50 : 100,
    });
  }
  return shares;
}

/**
 * The return of a household: a full year's, or with `run` a part year's own period (./part-year.ts),
 * its yearly amounts reduced and its tax at the rate of the year already computed.
 */
export function computeReturn(input: TgEngineInput, run?: PartYearRun<TgTaxResult>): TgTaxResult {
  const P = run ? tgPeriodParams(tgParamsFor(input.taxYear), run.py) : tgParamsFor(input.taxYear);
  const A = P.amounts;
  const y: TgTaxYear = P.taxYear;
  const ref = communeRef(y, input.communeBfs); // throws for an unknown commune
  const commune = communeOf(y, input.communeBfs);
  const notes = new Notes();
  const couple = input.civilStatus === 'married';
  const people = [...input.people].sort((a, b) => a.id.localeCompare(b.id));
  if (!people.some((p) => p.id === 'p1')) throw new TgInputError('people must include p1');
  if (!couple && people.some((p) => p.id === 'p2')) {
    throw new TgInputError('p2 is the spouse: only for a married couple');
  }
  if (new Set(people.map((p) => p.id)).size !== people.length) {
    throw new TgInputError('each person once');
  }
  const hh = input.household ?? {};
  if (!run) {
    notes.add(notes.assumptions, NOTE.wholeYear);
    notes.add(notes.assumptions, NOTE.fullYear);
  }
  notes.add(notes.notCounted, NOTE.fireLevy);
  notes.add(notes.notCounted, NOTE.otherDeductions);

  const kids = withHouseholdChildcare(input, couple, P, notes, run);
  const fam = familyOf(input, kids, couple, notes);
  const church = churchOf(input, couple, commune, notes);
  const base = { canton: 'TG' as const, taxYear: y, commune: ref, ifd: null };
  const result = (lines: readonly Line[]): TgTaxResult => ({
    ...base,
    icc: null,
    total: null,
    estimates: lines.some((l) => l.estimates?.includes('input-estimate'))
      ? [{ id: 'input-estimate', what: ESTIMATE_TEXT['input-estimate'] }]
      : [],
    needsOk: lines.filter((l) => l.needsOk).length,
    complete: !lines.some((l) => l.incomplete),
    incomplete: lines.filter((l) => l.incomplete).map((l) => l.label),
    assumptions: notes.assumptions,
    notCounted: notes.notCounted,
    unsupported: notes.unsupported,
    unverifiedRules: [],
    limits: notes.limits,
  });
  // Something every later line rests on is missing or not supported (a question about the family):
  // the result says that first.
  if (notes.unsupported.length) return result([]);

  const items: Item[] = [];
  const figures = people.map((p) => personItems(P, p, items, notes));
  // Self-employment (./business.ts): its lines in both taxes.
  const own = businessLines(
    figures.map((f) => f.business),
    TG_BUSINESS,
    item,
  );
  items.push(...own.icc);
  const counted = fam.children.filter((c) => c.weight);
  const weights = counted.reduce((x, c) => x + c.weight, 0);

  // Income of the household: accounts and securities, alimony and child support, other income.
  const incomeTr = new Trace();
  const valueTr = new Trace();
  const movableIncome = total(
    incomeTr,
    (input.movable ?? []).map((m) => m.income),
  );
  const movableValue = total(
    valueTr,
    (input.movable ?? []).map((m) => m.value),
  );
  if (movableIncome > 0) {
    items.push(
      item(
        'wertschriften',
        'household',
        incomeTr,
        movableIncome,
        t(
          `Gross income of the accounts and securities: ${chf(movableIncome)}.`,
          `Rendement brut des avoirs et des titres${NB}: ${chf(movableIncome)}.`,
          `Bruttoertrag der Konten und Wertschriften: ${chf(movableIncome)}.`,
          `Reddito lordo di conti e titoli: ${chf(movableIncome)}.`,
        ),
      ),
    );
  }
  const alimony = figures.filter((f) => f.alimony);
  if (alimony.length) {
    const tr = new Trace().with(...alimony.map((f) => f.alimony!.tr));
    const amount = alimony.reduce((s, f) => s + f.alimony!.amount, 0);
    items.push(item('alimente', 'household', tr, amount, given(amount)));
  }
  const householdGiven = (code: string, amounts: readonly (Amount | undefined)[], sign: 1 | -1) => {
    if (!amounts.some(Boolean)) return 0;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value <= 0) return 0;
    items.push(item(code, 'household', tr, sign * value, given(value)));
    return value;
  };
  householdGiven('kinderalimente', [hh.childSupportReceived], 1);
  householdGiven('uebrige', [hh.otherIncome], 1);

  // The home its owners live in (./home.ts): its rental value, its upkeep and its value.
  const home = input.home
    ? ownHome(TG_HOME, input.home, input.taxYear, String(input.communeBfs))
    : undefined;
  if (home) {
    items.push(...homeItems(home, 'icc'));
    notes.limits.push(...homeLimits(home, 'icc', 'unterhalt-liegenschaft'));
  }

  // Private debt interest: up to the income from wealth, gross, plus a fixed amount (§ 34 Ziff. 3).
  if (hh.debtInterest) {
    const tr = new Trace().with(incomeTr);
    const paid = total(tr, [hh.debtInterest]);
    const extra = tr.p(A.debtInterestExtra);
    tr.from(home?.icc.rental);
    const cap = movableIncome + (home?.gross.icc ?? 0) + extra;
    const ded = Math.min(paid, cap);
    notes.limit('debt_interest', A.debtInterestExtra, 'schuldzinsen', 'household', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          'schuldzinsen',
          'household',
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most the income from your wealth plus ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus le rendement de votre fortune plus ${chf(extra)} (${chf(cap)})${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens der Ertrag deines Vermögens plus ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo il reddito della tua sostanza più ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
          ),
        ),
      );
    }
  }
  householdGiven('alimente-bezahlt', [hh.alimonyPaid], -1);
  householdGiven('kinderalimente-bezahlt', [hh.childSupportPaid], -1);

  // Insurance premiums and savings interest: what was paid, less the subsidies, up to the maximum
  // (§ 34 Abs. 1 Ziff. 9).
  {
    const tr = new Trace();
    const paid = total(tr, [
      hh.healthPremiums,
      hh.accidentPremiums,
      hh.lifeInsurancePremiums,
      hh.savingsInterest,
    ]);
    const subsidy = total(tr, [hh.healthSubsidy]);
    const net = Math.max(0, paid - subsidy);
    const ins = tr.p(A.insurance);
    const cap = roundFranc(insuranceCap(ins, couple, weights));
    if (counted.length) tr.src(...fam.sources);
    if (net === 0) notes.add(notes.notCounted, NOTE.insuranceNone);
    else {
      if (!hh.savingsInterest && movableIncome > 0 && net < cap) {
        notes.add(notes.notCounted, NOTE.savingsInterest);
      }
      const ded = Math.min(net, cap);
      notes.limit('insurance', A.insurance, 'versicherung', 'household', net, cap, ded);
      const capHow = t(
        `${couple ? 'married couple' : 'single taxpayer'} ${chf(couple ? ins.married : ins.other)}${weights ? ` plus ${weights} x ${chf(ins.perChild)} for the children` : ''}`,
        `${couple ? 'couple marié' : 'personne seule'} ${chf(couple ? ins.married : ins.other)}${weights ? ` plus ${String(weights).replace('.', ',')} x ${chf(ins.perChild)} pour les enfants` : ''}`,
        `${couple ? 'Ehepaar' : 'alleinstehende Person'} ${chf(couple ? ins.married : ins.other)}${weights ? ` plus ${weights} x ${chf(ins.perChild)} für die Kinder` : ''}`,
        `${couple ? 'coppia sposata' : 'persona sola'} ${chf(couple ? ins.married : ins.other)}${weights ? ` più ${String(weights).replace('.', ',')} x ${chf(ins.perChild)} per i figli` : ''}`,
      );
      items.push(
        item(
          'versicherung',
          'household',
          tr,
          -ded,
          t(
            `Premiums and savings interest ${chf(paid)}${subsidy ? ` less subsidies ${chf(subsidy)}` : ''}: ${chf(net)}; at most ${capHow.en} = ${chf(cap)}: ${chf(ded)}.`,
            `Primes et intérêts de l’épargne ${chf(paid)}${subsidy ? ` moins subsides ${chf(subsidy)}` : ''}${NB}: ${chf(net)}${NB}; au plus ${capHow.fr} = ${chf(cap)}${NB}: ${chf(ded)}.`,
            `Prämien und Sparzinsen ${chf(paid)}${subsidy ? ` abzüglich Verbilligungen ${chf(subsidy)}` : ''}: ${chf(net)}; höchstens ${capHow.de} = ${chf(cap)}: ${chf(ded)}.`,
            `Premi e interessi sui risparmi ${chf(paid)}${subsidy ? ` meno i sussidi ${chf(subsidy)}` : ''}: ${chf(net)}; al massimo ${capHow.it} = ${chf(cap)}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  householdGiven('vermoegensverwaltung', [hh.bankFees], -1);
  if (hh.bankFees || movableValue > 0) notes.add(notes.notCounted, NOTE.custodyFlat);

  // Childcare (§ 34 Abs. 1 Ziff. 13; StV § 11c): per child under 14 living with you, while you work
  // (a couple: both), a share of what was paid, up to the lower earned income less its costs.
  const withCare = fam.children.filter((c) => c.input.childcare);
  if (withCare.length) {
    const working = couple
      ? figures.length === 2 && figures.every((f) => f.works)
      : figures.some((f) => f.works);
    const tr = new Trace().src(childcareRule.source, ...fam.sources);
    const care = tr.p(A.childcare);
    let ded = 0;
    const parts: string[] = [];
    for (const ch of withCare) {
      if (!ch.weight) {
        notes.add(notes.notCounted, NOTE.childcareOtherParent);
        continue;
      }
      if (!ch.lives) continue;
      if (ch.input.under14 === false) {
        if ((ch.input.childcare?.value ?? 0) > 0) notes.add(notes.notCounted, NOTE.childcareAge);
        continue;
      }
      if (!working) {
        notes.add(notes.notCounted, NOTE.childcareWork);
        continue;
      }
      if (ch.input.under14 === undefined) notes.add(notes.assumptions, NOTE.under14);
      notes.add(notes.assumptions, NOTE.childcareShare);
      const paid = total(tr, [ch.input.childcare]);
      const one = childcareDeduction(paid, care, ch.weight);
      notes.limit(
        'childcare',
        A.childcare,
        'drittbetreuung',
        `child${ch.n}`,
        one.counted,
        one.cap,
        one.deduction,
      );
      ded += one.deduction;
      parts.push(chf(one.deduction));
    }
    const lower = Math.min(...figures.map((f) => f.earned));
    if (ded > lower) {
      notes.limit(
        'childcare.income',
        A.childcare,
        'drittbetreuung',
        'household',
        ded,
        lower,
        lower,
      );
      notes.add(notes.notCounted, NOTE.childcareIncome);
    }
    const off = roundFranc(Math.min(ded, lower));
    if (off > 0) {
      const cap = chf(care.max);
      const less = off < ded;
      items.push(
        item(
          'drittbetreuung',
          'household',
          tr,
          -off,
          t(
            `Per child under 14 living with you, 75 % of what was paid, at most ${cap} (half in alternating custody): ${parts.join(' + ')} = ${chf(ded)}${less ? `; at most the lower earned income less its professional costs: ${chf(off)}` : ''}.`,
            `Par enfant de moins de 14 ans vivant avec vous, 75${NB}% de ce qui a été payé, au plus ${cap} (la moitié en garde alternée)${NB}: ${parts.join(' + ')} = ${chf(ded)}${less ? `${NB}; au plus le plus petit revenu d’activité moins ses frais professionnels${NB}: ${chf(off)}` : ''}.`,
            `Pro Kind unter 14, das bei dir lebt, 75 % des Bezahlten, höchstens ${cap} (die Hälfte bei alternierender Obhut): ${parts.join(' + ')} = ${chf(ded)}${less ? `; höchstens das tiefere Erwerbseinkommen abzüglich seiner Berufskosten: ${chf(off)}` : ''}.`,
            `Per ogni figlio di meno di 14 anni che vive con te il 75 % di quanto pagato, al massimo ${cap} (la metà in custodia alternata): ${parts.join(' + ')} = ${chf(ded)}${less ? `; al massimo il reddito da lavoro più basso meno le sue spese professionali: ${chf(off)}` : ''}.`,
          ),
        ),
      );
    }
  }

  // Political parties: at most one amount, for everyone.
  if (hh.politicalParty) {
    const tr = new Trace();
    const paid = total(tr, [hh.politicalParty]);
    const max = tr.p(A.party);
    const ded = Math.min(paid, max);
    notes.limit('party', A.party, 'parteien', 'household', paid, max, ded);
    if (ded > 0) {
      items.push(
        item(
          'parteien',
          'household',
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most ${chf(max)}: ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus ${chf(max)}${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(max)}: ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(max)}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Illness costs above 5 % of the Nettoeinkommen; donations once they are above CHF 200, up to
  // CHF 8,000 or 20 % of it.
  const netBaseLine = (): Line => {
    const s = subtotals(items);
    return new Trace()
      .from(...items)
      .line(
        s.netBase,
        t(
          'the Nettoeinkommen',
          'le revenu net (Nettoeinkommen)',
          'das Nettoeinkommen',
          'il reddito netto (Nettoeinkommen)',
        ),
        t('', '', '', ''),
      );
  };
  let medical: TgIccResult['medical'] = null;
  if (hh.medicalCosts) {
    const costTrace = new Trace();
    total(costTrace, [hh.medicalCosts]);
    const tr = new Trace();
    const costs = total(tr, [hh.medicalCosts]);
    const nb = netBaseLine();
    tr.from(nb);
    const bp = tr.p(A.medicalThresholdBp);
    const { threshold, deduction } = medicalDeduction(costs, nb.amount, bp);
    notes.limit(
      'medical',
      A.medicalThresholdBp,
      'krankheit',
      'household',
      costs,
      threshold,
      deduction,
      'threshold',
    );
    if (costs > 0) {
      // The costs and the excess, each on its line, then the deduction.
      const r = RUBRICS['krankheit']!;
      const excess = new Trace().from(nb);
      excess.p(A.medicalThresholdBp);
      medical = {
        costs: new Trace()
          .with(costTrace)
          .src(r.source)
          .line(
            costs,
            {
              ...t(
                'Illness and accident costs you bore (Krankheits- und Unfallkosten)',
                'Frais de maladie et d’accident à votre charge (Krankheits- und Unfallkosten)',
                'Selbst getragene Krankheits- und Unfallkosten',
                'Spese per malattia e infortunio a tuo carico (Krankheits- und Unfallkosten)',
              ),
            },
            t(
              `The costs you bore yourself: ${chf(costs)}.`,
              `Les frais restés à votre charge${NB}: ${chf(costs)}.`,
              `Die Kosten, die du selbst getragen hast: ${chf(costs)}.`,
              `Le spese rimaste a tuo carico: ${chf(costs)}.`,
            ),
          ),
        threshold: excess.src(r.source).line(
          threshold,
          {
            ...t(
              'Excess, 5 % of the Nettoeinkommen (Selbstbehalt)',
              `Franchise, 5${NB}% du revenu net (Selbstbehalt)`,
              'Selbstbehalt, 5 % des Nettoeinkommens',
              'Franchigia, 5 % del reddito netto (Selbstbehalt)',
            ),
          },
          t(
            `${bp / 100} % of the Nettoeinkommen, ${chf(nb.amount)}: ${chf(threshold)}.`,
            `${bp / 100}${NB}% du revenu net, ${chf(nb.amount)}${NB}: ${chf(threshold)}.`,
            `${bp / 100} % des Nettoeinkommens, ${chf(nb.amount)}: ${chf(threshold)}.`,
            `${bp / 100} % del reddito netto, ${chf(nb.amount)}: ${chf(threshold)}.`,
          ),
        ),
      };
    }
    if (costs > 0 && deduction > 0) {
      items.push(
        item(
          'krankheit',
          'household',
          tr,
          -deduction,
          t(
            `Costs you bore ${chf(costs)} less ${bp / 100} % of the Nettoeinkommen (${chf(nb.amount)}), that is ${chf(threshold)}: ${chf(deduction)}.`,
            `Frais à votre charge ${chf(costs)} moins ${bp / 100}${NB}% du revenu net (${chf(nb.amount)}), soit ${chf(threshold)}${NB}: ${chf(deduction)}.`,
            `Selbst getragene Kosten ${chf(costs)} minus ${bp / 100} % des Nettoeinkommens (${chf(nb.amount)}), das sind ${chf(threshold)}: ${chf(deduction)}.`,
            `Spese a tuo carico ${chf(costs)} meno ${bp / 100} % del reddito netto (${chf(nb.amount)}), cioè ${chf(threshold)}: ${chf(deduction)}.`,
          ),
        ),
      );
    } else if (costs > 0) notes.add(notes.notCounted, NOTE.medicalThreshold);
  }
  if (hh.donations) {
    const tr = new Trace();
    const gifts = total(tr, [hh.donations]);
    const nb = netBaseLine();
    tr.from(nb);
    const d = tr.p(A.donations);
    const { cap, deduction } = donations(gifts, nb.amount, d);
    const code = 'zuwendungen';
    notes.limit('donations', A.donations, code, 'household', gifts, d.over, deduction, 'minimum');
    if (gifts > d.over) {
      notes.limit('donations', A.donations, code, 'household', gifts, cap, deduction);
      notes.add(notes.unverified, NOTE.donationsAbove);
    }
    if (gifts > 0 && deduction > 0) {
      items.push(
        item(
          code,
          'household',
          tr,
          -deduction,
          t(
            `Donations ${chf(gifts)}, at most ${chf(d.max)} or, when it is more, ${d.shareBp / 100} % of the Nettoeinkommen (${chf(nb.amount)}), that is ${chf(cap)}: ${chf(deduction)}.`,
            `Dons ${chf(gifts)}, au plus ${chf(d.max)} ou, si c’est davantage, ${d.shareBp / 100}${NB}% du revenu net (${chf(nb.amount)}), soit ${chf(cap)}${NB}: ${chf(deduction)}.`,
            `Zuwendungen ${chf(gifts)}, höchstens ${chf(d.max)} oder, wenn es mehr ist, ${d.shareBp / 100} % des Nettoeinkommens (${chf(nb.amount)}), das sind ${chf(cap)}: ${chf(deduction)}.`,
            `Donazioni ${chf(gifts)}, al massimo ${chf(d.max)} o, se è di più, il ${d.shareBp / 100} % del reddito netto (${chf(nb.amount)}), cioè ${chf(cap)}: ${chf(deduction)}.`,
          ),
        ),
      );
    } else if (gifts > 0 && gifts <= d.over) notes.add(notes.notCounted, NOTE.donationsMinimum);
  }

  // Child deductions (§ 36 Abs. 2 Ziff. 1), by each child's age and training.
  if (counted.length) {
    const tr = new Trace().src(...fam.sources);
    const cd = tr.p(A.child);
    let ded = 0;
    const parts: string[] = [];
    for (const c of counted) {
      const one = childDeduction(c.band ?? 'under16', cd);
      ded += Math.round(one * c.weight);
      parts.push(c.weight === 1 ? chf(one) : `1/2 x ${chf(one)}`);
    }
    const sum = roundFranc(ded);
    items.push(
      item(
        'kinderabzug',
        'household',
        tr,
        -sum,
        t(
          `Each child by its age and training: ${parts.join(' + ')} = ${chf(sum)}.`,
          `Chaque enfant selon son âge et sa formation${NB}: ${parts.join(' + ')} = ${chf(sum)}.`,
          `Jedes Kind nach Alter und Ausbildung: ${parts.join(' + ')} = ${chf(sum)}.`,
          `Ogni figlio secondo l’età e la formazione: ${parts.join(' + ')} = ${chf(sum)}.`,
        ),
      ),
    );
  }

  // People at the AHV age, unable to work or widowed (§ 36 Abs. 2 Ziff. 3): each their amount, less
  // as the net income grows; for part of a year measured on the year's income (StP 36 Nr. 4).
  {
    const widowed = input.civilStatus === 'widowed';
    const who = people.filter((p) => p.old || (widowed && p.id === 'p1')).length;
    const net = run ? run.year.icc!.netIncome.amount : subtotals(items).net;
    const o = A.old.value;
    const each = oldDeduction(net, couple, o);
    const open = people.some((p) => p.old === undefined) && !widowed;
    if (open && each > 0) notes.add(notes.assumptions, NOTE.oldNotAsked);
    if (who) {
      const above = couple ? o.aboveMarried : o.aboveOther;
      notes.limit(
        'old_age',
        A.old,
        'altersabzug',
        'household',
        who * o.amount,
        who * each,
        who * each,
      );
      if (each > 0) {
        const tr = new Trace().src(familySituation.source);
        tr.p(A.old);
        const sum = run ? forDaysTax(who * each, 1, run.py, 100, 'near') : who * each;
        const days = run ? daysText(run.py) : t('', '', '', '');
        items.push(
          item(
            'altersabzug',
            'household',
            tr,
            -sum,
            t(
              `${who} x ${chf(o.amount)}, less ${chf(o.less)} for every full ${chf(o.step)} of Reineinkommen (${chf(net)}) above ${chf(above)}${days.en}: ${chf(sum)}.`,
              `${who} x ${chf(o.amount)}, moins ${chf(o.less)} par ${chf(o.step)} entiers de revenu net (Reineinkommen, ${chf(net)}) au-delà de ${chf(above)}${days.fr}${NB}: ${chf(sum)}.`,
              `${who} x ${chf(o.amount)}, minus ${chf(o.less)} für je ganze ${chf(o.step)} Reineinkommen (${chf(net)}) über ${chf(above)}${days.de}: ${chf(sum)}.`,
              `${who} x ${chf(o.amount)}, meno ${chf(o.less)} per ogni ${chf(o.step)} interi di reddito netto (Reineinkommen, ${chf(net)}) oltre ${chf(above)}${days.it}: ${chf(sum)}.`,
            ),
          ),
        );
      }
    }
  }

  // Wealth (§ 41 to § 49), then the tax-free amounts (§ 53).
  const wealthItems: Item[] = [];
  if (movableValue > 0) {
    wealthItems.push(
      wealthItem(
        'v-wertschriften',
        valueTr,
        movableValue,
        t(
          `Tax value ${wealthDay(run).en} of the securities and accounts: ${chf(movableValue)}.`,
          `Valeur imposable ${wealthDay(run).fr} des titres et avoirs${NB}: ${chf(movableValue)}.`,
          `Steuerwert der Wertschriften und Konten ${wealthDay(run).de}: ${chf(movableValue)}.`,
          `Valore fiscale di titoli e conti ${wealthDay(run).it}: ${chf(movableValue)}.`,
        ),
      ),
    );
  }
  const asset = (code: string, amounts: readonly (Amount | undefined)[], sign: 1 | -1) => {
    if (!amounts.some(Boolean)) return;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value > 0) wealthItems.push(wealthItem(code, tr, sign * value, given(value)));
  };
  asset('v-bargeld', [hh.cash], 1);
  asset('v-versicherungen', [hh.lifeInsuranceValue], 1);
  asset('v-fahrzeuge', [hh.vehicles], 1);
  asset('v-uebrige', [hh.otherAssets], 1);
  if (home?.value) {
    const tr = new Trace().from(home.value).src(...home.value.sources);
    wealthItems.push(wealthItem('v-liegenschaft', tr, home.value.amount, home.value.how));
  }
  asset('privatschulden', [hh.debts], -1);
  // The assets and the debts of the household's businesses.
  for (const [code, part] of [
    [TG_BUSINESS_WEALTH.assets, addParts(figures.map((f) => f.business?.assets))],
    [TG_BUSINESS_WEALTH.debts, addParts(figures.map((f) => f.business?.debts))],
  ] as const) {
    if (part) wealthItems.push(wealthItem(code, part.trace, part.amount, part.how));
  }
  {
    const tr = new Trace().src(familySituation.source);
    const free = tr.p(A.wealthFree);
    const amount = couple ? free.married : free.other;
    wealthItems.push(
      wealthItem(
        'freibetrag',
        tr,
        -amount,
        couple
          ? t(
              `Married couple: ${chf(amount)}.`,
              `Couple marié${NB}: ${chf(amount)}.`,
              `Ehepaar: ${chf(amount)}.`,
              `Coppia sposata: ${chf(amount)}.`,
            )
          : t(
              `Single taxpayer: ${chf(amount)}.`,
              `Personne seule${NB}: ${chf(amount)}.`,
              `Alleinstehende Person: ${chf(amount)}.`,
              `Persona sola: ${chf(amount)}.`,
            ),
      ),
    );
    const minors = counted.filter((c) => c.minor).reduce((x, c) => x + c.weight, 0);
    if (minors) {
      const trc = new Trace().src(...fam.sources);
      const per = trc.p(A.wealthFree).perChild;
      const off = roundFranc(minors * per);
      wealthItems.push(
        wealthItem(
          'freibetrag-kinder',
          trc,
          -off,
          t(
            `${minors} x ${chf(per)} for minor children with a child deduction: ${chf(off)}.`,
            `${String(minors).replace('.', ',')} x ${chf(per)} pour les enfants mineurs avec déduction pour enfant${NB}: ${chf(off)}.`,
            `${minors} x ${chf(per)} für minderjährige Kinder mit Kinderabzug: ${chf(off)}.`,
            `${String(minors).replace('.', ',')} x ${chf(per)} per i figli minorenni con deduzione per figli: ${chf(off)}.`,
          ),
        ),
      );
    }
  }

  // The tax credit for minor children (§ 188a Abs. 2), off the taxes in ./assess.ts.
  let childCredit: TgAssessInput['childCredit'] = null;
  {
    const minors = counted.filter((c) => c.minor).reduce((x, c) => x + c.weight, 0);
    if (minors) {
      const per = A.childCredit.value;
      const amount = roundFranc(minors * per);
      childCredit = {
        amount,
        how: t(
          `${minors} x ${chf(per)} for minor children with a child deduction${run ? ` for ${run.py.days} of 360 days` : ''}: ${chf(amount)}`,
          `${String(minors).replace('.', ',')} x ${chf(per)} pour les enfants mineurs avec déduction pour enfant${run ? ` pour ${run.py.days} jours sur 360` : ''}${NB}: ${chf(amount)}`,
          `${minors} x ${chf(per)} für minderjährige Kinder mit Kinderabzug${run ? ` für ${run.py.days} von 360 Tagen` : ''}: ${chf(amount)}`,
          `${String(minors).replace('.', ',')} x ${chf(per)} per i figli minorenni con deduzione per figli${run ? ` per ${run.py.days} giorni su 360` : ''}: ${chf(amount)}`,
        ),
        sources: [A.childCredit.source, ...fam.sources],
      };
    }
  }

  const allLinesSoFar: Line[] = [...items, ...wealthItems];
  if (notes.unsupported.length) return result(allLinesSoFar);

  // In the order of the return (the sort is stable: person 1 before person 2 on a shared code).
  const at = (order: readonly string[]) => (x: Item, z: Item) =>
    order.indexOf(x.code) - order.indexOf(z.code);
  const federalItems = joinItems(federalLines(items, own)).sort(at(ORDER));
  items.splice(0, items.length, ...joinItems(items));
  items.sort(at(ORDER));
  wealthItems.sort(at(WEALTH_ORDER));
  const icc = assess({
    taxYear: y,
    communeBfs: input.communeBfs,
    splitting: fam.splitting,
    familySources: fam.sources,
    church: church ?? null,
    medical,
    childCredit,
    incomeItems: items,
    wealthItems,
    ...(run ? { run } : {}),
  });

  // The federal tax the tax office derives from the same return (./ifd.ts): the same income lines,
  // the federal deductions. Who counts the children follows the federal rules (circular 30): in
  // full, half in shared custody without child support, not for the parent who pays it.
  const sharedAlone = !couple && kids.some((ch) => ch.custody === 'shared');
  const support = sharedAlone ? input.childSupport : undefined;
  const childSources =
    support === 'receives'
      ? [`${CIRCULAR30} p. 24 and 33 (ch. 13.4.2, 14.5)`]
      : support === 'pays'
        ? [`${CIRCULAR30} p. 24, 32 and 33 (ch. 13.4.2, 14.5)`]
        : support === 'none' && input.ifdParentalScale !== undefined
          ? [`${CIRCULAR30} p. 19, 24 and 32 (ch. 10.2, 13.4.2, 14.4)`]
          : [];
  // The tax office counts the same share of the childcare for the federal tax (StP 34 Nr. 24 ch. 3.2).
  const careShare = (a: Amount): Amount => ({
    ...a,
    value: shareFranc(a.value, A.childcare.value.shareBp),
  });
  const federalChildren: FederalChild[] = [];
  for (const ch of kids) {
    const child = {
      livesWithYou: ch.livesWithYou ?? true,
      ...(ch.under14 !== undefined ? { under14: ch.under14 } : {}),
      ...(ch.childcare ? { childcare: careShare(ch.childcare) } : {}),
    };
    if (couple || ch.custody === 'full' || input.childSupport === 'receives') {
      federalChildren.push({ weight: 1, ...child });
    } else if (input.childSupport === 'none') {
      federalChildren.push({ weight: 0.5, ...child });
    }
  }
  const earning = (id: 'p1' | 'p2') =>
    new Set<string>([
      PERSON_CODES.main[id],
      PERSON_CODES.side[id],
      PERSON_CODES.allowances[id],
      PERSON_CODES.unemployment[id],
    ]);
  const homeFederal = home ? homeItems(home, 'ifd') : [];
  const federal = federalReturn(
    {
      input,
      ...(run ? { run } : {}),
      couple,
      incomeItems: [
        ...federalItems.filter((i) => INCOME.has(i.code) && i.code !== 'eigenmietwert'),
        ...homeFederal.filter((i) => i.code === 'eigenmietwert'),
      ],
      inFull: [
        ...federalItems.filter((i) => IN_FULL.has(i.code)),
        ...homeFederal.filter((i) => i.code === 'unterhalt-liegenschaft'),
      ],
      children: federalChildren,
      childSources,
      wealthIncome: movableIncome + (home?.gross.ifd ?? 0),
    },
    people.map((p) => ({
      input: p,
      earnings: items.filter((i) => i.person === p.id && earning(p.id).has(i.code)),
      business: figures.find((f) => f.id === p.id)?.business,
    })),
  );
  const ifd = federal.ifd;
  for (const x of federal.notes.notCounted) notes.add(notes.notCounted, x);
  return {
    // What isn't final is said by the lines the user knows, not again by every sum of them.
    ...result([...icc.items, ...icc.wealth.items]),
    unsupported: [...federal.notes.unsupported],
    icc,
    ifd,
    total: ifd ? icc.taxes.total.amount + ifd.tax.amount : null,
    unverifiedRules: [NOTE.rounding, ...notes.unverified, ...federal.notes.unverified],
    limits: bothTaxes(notes.limits, [
      ...federal.notes.limits,
      ...(home && ifd ? homeLimits(home, 'ifd', 'unterhalt-liegenschaft') : []),
    ]),
  };
}

/** The home's income and upkeep in one tax, on their lines. */
function homeItems(home: HomeFigures, tax: 'icc' | 'ifd'): Item[] {
  const { rental, upkeep } = home[tax];
  const on = (code: string, l: Line | undefined) =>
    l ? [item(code, 'household', new Trace().from(l).src(...l.sources), l.amount, l.how)] : [];
  return [...on('eigenmietwert', rental), ...on('unterhalt-liegenschaft', upkeep)];
}

/** ESTV circular 30 on the taxation of spouses and the family: separated parents, the scales. */
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';
/**
 * Deductions in full for both taxes: alimony and child support paid, pension fund buy-ins, the
 * costs of managing securities and a business's earlier losses, each tax's own.
 */
const IN_FULL = new Set([
  'alimente-bezahlt',
  'kinderalimente-bezahlt',
  'einkauf-p1',
  'einkauf-p2',
  'vermoegensverwaltung',
  'verluste',
]);

/**
 * The limits of both taxes, a limit applied alike in each (same line, rule kind and amounts, as
 * the pillar 3a cap) said once for both: the final check then shows it once (SPEC.md 10.0).
 */
function bothTaxes(icc: readonly LimitApplied[], ifd: readonly LimitApplied[]): LimitApplied[] {
  const out = icc.map((l) => ({ ...l }));
  for (const f of ifd) {
    const same = out.find(
      (l) =>
        l.tax === 'icc' &&
        l.code === f.code &&
        l.person === f.person &&
        l.kind === f.kind &&
        l.given === f.given &&
        l.limit === f.limit &&
        l.counted === f.counted &&
        l.rule === f.rule &&
        Boolean(l.estimate) === Boolean(f.estimate),
    );
    if (same) same.tax = 'both';
    else out.push(f);
  }
  return out;
}

/**
 * Childcare paid for the household as a whole (the invoices of a crèche, say): the limit is per
 * child under 14 (StG § 34 Abs. 1 Ziff. 13). It is that child's when one child can have it; with
 * several, any split gives the same when the whole amount is within one child's limit, the federal
 * one included; otherwise how it splits decides the deduction, and the tax is not computed without
 * it (fail closed).
 */
function withHouseholdChildcare(
  input: TgEngineInput,
  couple: boolean,
  P: TgYearParams,
  notes: Notes,
  run: PartYearRun | undefined,
): readonly ChildInput[] {
  const children = input.children ?? [];
  const care = input.household?.childcare;
  if (!care) return children;
  if (children.some((ch) => ch.childcare)) {
    throw new TgInputError('Childcare: give it per child or for the household, not both.');
  }
  // The children whose childcare counts here: they count for you (./law.ts, sharedCustody), live
  // with you and are under 14.
  const countsHere = (ch: ChildInput) =>
    ch.custody === 'full' ||
    couple ||
    input.childSupport === 'receives' ||
    (input.childSupport === 'none' && input.sharedCare !== 'together_less');
  const eligible = children
    .map((ch, i) => ({ ch, i }))
    .filter(({ ch }) => countsHere(ch) && (ch.livesWithYou ?? true) && ch.under14 !== false);
  const paid = total(new Trace(), [care]);
  // Half the maximum each in alternating custody; the canton counts a share of what was paid.
  const half = !couple && children.some((ch) => ch.custody === 'shared') ? 2 : 1;
  const within =
    Math.min(P.amounts.childcare.value.max, ifdParamsOf(P.taxYear, run).childcareMax.value) / half;
  if (eligible.length === 1 || (eligible.length > 1 && paid <= within)) {
    const at = eligible[0]!.i;
    return children.map((ch, i) => (i === at ? { ...ch, childcare: care } : ch));
  }
  if (eligible.length > 1) notes.add(notes.unsupported, NOTE.childcareSplit);
  else if (paid > 0) notes.add(notes.notCounted, NOTE.childcareNoChild);
  return children;
}

/** Every computed line of a result, for checks and for the explanation tree. */
export function allLines(r: Pick<TgTaxResult, 'icc'> & { ifd?: TgTaxResult['ifd'] }): Line[] {
  const f = r.ifd;
  const federal: Line[] = f
    ? [
        ...f.items,
        f.grossIncome,
        f.totalDeductions,
        f.netIncomeBase,
        f.netIncome,
        f.taxableIncome,
        f.scaleIncome,
        f.scaleTax,
        f.childReduction,
        f.tax,
      ]
    : [];
  if (!r.icc) return federal;
  const x = r.icc;
  return [
    ...x.items,
    x.grossIncome,
    x.totalDeductions,
    x.netIncomeBase,
    ...(x.medical ? [x.medical.costs, x.medical.threshold] : []),
    x.netIncome,
    x.taxableIncome,
    x.rateIncome,
    ...x.wealth.items,
    x.wealth.grossWealth,
    x.wealth.netWealth,
    x.wealth.taxableWealth,
    x.taxes.simpleIncome,
    x.taxes.simpleWealth,
    x.taxes.cantonalIncome,
    x.taxes.communalIncome,
    x.taxes.cantonalWealth,
    x.taxes.communalWealth,
    ...(x.taxes.church ? [x.taxes.church] : []),
    ...(x.taxes.childCredit ? [x.taxes.childCredit] : []),
    x.taxes.total,
    ...federal,
  ];
}
