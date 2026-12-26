// The home its owners live in, in Aargau (packages/rules-ch, property/home.ts has the engine): what
// Aargau's documents say about it for the tax year 2026.
//
// Its two values are the ones of the owner's current notice, "Eröffnung der allgemeinen Neubewertung
// der Liegenschaften", in force since 1 January 2025: the Eigenmietwert (ag-2025-guide-wegleitung p.
// 20, 6.1) and the Steuerwert (p. 40, 21). A property is valued again only when it changes, was
// rebuilt or was plainly wrong (ag-na-law-steuergesetz § 218 Abs. 2, p. 88), so the notice holds.
//
// The upkeep: 10 % of the rental value for a building at most ten years old at the start of the
// year, 20 % above, or the actual costs, chosen every year (ag-na-law-steuergesetz § 39 Abs. 5 and 6,
// p. 24; guide p. 21). The return has one column and one choice: a flat deduction is worked out
// again for the federal tax by the tax office (guide p. 42).
//
// The federal rental value is the canton's plus a surcharge the ESTV fixes for each year, 12.9 % for
// 2025 (guide p. 42). The one for 2026 isn't published, so it isn't counted: Aargau's values are
// lower than the federal ones (same page), so the federal tax is a floor. One case breaks that: with
// more interest than the federal limit, which the rental value raises, a higher rental value would
// allow more interest; no tax is computed then (AG_INTEREST_ABOVE, ./compute.ts).
//
// No yearly property tax: neither the Steuergesetz nor the guide has one.
import { homeKeys, type HomeTerms, type OwnHomeLaw } from '@taxpresso/rules-ch';

const NB = '\u00a0';
const GUIDE = 'ag-2025-guide-wegleitung';
const LAW = 'ag-na-law-steuergesetz';
const UPKEEP = `${LAW} § 39 Abs. 5 and 6 (p. 24); ${GUIDE} p. 21 (6.5–6.7)`;

/** The surcharge on the rental value for the federal tax of 2026: not published (guide p. 42). */
export const AG_SURCHARGE_OPEN = {
  en: 'Federal tax: Aargau’s rental values are lower than the federal ones, so the federal tax administration sets a surcharge for each year (12.9 % for 2025). The one for 2026 isn’t published yet, so Taxpresso counts your rental value without it: the federal tax is at least what is shown. The tax office adds the surcharge itself; there is nothing to type.',
  fr: `Impôt fédéral${NB}: les valeurs locatives argoviennes sont plus basses que les valeurs fédérales, l’Administration fédérale fixe donc un supplément pour chaque année (12,9${NB}% pour 2025). Celui de 2026 n’est pas encore publié, Taxpresso compte donc votre valeur locative sans lui${NB}: l’impôt fédéral est au moins celui affiché. L’office d’impôt ajoute lui-même le supplément, il n’y a rien à saisir.`,
  de: 'Direkte Bundessteuer: Die Aargauer Eigenmietwerte sind tiefer als die des Bundes, darum legt die Eidgenössische Steuerverwaltung für jedes Jahr einen Zuschlag fest (12,9 % für 2025). Der für 2026 ist noch nicht veröffentlicht, darum rechnet Taxpresso mit deinem Eigenmietwert ohne ihn: Die Bundessteuer ist mindestens so hoch wie angezeigt. Das Steueramt rechnet den Zuschlag selbst dazu, du musst nichts eintragen.',
  it: 'Imposta federale: i valori locativi argoviesi sono più bassi di quelli federali, quindi l’Amministrazione federale fissa un supplemento per ogni anno (12,9 % per il 2025). Quello del 2026 non è ancora pubblicato, quindi Taxpresso conta il tuo valore locativo senza: l’imposta federale è almeno quella indicata. L’ufficio imposte aggiunge da solo il supplemento, non c’è nulla da inserire.',
} as const;

/** Interest above the federal limit: how much more counts depends on the surcharge. */
export const AG_INTEREST_ABOVE = {
  en: 'Your debt interest is above the limit (your income from wealth, the rental value included, plus CHF 50,000). For the federal tax that limit depends on the surcharge on rental values, which isn’t published for 2026 yet, so no tax is computed.',
  fr: `Vos intérêts de dettes dépassent la limite (le rendement de votre fortune, valeur locative comprise, plus CHF 50’000). Pour l’impôt fédéral, cette limite dépend du supplément sur les valeurs locatives, qui n’est pas encore publié pour 2026${NB}: aucun impôt n’est donc calculé.`,
  de: 'Deine Schuldzinsen liegen über der Grenze (dein Vermögensertrag samt Eigenmietwert plus CHF 50’000). Für die direkte Bundessteuer hängt diese Grenze vom Zuschlag auf den Eigenmietwert ab, der für 2026 noch nicht veröffentlicht ist, darum wird keine Steuer berechnet.',
  it: 'I tuoi interessi passivi superano il limite (il reddito della tua sostanza, valore locativo compreso, più CHF 50’000). Per l’imposta federale questo limite dipende dal supplemento sui valori locativi, non ancora pubblicato per il 2026, quindi non è calcolata alcuna imposta.',
} as const;

export const AG_HOME: OwnHomeLaw = {
  name: {
    en: 'the canton of Aargau',
    fr: 'le canton d’Argovie',
    de: 'der Kanton Aargau',
    it: 'il Canton Argovia',
  },
  terms: { rental: 'Eigenmietwert', value: 'Steuerwert', upkeep: 'Liegenschaftsunterhalt' },
  form: {
    en: 'the property lines of the return (Einkünfte aus Liegenschaften)',
    fr: 'les lignes des immeubles de la déclaration (Einkünfte aus Liegenschaften)',
    de: 'bei den Einkünften aus Liegenschaften',
    it: 'nelle righe degli immobili della dichiarazione (Einkünfte aus Liegenschaften)',
  },
  letter: {
    en: 'your current valuation notice (Eröffnung der allgemeinen Neubewertung der Liegenschaften)',
    fr: 'votre décision d’estimation en vigueur (Eröffnung der allgemeinen Neubewertung der Liegenschaften)',
    de: 'deine aktuelle Schätzung (Eröffnung der allgemeinen Neubewertung der Liegenschaften)',
    it: 'la tua stima in vigore (Eröffnung der allgemeinen Neubewertung der Liegenschaften)',
  },
  sources: {
    rental: `${GUIDE} p. 20 (6.1); ${LAW} § 30 (p. 18)`,
    rentalFederal: `${GUIDE} p. 42 (Mietwertzuschlag)`,
    value: `${GUIDE} p. 40 (21); ${LAW} § 51 (p. 31 and 32)`,
    upkeep: UPKEEP,
  },
  flat: { value: { years: 10, young: 1000, old: 2000 }, source: UPKEEP },
  oneChoice: true,
  federalValue: false,
  federalOpen: AG_SURCHARGE_OPEN,
  valuationHolds: true,
  notes: [
    {
      en: 'Taxpresso doesn’t count the reduction for rooms that are really empty for good (Unternutzungsabzug), which the federal tax gives and the cantonal tax doesn’t. If it may fit you, ask your commune’s tax office.',
      fr: 'Taxpresso ne compte pas la réduction pour des pièces réellement et durablement vides (Unternutzungsabzug), que l’impôt fédéral accorde et l’impôt cantonal non. Si elle peut vous concerner, demandez à l’office d’impôt de votre commune.',
      de: 'Den Unternutzungsabzug für Räume, die wirklich dauernd leer stehen, zählt Taxpresso nicht. Es gibt ihn nur bei der direkten Bundessteuer. Wenn er für dich infrage kommt, frag das Steueramt deiner Gemeinde.',
      it: 'Taxpresso non conta la deduzione per locali davvero e durevolmente vuoti (Unternutzungsabzug), che l’imposta federale concede e quella cantonale no. Se può riguardarti, chiedi all’ufficio imposte del tuo Comune.',
    },
  ],
};

const TERMS: HomeTerms = {
  'property.tax_value': ['Steuerwert', `${GUIDE} p. 40 (21)`],
  'property.rental_value': ['Eigenmietwert', `${GUIDE} p. 20 (6.1)`],
  'property.upkeep': ['Liegenschaftsunterhalt, effektive Kosten', `${GUIDE} p. 21 (6.5–6.7)`],
  'plan.property_value': ['Steuerwert', `${GUIDE} p. 40 (21)`],
  'plan.property_rental_value': ['Eigenmietwert', `${GUIDE} p. 20 (6.1)`],
  'plan.mortgage_balance': ['Schulden', `${GUIDE} p. 41 (34)`],
  'plan.mortgage_interest': ['Schuldzinsen', `${GUIDE} p. 25 (11)`],
};

/** The home's ledger keys, with the terms of Aargau's guide. */
export const AG_HOME_KEYS = homeKeys(TERMS, false);
