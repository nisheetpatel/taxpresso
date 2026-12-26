// The one entry point: computeReturn(input) gives the lines of the Valais return by code and person,
// the subtotals and the cantonal and communal tax, and the federal tax the authority derives from the
// same return (./ifd.ts), each line explained with its sources. First stage here (household figures
// to the lines of the return, every cap, flat amount and threshold of the canton's documents, in the
// order of the form, with the limits each applied for the final check, and annex 5 line by line),
// second stage in ./assess.ts (lines to taxes). The same two stages, with the same names, as the
// cantons before it.
import {
  addParts,
  answered,
  businessLines,
  businessOf,
  chf,
  donationDeduction,
  federalLines,
  flatProfessional,
  homeLimits,
  homeNet,
  ifdParamsOf,
  joinItems,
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
  type LimitApplied,
  type PartYear,
  type PartYearRun,
} from '@taxpresso/rules-ch';
import { assess, communeOf, communeRef, subtotals, VsInputError, VsUnsupported } from './assess.js';
import { VS_BUSINESS, VS_BUSINESS_WEALTH } from './business.js';
import { ESTIMATE_TEXT, NOTE } from './explain.js';
import { VS_HOME } from './home.js';
import { federalReturn, type FederalChild } from './ifd.js';
import { CHILDREN, FAMILY_TAXATION, PROFESSIONAL, SALARY, TAX_CUT, WEALTH } from './law.js';
import { VS_PART_YEAR, vsPeriodParams } from './part-year.js';
import { vsParamsFor, type VsTaxYear, type VsYearParams } from './params.js';
import {
  ANNEX5,
  ANNEX5_CODES,
  byLine,
  codeOf,
  INCOME,
  PERSON_CODES,
  RUBRICS,
  WEALTH_RUBRICS,
  type RubricCode,
  type WealthCode,
} from './rubrics.js';
import {
  carCost,
  childAmount,
  debtInterestDeduction,
  fromThird,
  modestIncome,
  pensionerAlone,
  securitiesFlat,
  sideJobFlat,
} from './rules.js';
import type {
  ChildInput,
  EmploymentInput,
  Item,
  ItemPerson,
  Line,
  PersonInput,
  TaxFamily,
  Text,
  VsEngineInput,
  VsTaxResult,
} from './types.js';

const NB = '\u00a0';

/** A number with an apostrophe between thousands. */
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '’');

/** A sentence's first letter in capitals. */
const capital = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;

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
    p: { source: string; estimate?: string },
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
      ...(p.estimate ? { estimate: true } : {}),
      rule,
    });
  }
}

/** An item for this line and person; its label and the form's page come from the catalogue. */
function item(code: RubricCode, person: ItemPerson, tr: Trace, amount: number, how: Text): Item {
  const r = RUBRICS[code];
  tr.src(r.source);
  return { code, person, ...tr.line(amount, r.label, how) };
}

/** A line of annex 5, a part of 1910 or 1920 (./rubrics.ts, ANNEX5). */
function annexItem(code: string, person: ItemPerson, tr: Trace, amount: number, how: Text): Item {
  const r = ANNEX5[code]!;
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

/** What was paid, at most a maximum. */
const atMost = (paid: number, max: number, counted: number) =>
  t(
    `Paid ${chf(paid)}, at most ${chf(max)}: ${chf(counted)}.`,
    `Payé ${chf(paid)}, au plus ${chf(max)}${NB}: ${chf(counted)}.`,
    `Bezahlt ${chf(paid)}, höchstens ${chf(max)}: ${chf(counted)}.`,
    `Pagato ${chf(paid)}, al massimo ${chf(max)}: ${chf(counted)}.`,
  );

interface Salary {
  /** Box 11, to the franc: box 8 less boxes 9, 10.1 and 10.2. */
  net: number;
  gross: number;
  social: number;
  /** Box 10.1: member of a pension fund. */
  fund: number;
  buyIn: number;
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
    fund,
    buyIn,
    tr,
  };
}

/** Travel to work (annex 5, 1) and how it was found (no final full stop). */
function travel(
  P: VsYearParams,
  p: PersonInput,
  employments: readonly EmploymentInput[],
  tr: Trace,
  notes: Notes,
): { cost: number; how: Text } {
  const A = P.amounts;
  const mode = p.commuteMode;
  if (mode) tr.with(answered(mode.facts, mode.status));
  const none = (how: Text) => ({ cost: 0, how });
  const notCounted = t(
    'travel: not counted',
    `transport${NB}: non compté`,
    'Arbeitsweg: nicht gezählt',
    'tragitto: non conteggiato',
  );
  if (employments.every((e) => e.freeTransport)) {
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
  if (mode?.by === 'home' || mode?.by === 'walk')
    return none(
      t('travel: none', `transport${NB}: aucun`, 'Arbeitsweg: keiner', 'tragitto: nessuno'),
    );
  if (mode?.by === 'bike') {
    // A bike or a moped: one amount a year, not reduced for days at home (guide p. 30).
    const cost = tr.p(A.commute).bikePerYear;
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (bike or moped, a flat amount)`,
        `transport ${chf(cost)} (vélo ou vélomoteur, forfait)`,
        `Arbeitsweg ${chf(cost)} (Velo oder Mofa, Pauschale)`,
        `tragitto ${chf(cost)} (bicicletta o ciclomotore, forfait)`,
      ),
    };
  }
  const vehicle = mode?.by === 'car' || mode?.by === 'motorbike';
  if (vehicle && mode.transitUsable === false) {
    if (!mode.kmOneWay || !mode.days) {
      notes.add(notes.notCounted, NOTE.drivingDetails);
      return none(notCounted);
    }
    const maxDays = tr.p(A.drivingDays);
    if (mode.days > maxDays) notes.add(notes.assumptions, NOTE.daysCapped);
    const days = Math.min(mode.days, maxDays);
    if (mode.by === 'car') {
      const car = carCost(mode.kmOneWay, days, tr.p(A.carPerKm));
      if (!car) {
        notes.add(notes.unsupported, NOTE.farDrive);
        return none(notCounted);
      }
      if (!car.first) notes.add(notes.unverified, NOTE.carBands);
      const { cost } = car;
      const km = thousands(car.km);
      return {
        cost,
        how: t(
          `travel ${chf(cost)} (car, no usable public transport: ${mode.kmOneWay} km x 2 x ${days} days = ${km} km x ${chf(car.rate)})`,
          `transport ${chf(cost)} (voiture, sans transports publics utilisables${NB}: ${mode.kmOneWay} km x 2 x ${days} jours = ${km} km x ${chf(car.rate)})`,
          `Arbeitsweg ${chf(cost)} (Auto, keine zumutbaren öffentlichen Verkehrsmittel: ${mode.kmOneWay} km x 2 x ${days} Tage = ${km} km x ${chf(car.rate)})`,
          `tragitto ${chf(cost)} (auto, senza mezzi pubblici utilizzabili: ${mode.kmOneWay} km x 2 x ${days} giorni = ${km} km x ${chf(car.rate)})`,
        ),
      };
    }
    const rate = tr.p(A.commute).motorbikePerKm;
    const cost = roundFranc(mode.kmOneWay * 2 * days * rate);
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (motorbike, no usable public transport: ${mode.kmOneWay} km x 2 x ${days} days x ${chf(rate)})`,
        `transport ${chf(cost)} (moto, sans transports publics utilisables${NB}: ${mode.kmOneWay} km x 2 x ${days} jours x ${chf(rate)})`,
        `Arbeitsweg ${chf(cost)} (Motorrad, keine zumutbaren öffentlichen Verkehrsmittel: ${mode.kmOneWay} km x 2 x ${days} Tage x ${chf(rate)})`,
        `tragitto ${chf(cost)} (moto, senza mezzi pubblici utilizzabili: ${mode.kmOneWay} km x 2 x ${days} giorni x ${chf(rate)})`,
      ),
    };
  }
  // Public transport: what it cost; a car or a motorbike when public transport could be used: what
  // it would have cost (LF art. 22 al. 1 let. a: the necessary costs).
  if (p.commuteCost) {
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
            `transport ${chf(cost)} (transports publics, ce qu’ils ont coûté)`,
            `Arbeitsweg ${chf(cost)} (öffentliche Verkehrsmittel, was sie gekostet haben)`,
            `tragitto ${chf(cost)} (mezzi pubblici, quanto sono costati)`,
          ),
    };
  }
  if (mode) notes.add(notes.notCounted, vehicle ? NOTE.drivingDetails : NOTE.transitDetails);
  return none(
    mode
      ? notCounted
      : t(
          'travel: nothing given',
          `transport${NB}: rien d’indiqué`,
          'Arbeitsweg: nichts angegeben',
          'tragitto: nessuna indicazione',
        ),
  );
}

interface PersonFigures {
  id: 'p1' | 'p2';
  /** Net salaries (310, 420) and the business's result after its earlier losses (140). */
  earned: number;
  /** The same less the professional costs. */
  net: number;
  /** Earns, or runs a business, also in a year of loss (childcare). */
  works: boolean;
  business?: BusinessFigures;
  /** AVS and AI pensions (600). */
  avs: number;
}

function personItems(
  P: VsYearParams,
  p: PersonInput,
  items: Item[],
  professional: Item[],
  notes: Notes,
): PersonFigures {
  const A = P.amounts;
  const employments = p.employments ?? [];
  // A side job (gain accessoire) needs a main one: without one, the jobs are the main job.
  const hasMain = employments.some((e) => !e.side);
  const main = hasMain ? employments.filter((e) => !e.side) : employments;
  const side = hasMain ? employments.filter((e) => e.side) : [];
  const mainSalary = salary(main);
  const sideSalary = salary(side);
  const business = businessOf(VS_BUSINESS, p, P.taxYear);

  if (main.length) {
    const tr = new Trace().with(mainSalary.tr).src(SALARY.source);
    const net = mainSalary.net;
    items.push(
      item(
        codeOf('310', p.id),
        p.id,
        tr,
        net,
        t(
          `Net salary, box 11 of the certificate: the gross salary (box 8) less the AVS/AI/APG/AC/AANP and pension fund contributions (boxes 9 and 10): ${chf(net)}.`,
          `Salaire net, case 11 du certificat${NB}: le salaire brut (case 8) moins les cotisations AVS/AI/APG/AC/AANP et de prévoyance (cases 9 et 10)${NB}: ${chf(net)}.`,
          `Nettolohn, Ziffer 11 des Lohnausweises: der Bruttolohn (Ziffer 8) abzüglich der AHV/IV/EO/ALV/NBUV- und Pensionskassenbeiträge (Ziffern 9 und 10): ${chf(net)}.`,
          `Salario netto, cifra 11 del certificato: il salario lordo (cifra 8) meno i contributi AVS/AI/IPG/AD/AINP e di cassa pensione (cifre 9 e 10): ${chf(net)}.`,
        ),
      ),
    );
  }
  let sideNet = 0;
  if (side.length) {
    const tr = new Trace().with(sideSalary.tr).src(SALARY.source);
    const flat = sideJobFlat(sideSalary.net, tr.p(A.sideJobFlat));
    sideNet = sideSalary.net - flat;
    items.push(
      item(
        codeOf('420', p.id),
        p.id,
        tr,
        sideNet,
        t(
          `Net salary ${chf(sideSalary.net)} less the flat costs of a side job, ${chf(flat)}: ${chf(sideNet)}.`,
          `Salaire net ${chf(sideSalary.net)} moins le forfait d’une activité accessoire, ${chf(flat)}${NB}: ${chf(sideNet)}.`,
          `Nettolohn ${chf(sideSalary.net)} abzüglich der Pauschale für einen Nebenerwerb, ${chf(flat)}: ${chf(sideNet)}.`,
          `Salario netto ${chf(sideSalary.net)} meno il forfait di un’attività accessoria, ${chf(flat)}: ${chf(sideNet)}.`,
        ),
      ),
    );
  }

  // Professional costs of the main job (1910/1920, annex 5): travel, meals, and 3 % for the others or
  // the actual ones when higher.
  let costs = 0;
  if (main.length) {
    const tr = new Trace().with(mainSalary.tr).src(PROFESSIONAL.source);
    // Each part on its own line of annex 5 (its own trace), and all of them on 1910 or 1920.
    const part = (key: keyof typeof ANNEX5_CODES, pt: Trace, amount: number, how: Text) => {
      tr.with(pt).src(...pt.sources);
      if (amount > 0) {
        const line = new Trace().with(pt).src(...pt.sources, PROFESSIONAL.source);
        const sentence = t(
          `${capital(how.en)}.`,
          `${capital(how.fr)}.`,
          `${capital(how.de)}.`,
          `${capital(how.it)}.`,
        );
        professional.push(annexItem(ANNEX5_CODES[key][p.id], p.id, line, -amount, sentence));
      }
    };
    const parts: Text[] = [];
    const tvTr = new Trace();
    const tv = travel(P, p, main, tvTr, notes);
    part('travel', tvTr, tv.cost, tv.how);
    parts.push(tv.how);
    let meals = 0;
    if (p.commuteMode?.by === 'home') notes.add(notes.assumptions, NOTE.workFromHome);
    else if ((p.mealDays ?? 0) > 0) {
      const mt = new Trace().with(answered(p.mealFacts));
      const m = mt.p(A.meals);
      const canteen = main.some((e) => e.canteen);
      if (canteen) notes.add(notes.assumptions, NOTE.canteen);
      const [perDay, perYear] = canteen ? [m.halfPerDay, m.halfPerYear] : [m.perDay, m.perYear];
      const days = p.mealDays ?? 0;
      meals = Math.min(perYear, roundFranc(days * perDay));
      notes.limit('meals', A.meals, ANNEX5_CODES.meals[p.id], p.id, days * perDay, perYear, meals);
      const how = t(
        `meals ${days} days x ${chf(perDay)}, at most ${chf(perYear)}: ${chf(meals)}`,
        `repas ${days} jours x ${chf(perDay)}, au plus ${chf(perYear)}${NB}: ${chf(meals)}`,
        `Mahlzeiten ${days} Tage x ${chf(perDay)}, höchstens ${chf(perYear)}: ${chf(meals)}`,
        `pasti ${days} giorni x ${chf(perDay)}, al massimo ${chf(perYear)}: ${chf(meals)}`,
      );
      part('meals', mt, meals, how);
      parts.push(how);
    }
    let other = 0;
    if (mainSalary.net > 0) {
      const ot = new Trace();
      const actual = p.otherProfessionalCosts ? total(ot, [p.otherProfessionalCosts]) : 0;
      const fp = ot.p(A.professionalFlat);
      const flat = flatProfessional(mainSalary.net, fp);
      other = Math.max(flat, actual);
      if (actual) {
        notes.limit(
          'professional.flat',
          A.professionalFlat,
          ANNEX5_CODES.other[p.id],
          p.id,
          actual,
          flat,
          other,
          'choice',
        );
      }
      if (actual > flat) notes.add(notes.assumptions, NOTE.actualCosts);
      const how =
        actual > flat
          ? t(
              `other costs, actual ${chf(actual)} (more than the flat amount ${chf(flat)})`,
              `autres frais, effectifs ${chf(actual)} (plus que le forfait ${chf(flat)})`,
              `übrige Kosten, effektiv ${chf(actual)} (mehr als die Pauschale ${chf(flat)})`,
              `altre spese, effettive ${chf(actual)} (più del forfait ${chf(flat)})`,
            )
          : t(
              `other costs, 3 % of the net salary ${chf(mainSalary.net)}, at least ${chf(fp.min)}, at most ${chf(fp.max)}: ${chf(flat)}`,
              `autres frais, 3${NB}% du salaire net ${chf(mainSalary.net)}, au moins ${chf(fp.min)}, au plus ${chf(fp.max)}${NB}: ${chf(flat)}`,
              `übrige Kosten, 3 % des Nettolohns ${chf(mainSalary.net)}, mindestens ${chf(fp.min)}, höchstens ${chf(fp.max)}: ${chf(flat)}`,
              `altre spese, 3 % del salario netto ${chf(mainSalary.net)}, almeno ${chf(fp.min)}, al massimo ${chf(fp.max)}: ${chf(flat)}`,
            );
      part('other', ot, other, how);
      parts.push(how);
    }
    costs = tv.cost + meals + other;
    if (costs > 0) {
      items.push(
        item(
          PERSON_CODES.professional[p.id],
          p.id,
          tr,
          -costs,
          t(
            `${parts.map((x) => x.en).join('; ')}. Total: ${chf(costs)}.`,
            `${parts.map((x) => x.fr).join(`${NB}; `)}. Total${NB}: ${chf(costs)}.`,
            `${parts.map((x) => x.de).join('; ')}. Total: ${chf(costs)}.`,
            `${parts.map((x) => x.it).join('; ')}. Totale: ${chf(costs)}.`,
          ),
        ),
      );
    }
  }

  // Benefits, pensions and alimony of the person.
  const own = (code: RubricCode, amounts: readonly (Amount | undefined)[], note?: Text) => {
    if (!amounts.some(Boolean)) return 0;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value <= 0) return 0;
    if (note) notes.add(notes.assumptions, note);
    items.push(item(code, p.id, tr, value, given(value)));
    return value;
  };
  own(codeOf('320', p.id), [p.unemploymentBenefits]);
  const avs = own(codeOf('600', p.id), [p.pensionAvs]);
  own(codeOf('610', p.id), [p.pensionOccupational, p.pensionOther], NOTE.pensions);
  own(codeOf('720', p.id), [p.replacementIncome]);
  own('1410', [p.alimonyReceived]);

  // Pension fund buy-ins paid directly (2100): those of box 10.2 are off the net salary already.
  if (p.pensionBuyIn) {
    const tr = new Trace().src(SALARY.source);
    const paid = total(tr, [p.pensionBuyIn]);
    if (paid > 0) {
      items.push(
        item(
          '2100',
          p.id,
          tr,
          -paid,
          t(
            `Buy-ins paid directly to the pension fund, besides the salary certificate: ${chf(paid)}.`,
            `Rachats versés directement à la caisse de pension, en plus du certificat de salaire${NB}: ${chf(paid)}.`,
            `Direkt an die Pensionskasse bezahlte Einkäufe, neben dem Lohnausweis: ${chf(paid)}.`,
            `Riscatti versati direttamente alla cassa pensione, oltre al certificato di salario: ${chf(paid)}.`,
          ),
        ),
      );
    }
  }

  // Pillar 3a (2210/2220): the federal limits.
  const r3a = federalPillar3a(
    { pillar3a: A.pillar3a },
    {
      ...(p.pillar3a ? { paid: p.pillar3a } : {}),
      ...(p.pillar3aCatchUp ? { catchUp: p.pillar3aCatchUp } : {}),
      hasFund: p.hasPensionFund ?? mainSalary.fund + sideSalary.fund > 0,
      gross: mainSalary.gross + sideSalary.gross,
      social: mainSalary.social + sideSalary.social,
      self: 0,
      earnedFrom: [mainSalary.tr, sideSalary.tr],
      ...(business ? { business: business.for3a('icc') } : {}),
    },
  );
  for (const n of r3a.notCounted) notes.add(notes.notCounted, n);
  for (const l of r3a.limits) {
    notes.limit(
      'pillar3a',
      l.param,
      PERSON_CODES.pillar3a[p.id],
      p.id,
      l.given,
      l.limit,
      l.counted,
      l.kind,
    );
  }
  if (r3a.deduction && r3a.deduction.amount < 0) {
    items.push(
      item(
        PERSON_CODES.pillar3a[p.id],
        p.id,
        r3a.deduction.trace,
        r3a.deduction.amount,
        r3a.deduction.how,
      ),
    );
  }

  // Professional training (2581), for each of a couple (guide p. 40).
  if (p.trainingCosts) {
    const tr = new Trace();
    const paid = total(tr, [p.trainingCosts]);
    const cap = tr.p(A.training);
    const ded = Math.min(paid, cap);
    notes.limit('training', A.training, '2581', p.id, paid, cap, ded);
    if (ded > 0) items.push(item('2581', p.id, tr, -ded, atMost(paid, cap, ded)));
  }

  const earned =
    mainSalary.net +
    sideNet +
    (business ? business.earned + (business.parts('icc').losses?.amount ?? 0) : 0);
  return {
    id: p.id,
    earned,
    net: earned - costs,
    works: mainSalary.net + sideSalary.net > 0 || business !== undefined,
    ...(business ? { business } : {}),
    avs,
  };
}

/** A child as Valais counts it (LF art. 31 al. 1 let. b): in full, by half, or not at all here. */
interface CountedChild {
  child: ChildInput;
  /** Its place among the household's children, from 1. */
  n: number;
  weight: 1 | 0.5;
}

interface Family {
  counted: CountedChild[];
  /** What the children living with you give in the tax: the cut (LF art. 32 al. 3 let. a). */
  byChildren: 'full' | 'half' | 'none';
  sources: string[];
}

function family(
  children: readonly ChildInput[],
  input: VsEngineInput,
  couple: boolean,
  notes: Notes,
) {
  const counted: CountedChild[] = [];
  let byChildren: Family['byChildren'] = 'none';
  children.forEach((child, i) => {
    const lives = child.livesWithYou ?? true;
    const count = (weight: 1 | 0.5) => {
      counted.push({ child, n: i + 1, weight });
      if (child.band === undefined) notes.add(notes.unsupported, NOTE.childBand);
      if (!lives) return;
      if (weight === 1) byChildren = 'full';
      else if (byChildren === 'none') byChildren = 'half';
    };
    if (child.custody === 'full') return count(1);
    if (couple) return notes.add(notes.unsupported, NOTE.marriedShared);
    if (input.childSupport === 'receives') {
      notes.add(notes.assumptions, NOTE.childSupportReceived);
      return count(1);
    }
    if (input.childSupport === 'none') {
      notes.add(notes.assumptions, NOTE.sharedHalf);
      notes.add(notes.unverified, NOTE.sharedOpen);
      return count(0.5);
    }
    if (input.childSupport === 'pays') {
      notes.add(notes.assumptions, NOTE.childSupportPaid);
      if (lives) notes.add(notes.unsupported, NOTE.paysLiving);
      return;
    }
    notes.add(notes.unsupported, NOTE.childSupport);
  });
  if (counted.length) notes.add(notes.assumptions, NOTE.childrenAtCharge);
  return {
    counted,
    byChildren,
    sources: [CHILDREN.source, FAMILY_TAXATION.source],
  } satisfies Family;
}

/** Under 14 on 31 December, from the answer or from the band where it says so. */
const under14 = (c: ChildInput): boolean | undefined =>
  c.under14 ?? (c.band === 'under6' ? true : c.band === 'from16' ? false : undefined);

/**
 * The return of a household: a full year's, or with `run` a part year's own period (./part-year.ts),
 * its yearly amounts reduced and its tax at the rate of the year already computed.
 */
export function computeReturn(input: VsEngineInput, run?: PartYearRun<VsTaxResult>): VsTaxResult {
  const y: VsTaxYear = vsParamsFor(input.taxYear).taxYear;
  const P = run ? vsPeriodParams(vsParamsFor(y), run.py) : vsParamsFor(y);
  const A = P.amounts;
  const py: PartYear | undefined = run?.py;
  communeOf(y, input.commune);
  const notes = new Notes();
  const couple = input.civilStatus === 'married';
  const people = [...input.people].sort((a, b) => a.id.localeCompare(b.id));
  if (!people.some((p) => p.id === 'p1')) throw new VsInputError('people must include p1');
  if (!couple && people.some((p) => p.id === 'p2')) {
    throw new VsInputError('p2 is the spouse: only for a married couple');
  }
  if (new Set(people.map((p) => p.id)).size !== people.length) {
    throw new VsInputError('each person once');
  }
  const hh = input.household ?? {};
  notes.add(notes.notCounted, NOTE.notAsked);

  const kids = withHouseholdChildcare(input, couple, P, notes, run);
  const fam = family(kids, input, couple, notes);
  const ref = communeRef(y, input.commune);
  const unsupportedResult = (rest: Partial<VsTaxResult> = {}): VsTaxResult => ({
    canton: 'VS',
    taxYear: y,
    commune: ref,
    icc: null,
    ifd: null,
    total: null,
    estimates: [],
    needsOk: 0,
    complete: true,
    incomplete: [],
    assumptions: notes.assumptions,
    notCounted: notes.notCounted,
    unsupported: notes.unsupported,
    unverifiedRules: [],
    limits: notes.limits,
    ...rest,
  });
  if (notes.unsupported.length) {
    // Something every later line rests on is missing or not supported (a question about the family):
    // the result says that first, and nothing more.
    return unsupportedResult();
  }
  // A couple living together without being married has no cut; whether the parent of a child lives
  // with a partner decides it (LF art. 32 al. 3 let. c).
  const alone = !couple && input.living !== 'partner';
  if (!couple && fam.byChildren !== 'none' && input.living === undefined) {
    notes.add(notes.unsupported, NOTE.living);
  }
  const taxFamily: TaxFamily = {
    cut: couple ? 'full' : alone ? fam.byChildren : 'none',
    childUnits: fam.counted.reduce((s, c) => s + c.weight, 0),
  };

  // The church tax, in the few communes that levy one: for members, half for a couple of whom one is.
  let church: 'full' | 'half' | undefined;
  if (communeOf(y, input.commune).catholic) {
    const each = people.map((p) => input.church?.[p.id]);
    const members = each.filter((c) => c === 'catholic').length;
    if (each.includes(undefined)) notes.add(notes.notCounted, NOTE.churchOpen);
    else {
      if (each.includes('reformed')) notes.add(notes.notCounted, NOTE.churchReformed);
      if (members) church = members === people.length ? 'full' : 'half';
    }
  }

  const items: Item[] = [];
  const professional: Item[] = [];
  const figures = people.map((p) => personItems(P, p, items, professional, notes));
  // Self-employment (./business.ts): its lines in both taxes.
  const own = businessLines(
    figures.map((f) => f.business),
    VS_BUSINESS,
    item,
  );
  items.push(...own.icc);
  notes.add(notes.unverified, NOTE.rounding);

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

  // The home its owners live in (./home.ts): 1110 its rental value less its upkeep, 2920 its value.
  // One line serves both taxes, so the federal tax takes the same (./ifd.ts).
  const home = input.home ? ownHome(VS_HOME, input.home, y, input.commune) : undefined;
  const net = home && homeNet(home.icc);
  if (home) {
    if (net) items.push(item('1110', 'household', net.trace, net.amount, net.how));
    notes.limits.push(...homeLimits(home, 'icc', '1110'));
  }

  // Accounts and securities (1210, annex 3), child support received (1420), other income (1500).
  const movable = input.movable ?? [];
  const incomeTr = new Trace().src(FAMILY_TAXATION.source);
  const movableIncome = total(
    incomeTr,
    movable.map((m) => m.income),
  );
  if (movableIncome > 0) {
    items.push(
      item(
        '1210',
        'household',
        incomeTr,
        movableIncome,
        t(
          `Gross income of the accounts and securities (annex 3): ${chf(movableIncome)}.`,
          `Rendement brut des comptes et titres (annexe 3)${NB}: ${chf(movableIncome)}.`,
          `Bruttoertrag der Konten und Wertschriften (Anhang 3): ${chf(movableIncome)}.`,
          `Reddito lordo di conti e titoli (allegato 3): ${chf(movableIncome)}.`,
        ),
      ),
    );
  }
  householdGiven('1420', [hh.childSupportReceived], 1);
  householdGiven('1500', [hh.otherIncome], 1);
  /** What the interest limit counts: the gross income from wealth, the rental value included. */
  const grossWealthIncome = movableIncome + (home?.gross.icc ?? 0);

  // Private debt interest (1720): up to the gross income from wealth plus a fixed amount.
  if (hh.debtInterest) {
    const tr = new Trace().with(incomeTr).from(home?.icc.rental);
    const paid = total(tr, [hh.debtInterest]);
    const extra = tr.p(A.debtInterestExtra);
    const d = debtInterestDeduction(paid, grossWealthIncome, extra);
    notes.limit(
      'debt_interest',
      A.debtInterestExtra,
      '1720',
      'household',
      paid,
      d.cap,
      d.deduction,
    );
    if (d.deduction > 0) {
      items.push(
        item(
          '1720',
          'household',
          tr,
          -d.deduction,
          t(
            `Paid ${chf(paid)}, at most the gross income from wealth ${chf(grossWealthIncome)} plus ${chf(extra)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
            `Payé ${chf(paid)}, au plus le rendement brut de la fortune ${chf(grossWealthIncome)} plus ${chf(extra)} (${chf(d.cap)})${NB}: ${chf(d.deduction)}.`,
            `Bezahlt ${chf(paid)}, höchstens der Bruttoertrag des Vermögens ${chf(grossWealthIncome)} plus ${chf(extra)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
            `Pagato ${chf(paid)}, al massimo il reddito lordo della sostanza ${chf(grossWealthIncome)} più ${chf(extra)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
          ),
        ),
      );
    }
  }

  // Costs of keeping securities (1800): the actual costs, or 1 per mille of their value.
  const valueTr = new Trace().src(WEALTH.source, FAMILY_TAXATION.source);
  const accounts = total(
    valueTr,
    movable.map((m) => m.value),
  );
  const keepingTr = new Trace();
  const actualKeeping = total(keepingTr, [hh.bankFees]);
  const flatKeeping = securitiesFlat(accounts, A.securitiesFlat.value, py?.days);
  const keeping = Math.max(actualKeeping, flatKeeping);
  if (keeping > 0) {
    const byFlat = flatKeeping >= actualKeeping;
    if (byFlat) {
      keepingTr.with(valueTr).p(A.securitiesFlat);
      notes.add(notes.assumptions, NOTE.securitiesFlat);
    }
    const max = A.securitiesFlat.value.max;
    items.push(
      item(
        '1800',
        'household',
        keepingTr,
        -keeping,
        byFlat
          ? t(
              `Flat amount: 1 ‰ of the accounts and securities ${chf(accounts)}, at most ${chf(max)}: ${chf(flatKeeping)}.`,
              `Forfait${NB}: 1${NB}‰ des comptes et titres ${chf(accounts)}, au plus ${chf(max)}${NB}: ${chf(flatKeeping)}.`,
              `Pauschale: 1 ‰ der Konten und Wertschriften ${chf(accounts)}, höchstens ${chf(max)}: ${chf(flatKeeping)}.`,
              `Forfait: 1 ‰ dei conti e titoli ${chf(accounts)}, al massimo ${chf(max)}: ${chf(flatKeeping)}.`,
            )
          : t(
              `Actual costs ${chf(actualKeeping)}, more than the flat amount ${chf(flatKeeping)}.`,
              `Frais effectifs ${chf(actualKeeping)}, plus que le forfait ${chf(flatKeeping)}.`,
              `Tatsächliche Kosten ${chf(actualKeeping)}, mehr als die Pauschale ${chf(flatKeeping)}.`,
              `Spese effettive ${chf(actualKeeping)}, più del forfait ${chf(flatKeeping)}.`,
            ),
      ),
    );
  }

  // Alimony and child support paid (2531).
  householdGiven('2531', [hh.alimonyPaid, hh.childSupportPaid], -1);

  // Children (2510): each by its age, and more from the third on.
  if (fam.counted.length) {
    const tr = new Trace().src(...fam.sources);
    const c = tr.p(A.child);
    const each = fam.counted.map((k) => childAmount(c, k.child.band!, k.weight));
    const extra = fromThird(
      c,
      fam.counted.map((k) => k.weight),
    );
    const value = each.reduce((s, a) => s + a, 0) + extra;
    if (fam.counted.some((k) => k.child.band !== 'under6')) {
      notes.add(notes.unverified, NOTE.childAge);
    }
    const list = each.map((a) => chf(a)).join(' + ');
    items.push(
      item(
        '2510',
        'household',
        tr,
        -value,
        t(
          `By age, per child: ${list}${extra ? `; from the third child ${chf(extra)} more` : ''}. Total: ${chf(value)}.`,
          `Selon l’âge, par enfant${NB}: ${list}${extra ? `${NB}; dès le troisième enfant ${chf(extra)} de plus` : ''}. Total${NB}: ${chf(value)}.`,
          `Nach Alter, pro Kind: ${list}${extra ? `; ab dem dritten Kind ${chf(extra)} mehr` : ''}. Total: ${chf(value)}.`,
          `Secondo l’età, per figlio: ${list}${extra ? `; dal terzo figlio ${chf(extra)} in più` : ''}. Totale: ${chf(value)}.`,
        ),
      ),
    );
  }

  childcareItems(input, kids, fam, figures, couple, P, items, notes);

  // Both spouses work (2520): the lower income, at most the amount.
  if (couple && figures.length === 2) {
    const [a, b] = figures as [PersonFigures, PersonFigures];
    const max = A.twoEarner.value;
    const lower = Math.min(a.net, b.net);
    if (a.earned > 0 && b.earned > 0 && lower > 0) {
      const tr = new Trace().from(
        ...items.filter((i) => i.amount > 0 && /^(100|310|420)/.test(i.code)),
      );
      tr.p(A.twoEarner);
      const ded = Math.min(lower, max);
      if (ded !== Math.min(max, a.earned, b.earned)) notes.add(notes.unverified, NOTE.secondEarner);
      items.push(
        item(
          '2520',
          'household',
          tr,
          -ded,
          t(
            `Both of you earn: the lower income after its costs ${chf(lower)}, at most ${chf(max)}: ${chf(ded)}.`,
            `Vous avez tous deux un revenu du travail${NB}: le plus bas après ses frais ${chf(lower)}, au plus ${chf(max)}${NB}: ${chf(ded)}.`,
            `Beide habt ihr ein Erwerbseinkommen: das tiefere nach seinen Kosten ${chf(lower)}, höchstens ${chf(max)}: ${chf(ded)}.`,
            `Avete entrambi un reddito da lavoro: il più basso dopo le sue spese ${chf(lower)}, al massimo ${chf(max)}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Insurance premiums and savings interest (2560): what was paid, at most the amount for a couple
  // or anyone else, plus so much per child.
  const premiums = [
    hh.healthPremiums,
    hh.accidentPremiums,
    hh.lifeInsurancePremiums,
    hh.savingsInterest,
  ];
  if (premiums.some(Boolean)) {
    const tr = new Trace();
    const health = total(tr, [hh.healthPremiums]);
    const subsidy = hh.healthSubsidy ? total(tr, [hh.healthSubsidy]) : 0;
    const others = total(tr, [hh.accidentPremiums, hh.lifeInsurancePremiums, hh.savingsInterest]);
    const paid = Math.max(0, health - subsidy) + others;
    const c = tr.p(A.insurance);
    const base = couple ? c.married : c.other;
    const perChildren = roundFranc(c.perChild * taxFamily.childUnits);
    const cap = base + perChildren;
    if (perChildren) tr.src(...fam.sources);
    const ded = Math.min(paid, cap);
    notes.limit('insurance', A.insurance, '2560', 'household', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          '2560',
          'household',
          tr,
          -ded,
          t(
            `Premiums and savings interest ${chf(paid)}${subsidy ? ` (health premiums less the subsidy ${chf(subsidy)})` : ''}; at most ${chf(base)}${perChildren ? ` plus ${chf(perChildren)} for the children` : ''}: ${chf(ded)}.`,
            `Primes et intérêts d’épargne ${chf(paid)}${subsidy ? ` (primes maladie moins le subside ${chf(subsidy)})` : ''}${NB}; au plus ${chf(base)}${perChildren ? ` plus ${chf(perChildren)} pour les enfants` : ''}${NB}: ${chf(ded)}.`,
            `Prämien und Sparzinsen ${chf(paid)}${subsidy ? ` (Krankenkassenprämien abzüglich der Prämienverbilligung ${chf(subsidy)})` : ''}; höchstens ${chf(base)}${perChildren ? ` plus ${chf(perChildren)} für die Kinder` : ''}: ${chf(ded)}.`,
            `Premi e interessi da risparmi ${chf(paid)}${subsidy ? ` (premi malattia meno il sussidio ${chf(subsidy)})` : ''}; al massimo ${chf(base)}${perChildren ? ` più ${chf(perChildren)} per i figli` : ''}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Political parties (2570).
  if (hh.politicalParty) {
    const tr = new Trace();
    const paid = total(tr, [hh.politicalParty]);
    const max = tr.p(A.party);
    const ded = Math.min(paid, max);
    notes.limit('party', A.party, '2570b', 'household', paid, max, ded);
    if (ded > 0) items.push(item('2570b', 'household', tr, -ded, atMost(paid, max, ded)));
  }

  // Donations (2570): at most a share of the net income (2400).
  if (hh.donations) {
    const net2400 = subtotals(items).net;
    const tr = new Trace();
    const gifts = total(tr, [hh.donations]);
    const share = tr.p(A.donationsMaxBp);
    const d = donationDeduction(gifts, net2400, share, 0);
    notes.limit('donations', A.donationsMaxBp, '2570a', 'household', gifts, d.cap, d.deduction);
    if (d.deduction > 0) {
      items.push(
        item(
          '2570a',
          'household',
          tr,
          -d.deduction,
          t(
            `${chf(gifts)}, at most 20 % of the net income (2400) ${chf(net2400)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
            `${chf(gifts)}, au plus 20${NB}% du revenu net (2400) ${chf(net2400)} (${chf(d.cap)})${NB}: ${chf(d.deduction)}.`,
            `${chf(gifts)}, höchstens 20 % des Nettoeinkommens (2400) ${chf(net2400)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
            `${chf(gifts)}, al massimo 20 % del reddito netto (2400) ${chf(net2400)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
          ),
        ),
      );
    }
  }

  // Illness costs (2565 a): above 2 % of the income less every deduction of LF art. 22 to 29.
  if (hh.medicalCosts) {
    const before = subtotals(items).beforeMedical;
    const tr = new Trace();
    const costs = total(tr, [hh.medicalCosts]);
    const m = medicalDeduction(costs, before, tr.p(A.medicalThresholdBp));
    notes.limit(
      'medical',
      A.medicalThresholdBp,
      '2565a',
      'household',
      costs,
      m.threshold,
      m.deduction,
      'threshold',
    );
    if (m.deduction > 0) {
      items.push(
        item(
          '2565a',
          'household',
          tr,
          -m.deduction,
          t(
            `${chf(costs)} less 2 % of the income after the other general deductions ${chf(before)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
            `${chf(costs)} moins 2${NB}% du revenu après les autres déductions générales ${chf(before)} (${chf(m.threshold)})${NB}: ${chf(m.deduction)}.`,
            `${chf(costs)} abzüglich 2 % des Einkommens nach den anderen allgemeinen Abzügen ${chf(before)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
            `${chf(costs)} meno il 2 % del reddito dopo le altre deduzioni generali ${chf(before)} (${chf(m.threshold)}): ${chf(m.deduction)}.`,
          ),
        ),
      );
    } else if (costs > 0) notes.add(notes.notCounted, NOTE.medicalBelow);
  }

  // Working after the AVS reference age (2566): the net earnings, at most one amount, for a couple
  // together.
  const pensioned = people.map((p) => ({
    p,
    f: figures.find((f) => f.id === p.id)!,
  }));
  if (pensioned.some(({ p, f }) => f.avs > 0 && f.earned > 0 && p.referenceAge === undefined)) {
    notes.add(notes.unsupported, NOTE.referenceAge);
  }
  const going = pensioned
    .filter(({ p, f }) => p.referenceAge === true && f.net > 0)
    .reduce((s, { f }) => s + f.net, 0);
  if (going > 0) {
    const tr = new Trace().from(
      ...items.filter((i) => i.amount > 0 && /^(100|310|420)/.test(i.code)),
    );
    const max = tr.p(A.workingPensioner);
    const ded = Math.min(going, max);
    items.push(
      item(
        '2566',
        'household',
        tr,
        -ded,
        t(
          `Net earnings after the AVS reference age ${chf(going)}, at most ${chf(max)}${couple ? ' for the two of you' : ''}: ${chf(ded)}.`,
          `Revenu net du travail après l’âge de référence AVS ${chf(going)}, au plus ${chf(max)}${couple ? ' pour vous deux' : ''}${NB}: ${chf(ded)}.`,
          `Nettoerwerb nach dem AHV-Referenzalter ${chf(going)}, höchstens ${chf(max)}${couple ? ' für euch beide' : ''}: ${chf(ded)}.`,
          `Reddito netto da lavoro dopo l’età di riferimento AVS ${chf(going)}, al massimo ${chf(max)}${couple ? ' per voi due' : ''}: ${chf(ded)}.`,
        ),
      ),
    );
  }

  // Wealth (2920 to 3900).
  const wealthItems: Item[] = [];
  if (accounts > 0) {
    wealthItems.push(
      wealthItem(
        '3200',
        valueTr,
        accounts,
        t(
          `Tax value ${wealthDay(run).en} of the accounts and securities (annex 3): ${chf(accounts)}.`,
          `Valeur fiscale ${wealthDay(run).fr} des comptes et titres (annexe 3)${NB}: ${chf(accounts)}.`,
          `Steuerwert der Konten und Wertschriften ${wealthDay(run).de} (Anhang 3): ${chf(accounts)}.`,
          `Valore fiscale di conti e titoli ${wealthDay(run).it} (allegato 3): ${chf(accounts)}.`,
        ),
      ),
    );
  }
  const asset = (code: WealthCode, amounts: readonly (Amount | undefined)[], sign: 1 | -1) => {
    if (!amounts.some(Boolean)) return;
    const tr = new Trace().src(WEALTH.source);
    const value = total(tr, amounts);
    if (value > 0) wealthItems.push(wealthItem(code, tr, sign * value, given(value)));
  };
  if (home?.value) {
    const { value } = home;
    const tr = new Trace().from(value).src(...value.sources);
    wealthItems.push(wealthItem('2920', tr, value.amount, value.how));
  }
  asset('3300', [hh.cash, hh.vehicles, hh.otherAssets], 1);
  asset('3400', [hh.lifeInsuranceValue], 1);
  asset('3800', [hh.debts], -1);
  // The assets and the debts of the household's businesses.
  for (const [code, part] of [
    [VS_BUSINESS_WEALTH.assets, addParts(figures.map((f) => f.business?.assets))],
    [VS_BUSINESS_WEALTH.debts, addParts(figures.map((f) => f.business?.debts))],
  ] as const) {
    if (part) wealthItems.push(wealthItem(code, part.trace, part.amount, part.how));
  }
  // The deduction of LF art. 59: for a couple or whoever has the child deduction, half of it each for
  // a couple living together without being married, or anyone else.
  const netWealth = wealthItems.reduce((s, i) => s + i.amount, 0);
  const wide = couple || fam.counted.length > 0;
  if (netWealth > 0) {
    const tr = new Trace();
    const w = tr.p(A.wealthDeduction);
    if (!couple && wide && input.living === undefined && netWealth > w.other) {
      notes.add(notes.unsupported, NOTE.living);
    }
    const value = wide && (couple || alone) ? w.family : w.other;
    wealthItems.push(
      wealthItem(
        '3900',
        tr,
        -value,
        value === w.family
          ? t(
              `For a married couple, or whoever has the child deduction: ${chf(value)}.`,
              `Pour un couple marié ou qui a droit à la déduction pour enfant${NB}: ${chf(value)}.`,
              `Für ein Ehepaar oder wer Anspruch auf den Kinderabzug hat: ${chf(value)}.`,
              `Per una coppia sposata o chi ha diritto alla deduzione per figli: ${chf(value)}.`,
            )
          : t(
              `For each person on their own, or in a couple without being married: ${chf(value)}.`,
              `Par personne seule, ou en union libre${NB}: ${chf(value)}.`,
              `Pro alleinstehende Person oder im Konkubinat: ${chf(value)}.`,
              `Per ogni persona sola o in unione libera: ${chf(value)}.`,
            ),
      ),
    );
  }
  const taxableWealth = Math.max(
    0,
    wealthItems.reduce((s, i) => s + i.amount, 0),
  );

  // What the tax office takes off itself, from the net taxable income (2600), for whoever has no tax
  // cut and isn't in a couple: a modest income (let. b), then an AVS pensioner living alone (let. d).
  if (run) {
    // For part of a year, the full year's in proportion to the days.
    for (const code of ['2600b', '2600d'] as const) {
      const full = run.year.icc!.items.find((i) => i.code === code);
      const s = yearShare(full, run.py, VS_PART_YEAR.sources.social);
      if (s) items.push(item(code, 'household', s.trace, s.amount, s.how));
    }
  } else if (taxFamily.cut === 'none' && alone) {
    const base = Math.max(0, subtotals(items).netTaxable);
    const modest = modestIncome(A.modestIncome.value, base);
    if (modest > 0 && input.living === undefined) notes.add(notes.unsupported, NOTE.living);
    if (modest > 0) {
      const tr = new Trace().src(TAX_CUT.source);
      tr.p(A.modestIncome);
      items.push(
        item(
          '2600b',
          'household',
          tr,
          -modest,
          t(
            `Net taxable income ${chf(base)}: the canton’s table takes ${chf(modest)} off.`,
            `Revenu net imposable ${chf(base)}${NB}: le tableau du canton déduit ${chf(modest)}.`,
            `Steuerbares Nettoeinkommen ${chf(base)}: Die Tabelle des Kantons zieht ${chf(modest)} ab.`,
            `Reddito netto imponibile ${chf(base)}: la tabella del Cantone deduce ${chf(modest)}.`,
          ),
        ),
      );
    }
    const after = base - modest;
    const me = pensioned[0]!;
    const d = pensionerAlone(A.pensionerAlone.value, after, taxableWealth);
    if (me.f.avs > 0 && d > 0 && input.living !== 'others') {
      if (me.p.referenceAge === undefined) notes.add(notes.unsupported, NOTE.referenceAge);
      else if (me.p.referenceAge && input.living === undefined) {
        notes.add(notes.unsupported, NOTE.living);
      } else if (me.p.referenceAge) {
        const tr = new Trace();
        tr.p(A.pensionerAlone);
        notes.add(notes.unverified, NOTE.pensionerAlone);
        items.push(
          item(
            '2600d',
            'household',
            tr,
            -d,
            t(
              `AVS pensioner living alone, taxable wealth under ${chf(A.pensionerAlone.value.wealthUnder)}, income ${chf(after)}: ${chf(d)}.`,
              `Rentière ou rentier AVS vivant seul, fortune imposable sous ${chf(A.pensionerAlone.value.wealthUnder)}, revenu ${chf(after)}${NB}: ${chf(d)}.`,
              `AHV-Rentnerin oder AHV-Rentner, allein lebend, steuerbares Vermögen unter ${chf(A.pensionerAlone.value.wealthUnder)}, Einkommen ${chf(after)}: ${chf(d)}.`,
              `Persona pensionata AVS che vive sola, sostanza imponibile sotto ${chf(A.pensionerAlone.value.wealthUnder)}, reddito ${chf(after)}: ${chf(d)}.`,
            ),
          ),
        );
      }
    }
  }

  const allItems: Line[] = [...items, ...wealthItems];
  const base = {
    estimates: [...new Set(allItems.flatMap((l) => l.estimates ?? []))]
      .filter((id): id is keyof typeof ESTIMATE_TEXT => id in ESTIMATE_TEXT)
      .map((id) => ({ id, what: ESTIMATE_TEXT[id] })),
    needsOk: allItems.filter((l) => l.needsOk).length,
    complete: !allItems.some((l) => l.incomplete),
    incomplete: allItems.filter((l) => l.incomplete).map((l) => l.label),
  };
  if (notes.unsupported.length) return unsupportedResult(base);

  // In the form's order, the taxpayer before the spouse (the sort is stable).
  const federalItems = joinItems(federalLines(items, own)).sort(byLine);
  items.splice(0, items.length, ...joinItems(items));
  items.sort(byLine);
  wealthItems.sort(byLine);
  try {
    const icc = assess({
      taxYear: y,
      commune: input.commune,
      family: taxFamily,
      ...(church ? { church } : {}),
      familySources: fam.sources,
      professional,
      wealthYield: movableIncome - keeping + (net?.amount ?? 0),
      ...(run ? { run } : {}),
      incomeItems: items,
      wealthItems,
    });

    // The federal tax the authority derives from the same return (./ifd.ts): the same income
    // lines, the federal deductions. Who counts the children follows the federal rules (circular
    // 30): in full, half in shared custody without child support, not for the parent who pays it.
    const sharedAlone = !couple && kids.some((ch) => ch.custody === 'shared');
    const support = sharedAlone ? input.childSupport : undefined;
    const childSources =
      support === 'receives'
        ? [`${CIRCULAR30} p. 24 and 33 (ch. 13.4.2, 14.5)`]
        : support === 'pays'
          ? [`${CIRCULAR30} p. 24, 32 and 33 (ch. 13.4.2, 14.5)`]
          : support === 'none' && input.ifdParentalScale !== undefined
            ? [`${CIRCULAR30} p. 19, 24 and 32 (ch. 10.2, 14.4)`]
            : [];
    const federalChildren: FederalChild[] = fam.counted.map(({ child, weight }) => {
      const young = under14(child);
      return {
        weight,
        livesWithYou: child.livesWithYou ?? true,
        ...(young !== undefined ? { under14: young } : {}),
        ...(child.childcare ? { childcare: child.childcare } : {}),
      };
    });
    const earning = new Set<string>(['310', '310a', '320', '320a', '420', '420a', '720', '720a']);
    const federal = federalReturn(
      {
        input,
        ...(run ? { run } : {}),
        couple,
        incomeItems: federalItems.filter((i) => INCOME.has(i.code)),
        inFull: federalItems.filter((i) => IN_FULL.has(i.code)),
        children: federalChildren,
        childSources,
        wealthIncome: grossWealthIncome,
      },
      people.map((p) => ({
        input: p,
        earnings: icc.items.filter((i) => i.person === p.id && earning.has(i.code)),
        buyIns: icc.items.filter((i) => i.person === p.id && i.code === '2100'),
        business: figures.find((f) => f.id === p.id)?.business,
      })),
    );
    const ifd = federal.ifd;
    for (const x of federal.notes.notCounted) notes.add(notes.notCounted, x);
    return {
      canton: 'VS',
      taxYear: y,
      commune: ref,
      icc,
      ifd,
      total: ifd ? icc.taxes.total.amount + ifd.tax.amount : null,
      ...base,
      assumptions: notes.assumptions,
      notCounted: notes.notCounted,
      unsupported: [...federal.notes.unsupported],
      unverifiedRules: [...notes.unverified, ...federal.notes.unverified],
      limits: bothTaxes(notes.limits, [
        ...federal.notes.limits,
        ...(home && ifd ? homeLimits(home, 'ifd', '1110') : []),
      ]),
    };
  } catch (e) {
    if (!(e instanceof VsUnsupported)) throw e;
    notes.add(notes.unsupported, e.note);
    return unsupportedResult(base);
  }
}

/**
 * Childcare: by others (2512) while the parents work, or a flat amount for looking after your own
 * children (2512a). The law gives one or the other for a child (LF art. 29 al. 1 let. l): the higher.
 */
function childcareItems(
  input: VsEngineInput,
  kids: readonly ChildInput[],
  fam: Family,
  figures: readonly PersonFigures[],
  couple: boolean,
  P: VsYearParams,
  items: Item[],
  notes: Notes,
) {
  const A = P.amounts;
  const paidFor = kids.some((ch) => ch.childcare);
  if (!paidFor && !input.ownChildcare) return;
  if (kids.some((ch) => ch.childcare && ch.custody === 'shared') && input.childSupport === 'pays') {
    notes.add(notes.unsupported, NOTE.childcarePays);
    return;
  }
  const working = couple
    ? figures.length === 2 && figures.every((f) => f.works)
    : figures.some((f) => f.works);
  const byOthers = new Trace().src(...fam.sources);
  const cap = byOthers.p(A.childcare);
  const byYou = new Trace().src(...fam.sources);
  const flat = byYou.p(A.ownChildcare);
  let others = 0;
  let yours = 0;
  const parts: string[] = [];
  const own: string[] = [];
  for (const { child, n, weight } of fam.counted) {
    const young = under14(child);
    if (young === false || child.livesWithYou === false) {
      if (child.childcare) notes.add(notes.notCounted, NOTE.childcareAway);
      continue;
    }
    if (young === undefined) notes.add(notes.assumptions, NOTE.under14);
    let paid = 0;
    if (child.childcare && !working) notes.add(notes.notCounted, NOTE.childcareWork);
    else if (child.childcare) paid = total(byOthers, [child.childcare]);
    const third = Math.min(paid, cap);
    const mine = input.ownChildcare ? roundFranc(flat * weight) : 0;
    if (paid > 0 && mine > 0) notes.add(notes.unverified, NOTE.childcareLaw);
    if (mine > third) {
      yours += mine;
      own.push(chf(mine));
    } else if (third > 0) {
      notes.limit('childcare', A.childcare, '2512', `child${n}`, paid, cap, third);
      others += third;
      parts.push(chf(third));
    }
  }
  /** Each child's amount, and their sum when there are several. */
  const added = (each: readonly string[], sum: number) =>
    each.length > 1 ? `${each.join(' + ')} = ${chf(sum)}` : chf(sum);
  if (others > 0) {
    items.push(
      item(
        '2512',
        'household',
        byOthers,
        -others,
        t(
          `Per child under 14 living with you, what was paid, at most ${chf(cap)}: ${added(parts, others)}.`,
          `Par enfant de moins de 14 ans vivant avec vous, ce qui a été payé, au plus ${chf(cap)}${NB}: ${added(parts, others)}.`,
          `Pro Kind unter 14, das bei dir lebt, das Bezahlte, höchstens ${chf(cap)}: ${added(parts, others)}.`,
          `Per ogni figlio di meno di 14 anni che vive con te l’importo pagato, al massimo ${chf(cap)}: ${added(parts, others)}.`,
        ),
      ),
    );
  }
  if (yours > 0) {
    notes.add(notes.assumptions, NOTE.ownChildcare);
    items.push(
      item(
        '2512a',
        'household',
        byYou,
        -yours,
        t(
          `A flat amount per child under 14 you look after yourself: ${added(own, yours)}.`,
          `Un forfait par enfant de moins de 14 ans que vous gardez vous-même${NB}: ${added(own, yours)}.`,
          `Eine Pauschale pro Kind unter 14, das du selbst betreust: ${added(own, yours)}.`,
          `Un forfait per ogni figlio di meno di 14 anni che custodisci tu: ${added(own, yours)}.`,
        ),
      ),
    );
  }
}

/** ESTV circular 30 on the taxation of spouses and the family: separated parents, the scales. */
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';
/**
 * Deductions in full for both taxes: the costs of keeping securities (1800), the buy-ins into the
 * pension fund (2100), alimony and child support paid (2531).
 */
const IN_FULL = new Set(['1800', '2100', '2531']);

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
 * child under 14 (LF art. 29 al. 1 let. l). It is that child's when one child can have it; with
 * several, any split gives the same when the whole amount is within one child's limit, half of it for
 * a child in shared custody without child support, the federal one included, and you don't also look
 * after them yourself; otherwise how it splits decides the deduction, and the tax is not computed
 * without it (fail closed).
 */
function withHouseholdChildcare(
  input: VsEngineInput,
  couple: boolean,
  P: VsYearParams,
  notes: Notes,
  run: PartYearRun | undefined,
): readonly ChildInput[] {
  const children = input.children ?? [];
  const care = input.household?.childcare;
  if (!care) return children;
  if (children.some((ch) => ch.childcare)) {
    throw new VsInputError('Childcare: give it per child or for the household, not both.');
  }
  // The children whose childcare counts here: in full for you, or shared without child support.
  const countsHere = (ch: ChildInput) =>
    ch.custody === 'full' ||
    couple ||
    input.childSupport === 'receives' ||
    input.childSupport === 'none';
  const eligible = children
    .map((ch, i) => ({ ch, i }))
    .filter(({ ch }) => countsHere(ch) && (ch.livesWithYou ?? true) && under14(ch) !== false);
  const paid = total(new Trace(), [care]);
  const shared = eligible.some(({ ch }) => ch.custody === 'shared');
  const cantonal = P.amounts.childcare.value / (shared ? 2 : 1);
  const within = Math.min(cantonal, ifdParamsOf(P.taxYear, run).childcareMax.value);
  if (eligible.length === 1 || (eligible.length > 1 && paid <= within && !input.ownChildcare)) {
    const at = eligible[0]!.i;
    return children.map((ch, i) => (i === at ? { ...ch, childcare: care } : ch));
  }
  if (paid > 0) {
    if (eligible.length > 1) notes.add(notes.unsupported, NOTE.childcareSplit);
    else notes.add(notes.notCounted, NOTE.childcareAway);
  }
  return children;
}

/** Every computed line of a result, for checks and for the explanation tree. */
export function allLines(r: Pick<VsTaxResult, 'icc'> & { ifd?: VsTaxResult['ifd'] }): Line[] {
  const f = r.ifd;
  const federal: Line[] = f
    ? [
        ...f.items,
        f.grossIncome,
        f.totalDeductions,
        f.netIncome,
        f.netIncome2,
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
    ...x.professional,
    x.grossIncome,
    x.totalDeductions,
    x.netIncome,
    x.netTaxableIncome,
    x.taxableIncome,
    ...x.wealth.items,
    x.wealth.grossWealth,
    x.wealth.taxableWealth,
    x.taxes.cantonalBase,
    x.taxes.cantonalIncome,
    x.taxes.communalBase,
    x.taxes.communalIncome,
    x.taxes.cantonalWealth,
    x.taxes.communalWealth,
    ...(x.taxes.churchIncome ? [x.taxes.churchIncome] : []),
    ...(x.taxes.churchWealth ? [x.taxes.churchWealth] : []),
    x.taxes.personal,
    x.taxes.total,
    ...federal,
  ];
}
