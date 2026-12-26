// The one entry point: computeReturn(input) gives the lines of the Jura return by code and person, the
// totals and the cantonal, communal and (on request) church tax, and the federal tax the tax office
// derives from the return (./ifd.ts), each line explained with its sources. First stage here
// (household figures to the lines of the return, every cap, threshold and taper of the Jura
// documents, in the order of the guide's codes, with the limits each applied for the final check),
// second stage in ./assess.ts (lines to taxes). The same two stages, with the same names, as the
// other cantons' packages.
import {
  answered,
  chf,
  donationDeduction,
  mealsDeduction,
  medicalDeduction,
  pillar3a as federalPillar3a,
  roundFranc,
  shareFranc,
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
import {
  assess,
  communeOf,
  communeRef,
  JuInputError,
  subtotals,
  type ChurchRate,
} from './assess.js';
import { JU_BUSINESS, JU_BUSINESS_WEALTH } from './business.js';
import { catholicRate, communesFor } from './communes.js';
import { ESTIMATE_TEXT, NOTE } from './explain.js';
import { JU_HOME } from './home.js';
import { federalLines, federalReturn, type FederalCosts, type FederalInsurance } from './ifd.js';
import {
  alternatingCustody,
  childrenAtCharge,
  communeMove,
  familyScale,
  sharedCustody,
} from './law.js';
import { juParamsFor, type JuYearParams } from './params.js';
import {
  DETAIL_RUBRICS,
  RUBRICS,
  WEALTH_RUBRICS,
  type DetailCode,
  type RubricCode,
  type WealthCode,
} from './rubrics.js';
import {
  carCost,
  carKm,
  carRate,
  generalCosts,
  insuranceMaximum,
  pensionerDeduction,
  pensionerIncome,
  prorated,
  sideJobFlat,
} from './rules.js';
import type {
  ChildInput,
  EmploymentInput,
  JuEngineInput,
  JuTaxResult,
  Item,
  ItemPerson,
  Line,
  PersonInput,
  Text,
} from './types.js';
import { JU_PART_YEAR, juPeriodParams } from './part-year.js';

const NB = '\u00a0';
/** 10000 -> "10’000", the Swiss way. */
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
/** Centimes per km as francs: 70 -> "0.70". */
const perKm = (c: number) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;

/** The lines whose federal amount is the cantonal one: a limit applied on them applies to both. */
const BOTH_TAXES = new Set<string>(['515', '520', '530']);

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

/** A part of a line of the return, typed on its own (5250 to 5259, 570 and 575). */
function detail(code: DetailCode, tr: Trace, amount: number): Item {
  const r = DETAIL_RUBRICS[code];
  const line = new Trace().with(tr).src(r.source);
  return { code, person: 'household', ...line.line(amount, r.label, given(Math.abs(amount))) };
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

/** Travel to work, as the actual costs count it, and how it was found (no final full stop). */
function travel(
  P: JuYearParams,
  p: PersonInput,
  main: readonly EmploymentInput[],
  tr: Trace,
  notes: Notes,
  part: boolean,
): { cost: number; how: Text; car?: boolean } {
  const A = P.amounts;
  const mode = p.commuteMode;
  if (mode) tr.with(answered(mode.facts, mode.status));
  const none = (how: Text) => ({ cost: 0, how });
  if (main.length && main.every((e) => e.freeTransport)) {
    notes.add(notes.assumptions, NOTE.freeTransport);
    return none(
      t(
        'travel: transport provided',
        `déplacements${NB}: fourni par l’employeur`,
        'Arbeitsweg: Transport wird gestellt',
        'tragitto: trasporto fornito',
      ),
    );
  }
  if (mode?.by === 'home' || mode?.by === 'walk') {
    return none(
      t('travel: none', `déplacements${NB}: aucun`, 'Arbeitsweg: keiner', 'tragitto: nessuno'),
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
          `déplacements${NB}: non compté`,
          'Arbeitsweg: nicht gezählt',
          'tragitto: non conteggiato',
        ),
      );
    }
    if (mode.days > yearDays && !part) notes.add(notes.assumptions, NOTE.daysCapped);
    const days = Math.min(mode.days, yearDays);
    if (mode.by === 'car') {
      const bands = tr.p(A.carPerKm);
      const km = carKm(mode.kmOneWay, days);
      const rate = carRate(km, bands);
      const cost = carCost(mode.kmOneWay, days, bands);
      return {
        cost,
        car: true,
        how: t(
          `travel ${chf(cost)} (car, no usable public transport: ${mode.kmOneWay} km x 2 x ${days} days = ${thousands(km)} km x CHF ${perKm(rate)})`,
          `déplacements ${chf(cost)} (voiture, sans transports publics utilisables${NB}: ${mode.kmOneWay} km x 2 x ${days} jours = ${thousands(km)} km x CHF ${perKm(rate)})`,
          `Fahrtkosten ${chf(cost)} (Auto, keine zumutbaren öffentlichen Verkehrsmittel: ${mode.kmOneWay} km x 2 x ${days} Tage = ${thousands(km)} km x CHF ${perKm(rate)})`,
          `tragitto ${chf(cost)} (auto, senza mezzi pubblici utilizzabili: ${mode.kmOneWay} km x 2 x ${days} giorni = ${thousands(km)} km x CHF ${perKm(rate)})`,
        ),
      };
    }
    const rate = tr.p(A.motorbikePerKm);
    const cost = roundFranc(mode.kmOneWay * 2 * days * rate);
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (motorbike, no usable public transport: ${mode.kmOneWay} km x 2 x ${days} days x CHF ${perKm(rate)})`,
        `déplacements ${chf(cost)} (motocycle, sans transports publics utilisables${NB}: ${mode.kmOneWay} km x 2 x ${days} jours x CHF ${perKm(rate)})`,
        `Fahrtkosten ${chf(cost)} (Motorrad, keine zumutbaren öffentlichen Verkehrsmittel: ${mode.kmOneWay} km x 2 x ${days} Tage x CHF ${perKm(rate)})`,
        `tragitto ${chf(cost)} (motocicletta, senza mezzi pubblici utilizzabili: ${mode.kmOneWay} km x 2 x ${days} giorni x CHF ${perKm(rate)})`,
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
        `déplacements ${chf(cost)} (vélo, cyclomoteur ou motocycle à plaque jaune${NB}: ${chf(year)}${part ? '' : ' par an'}${cost !== year ? `, ${mode.days} jours sur ${yearDays}` : ''})`,
        `Arbeitsweg ${chf(cost)} (Velo, Mofa oder Motorrad mit gelbem Kontrollschild: ${chf(year)}${part ? '' : ' pro Jahr'}${cost !== year ? `, ${mode.days} von ${yearDays} Tagen` : ''})`,
        `tragitto ${chf(cost)} (bicicletta, ciclomotore o moto con targa gialla: ${chf(year)}${part ? '' : ' all’anno'}${cost !== year ? `, ${mode.days} giorni su ${yearDays}` : ''})`,
      ),
    };
  }
  // Public transport: what it cost; a car or a motorbike when public transport could be used: what
  // public transport would have cost (ju-na-ordonnance-frais-professionnels art. 7, p. 2 and 3).
  if (!mode && !p.commuteCost)
    return none(
      t(
        'travel: nothing given',
        `déplacements${NB}: rien d’indiqué`,
        'Arbeitsweg: nichts angegeben',
        'tragitto: nessuna indicazione',
      ),
    );
  if (!p.commuteCost) {
    notes.add(notes.notCounted, vehicle ? NOTE.drivingDetails : NOTE.transitDetails);
    return none(
      t(
        'travel: not counted',
        `déplacements${NB}: non compté`,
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
          `déplacements ${chf(cost)} (ce qu’auraient coûté les transports publics)`,
          `Arbeitsweg ${chf(cost)} (was die öffentlichen Verkehrsmittel gekostet hätten)`,
          `tragitto ${chf(cost)} (quanto sarebbero costati i mezzi pubblici)`,
        )
      : t(
          `travel ${chf(cost)} (public transport, what it cost)`,
          `déplacements ${chf(cost)} (transports publics, frais effectifs)`,
          `Arbeitsweg ${chf(cost)} (öffentlicher Verkehr, was er gekostet hat)`,
          `tragitto ${chf(cost)} (mezzi pubblici, quanto sono costati)`,
        ),
  };
}

interface PersonFigures {
  id: 'p1' | 'p2';
  /** Net salaries and the business's result before its losses of earlier years. */
  earned: number;
  /** Earns, or runs a business, also in a year of loss (childcare). */
  works: boolean;
  business?: BusinessFigures;
  /** Its pillar 3a for the federal tax, whose own losses of earlier years move its limit. */
  federal3a?: Item;
  /** What the federal tax takes of the professional costs (./ifd.ts). */
  federalCosts?: FederalCosts;
  /** Professional costs, buy-ins and pillar 3a: what 505 takes off the earned income. */
  costs: number;
  /** Pays into a pension fund or pillar 3a (code 525). */
  contributing: boolean;
  /** Receives AVS or AI pensions (code 200). */
  avs: boolean;
}

function personItems(
  P: JuYearParams,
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
  // Self-employment (140 to 190; ./business.ts).
  const business = businessOf(JU_BUSINESS, p, P.taxYear);
  // Box 10.2, the buy-ins taken from the salary, is added back on 100 and deducted on 515.
  const salaryHow = (s: Salary) => {
    const buyIn = s.base - s.net;
    return t(
      `Gross salary less social and pension fund contributions (salary certificate box 11${buyIn ? `, with the buy-ins of box 10.2, ${chf(buyIn)}, which are deducted on 515` : ''}): ${chf(s.base)}.`,
      `Salaire brut moins cotisations sociales et de prévoyance (certificat de salaire, chiffre 11${buyIn ? `, plus les rachats du chiffre 10.2, ${chf(buyIn)}, déduits au 515` : ''})${NB}: ${chf(s.base)}.`,
      `Bruttolohn minus Sozial- und Pensionskassenbeiträge (Lohnausweis Ziffer 11${buyIn ? `, plus die Einkäufe aus Ziffer 10.2, ${chf(buyIn)}, die bei 515 abgezogen werden` : ''}): ${chf(s.base)}.`,
      `Salario lordo meno contributi sociali e di cassa pensione (certificato di salario, cifra 11${buyIn ? `, più i riscatti della cifra 10.2, ${chf(buyIn)}, dedotti al 515` : ''}): ${chf(s.base)}.`,
    );
  };
  if (main.length) {
    items.push(item('100', p.id, mainSalary.tr, mainSalary.base, salaryHow(mainSalary)));
  }
  if (side.length) {
    items.push(item('110', p.id, sideSalary.tr, sideSalary.base, salaryHow(sideSalary)));
  }

  // Professional costs (500, form 7): the flat share of the salaries, or the actual costs, whichever
  // is higher (LI art. 24 let. a; guide p. 54). The federal tax takes the actual ones (./ifd.ts).
  const salaries = mainSalary.base + sideSalary.base;
  let costs = 0;
  let federalCosts: FederalCosts | undefined;
  if (salaries > 0) {
    const tr = new Trace().with(mainSalary.tr, sideSalary.tr);
    const parts: { amount: number; how: Text }[] = [];
    let car = false;
    let meals: FederalCosts['meals'];
    let sideFlat: FederalCosts['side'];
    if (main.length && mainSalary.base > 0) {
      const tv = travel(P, p, main, tr, notes, part);
      if (tv.cost > 0) {
        parts.push({ amount: tv.cost, how: tv.how });
        car = tv.car === true;
      }
      if (p.commuteMode?.by === 'home') notes.add(notes.assumptions, NOTE.workFromHome);
      else if ((p.mealDays ?? 0) > 0) {
        const m = A.meals.value;
        const canteen = main.some((e) => e.canteen);
        const days = p.mealDays ?? 0;
        const amount = mealsDeduction(days, canteen, m);
        const [perDay, perYear] = canteen ? [m.halfPerDay, m.halfPerYear] : [m.perDay, m.perYear];
        if (amount > 0) {
          const how = t(
            `lunch ${days} days x ${chf(perDay)}${canteen ? ' (half: canteen or meal vouchers, box G)' : ''}, at most ${chf(perYear)}${aYear.en}: ${chf(amount)}`,
            `repas ${days} jours x ${chf(perDay)}${canteen ? ` (moitié${NB}: cantine ou bons de repas, case G)` : ''}, au plus ${chf(perYear)}${aYear.fr}${NB}: ${chf(amount)}`,
            `Mittagessen ${days} Tage x ${chf(perDay)}${canteen ? ' (die Hälfte: Kantine oder Lunch-Checks, Feld G)' : ''}, höchstens ${chf(perYear)}${aYear.de}: ${chf(amount)}`,
            `pranzi ${days} giorni x ${chf(perDay)}${canteen ? ' (la metà: mensa o buoni pasto, casella G)' : ''}, al massimo ${chf(perYear)}${aYear.it}: ${chf(amount)}`,
          );
          const one = answered(p.mealFacts);
          one.p(A.meals);
          tr.with(one);
          parts.push({ amount, how });
          meals = { amount, trace: one, how, given: days * perDay, limit: perYear };
        }
      }
      const extras = p.otherProfessionalCosts ? total(tr, [p.otherProfessionalCosts]) : 0;
      if (extras) {
        parts.push({
          amount: extras,
          how: t(
            `union dues, professional books and the like ${chf(extras)}`,
            `cotisations syndicales, ouvrages professionnels et autres frais ${chf(extras)}`,
            `Gewerkschaftsbeiträge, Fachbücher und Ähnliches ${chf(extras)}`,
            `quote sindacali, libri professionali e simili ${chf(extras)}`,
          ),
        });
      }
    }
    if (side.length && sideSalary.base > 0) {
      const sp = A.sideJobFlat.value;
      const amount = sideJobFlat(sideSalary.base, sp);
      const one = new Trace().with(sideSalary.tr);
      one.p(A.sideJobFlat);
      tr.with(one);
      const how = t(
        `side job 20 % of ${chf(sideSalary.base)}, at least ${chf(sp.min)} but never more than that salary, at most ${chf(sp.max)}: ${chf(amount)}`,
        `activité accessoire 20${NB}% de ${chf(sideSalary.base)}, au moins ${chf(sp.min)} mais jamais plus que ce salaire, au plus ${chf(sp.max)}${NB}: ${chf(amount)}`,
        `Nebenerwerb 20 % von ${chf(sideSalary.base)}, mindestens ${chf(sp.min)}, aber nie mehr als dieser Lohn, höchstens ${chf(sp.max)}: ${chf(amount)}`,
        `attività accessoria 20 % di ${chf(sideSalary.base)}, almeno ${chf(sp.min)} ma mai più di quel salario, al massimo ${chf(sp.max)}: ${chf(amount)}`,
      );
      parts.push({ amount, how });
      sideFlat = { amount, trace: one, how };
    }
    federalCosts = {
      salaries,
      ...(main.length && mainSalary.base > 0
        ? { main: { net: mainSalary.base, trace: mainSalary.tr } }
        : {}),
      ...(meals ? { meals } : {}),
      ...(sideFlat ? { side: sideFlat } : {}),
    };

    const flatP = tr.p(A.professionalFlat);
    const flat = Math.min(shareFranc(salaries, flatP.rateBp), flatP.max);
    // The general costs of a full-time job, in proportion to the work rate: without it, the flat
    // amount is certain only when even the whole of them would leave the actual costs below it.
    const known = parts.reduce((sum, x) => sum + x.amount, 0);
    if (main.length && mainSalary.base > 0) {
      const year = tr.p(A.generalCosts);
      if (p.workRate !== undefined) {
        const amount = generalCosts(year, p.workRate);
        parts.push({
          amount,
          how: t(
            `general costs ${chf(year)} x ${p.workRate} % work rate = ${chf(amount)}`,
            `dépenses professionnelles générales ${chf(year)} x ${p.workRate}${NB}% de taux d’occupation = ${chf(amount)}`,
            `allgemeine Berufskosten ${chf(year)} x ${p.workRate} % Beschäftigungsgrad = ${chf(amount)}`,
            `spese professionali generali ${chf(year)} x ${p.workRate} % di grado d’occupazione = ${chf(amount)}`,
          ),
        });
      } else if (known + year > flat) notes.add(notes.unsupported, NOTE.workRate);
    }
    const actual = parts.reduce((sum, x) => sum + x.amount, 0);
    const chosen = Math.max(actual, flat);
    costs = Math.min(chosen, salaries);
    const useFlat = flat >= actual;
    notes.limit(
      'professional.flat',
      A.professionalFlat,
      '500',
      p.id,
      actual,
      flat,
      chosen,
      'choice',
    );
    const sum = (l: 'en' | 'fr' | 'de' | 'it') =>
      parts.length ? `${parts.map((x) => x.how[l]).join(' + ')} = ${chf(actual)}` : chf(0);
    const flatText = (l: 'en' | 'fr' | 'de' | 'it') =>
      ({
        en: `the flat 20 % of the net salaries ${chf(salaries)}, at most ${chf(flatP.max)} (${chf(flat)})`,
        fr: `la déduction forfaitaire de 20${NB}% des salaires nets ${chf(salaries)}, au plus ${chf(flatP.max)} (${chf(flat)})`,
        de: `die Pauschale von 20 % der Nettolöhne ${chf(salaries)}, höchstens ${chf(flatP.max)} (${chf(flat)})`,
        it: `la deduzione forfettaria del 20 % dei salari netti ${chf(salaries)}, al massimo ${chf(flatP.max)} (${chf(flat)})`,
      })[l];
    const capped = costs < chosen;
    const how = useFlat
      ? t(
          `${upper(flatText('en'))}, higher than the actual costs (${sum('en')}): ${chf(costs)}.`,
          `${upper(flatText('fr'))}, plus élevée que les frais effectifs (${sum('fr')})${NB}: ${chf(costs)}.`,
          `${upper(flatText('de'))}, höher als die tatsächlichen Kosten (${sum('de')}): ${chf(costs)}.`,
          `${upper(flatText('it'))}, più alta delle spese effettive (${sum('it')}): ${chf(costs)}.`,
        )
      : t(
          `Actual costs: ${sum('en')}, higher than ${flatText('en')}${capped ? '; never more than the salaries' : ''}: ${chf(costs)}.`,
          `Frais effectifs${NB}: ${sum('fr')}, plus élevés que ${flatText('fr')}${capped ? `${NB}; jamais plus que les salaires` : ''}${NB}: ${chf(costs)}.`,
          `Tatsächliche Kosten: ${sum('de')}, höher als ${flatText('de')}${capped ? '; nie mehr als die Löhne' : ''}: ${chf(costs)}.`,
          `Spese effettive: ${sum('it')}, più alte di ${flatText('it')}${capped ? '; mai più dei salari' : ''}: ${chf(costs)}.`,
        );
    notes.add(notes.assumptions, useFlat ? NOTE.flatChosen : NOTE.actualCosts);
    if (!useFlat && !part) notes.add(notes.assumptions, NOTE.fullYear);
    if (car) notes.add(notes.unverified, NOTE.carRate);
    if (costs > 0) items.push(item('500', p.id, tr, -costs, how));
  }

  // Allowances, pensions and alimony of the person.
  const own = (code: RubricCode, amount: Amount | undefined, note?: Text) => {
    if (!amount) return 0;
    const tr = new Trace();
    const value = total(tr, [amount]);
    if (value <= 0) return 0;
    if (note) notes.add(notes.assumptions, note);
    items.push(item(code, p.id, tr, value, given(value)));
    return value;
  };
  const avs = own('200', p.pensionAvs) > 0;
  own('220', p.pensionOccupational, NOTE.pensions);
  own('230', p.unemploymentBenefits);
  // 240 takes the other pensions and the daily allowances that are on no salary certificate.
  if (p.pensionOther || p.replacementIncome) {
    const tr = new Trace();
    const value = total(tr, [p.pensionOther, p.replacementIncome]);
    if (value > 0) {
      if (p.pensionOther) notes.add(notes.assumptions, NOTE.pensions);
      items.push(item('240', p.id, tr, value, given(value)));
    }
  }
  own('250', p.alimonyReceived);

  // Pillar 3a (520): the federal limits, as the guide prints them (p. 30).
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
      notes.limit('pillar3a', l.param, '520', p.id, l.given, l.limit, l.counted, l.kind, tax);
    }
  };
  limits3a(r3a, own3a ? 'icc' : undefined);
  if (own3a) limits3a(ifd3a, 'ifd');
  // The line even when nothing is deducted (no earned income): the payment given still needs the
  // user's OK, as on the other cantons' forms.
  if (r3a.deduction) {
    items.push(
      item('520', p.id, r3a.deduction.trace, r3a.deduction.amount || 0, r3a.deduction.how),
    );
  }
  const d3a = ifd3a?.deduction;
  const federal3a = d3a && item('520', p.id, d3a.trace, d3a.amount || 0, d3a.how);

  // Pension fund buy-ins (515): paid directly, and those taken from the salary (box 10.2).
  const fromSalary = mainSalary.base - mainSalary.net + (sideSalary.base - sideSalary.net);
  let buyIns = 0;
  if (p.pensionBuyIn || fromSalary > 0) {
    const tr = new Trace();
    if (fromSalary > 0) tr.with(mainSalary.tr, sideSalary.tr);
    const direct = total(tr, [p.pensionBuyIn]);
    buyIns = direct + fromSalary;
    if (buyIns > 0) {
      items.push(
        item(
          '515',
          p.id,
          tr,
          -buyIns,
          fromSalary > 0
            ? t(
                `Taken from the salary (box 10.2) ${chf(fromSalary)}${direct ? `, paid directly ${chf(direct)}` : ''}: ${chf(buyIns)}.`,
                `Retenus sur le salaire (chiffre 10.2) ${chf(fromSalary)}${direct ? `, versés directement ${chf(direct)}` : ''}${NB}: ${chf(buyIns)}.`,
                `Vom Lohn abgezogen (Ziffer 10.2) ${chf(fromSalary)}${direct ? `, direkt bezahlt ${chf(direct)}` : ''}: ${chf(buyIns)}.`,
                `Trattenuti dal salario (cifra 10.2) ${chf(fromSalary)}${direct ? `, versati direttamente ${chf(direct)}` : ''}: ${chf(buyIns)}.`,
              )
            : given(buyIns),
        ),
      );
    }
  }

  // Professional training (549).
  if (p.trainingCosts) {
    const tr = new Trace();
    const paid = total(tr, [p.trainingCosts]);
    const cap = tr.p(A.training);
    const ded = Math.min(paid, cap);
    notes.limit('training', A.training, '549', p.id, paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '549',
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

  const earned = salaries + (business?.earned ?? 0);
  const paid3a = r3a.deduction ? -r3a.deduction.amount : 0;
  return {
    id: p.id,
    earned,
    works: earned > 0 || business !== undefined,
    costs: costs + buyIns + paid3a,
    contributing: hasPensionFund || buyIns > 0 || paid3a > 0,
    avs,
    ...(business ? { business } : {}),
    ...(federal3a ? { federal3a } : {}),
    ...(federalCosts ? { federalCosts } : {}),
  };
}

/** "the flat ..." -> "The flat ...": a sentence that starts with a part of another. */
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A child at your charge, as the deductions read it. */
interface CountedChild {
  /** Their place in the input's children, from 0. */
  index: number;
  /** Joint authority and no child support: half of each deduction (guide p. 11 and 12). */
  half: boolean;
  livesWithYou: boolean;
  young: boolean;
  under14?: boolean;
  childcare?: Amount;
}

interface Family {
  /** The cantonal scale of a married couple, or of a parent alone with their children. */
  family: boolean;
  /** The federal parental scale, for a parent who shares custody without child support. */
  parentalScale?: boolean;
  /** Keeps house alone with children at their charge (610). */
  aloneWithChildren: boolean;
  counted: CountedChild[];
  sources: string[];
}

/**
 * Who counts the children, and the scale: the family one for a married couple, and for a parent who
 * keeps house alone with children at their charge (LI art. 35 al. 1; guide p. 10 to 13).
 */
function familyOf(input: JuEngineInput, couple: boolean, notes: Notes): Family {
  const counted: CountedChild[] = [];
  const sources = [childrenAtCharge().source];
  for (const [index, ch] of (input.children ?? []).entries()) {
    if (ch.age === 'adult') {
      notes.add(notes.unsupported, NOTE.adultChild);
      continue;
    }
    const child: CountedChild = {
      index,
      half: false,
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
    } else if (input.childSupport === 'pays') {
      notes.add(notes.assumptions, NOTE.childSupportPaid);
      if (ch.childcare) notes.add(notes.notCounted, NOTE.childcarePays);
    } else if (input.childSupport === 'none') {
      counted.push({ ...child, half: true });
      notes.add(notes.assumptions, NOTE.sharedHalves);
    } else notes.add(notes.unsupported, NOTE.childSupport);
  }
  if (!couple && counted.length) notes.add(notes.assumptions, NOTE.childrenAtCharge);
  const alone = !couple && input.aloneWithChildren !== false;
  const withYou = counted.filter((c) => c.livesWithYou);
  if (!couple && withYou.length) {
    notes.add(notes.assumptions, alone ? NOTE.alone : NOTE.withPartner);
  }
  const full = withYou.some((c) => !c.half);
  const halves = withYou.length > 0 && !full;
  // Only halves: one of the two parents has the family scale, and the federal parental one.
  if (halves) {
    sources.push(alternatingCustody().source);
    if (input.familyScaleParent === undefined) notes.add(notes.unsupported, NOTE.familyScale);
    notes.add(notes.unverified, alone ? NOTE.parentalScale : NOTE.oneHousehold);
  }
  const family = couple || (alone && (full || (halves && input.familyScaleParent === true)));
  if (family) sources.push(familyScale().source);
  return {
    family,
    ...(halves && input.familyScaleParent !== undefined
      ? { parentalScale: input.familyScaleParent }
      : {}),
    aloneWithChildren: alone && withYou.length > 0,
    counted,
    sources: [...new Set(sources)],
  };
}

/** The church tax's rate, when asked for; undefined when not asked for or nobody is a member. */
function churchOf(
  input: JuEngineInput,
  couple: boolean,
  notes: Notes,
): ChurchRate | null | undefined {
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
  const rate =
    first === 'reformed'
      ? communesFor(input.taxYear).value.reformed
      : catholicRate(communeOf(input.taxYear, input.commune), church.parish);
  if (rate === 'part') {
    notes.add(notes.unsupported, NOTE.parish);
    return undefined;
  }
  return { church: first, rate };
}

/**
 * The return of a household: a full year's, or with `run` a part year's own period (./part-year.ts),
 * its yearly amounts reduced and its tax at the rate of the year already computed.
 */
export function computeReturn(input: JuEngineInput, run?: PartYearRun<JuTaxResult>): JuTaxResult {
  const P = run ? juPeriodParams(juParamsFor(input.taxYear), run.py) : juParamsFor(input.taxYear);
  const A = P.amounts;
  // An unknown commune fails first.
  const ref = communeRef(input.taxYear, input.commune);
  const notes = new Notes();
  const couple = input.civilStatus === 'married';
  const people = [...input.people].sort((a, b) => a.id.localeCompare(b.id));
  if (!people.some((p) => p.id === 'p1')) throw new JuInputError('people must include p1');
  if (!couple && people.some((p) => p.id === 'p2')) {
    throw new JuInputError('p2 is the spouse: only for a married couple');
  }
  if (new Set(people.map((p) => p.id)).size !== people.length) {
    throw new JuInputError('each person once');
  }
  const hh = input.household ?? {};
  if (!run) notes.add(notes.assumptions, NOTE.commune);
  if (input.movable?.length) notes.add(notes.assumptions, NOTE.listedSecurities);
  notes.add(notes.notCounted, NOTE.dependents);

  const ownChildren = withHouseholdChildcare(input, A, couple, notes);
  const fam = familyOf({ ...input, children: ownChildren }, couple, notes);
  const church = churchOf(input, couple, notes);
  const early = (): JuTaxResult => ({
    canton: 'JU',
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
  // church): the result says that first.
  if (notes.unsupported.length) return early();

  const items: Item[] = [];
  /** The parts of 525 and 580 that are typed on their own. */
  const details: Item[] = [];
  const figures = people.map((p) => personItems(P, p, items, notes, Boolean(run)));
  // One spouse better off with the flat amount, the other with the actual costs: said in one
  // sentence, since each of the two notes says "you".
  const [flat, actual] = [NOTE.flatChosen, NOTE.actualCosts].map((n) =>
    notes.assumptions.indexOf(n),
  ) as [number, number];
  if (flat >= 0 && actual >= 0) {
    notes.assumptions[Math.min(flat, actual)] = NOTE.costsDiffer;
    notes.assumptions.splice(Math.max(flat, actual), 1);
  }
  const children = fam.counted;
  const halves = children.filter((c) => c.half).length;
  const wholes = children.length - halves;

  // Self-employment (./business.ts): its lines in both taxes.
  const own = businessLines(
    figures.map((f) => f.business),
    JU_BUSINESS,
    item,
  );
  items.push(...own.icc);

  // Both spouses work (505): at most the lower income after its costs and its pension payments,
  // nothing when that activity makes a loss (guide p. 29).
  if (couple && figures.length === 2 && figures.every((f) => f.earned > 0)) {
    const tr = new Trace();
    const amount = tr.p(A.twoEarner);
    const lowerLeft = Math.min(...figures.map((f) => f.earned - f.costs));
    const ded = Math.max(0, Math.min(amount, lowerLeft));
    if (ded > 0) {
      items.push(
        item(
          '505',
          'household',
          tr,
          -ded,
          t(
            `${chf(amount)}, at most the lower of your two incomes after its costs, pension fund and pillar 3a payments (${chf(lowerLeft)}): ${chf(ded)}.`,
            `${chf(amount)}, au plus le moins élevé de vos deux revenus après ses frais et ses versements au 2e pilier et au pilier 3a (${chf(lowerLeft)})${NB}: ${chf(ded)}.`,
            `${chf(amount)}, höchstens das tiefere eurer beiden Einkommen nach seinen Kosten und den Einzahlungen in Pensionskasse und Säule 3a (${chf(lowerLeft)}): ${chf(ded)}.`,
            `${chf(amount)}, al massimo il più basso dei vostri due redditi dopo le sue spese e i versamenti alla cassa pensione e al pilastro 3a (${chf(lowerLeft)}): ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Accounts and securities (340, form 5A): their income, less the costs of keeping them.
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
  {
    const tr = new Trace().with(incomeTr);
    const stated = total(tr, [hh.bankFees]);
    const fees = Math.min(stated, movableIncome);
    if (stated > fees) notes.add(notes.notCounted, NOTE.bankFeesAbove);
    if (movableIncome > 0) {
      items.push(
        item(
          '340',
          'household',
          fees ? tr : incomeTr,
          movableIncome - fees,
          fees
            ? t(
                `Gross income of the accounts and securities ${chf(movableIncome)}, less the costs of keeping them ${chf(fees)}: ${chf(movableIncome - fees)}.`,
                `Rendement brut des titres et autres placements ${chf(movableIncome)}, moins les frais de gérance ${chf(fees)}${NB}: ${chf(movableIncome - fees)}.`,
                `Bruttoertrag der Konten und Wertschriften ${chf(movableIncome)}, minus die Verwahrungskosten ${chf(fees)}: ${chf(movableIncome - fees)}.`,
                `Reddito lordo di conti e titoli ${chf(movableIncome)}, meno le spese di gestione ${chf(fees)}: ${chf(movableIncome - fees)}.`,
              )
            : t(
                `Gross income of the accounts and securities: ${chf(movableIncome)}.`,
                `Rendement brut des titres et autres placements de capitaux${NB}: ${chf(movableIncome)}.`,
                `Bruttoertrag der Konten und Wertschriften: ${chf(movableIncome)}.`,
                `Reddito lordo di conti e titoli: ${chf(movableIncome)}.`,
              ),
        ),
      );
    }
  }
  const householdGiven = (
    code: RubricCode,
    amounts: readonly (Amount | undefined)[],
    sign: 1 | -1,
  ) => {
    if (!amounts.some(Boolean)) return;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value > 0) items.push(item(code, 'household', tr, sign * value, given(value)));
  };
  householdGiven('260', [hh.childSupportReceived], 1);
  householdGiven('400', [hh.otherIncome], 1);

  // Insurance premiums and interest on savings (525): together, at most the household's maximum.
  let insured: FederalInsurance | undefined;
  {
    const tr = new Trace();
    const premiums = total(tr, [hh.healthPremiums, hh.accidentPremiums]);
    const subsidy = total(tr, [hh.healthSubsidy]);
    const life = total(tr, [hh.lifeInsurancePremiums]);
    const stated = total(tr, [hh.savingsInterest]);
    // The interest is part of the income on 340: never more of it than that.
    const interest = Math.min(stated, movableIncome);
    if (stated > interest) notes.add(notes.notCounted, NOTE.savingsAbove);
    const paid = Math.max(0, premiums - subsidy) + life + interest;
    insured = { premiums, subsidy, other: life + interest, trace: new Trace().with(tr) };
    if (paid > 0) {
      const off = Math.min(premiums, subsidy);
      if (premiums) details.push(detail('5250', tr, premiums));
      if (off) details.push(detail('5252', tr, -off));
      if (life) details.push(detail('5254', tr, life));
      if (interest) details.push(detail('5256', tr, interest));
      details.push(detail('5259', tr, paid));
      const p = tr.p(A.insurance);
      if (halves) tr.src(sharedCustody().source);
      const count = (young: boolean) =>
        children.filter((c) => c.young === young).reduce((s, c) => s + (c.half ? 0.5 : 1), 0);
      const notContributing = figures.filter((f) => !f.contributing).length;
      const cap = insuranceMaximum(p, {
        married: couple,
        notContributing,
        children: count(false),
        young: count(true),
      });
      const ded = Math.min(paid, cap);
      notes.limit('insurance', A.insurance, '525', 'household', paid, cap, ded);
      if (paid < cap && !life && !stated) notes.add(notes.notCounted, NOTE.insuranceBelow);
      const less = subsidy
        ? t(
            ` less the subsidy ${chf(Math.min(premiums, subsidy))}`,
            ` moins la réduction des primes ${chf(Math.min(premiums, subsidy))}`,
            ` minus Prämienverbilligung ${chf(Math.min(premiums, subsidy))}`,
            ` meno la riduzione dei premi ${chf(Math.min(premiums, subsidy))}`,
          )
        : t('', '', '', '');
      items.push(
        item(
          '525',
          'household',
          tr,
          -ded,
          t(
            `Health premiums ${chf(premiums)}${less.en}, life insurance ${chf(life)}, interest on savings ${chf(interest)}: ${chf(paid)}; at most ${chf(cap)} for your household: ${chf(ded)}.`,
            `Primes d’assurance-maladie ${chf(premiums)}${less.fr}, assurances sur la vie ${chf(life)}, intérêts de capitaux d’épargne ${chf(interest)}${NB}: ${chf(paid)}${NB}; au plus ${chf(cap)} pour votre ménage${NB}: ${chf(ded)}.`,
            `Krankenkassenprämien ${chf(premiums)}${less.de}, Lebensversicherung ${chf(life)}, Sparzinsen ${chf(interest)}: ${chf(paid)}; höchstens ${chf(cap)} für deinen Haushalt: ${chf(ded)}.`,
            `Premi di cassa malati ${chf(premiums)}${less.it}, assicurazione sulla vita ${chf(life)}, interessi di risparmio ${chf(interest)}: ${chf(paid)}; al massimo ${chf(cap)} per la tua economia domestica: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // The home its owners live in (./home.ts): its rental value less its upkeep, on 300, or on 310 when
  // the upkeep is higher (form 4). The same in both taxes, so the federal tax takes it (./ifd.ts).
  const home = input.home ? ownHome(JU_HOME, input.home, input.taxYear, input.commune) : undefined;
  if (home) {
    const { rental, upkeep } = home.icc;
    const lines = [rental, upkeep].filter((l): l is Line => l !== undefined);
    if (lines.length) {
      const net = lines.reduce((s, l) => s + l.amount, 0);
      const tr = new Trace().from(...lines).src(...lines.flatMap((l) => l.sources));
      const words = (l: keyof Text) => lines.map((x) => x.how[l]).join(' ');
      items.push(
        item(
          net < 0 ? '310' : '300',
          'household',
          tr,
          net,
          t(
            `${words('en')} Rental value less upkeep: ${chf(net)}.`,
            `${words('fr')} Valeur locative moins les frais${NB}: ${chf(net)}.`,
            `${words('de')} Eigenmietwert minus Unterhalt: ${chf(net)}.`,
            `${words('it')} Valore locativo meno le spese: ${chf(net)}.`,
          ),
        ),
      );
      notes.limits.push(
        ...homeLimits(home, 'icc', net < 0 ? '310' : '300').map((l) => ({
          ...l,
          tax: 'both' as const,
        })),
      );
    }
  }

  // Private debt interest (530): up to the gross income from wealth, the rental value included,
  // plus a fixed amount.
  if (hh.debtInterest) {
    const tr = new Trace().with(incomeTr);
    const paid = total(tr, [hh.debtInterest]);
    const extra = tr.p(A.debtInterestExtra);
    tr.from(home?.icc.rental);
    const cap = movableIncome + (home?.gross.icc ?? 0) + extra;
    const ded = Math.min(paid, cap);
    notes.limit('debt_interest', A.debtInterestExtra, '530', 'household', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '530',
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
  householdGiven('540', [hh.alimonyPaid], -1);
  householdGiven('545', [hh.childSupportPaid], -1);

  // Childcare (555): per child under 14; married, both must work; half the maximum for each of two
  // parents who share the authority without child support (guide p. 11, 12 and 33).
  const withCare = children.filter((c) => c.childcare);
  if (withCare.length) {
    const working = couple
      ? figures.length === 2 && figures.every((f) => f.works)
      : figures.some((f) => f.works);
    if (!working) notes.add(notes.notCounted, NOTE.childcareWork);
    else {
      if (!couple && input.aloneWithChildren === false) {
        notes.add(notes.assumptions, NOTE.childcareTwoAdults);
      }
      const tr = new Trace();
      const max = tr.p(A.childcare);
      let ded = 0;
      const parts: string[] = [];
      for (const ch of withCare) {
        if (ch.under14 === false || !ch.livesWithYou) {
          notes.add(notes.notCounted, NOTE.childcareNotCounted);
          continue;
        }
        if (ch.under14 === undefined) notes.add(notes.assumptions, NOTE.under14);
        if (ch.half) tr.src(sharedCustody().source);
        const cap = ch.half ? roundFranc(max, 2) : max;
        const paid = total(tr, [ch.childcare]);
        const one = Math.min(paid, cap);
        notes.limit('childcare', A.childcare, '555', `child${ch.index + 1}`, paid, cap, one);
        ded += one;
        parts.push(chf(one));
      }
      if (ded > 0) {
        const half = withCare.some((c) => c.half);
        items.push(
          item(
            '555',
            'household',
            tr,
            -ded,
            t(
              `Per child under 14, what was paid, at most ${chf(max)}${half ? ' (half of it with joint authority and no child support)' : ''}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Par enfant de moins de 14 ans, ce qui a été payé, au plus ${chf(max)}${half ? ' (la moitié en cas d’autorité parentale commune sans contribution d’entretien)' : ''}${NB}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Pro Kind unter 14, das Bezahlte, höchstens ${chf(max)}${half ? ' (die Hälfte bei gemeinsamer elterlicher Sorge ohne Kinderunterhalt)' : ''}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Per ogni figlio di meno di 14 anni l’importo pagato, al massimo ${chf(max)}${half ? ' (la metà con autorità parentale comune senza alimenti)' : ''}: ${parts.join(' + ')} = ${chf(ded)}.`,
            ),
          ),
        );
      }
    }
  }

  // Political parties (548): at most one amount.
  if (hh.politicalParty) {
    const tr = new Trace();
    const paid = total(tr, [hh.politicalParty]);
    const max = tr.p(A.party);
    const ded = Math.min(paid, max);
    if (paid > 0) notes.limit('party', A.party, '548', 'household', paid, max, ded);
    if (couple && paid > max) notes.add(notes.unverified, NOTE.partyCouple);
    if (ded > 0) {
      items.push(
        item(
          '548',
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
    const both = items.filter((i) => i.code === '549').reduce((s, i) => s - i.amount, 0);
    if (both > A.training.value) notes.add(notes.unverified, NOTE.trainingCouple);
  }

  // Medical costs (580) and donations (585), on the net income I (560).
  const net = subtotals(items).net;
  if (hh.medicalCosts) {
    const tr = new Trace();
    const costs = total(tr, [hh.medicalCosts]);
    const m = medicalDeduction(costs, net, tr.p(A.medicalThresholdBp));
    if (costs > 0) {
      notes.limit(
        'medical',
        A.medicalThresholdBp,
        '580',
        'household',
        costs,
        m.threshold,
        m.deduction,
        'threshold',
      );
    }
    if (m.deduction > 0) {
      details.push(detail('570', tr, costs), detail('575', tr, -m.threshold));
      items.push(
        item(
          '580',
          'household',
          tr,
          -m.deduction,
          t(
            `${chf(costs)} less 5 % of the net income I ${chf(net)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
            `${chf(costs)} moins 5${NB}% du revenu net I ${chf(net)} (${chf(m.threshold)})${NB}: ${chf(m.deduction)}.`,
            `${chf(costs)} minus 5 % des Nettoeinkommens I ${chf(net)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
            `${chf(costs)} meno 5 % del reddito netto I ${chf(net)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
          ),
        ),
      );
    } else if (costs > 0) notes.add(notes.notCounted, NOTE.medicalBelow);
  }
  if (hh.donations) {
    const tr = new Trace();
    const gifts = total(tr, [hh.donations]);
    const { deduction, cap } = donationDeduction(gifts, net, tr.p(A.donationsBp), 0);
    if (gifts > 0) {
      notes.limit('donations', A.donationsBp, '585', 'household', gifts, cap, deduction);
    }
    if (deduction > 0) {
      items.push(
        item(
          '585',
          'household',
          tr,
          -deduction,
          t(
            `${chf(gifts)}, at most 10 % of the net income I ${chf(net)} (${chf(cap)}): ${chf(deduction)}.`,
            `${chf(gifts)}, au plus 10${NB}% du revenu net I ${chf(net)} (${chf(cap)})${NB}: ${chf(deduction)}.`,
            `${chf(gifts)}, höchstens 10 % des Nettoeinkommens I ${chf(net)} (${chf(cap)}): ${chf(deduction)}.`,
            `${chf(gifts)}, al massimo 10 % del reddito netto I ${chf(net)} (${chf(cap)}): ${chf(deduction)}.`,
          ),
        ),
      );
    }
  }

  // Wealth (700 to 780, 800 and 810), then its deductions (860, 870).
  const wealthItems: Item[] = [];
  if (movableValue > 0) {
    wealthItems.push(
      wealthItem(
        '740',
        valueTr,
        movableValue,
        t(
          `Tax value ${wealthDay(run).en} of the accounts and securities: ${chf(movableValue)}.`,
          `Valeur fiscale ${wealthDay(run).fr} des titres et autres placements de capitaux${NB}: ${chf(movableValue)}.`,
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
  if (home?.value) {
    const { value } = home;
    const tr = new Trace().from(value).src(...value.sources);
    wealthItems.push(wealthItem('700', tr, value.amount, value.how));
  }
  asset('760', [hh.vehicles], 1);
  asset('770', [hh.lifeInsuranceValue], 1);
  asset('780', [hh.cash, hh.otherAssets], 1);
  asset('800', [hh.debts], -1);
  // The assets and the debts of the household's businesses.
  for (const [code, part] of [
    [JU_BUSINESS_WEALTH.assets, addParts(figures.map((f) => f.business?.assets))],
    [JU_BUSINESS_WEALTH.debts, addParts(figures.map((f) => f.business?.debts))],
  ] as const) {
    if (part) wealthItems.push(wealthItem(code, part.trace, part.amount, part.how));
  }
  const sumOf = (list: readonly { amount: number }[]) => list.reduce((s, i) => s + i.amount, 0);
  const netWealth = sumOf(wealthItems);
  if (netWealth > 0) {
    const general = couple ? A.wealth.value.married : A.wealth.value.other;
    const tr = new Trace();
    tr.p(A.wealth);
    wealthItems.push(
      wealthItem(
        '860',
        tr,
        -general,
        couple
          ? t(
              `Married couple: ${chf(general)}.`,
              `Couple marié${NB}: ${chf(general)}.`,
              `Ehepaar: ${chf(general)}.`,
              `Coniugi: ${chf(general)}.`,
            )
          : t(
              `A person taxed alone: ${chf(general)}.`,
              `Contribuable imposé seul${NB}: ${chf(general)}.`,
              `Allein besteuerte Person: ${chf(general)}.`,
              `Persona tassata da sola: ${chf(general)}.`,
            ),
      ),
    );
    if (children.length) {
      const one = new Trace().src(...fam.sources);
      const each = one.p(A.wealth).child;
      const ded = each * wholes + roundFranc(each * halves, 2);
      if (halves && netWealth > general) notes.add(notes.unverified, NOTE.sharedWealth);
      wealthItems.push(wealthItem('870', one, -ded, perChildHow(each, wholes, halves, ded)));
    }
  }
  const taxableWealth = Math.floor(Math.max(0, sumOf(wealthItems)) / 100_000) * 100_000;

  // The personal deductions (600 to 680): the situation at the end of the year (LI art. 34 al. 2).
  if (!couple && !children.length && input.visitingChildren) {
    const tr = new Trace();
    const v = tr.p(A.visitingRights);
    items.push(item('600', 'household', tr, -v, given(v)));
  }
  if (fam.aloneWithChildren && figures.some((f) => f.works)) {
    const tr = new Trace().src(...fam.sources);
    const v = tr.p(A.workingParent);
    items.push(
      item(
        '610',
        'household',
        tr,
        -v,
        t(
          `You work and keep house alone with your children: ${chf(v)}.`,
          `Vous travaillez et tenez seul ménage avec vos enfants${NB}: ${chf(v)}.`,
          `Du arbeitest und führst allein mit den Kindern einen Haushalt: ${chf(v)}.`,
          `Lavori e vivi da solo con i figli: ${chf(v)}.`,
        ),
      ),
    );
  }
  if (children.length) {
    const tr = new Trace().src(...fam.sources);
    const c = tr.p(A.children);
    const each = children.length >= 3 ? c.eachFromThree : c.each;
    const ded = roundFranc(each * wholes + (each * halves) / 2);
    items.push(item('620', 'household', tr, -ded, perChildHow(each, wholes, halves, ded)));
  }
  // The deduction for pensioners (670) falls with the income and the wealth: for part of a year, the
  // full year's in proportion.
  const pensions = figures.filter((f) => f.avs).length;
  if (run) {
    const full = run.year.icc!.items.find((i) => i.code === '670');
    const s = yearShare(full, run.py, JU_PART_YEAR.sources.social);
    if (s) items.push(item('670', 'household', s.trace, s.amount, s.how));
  } else if (pensions === 1 || pensions === 2) {
    const tr = new Trace();
    const p = tr.p(A.pensioner);
    const excess = -sumOf(items.filter((i) => i.code === '180' || i.code === '310'));
    const base = subtotals(items).beforeRounding;
    const decisive = pensionerIncome(p, { income: base, excess, taxableWealth, married: couple });
    const ded = pensionerDeduction(p, decisive, couple, pensions);
    const whole = pensions === 2 ? p.two : p.one;
    const limit = couple ? p.limitMarried : p.limitOther;
    const free = couple ? p.wealthFreeMarried : p.wealthFreeOther;
    const wealthPart = decisive - base - excess;
    if (decisive > limit) {
      notes.limit('pensioner', A.pensioner, '670', 'household', decisive, limit, ded, 'threshold');
    }
    if (ded > 0) {
      const basis = t(
        `Income after the deductions above ${chf(base)}${excess ? `, plus losses ${chf(excess)}` : ''}${wealthPart ? `, plus 3 % of the taxable wealth above ${chf(free)} (${chf(wealthPart)})` : ''}: ${chf(decisive)}`,
        `Revenu après les déductions ci-dessus ${chf(base)}${excess ? `, plus les pertes ${chf(excess)}` : ''}${wealthPart ? `, plus 3${NB}% de la fortune imposable au-delà de ${chf(free)} (${chf(wealthPart)})` : ''}${NB}: ${chf(decisive)}`,
        `Einkommen nach den Abzügen oben ${chf(base)}${excess ? `, plus Verluste ${chf(excess)}` : ''}${wealthPart ? `, plus 3 % des steuerbaren Vermögens über ${chf(free)} (${chf(wealthPart)})` : ''}: ${chf(decisive)}`,
        `Reddito dopo le deduzioni qui sopra ${chf(base)}${excess ? `, più le perdite ${chf(excess)}` : ''}${wealthPart ? `, più il 3 % della sostanza imponibile oltre ${chf(free)} (${chf(wealthPart)})` : ''}: ${chf(decisive)}`,
      );
      items.push(
        item(
          '670',
          'household',
          tr,
          -ded,
          t(
            `${basis.en}. ${chf(whole)} up to ${chf(limit)}, then ${chf(p.cut)} less for each started ${chf(p.step)}: ${chf(ded)}.`,
            `${basis.fr}. ${chf(whole)} jusqu’à ${chf(limit)}, puis ${chf(p.cut)} de moins par tranche de ${chf(p.step)} commencée${NB}: ${chf(ded)}.`,
            `${basis.de}. ${chf(whole)} bis ${chf(limit)}, dann ${chf(p.cut)} weniger pro angefangene ${chf(p.step)}: ${chf(ded)}.`,
            `${basis.it}. ${chf(whole)} fino a ${chf(limit)}, poi ${chf(p.cut)} in meno per ogni ${chf(p.step)} iniziati: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }
  if (couple) {
    const tr = new Trace();
    const v = tr.p(A.married);
    items.push(
      item(
        '680',
        'household',
        tr,
        -v,
        t(
          `Married couple living together: ${chf(v)}.`,
          `Couple marié faisant ménage commun${NB}: ${chf(v)}.`,
          `Zusammenlebendes Ehepaar: ${chf(v)}.`,
          `Coniugi che vivono insieme: ${chf(v)}.`,
        ),
      ),
    );
  }

  const lines: Line[] = [...items, ...wealthItems];
  const base = {
    canton: 'JU' as const,
    taxYear: input.taxYear,
    commune: ref,
    estimates: lines.some((l) => l.estimates?.includes('input-estimate'))
      ? [{ id: 'input-estimate', what: ESTIMATE_TEXT['input-estimate'] }]
      : [],
    needsOk: lines.filter((l) => l.needsOk).length,
    complete: !lines.some((l) => l.incomplete) && !notes.floor.length,
    incomplete: lines.filter((l) => l.incomplete).map((l) => l.label),
    ...(notes.floor.length ? { floor: notes.floor } : {}),
    assumptions: notes.assumptions,
    notCounted: notes.notCounted,
  };
  if (notes.unsupported.length) {
    return {
      ...base,
      unsupported: notes.unsupported,
      icc: null,
      ifd: null,
      form: null,
      total: null,
      unverifiedRules: [],
      limits: [],
    };
  }

  // In the order of the codes, person 1 before person 2 (the sort is stable).
  items.sort((x, y) => x.code.localeCompare(y.code));
  wealthItems.sort((x, y) => x.code.localeCompare(y.code));
  const icc = assess({
    taxYear: input.taxYear,
    commune: input.commune,
    family: fam.family,
    familySources: fam.sources,
    church: church ?? null,
    ...(run ? { run } : {}),
    incomeItems: items,
    wealthItems,
  });
  const federal = federalReturn({
    input,
    ...(run ? { run } : {}),
    couple,
    form: icc,
    children,
    ...(fam.parentalScale !== undefined ? { parentalScale: fam.parentalScale } : {}),
    childSources: couple ? [] : fam.sources,
    people: figures.map((f) => ({
      id: f.id,
      input: people.find((p) => p.id === f.id)!,
      contributing: f.contributing,
      ...(f.federalCosts ? { costs: f.federalCosts } : {}),
      ...(f.business ? { business: f.business } : {}),
    })),
    ...(insured ? { insurance: insured } : {}),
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
      taxableIncome: icc.taxableIncome,
      wealth: icc.wealth,
      details,
    },
    total: ifd ? icc.taxes.total.amount + ifd.tax.amount : null,
    unverifiedRules: [NOTE.rounding, ...notes.unverified, ...federal.notes.unverified],
    limits: [...notes.limits, ...federal.notes.limits],
  };
}

/** "3 children x CHF 6'400", with halves for children shared with the other parent. */
function perChildHow(each: number, wholes: number, halves: number, ded: number): Text {
  const n = wholes + halves;
  const half = halves
    ? t(
        `, half of it for ${halves === n ? 'each' : halves} (joint authority, no child support)`,
        `, la moitié pour ${halves === n ? 'chacun' : halves} (autorité parentale commune, sans contribution d’entretien)`,
        `, die Hälfte für ${halves === n ? 'jedes' : halves} (gemeinsame elterliche Sorge, kein Kinderunterhalt)`,
        `, la metà per ${halves === n ? 'ciascuno' : halves} (autorità parentale comune, senza alimenti)`,
      )
    : t('', '', '', '');
  return t(
    `${n} child${n === 1 ? '' : 'ren'} x ${chf(each)}${half.en}: ${chf(ded)}.`,
    `${n} enfant${n === 1 ? '' : 's'} x ${chf(each)}${half.fr}${NB}: ${chf(ded)}.`,
    `${n} Kind${n === 1 ? '' : 'er'} x ${chf(each)}${half.de}: ${chf(ded)}.`,
    `${n} figli${n === 1 ? 'o' : ''} x ${chf(each)}${half.it}: ${chf(ded)}.`,
  );
}

/**
 * Childcare paid for the household as a whole (the invoices of a crèche, say): the limit is per
 * child under 14 (LI art. 32 al. 1 let. g; guide p. 33, code 555). It is that child's when one child
 * can have it; with several, any split gives the same when the whole amount is within one child's
 * limit; otherwise how it splits decides the deduction, and the tax is not computed without it (fail
 * closed).
 */
function withHouseholdChildcare(
  input: JuEngineInput,
  A: JuYearParams['amounts'],
  couple: boolean,
  notes: Notes,
): readonly ChildInput[] {
  const children = input.children ?? [];
  const care = input.household?.childcare;
  if (!care) return children;
  if (children.some((ch) => ch.childcare)) {
    throw new JuInputError('Childcare: give it per child or for the household, not both.');
  }
  const eligible = children
    .map((ch, i) => ({ ch, i }))
    .filter(({ ch }) => ch.age !== 'adult' && (ch.livesWithYou ?? true) && ch.under14 !== false);
  const paid = total(new Trace(), [care]);
  const half =
    !couple && input.childSupport === 'none' && eligible.some(({ ch }) => ch.custody === 'shared');
  const cap = half ? roundFranc(A.childcare.value, 2) : A.childcare.value;
  if (eligible.length === 1 || (eligible.length > 1 && paid <= cap)) {
    const at = eligible[0]!.i;
    return children.map((ch, i) => (i === at ? { ...ch, childcare: care } : ch));
  }
  if (eligible.length > 1) notes.add(notes.unsupported, NOTE.childcareSplit);
  else if (paid > 0) notes.add(notes.notCounted, NOTE.childcareNotCounted);
  return children;
}

/** Every computed line of a result, for checks and for the explanation tree. */
export function allLines(
  r: Pick<JuTaxResult, 'icc'> & { ifd?: JuTaxResult['ifd']; form?: JuTaxResult['form'] },
): Line[] {
  const federal = r.ifd ? federalLines(r.ifd) : [];
  const f = r.icc ?? r.form;
  if (!f) return federal;
  const form = [
    ...f.items,
    f.grossIncome,
    f.netIncome,
    f.incomeAfterCosts,
    f.taxableIncome,
    ...f.wealth.items,
    f.wealth.grossWealth,
    f.wealth.netWealth,
    f.wealth.taxableWealth,
  ];
  if (!r.icc) return [...form, ...federal];
  const { rateIncome, taxes } = r.icc;
  return [
    ...form,
    rateIncome,
    taxes.cantonalIncome,
    taxes.communalIncome,
    taxes.cantonalWealth,
    taxes.communalWealth,
    ...(taxes.church ? [taxes.church] : []),
    taxes.total,
    ...federal,
  ];
}

/** For the sources test: the cited rules this module applies. */
export const COMPUTE_RULES = () => [
  childrenAtCharge(),
  sharedCustody(),
  alternatingCustody(),
  familyScale(),
  communeMove(),
];
