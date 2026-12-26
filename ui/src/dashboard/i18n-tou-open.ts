// UI strings for what is still open about the ordinary assessment after tax at source (TOU, NOV), in
// Geneva and elsewhere: how the pay came, a range instead of a verdict, a point only the tax office
// can settle (extension/src/tou-open.ts has the points themselves, in words). {short} is the
// canton's short name for it, {gloss} the short name with the official one. Second person, plain
// words (German: the informal "du").
import type { Language } from './i18n';
import { nameVars } from './i18n-source-tax';
import type { AssessmentName } from './types-planning';

const NB = '\u00a0';

export const messages = {
  en: {
    lead: 'It may be compulsory for you: something is still open.',
    with: 'With it, you fill in a normal declaration and the tax already taken counts towards it.',
    requestOnly: 'While this is open, you can ask for it, but you can’t decline it.',
    monthsWorked: 'How many months of work this year?',
    monthsNone: 'Choose',
    extraPay: 'A 13th salary or a bonus?',
    'extra.none': 'No',
    'extra.thirteenth': '13th salary',
    'extra.bonus': 'Bonus, with a 13th or not',
    tooClose: 'Too close to call',
    atLeastBack: '≈ {low} back or more',
    betweenBack: '≈ {low} to {high} back',
    betweenMore: '≈ {high} to {low} more',
    sameEachMonth: '{low} with the same pay every month, better otherwise',
    fromTo: 'From {low} to {high}',
    plannedBuyIn: 'This counts the pension fund buy-in of {amount} you plan to pay, not paid yet.',
    property: 'You own a property, and Taxpresso can’t count it in this comparison yet.',
    departureDay: 'the day you deregister',
    savingOpen:
      'You’re taxed at source: a payment lowers your tax only with an ordinary assessment afterwards ({gloss}). Whether that pays depends on how your salary came this year: the short questions under “{card}” settle it.',
    savingAtLeast:
      'You’re taxed at source: a payment lowers your tax only with an ordinary assessment afterwards ({gloss}). With everything paid in, you’d end up paying at least about {net} less.',
    withheldPassed:
      'The deadline to ask for an ordinary assessment ({gloss}) has passed. It may still be compulsory for you: ask the tax office.',
  },
  fr: {
    lead: `C’est peut-être obligatoire pour vous${NB}: un point reste ouvert.`,
    with: 'Avec elle, vous remplissez une déclaration normale et l’impôt déjà retenu est imputé.',
    requestOnly: 'Tant que ce point reste ouvert, vous pouvez la demander, mais pas y renoncer.',
    monthsWorked: `Combien de mois de travail cette année${NB}?`,
    monthsNone: 'Choisir',
    extraPay: `Un 13e salaire ou un bonus${NB}?`,
    'extra.none': 'Non',
    'extra.thirteenth': '13e salaire',
    'extra.bonus': 'Bonus, avec ou sans 13e',
    tooClose: 'Trop serré pour trancher',
    atLeastBack: '≈ {low} remboursés ou plus',
    betweenBack: '≈ {low} à {high} remboursés',
    betweenMore: '≈ {high} à {low} de plus',
    sameEachMonth: '{low} avec le même salaire chaque mois, mieux sinon',
    fromTo: 'De {low} à {high}',
    plannedBuyIn:
      'Ce calcul compte le rachat de caisse de pension de {amount} que vous prévoyez, pas encore versé.',
    property:
      'Vous possédez un bien immobilier, et Taxpresso ne peut pas encore le compter dans cette comparaison.',
    departureDay: 'jour où vous annoncez votre départ',
    savingOpen: `Vous êtes imposé à la source${NB}: un versement ne diminue votre impôt qu’avec une taxation ordinaire ultérieure ({gloss}). Savoir si elle est avantageuse dépend de la façon dont votre salaire a été versé cette année${NB}: les questions courtes sous «${NB}{card}${NB}» le disent.`,
    savingAtLeast: `Vous êtes imposé à la source${NB}: un versement ne diminue votre impôt qu’avec une taxation ordinaire ultérieure ({gloss}). En versant tout, vous paieriez au final au moins environ {net} de moins.`,
    withheldPassed: `Le délai pour demander une taxation ordinaire ultérieure ({gloss}) est passé. Elle est peut-être quand même obligatoire pour vous${NB}: demandez à l’administration fiscale.`,
  },
  de: {
    lead: 'Vielleicht ist es für dich obligatorisch: Etwas ist noch offen.',
    with: 'Mit ihr füllst du eine normale Steuererklärung aus, und die schon abgezogene Steuer wird angerechnet.',
    requestOnly: 'Solange das offen ist, kannst du sie beantragen, aber nicht darauf verzichten.',
    monthsWorked: 'Wie viele Monate Arbeit dieses Jahr?',
    monthsNone: 'Wählen',
    extraPay: '13. Monatslohn oder Bonus?',
    'extra.none': 'Nein',
    'extra.thirteenth': '13. Monatslohn',
    'extra.bonus': 'Bonus, mit oder ohne 13.',
    tooClose: 'Zu knapp, um es zu sagen',
    atLeastBack: '≈ {low} zurück oder mehr',
    betweenBack: '≈ {low} bis {high} zurück',
    betweenMore: '≈ {high} bis {low} mehr',
    sameEachMonth: '{low} bei gleichem Lohn jeden Monat, sonst besser',
    fromTo: 'Von {low} bis {high}',
    plannedBuyIn:
      'Das zählt den geplanten Einkauf in die Pensionskasse von {amount} mit, der noch nicht bezahlt ist.',
    property:
      'Du besitzt eine Liegenschaft, und Taxpresso kann sie in diesem Vergleich noch nicht mitzählen.',
    departureDay: 'zum Tag deiner Abmeldung',
    savingOpen:
      'Du bist quellenbesteuert: Eine Einzahlung senkt deine Steuern nur mit einer nachträglichen ordentlichen Veranlagung ({gloss}). Ob sie sich lohnt, hängt davon ab, wie dein Lohn dieses Jahr bezahlt wurde: Die kurzen Fragen unter «{card}» klären es.',
    savingAtLeast:
      'Du bist quellenbesteuert: Eine Einzahlung senkt deine Steuern nur mit einer nachträglichen ordentlichen Veranlagung ({gloss}). Wenn du alles einzahlst, zahlst du am Ende mindestens etwa {net} weniger.',
    withheldPassed:
      'Die Frist für eine nachträgliche ordentliche Veranlagung ({gloss}) ist vorbei. Vielleicht ist sie für dich trotzdem obligatorisch: Frag das Steueramt.',
  },
  it: {
    lead: 'Forse è obbligatorio per te: resta un punto da chiarire.',
    with: 'Così compili una dichiarazione normale, e l’imposta già trattenuta viene conteggiata.',
    requestOnly: 'Finché resta aperto, puoi chiederla, ma non rinunciarvi.',
    monthsWorked: 'Quanti mesi di lavoro quest’anno?',
    monthsNone: 'Scegli',
    extraPay: 'Una tredicesima o un bonus?',
    'extra.none': 'No',
    'extra.thirteenth': 'Tredicesima',
    'extra.bonus': 'Bonus, con o senza tredicesima',
    tooClose: 'Troppo vicino per dirlo',
    atLeastBack: '≈ {low} rimborsati o più',
    betweenBack: '≈ da {low} a {high} rimborsati',
    betweenMore: '≈ da {high} a {low} in più',
    sameEachMonth: '{low} con lo stesso salario ogni mese, altrimenti meglio',
    fromTo: 'Da {low} a {high}',
    plannedBuyIn:
      'Questo conta il riscatto nella cassa pensioni di {amount} che prevedi, non ancora versato.',
    property: 'Possiedi un immobile, e Taxpresso non può ancora contarlo in questo confronto.',
    departureDay: 'giorno in cui annunci la partenza',
    savingOpen:
      'Paghi l’imposta alla fonte: un versamento riduce le tue imposte solo con una tassazione ordinaria ulteriore ({gloss}). Se conviene dipende da come è stato versato il tuo salario quest’anno: lo chiariscono le brevi domande sotto «{card}».',
    savingAtLeast:
      'Paghi l’imposta alla fonte: un versamento riduce le tue imposte solo con una tassazione ordinaria ulteriore ({gloss}). Versando tutto, alla fine pagheresti almeno circa {net} in meno.',
    withheldPassed:
      'Il termine per chiedere una tassazione ordinaria ulteriore ({gloss}) è passato. Forse è comunque obbligatoria per te: chiedi all’ufficio di tassazione.',
  },
} as const;

export type TouOpenKey = keyof (typeof messages)['en'];

/** Geneva's own name for it, where no law comes with the planning part. */
const GENEVA: AssessmentName = { name: 'taxation ordinaire ultérieure', short: 'TOU' };

export function to(
  lang: Language,
  key: TouOpenKey,
  vars: Record<string, string> = {},
  law?: AssessmentName,
): string {
  const all: Record<string, string> = { ...nameVars(lang, law ?? GENEVA), ...vars };
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, n: string) => all[n] ?? '');
}
