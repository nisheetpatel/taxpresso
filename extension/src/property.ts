// A property in Geneva (SPEC.md section 1, the owner's decision of 14 October 2026), and in the other
// cantons the home its owners live in (rules-ch, property/home.ts): what the extension says about it
// beside the engine. Simple first (docs/design/simple.md): no card and no field of its own; the
// facts are sentences in "About you" (journey.ts), the documents go through the documents flow, and
// the figures come from documents or from the user's own words.
import type { HomeResult, Item, Line, OwnHomeLaw, Text } from '@taxpresso/rules-ch';
import type { TaxResult } from '@taxpresso/rules-ge';
import { ownsPropertyAbroad } from './abroad.js';
import { PROPERTY_KINDS } from './kinds.js';
import type { Workspace } from './workspace.js';

/** The answers that put a property outside the simple case (the questionnaire says so). */
const OUTSIDE = new Set(['other_canton', 'several', 'other']);

/**
 * The household said it owns real estate in Switzerland (Geneva), the simple case Taxpresso
 * prepares or still to be answered, or has one of its documents.
 */
export function ownsPropertyInGeneva(ws: Workspace): boolean {
  if (ws.canton().canton?.code !== 'GE') return false;
  const answers = ws.snapshot().answers;
  const special = answers.get('profile.special|household');
  if (Array.isArray(special) && special.includes('real_estate')) {
    const what = answers.get('profile.swiss_property|household');
    return typeof what !== 'string' || !OUTSIDE.has(what);
  }
  return ws.activeDocuments().some((d) => d.kind !== undefined && PROPERTY_KINDS.has(d.kind));
}

/** The home answers of a canton other than Geneva that aren't the home its owners live in. */
const NOT_THE_HOME = new Set(['let', 'other_canton', 'several', 'abroad', 'other']);

/**
 * The household said it owns real estate, in a canton whose rules compute the home its owners live
 * in, and that home is what it owns or is still to be answered; or it has one of its documents.
 */
export function ownsHome(ws: Workspace): boolean {
  if (!homeLaw(ws)) return false;
  const answers = ws.snapshot().answers;
  const special = answers.get('profile.special|household');
  if (Array.isArray(special) && special.includes('real_estate')) {
    const what = answers.get('profile.swiss_property|household');
    return typeof what !== 'string' || !NOT_THE_HOME.has(what);
  }
  return ws.activeDocuments().some((d) => d.kind !== undefined && PROPERTY_KINDS.has(d.kind));
}

/** A property the household's canton computes: in Geneva, or the home its owners live in. */
export const ownsProperty = (ws: Workspace): boolean => ownsPropertyInGeneva(ws) || ownsHome(ws);

/**
 * What the household owns, for the ordinary assessment after tax at source (./planning.ts): the
 * rental value or rent of the year, and the tax value less every debt, a floor of the net wealth.
 * From the tax as computed, so an amount is absent until its value is known, and for a property
 * Taxpresso can't prepare. Undefined when they own none.
 */
export function ownedProperty(
  ws: Workspace,
): { incomeCentimes?: number; netCentimes?: number; abroad?: true } | undefined {
  const { answers } = ws.snapshot();
  const special = answers.get('profile.special|household');
  const said = Array.isArray(special) && special.includes('real_estate');
  const what = answers.get('profile.swiss_property|household');
  const here = (said && what !== 'abroad') || ownsProperty(ws);
  const abroad = (said && what === 'abroad') || ownsPropertyAbroad(ws);
  if (!here && !abroad) return undefined;
  const r = ws.estimate().result as (TaxResult & { home?: HomeResult }) | null;
  const most = (lines: (Line | undefined)[]): number | undefined => {
    const amounts = lines.flatMap((l) => (l ? [l.amount] : []));
    return amounts.length ? Math.max(...amounts) : undefined;
  };
  // Geneva's property lines by their rubric: 15.10 the home's rental value, 15.20 the rents.
  const rubric = (lines?: readonly Item[]) =>
    (lines ?? []).filter((i) => i.code === '15.10' || i.code === '15.20');
  const from = here ? r?.property : r?.abroad;
  const income = r?.home
    ? most([r.home.icc.rental, r.home.ifd.rental])
    : most([...rubric(from?.icc), ...rubric(from?.ifd)]);
  const value = r?.home?.value?.amount ?? (here ? most(rubric(from?.wealth)) : undefined);
  const loan = answers.get('profile.swiss_property_loan|household');
  const { h } = ws.planHousehold();
  const debts = (h.other ? h.other.known : h.known)?.household?.debts?.value;
  const owed = debts ?? (loan === false ? 0 : undefined);
  return {
    ...(income !== undefined ? { incomeCentimes: income } : {}),
    ...(value !== undefined && owed !== undefined ? { netCentimes: value - owed } : {}),
    ...(here ? {} : { abroad: true as const }),
  };
}

function homeLaw(ws: Workspace): OwnHomeLaw | undefined {
  return ws.canton().canton?.rules.home;
}

/**
 * A fact of "About you" about the property in Geneva, in every language: one short sentence, why in
 * a few more words (behind "Why?" on the dashboard), and its source.
 */
export interface PropertyFact {
  id: 'property';
  text: Required<Text>;
  why?: Required<Text>;
  source: string;
  estimate?: true;
}

const NB = '\u00a0';

/** Outside the simple case: one short sentence; the engine's reason goes behind "Why?". */
const EFFORT_SHORT: Required<Text> = {
  en: 'The taux d’effort lowers your home’s rental value, by an amount Taxpresso can’t work out yet.',
  fr: `Le taux d’effort réduit la valeur locative de votre logement, d’un montant que Taxpresso ne sait pas encore calculer.`,
  de: 'Der taux d’effort senkt den Eigenmietwert deiner Wohnung, um einen Betrag, den Taxpresso noch nicht berechnen kann.',
  it: 'Il taux d’effort riduce il valore locativo della tua abitazione, di un importo che Taxpresso non sa ancora calcolare.',
};
const CANT_SHORT: Required<Text> = {
  en: 'Taxpresso can’t prepare your property in Geneva yet.',
  fr: 'Taxpresso ne peut pas encore préparer votre immeuble à Genève.',
  de: 'Taxpresso kann deine Liegenschaft in Genf noch nicht vorbereiten.',
  it: 'Taxpresso non può ancora preparare il tuo immobile a Ginevra.',
};

/** CHF 1'234, in whole francs, the Swiss way, for the sentences (the engine's lines have the cents). */
const francs = (centimes: number) =>
  `CHF${NB}${String(Math.round(Math.abs(centimes) / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '’')}`;

/**
 * "About you" for a household with a property in Geneva: where it is declared, and behind "Why?" its
 * figures (its value after the abattement, its rental value or rents); or, when Taxpresso can't
 * prepare it, that it can't, with the engine's own reason behind "Why?". Nothing without one.
 */
export function propertyFacts(ws: Workspace): PropertyFact[] {
  if (ownsHome(ws)) return homeFacts(ws);
  if (!ownsPropertyInGeneva(ws)) return [];
  const r = ws.estimate().result as TaxResult | null;
  // Outside the simple case (fail closed): the engine's reason, in its words.
  const stopped = (r?.unsupported ?? []).filter((u) =>
    /property in Geneva|home in Geneva|home’s rental value|rental value of a home its owner/i.test(
      u.en,
    ),
  );
  if (stopped.length) {
    return stopped.map((u) => ({
      id: 'property' as const,
      text: /taux d’effort/.test(u.en) ? EFFORT_SHORT : CANT_SHORT,
      why: { en: u.en, fr: u.fr, de: u.de ?? u.en, it: u.it ?? u.en },
      source: 'ge-na-law-lipp art. 24 and 50 let. e; ge-2025-guide-declaration-pp p. 32 to 35',
    }));
  }
  const p = r?.property;
  if (!p) return [];
  const own = p.use === 'own_home';
  const code = own ? '15.10' : '15.20';
  const value = p.wealth.find((i) => i.code === code);
  const income = p.icc.find((i) => i.code === code);
  const rentalIfd = p.ifd.find((i) => i.code === code);
  const estimate = [value, income].some(
    (l) => l?.estimates?.includes('input-estimate') || l?.needsOk,
  );
  const pct = p.abattementBp !== undefined ? String(p.abattementBp / 100) : undefined;
  const parts = {
    en: [
      value
        ? `its value ${francs(value.amount)}${own && pct ? ` (after the ${pct} % abattement)` : ''}`
        : '',
      income
        ? own
          ? `its rental value ${francs(rentalIfd?.amount ?? income.amount)}, ${francs(income.amount)} for the cantonal tax`
          : `its rents ${francs(income.amount)}`
        : '',
    ],
    fr: [
      value
        ? `sa valeur ${francs(value.amount)}${own && pct ? ` (après l’abattement de ${pct}${NB}%)` : ''}`
        : '',
      income
        ? own
          ? `sa valeur locative ${francs(rentalIfd?.amount ?? income.amount)}, ${francs(income.amount)} pour l’impôt cantonal`
          : `ses loyers ${francs(income.amount)}`
        : '',
    ],
    de: [
      value
        ? `ihr Wert ${francs(value.amount)}${own && pct ? ` (nach dem abattement von ${pct} %)` : ''}`
        : '',
      income
        ? own
          ? `ihr Eigenmietwert ${francs(rentalIfd?.amount ?? income.amount)}, ${francs(income.amount)} für die Kantonssteuer`
          : `die Mieten ${francs(income.amount)}`
        : '',
    ],
    it: [
      value
        ? `il suo valore ${francs(value.amount)}${own && pct ? ` (dopo l’abattement del ${pct} %)` : ''}`
        : '',
      income
        ? own
          ? `il suo valore locativo ${francs(rentalIfd?.amount ?? income.amount)}, ${francs(income.amount)} per l’imposta cantonale`
          : `gli affitti ${francs(income.amount)}`
        : '',
    ],
  };
  const join = (lang: 'en' | 'fr' | 'de' | 'it') =>
    parts[lang].filter(Boolean).join({ en: ' and ', fr: ' et ', de: ' und ', it: ' e ' }[lang]);
  const text = own
    ? {
        en: 'Your home in Geneva is declared on annexe D (immeubles occupés par le propriétaire).',
        fr: 'Votre logement à Genève est déclaré à l’annexe D (immeubles occupés par le propriétaire).',
        de: 'Deine Wohnung in Genf wird in der annexe D deklariert (immeubles occupés par le propriétaire).',
        it: 'La tua abitazione a Ginevra si dichiara nell’annexe D (immeubles occupés par le propriétaire).',
      }
    : {
        en: 'Your property let in Geneva is declared on annexe D (immeubles locatifs ou loués).',
        fr: 'Votre immeuble loué à Genève est déclaré à l’annexe D (immeubles locatifs ou loués).',
        de: 'Deine vermietete Liegenschaft in Genf wird in der annexe D deklariert (immeubles locatifs ou loués).',
        it: 'Il tuo immobile affittato a Ginevra si dichiara nell’annexe D (immeubles locatifs ou loués).',
      };
  // Behind "Why?": its figures, and where they come from.
  const from = {
    en: 'the AFC’s figures for the year',
    fr: 'les chiffres de l’AFC pour l’année',
    de: 'die Zahlen der AFC für das Jahr',
    it: 'le cifre dell’AFC per l’anno',
  };
  const why = (lang: 'en' | 'fr' | 'de' | 'it') => {
    const figures = join(lang);
    if (!figures) return '';
    const head = figures.charAt(0).toUpperCase() + figures.slice(1);
    const are = { en: ': ', fr: `${NB}: `, de: ': ', it: ': ' }[lang];
    return `${head}${are}${from[lang]}.`;
  };
  const whyText = { en: why('en'), fr: why('fr'), de: why('de'), it: why('it') };
  return [
    {
      id: 'property',
      text,
      ...(whyText.en ? { why: whyText } : {}),
      source: own
        ? 'ge-2025-guide-declaration-pp p. 32 to 34; ge-na-law-lipp art. 24 al. 2 and 50 let. e'
        : 'ge-2025-guide-declaration-pp p. 34 and 35; ge-na-revenu-immobilier-page (Si vous louez votre bien)',
      ...(estimate ? { estimate: true as const } : {}),
    },
  ];
}

/**
 * "About you" for a household that owns the home it lives in, outside Geneva: where it goes on the
 * form, and behind "Why?" its figures; or, outside the simple case, that Taxpresso can't prepare it,
 * with the reason behind "Why?".
 */
function homeFacts(ws: Workspace): PropertyFact[] {
  const law = homeLaw(ws)!;
  const r = ws.estimate().result;
  const source = `${law.sources.rental}; ${law.sources.value}`;
  if (r?.homeRefused?.length) {
    return r.homeRefused.map((u) => ({
      id: 'property' as const,
      text: {
        en: 'Taxpresso can’t prepare your home yet.',
        fr: 'Taxpresso ne peut pas encore préparer votre logement.',
        de: 'Taxpresso kann dein Zuhause noch nicht vorbereiten.',
        it: 'Taxpresso non può ancora preparare la tua abitazione.',
      },
      why: { en: u.en, fr: u.fr, de: u.de ?? u.en, it: u.it ?? u.en },
      source,
    }));
  }
  const home = r?.home;
  if (!home) return [];
  const { value } = home;
  const icc = home.icc.rental;
  const ifd = home.ifd.rental;
  const two = icc && ifd && icc.amount !== ifd.amount;
  const why = (words: {
    value: string;
    rental: string;
    and: string;
    ifd: string;
    from: string;
  }) => {
    const parts = [
      value ? `${words.value} ${francs(value.amount)}` : '',
      icc
        ? `${words.rental} ${francs(icc.amount)}${two ? ` (${words.ifd} ${francs(ifd.amount)})` : ''}`
        : '',
    ].filter(Boolean);
    if (!parts.length) return '';
    const said = parts.join(words.and);
    return `${said.charAt(0).toUpperCase()}${said.slice(1)}. ${words.from}`;
  };
  const { rental, value: worth } = law.terms;
  const worked = law.rentalValues !== undefined;
  const whyText = {
    en: why({
      value: `its value for the wealth tax (${worth})`,
      rental: `its rental value (${rental})`,
      and: ' and ',
      ifd: 'for the federal tax',
      from: worked
        ? 'Taxpresso works the rental value out by the canton’s own rules.'
        : 'They come from your papers.',
    }),
    fr: why({
      value: `sa valeur pour l’impôt sur la fortune (${worth})`,
      rental: `sa valeur locative (${rental})`,
      and: ' et ',
      ifd: 'pour l’impôt fédéral',
      from: worked
        ? 'Taxpresso calcule la valeur locative selon les règles du canton.'
        : 'Ces chiffres viennent de vos papiers.',
    }),
    de: why({
      value: `sein Wert für die Vermögenssteuer (${worth})`,
      rental: `sein Eigenmietwert (${rental})`,
      and: ' und ',
      ifd: 'für die direkte Bundessteuer',
      from: worked
        ? 'Den Eigenmietwert rechnet Taxpresso nach den Regeln des Kantons aus.'
        : 'Die Zahlen stammen aus deinen Unterlagen.',
    }),
    it: why({
      value: `il suo valore per l’imposta sulla sostanza (${worth})`,
      rental: `il suo valore locativo (${rental})`,
      and: ' e ',
      ifd: 'per l’imposta federale',
      from: worked
        ? 'Taxpresso calcola il valore locativo secondo le regole del Cantone.'
        : 'Le cifre vengono dai tuoi documenti.',
    }),
  };
  const estimate = [value, icc].some((l) => l?.estimates?.includes('input-estimate') || l?.needsOk);
  return [
    {
      id: 'property',
      text: {
        en: `Your home is declared on ${law.form.en}.`,
        fr: `Votre logement se déclare dans ${law.form.fr}.`,
        de: `Dein Zuhause deklarierst du ${law.form.de}.`,
        it: `La tua abitazione si dichiara ${law.form.it}.`,
      },
      ...(whyText.en ? { why: whyText } : {}),
      source,
      ...(estimate ? { estimate: true as const } : {}),
    },
  ];
}

/** What the assistant asks for a home whose figures aren't in yet, outside Geneva. */
export function homeHint(ws: Workspace): string {
  const law = homeLaw(ws)!;
  const r = ws.estimate().result;
  const home = r?.home;
  if (r?.homeRefused?.length || (home?.value && home.icc.rental && home.ifd.rental)) return '';
  const loan = ws.snapshot().answers.get('profile.swiss_property_loan|household') === true;
  const worked = law.rentalValues !== undefined;
  const values = worked
    ? 'its value'
    : `its value and its rental value${law.federalValue ? ' (for the canton’s tax and for the federal tax)' : ''}`;
  const share = law.rentalShare
    ? ` The rental value to save is ${law.rentalShare.of.en}, not the lower one of their last return: Taxpresso takes the share off itself.`
    : '';
  const keys = [
    'plan.property_value',
    ...(worked ? [] : ['plan.property_rental_value']),
    ...(!worked && law.federalValue ? ['plan.property_rental_value_federal'] : []),
    ...(loan ? ['plan.mortgage_balance', 'plan.mortgage_interest'] : []),
  ].join(', ');
  return ` Their home’s figures come from its documents: ${law.letter.en}${loan ? ', and the mortgage statement' : ''}. Until they are in, ask roughly what their papers or last tax assessment give as ${values}${loan ? ', and roughly what they owe on the mortgage and its interest this year' : ''}, and save them with set_fact (${keys}, in francs): Taxpresso uses them as estimates.${share} Never ask for a rate or a flat deduction: Taxpresso works them out.`;
}

/**
 * What Claude asks for a property in Geneva whose figures aren't in yet: in plain words, saved as
 * estimates until its documents are in (docs/design/simple.md: never a technical figure). Empty
 * when the property's value is known or there is none.
 */
export function propertyHint(ws: Workspace): string {
  if (ownsHome(ws)) return homeHint(ws);
  if (!ownsPropertyInGeneva(ws)) return '';
  const r = ws.estimate().result as TaxResult | null;
  if (r?.property?.wealth.length) return '';
  const answers = ws.snapshot().answers;
  const let_ = answers.get('profile.swiss_property|household') === 'let';
  const loan = answers.get('profile.swiss_property_loan|household') === true;
  return ` Their property in Geneva’s figures come from its documents: the AFC’s letter with its tax value${let_ ? '' : ' and rental value'} (sent before 31 March; the avis de taxation immobilier shows them too)${let_ ? ', the management account (compte de gestion)' : ''}${loan ? ' and the mortgage statement' : ''}. Until they are in, ask roughly what their last tax notice gives as its value${let_ ? ' and the rent of the year' : ' and its rental value'}${loan ? ', and roughly what they owe on the mortgage and its interest this year' : ''}, and save them with set_fact (plan.property_value, ${let_ ? 'plan.property_rent' : 'plan.property_rental_value'}${loan ? ', plan.mortgage_balance, plan.mortgage_interest' : ''}, in francs): Taxpresso uses them as estimates. Never ask for the abattement, the flat rates or the taux d’effort: Taxpresso works them out.`;
}

/** What Claude reads in a property's documents (the reading step). */
export function propertyReadingHint(ws: Workspace): string {
  if (ownsHome(ws)) {
    const law = homeLaw(ws)!;
    const rental = law.rentalValues
      ? ''
      : ` and the rental value (${law.terms.rental})${law.federalValue ? ', the canton’s and the federal tax’s apart' : ''}`;
    return ` The home’s documents: from the letter, the value for the wealth tax (${law.terms.value})${rental}, as printed; from upkeep invoices and the owners’ association’s statement, only the deductible upkeep (repairs that keep the value, energy saving, building insurance, the renovation fund; never heating, hot water or works that add value).`;
  }
  if (!ownsPropertyInGeneva(ws)) return '';
  return ' The property in Geneva’s documents: from the AFC’s letter or avis de taxation immobilier, the tax value and the rental value for the year as printed (before any abattement); from upkeep invoices and the PPE charges statement, only the deductible upkeep (repairs that keep the value, energy saving, building insurance, the renovation fund, the impôt immobilier complémentaire billed; never heating, hot water or works that add value).';
}
