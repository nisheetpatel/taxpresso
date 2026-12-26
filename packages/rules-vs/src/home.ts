// The home its owners live in, in Valais (packages/rules-ch, property/home.ts has the engine): what
// Valais' documents say about it for the tax year 2026.
//
// The valeur locative is what the owner would pay as rent for similar rooms in a similar place,
// "estimée de manière raisonnable" (vs-2025-guide-declaration p. 15): the owner declares it on annex
// 2, and no letter gives it. The federal survey puts Valais at 60 % of the market rent, the same
// value for both taxes (vs-2026-afc-valeur-locative p. 5). So Taxpresso takes the one of the last
// assessment, as given. The valeur fiscale is the taxe cadastrale, at 100 % (guide p. 44; LF art. 55).
//
// The upkeep, chosen every year and for each property: the actual costs, or a flat 10 % of the
// rental value for a building at most ten years old at the start of the tax period, 20 % for an older
// one (RALF art. 16; the law refers to the federal rule, LF art. 28 al. 4). The guide counts the age
// at the end of the period (p. 18): a building that turns ten in the year follows the rule here, and
// the result says it.
//
// The commune's impôt foncier, 1 per mille of the valeur fiscale on 31 December, CHF 25 at least (LF
// art. 181), is billed apart. It counts with the actual costs, never on top of the flat rate (guide
// p. 17 and 18).
import {
  chf,
  homeKeys,
  perMilleTax,
  type Cited,
  type HomeTerms,
  type OwnHomeInput,
  type OwnHomeLaw,
} from '@taxpresso/rules-ch';
import { communeByBfs } from './communes.js';

const NB = '\u00a0';
const GUIDE = 'vs-2025-guide-declaration';
const FORM = 'vs-2025-form-personnes-physiques';
const LAW = 'vs-2026-law-loi-fiscale';
const RALF = 'vs-na-law-ralf';
const UPKEEP = `${RALF} art. 16 (p. 4); ${LAW} art. 28 al. 4 (p. 23); ${GUIDE} p. 17 and 18`;

/** The commune's impôt foncier: per mille of the valeur fiscale, and the least it takes. */
export const PROPERTY_TAX: Cited<{ perMille: number; min: number }> = {
  value: { perMille: 1, min: 2_500 },
  source: `${LAW} art. 181 (p. 105)`,
};

/** The commune's impôt foncier for the year, on the valeur fiscale. */
function propertyTax(home: OwnHomeInput, taxYear: number, commune: string | number) {
  const { perMille, min } = PROPERTY_TAX.value;
  const line = perMilleTax({
    home,
    rate: perMille,
    per: 1000,
    shown: String(perMille),
    sources: [PROPERTY_TAX.source],
    label: {
      en: 'Communal property tax (impôt foncier), billed apart',
      fr: 'Impôt foncier communal, facturé à part',
      de: 'Grundstücksteuer der Gemeinde (impôt foncier), separat in Rechnung gestellt',
      it: 'Imposta fondiaria comunale (impôt foncier), fatturata a parte',
    },
    place: communeByBfs(taxYear, Number(commune))?.name ?? '',
    value: 'valeur fiscale',
    owed: {
      en: 'owed by whoever owns the home on 31 December',
      fr: 'dû par le propriétaire au 31 décembre',
      de: 'geschuldet von der Person, der das Zuhause am 31. Dezember gehört',
      it: 'dovuta da chi è proprietario dell’abitazione al 31 dicembre',
    },
  });
  if (!line || line.amount >= min) return line;
  return {
    ...line,
    amount: min,
    how: {
      en: `${line.how.en} The commune takes ${chf(min)} at least.`,
      fr: `${line.how.fr} La commune prend au moins ${chf(min)}.`,
      de: `${line.how.de} Die Gemeinde nimmt mindestens ${chf(min)}.`,
      it: `${line.how.it} Il comune prende almeno ${chf(min)}.`,
    },
  };
}

/** The rental value rests on the owner's own reasonable estimate. */
export const VS_RENTAL_VALUE = {
  en: 'Your rental value (valeur locative) counts as you gave it. In Valais no letter sets it: it is what you would pay to rent a similar home nearby, and the tax office can take another figure.',
  fr: 'Votre valeur locative compte telle que vous l’avez donnée. En Valais, aucun document ne la fixe : c’est ce que vous paieriez pour louer un logement semblable dans une situation semblable, et l’autorité fiscale peut retenir un autre montant.',
  de: 'Dein Eigenmietwert (valeur locative) zählt so, wie du ihn angegeben hast. Im Wallis setzt ihn kein Schreiben fest: Er ist, was du für ein ähnliches Zuhause in ähnlicher Lage an Miete bezahlen würdest, und die Steuerverwaltung kann einen anderen Betrag nehmen.',
  it: 'Il tuo valore locativo (valeur locative) conta così come l’hai indicato. In Vallese nessun documento lo fissa: è quanto pagheresti per affittare un’abitazione simile in una posizione simile, e l’autorità fiscale può prendere un altro importo.',
};

/** A building that turns ten in the year: the rule and the guide draw the line differently. */
export const VS_TURNS_TEN = {
  en: 'Your home turned ten this year. The canton’s rule (RALF art. 16) counts its age at the start of the year and gives it a flat upkeep deduction of 10 %; the guide counts it at the end, which would give 20 %. Taxpresso follows the rule, so your tax may come out a little lower.',
  fr: `Votre logement a eu dix ans cette année. Le règlement cantonal (RALF art. 16) compte son âge au début de l’année et lui donne un forfait d’entretien de 10${NB}%${NB}; le guide le compte à la fin, ce qui donnerait 20${NB}%. Taxpresso suit le règlement${NB}: votre impôt peut être un peu plus bas.`,
  de: 'Dein Zuhause ist dieses Jahr zehn Jahre alt geworden. Das kantonale Reglement (RALF Art. 16) zählt sein Alter am Jahresanfang und gibt ihm einen Pauschalabzug von 10 %; die Wegleitung zählt es am Jahresende, was 20 % ergäbe. Taxpresso folgt dem Reglement, deine Steuer kann also etwas tiefer ausfallen.',
  it: 'La tua abitazione ha compiuto dieci anni quest’anno. Il regolamento cantonale (RALF art. 16) ne conta l’età all’inizio dell’anno e le dà una deduzione forfettaria del 10 %; le istruzioni la contano alla fine, il che darebbe il 20 %. Taxpresso segue il regolamento, quindi la tua imposta può risultare un po’ più bassa.',
};

export const VS_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Valais',
    fr: 'le canton du Valais',
    de: 'der Kanton Wallis',
    it: 'il Canton Vallese',
  },
  terms: { rental: 'valeur locative', value: 'valeur fiscale', upkeep: 'frais d’entretien' },
  form: {
    en: 'the property annex (annexe 2, état et rendements des immeubles)',
    fr: 'l’annexe 2 (état et rendements des immeubles)',
    de: 'im Anhang 2 (état et rendements des immeubles)',
    it: 'nell’allegato 2 (état et rendements des immeubles)',
  },
  letter: {
    en: 'your last tax return, annex 2',
    fr: 'l’annexe 2 de votre dernière déclaration',
    de: 'der Anhang 2 deiner letzten Steuererklärung',
    it: 'l’allegato 2 della tua ultima dichiarazione',
  },
  sources: {
    rental: `${GUIDE} p. 15 (Valeur locative); ${FORM} p. 6 (annexe 2); vs-2026-afc-valeur-locative p. 5`,
    value: `${GUIDE} p. 44 (8.); ${LAW} art. 55 (p. 39)`,
    upkeep: UPKEEP,
  },
  flat: { value: { years: 10, young: 1000, old: 2000 }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  propertyTax,
  propertyTaxDeducted: { source: `${GUIDE} p. 17 (Frais d’exploitation); ${FORM} p. 7` },
  valuationHolds: true,
  notes: [
    {
      en: 'With the actual costs, VSTax also takes CHF 1,000 for the basic charges (waste, sewage, water, electricity, chimney sweep) without receipts, for the main home of its owner when it isn’t a flat in co-ownership (PPE). Taxpresso counts only the costs you gave.',
      fr: `Avec les frais effectifs, VSTax admet aussi CHF 1’000 pour l’ensemble des taxes de base (ordures, eaux usées, eau, électricité, ramonage) sans justificatifs, pour la résidence principale de son propriétaire, sauf en PPE. Taxpresso ne compte que les frais que vous avez donnés.`,
      de: 'Bei den effektiven Kosten lässt VSTax auch CHF 1’000 für alle Grundgebühren (Kehricht, Abwasser, Wasser, Strom, Kaminfeger) ohne Belege zu, für den selbst bewohnten Hauptwohnsitz, aber nicht für Stockwerkeigentum (PPE). Taxpresso zählt nur die Kosten, die du angegeben hast.',
      it: 'Con le spese effettive, VSTax ammette anche CHF 1’000 per tutte le tasse di base (rifiuti, acque reflue, acqua, elettricità, spazzacamino) senza giustificativi, per l’abitazione principale del proprietario, ma non per una proprietà per piani (PPE). Taxpresso conta solo le spese che hai indicato.',
    },
    {
      en: 'Taxpresso doesn’t count a reduction of the rental value for a home you no longer use in full (sous-utilisation). Ask the tax office about it.',
      fr: 'Taxpresso ne compte pas de réduction de la valeur locative pour un logement que vous n’utilisez plus entièrement (sous-utilisation). Renseignez-vous auprès de l’autorité fiscale.',
      de: 'Eine Kürzung des Eigenmietwerts für ein Zuhause, das du nicht mehr ganz nutzt (sous-utilisation), zählt Taxpresso nicht. Frag die Steuerverwaltung danach.',
      it: 'Taxpresso non conta una riduzione del valore locativo per un’abitazione che non usi più interamente (sous-utilisation). Informati presso l’autorità fiscale.',
    },
  ],
  unverified: (home, taxYear) => [
    VS_RENTAL_VALUE,
    ...(home.built !== undefined && taxYear - home.built === 10 ? [VS_TURNS_TEN] : []),
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Valeur fiscale (2920)', `${GUIDE} p. 44 (8.); ${FORM} p. 4`],
  'property.rental_value': ['Valeur locative', `${GUIDE} p. 15; ${FORM} p. 6 (annexe 2)`],
  'property.upkeep': ['Frais d’entretien effectifs', `${GUIDE} p. 16 and 17; ${FORM} p. 7`],
  'plan.property_value': ['Valeur fiscale (2920)', `${GUIDE} p. 44 (8.)`],
  'plan.property_rental_value': ['Valeur locative', `${GUIDE} p. 15`],
  'plan.mortgage_balance': ['Dettes privées (3800)', `${FORM} p. 4 and 10 (annexe 4)`],
  'plan.mortgage_interest': [
    'Intérêts passifs privés (1720)',
    `${FORM} p. 3 and 10 (annexe 4); ${LAW} art. 29 al. 1 let. a (p. 23)`,
  ],
};

/** The home's ledger keys, with the terms of Valais' annex 2. */
export const VS_HOME_KEYS = homeKeys(TERMS, false);
