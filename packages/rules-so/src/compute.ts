// The one entry point: computeReturn(input) gives the lines of the Solothurn return by code and
// person, the totals and the State, communal, church and personal tax, and the federal tax
// (./ifd.ts), each line explained with its sources. First stage here (household figures to the lines
// of the return, every cap, floor and threshold of the law and its ordinances, with the limits each
// applied for the final check), second stage in ./assess.ts (lines to taxes). The same two stages,
// with the same names, as packages/rules-ag/src/compute.ts.
import {
  answered,
  chf,
  pillar3a as federalPillar3a,
  roundFranc,
  Trace,
  homeLimits,
  ownHome,
  type Amount,
  type HomeFigures,
  type LimitApplied,
  type PartYearRun,
  yearShare,
  wealthDay,
  text as t,
  addParts,
  type BusinessFigures,
  businessLines,
  businessOf,
  federalLines,
  joinItems,
} from '@taxpresso/rules-ch';
import { assess, CONFESSION, communeOf, communeRef, SoInputError } from './assess.js';
import type { Confession } from './communes.js';
import { ESTIMATE_TEXT, NOTE } from './explain.js';
import { federalReturn, type FederalChild } from './ifd.js';
import { SO_BUSINESS, SO_BUSINESS_WEALTH } from './business.js';
import { SO_HOME } from './home.js';
import { SHARED_CHILDREN } from './law.js';
import { soParamsFor, type SoYearParams } from './params.js';
import { INCOME, RUBRIC_ORDER, RUBRICS, type RubricCode } from './rubrics.js';
import {
  donationDeduction,
  drivingCost,
  flatShare,
  mealsDeduction,
  medicalDeduction,
  pensionerDeduction,
  twoEarnerDeduction,
} from './rules.js';
import type {
  SoEngineInput,
  SoTaxResult,
  ChildAge,
  ChildInput,
  EmploymentInput,
  Item,
  ItemPerson,
  Line,
  PersonInput,
  Text,
} from './types.js';
import { soPeriodParams, SO_PART_YEAR } from './part-year.js';
import type { Divisor } from './tariff.js';

const NB = '\u00a0';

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
   * concepts are (packages/rules-ch, ifd/items.ts).
   */
  limit(
    rule: string,
    p: { source: string },
    code: string,
    person: LimitApplied['person'],
    kind: LimitApplied['kind'],
    given: number,
    limit: number,
    counted: number,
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

/** An item for this line and person; its label and the law's page come from the catalogue. */
function item(code: RubricCode, person: ItemPerson, tr: Trace, amount: number, how: Text): Item {
  const r = RUBRICS[code];
  tr.src(r.source);
  return { code, person, ...tr.line(amount, r.label, how) };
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
const dot = (x: Text) => t(`${x.en}.`, `${x.fr}.`, `${x.de}.`, `${x.it}.`);

interface Salary {
  /** Box 11, the net salary: box 8 less boxes 9 and 10, to the franc. */
  net: number;
  gross: number;
  social: number;
  /** Box 10.2: buy-ins taken from the salary. */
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
    buyIn: roundFranc(buyIn),
    tr,
  };
}

/** Travel to work before the cap, and how it was found (no final full stop). */
function travel(
  A: SoYearParams['amounts'],
  p: PersonInput,
  main: readonly EmploymentInput[],
  tr: Trace,
  notes: Notes,
): { cost: number; how: Text } {
  const mode = p.commuteMode;
  if (mode) tr.with(answered(mode.facts, mode.status));
  if (main.length && main.every((e) => e.freeTransport)) {
    notes.add(notes.assumptions, NOTE.freeTransport);
    return {
      cost: 0,
      how: t(
        'travel: transport provided',
        `déplacement${NB}: transport fourni`,
        'Arbeitsweg: Transport wird gestellt',
        'tragitto: trasporto fornito',
      ),
    };
  }
  if (mode?.by === 'home' || mode?.by === 'walk') {
    return {
      cost: 0,
      how: t('travel: none', `déplacement${NB}: aucun`, 'Arbeitsweg: keiner', 'tragitto: nessuno'),
    };
  }
  if (p.commuteCost) {
    const cost = total(tr, [p.commuteCost]);
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (public transport)`,
        `déplacement ${chf(cost)} (transports publics)`,
        `Arbeitsweg ${chf(cost)} (öffentlicher Verkehr)`,
        `tragitto ${chf(cost)} (mezzi pubblici)`,
      ),
    };
  }
  if (mode?.by === 'bike') {
    const cost = tr.p(A.commuteBike);
    return {
      cost,
      how: t(
        `travel ${chf(cost)} (bike, flat)`,
        `déplacement ${chf(cost)} (vélo, forfait)`,
        `Arbeitsweg ${chf(cost)} (Velo, Pauschale)`,
        `tragitto ${chf(cost)} (bicicletta, forfait)`,
      ),
    };
  }
  if ((mode?.by === 'car' || mode?.by === 'motorbike') && mode.transitUsable === false) {
    const notCounted = t(
      'travel: not counted',
      `déplacement${NB}: non compté`,
      'Arbeitsweg: nicht gezählt',
      'tragitto: non conteggiato',
    );
    // § 3 Abs. 1 Bst. d: from 1 km one way.
    if (mode.kmOneWay && mode.kmOneWay < 1) {
      notes.add(notes.notCounted, NOTE.drivingShort);
      return { cost: 0, how: notCounted };
    }
    if (mode.kmOneWay && mode.days) {
      notes.add(notes.assumptions, NOTE.driving);
      const k = tr.p(A.commuteKm);
      const rate = mode.by === 'car' ? k.car : k.motorbike;
      const { km, cost } = drivingCost(mode.kmOneWay, mode.days, rate);
      const cents = (c: number) => `CHF 0.${String(c).padStart(2, '0')}`;
      return {
        cost,
        how: t(
          `travel ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} days = ${km} km x ${cents(rate)})`,
          `déplacement ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} jours = ${km} km x ${cents(rate)})`,
          `Arbeitsweg ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} Tage = ${km} km x ${cents(rate)})`,
          `tragitto ${chf(cost)} (${mode.kmOneWay} km x 2 x ${mode.days} giorni = ${km} km x ${cents(rate)})`,
        ),
      };
    }
    notes.add(notes.notCounted, NOTE.drivingDetails);
    return { cost: 0, how: notCounted };
  }
  if (mode) {
    notes.add(notes.notCounted, NOTE.transitPrice);
    return {
      cost: 0,
      how: t(
        'travel: not counted',
        `déplacement${NB}: non compté`,
        'Arbeitsweg: nicht gezählt',
        'tragitto: non conteggiato',
      ),
    };
  }
  return {
    cost: 0,
    how: t(
      'travel: nothing given',
      `déplacement${NB}: rien d’indiqué`,
      'Arbeitsweg: nichts angegeben',
      'tragitto: nessuna indicazione',
    ),
  };
}

interface PersonFigures {
  id: 'p1' | 'p2';
  /** Net salaries, main and side, and the business's result: the Erwerbseinkommen. */
  earned: number;
  /** Earns, or runs a business, also in a year of loss (childcare). */
  works: boolean;
  business?: BusinessFigures;
  /** Pays into a pension fund or pillar 3a (§ 41 Abs. 3). */
  contributes: boolean;
}

function personItems(P: SoYearParams, p: PersonInput, items: Item[], notes: Notes): PersonFigures {
  const A = P.amounts;
  const main = (p.employments ?? []).filter((e) => !e.side);
  const side = (p.employments ?? []).filter((e) => e.side);
  if (side.length && !main.length) {
    throw new SoInputError(`${p.id}: a side job without a main job is a main job.`);
  }
  const mainSalary = salary(main);
  const sideSalary = salary(side);
  // Self-employment (./business.ts).
  const business = businessOf(SO_BUSINESS, p, P.taxYear);
  const salaryHow = (net: number) =>
    t(
      `Gross salary less social and pension fund contributions and buy-ins (salary certificate boxes 8 - 9 - 10 = box 11): ${chf(net)}.`,
      `Salaire brut moins cotisations sociales, cotisations et rachats de prévoyance (certificat de salaire, cases 8 - 9 - 10 = case 11)${NB}: ${chf(net)}.`,
      `Bruttolohn minus Sozialbeiträge, Pensionskassenbeiträge und Einkäufe (Lohnausweis Ziffern 8 - 9 - 10 = Ziffer 11): ${chf(net)}.`,
      `Salario lordo meno contributi sociali, contributi alla cassa pensione e riscatti (certificato di salario, cifre 8 - 9 - 10 = cifra 11): ${chf(net)}.`,
    );
  if (main.length) {
    items.push(item('lohn', p.id, mainSalary.tr, mainSalary.net, salaryHow(mainSalary.net)));
  }
  if (side.length) {
    items.push(item('nebenerwerb', p.id, sideSalary.tr, sideSalary.net, salaryHow(sideSalary.net)));
  }

  // Professional costs of the main job (StVO 13 § 3, 4 and 6).
  if (main.length) {
    const trTravel = new Trace().with(mainSalary.tr);
    const tv = travel(A, p, main, trTravel, notes);
    const cap = trTravel.p(A.commuteMax);
    const travelCost = Math.min(tv.cost, cap);
    if (tv.cost > 0) {
      notes.limit('commute', A.commuteMax, 'fahrkosten', p.id, 'cap', tv.cost, cap, travelCost);
    }
    const travelHow =
      tv.cost > cap
        ? t(
            `${tv.how.en}, at most ${chf(cap)}`,
            `${tv.how.fr}, au plus ${chf(cap)}`,
            `${tv.how.de}, höchstens ${chf(cap)}`,
            `${tv.how.it}, al massimo ${chf(cap)}`,
          )
        : tv.how;

    const trMeals = new Trace();
    let meals = 0;
    let mealsHow: Text | undefined;
    if (p.commuteMode?.by === 'home') {
      notes.add(notes.assumptions, NOTE.workFromHome);
    } else if ((p.mealDays ?? 0) > 0) {
      trMeals.with(answered(p.mealFacts));
      const canteen = main.some((e) => e.canteen);
      const m = trMeals.p(A.meals);
      meals = mealsDeduction(p.mealDays ?? 0, canteen, m);
      const [perDay, perYear] = canteen ? [m.halfPerDay, m.halfPerYear] : [m.perDay, m.perYear];
      const days = p.mealDays ?? 0;
      notes.limit('meals', A.meals, 'verpflegung', p.id, 'cap', days * perDay, perYear, meals);
      mealsHow = t(
        `${p.mealDays} days x ${chf(perDay)}${canteen ? ' (half: canteen or meal vouchers, box G)' : ''}, at most ${chf(perYear)} a year: ${chf(meals)}`,
        `${p.mealDays} jours x ${chf(perDay)}${canteen ? ` (moitié${NB}: cantine ou bons de repas, case G)` : ''}, au plus ${chf(perYear)} par an${NB}: ${chf(meals)}`,
        `${p.mealDays} Tage x ${chf(perDay)}${canteen ? ' (die Hälfte: Kantine oder Lunch-Checks, Feld G)' : ''}, höchstens ${chf(perYear)} pro Jahr: ${chf(meals)}`,
        `${p.mealDays} giorni x ${chf(perDay)}${canteen ? ' (la metà: mensa o buoni pasto, casella G)' : ''}, al massimo ${chf(perYear)} all’anno: ${chf(meals)}`,
      );
    }

    const trOther = new Trace().with(mainSalary.tr);
    const flatP = trOther.p(A.professionalFlat);
    const flat = flatShare(mainSalary.net, flatP);
    let other = flat;
    let otherHow = t(
      `3 % of the net salary ${chf(mainSalary.net)}, at least ${chf(flatP.min)}, at most ${chf(flatP.max)}: ${chf(flat)}`,
      `3${NB}% du salaire net ${chf(mainSalary.net)}, au moins ${chf(flatP.min)}, au plus ${chf(flatP.max)}${NB}: ${chf(flat)}`,
      `3 % des Nettolohns ${chf(mainSalary.net)}, mindestens ${chf(flatP.min)}, höchstens ${chf(flatP.max)}: ${chf(flat)}`,
      `3 % del salario netto ${chf(mainSalary.net)}, almeno ${chf(flatP.min)}, al massimo ${chf(flatP.max)}: ${chf(flat)}`,
    );
    if (p.otherProfessionalCosts) {
      const actual = total(trOther, [p.otherProfessionalCosts]);
      // As the federal rule names it (packages/rules-ch, professionalCosts).
      const used = Math.max(actual, flat);
      notes.limit(
        'professional.flat',
        A.professionalFlat,
        'berufskosten',
        p.id,
        'choice',
        actual,
        flat,
        used,
      );
      if (actual > flat) {
        other = actual;
        otherHow = t(
          `Actual costs: ${chf(actual)}`,
          `Frais effectifs${NB}: ${chf(actual)}`,
          `Effektive Kosten: ${chf(actual)}`,
          `Spese effettive: ${chf(actual)}`,
        );
        notes.add(notes.assumptions, NOTE.actualCosts);
      }
    }
    if (travelCost + meals + other > mainSalary.net) {
      notes.add(notes.unsupported, NOTE.costsAboveSalary);
    }
    if (travelCost > 0) items.push(item('fahrkosten', p.id, trTravel, -travelCost, dot(travelHow)));
    if (meals > 0 && mealsHow)
      items.push(item('verpflegung', p.id, trMeals, -meals, dot(mealsHow)));
    if (other > 0) items.push(item('berufskosten', p.id, trOther, -other, dot(otherHow)));
    // The flat amounts that don't follow the salary are for a full year at full time (§ 2 Abs. 3).
    if (
      (p.commuteMode?.by === 'bike' && travelCost > 0) ||
      (meals > 0 &&
        meals ===
          (main.some((e) => e.canteen) ? A.meals.value.halfPerYear : A.meals.value.perYear)) ||
      (other === flat && other === flatP.min)
    ) {
      notes.add(notes.assumptions, NOTE.fullYearWork);
    }
  }

  // A side job (StVO 13 § 7): 20 % of its gross pay, between the minimum and the maximum, at most the
  // income it gives.
  if (side.length) {
    const tr = new Trace().with(sideSalary.tr);
    const sp = tr.p(A.sideJobFlat);
    const gross = roundFranc(sideSalary.gross);
    const flat = Math.min(flatShare(gross, sp), sideSalary.net);
    if (flat > 0) {
      items.push(
        item(
          'nebenerwerb-kosten',
          p.id,
          tr,
          -flat,
          t(
            `20 % of the side job’s gross pay ${chf(gross)}, at least ${chf(sp.min)}, at most ${chf(sp.max)}, never more than its net salary: ${chf(flat)}.`,
            `20${NB}% du salaire brut de l’activité accessoire ${chf(gross)}, au moins ${chf(sp.min)}, au plus ${chf(sp.max)}, jamais plus que son salaire net${NB}: ${chf(flat)}.`,
            `20 % des Bruttolohns aus dem Nebenerwerb ${chf(gross)}, mindestens ${chf(sp.min)}, höchstens ${chf(sp.max)}, nie mehr als sein Nettolohn: ${chf(flat)}.`,
            `20 % del salario lordo dell’attività accessoria ${chf(gross)}, almeno ${chf(sp.min)}, al massimo ${chf(sp.max)}, mai più del suo salario netto: ${chf(flat)}.`,
          ),
        ),
      );
    }
  }

  // Pensions and other income of the person (§§ 29 to 31).
  const own = (code: RubricCode, amount: Amount | undefined, note?: Text) => {
    if (!amount) return 0;
    const tr = new Trace();
    const value = total(tr, [amount]);
    if (value <= 0) return 0;
    if (note) notes.add(notes.assumptions, note);
    items.push(item(code, p.id, tr, value, given(value)));
    return value;
  };
  own('rente-ahv', p.pensionAvs);
  own('rente-bvg', p.pensionOccupational, NOTE.pensions);
  own('rente-andere', p.pensionOther, NOTE.pensions);
  own('ersatz-alv', p.unemploymentBenefits);
  own('ersatz-taggeld', p.replacementIncome);
  own('alimente-erhalten', p.alimonyReceived);

  const earned = mainSalary.net + sideSalary.net + (business?.earned ?? 0);

  // Pillar 3a (§ 41 Abs. 1 Bst. i): the federal limits.
  const hasPensionFund =
    p.hasPensionFund ??
    main.some((e) => (e.pensionFund?.value ?? 0) > 0 || (e.pensionBuyIn?.value ?? 0) > 0);
  const r3a = federalPillar3a(
    { pillar3a: A.pillar3a },
    {
      ...(p.pillar3a ? { paid: p.pillar3a } : {}),
      ...(p.pillar3aCatchUp ? { catchUp: p.pillar3aCatchUp } : {}),
      hasFund: hasPensionFund,
      gross: mainSalary.gross + sideSalary.gross,
      social: mainSalary.social + sideSalary.social,
      self: 0,
      earnedFrom: [mainSalary.tr, sideSalary.tr],
      ...(business ? { business: business.for3a('icc') } : {}),
    },
  );
  for (const n of r3a.notCounted) notes.add(notes.notCounted, n);
  for (const l of r3a.limits) {
    notes.limits.push({
      code: 'saeule3a',
      person: p.id,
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
  if (r3a.limits.some((l) => l.given > l.counted)) notes.add(notes.notCounted, NOTE.pillar3aAbove);
  if (r3a.deduction && r3a.deduction.amount < 0) {
    const { trace, amount, how } = r3a.deduction;
    items.push(item('saeule3a', p.id, trace, amount, how));
  }

  // Pension fund buy-ins paid directly and professional training (§ 41 Abs. 1 Bst. h and p).
  let buyInDirect = 0;
  if (p.pensionBuyIn) {
    const tr = new Trace();
    buyInDirect = total(tr, [p.pensionBuyIn]);
    if (buyInDirect > 0)
      items.push(item('bvg-einkauf', p.id, tr, -buyInDirect, given(buyInDirect)));
  }
  if (p.trainingCosts) {
    const tr = new Trace();
    const paid = total(tr, [p.trainingCosts]);
    const cap = tr.p(A.trainingMax);
    const ded = Math.min(paid, cap);
    notes.limit('training', A.trainingMax, 'weiterbildung', p.id, 'cap', paid, cap, ded);
    if (ded > 0) {
      items.push(
        item(
          'weiterbildung',
          p.id,
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most ${chf(cap)} for each person: ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus ${chf(cap)} par personne${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(cap)} pro Person: ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(cap)} per persona: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  return {
    id: p.id,
    earned,
    works: mainSalary.net + sideSalary.net > 0 || business !== undefined,
    ...(business ? { business } : {}),
    contributes:
      hasPensionFund ||
      [...main, ...side].some(
        (e) => (e.pensionFund?.value ?? 0) > 0 || (e.pensionBuyIn?.value ?? 0) > 0,
      ) ||
      buyInDirect > 0 ||
      (r3a.deduction !== undefined && r3a.deduction.amount < 0),
  };
}

/** Under 14 for childcare: as given, else unknown. */
const under14Of = (ch: ChildInput): boolean | undefined =>
  ch.age ? ch.age === 'under14' : undefined;

/**
 * Childcare paid for the household as a whole (the invoices of a crèche, say): the limit is per child
 * (StG § 41 Abs. 1 Bst. d). It is that child's when one child can have it, or when the whole amount is
 * within one child's limit; otherwise how it splits decides the deduction, and the tax is not
 * computed without it (fail closed).
 */
function withHouseholdChildcare(
  input: SoEngineInput,
  A: SoYearParams['amounts'],
  notes: Notes,
): readonly ChildInput[] {
  const children = input.children ?? [];
  const care = input.household?.childcare;
  if (!care) return children;
  if (children.some((ch) => ch.childcare)) {
    throw new SoInputError('Childcare: give it per child or for the household, not both.');
  }
  const eligible = children
    .map((ch, i) => ({ ch, i }))
    .filter(({ ch }) => (ch.livesWithYou ?? true) && under14Of(ch) !== false);
  const paid = total(new Trace(), [care]);
  if (eligible.length === 1 || (eligible.length > 1 && paid <= A.childcare.value)) {
    const at = eligible[0]!.i;
    return children.map((ch, i) => (i === at ? { ...ch, childcare: care } : ch));
  }
  if (eligible.length > 1) notes.add(notes.unsupported, NOTE.childcareSplit);
  else if (paid > 0) notes.add(notes.notCounted, NOTE.childcareNoChild);
  return children;
}

/** A child the household has the child deduction for: in full, or half with joint authority. */
interface CountedChild {
  weight: 1 | 0.5;
  livesWithYou: boolean;
  age?: ChildAge;
  confession?: Confession;
}

/**
 * Who counts each child (StG § 43 Abs. 1 Bst. a), and whether a parent living with them mainly bears
 * their upkeep, for the divisor 1.9 (§ 44 Abs. 2 Bst. b).
 */
function countChildren(
  input: SoEngineInput,
  children: readonly ChildInput[],
  couple: boolean,
  notes: Notes,
): { counted: CountedChild[]; alone: boolean } {
  const shared = children.filter((ch) => ch.custody === 'shared');
  if (couple && shared.length) notes.add(notes.unsupported, NOTE.coupleShared);
  if (!couple && shared.length && !input.childSupport) {
    notes.add(notes.unsupported, NOTE.childSupport);
  }
  const counted: CountedChild[] = [];
  let alone = false;
  children.forEach((ch, i) => {
    const livesWithYou = ch.livesWithYou ?? true;
    const confession = input.church?.children?.[i];
    const child = {
      livesWithYou,
      ...(ch.age ? { age: ch.age } : {}),
      ...(confession ? { confession } : {}),
    };
    if (couple || ch.custody === 'full') {
      counted.push({ weight: 1, ...child });
      if (livesWithYou) alone = !couple;
      return;
    }
    if (!input.childSupport) return;
    if (!ch.age) {
      notes.add(notes.unsupported, NOTE.childAge);
      return;
    }
    // Of age: the parent who mainly bears the child's upkeep, child support or not.
    if (ch.age === 'adult' || input.childSupport === 'none') {
      if (input.mainUpkeep === undefined) {
        notes.add(notes.unsupported, NOTE.mainUpkeep);
        return;
      }
      if (livesWithYou && input.mainUpkeep) alone = true;
      if (ch.age === 'adult') {
        if (input.mainUpkeep) counted.push({ weight: 1, ...child });
        else notes.add(notes.assumptions, NOTE.adultElsewhere);
        return;
      }
      notes.add(notes.assumptions, NOTE.halfChild);
      counted.push({ weight: 0.5, ...child });
      return;
    }
    if (input.childSupport === 'pays') {
      notes.add(notes.assumptions, NOTE.childSupportPaid);
      return;
    }
    counted.push({ weight: 1, ...child });
    if (livesWithYou) alone = true;
  });
  return { counted, alone };
}

/**
 * The confessions the church tax is shared by (StG § 249 Abs. 3 to 4bis): the adults', and those of
 * the children under 16 they have the child deduction for. Undefined until every adult answered. A
 * child's age and church are needed only when they change the shares.
 */
function churchOf(
  input: SoEngineInput,
  couple: boolean,
  counted: readonly CountedChild[],
  notes: Notes,
): { adults: Confession[]; children: Confession[] } | undefined {
  if (!input.church) return undefined;
  const adults: Confession[] = [
    input.church.p1 ?? 'none',
    ...(couple ? [input.church.p2 ?? 'none'] : []),
  ];
  const young = counted.filter((ch) => ch.age !== 'under18' && ch.age !== 'adult');
  if (young.some((ch) => !ch.confession)) {
    notes.add(notes.unsupported, NOTE.childChurch);
    return undefined;
  }
  const children = young.map((ch) => ch.confession!);
  const mixed = new Set([...adults, ...children]).size > 1;
  if (mixed && young.some((ch) => !ch.age)) {
    notes.add(notes.unsupported, NOTE.childAge);
    return undefined;
  }
  if (mixed && young.some((ch) => ch.weight === 0.5)) {
    notes.add(notes.unverified, NOTE.churchHalfChild);
  }
  return { adults, children };
}

/**
 * The return of a household: a full year's, or with `run` a part year's own period (./part-year.ts),
 * its yearly amounts reduced and its tax at the rate of the year already computed.
 */
export function computeReturn(input: SoEngineInput, run?: PartYearRun<SoTaxResult>): SoTaxResult {
  const P = run ? soPeriodParams(soParamsFor(input.taxYear), run.py) : soParamsFor(input.taxYear);
  const A = P.amounts;
  const commune = communeOf(input.taxYear, input.commune);
  const notes = new Notes();
  const couple = input.civilStatus === 'married';
  const people = [...input.people].sort((a, b) => a.id.localeCompare(b.id));
  if (!people.some((p) => p.id === 'p1')) throw new SoInputError('people must include p1');
  if (!couple && people.some((p) => p.id === 'p2')) {
    throw new SoInputError('p2 is the spouse: only for a married couple');
  }
  const hh = input.household ?? {};
  notes.add(notes.notCounted, NOTE.localLevies);
  notes.add(notes.notCounted, NOTE.otherDeductions);

  // Children: who counts them, the divisor of the rate (§ 44 Abs. 2) and the church shares.
  const children = withHouseholdChildcare(input, A, notes);
  const { counted, alone } = countChildren(input, children, couple, notes);
  const childSources = children.some((ch) => ch.custody === 'shared')
    ? [SHARED_CHILDREN.source]
    : [];
  const widowed = input.civilStatus === 'widowed' && input.recentlyWidowed === true;
  const divisor: Divisor = couple || alone || widowed ? 19 : 10;
  if (alone) notes.add(notes.assumptions, NOTE.aloneWithChildren);
  else if (widowed) notes.add(notes.assumptions, NOTE.widowed);
  if (counted.length) notes.add(notes.assumptions, NOTE.childIncome);
  const church = churchOf(input, couple, counted, notes);
  for (const c of church ? new Set([...church.adults, ...church.children]) : []) {
    if (c !== 'none' && commune.church[c] === 0) {
      notes.add(notes.unverified, NOTE.churchNoRate(CONFESSION[c], commune.name));
    }
  }

  const items: Item[] = [];
  const figures = people.map((p) => personItems(P, p, items, notes));
  // Self-employment (./business.ts): its lines in both taxes.
  const own = businessLines(
    figures.map((f) => f.business),
    SO_BUSINESS,
    item,
  );
  items.push(...own.icc);

  // Accounts and securities: income and value, a minor child's too.
  const incomeTr = new Trace();
  const valueTr = new Trace();
  const movable = input.movable ?? [];
  const movableIncome = total(
    incomeTr,
    movable.map((m) => m.income),
  );
  const movableValue = total(
    valueTr,
    movable.map((m) => m.value),
  );
  if (
    children.some((ch) => ch.custody === 'shared') &&
    movable.some((m) => m.owner.startsWith('child'))
  ) {
    notes.add(notes.assumptions, NOTE.childAssets);
  }
  if (movableIncome > 0) {
    items.push(
      item(
        'wertschriften',
        'household',
        incomeTr,
        movableIncome,
        t(
          `Gross income of the accounts and securities: ${chf(movableIncome)}.`,
          `Rendement brut des comptes et titres${NB}: ${chf(movableIncome)}.`,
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
    if (!amounts.some(Boolean)) return;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value > 0) items.push(item(code, 'household', tr, sign * value, given(value)));
  };
  householdGiven('kinderalimente-erhalten', [hh.childSupportReceived], 1);
  householdGiven('uebrige', [hh.otherIncome], 1);
  householdGiven('vermoegensverwaltung', [hh.bankFees], -1);

  // The home its owners live in (./home.ts): its rental value, its upkeep, and below its value.
  const home = input.home ? ownHome(SO_HOME, input.home, input.taxYear, input.commune) : undefined;
  items.push(...(home ? homeLinesOf(home, 'icc') : []));
  if (home) notes.limits.push(...homeLimits(home, 'icc', UPKEEP));

  // Private debt interest (§ 41 Abs. 1 Bst. a): up to the gross income from wealth plus CHF 50,000.
  if (hh.debtInterest) {
    const tr = new Trace().with(incomeTr);
    const paid = total(tr, [hh.debtInterest]);
    const extra = tr.p(A.debtInterestExtra);
    tr.from(home?.icc.rental);
    const cap = movableIncome + (home?.gross.icc ?? 0) + extra;
    const ded = Math.min(paid, cap);
    notes.limit(
      'debt_interest',
      A.debtInterestExtra,
      'schuldzinsen',
      'household',
      'cap',
      paid,
      cap,
      ded,
    );
    if (ded > 0) {
      items.push(
        item(
          'schuldzinsen',
          'household',
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most the income from wealth plus ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus le rendement de la fortune plus ${chf(extra)} (${chf(cap)})${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens der Vermögensertrag plus ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo il reddito della sostanza più ${chf(extra)} (${chf(cap)}): ${chf(ded)}.`,
          ),
        ),
      );
    }
  }
  householdGiven('alimente-bezahlt', [hh.alimonyPaid], -1);
  householdGiven('kinderalimente-bezahlt', [hh.childSupportPaid], -1);

  // Insurance premiums and savings interest (§ 41 Abs. 2 and 3).
  {
    const tr = new Trace();
    const paid = Math.max(
      0,
      total(tr, [hh.healthPremiums, hh.accidentPremiums]) - total(tr, [hh.healthSubsidy]),
    );
    const all = paid + total(tr, [hh.lifeInsurancePremiums, hh.savingsInterest]);
    if (all > 0) {
      const ins = tr.p(A.insurance);
      tr.src(...(counted.length ? childSources : []));
      const contributing = figures.some((f) => f.contributes);
      const basic = couple ? ins.married : ins.other;
      const kids = ins.perChild * counted.length;
      const cap = contributing
        ? basic + kids
        : roundFranc((basic + kids) * (10_000 + ins.raiseBp), 10_000);
      const ded = Math.min(all, cap);
      notes.limit('insurance', A.insurance, 'versicherung', 'household', 'cap', all, cap, ded);
      const n = counted.length;
      const sumOf = (one: string, more: string) =>
        `${chf(basic)}${n ? ` + ${n} x ${chf(ins.perChild)} ${n > 1 ? more : one}` : ''}`;
      const more = (words: string) => (contributing ? '' : ` ${words} = ${chf(cap)}`);
      items.push(
        item(
          'versicherung',
          'household',
          tr,
          -ded,
          t(
            `Premiums${hh.healthSubsidy ? ' less the subsidy' : ''} and savings interest ${chf(all)}; at most ${sumOf('for a child', 'for children')}${more('and half as much again without a pension fund or pillar 3a')}: ${chf(ded)}.`,
            `Primes${hh.healthSubsidy ? ' moins le subside' : ''} et intérêts d’épargne ${chf(all)}${NB}; au plus ${sumOf('pour un enfant', 'pour les enfants')}${more('et la moitié en plus sans caisse de pension ni pilier 3a')}${NB}: ${chf(ded)}.`,
            `Prämien${hh.healthSubsidy ? ' minus die Prämienverbilligung' : ''} und Sparzinsen ${chf(all)}; höchstens ${sumOf('für ein Kind', 'für Kinder')}${more('und die Hälfte mehr ohne Pensionskasse und Säule 3a')}: ${chf(ded)}.`,
            `Premi${hh.healthSubsidy ? ' meno il sussidio' : ''} e interessi di risparmio ${chf(all)}; al massimo ${sumOf('per un figlio', 'per i figli')}${more('e la metà in più senza cassa pensione né pilastro 3a')}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Political parties (§ 41 Abs. 1 Bst. n): one maximum per return.
  if (hh.politicalParty) {
    const tr = new Trace();
    const paid = total(tr, [hh.politicalParty]);
    const max = tr.p(A.partyMax);
    const ded = Math.min(paid, max);
    notes.limit('party', A.partyMax, 'parteien', 'household', 'cap', paid, max, ded);
    if (ded > 0) {
      items.push(
        item(
          'parteien',
          'household',
          tr,
          -ded,
          t(
            `Paid ${chf(paid)}, at most ${chf(max)} for the return: ${chf(ded)}.`,
            `Payé ${chf(paid)}, au plus ${chf(max)} par déclaration${NB}: ${chf(ded)}.`,
            `Bezahlt ${chf(paid)}, höchstens ${chf(max)} pro Steuererklärung: ${chf(ded)}.`,
            `Pagato ${chf(paid)}, al massimo ${chf(max)} per dichiarazione: ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  // Childcare (§ 41 Abs. 1 Bst. d): a child under 14 living with you; both spouses, or the parent, work.
  const withCare = children
    .map((ch, i) => ({ ...ch, n: i + 1 }))
    .filter((ch) => ch.childcare && (ch.livesWithYou ?? true));
  if (withCare.length) {
    const working = couple
      ? figures.length === 2 && figures.every((f) => f.works)
      : figures.some((f) => f.works);
    if (!working) {
      notes.add(notes.notCounted, NOTE.childcareWork);
    } else {
      const tr = new Trace();
      const cap = tr.p(A.childcare);
      let ded = 0;
      const parts: string[] = [];
      for (const ch of withCare) {
        const under14 = under14Of(ch);
        if (under14 === false) {
          notes.add(notes.notCounted, NOTE.childcareOver14);
          continue;
        }
        if (under14 === undefined) notes.add(notes.assumptions, NOTE.under14);
        if (!couple && ch.custody === 'shared') {
          notes.add(notes.unverified, NOTE.childcareShared);
        }
        const paid = total(tr, [ch.childcare]);
        const v = Math.min(paid, cap);
        notes.limit(
          'childcare',
          A.childcare,
          'kinderbetreuung',
          `child${ch.n}`,
          'cap',
          paid,
          cap,
          v,
        );
        ded += v;
        parts.push(chf(v));
      }
      if (ded > 0) {
        items.push(
          item(
            'kinderbetreuung',
            'household',
            tr,
            -ded,
            t(
              `For each child under 14, what was paid, at most ${chf(cap)}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Par enfant de moins de 14 ans, ce qui a été payé, au plus ${chf(cap)}${NB}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Pro Kind unter 14 das Bezahlte, höchstens ${chf(cap)}: ${parts.join(' + ')} = ${chf(ded)}.`,
              `Per ogni figlio di meno di 14 anni l’importo pagato, al massimo ${chf(cap)}: ${parts.join(' + ')} = ${chf(ded)}.`,
            ),
          ),
        );
      }
    }
  }

  // Both spouses earn (§ 41 Abs. 1 Bst. c): off the lower earned income, at most that income.
  if (couple && figures.length === 2 && figures.every((f) => f.earned > 0)) {
    const tr = new Trace();
    const amount = tr.p(A.twoEarner);
    const lower = Math.min(...figures.map((f) => f.earned));
    const ded = twoEarnerDeduction(lower, amount);
    items.push(
      item(
        'zweitverdienst',
        'household',
        tr,
        -ded,
        t(
          `${chf(amount)}, at most the lower earned income (${chf(lower)}): ${chf(ded)}.`,
          `${chf(amount)}, au plus le revenu d’activité le plus bas (${chf(lower)})${NB}: ${chf(ded)}.`,
          `${chf(amount)}, höchstens das niedrigere Erwerbseinkommen (${chf(lower)}): ${chf(ded)}.`,
          `${chf(amount)}, al massimo il reddito da attività lucrativa più basso (${chf(lower)}): ${chf(ded)}.`,
        ),
      ),
    );
  }

  // Medical costs (§ 41 Abs. 1 Bst. k): above 5 % of the income after the other deductions.
  if (hh.medicalCosts) {
    const tr = new Trace().from(...items);
    const costs = total(tr, [hh.medicalCosts]);
    const base = items.reduce((s, i) => s + i.amount, 0);
    const bp = tr.p(A.medicalThresholdBp);
    const m = medicalDeduction(costs, base, bp);
    if (costs > 0) {
      notes.limit(
        'medical',
        A.medicalThresholdBp,
        'krankheit',
        'household',
        'threshold',
        costs,
        m.threshold,
        m.deduction,
      );
      notes.add(notes.unverified, NOTE.medicalBase);
      if (m.deduction === 0) notes.add(notes.notCounted, NOTE.medicalBelow);
      else {
        items.push(
          item(
            'krankheit',
            'household',
            tr,
            -m.deduction,
            t(
              `Costs ${chf(costs)} less 5 % of the income after the other deductions ${chf(base)}, ${chf(m.threshold)}: ${chf(m.deduction)}.`,
              `Frais ${chf(costs)} moins 5${NB}% du revenu après les autres déductions ${chf(base)}, ${chf(m.threshold)}${NB}: ${chf(m.deduction)}.`,
              `Kosten ${chf(costs)} minus 5 % des Einkommens nach den anderen Abzügen ${chf(base)}, ${chf(m.threshold)}: ${chf(m.deduction)}.`,
              `Spese ${chf(costs)} meno il 5 % del reddito dopo le altre deduzioni ${chf(base)}, ${chf(m.threshold)}: ${chf(m.deduction)}.`,
            ),
          ),
        );
      }
    }
  }

  // Donations (§ 41 Abs. 1 Bst. l): from CHF 100, at most 20 % of the income after §§ 33 to 41.
  if (hh.donations) {
    const tr = new Trace().from(...items);
    const gifts = total(tr, [hh.donations]);
    const base = items.reduce((s, i) => s + i.amount, 0);
    const p = tr.p(A.donations);
    const d = donationDeduction(gifts, base, p.shareBp, p.min);
    const limit = (kind: 'minimum' | 'cap', at: number) =>
      notes.limit('donations', A.donations, 'spenden', 'household', kind, gifts, at, d.deduction);
    if (gifts > 0) limit('minimum', p.min);
    if (gifts >= p.min) limit('cap', d.cap);
    if (d.deduction > 0) {
      items.push(
        item(
          'spenden',
          'household',
          tr,
          -d.deduction,
          t(
            `${chf(gifts)}, at most 20 % of the income after the other deductions ${chf(base)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
            `${chf(gifts)}, au plus 20${NB}% du revenu après les autres déductions ${chf(base)} (${chf(d.cap)})${NB}: ${chf(d.deduction)}.`,
            `${chf(gifts)}, höchstens 20 % des Einkommens nach den anderen Abzügen ${chf(base)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
            `${chf(gifts)}, al massimo il 20 % del reddito dopo le altre deduzioni ${chf(base)} (${chf(d.cap)}): ${chf(d.deduction)}.`,
          ),
        ),
      );
    } else if (gifts > 0 && gifts < p.min) notes.add(notes.notCounted, NOTE.donationsMin);
  }

  // The Reineinkommen: what the pensioners' limits are measured on.
  const net = items.reduce((s, i) => s + i.amount, 0);

  // Sozialabzüge: the children (§ 43 Abs. 1 Bst. a).
  if (counted.length) {
    const tr = new Trace().src(...childSources);
    const per = tr.p(A.child);
    const each = counted.map((ch) => (ch.weight === 1 ? per : roundFranc(per, 2)));
    const ded = roundFranc(each.reduce((s, a) => s + a, 0));
    const parts = each.map((a) => chf(a)).join(' + ');
    items.push(
      item(
        'kinderabzug',
        'household',
        tr,
        -ded,
        t(
          `For each child ${chf(per)}, half with joint authority and no child support: ${parts} = ${chf(ded)}.`,
          `Par enfant ${chf(per)}, la moitié en autorité conjointe sans contribution d’entretien${NB}: ${parts} = ${chf(ded)}.`,
          `Pro Kind ${chf(per)}, die Hälfte bei gemeinsamer Sorge ohne Unterhaltsbeiträge: ${parts} = ${chf(ded)}.`,
          `Per ogni figlio ${chf(per)}, la metà con autorità congiunta senza alimenti: ${parts} = ${chf(ded)}.`,
        ),
      ),
    );
  }

  // Pensioners with a low income (§ 43 Abs. 1 Bst. f). For part of a year, the full year's in
  // proportion to the days (§ 43 Abs. 2).
  const pensioner = people.some((p) => (p.pensionAvs?.value ?? 0) > 0);
  const yearNet = run ? run.year.icc!.netIncome.amount : net;
  if (pensioner && run) {
    const full = run.year.icc!.items.find((i) => i.code === 'rentnerabzug');
    const s = yearShare(full, run.py, SO_PART_YEAR.sources.social);
    if (s) items.push(item('rentnerabzug', 'household', s.trace, s.amount, s.how));
  } else if (pensioner) {
    const tr = new Trace().from(...items.filter((i) => i.code !== 'kinderabzug'));
    const limits = tr.p(A.pensioner);
    const limit = divisor === 19 ? limits.couple : limits.other;
    const ded = pensionerDeduction(net, limit, limits.max);
    if (ded > 0) {
      notes.add(notes.assumptions, NOTE.pensioner);
      items.push(
        item(
          'rentnerabzug',
          'household',
          tr,
          -ded,
          t(
            `${chf(limit)} less the net income ${chf(net)}, at most ${chf(limits.max)}: ${chf(ded)}.`,
            `${chf(limit)} moins le revenu net ${chf(net)}, au plus ${chf(limits.max)}${NB}: ${chf(ded)}.`,
            `${chf(limit)} minus das Reineinkommen ${chf(net)}, höchstens ${chf(limits.max)}: ${chf(ded)}.`,
            `${chf(limit)} meno il reddito netto ${chf(net)}, al massimo ${chf(limits.max)}: ${chf(ded)}.`,
          ),
        ),
      );
    }
  } else if (people.some((p) => (p.pensionOther?.value ?? 0) > 0)) {
    // A pension whose kind isn't known yet counts as an other one: it may be the AHV's.
    const { value: limits } = A.pensioner;
    if (net < (divisor === 19 ? limits.couple : limits.other))
      notes.add(notes.notCounted, NOTE.pensionerMaybe);
  }

  // Wealth (§§ 60 to 71).
  const wealthItems: Item[] = [];
  if (movableValue > 0) {
    notes.add(notes.notCounted, NOTE.meanValue);
    wealthItems.push(
      item(
        'wertschriften-vermoegen',
        'household',
        valueTr,
        movableValue,
        t(
          `Tax value ${wealthDay(run).en} of the accounts and securities: ${chf(movableValue)}.`,
          `Valeur fiscale ${wealthDay(run).fr} des comptes et titres${NB}: ${chf(movableValue)}.`,
          `Steuerwert der Konten und Wertschriften ${wealthDay(run).de}: ${chf(movableValue)}.`,
          `Valore fiscale di conti e titoli ${wealthDay(run).it}: ${chf(movableValue)}.`,
        ),
      ),
    );
  }
  const asset = (code: RubricCode, amounts: readonly (Amount | undefined)[], sign: 1 | -1) => {
    if (!amounts.some(Boolean)) return;
    const tr = new Trace();
    const value = total(tr, amounts);
    if (value > 0) wealthItems.push(item(code, 'household', tr, sign * value, given(value)));
  };
  asset('bargeld', [hh.cash], 1);
  asset('lebensversicherung', [hh.lifeInsuranceValue], 1);
  asset('fahrzeuge', [hh.vehicles], 1);
  asset('uebriges-vermoegen', [hh.otherAssets], 1);
  if (home?.value) {
    const tr = new Trace().from(home.value).src(...home.value.sources);
    wealthItems.push(item('liegenschaft', 'household', tr, home.value.amount, home.value.how));
  }
  const equity = addParts(figures.map((f) => f.business?.equity));
  if (equity) {
    wealthItems.push(
      item(SO_BUSINESS_WEALTH, 'household', equity.trace, equity.amount, equity.how),
    );
  }
  asset('schulden', [hh.debts], -1);
  {
    // § 71: couples, and parents who live alone with children they have the deduction for.
    const family = couple || counted.some((ch) => ch.livesWithYou);
    const reinvermoegen = wealthItems.reduce((s, i) => s + i.amount, 0);
    const tr = new Trace();
    const wf = tr.p(A.wealthFree);
    // Twice for a pensioner with a low income and at most CHF 200,000 (Abs. 2, VVStG § 36).
    const limits = A.pensioner.value;
    const doubled =
      pensioner &&
      yearNet < (family ? limits.couple : limits.other) &&
      reinvermoegen <= A.wealthFreeDoubledTo.value;
    const times = doubled ? 2 : 1;
    if (doubled) tr.src(A.wealthFreeDoubledTo.source);
    const basic = (family ? wf.family : wf.other) * times;
    const twice = (l: 'en' | 'fr' | 'de' | 'it') =>
      doubled
        ? {
            en: ', twice as a pensioner with a low income',
            fr: ', deux fois comme rentier à revenu modeste',
            de: ', verdoppelt bei ungenügendem Reineinkommen',
            it: ', il doppio come pensionato con reddito basso',
          }[l]
        : '';
    wealthItems.push(
      item(
        'freibetrag',
        'household',
        tr,
        -basic,
        t(
          `${couple ? 'Married couple taxed together' : family ? 'Parent living alone with children' : 'Other taxpayers'}${twice('en')}: ${chf(basic)}.`,
          `${couple ? 'Couple marié imposé ensemble' : family ? 'Parent vivant seul avec ses enfants' : 'Autres contribuables'}${twice('fr')}${NB}: ${chf(basic)}.`,
          `${couple ? 'Gemeinsam besteuertes Ehepaar' : family ? 'Allein mit Kindern lebend' : 'Andere Steuerpflichtige'}${twice('de')}: ${chf(basic)}.`,
          `${couple ? 'Coppia sposata tassata insieme' : family ? 'Genitore che vive solo con i figli' : 'Altri contribuenti'}${twice('it')}: ${chf(basic)}.`,
        ),
      ),
    );
    if (counted.length) {
      const trc = new Trace().src(...childSources);
      trc.p(A.wealthFree);
      if (doubled) trc.src(A.wealthFreeDoubledTo.source);
      const each = counted.map((ch) => wf.perChild * ch.weight * times);
      const ded = each.reduce((s, a) => s + a, 0);
      const parts = each.map((a) => chf(a)).join(' + ');
      wealthItems.push(
        item(
          'freibetrag-kinder',
          'household',
          trc,
          -ded,
          t(
            `${chf(wf.perChild)} for each child, half when the child deduction is split${twice('en')}: ${parts} = ${chf(ded)}.`,
            `${chf(wf.perChild)} par enfant, la moitié si la déduction pour enfants est partagée${twice('fr')}${NB}: ${parts} = ${chf(ded)}.`,
            `${chf(wf.perChild)} pro Kind, die Hälfte bei geteiltem Kinderabzug${twice('de')}: ${parts} = ${chf(ded)}.`,
            `${chf(wf.perChild)} per ogni figlio, la metà se la deduzione per i figli è divisa${twice('it')}: ${parts} = ${chf(ded)}.`,
          ),
        ),
      );
    }
  }

  const status = (lines: readonly Line[]) => ({
    estimates: lines.some((l) => l.estimates?.includes('input-estimate'))
      ? [{ id: 'input-estimate', what: ESTIMATE_TEXT['input-estimate'] }]
      : [],
    needsOk: lines.filter((l) => l.needsOk).length,
    complete: !lines.some((l) => l.incomplete),
    incomplete: lines.filter((l) => l.incomplete).map((l) => l.label),
  });
  const base = {
    canton: 'SO' as const,
    taxYear: input.taxYear,
    commune: communeRef(commune),
    assumptions: notes.assumptions,
    notCounted: notes.notCounted,
  };
  if (notes.unsupported.length) {
    return {
      ...base,
      ...status([...items, ...wealthItems]),
      unsupported: notes.unsupported,
      icc: null,
      ifd: null,
      total: null,
      unverifiedRules: [],
      limits: notes.limits,
    };
  }

  // In the law's order, person 1 before person 2 (the sort is stable).
  const order: readonly string[] = RUBRIC_ORDER;
  const byForm = (x: Item, y: Item) => order.indexOf(x.code) - order.indexOf(y.code);
  const federalItems = joinItems(federalLines(items, own)).sort(byForm);
  items.splice(0, items.length, ...joinItems(items));
  items.sort(byForm);
  wealthItems.sort(byForm);
  const icc = assess({
    taxYear: input.taxYear,
    commune,
    divisor,
    ...(alone ? { divisorSources: childSources } : {}),
    adults: couple ? 2 : 1,
    ...(church ? { church } : {}),
    ...(run ? { run } : {}),
    incomeItems: items,
    wealthItems,
  });

  // The federal tax (./ifd.ts): the same income lines, the federal deductions. Who counts the
  // children follows the federal rules (circular 30): in full, half in shared custody without
  // child support, not for the parent who pays it.
  const sharedAlone = !couple && children.some((ch) => ch.custody === 'shared');
  const support = sharedAlone ? input.childSupport : undefined;
  const federalSources =
    support === 'receives'
      ? [`${CIRCULAR30} p. 24 and 33 (ch. 13.4.2, 14.5)`]
      : support === 'pays'
        ? [`${CIRCULAR30} p. 24, 32 and 33 (ch. 13.4.2, 14.5)`]
        : support === 'none' && input.ifdParentalScale !== undefined
          ? [`${CIRCULAR30} p. 19, 24 and 32 (ch. 10.2, 13.4.2, 14.4)`]
          : [];
  const federalChildren: FederalChild[] = [];
  for (const ch of children) {
    const under14 = under14Of(ch);
    const child = {
      livesWithYou: ch.livesWithYou ?? true,
      ...(under14 !== undefined ? { under14 } : {}),
      ...(ch.childcare ? { childcare: ch.childcare } : {}),
    };
    if (couple || ch.custody === 'full' || input.childSupport === 'receives') {
      federalChildren.push({ weight: 1, ...child });
    } else if (input.childSupport === 'none') {
      federalChildren.push({ weight: 0.5, ...child });
    }
  }
  const federalHome = home ? homeLinesOf(home, 'ifd') : [];
  const federal = federalReturn(
    {
      input,
      ...(run ? { run } : {}),
      couple,
      incomeItems: withHome(
        federalItems.filter((i) => INCOME.has(i.code) && i.code !== RENTAL),
        federalHome,
        RENTAL,
      ),
      inFull: withHome(
        federalItems.filter((i) => IN_FULL.has(i.code)),
        federalHome,
        UPKEEP,
      ),
      children: federalChildren,
      childSources: federalSources,
      wealthIncome: movableIncome + (home?.gross.ifd ?? 0),
    },
    people.map((p) => ({
      input: p,
      earnings: items.filter((i) => i.person === p.id && EARNED.has(i.code)),
      business: figures.find((f) => f.id === p.id)?.business,
    })),
  );
  const ifd = federal.ifd;
  for (const x of federal.notes.notCounted) notes.add(notes.notCounted, x);
  const lines = [...new Set<Line>([...items, ...wealthItems, ...(ifd?.items ?? [])])];
  return {
    ...base,
    ...status(lines),
    unsupported: [...federal.notes.unsupported],
    icc,
    ifd,
    total: ifd ? icc.taxes.total.amount + ifd.tax.amount : null,
    unverifiedRules: [
      NOTE.rounding,
      NOTE.multipliers,
      ...notes.unverified,
      ...federal.notes.unverified,
    ],
    limits: bothTaxes(notes.limits, [
      ...federal.notes.limits,
      ...(home && ifd ? homeLimits(home, 'ifd', UPKEEP) : []),
    ]),
  };
}

/** The lines of the home its owners live in. */
const RENTAL = 'mietwert' satisfies RubricCode;
const UPKEEP = 'liegenschaft-unterhalt' satisfies RubricCode;

/** The home's income and upkeep in one tax, on their lines. */
function homeLinesOf(home: HomeFigures, tax: 'icc' | 'ifd'): Item[] {
  const { rental, upkeep } = home[tax];
  const on = (code: typeof RENTAL | typeof UPKEEP, l: Line | undefined) =>
    l ? [item(code, 'household', new Trace().from(l).src(...l.sources), l.amount, l.how)] : [];
  return [...on(RENTAL, rental), ...on(UPKEEP, upkeep)];
}

/** The items of one tax with the home's own line in it, if there is a home. */
const withHome = (items: readonly Item[], home: readonly Item[], code: string): Item[] => [
  ...items,
  ...home.filter((i) => i.code === code),
];

/** ESTV circular 30 on the taxation of spouses and the family: separated parents, the scales. */
const CIRCULAR30 = 'ch-na-circulaire-30-epoux-famille';
/**
 * Deductions in full in both taxes: buy-ins paid directly, alimony and child support paid, the costs
 * of managing securities, and a business's losses of earlier years (each tax with its own).
 */
const IN_FULL = new Set<string>([
  'alimente-bezahlt',
  'kinderalimente-bezahlt',
  'bvg-einkauf',
  'vermoegensverwaltung',
  'verluste',
]);
/** The income that counts as earned for the federal two-earner deduction: salaries, allowances. */
const EARNED = new Set<string>(['lohn', 'nebenerwerb', 'ersatz-alv', 'ersatz-taggeld']);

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

/** Every computed line of a result, for checks and for the explanation tree. */
export function allLines(r: Pick<SoTaxResult, 'icc'> & { ifd?: SoTaxResult['ifd'] }): Line[] {
  const f = r.ifd;
  const federal: Line[] = f
    ? [
        ...f.items,
        f.grossIncome,
        f.totalDeductions,
        f.baseIncome,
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
    x.netIncome,
    x.socialDeductions,
    x.taxableIncome,
    ...x.wealth.items,
    x.wealth.grossWealth,
    x.wealth.taxableWealth,
    x.taxes.simpleIncome,
    x.taxes.simpleWealth,
    x.taxes.simple,
    x.taxes.cantonal,
    x.taxes.communal,
    ...(x.taxes.church ? [x.taxes.church] : []),
    x.taxes.personal,
    x.taxes.total,
    ...federal,
  ];
}
