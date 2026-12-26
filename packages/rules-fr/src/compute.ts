// The one entry point: computeReturn(input) gives the lines of the Fribourg return by code and
// person, the totals and the cantonal, communal and (on request) church tax, and the federal tax the
// tax office derives from the return (./ifd.ts), each line explained with its sources. First stage
// here (household figures to the lines of the return, every cap, floor, threshold and taper of the
// Fribourg documents, in the order of the guide's codes, with the limits each applied for the final
// check), second stage in ./assess.ts (lines to taxes). The same two stages, with the same names, as
// packages/rules-vd, rules-zh and rules-be.
import {
  answered,
  chf,
  donationDeduction,
  flatProfessional,
  mealsDeduction,
  medicalDeduction,
  pillar3a as federalPillar3a,
  roundFranc,
  Trace,
  type Amount,
  type LimitApplied,
  type PartYearRun,
  yearShare,
  wealthDay,
  homeLimits,
  ownHome,
  text as t,
  addParts,
  type BusinessFigures,
  businessLines,
  businessOf,
} from '@taxpresso/rules-ch';
import { assess, communeOf, communeRef, FrInputError, FrUnsupported, subtotals } from './assess.js';
import { parishOf, type FrParish } from './communes.js';
import { FR_BUSINESS, FR_BUSINESS_WEALTH } from './business.js';
import { ESTIMATE_TEXT, NOTE } from './explain.js';
import { FR_HOME } from './home.js';
import { federalLines, federalReturn, type FederalChild } from './ifd.js';
import {
  childrenAtCharge,
  communeMove,
  familyRate,
  familySituation,
  sharedCustody,
} from './law.js';
import { frParamsFor, type FrYearParams } from './params.js';
import { RUBRICS, WEALTH_RUBRICS, type RubricCode, type WealthCode } from './rubrics.js';
import {
  carCost,
  childAmounts,
  prorated,
  sideJobFlat,
  tapered,
  twoEarnerDeduction,
} from './rules.js';
import type {
  ChildInput,
  EmploymentInput,
  FrEngineInput,
  FrTaxResult,
  Item,
  ItemPerson,
  Line,
  PersonInput,
  Text,
} from './types.js';
import { frPeriodParams, FR_PART_YEAR } from './part-year.js';

const NB = '\u00a0';
/** 10000 -> "10’000", the Swiss way. */
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
/** Centimes per km as francs: 70 -> "0.70". */
const perKm = (c: number) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;

/**
 * The lines whose federal amount is the cantonal one (the guide's chapter XI lists the others,
 * fr-2025-guide-instructions-generales p. 47 to 49): a limit applied on them applies to both taxes.
 */
const BOTH_TAXES = new Set<string>(['2.120', '2.130', '2.140', '4.130', '4.140', '4.210']);

class Notes {
  readonly assumptions: Text[] = [];
  readonly notCounted: Text[] = [];
  readonly unsupported: Text[] = [];
  /** A tax left out (the church's): the total is at least what is shown. */
  readonly floor: Text[] = [];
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

function wealthItem(code: WealthCode, tr: Trace, amount: number, how: Text): Item {
  const r = WEALTH_RUBRICS[code];
  tr.src(r.source);
  return { code, person: 'household', ...tr.line(amount, r.label, how) };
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
  /** Box 11: box 8 less boxes 9 and 10, to the franc (code 1.110 or 1.120). */
  net: number;
  /** The net salary before the box 10.2 buy-ins, the base of the flat shares (guide p. 26). */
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

/** Travel to work (2.110) before the cap, and how it was found (no final full stop). */
function travel(
  P: FrYearParams,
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
    // A bike, a moped or a yellow-plate motorbike: a flat amount a year, cut for fewer days.
    const year = tr.p(A.bikePerYear);
    const cost =
      mode.days !== undefined && mode.days < yearDays ? prorated(year, mode.days, yearDays) : year;
    if (cost !== year && !part) notes.add(notes.assumptions, NOTE.partYear);
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (bike, moped or yellow-plate motorbike: ${chf(year)}${part ? '' : ' a year'}${cost !== year ? `, ${mode.days} of ${yearDays} days` : ''})`,
        `transport ${chf(cost)} (vélo, cyclomoteur ou motocycle à plaque jaune${NB}: ${chf(year)}${part ? '' : ' par an'}${cost !== year ? `, ${mode.days} jours sur ${yearDays}` : ''})`,
        `Arbeitsweg ${chf(cost)} (Velo, Mofa oder Motorrad mit gelbem Kontrollschild: ${chf(year)}${part ? '' : ' pro Jahr'}${cost !== year ? `, ${mode.days} von ${yearDays} Tagen` : ''})`,
        `tragitto ${chf(cost)} (bicicletta, ciclomotore o moto con targa gialla: ${chf(year)}${part ? '' : ' all’anno'}${cost !== year ? `, ${mode.days} giorni su ${yearDays}` : ''})`,
      ),
    };
  }
  // Public transport: what it cost; a car or a motorbike when public transport could be used: what
  // public transport would have cost (fr-na-deductions-frais-professionnels art. 3 al. 2).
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
  /** Professional costs (2.110 to 2.140). */
  costs: number;
  /** Receives AVS or AI pensions (code 3.110). */
  avs: boolean;
}

function personItems(
  P: FrYearParams,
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
  // Self-employment (1.210, 1.220; ./business.ts).
  const business = businessOf(FR_BUSINESS, p, P.taxYear);
  const salaryHow = (net: number) =>
    t(
      `Gross salary less social and pension fund contributions and buy-ins (salary certificate boxes 8 - 9 - 10 = box 11): ${chf(net)}.`,
      `Salaire brut moins cotisations sociales, cotisations et rachats de prévoyance (certificat de salaire, chiffres 8 - 9 - 10 = chiffre 11)${NB}: ${chf(net)}.`,
      `Bruttolohn minus Sozialbeiträge, Pensionskassenbeiträge und Einkäufe (Lohnausweis Ziffern 8 - 9 - 10 = Ziffer 11): ${chf(net)}.`,
      `Salario lordo meno contributi sociali, contributi alla cassa pensione e riscatti (certificato di salario, cifre 8 - 9 - 10 = cifra 11): ${chf(net)}.`,
    );
  if (main.length) {
    items.push(item('1.110', p.id, mainSalary.tr, mainSalary.net, salaryHow(mainSalary.net)));
  }
  if (side.length) {
    items.push(item('1.120', p.id, sideSalary.tr, sideSalary.net, salaryHow(sideSalary.net)));
  }

  // Professional costs of the main job (2.110, 2.120, 2.130).
  let costs = 0;
  if (main.length) {
    const trTravel = new Trace().with(mainSalary.tr);
    const tv = travel(P, p, main, trTravel, notes, part);
    if (tv.cost > 0) {
      const max = trTravel.p(A.travelMax);
      const v = Math.min(tv.cost, max);
      notes.limit('commute', A.travelMax, '2.110', p.id, tv.cost, max, v);
      const how =
        v < tv.cost
          ? t(
              `${tv.how.en}; at most ${chf(max)}${aYear.en}: ${chf(v)}.`,
              `${tv.how.fr}${NB}; au plus ${chf(max)}${aYear.fr}${NB}: ${chf(v)}.`,
              `${tv.how.de}; höchstens ${chf(max)}${aYear.de}: ${chf(v)}.`,
              `${tv.how.it}; al massimo ${chf(max)}${aYear.it}: ${chf(v)}.`,
            )
          : t(`${tv.how.en}.`, `${tv.how.fr}.`, `${tv.how.de}.`, `${tv.how.it}.`);
      items.push(item('2.110', p.id, trTravel, -v, how));
      costs += v;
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
        notes.limit('meals', A.meals, '2.120', p.id, days * perDay, perYear, meals);
        items.push(
          item(
            '2.120',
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
    if (mainSalary.base > 0 && mainSalary.base < flatP.min) {
      notes.add(notes.unsupported, NOTE.lowSalary);
    } else if (mainSalary.base > 0) {
      const flat = flatProfessional(mainSalary.base, flatP);
      let other = flat;
      let otherHow = t(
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
            '2.130',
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
      if (other === flat && !part) notes.add(notes.assumptions, NOTE.fullYear);
      items.push(item('2.130', p.id, trOther, -other, otherHow));
      costs += other;
    }
  }

  // A side job (2.140): 20 % of its net salary, between the minimum and the maximum.
  if (side.length) {
    const tr = new Trace().with(sideSalary.tr);
    const sp = tr.p(A.sideJobFlat);
    const flat = sideJobFlat(sideSalary.base, sp);
    if (flat > 0) {
      items.push(
        item(
          '2.140',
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
  if (p.unemploymentBenefits || p.replacementIncome) {
    const tr = new Trace();
    const unemployment = total(tr, [p.unemploymentBenefits]);
    const other = total(tr, [p.replacementIncome]);
    if (unemployment + other > 0) {
      items.push(
        item(
          '1.510',
          p.id,
          tr,
          unemployment + other,
          t(
            `As given: unemployment benefits ${chf(unemployment)}, other allowances ${chf(other)}; the return splits them over codes 1.510 to 1.530.`,
            `Tel que donné${NB}: indemnités de chômage ${chf(unemployment)}, autres indemnités ${chf(other)}${NB}; la déclaration les répartit sous les codes 1.510 à 1.530.`,
            `Wie angegeben: Arbeitslosenentschädigungen ${chf(unemployment)}, andere Entschädigungen ${chf(other)}; die Steuererklärung verteilt sie auf die Codes 1.510 bis 1.530.`,
            `Come indicato: indennità di disoccupazione ${chf(unemployment)}, altre indennità ${chf(other)}; la dichiarazione le ripartisce sui codici da 1.510 a 1.530.`,
          ),
        ),
      );
    }
  }
  const own = (code: RubricCode, amount: Amount | undefined, note?: Text) => {
    if (!amount) return 0;
    const tr = new Trace();
    const value = total(tr, [amount]);
    if (value <= 0) return 0;
    if (note) notes.add(notes.assumptions, note);
    items.push(item(code, p.id, tr, value, given(value)));
    return value;
  };
  const avs = own('3.110', p.pensionAvs) > 0;
  own('3.120', p.pensionOccupational, NOTE.pensions);
  own('3.140', p.pensionOther, NOTE.pensions);
  own('3.150', p.alimonyReceived);

  // Pillar 3a (4.130): the federal limits the LICD adopts.
  const hasPensionFund =
    p.hasPensionFund ??
    main.some((e) => (e.pensionFund?.value ?? 0) > 0 || (e.pensionBuyIn?.value ?? 0) > 0);
  if (p.pillar3aCatchUp && P.taxYear === 2025) notes.add(notes.unsupported, NOTE.catchUp2025);
  const pillar3aFor = (tax: 'icc' | 'ifd') =>
    federalPillar3a(
      { pillar3a: A.pillar3a },
      {
        ...(p.pillar3a ? { paid: p.pillar3a } : {}),
        ...(p.pillar3aCatchUp && P.taxYear !== 2025 ? { catchUp: p.pillar3aCatchUp } : {}),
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
      notes.limit('pillar3a', l.param, '4.130', p.id, l.given, l.limit, l.counted, l.kind, tax);
    }
  };
  limits3a(r3a, own3a ? 'icc' : undefined);
  if (own3a) limits3a(ifd3a, 'ifd');
  // The line even when nothing is deducted (no earned income): the payment given still needs the
  // user's OK, as on the other cantons' forms.
  if (r3a.deduction) {
    items.push(
      item('4.130', p.id, r3a.deduction.trace, r3a.deduction.amount || 0, r3a.deduction.how),
    );
  }
  const d3a = ifd3a?.deduction;
  const federal3a = d3a && item('4.130', p.id, d3a.trace, d3a.amount || 0, d3a.how);

  // Pension fund buy-ins paid directly (4.140).
  if (p.pensionBuyIn) {
    const tr = new Trace();
    const paid = total(tr, [p.pensionBuyIn]);
    if (paid > 0) items.push(item('4.140', p.id, tr, -paid, given(paid)));
  }

  // Professional training (4.420).
  if (p.trainingCosts) {
    const tr = new Trace();
    const paid = total(tr, [p.trainingCosts]);
    const cap = tr.p(A.training);
    const ded = Math.min(paid, cap);
    notes.limit('training', A.training, '4.420', p.id, paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '4.420',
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

  const earned = mainSalary.net + sideSalary.net + (business?.parts('icc').result.amount ?? 0);
  return {
    id: p.id,
    earned,
    works: earned > 0 || business !== undefined,
    costs,
    avs,
    ...(business ? { business } : {}),
    ...(federal3a ? { federal3a } : {}),
  };
}

/** A child at your charge, as the deductions read it. */
interface CountedChild {
  /** Their place in the input's children, from 0. */
  index: number;
  livesWithYou: boolean;
  young: boolean;
  under14?: boolean;
  childcare?: Amount;
}

/**
 * Who counts the children, and whether the household pays the rate of half its income (a married
 * couple, or a single parent living with a child at their charge: LICD art. 37 al. 3).
 */
function familyOf(
  input: FrEngineInput,
  couple: boolean,
  notes: Notes,
): { family: boolean; counted: CountedChild[]; sources: string[] } {
  const counted: CountedChild[] = [];
  const sources = [childrenAtCharge().source, familySituation().source];
  for (const [index, ch] of (input.children ?? []).entries()) {
    if (ch.age === 'adult') {
      notes.add(notes.unsupported, NOTE.adultChild);
      continue;
    }
    const child: CountedChild = {
      index,
      livesWithYou: ch.livesWithYou ?? true,
      young: ch.age === 'young',
      ...(ch.under14 !== undefined ? { under14: ch.under14 } : {}),
      ...(ch.childcare ? { childcare: ch.childcare } : {}),
    };
    if (ch.custody === 'full') {
      counted.push(child);
      continue;
    }
    if (couple) {
      notes.add(notes.unsupported, NOTE.marriedShared);
      continue;
    }
    sources.push(sharedCustody().source);
    if (input.childSupport === 'receives') {
      counted.push(child);
      notes.add(notes.assumptions, NOTE.childSupportReceived);
      notes.add(notes.unverified, NOTE.sharedCustody);
    } else if (input.childSupport === 'pays') {
      notes.add(notes.assumptions, NOTE.childSupportPaid);
      notes.add(notes.unverified, NOTE.sharedCustody);
      if (ch.childcare) notes.add(notes.unsupported, NOTE.childcarePays);
    } else if (input.childSupport === 'none') notes.add(notes.unsupported, NOTE.sharedNoSupport);
    else notes.add(notes.unsupported, NOTE.childSupport);
  }
  if (!couple && counted.length) notes.add(notes.assumptions, NOTE.childrenAtCharge);
  const family = couple || counted.some((c) => c.livesWithYou);
  if (family) sources.push(familyRate().source);
  return { family, counted, sources: [...new Set(sources)] };
}

/** The church tax's parish, when asked for; undefined when not asked for or nobody is a member. */
function churchOf(
  input: FrEngineInput,
  couple: boolean,
  notes: Notes,
): FrParish | null | undefined {
  const church = input.church;
  if (!church) {
    notes.add(notes.notCounted, NOTE.churchNotAsked);
    return undefined;
  }
  const members = couple ? [church.p1 ?? 'none', church.p2 ?? 'none'] : [church.p1 ?? 'none'];
  const first = members[0]!;
  if (members.some((m) => m !== first)) {
    notes.add(notes.floor, NOTE.churchMixed);
    return undefined;
  }
  if (first === 'none') return null;
  const parish = parishOf(communeOf(input.taxYear, input.commune), first, church.parish);
  if (parish === 'parish') {
    notes.add(notes.unsupported, NOTE.parish);
    return undefined;
  }
  return parish;
}

/**
 * The return of a household: a full year's, or with `run` a part year's own period (./part-year.ts),
 * its yearly amounts reduced and its tax at the rate of the year already computed.
 */
export function computeReturn(input: FrEngineInput, run?: PartYearRun<FrTaxResult>): FrTaxResult {
  const P = run ? frPeriodParams(frParamsFor(input.taxYear), run.py) : frParamsFor(input.taxYear);
  const A = P.amounts;
  // An unknown commune fails first.
  const ref = communeRef(input.taxYear, input.commune);
  const notes = new Notes();
  const couple = input.civilStatus === 'married';
  const people = [...input.people].sort((a, b) => a.id.localeCompare(b.id));
  if (!people.some((p) => p.id === 'p1')) throw new FrInputError('people must include p1');
  if (!couple && people.some((p) => p.id === 'p2')) {
    throw new FrInputError('p2 is the spouse: only for a married couple');
  }
  if (new Set(people.map((p) => p.id)).size !== people.length) {
    throw new FrInputError('each person once');
  }
  const hh = input.household ?? {};
  if (!run) notes.add(notes.assumptions, NOTE.wholeYear);
  notes.add(notes.assumptions, NOTE.healthFlat);
  if (input.movable?.length) notes.add(notes.assumptions, NOTE.listedSecurities);
  notes.add(notes.notCounted, NOTE.dependents);

  const ownChildren = withHouseholdChildcare(input, A, couple, notes);
  const fam = familyOf({ ...input, children: ownChildren }, couple, notes);
  const parish = churchOf(input, couple, notes);
  const early = (): FrTaxResult => ({
    canton: 'FR',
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
  // Something every line rests on is missing or not supported (a question about the family or the
  // church, self-employment): the result says that first.
  if (notes.unsupported.length) return early();

  const items: Item[] = [];
  const figures = people.map((p) => personItems(P, p, items, notes, Boolean(run)));
  const children = fam.counted;

  // Self-employment (./business.ts): its lines in both taxes.
  const own = businessLines(
    figures.map((f) => f.business),
    FR_BUSINESS,
    item,
  );
  items.push(...own.icc);

  // Both spouses work (2.510): from the lower income, at most that income after its costs.
  if (couple && figures.length === 2 && figures.every((f) => f.earned > 0)) {
    const tr = new Trace();
    const amount = tr.p(A.twoEarner);
    const lowerLeft = Math.min(...figures.map((f) => f.earned - f.costs));
    const ded = twoEarnerDeduction(lowerLeft, amount);
    if (ded > 0) {
      items.push(
        item(
          '2.510',
          'household',
          tr,
          -ded,
          t(
            `${chf(amount)} from the lower income, at most that income after its professional costs (${chf(lowerLeft)}): ${chf(ded)}.`,
            `${chf(amount)} sur le revenu le plus bas, au plus ce revenu après ses frais d’acquisition (${chf(lowerLeft)})${NB}: ${chf(ded)}.`,
            `${chf(amount)} vom tieferen Einkommen, höchstens dieses Einkommen nach seinen Berufskosten (${chf(lowerLeft)}): ${chf(ded)}.`,
            `${chf(amount)} dal reddito più basso, al massimo quel reddito dopo le sue spese professionali (${chf(lowerLeft)}): ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Health and accident insurance (4.110): a flat amount per insured person, less subsidies.
  {
    const tr = new Trace();
    const h = tr.p(A.health);
    const adults = couple ? 2 : 1;
    const young = children.filter((c) => c.young).length;
    const kids = children.length - young;
    const flat = roundFranc(adults * h.adult + young * h.young + kids * h.child);
    const subsidy = total(tr, [hh.healthSubsidy]);
    if (fam.sources.includes(sharedCustody().source)) tr.src(sharedCustody().source);
    const ded = Math.max(0, flat - subsidy);
    const parts = [
      `${adults} x ${chf(h.adult)}`,
      ...(young ? [`${young} x ${chf(h.young)}`] : []),
      ...(kids ? [`${kids} x ${chf(h.child)}`] : []),
    ].join(' + ');
    if (ded > 0) {
      items.push(
        item(
          '4.110',
          'household',
          tr,
          -ded,
          t(
            `Flat amounts: ${parts} = ${chf(flat)}${subsidy ? `, less the premium subsidy ${chf(subsidy)}` : ''}: ${chf(ded)}.`,
            `Montants forfaitaires${NB}: ${parts} = ${chf(flat)}${subsidy ? `, moins les subsides ${chf(subsidy)}` : ''}${NB}: ${chf(ded)}.`,
            `Pauschalbeträge: ${parts} = ${chf(flat)}${subsidy ? `, abzüglich der Prämienverbilligung ${chf(subsidy)}` : ''}: ${chf(ded)}.`,
            `Importi forfettari: ${parts} = ${chf(flat)}${subsidy ? `, meno il sussidio per i premi ${chf(subsidy)}` : ''}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Life and other insurance premiums (4.120): at most the limit.
  if (hh.lifeInsurancePremiums) {
    const tr = new Trace();
    const paid = total(tr, [hh.lifeInsurancePremiums]);
    const lim = tr.p(A.lifeInsurance);
    const cap = couple ? lim.married : lim.other;
    const ded = Math.min(paid, cap);
    if (paid > 0) notes.limit('insurance', A.lifeInsurance, '4.120', 'household', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '4.120',
          'household',
          tr,
          -ded,
          t(
            `Premiums ${chf(paid)}, at most ${chf(cap)}: ${chf(ded)}.`,
            `Primes ${chf(paid)}, au plus ${chf(cap)}${NB}: ${chf(ded)}.`,
            `Prämien ${chf(paid)}, höchstens ${chf(cap)}: ${chf(ded)}.`,
            `Premi ${chf(paid)}, al massimo ${chf(cap)}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Accounts and securities (3.210): income and value; a minor child's too.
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
        '3.210',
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
  householdGiven('3.150', [hh.childSupportReceived], 1);
  householdGiven('3.410', [hh.otherIncome], 1);

  // Interest on savings (4.150): at most the limit, never more than the income of the accounts
  // ("La déduction ne peut en aucun cas dépasser les rendements figurant sous les codes 3.210 ...",
  // fr-2025-guide-instructions-generales p. 26).
  if (hh.savingsInterest) {
    const tr = new Trace().with(incomeTr);
    const stated = total(tr, [hh.savingsInterest]);
    const interest = Math.min(stated, movableIncome);
    if (stated > 0 && movableIncome === 0) notes.add(notes.notCounted, NOTE.savingsNoIncome);
    else if (stated > movableIncome) notes.add(notes.notCounted, NOTE.savingsAbove);
    const lim = tr.p(A.savingsInterest);
    const cap = couple ? lim.married : lim.other;
    const ded = Math.min(interest, cap);
    if (interest > 0) {
      notes.limit('savings_interest', A.savingsInterest, '4.150', 'household', interest, cap, ded);
    }
    if (ded > 0) {
      items.push(
        item(
          '4.150',
          'household',
          tr,
          -ded,
          t(
            `Interest on savings ${chf(interest)}, at most ${chf(cap)} and never more than the income of the accounts and securities: ${chf(ded)}.`,
            `Intérêts de capitaux d’épargne ${chf(interest)}, au plus ${chf(cap)} et jamais plus que le rendement des titres et placements${NB}: ${chf(ded)}.`,
            `Zinsen auf Sparkapitalien ${chf(interest)}, höchstens ${chf(cap)} und nie mehr als der Ertrag der Konten und Wertschriften: ${chf(ded)}.`,
            `Interessi su capitali di risparmio ${chf(interest)}, al massimo ${chf(cap)} e mai più del reddito di conti e titoli: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // The home its owners live in (./home.ts): 3.310 its rental value and its value, 4.310 its upkeep.
  // Its lines are the same in both taxes, so the federal tax takes these (./ifd.ts).
  const home = input.home ? ownHome(FR_HOME, input.home, input.taxYear, input.commune) : undefined;
  if (home) {
    const { rental, upkeep } = home.icc;
    const on = (code: '3.310' | '4.310', l: Line) =>
      item(code, 'household', new Trace().from(l).src(...l.sources), l.amount, l.how);
    if (rental) items.push(on('3.310', rental));
    if (upkeep) items.push(on('4.310', upkeep));
    notes.limits.push(
      ...homeLimits(home, 'icc', '4.310').map((l) => ({ ...l, tax: 'both' as const })),
    );
  }

  // Private debt interest (4.210): up to the gross income from wealth, the rental value included,
  // plus a fixed amount.
  if (hh.debtInterest) {
    const tr = new Trace().with(incomeTr);
    const paid = total(tr, [hh.debtInterest]);
    const extra = tr.p(A.debtInterestExtra);
    tr.from(home?.icc.rental);
    const cap = movableIncome + (home?.gross.icc ?? 0) + extra;
    const ded = Math.min(paid, cap);
    notes.limit('debt_interest', A.debtInterestExtra, '4.210', 'household', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '4.210',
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
  householdGiven('4.320', [hh.bankFees], -1);
  householdGiven('4.340', [hh.alimonyPaid, hh.childSupportPaid], -1);

  // Childcare (4.380): per child under 14 living with you; married, both must work.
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
        if (ch.under14 === false || !ch.livesWithYou) {
          notes.add(notes.notCounted, NOTE.childcareNotCounted);
          continue;
        }
        if (ch.under14 === undefined) notes.add(notes.assumptions, NOTE.under14);
        const paid = total(tr, [ch.childcare]);
        const one = Math.min(paid, cap);
        notes.limit('childcare', A.childcare, '4.380', `child${ch.index + 1}`, paid, cap, one);
        ded += one;
        parts.push(chf(one));
      }
      if (ded > 0) {
        items.push(
          item(
            '4.380',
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

  // Political parties (4.410): at most one amount.
  if (hh.politicalParty) {
    const tr = new Trace();
    const paid = total(tr, [hh.politicalParty]);
    const max = tr.p(A.party);
    const ded = Math.min(paid, max);
    notes.limit('party', A.party, '4.410', 'household', paid, max, ded);
    if (couple && paid > max) notes.add(notes.unverified, NOTE.partyCouple);
    if (ded > 0) {
      items.push(
        item(
          '4.410',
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
    const both = items.filter((i) => i.code === '4.420').reduce((s, i) => s - i.amount, 0);
    if (both > A.training.value) notes.add(notes.unverified, NOTE.trainingCouple);
  }

  // Medical costs (5.110) and donations (5.120), on the net income (4.910).
  const net = subtotals(items).net;
  if (hh.medicalCosts) {
    const tr = new Trace();
    const costs = total(tr, [hh.medicalCosts]);
    const m = medicalDeduction(costs, net, tr.p(A.medicalThresholdBp));
    if (costs > 0) {
      notes.limit(
        'medical',
        A.medicalThresholdBp,
        '5.110',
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
          '5.110',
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
        '5.120',
        'household',
        gifts,
        d.min,
        r.deduction,
        'minimum',
      );
      if (gifts >= d.min) {
        notes.limit('donations', A.donations, '5.120', 'household', gifts, r.cap, r.deduction);
      }
    }
    if (r.deduction > 0) {
      items.push(
        item(
          '5.120',
          'household',
          tr,
          -r.deduction,
          t(
            `${chf(gifts)}, at most 20 % of the net income ${chf(net)} (${chf(r.cap)}): ${chf(r.deduction)}.`,
            `${chf(gifts)}, au plus 20${NB}% du revenu net ${chf(net)} (${chf(r.cap)})${NB}: ${chf(r.deduction)}.`,
            `${chf(gifts)}, höchstens 20 % des Nettoeinkommens ${chf(net)} (${chf(r.cap)}): ${chf(r.deduction)}.`,
            `${chf(gifts)}, al massimo 20 % del reddito netto ${chf(net)} (${chf(r.cap)}): ${chf(r.deduction)}.`,
          ),
        ),
      );
    } else if (gifts > 0) notes.add(notes.notCounted, NOTE.donationsMin);
  }

  /** For part of a year, a deduction that depends on the income: the full year's, for the days. */
  const ofYear = (code: '6.110' | '7.110') => {
    const full = run?.year.icc!.items.find((i) => i.code === code);
    const s = run && yearShare(full, run.py, FR_PART_YEAR.sources.social);
    if (s) items.push(item(code, 'household', s.trace, s.amount, s.how));
  };

  // Children (6.110), on the net income (4.910).
  if (run) ofYear('6.110');
  else if (children.length) {
    const tr = new Trace().src(...fam.sources);
    const c = tr.p(A.children);
    const amounts = childAmounts(c, children.length, net);
    const ded = amounts.reduce((s, a) => s + a, 0);
    const limit = c.limit + (children.length - 1) * c.perChild;
    items.push(
      item(
        '6.110',
        'household',
        tr,
        -ded,
        net > limit
          ? t(
              `${children.length} child${children.length === 1 ? '' : 'ren'}: the net income ${chf(net)} is above ${chf(limit)}, so ${chf(c.cut)} less per child for each started ${chf(c.step)} above it, never below the minimum: ${amounts.map(chf).join(' + ')} = ${chf(ded)}.`,
              `${children.length} enfant${children.length === 1 ? '' : 's'}${NB}: le revenu net ${chf(net)} dépasse ${chf(limit)}, d’où ${chf(c.cut)} de moins par enfant pour chaque tranche de ${chf(c.step)} commencée au-delà, jamais moins que le minimum${NB}: ${amounts.map(chf).join(' + ')} = ${chf(ded)}.`,
              `${children.length} Kind${children.length === 1 ? '' : 'er'}: Das Nettoeinkommen ${chf(net)} liegt über ${chf(limit)}, deshalb ${chf(c.cut)} weniger pro Kind für jede angefangene Stufe von ${chf(c.step)} darüber, nie unter dem Minimum: ${amounts.map(chf).join(' + ')} = ${chf(ded)}.`,
              `${children.length} figli${children.length === 1 ? 'o' : ''}: il reddito netto ${chf(net)} supera ${chf(limit)}, quindi ${chf(c.cut)} in meno per figlio per ogni ${chf(c.step)} iniziati oltre tale importo, mai sotto il minimo: ${amounts.map(chf).join(' + ')} = ${chf(ded)}.`,
            )
          : t(
              `${children.length} child${children.length === 1 ? '' : 'ren'}, net income ${chf(net)} at most ${chf(limit)}: ${amounts.map(chf).join(' + ')} = ${chf(ded)}.`,
              `${children.length} enfant${children.length === 1 ? '' : 's'}, revenu net ${chf(net)} jusqu’à ${chf(limit)}${NB}: ${amounts.map(chf).join(' + ')} = ${chf(ded)}.`,
              `${children.length} Kind${children.length === 1 ? '' : 'er'}, Nettoeinkommen ${chf(net)} höchstens ${chf(limit)}: ${amounts.map(chf).join(' + ')} = ${chf(ded)}.`,
              `${children.length} figli${children.length === 1 ? 'o' : ''}, reddito netto ${chf(net)} al massimo ${chf(limit)}: ${amounts.map(chf).join(' + ')} = ${chf(ded)}.`,
            ),
      ),
    );
  }

  // Modest income (7.110), on the income after the social deductions (6.910).
  if (run) ofYear('7.110');
  else {
    const social = subtotals(items).social;
    const tr = new Trace();
    const m = tr.p(A.modest);
    const charges = couple || children.length > 0;
    const avsKinds = [...new Set(figures.map((f) => f.avs))];
    const pick = (avs: boolean) =>
      avs ? (charges ? m.avsCharges : m.avsSingle) : charges ? m.charges : m.single;
    const amounts = avsKinds.map((avs) => tapered(pick(avs), social));
    if (amounts.length > 1 && amounts[0] !== amounts[1]) {
      notes.add(notes.unsupported, NOTE.avsCouple);
    } else {
      const avs = avsKinds.length === 1 && avsKinds[0] === true;
      const p = pick(avs);
      const ded = amounts[0] ?? 0;
      if (ded > 0) {
        const who = t(
          `${avs ? 'AVS/AI beneficiary' : 'Not an AVS/AI beneficiary'}, ${charges ? 'with charges (married or with children)' : 'without charges'}`,
          `${avs ? 'Bénéficiaire de prestations AVS/AI' : 'Pas de prestations AVS/AI'}, ${charges ? 'avec charge d’entretien (marié ou avec enfants)' : 'sans charge d’entretien'}`,
          `${avs ? 'AHV/IV-Rente' : 'Keine AHV/IV-Rente'}, ${charges ? 'mit Unterhaltspflicht (verheiratet oder mit Kindern)' : 'ohne Unterhaltspflicht'}`,
          `${avs ? 'Con rendita AVS/AI' : 'Senza rendita AVS/AI'}, ${charges ? 'con oneri di mantenimento (coniugato o con figli)' : 'senza oneri di mantenimento'}`,
        );
        items.push(
          item(
            '7.110',
            'household',
            tr,
            -ded,
            social > p.limit
              ? t(
                  `${who.en}: ${chf(p.amount)} up to ${chf(p.limit)}; the income ${chf(social)} is above it, so ${chf(p.cut)} less for each started ${chf(p.step)}: ${chf(ded)}.`,
                  `${who.fr}${NB}: ${chf(p.amount)} jusqu’à ${chf(p.limit)}${NB}; le revenu ${chf(social)} le dépasse, d’où ${chf(p.cut)} de moins pour chaque tranche de ${chf(p.step)} commencée${NB}: ${chf(ded)}.`,
                  `${who.de}: ${chf(p.amount)} bis ${chf(p.limit)}; das Einkommen ${chf(social)} liegt darüber, deshalb ${chf(p.cut)} weniger für jede angefangene Stufe von ${chf(p.step)}: ${chf(ded)}.`,
                  `${who.it}: ${chf(p.amount)} fino a ${chf(p.limit)}; il reddito ${chf(social)} è superiore, quindi ${chf(p.cut)} in meno per ogni ${chf(p.step)} iniziati: ${chf(ded)}.`,
                )
              : t(
                  `${who.en}: the income ${chf(social)} is at most ${chf(p.limit)}: ${chf(ded)}.`,
                  `${who.fr}${NB}: le revenu ${chf(social)} ne dépasse pas ${chf(p.limit)}${NB}: ${chf(ded)}.`,
                  `${who.de}: Das Einkommen ${chf(social)} ist höchstens ${chf(p.limit)}: ${chf(ded)}.`,
                  `${who.it}: il reddito ${chf(social)} è al massimo ${chf(p.limit)}: ${chf(ded)}.`,
                ),
          ),
        );
      }
    }
  }

  // Wealth (3.210 to 3.530, 4.210), then the social deduction on wealth (7.110).
  const wealthItems: Item[] = [];
  if (movableValue > 0) {
    wealthItems.push(
      wealthItem(
        '3.210',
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
  asset('3.230', [hh.cash], 1);
  if (home?.value) {
    const { value } = home;
    const tr = new Trace().from(value).src(...value.sources);
    wealthItems.push(wealthItem('3.310', tr, value.amount, value.how));
  }
  asset('3.510', [hh.vehicles], 1);
  asset('3.520', [hh.lifeInsuranceValue], 1);
  asset('3.530', [hh.otherAssets], 1);
  asset('4.210', [hh.debts], -1);
  // The assets and the debts of the household's businesses.
  for (const [code, part] of [
    [FR_BUSINESS_WEALTH.assets, addParts(figures.map((f) => f.business?.assets))],
    [FR_BUSINESS_WEALTH.debts, addParts(figures.map((f) => f.business?.debts))],
  ] as const) {
    if (part) wealthItems.push(wealthItem(code, part.trace, part.amount, part.how));
  }
  {
    const netWealth = wealthItems.reduce((s, i) => s + i.amount, 0);
    const tr = new Trace().src(...fam.sources);
    const w = tr.p(A.wealthDeduction);
    const p = fam.family ? w.family : w.single;
    const full = tapered(p, netWealth);
    const ded = Math.min(full, Math.max(0, netWealth));
    if (ded > 0) {
      const who = fam.family
        ? t(
            'Married couple or single parent',
            'Couple marié ou famille monoparentale',
            'Ehepaar oder Alleinerziehende',
            'Coniugi o famiglia monoparentale',
          )
        : t('Single person', 'Personne seule', 'Einzelperson', 'Persona sola');
      wealthItems.push(
        wealthItem(
          '7.110',
          tr,
          -ded,
          t(
            `${who.en}: ${chf(p.amount)} up to a net wealth of ${chf(p.limit)}, ${chf(p.cut)} less for each started ${chf(p.step)} above; net wealth ${chf(netWealth)}: ${chf(full)}${ded < full ? `, never more than the net wealth: ${chf(ded)}` : ''}.`,
            `${who.fr}${NB}: ${chf(p.amount)} jusqu’à une fortune nette de ${chf(p.limit)}, ${chf(p.cut)} de moins pour chaque tranche de ${chf(p.step)} commencée au-delà${NB}; fortune nette ${chf(netWealth)}${NB}: ${chf(full)}${ded < full ? `, jamais plus que la fortune nette${NB}: ${chf(ded)}` : ''}.`,
            `${who.de}: ${chf(p.amount)} bis zu einem Reinvermögen von ${chf(p.limit)}, ${chf(p.cut)} weniger für jede angefangene Stufe von ${chf(p.step)} darüber; Reinvermögen ${chf(netWealth)}: ${chf(full)}${ded < full ? `, nie mehr als das Reinvermögen: ${chf(ded)}` : ''}.`,
            `${who.it}: ${chf(p.amount)} fino a una sostanza netta di ${chf(p.limit)}, ${chf(p.cut)} in meno per ogni ${chf(p.step)} iniziati oltre; sostanza netta ${chf(netWealth)}: ${chf(full)}${ded < full ? `, mai più della sostanza netta: ${chf(ded)}` : ''}.`,
          ),
        ),
      );
    }
  }

  const allLines: Line[] = [...items, ...wealthItems];
  const base = {
    canton: 'FR' as const,
    taxYear: input.taxYear,
    commune: ref,
    estimates: allLines.some((l) => l.estimates?.includes('input-estimate'))
      ? [{ id: 'input-estimate', what: ESTIMATE_TEXT['input-estimate'] }]
      : [],
    needsOk: allLines.filter((l) => l.needsOk).length,
    complete: !allLines.some((l) => l.incomplete) && !notes.floor.length,
    incomplete: allLines.filter((l) => l.incomplete).map((l) => l.label),
    ...(notes.floor.length ? { floor: notes.floor } : {}),
    assumptions: notes.assumptions,
    notCounted: notes.notCounted,
  };
  const unsupported = (): FrTaxResult => ({
    ...base,
    unsupported: notes.unsupported,
    icc: null,
    ifd: null,
    form: null,
    total: null,
    unverifiedRules: [],
    limits: [],
  });

  // In the order of the codes, person 1 before person 2 (the sort is stable).
  items.sort((x, y) => x.code.localeCompare(y.code));
  wealthItems.sort((x, y) => x.code.localeCompare(y.code));
  if (notes.unsupported.length) return unsupported();
  try {
    const icc = assess({
      taxYear: input.taxYear,
      commune: input.commune,
      family: fam.family,
      familySources: fam.sources,
      parish: parish ?? null,
      ...(run ? { run } : {}),
      incomeItems: items,
      wealthItems,
    });
    const federal = federalReturn({
      input,
      ...(run ? { run } : {}),
      couple,
      form: icc,
      ...federalChildren(input, children, couple),
      people,
      businesses: figures.flatMap((f) => f.business ?? []),
      // The business's lines and its pillar 3a, with the federal tax's own losses.
      federalItems: [...own.ifd, ...figures.flatMap((f) => f.federal3a ?? [])],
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
        socialIncome: icc.socialIncome,
        taxableIncome: icc.taxableIncome,
        wealth: icc.wealth,
      },
      total: ifd ? icc.taxes.total.amount + ifd.tax.amount : null,
      unverifiedRules: [NOTE.rounding, ...notes.unverified, ...federal.notes.unverified],
      limits: [...notes.limits, ...federal.notes.limits],
    };
  } catch (e) {
    if (!(e instanceof FrUnsupported)) throw e;
    notes.add(notes.unsupported, e.note);
    return unsupported();
  }
}

/** ESTV circular 30 on the taxation of spouses and the family: separated parents, the scales. */
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';

/**
 * The children as the federal tax counts them (circular 30): those at your charge on the return,
 * in full; none for the parent who pays child support. Where that attribution comes from.
 */
function federalChildren(
  input: FrEngineInput,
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
        : [];
  return {
    children: counted.map((c) => ({
      livesWithYou: c.livesWithYou,
      ...(c.under14 !== undefined ? { under14: c.under14 } : {}),
      ...(c.childcare ? { childcare: c.childcare } : {}),
    })),
    childSources,
  };
}

/**
 * Childcare paid for the household as a whole (the invoices of a crèche, say): the limit is per
 * child under 14 living with you (LICD art. 34 al. 3; guide p. 32, code 4.380). It is that child's
 * when one child can have it; with several, any split gives the same when the whole amount is
 * within one child's limit; otherwise how it splits decides the deduction, and the tax is not
 * computed without it (fail closed).
 */
function withHouseholdChildcare(
  input: FrEngineInput,
  A: FrYearParams['amounts'],
  couple: boolean,
  notes: Notes,
): readonly ChildInput[] {
  const children = input.children ?? [];
  const care = input.household?.childcare;
  if (!care) return children;
  if (children.some((ch) => ch.childcare)) {
    throw new FrInputError('Childcare: give it per child or for the household, not both.');
  }
  const counts = (ch: ChildInput) =>
    couple || ch.custody === 'full' || input.childSupport === 'receives';
  const eligible = children
    .map((ch, i) => ({ ch, i }))
    .filter(
      ({ ch }) =>
        counts(ch) && ch.age !== 'adult' && (ch.livesWithYou ?? true) && ch.under14 !== false,
    );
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
  r: Pick<FrTaxResult, 'icc'> & { ifd?: FrTaxResult['ifd']; form?: FrTaxResult['form'] },
): Line[] {
  const federal = r.ifd ? federalLines(r.ifd) : [];
  if (!r.icc) {
    // The lines of the return without the taxes (2026): what the values to type rest on.
    const f = r.form;
    return f
      ? [
          ...f.items,
          f.grossIncome,
          f.netIncome,
          f.incomeAfterCosts,
          f.socialIncome,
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
    x.socialIncome,
    x.taxableIncome,
    x.rateIncome,
    ...x.wealth.items,
    x.wealth.grossWealth,
    x.wealth.netWealth,
    x.wealth.taxableWealth,
    x.taxes.incomeBase,
    x.taxes.cantonalIncome,
    x.taxes.communalIncome,
    x.taxes.wealthBase,
    x.taxes.cantonalWealth,
    x.taxes.communalWealth,
    ...(x.taxes.churchIncome ? [x.taxes.churchIncome] : []),
    ...(x.taxes.churchWealth ? [x.taxes.churchWealth] : []),
    x.taxes.total,
    ...federal,
  ];
}

/** For the sources test: the cited rules this module applies. */
export const COMPUTE_RULES = () => [
  childrenAtCharge(),
  familySituation(),
  sharedCustody(),
  familyRate(),
  communeMove(),
];
