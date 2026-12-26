// The home its owners live in, in Ticino (packages/rules-ch, property/home.ts has the engine): what
// Ticino's documents say about it for the tax year 2026.
//
// The valuation decision (decisione di stima) of the Ufficio di stima gives both figures: the valore
// di stima, taken at 100 % for the wealth tax (ti-2025-guide-istruzioni-pf-pdf p. 34;
// ti-2026-law-lt-640-100 art. 42, p. 20), and, on its calculation sheet (scheda di calcolo), the
// income value (reddito) the rental value comes from. The rental value of a main home is on average
// 60 to 70 % of the market rent and, "in mancanza di altri elementi utili al suo calcolo", as a rule
// 90 % of that income value (ti-2026-tariff-decreto-esecutivo-pf art. 1 cpv. 2, p. 1; the guide's
// example, p. 18: 90 % of 13,041 = 11,737). It is a rule of thumb, and the result says so: the office
// may go by comparable rents, and a luxury home counts for more (guide p. 18).
//
// One column for both taxes, one value and one choice of upkeep: the actual costs, or a flat 10 % of
// the rental value for a building of up to ten years, 20 % for an older one, for the canton and for
// the federal tax alike (ti-na-deductions-circolare-7-2024-immobili ch. 11, p. 13 and 14). The 2025
// form gives the 10 % to buildings finished on 31 December 2015 or later (ti-2025-form-modulo-7
// p. 1), a year stricter than the ten years at the start of the year of the federal ordinance
// (ch-na-ordonnance-frais-immeubles art. 5 al. 2, p. 3): a building that turns ten in the year
// follows the ordinance here, and the result says it.
//
// The communal imposta immobiliare, 1 per mille of the valore di stima at the end of the year, the
// same in every commune (ti-2026-law-lt-640-100 art. 291 and 293, p. 82), counts with the actual
// costs (circular ch. 3.3.1, p. 6). No document of the canton has a deduction for rooms no longer
// used (docs/sources/ti/NOTES.md, "Own home").
import {
  homeKeys,
  perMilleTax,
  type Cited,
  type HomeTerms,
  type OwnHomeInput,
  type OwnHomeLaw,
} from '@taxpresso/rules-ch';

const NB = '\u00a0';
const GUIDE = 'ti-2025-guide-istruzioni-pf-pdf';
const LAW = 'ti-2026-law-lt-640-100';
const DECREE = 'ti-2026-tariff-decreto-esecutivo-pf';
const CIRCULAR = 'ti-na-deductions-circolare-7-2024-immobili';
const MODULO7 = 'ti-2025-form-modulo-7';
const UPKEEP = `${CIRCULAR} ch. 11 (p. 13 and 14); ${GUIDE} p. 19 (5.5)`;

/** The communal imposta immobiliare, in per mille of the valore di stima. */
export const PROPERTY_TAX: Cited<number> = {
  value: 1,
  source: `${LAW} art. 291 and 293 (p. 82)`,
};

/** The commune's imposta immobiliare for the year, on the valuation decision's value. */
function propertyTax(home: OwnHomeInput, _taxYear: number, commune: string | number) {
  return perMilleTax({
    home,
    rate: PROPERTY_TAX.value,
    per: 1000,
    shown: String(PROPERTY_TAX.value),
    sources: [PROPERTY_TAX.source],
    label: {
      en: 'Communal property tax (imposta immobiliare), billed apart',
      fr: 'Impôt immobilier communal (imposta immobiliare), facturé à part',
      de: 'Liegenschaftssteuer der Gemeinde (imposta immobiliare), separat in Rechnung gestellt',
      it: 'Imposta immobiliare comunale, fatturata a parte',
    },
    place: String(commune),
    value: 'valore di stima',
    owed: {
      en: 'owed by whoever owns the home at the end of the year',
      fr: 'dû par le propriétaire à la fin de l’année',
      de: 'geschuldet von der Person, der das Zuhause am Ende des Jahres gehört',
      it: 'dovuta da chi è proprietario dell’abitazione alla fine dell’anno',
    },
  });
}

/** The 90 % is a rule of thumb: the office can set another rental value. */
export const TI_RULE_OF_THUMB = {
  en: 'Ticino puts the rental value of a main home at 60 to 70 % of a market rent and, as a rule, at 90 % of the income value (reddito) on the calculation sheet. Taxpresso takes the 90 %. The tax office may set another figure from similar rents, and a higher one for a luxury home. If your last tax assessment shows another rental value, expect that one.',
  fr: `Le Tessin fixe la valeur locative d’un logement principal à 60${NB}à${NB}70${NB}% d’un loyer du marché et, en règle générale, à 90${NB}% du revenu (reddito) de la feuille de calcul. Taxpresso prend les 90${NB}%. L’office peut retenir un autre montant d’après des loyers comparables, et un montant plus élevé pour un logement de luxe. Si votre dernière taxation montre une autre valeur locative, attendez-vous à celle-là.`,
  de: 'Das Tessin setzt den Eigenmietwert der Hauptwohnung auf 60 bis 70 % einer Marktmiete fest und in der Regel auf 90 % des Ertragswerts (reddito) auf dem Berechnungsblatt. Taxpresso nimmt die 90 %. Das Steueramt kann aufgrund ähnlicher Mieten einen anderen Betrag festlegen, und für ein luxuriöses Zuhause einen höheren. Zeigt deine letzte Veranlagung einen anderen Eigenmietwert, rechne mit diesem.',
  it: 'Il Ticino fissa il valore locativo dell’abitazione primaria al 60-70 % di una pigione di mercato e, di regola, al 90 % del reddito della scheda di calcolo. Taxpresso prende il 90 %. L’ufficio può stabilire un altro importo in base a pigioni simili, e uno più alto per un’abitazione di lusso. Se la tua ultima tassazione indica un altro valore locativo, aspettati quello.',
};

/** A building that turns ten in the year: the form's date and the federal ordinance differ. */
export const TI_TURNS_TEN = {
  en: 'Your home turned ten this year. Ticino gives a flat upkeep deduction of 10 % to a building of up to ten years and 20 % to an older one. Counted at the start of the year, as the federal ordinance does, yours has 10 %; the date on the 2025 form, moved on by a year, would give 20 %. Taxpresso takes the 10 %, so your tax may come out a little lower.',
  fr: `Votre logement a eu dix ans cette année. Le Tessin accorde un forfait d’entretien de 10${NB}% à un bâtiment de dix ans au plus et de 20${NB}% à un plus ancien. Compté au début de l’année, comme dans l’ordonnance fédérale, le vôtre a 10${NB}%${NB}; la date du formulaire 2025, décalée d’un an, donnerait 20${NB}%. Taxpresso prend les 10${NB}%${NB}: votre impôt peut être un peu plus bas.`,
  de: 'Dein Zuhause ist dieses Jahr zehn Jahre alt geworden. Das Tessin gibt einem bis zu zehn Jahre alten Gebäude einen Pauschalabzug von 10 %, einem älteren 20 %. Am Jahresanfang gezählt, wie in der Bundesverordnung, sind es bei dir 10 %; das Datum auf dem Formular 2025, um ein Jahr verschoben, ergäbe 20 %. Taxpresso nimmt die 10 %, deine Steuer kann also etwas tiefer ausfallen.',
  it: 'La tua abitazione ha compiuto dieci anni quest’anno. Il Ticino concede una deduzione forfettaria del 10 % a uno stabile fino a dieci anni e del 20 % a uno più vecchio. Contando all’inizio dell’anno, come fa l’ordinanza federale, il tuo ha il 10 %; la data del modulo 2025, spostata di un anno, darebbe il 20 %. Taxpresso prende il 10 %, quindi la tua imposta può risultare un po’ più bassa.',
};

export const TI_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Ticino',
    fr: 'le canton du Tessin',
    de: 'der Kanton Tessin',
    it: 'il Canton Ticino',
  },
  terms: {
    rental: 'valore locativo',
    value: 'valore di stima',
    upkeep: 'spese di gestione e manutenzione',
  },
  form: {
    en: 'the property form (Modulo 7, immobili)',
    fr: 'le formulaire des immeubles (Modulo 7, immobili)',
    de: 'im Modulo 7 (immobili)',
    it: 'nel Modulo 7 (immobili)',
  },
  letter: {
    en: 'your valuation decision (decisione di stima) with its calculation sheet (scheda di calcolo)',
    fr: 'votre décision d’estimation (decisione di stima) avec sa feuille de calcul (scheda di calcolo)',
    de: 'dein Schätzungsentscheid (decisione di stima) mit dem Berechnungsblatt (scheda di calcolo)',
    it: 'la tua decisione di stima con la scheda di calcolo',
  },
  sources: {
    rental: `${DECREE} art. 1 (p. 1); ${GUIDE} p. 18 (5.1)`,
    value: `${LAW} art. 42 (p. 20); ${GUIDE} p. 34 (30)`,
    upkeep: UPKEEP,
  },
  rentalShare: {
    value: 9000,
    source: `${DECREE} art. 1 cpv. 2 (p. 1); ${GUIDE} p. 18`,
    of: {
      en: 'the income value (reddito) on the calculation sheet (scheda di calcolo) of your valuation decision',
      fr: 'du revenu (reddito) de la feuille de calcul (scheda di calcolo) de votre décision d’estimation',
      de: 'des Ertragswerts (reddito) auf dem Berechnungsblatt (scheda di calcolo) deiner Schätzungsverfügung',
      it: 'del reddito sulla scheda di calcolo della tua decisione di stima',
    },
  },
  flat: { value: { years: 10, young: 1000, old: 2000 }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  propertyTax,
  propertyTaxDeducted: { source: `${CIRCULAR} ch. 3.3.1 (p. 6)` },
  valuationHolds: true,
  unverified: (home, taxYear) => [
    TI_RULE_OF_THUMB,
    ...(home.built !== undefined && taxYear - home.built === 10 ? [TI_TURNS_TEN] : []),
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Valore di stima ufficiale', `${GUIDE} p. 34 (30); ${MODULO7} p. 1`],
  'property.rental_value': [
    'Reddito on the scheda di calcolo, before the 90 %',
    `${GUIDE} p. 18; ${DECREE} art. 1 cpv. 2 (p. 1)`,
  ],
  'property.upkeep': [
    'Spese di gestione, amministrazione e manutenzione effettive',
    `${MODULO7} p. 2; ${GUIDE} p. 19 (5.5)`,
  ],
  'plan.property_value': ['Valore di stima ufficiale', `${GUIDE} p. 34 (30)`],
  'plan.property_rental_value': [
    'Reddito on the scheda di calcolo, before the 90 %',
    `${GUIDE} p. 18`,
  ],
  'plan.mortgage_balance': ['Debiti privati', `${GUIDE} p. 36 (33.1)`],
  'plan.mortgage_interest': [
    'Interessi passivi privati',
    `${GUIDE} p. 27 (13.2); ${LAW} art. 32 cpv. 1 lit. a (p. 14)`,
  ],
};

/** The home's ledger keys, with the terms of Ticino's Modulo 7. */
export const TI_HOME_KEYS = homeKeys(TERMS, false);
