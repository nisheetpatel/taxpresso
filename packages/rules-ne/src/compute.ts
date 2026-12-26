// The one entry point: computeReturn(input) gives the lines of the Neuchâtel return by code and
// person, the totals and the cantonal and communal tax, and the federal tax the tax office derives
// from the return (./ifd.ts), each line explained with its sources. First stage here (household
// figures to the lines of the return, every cap, floor, threshold and taper of the Neuchâtel
// documents, in the order of the form, with the limits each applied for the final check), second
// stage in ./assess.ts (lines to taxes). The same two stages, with the same names, as
// packages/rules-fr, rules-vd and rules-be.
import {
  answered,
  businessLines,
  businessOf,
  chf,
  donationDeduction,
  homeLimits,
  mealsDeduction,
  medicalDeduction,
  ownHome,
  pillar3a as federalPillar3a,
  roundFranc,
  text as t,
  Trace,
  wealthDay,
  yearShare,
  type Amount,
  type BusinessFigures,
  type HomeFigures,
  type LimitApplied,
  type PartYearRun,
} from '@taxpresso/rules-ch';
import { assess, communeRef, NeInputError, NeUnsupported, subtotals } from './assess.js';
import { NE_BUSINESS, NE_BUSINESS_WEALTH } from './business.js';
import { ESTIMATE_TEXT, NOTE } from './explain.js';
import { NE_HOME } from './home.js';
import { federalLines, federalReturn, type FederalChild } from './ifd.js';
import {
  childrenAtCharge,
  churchContribution,
  communeMove,
  familyRate,
  sharedCustody,
  vehicleStep,
} from './law.js';
import { neParamsFor, type NeYearParams } from './params.js';
import { NE_PART_YEAR, nePeriodParams } from './part-year.js';
import {
  byForm,
  byWealthForm,
  RUBRICS,
  WEALTH_RUBRICS,
  type RubricCode,
  type WealthCode,
} from './rubrics.js';
import {
  carCost,
  otherCostsFlat,
  prorated,
  sideJobFlat,
  tapered,
  twoEarnerDeduction,
} from './rules.js';
import type {
  ChildBand,
  ChildInput,
  EmploymentInput,
  Item,
  ItemPerson,
  Line,
  NeEngineInput,
  NeTaxResult,
  PersonInput,
  Text,
} from './types.js';

const NB = '\u00a0';
/** 10000 -> "10’000", the Swiss way. */
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
/** Centimes per km as francs: 70 -> "0.70". */
const perKm = (c: number) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;

/**
 * The lines whose federal amount is the cantonal one (the guide's grey boxes give the others,
 * ne-2026-guide-depart-deces-pp p. 4): a limit applied on them applies to both taxes.
 */
const BOTH_TAXES = new Set<string>(['6.1-3a', '6.2', '6.4-repas', '6.4-autres', '6.5']);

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
   * concepts are (packages/rules-ch, ifd/items.ts). On a line the federal tax takes as it is, the
   * limit is both taxes'.
   */
  limit(
    rule: string,
    p: { source: string; estimate?: unknown },
    code: string,
    person: LimitApplied['person'],
    given: number,
    limit: number,
    counted: number,
    kind: LimitApplied['kind'] = 'cap',
    /** One tax alone, where a business's losses of earlier years move its limit. */
    tax?: 'icc' | 'ifd',
  ) {
    this.limits.push({
      code,
      person,
      tax: tax ?? (BOTH_TAXES.has(code) ? 'both' : 'icc'),
      kind,
      given,
      limit,
      counted,
      source: p.source,
      ...(p.estimate ? { estimate: true } : {}),
      rule,
    });
  }
}

/** An item for this line and person; its label and the guide's page come from the catalogue. */
function item(code: RubricCode, person: ItemPerson, tr: Trace, amount: number, how: Text): Item {
  const r = RUBRICS[code];
  tr.src(r.source);
  return { code, person, ...tr.line(amount, r.label, how) };
}

function wealthItem(
  code: WealthCode,
  tr: Trace,
  amount: number,
  how: Text,
  person: ItemPerson = 'household',
): Item {
  const r = WEALTH_RUBRICS[code];
  tr.src(r.source);
  return { code, person, ...tr.line(amount, r.label, how) };
}

/** Sum of amounts read into a trace, to the franc (the return takes whole francs). */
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
  /** Box 11: box 8 less boxes 9 and 10, to the franc (1.11 or 1.12). */
  net: number;
  /** The net salary before the box 10.2 buy-ins, the base of the flat shares (guide p. 39). */
  base: number;
  gross: number;
  social: number;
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
    base: roundFranc(Math.max(0, gross - social - fund)),
    gross,
    social,
    tr,
  };
}

/** Travel to work (6.4, letter A), and how it was found (no final full stop). */
function travel(
  P: NeYearParams,
  p: PersonInput,
  main: readonly EmploymentInput[],
  tr: Trace,
  notes: Notes,
  part: boolean,
): { cost: number; how: Text } {
  const A = P.amounts;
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
  const yearDays = tr.p(A.yearDays);
  const vehicle = mode?.by === 'car' || mode?.by === 'motorbike';
  if (vehicle && mode.transitUsable === false) {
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
    if (mode.days > yearDays && !part) notes.add(notes.assumptions, NOTE.daysCapped);
    const days = Math.min(mode.days, yearDays);
    const v = tr.p(A.vehicle);
    if (mode.by === 'car') {
      const cost = carCost(mode.kmOneWay, days, v.car);
      const km = mode.kmOneWay * 2 * days;
      return {
        cost,
        how: t(
          `travel ${chf(cost)} (car, no usable public transport: ${mode.kmOneWay} km x 2 x ${days} days = ${thousands(km)} km, CHF ${perKm(v.car[0]![1])} a km up to ${thousands(v.car[0]![0])} km, CHF ${perKm(v.car[1]![1])} for the next ${thousands(v.car[1]![0] - v.car[0]![0])}, CHF ${perKm(v.car[2]![1])} above)`,
          `transport ${chf(cost)} (voiture, sans transports publics utilisables${NB}: ${mode.kmOneWay} km x 2 x ${days} jours = ${thousands(km)} km, CHF ${perKm(v.car[0]![1])} par km jusqu’à ${thousands(v.car[0]![0])} km, CHF ${perKm(v.car[1]![1])} pour les ${thousands(v.car[1]![0] - v.car[0]![0])} suivants, CHF ${perKm(v.car[2]![1])} au-delà)`,
          `Fahrtkosten ${chf(cost)} (Auto, keine zumutbaren öffentlichen Verkehrsmittel: ${mode.kmOneWay} km x 2 x ${days} Tage = ${thousands(km)} km, CHF ${perKm(v.car[0]![1])} pro km bis ${thousands(v.car[0]![0])} km, CHF ${perKm(v.car[1]![1])} für die nächsten ${thousands(v.car[1]![0] - v.car[0]![0])}, CHF ${perKm(v.car[2]![1])} darüber)`,
          `tragitto ${chf(cost)} (auto, senza mezzi pubblici utilizzabili: ${mode.kmOneWay} km x 2 x ${days} giorni = ${thousands(km)} km, CHF ${perKm(v.car[0]![1])} al km fino a ${thousands(v.car[0]![0])} km, CHF ${perKm(v.car[1]![1])} per i successivi ${thousands(v.car[1]![0] - v.car[0]![0])}, CHF ${perKm(v.car[2]![1])} oltre)`,
        ),
      };
    }
    const cost = roundFranc(mode.kmOneWay * 2 * days * v.motorbikePerKm);
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (motorbike, no usable public transport: ${mode.kmOneWay} km x 2 x ${days} days x CHF ${perKm(v.motorbikePerKm)})`,
        `transport ${chf(cost)} (motocycle, sans transports publics utilisables${NB}: ${mode.kmOneWay} km x 2 x ${days} jours x CHF ${perKm(v.motorbikePerKm)})`,
        `Fahrtkosten ${chf(cost)} (Motorrad, keine zumutbaren öffentlichen Verkehrsmittel: ${mode.kmOneWay} km x 2 x ${days} Tage x CHF ${perKm(v.motorbikePerKm)})`,
        `tragitto ${chf(cost)} (motocicletta, senza mezzi pubblici utilizzabili: ${mode.kmOneWay} km x 2 x ${days} giorni x CHF ${perKm(v.motorbikePerKm)})`,
      ),
    };
  }
  if (mode?.by === 'bike') {
    // A bike, a moped or a motorbike up to 50 cm3: a flat amount a year, cut for fewer days.
    const year = tr.p(A.bikePerYear);
    const cost =
      mode.days !== undefined && mode.days < yearDays ? prorated(year, mode.days, yearDays) : year;
    if (cost !== year && !part) notes.add(notes.assumptions, NOTE.partYear);
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (bike, moped or motorbike up to 50 cm3: ${chf(year)}${part ? '' : ' a year'}${cost !== year ? `, ${mode.days} of ${yearDays} days` : ''})`,
        `transport ${chf(cost)} (vélo ou motocycle léger jusqu’à 50 cm3${NB}: ${chf(year)}${part ? '' : ' par an'}${cost !== year ? `, ${mode.days} jours sur ${yearDays}` : ''})`,
        `Arbeitsweg ${chf(cost)} (Velo, Mofa oder Motorrad bis 50 cm3: ${chf(year)}${part ? '' : ' pro Jahr'}${cost !== year ? `, ${mode.days} von ${yearDays} Tagen` : ''})`,
        `tragitto ${chf(cost)} (bicicletta, ciclomotore o moto fino a 50 cm3: ${chf(year)}${part ? '' : ' all’anno'}${cost !== year ? `, ${mode.days} giorni su ${yearDays}` : ''})`,
      ),
    };
  }
  // Public transport: what it cost; a car or a motorbike when public transport could be used: what
  // public transport would have cost (ne-na-law-relcdir art. 27 al. 3, p. 6).
  if (!mode && !p.commuteCost)
    return none(
      t(
        'travel: nothing given',
        `transport${NB}: rien d’indiqué`,
        'Arbeitsweg: nichts angegeben',
        'tragitto: nessuna indicazione',
      ),
    );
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
  /** Net salaries and the business's result as the return shows it: the income of the activities. */
  earned: number;
  /** Earns, or runs a business, also in a year of loss (childcare). */
  works: boolean;
  business?: BusinessFigures;
  /** Its pillar 3a for the federal tax, whose own losses of earlier years move its limit. */
  federal3a?: Item;
  /** Professional costs (6.4, 6.5). */
  costs: number;
  /** Pension fund buy-ins paid directly (6.1). */
  buyIns: number;
}

function personItems(
  P: NeYearParams,
  p: PersonInput,
  items: Item[],
  notes: Notes,
  /** Part of a year: the yearly amounts are those of its days (./part-year.ts). */
  part: boolean,
): PersonFigures {
  const aYear = part ? t('', '', '', '') : t(' a year', ' par an', ' pro Jahr', ' all’anno');
  const A = P.amounts;
  const main = (p.employments ?? []).filter((e) => !e.side);
  const side = (p.employments ?? []).filter((e) => e.side);
  const mainSalary = salary(main);
  const sideSalary = salary(side);
  // Self-employment (1.21 to 1.24; ./business.ts).
  const business = businessOf(NE_BUSINESS, p, P.taxYear);
  const salaryHow = (net: number) =>
    t(
      `Gross salary less social and pension fund contributions and buy-ins (salary certificate boxes 8 - 9 - 10 = box 11): ${chf(net)}.`,
      `Salaire brut moins cotisations sociales, cotisations et rachats de prévoyance (certificat de salaire, chiffres 8 - 9 - 10 = chiffre 11)${NB}: ${chf(net)}.`,
      `Bruttolohn minus Sozialbeiträge, Pensionskassenbeiträge und Einkäufe (Lohnausweis Ziffern 8 - 9 - 10 = Ziffer 11): ${chf(net)}.`,
      `Salario lordo meno contributi sociali, contributi alla cassa pensione e riscatti (certificato di salario, cifre 8 - 9 - 10 = cifra 11): ${chf(net)}.`,
    );
  if (main.length) {
    items.push(item('1.11', p.id, mainSalary.tr, mainSalary.net, salaryHow(mainSalary.net)));
  }
  if (side.length) {
    items.push(item('1.12', p.id, sideSalary.tr, sideSalary.net, salaryHow(sideSalary.net)));
  }

  // Professional costs of the main job (6.4, letters A to C of annex 2).
  let costs = 0;
  if (main.length) {
    const trTravel = new Trace().with(mainSalary.tr);
    const tv = travel(P, p, main, trTravel, notes, part);
    if (tv.cost > 0) {
      // No maximum for the cantonal tax (guide p. 37).
      const how = t(`${tv.how.en}.`, `${tv.how.fr}.`, `${tv.how.de}.`, `${tv.how.it}.`);
      items.push(item('6.4-trajet', p.id, trTravel, -tv.cost, how));
      costs += tv.cost;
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
      if (meals > 0) {
        notes.limit('meals', A.meals, '6.4-repas', p.id, days * perDay, perYear, meals);
        items.push(
          item(
            '6.4-repas',
            p.id,
            tr,
            -meals,
            t(
              `${days} days of lunch away from home x ${chf(perDay)}${canteen ? ' (half: canteen or meal vouchers, box G)' : ''}, at most ${chf(perYear)}${aYear.en}: ${chf(meals)}.`,
              `${days} jours de repas hors du domicile x ${chf(perDay)}${canteen ? ` (moitié${NB}: cantine ou bons de repas, case G)` : ''}, au plus ${chf(perYear)}${aYear.fr}${NB}: ${chf(meals)}.`,
              `${days} Tage mit auswärtigem Mittagessen x ${chf(perDay)}${canteen ? ' (die Hälfte: Kantine oder Lunch-Checks, Feld G)' : ''}, höchstens ${chf(perYear)}${aYear.de}: ${chf(meals)}.`,
              `${days} giorni di pranzo fuori casa x ${chf(perDay)}${canteen ? ' (la metà: mensa o buoni pasto, casella G)' : ''}, al massimo ${chf(perYear)}${aYear.it}: ${chf(meals)}.`,
            ),
          ),
        );
        costs += meals;
      }
    }

    const trOther = new Trace().with(mainSalary.tr);
    const flatP = trOther.p(A.professionalFlat);
    if (mainSalary.base > 0) {
      const flat = otherCostsFlat(mainSalary.base, flatP);
      const low = mainSalary.base < flatP.lowSalary;
      let other = flat;
      let otherHow = low
        ? t(
            `10 % of the net salary ${chf(mainSalary.base)}, which is under ${chf(flatP.lowSalary)}: ${chf(flat)}.`,
            `10${NB}% du salaire net ${chf(mainSalary.base)}, inférieur à ${chf(flatP.lowSalary)}${NB}: ${chf(flat)}.`,
            `10 % des Nettolohns ${chf(mainSalary.base)}, der unter ${chf(flatP.lowSalary)} liegt: ${chf(flat)}.`,
            `10 % del salario netto ${chf(mainSalary.base)}, inferiore a ${chf(flatP.lowSalary)}: ${chf(flat)}.`,
          )
        : t(
            `3 % of the net salary ${chf(mainSalary.base)} (box 11, with any box 10.2 buy-ins), at least ${chf(flatP.min)}, at most ${chf(flatP.max)}: ${chf(flat)}.`,
            `3${NB}% du salaire net ${chf(mainSalary.base)} (chiffre 11, rachats du chiffre 10.2 compris), au moins ${chf(flatP.min)}, au plus ${chf(flatP.max)}${NB}: ${chf(flat)}.`,
            `3 % des Nettolohns ${chf(mainSalary.base)} (Ziffer 11, mit allfälligen Einkäufen aus Ziffer 10.2), mindestens ${chf(flatP.min)}, höchstens ${chf(flatP.max)}: ${chf(flat)}.`,
            `3 % del salario netto ${chf(mainSalary.base)} (cifra 11, con gli eventuali riscatti della cifra 10.2), almeno ${chf(flatP.min)}, al massimo ${chf(flatP.max)}: ${chf(flat)}.`,
          );
      if (p.otherProfessionalCosts) {
        // The actual costs count, and so whether they still need the user's OK, only when used.
        const trActual = new Trace();
        const actual = total(trActual, [p.otherProfessionalCosts]);
        if (actual) {
          notes.limit(
            'professional.flat',
            A.professionalFlat,
            '6.4-autres',
            p.id,
            actual,
            flat,
            Math.max(actual, flat),
            'choice',
          );
        }
        if (actual > flat) {
          trOther.with(trActual);
          other = actual;
          otherHow = t(
            `Actual costs: ${chf(actual)}.`,
            `Frais effectifs${NB}: ${chf(actual)}.`,
            `Tatsächliche Kosten: ${chf(actual)}.`,
            `Spese effettive: ${chf(actual)}.`,
          );
          notes.add(notes.assumptions, NOTE.actualCosts);
        }
      }
      if (other === flat && !low) notes.add(notes.assumptions, NOTE.fullYear);
      items.push(item('6.4-autres', p.id, trOther, -other, otherHow));
      costs += other;
    }
  }

  // A side job (6.5): 20 % of its net salary, between the minimum and the maximum.
  if (side.length) {
    const tr = new Trace().with(sideSalary.tr);
    const sp = tr.p(A.sideJobFlat);
    const flat = sideJobFlat(sideSalary.base, sp);
    if (flat > 0) {
      items.push(
        item(
          '6.5',
          p.id,
          tr,
          -flat,
          t(
            `20 % of the side job’s net salary ${chf(sideSalary.base)}, at least ${chf(sp.min)} but never more than that salary, at most ${chf(sp.max)}: ${chf(flat)}.`,
            `20${NB}% du salaire net de l’activité accessoire ${chf(sideSalary.base)}, au moins ${chf(sp.min)} mais jamais plus que ce salaire, au plus ${chf(sp.max)}${NB}: ${chf(flat)}.`,
            `20 % des Nettolohns des Nebenerwerbs ${chf(sideSalary.base)}, mindestens ${chf(sp.min)}, aber nie mehr als dieser Lohn, höchstens ${chf(sp.max)}: ${chf(flat)}.`,
            `20 % del salario netto dell’attività accessoria ${chf(sideSalary.base)}, almeno ${chf(sp.min)} ma mai più di quel salario, al massimo ${chf(sp.max)}: ${chf(flat)}.`,
          ),
        ),
      );
      costs += flat;
    }
  }

  // Allowances, pensions and alimony of the person.
  const own = (code: RubricCode, amount: Amount | undefined, note?: Text) => {
    if (!amount) return;
    const tr = new Trace();
    const value = total(tr, [amount]);
    if (value <= 0) return;
    if (note) notes.add(notes.assumptions, note);
    items.push(item(code, p.id, tr, value, given(value)));
  };
  own('1.41', p.unemploymentBenefits);
  own('1.42', p.replacementIncome, NOTE.allowances);
  own('2.1', p.pensionAvs);
  own('2.2', p.pensionOccupational);
  own('2.4', p.pensionOther, NOTE.pensions);
  own('2.5', p.alimonyReceived);

  // Pillar 3a (6.1): the federal limits the LCdir adopts.
  const hasPensionFund =
    p.hasPensionFund ??
    main.some((e) => (e.pensionFund?.value ?? 0) > 0 || (e.pensionBuyIn?.value ?? 0) > 0);
  const pillar3aFor = (tax: 'icc' | 'ifd') =>
    federalPillar3a(
      { pillar3a: A.pillar3a },
      {
        ...(p.pillar3a ? { paid: p.pillar3a } : {}),
        ...(p.pillar3aCatchUp ? { catchUp: p.pillar3aCatchUp } : {}),
        hasFund: hasPensionFund,
        gross: mainSalary.gross + sideSalary.gross,
        social: mainSalary.social + sideSalary.social,
        self: 0,
        earnedFrom: [mainSalary.tr, sideSalary.tr],
        ...(business ? { business: business.for3a(tax) } : {}),
      },
    );
  const r3a = pillar3aFor('icc');
  const ifd3a = business ? pillar3aFor('ifd') : undefined;
  for (const n of r3a.notCounted) notes.add(notes.notCounted, n);
  const own3a = ifd3a !== undefined && ifd3a.limits[0]?.limit !== r3a.limits[0]?.limit;
  const limits3a = (r: typeof r3a, tax?: 'icc' | 'ifd') => {
    for (const l of r.limits) {
      notes.limit('pillar3a', l.param, '6.1-3a', p.id, l.given, l.limit, l.counted, l.kind, tax);
    }
  };
  limits3a(r3a, own3a ? 'icc' : undefined);
  if (own3a) limits3a(ifd3a, 'ifd');
  // The line even when nothing is deducted (no earned income): the payment given still needs the
  // user's OK, as on the other cantons' forms.
  if (r3a.deduction) {
    items.push(
      item('6.1-3a', p.id, r3a.deduction.trace, r3a.deduction.amount || 0, r3a.deduction.how),
    );
  }
  const d3a = ifd3a?.deduction;
  const federal3a = d3a && item('6.1-3a', p.id, d3a.trace, d3a.amount || 0, d3a.how);

  // Pension fund buy-ins paid directly (6.1).
  let buyIns = 0;
  if (p.pensionBuyIn) {
    const tr = new Trace();
    const paid = total(tr, [p.pensionBuyIn]);
    buyIns = paid;
    if (paid > 0) items.push(item('6.1-lpp', p.id, tr, -paid, given(paid)));
  }

  // Professional training (6.14).
  if (p.trainingCosts) {
    const tr = new Trace();
    const paid = total(tr, [p.trainingCosts]);
    const cap = tr.p(A.training);
    const ded = Math.min(paid, cap);
    notes.limit('training', A.training, '6.14', p.id, paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '6.14',
          p.id,
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most ${chf(cap)}: ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus ${chf(cap)}${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(cap)}: ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(cap)}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  const earned = mainSalary.net + sideSalary.net + (business?.earned ?? 0);
  return {
    id: p.id,
    earned,
    works: earned > 0 || business !== undefined,
    costs,
    buyIns,
    ...(business ? { business } : {}),
    ...(federal3a ? { federal3a } : {}),
  };
}

/** A child at your charge, as the deductions read it. */
interface CountedChild {
  /** Their place in the input's children, from 0. */
  index: number;
  /** 0.5 in alternating custody without child support: half of each deduction (RELCdir art. 4). */
  weight: 1 | 0.5;
  livesWithYou: boolean;
  band: ChildBand;
  childcare?: Amount;
}

/**
 * Who counts the children, and whether the household pays the rate of 52 % of its income (a married
 * couple, or a single parent living with a child at their charge: LCdir art. 40bquater al. 3).
 */
function familyOf(
  input: NeEngineInput,
  couple: boolean,
  notes: Notes,
): { family: boolean; counted: CountedChild[]; sources: string[] } {
  const counted: CountedChild[] = [];
  const sources = [childrenAtCharge().source];
  // The parent of alternating custody without support who earns less has no reduced rate.
  let sharedFamily = true;
  for (const [index, ch] of (input.children ?? []).entries()) {
    const alone = ch.custody === 'shared' && !couple;
    if (ch.custody === 'shared' && couple) {
      notes.add(notes.unsupported, NOTE.marriedShared);
      continue;
    }
    if (alone) {
      sources.push(sharedCustody().source);
      if (input.childSupport === undefined) {
        notes.add(notes.unsupported, NOTE.childSupport);
        continue;
      }
      if (input.childSupport === 'pays') {
        notes.add(notes.assumptions, NOTE.childSupportPaid);
        if (ch.childcare) notes.add(notes.unsupported, NOTE.childcarePays);
        continue;
      }
    }
    if (ch.band === undefined) {
      notes.add(notes.unsupported, NOTE.childAge);
      continue;
    }
    const half = alone && input.childSupport === 'none';
    if (half) {
      if (input.ifdParentalScale === undefined) notes.add(notes.unsupported, NOTE.earnsMore);
      sharedFamily = input.ifdParentalScale === true;
      notes.add(notes.assumptions, NOTE.sharedHalf);
      notes.add(notes.unverified, NOTE.sharedScale);
    } else if (alone) notes.add(notes.assumptions, NOTE.childSupportReceived);
    counted.push({
      index,
      weight: half ? 0.5 : 1,
      livesWithYou: ch.livesWithYou ?? true,
      band: ch.band,
      ...(ch.childcare ? { childcare: ch.childcare } : {}),
    });
  }
  if (!couple && counted.length) notes.add(notes.assumptions, NOTE.childrenAtCharge);
  const family = couple || counted.some((c) => c.livesWithYou && (c.weight === 1 || sharedFamily));
  if (family) sources.push(familyRate().source);
  return { family, counted, sources: [...new Set(sources)] };
}

/** The home's two lines in one tax: its rental value and its upkeep, both on 4.1. */
function homeItems(home: HomeFigures, tax: 'icc' | 'ifd'): Item[] {
  const { rental, upkeep } = home[tax];
  const on = (code: '4.1' | '4.1-entretien', l: Line) =>
    item(code, 'household', new Trace().from(l).src(...l.sources), l.amount, l.how);
  return [...(rental ? [on('4.1', rental)] : []), ...(upkeep ? [on('4.1-entretien', upkeep)] : [])];
}

/** Someone in the household pays into the 2nd pillar or pillar 3a (6.8). */
const paysPension = (people: readonly PersonInput[]) =>
  people.some(
    (p) =>
      p.hasPensionFund === true ||
      (p.employments ?? []).some(
        (e) => (e.pensionFund?.value ?? 0) > 0 || (e.pensionBuyIn?.value ?? 0) > 0,
      ) ||
      (p.pensionBuyIn?.value ?? 0) > 0 ||
      (p.pillar3a?.value ?? 0) > 0,
  );

/**
 * The return of a household: a full year's, or with `run` a part year's own period (./part-year.ts),
 * its yearly amounts reduced and its tax at the rate of the year already computed.
 */
export function computeReturn(input: NeEngineInput, run?: PartYearRun<NeTaxResult>): NeTaxResult {
  const P = run ? nePeriodParams(neParamsFor(input.taxYear), run.py) : neParamsFor(input.taxYear);
  const A = P.amounts;
  // An unknown commune fails first.
  const ref = communeRef(input.taxYear, input.commune);
  const notes = new Notes();
  const couple = input.civilStatus === 'married';
  const people = [...input.people].sort((a, b) => a.id.localeCompare(b.id));
  if (!people.some((p) => p.id === 'p1')) throw new NeInputError('people must include p1');
  if (!couple && people.some((p) => p.id === 'p2')) {
    throw new NeInputError('p2 is the spouse: only for a married couple');
  }
  if (new Set(people.map((p) => p.id)).size !== people.length) {
    throw new NeInputError('each person once');
  }
  const hh = input.household ?? {};
  if (!run) notes.add(notes.assumptions, NOTE.wholeYear);
  else {
    notes.add(notes.assumptions, NOTE.partYearKept);
    if (run.py.kind === 'departure') {
      notes.add(notes.assumptions, NOTE.departurePaper);
      if (input.children?.length) notes.add(notes.assumptions, NOTE.departureAges);
    }
  }
  notes.add(notes.assumptions, NOTE.churchVoluntary);
  if (input.movable?.length) notes.add(notes.assumptions, NOTE.listedSecurities);
  notes.add(notes.notCounted, NOTE.dependents);

  const ownChildren = withHouseholdChildcare(input, A, couple, notes);
  const fam = familyOf({ ...input, children: ownChildren }, couple, notes);
  const early = (): NeTaxResult => ({
    canton: 'NE',
    taxYear: input.taxYear,
    commune: ref,
    icc: null,
    ifd: null,
    form: null,
    total: null,
    estimates: [],
    needsOk: 0,
    complete: true,
    incomplete: [],
    assumptions: notes.assumptions,
    notCounted: notes.notCounted,
    unsupported: notes.unsupported,
    unverifiedRules: [],
    limits: [],
  });
  // Something every line rests on is missing or not supported (a question about the family): the
  // result says that first.
  if (notes.unsupported.length) return early();

  const items: Item[] = [];
  const figures = people.map((p) => personItems(P, p, items, notes, Boolean(run)));
  const children = fam.counted;
  /** The children by weight: two in alternating custody count as one. */
  const weights = children.reduce((s, c) => s + c.weight, 0);

  // Self-employment (./business.ts): its lines in both taxes.
  const own = businessLines(
    figures.map((f) => f.business),
    NE_BUSINESS,
    item,
  );
  items.push(...own.icc);

  // Both spouses work (6.9): a share of the lower income from work, after its costs and its
  // payments to the 2nd pillar; none when a business makes a loss (guide p. 42).
  if (couple && figures.length === 2 && figures.some((f) => (f.business?.earned ?? 0) < 0)) {
    if (figures.every((f) => f.works)) notes.add(notes.notCounted, NOTE.twoEarnerLoss);
  } else if (couple && figures.length === 2 && figures.every((f) => f.earned > 0)) {
    const tr = new Trace();
    const p = tr.p(A.twoEarner);
    const lowerLeft = Math.min(...figures.map((f) => f.earned - f.costs - f.buyIns));
    const share = twoEarnerDeduction(lowerLeft, { ...p, max: Number.POSITIVE_INFINITY });
    const ded = twoEarnerDeduction(lowerLeft, p);
    if (share > 0) {
      notes.limit('two_earner', A.twoEarner, '6.9', 'household', share, p.max, ded);
    }
    if (ded > 0) {
      items.push(
        item(
          '6.9',
          'household',
          tr,
          -ded,
          t(
            `25 % of the lower income from work, after its costs and pension fund payments (${chf(lowerLeft)}), at most ${chf(p.max)}: ${chf(ded)}.`,
            `25${NB}% du revenu du travail le plus bas, après ses frais et la prévoyance professionnelle (${chf(lowerLeft)}), au plus ${chf(p.max)}${NB}: ${chf(ded)}.`,
            `25 % des tieferen Erwerbseinkommens nach seinen Kosten und den Beiträgen an die Pensionskasse (${chf(lowerLeft)}), höchstens ${chf(p.max)}: ${chf(ded)}.`,
            `25 % del reddito da lavoro più basso, dopo le sue spese e i contributi alla cassa pensione (${chf(lowerLeft)}), al massimo ${chf(p.max)}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Accounts and securities (3.1): income and value; a minor child's too.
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
        '3.1',
        'household',
        incomeTr,
        movableIncome,
        t(
          `Gross income of the accounts and securities: ${chf(movableIncome)}.`,
          `Rendement brut des titres et autres placements de capitaux${NB}: ${chf(movableIncome)}.`,
          `Bruttoertrag der Konten und Wertschriften: ${chf(movableIncome)}.`,
          `Reddito lordo di conti e titoli: ${chf(movableIncome)}.`,
        ),
      ),
    );
  }
  const householdGiven = (
    code: RubricCode,
    amounts: readonly (Amount | undefined)[],
    sign: 1 | -1,
  ) => {
    if (!amounts.some(Boolean)) return 0;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value <= 0) return 0;
    items.push(item(code, 'household', tr, sign * value, given(value)));
    return value;
  };
  householdGiven('2.5', [hh.childSupportReceived], 1);
  householdGiven('5.1', [hh.otherIncome], 1);
  householdGiven('3.1-frais', [hh.bankFees], -1);

  // Insurance premiums and interest on savings (6.8), together at most the limit: health and
  // accident premiums less the subsidy, life insurance, and the interest of accounts, bonds and
  // private loans, never more than the income of 3.1 (guide p. 41).
  {
    const tr = new Trace();
    const premiums = total(tr, [hh.healthPremiums, hh.accidentPremiums]);
    const subsidy = total(tr, [hh.healthSubsidy]);
    const life = total(tr, [hh.lifeInsurancePremiums]);
    const stated = total(tr, [hh.savingsInterest]);
    if (stated > 0) tr.with(incomeTr);
    const interest = Math.min(stated, movableIncome);
    if (stated > movableIncome) notes.add(notes.notCounted, NOTE.savingsAbove);
    const paid = Math.max(0, premiums - subsidy) + life + interest;
    if (paid > 0) {
      const lim = tr.p(A.insurance);
      const pays = paysPension(people);
      const base = couple
        ? pays
          ? lim.married
          : lim.marriedNone
        : pays
          ? lim.other
          : lim.otherNone;
      const kids = roundFranc(lim.perPerson * 2 * weights, 2);
      if (weights % 1) tr.src(sharedCustody().source);
      const cap = base + kids;
      const ded = Math.min(paid, cap);
      notes.limit('insurance', A.insurance, '6.8', 'household', paid, cap, ded);
      const what = [
        ...(premiums
          ? [
              t(
                `health and accident insurance ${chf(Math.max(0, premiums - subsidy))}${subsidy ? ` after the subsidy ${chf(subsidy)}` : ''}`,
                `assurance-maladie et accident ${chf(Math.max(0, premiums - subsidy))}${subsidy ? ` après le subside de ${chf(subsidy)}` : ''}`,
                `Kranken- und Unfallversicherung ${chf(Math.max(0, premiums - subsidy))}${subsidy ? ` nach der Prämienverbilligung ${chf(subsidy)}` : ''}`,
                `assicurazione malattia e infortuni ${chf(Math.max(0, premiums - subsidy))}${subsidy ? ` dopo il sussidio ${chf(subsidy)}` : ''}`,
              ),
            ]
          : []),
        ...(life
          ? [
              t(
                `life insurance ${chf(life)}`,
                `assurance-vie ${chf(life)}`,
                `Lebensversicherung ${chf(life)}`,
                `assicurazione sulla vita ${chf(life)}`,
              ),
            ]
          : []),
        ...(interest
          ? [
              t(
                `interest on savings ${chf(interest)}`,
                `intérêts d’épargne ${chf(interest)}`,
                `Sparzinsen ${chf(interest)}`,
                `interessi di risparmio ${chf(interest)}`,
              ),
            ]
          : []),
      ];
      const list = (l: 'en' | 'fr' | 'de' | 'it') => what.map((x) => x[l]).join(' + ');
      const none = pays
        ? t('', '', '', '')
        : t(
            ', as nobody pays into a pension fund or pillar 3a',
            ', car personne ne cotise à une caisse de pension ou au 3e pilier A',
            ', da niemand in eine Pensionskasse oder die Säule 3a einzahlt',
            ', poiché nessuno versa a una cassa pensione o al pilastro 3a',
          );
      const extra = kids ? ` + ${chf(kids)}` : '';
      const forKids = kids
        ? t(' for the children', ' pour les enfants', ' für die Kinder', ' per i figli')
        : t('', '', '', '');
      items.push(
        item(
          '6.8',
          'household',
          tr,
          -ded,
          t(
            `Paid: ${list('en')} = ${chf(paid)}; at most ${chf(base)}${extra}${forKids.en}${none.en}: ${chf(ded)}.`,
            `Payé${NB}: ${list('fr')} = ${chf(paid)}${NB}; au plus ${chf(base)}${extra}${forKids.fr}${none.fr}${NB}: ${chf(ded)}.`,
            `Bezahlt: ${list('de')} = ${chf(paid)}; höchstens ${chf(base)}${extra}${forKids.de}${none.de}: ${chf(ded)}.`,
            `Pagato: ${list('it')} = ${chf(paid)}; al massimo ${chf(base)}${extra}${forKids.it}${none.it}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // The home its owners live in (./home.ts): its rental value less its upkeep, on 4.1.
  const home = input.home ? ownHome(NE_HOME, input.home, input.taxYear, input.commune) : undefined;
  if (home) {
    items.push(...homeItems(home, 'icc'));
    notes.limits.push(...homeLimits(home, 'icc', '4.1-entretien'));
  }

  // Private debt interest (6.2): up to the gross income from wealth, the rental value included,
  // plus a fixed amount.
  if (hh.debtInterest) {
    const tr = new Trace().with(incomeTr);
    const paid = total(tr, [hh.debtInterest]);
    const extra = tr.p(A.debtInterestExtra);
    tr.from(home?.icc.rental);
    const cap = movableIncome + (home?.gross.icc ?? 0) + extra;
    const ded = Math.min(paid, cap);
    notes.limit('debt_interest', A.debtInterestExtra, '6.2', 'household', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '6.2',
          'household',
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most the gross income from wealth plus ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus le rendement brut de la fortune plus ${chf(extra)} (${chf(cap)})${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens der Bruttovermögensertrag plus ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo il reddito lordo della sostanza più ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
          ),
        ),
      );
    }
  }
  householdGiven('6.10', [hh.alimonyPaid, hh.childSupportPaid], -1);

  // Childcare (6.13): per child under 14 living with you; married, both must work.
  const withCare = children.filter((c) => c.childcare);
  if (withCare.length) {
    const working = couple
      ? figures.length === 2 && figures.every((f) => f.works)
      : figures.some((f) => f.works);
    if (!working) notes.add(notes.notCounted, NOTE.childcareWork);
    else {
      const tr = new Trace();
      const cap = tr.p(A.childcare);
      let ded = 0;
      const parts: string[] = [];
      for (const ch of withCare) {
        if (ch.band === 'from14' || !ch.livesWithYou) {
          notes.add(notes.notCounted, NOTE.childcareNotCounted);
          continue;
        }
        const paid = total(tr, [ch.childcare]);
        // In alternating custody the documents don't say how the parents share the maximum.
        if (ch.weight === 0.5 && paid > cap / 2) notes.add(notes.unsupported, NOTE.childcareHalf);
        const one = Math.min(paid, cap);
        notes.limit('childcare', A.childcare, '6.13', `child${ch.index + 1}`, paid, cap, one);
        ded += one;
        parts.push(chf(one));
      }
      if (ded > 0) {
        items.push(
          item(
            '6.13',
            'household',
            tr,
            -ded,
            t(
              `Per child under 14 living with you, what was paid, at most ${chf(cap)}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Par enfant de moins de 14 ans vivant avec vous, ce qui a été payé, au plus ${chf(cap)}${NB}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Pro Kind unter 14, das bei dir lebt, das Bezahlte, höchstens ${chf(cap)}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Per ogni figlio di meno di 14 anni che vive con te l’importo pagato, al massimo ${chf(cap)}: ${parts.join(' + ')} = ${chf(ded)}.`,
            ),
          ),
        );
      }
    }
  }

  // Political parties (6.12): at most one amount.
  if (hh.politicalParty) {
    const tr = new Trace();
    const paid = total(tr, [hh.politicalParty]);
    const max = tr.p(A.party);
    const ded = Math.min(paid, max);
    notes.limit('party', A.party, '6.12', 'household', paid, max, ded);
    if (couple && paid > max) notes.add(notes.unverified, NOTE.partyCouple);
    if (ded > 0) {
      items.push(
        item(
          '6.12',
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
  if (couple && people.filter((p) => p.trainingCosts).length === 2) {
    const both = items.filter((i) => i.code === '6.14').reduce((s, i) => s - i.amount, 0);
    if (both > A.training.value) notes.add(notes.unverified, NOTE.trainingCouple);
  }

  // Medical costs (6.17) and donations (6.18), on the net income (6.16).
  const net = subtotals(items).net;
  if (hh.medicalCosts) {
    const tr = new Trace();
    const costs = total(tr, [hh.medicalCosts]);
    const m = medicalDeduction(costs, net, tr.p(A.medicalThresholdBp));
    if (costs > 0) {
      notes.limit(
        'medical',
        A.medicalThresholdBp,
        '6.17',
        'household',
        costs,
        m.threshold,
        m.deduction,
        'threshold',
      );
    }
    if (m.deduction > 0) {
      items.push(
        item(
          '6.17',
          'household',
          tr,
          -m.deduction,
          t(
            `${chf(costs)} less 5 % of the net income ${chf(net)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
            `${chf(costs)} moins 5${NB}% du revenu net ${chf(net)} (${chf(m.threshold)})${NB}: ${chf(m.deduction)}.`,
            `${chf(costs)} minus 5 % des Nettoeinkommens ${chf(net)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
            `${chf(costs)} meno 5 % del reddito netto ${chf(net)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
          ),
        ),
      );
    } else if (costs > 0) notes.add(notes.notCounted, NOTE.medicalBelow);
  }
  if (hh.donations) {
    const tr = new Trace();
    const gifts = total(tr, [hh.donations]);
    const d = tr.p(A.donations);
    const r = donationDeduction(gifts, net, d.shareBp, d.min);
    if (gifts > 0) {
      notes.limit(
        'donations',
        A.donations,
        '6.18',
        'household',
        gifts,
        d.min,
        r.deduction,
        'minimum',
      );
      if (gifts >= d.min) {
        notes.limit('donations', A.donations, '6.18', 'household', gifts, r.cap, r.deduction);
      }
    }
    if (r.deduction < gifts && gifts >= d.min && hh.medicalCosts) {
      notes.add(notes.unverified, NOTE.donationsBase);
    }
    if (r.deduction > 0) {
      items.push(
        item(
          '6.18',
          'household',
          tr,
          -r.deduction,
          t(
            `${chf(gifts)}, at most 5 % of the net income ${chf(net)} (${chf(r.cap)}): ${chf(r.deduction)}.`,
            `${chf(gifts)}, au plus 5${NB}% du revenu net ${chf(net)} (${chf(r.cap)})${NB}: ${chf(r.deduction)}.`,
            `${chf(gifts)}, höchstens 5 % des Nettoeinkommens ${chf(net)} (${chf(r.cap)}): ${chf(r.deduction)}.`,
            `${chf(gifts)}, al massimo 5 % del reddito netto ${chf(net)} (${chf(r.cap)}): ${chf(r.deduction)}.`,
          ),
        ),
      );
    } else if (gifts > 0) notes.add(notes.notCounted, NOTE.donationsMin);
  }

  // Modest income (7.1), on the net income after medical costs and donations (6.19). For part of a
  // year, the full year's for the days (ne-2026-guide-depart-deces-pp p. 6).
  if (run) {
    const full = run.year.icc!.items.find((i) => i.code === '7.1');
    const s = yearShare(full, run.py, NE_PART_YEAR.sources.social);
    if (s) items.push(item('7.1', 'household', s.trace, s.amount, s.how));
  } else {
    const base = subtotals(items).afterCosts;
    const tr = new Trace().src(...fam.sources);
    const m = tr.p(A.modest);
    const p = fam.family ? m.family : m.single;
    const ded = tapered(p, base);
    if (ded > 0) {
      const who = fam.family
        ? t(
            'Married couple or single parent',
            'Couple marié ou famille monoparentale',
            'Ehepaar oder Alleinerziehende',
            'Coniugi o famiglia monoparentale',
          )
        : t('Single person', 'Personne seule', 'Einzelperson', 'Persona sola');
      items.push(
        item(
          '7.1',
          'household',
          tr,
          -ded,
          ded < p.amount
            ? t(
                `${who.en}: ${chf(p.amount)} up to ${chf(p.limit)}, ${chf(p.cut)} less for each full ${chf(p.step)} above; income ${chf(base)}: ${chf(ded)}.`,
                `${who.fr}${NB}: ${chf(p.amount)} jusqu’à ${chf(p.limit)}, ${chf(p.cut)} de moins par tranche entière de ${chf(p.step)} au-delà${NB}; revenu ${chf(base)}${NB}: ${chf(ded)}.`,
                `${who.de}: ${chf(p.amount)} bis ${chf(p.limit)}, ${chf(p.cut)} weniger für jede volle Stufe von ${chf(p.step)} darüber; Einkommen ${chf(base)}: ${chf(ded)}.`,
                `${who.it}: ${chf(p.amount)} fino a ${chf(p.limit)}, ${chf(p.cut)} in meno per ogni ${chf(p.step)} interi oltre; reddito ${chf(base)}: ${chf(ded)}.`,
              )
            : t(
                `${who.en}: the income ${chf(base)} is not a full ${chf(p.step)} above ${chf(p.limit)}: ${chf(ded)}.`,
                `${who.fr}${NB}: le revenu ${chf(base)} ne dépasse pas ${chf(p.limit)} d’une tranche entière de ${chf(p.step)}${NB}: ${chf(ded)}.`,
                `${who.de}: Das Einkommen ${chf(base)} liegt nicht um volle ${chf(p.step)} über ${chf(p.limit)}: ${chf(ded)}.`,
                `${who.it}: il reddito ${chf(base)} non supera ${chf(p.limit)} di ${chf(p.step)} interi: ${chf(ded)}.`,
              ),
        ),
      );
    }
  }

  // Children (7.2), by their age at the end of the year; half in alternating custody.
  if (run) {
    const full = run.year.icc!.items.find((i) => i.code === '7.2');
    const s = yearShare(full, run.py, NE_PART_YEAR.sources.social);
    if (s) items.push(item('7.2', 'household', s.trace, s.amount, s.how));
  } else if (children.length) {
    const tr = new Trace().src(...fam.sources);
    const c = tr.p(A.children);
    const amounts = children.map((ch) => roundFranc(c[ch.band] * 2 * ch.weight, 2));
    const ded = amounts.reduce((s, a) => s + a, 0);
    const sum = amounts.map(chf).join(' + ');
    const half = children.some((ch) => ch.weight === 0.5)
      ? t(
          ', half in alternating custody',
          ', la moitié en garde alternée',
          ', die Hälfte bei alternierender Obhut',
          ', la metà in custodia alternata',
        )
      : t('', '', '', '');
    items.push(
      item(
        '7.2',
        'household',
        tr,
        -ded,
        t(
          `By age on 31 December (${chf(c.under4)} up to 3 years old, ${chf(c.under14)} from 4 to 13, ${chf(c.from14)} from 14)${half.en}: ${sum} = ${chf(ded)}.`,
          `Selon l’âge au 31 décembre (${chf(c.under4)} jusqu’à 3 ans, ${chf(c.under14)} de 4 à 13 ans, ${chf(c.from14)} dès 14 ans)${half.fr}${NB}: ${sum} = ${chf(ded)}.`,
          `Nach dem Alter am 31. Dezember (${chf(c.under4)} bis 3 Jahre, ${chf(c.under14)} von 4 bis 13, ${chf(c.from14)} ab 14)${half.de}: ${sum} = ${chf(ded)}.`,
          `Secondo l’età al 31 dicembre (${chf(c.under4)} fino a 3 anni, ${chf(c.under14)} da 4 a 13, ${chf(c.from14)} dai 14)${half.it}: ${sum} = ${chf(ded)}.`,
        ),
      ),
    );
  }

  // Wealth (3.1 to 5.4) and the debts (6.2).
  const wealthItems: Item[] = [];
  if (movableValue > 0) {
    wealthItems.push(
      wealthItem(
        '3.1',
        valueTr,
        movableValue,
        t(
          `Tax value ${wealthDay(run).en} of the accounts and securities: ${chf(movableValue)}.`,
          `Valeur imposable ${wealthDay(run).fr} des titres et autres placements de capitaux${NB}: ${chf(movableValue)}.`,
          `Steuerwert der Konten und Wertschriften ${wealthDay(run).de}: ${chf(movableValue)}.`,
          `Valore fiscale di conti e titoli ${wealthDay(run).it}: ${chf(movableValue)}.`,
        ),
      ),
    );
  }
  const asset = (code: WealthCode, amounts: readonly (Amount | undefined)[], sign: 1 | -1) => {
    if (!amounts.some(Boolean)) return;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value > 0) wealthItems.push(wealthItem(code, tr, sign * value, given(value)));
  };
  asset('3.2', [hh.cash], 1);
  if (home?.value) {
    const { value } = home;
    const tr = new Trace().from(value).src(...value.sources);
    wealthItems.push(wealthItem('4.1', tr, value.amount, value.how));
  }
  asset('5.2', [hh.lifeInsuranceValue], 1);
  if (hh.vehicles) {
    // Rounded down to whole CHF 1,000 (guide p. 34).
    const tr = new Trace();
    const value = total(tr, [hh.vehicles]);
    const step = tr.p(vehicleStep());
    const counted = Math.floor(value / step) * step;
    if (counted > 0) {
      wealthItems.push(
        wealthItem(
          '5.3',
          tr,
          counted,
          t(
            `Market value ${chf(value)}, rounded down to whole ${chf(step)}: ${chf(counted)}.`,
            `Valeur vénale ${chf(value)}, arrondie au ${chf(step)} inférieur${NB}: ${chf(counted)}.`,
            `Verkehrswert ${chf(value)}, auf ganze ${chf(step)} abgerundet: ${chf(counted)}.`,
            `Valore venale ${chf(value)}, arrotondato per difetto a ${chf(step)} interi: ${chf(counted)}.`,
          ),
        ),
      );
    }
  }
  asset('5.4', [hh.otherAssets], 1);
  asset('6.2', [hh.debts], -1);
  // The equity of each business, on its own line (./business.ts).
  for (const f of figures) {
    const b = f.business;
    if (!b?.equity) continue;
    const code = (b.side ? NE_BUSINESS_WEALTH.side : NE_BUSINESS_WEALTH.main)[f.id];
    wealthItems.push(wealthItem(code, b.equity.trace, b.equity.amount, b.equity.how, f.id));
  }

  const allLines: Line[] = [...items, ...wealthItems];
  const base = {
    canton: 'NE' as const,
    taxYear: input.taxYear,
    commune: ref,
    estimates: allLines.some((l) => l.estimates?.includes('input-estimate'))
      ? [{ id: 'input-estimate', what: ESTIMATE_TEXT['input-estimate'] }]
      : [],
    needsOk: allLines.filter((l) => l.needsOk).length,
    complete: !allLines.some((l) => l.incomplete),
    incomplete: allLines.filter((l) => l.incomplete).map((l) => l.label),
    assumptions: notes.assumptions,
    notCounted: notes.notCounted,
  };
  const unsupported = (): NeTaxResult => ({
    ...base,
    unsupported: notes.unsupported,
    icc: null,
    ifd: null,
    form: null,
    total: null,
    unverifiedRules: [],
    limits: [],
  });

  // In the order of the form, person 1 before person 2 (the sort is stable).
  items.sort(byForm);
  wealthItems.sort(byWealthForm);
  if (notes.unsupported.length) return unsupported();
  /** Who has a pillar 3a of their own for the federal tax. */
  const own3a = new Set<string>(figures.filter((f) => f.federal3a).map((f) => f.id));
  try {
    const icc = assess({
      taxYear: input.taxYear,
      commune: input.commune,
      family: fam.family,
      familySources: fam.sources,
      rebateChildren: weights,
      ...(run ? { run } : {}),
      incomeItems: items,
      wealthItems,
    });
    const federal = federalReturn({
      input,
      ...(run ? { run } : {}),
      couple,
      form: icc,
      wealthIncome: movableIncome + (home?.gross.ifd ?? 0),
      contributing: paysPension(people),
      ...federalChildren(input, children, couple),
      people,
      businesses: figures.flatMap((f) => f.business ?? []),
      // The lines the federal tax has its own amounts for: the businesses' (their losses of earlier
      // years) and the pillar 3a that rests on them, and the home's.
      replaced: new Set([
        ...own.icc,
        ...(home ? items.filter((i) => HOME_CODES.has(i.code)) : []),
        ...items.filter((i) => i.code === '6.1-3a' && own3a.has(i.person)),
      ]),
      federalItems: [
        ...own.ifd,
        ...(home ? homeItems(home, 'ifd') : []),
        ...figures.flatMap((f) => f.federal3a ?? []),
      ],
    });
    for (const x of federal.notes.notCounted) notes.add(notes.notCounted, x);
    for (const x of federal.notes.assumptions) notes.add(notes.assumptions, x);
    const ifd = federal.ifd;
    return {
      ...base,
      unsupported: [...federal.notes.unsupported],
      icc,
      ifd,
      form: {
        items: icc.items,
        grossIncome: icc.grossIncome,
        netIncome: icc.netIncome,
        incomeAfterCosts: icc.incomeAfterCosts,
        taxableIncome: icc.taxableIncome,
        wealth: icc.wealth,
      },
      total: ifd ? icc.taxes.total.amount + ifd.tax.amount : null,
      unverifiedRules: [
        NOTE.rounding,
        NOTE.amounts2026,
        ...notes.unverified,
        ...federal.notes.unverified,
      ],
      limits: [
        ...notes.limits,
        ...federal.notes.limits,
        ...(home && ifd ? homeLimits(home, 'ifd', '4.1-entretien') : []),
      ],
    };
  } catch (e) {
    if (!(e instanceof NeUnsupported)) throw e;
    notes.add(notes.unsupported, e.note);
    return unsupported();
  }
}

/** The home's two lines, one line of the form. */
const HOME_CODES = new Set(['4.1', '4.1-entretien']);

/** ESTV circular 30 on the taxation of spouses and the family: separated parents, the scales. */
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';

/**
 * The children as the federal tax counts them (circular 30): those at your charge on the return,
 * in full, or half in alternating custody without support; none for the parent who pays child
 * support. Where that attribution comes from.
 */
function federalChildren(
  input: NeEngineInput,
  counted: readonly CountedChild[],
  couple: boolean,
): { children: FederalChild[]; childSources: string[] } {
  const sharedAlone = !couple && (input.children ?? []).some((ch) => ch.custody === 'shared');
  const support = sharedAlone ? input.childSupport : undefined;
  const childSources =
    support === 'receives'
      ? [`${CIRCULAR30} p. 24 and 33 (ch. 13.4.2, 14.5)`]
      : support === 'pays'
        ? [`${CIRCULAR30} p. 24, 32 and 33 (ch. 13.4.2, 14.5)`]
        : support === 'none'
          ? [`${CIRCULAR30} p. 19, 24 and 32 (ch. 10.2, 13.4.2, 14.4)`]
          : [];
  return {
    children: counted.map((c) => ({
      weight: c.weight,
      livesWithYou: c.livesWithYou,
      under14: c.band !== 'from14',
      ...(c.childcare ? { childcare: c.childcare } : {}),
    })),
    childSources,
  };
}

/**
 * Childcare paid for the household as a whole (the invoices of a crèche, say): the limit is per
 * child under 14 living with you (LCdir art. 36 al. 3; guide p. 44). It is that child's
 * when one child can have it; with several, any split gives the same when the whole amount is
 * within one child's limit; otherwise how it splits decides the deduction, and the tax is not
 * computed without it (fail closed).
 */
function withHouseholdChildcare(
  input: NeEngineInput,
  A: NeYearParams['amounts'],
  couple: boolean,
  notes: Notes,
): readonly ChildInput[] {
  const children = input.children ?? [];
  const care = input.household?.childcare;
  if (!care) return children;
  if (children.some((ch) => ch.childcare)) {
    throw new NeInputError('Childcare: give it per child or for the household, not both.');
  }
  const counts = (ch: ChildInput) =>
    couple || ch.custody === 'full' || input.childSupport !== 'pays';
  const eligible = children
    .map((ch, i) => ({ ch, i }))
    .filter(({ ch }) => counts(ch) && (ch.livesWithYou ?? true) && ch.band !== 'from14');
  const paid = total(new Trace(), [care]);
  if (eligible.length === 1 || (eligible.length > 1 && paid <= A.childcare.value)) {
    const at = eligible[0]!.i;
    return children.map((ch, i) => (i === at ? { ...ch, childcare: care } : ch));
  }
  if (eligible.length > 1) notes.add(notes.unsupported, NOTE.childcareSplit);
  else if (paid > 0) notes.add(notes.notCounted, NOTE.childcareNotCounted);
  return children;
}

/** Every computed line of a result, for checks and for the explanation tree. */
export function allLines(
  r: Pick<NeTaxResult, 'icc'> & { ifd?: NeTaxResult['ifd']; form?: NeTaxResult['form'] },
): Line[] {
  const federal = r.ifd ? federalLines(r.ifd) : [];
  if (!r.icc) {
    // The lines of the return without the taxes: what the values to type rest on.
    const f = r.form;
    return f
      ? [
          ...f.items,
          f.grossIncome,
          f.netIncome,
          f.incomeAfterCosts,
          f.taxableIncome,
          ...f.wealth.items,
          f.wealth.grossWealth,
          f.wealth.netWealth,
          f.wealth.taxableWealth,
        ]
      : federal;
  }
  const x = r.icc;
  return [
    ...x.items,
    x.grossIncome,
    x.netIncome,
    x.incomeAfterCosts,
    x.taxableIncome,
    x.rateIncome,
    ...x.wealth.items,
    x.wealth.grossWealth,
    x.wealth.netWealth,
    x.wealth.taxableWealth,
    x.taxes.incomeBase,
    ...(x.taxes.rebate.amount ? [x.taxes.cantonalBeforeRebate, x.taxes.rebate] : []),
    x.taxes.cantonalIncome,
    x.taxes.communalIncome,
    x.taxes.wealthBase,
    x.taxes.cantonalWealth,
    x.taxes.communalWealth,
    x.taxes.total,
    ...federal,
  ];
}

/** For the sources test: the cited rules this module applies. */
export const COMPUTE_RULES = () => [
  childrenAtCharge(),
  vehicleStep(),
  churchContribution(),
  sharedCustody(),
  familyRate(),
  communeMove(),
];
