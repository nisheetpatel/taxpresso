// The payout page (/en/payout/): the tax on money taken out of a pension fund or pillar 3a, all in
// one year or over several, in every commune of the cantons that work, worked out in the browser by the
// app's own engine (site/calc). The rules rest on the laws named in PAYOUT_LINKS.
import { chf, grouped } from '../calc/francs.ts';
import { CANTONS, HOW_MANY, HOW_MANY_MISSING as MISSING } from './cantons.ts';
import type { Lang } from './content.ts';
import { PAYOUT } from './payout-example.ts';

const NB = '\u00a0';

export const payoutPath = (p: string) => `${p}payout/`;
/** The address people share: vercel.json sends it to the reader's own language. */
export const PAYOUT_SHORT = 'https://www.taxpresso.ch/payout';
/** The page's script, bundled by the build (site/calc/payout.ts). */
export const PAYOUT_SCRIPT = '/payout.js';

const law = (act: string, article: string, lang: Lang) =>
  `https://www.fedlex.admin.ch/eli/cc/${act}/${lang === 'de' || lang === 'it' ? lang : 'fr'}#${article}`;

export const PAYOUT_LINKS = (lang: Lang) => ({
  // ch-na-law-lifd art. 38 (apart from the income, a tax of its own for the year it is paid)
  apart: law('1991/1184_1184_1184', 'art_38', lang),
  // ch-na-law-lhid art. 4b al. 1 (the canton of the day it falls due)
  move: law('1991/1256_1256_1256', 'art_4_b', lang),
  // ch-na-law-lpp art. 13a (three steps at most, a calendar year each) and 13b (the pay cut)
  steps: law('1983/797_797_797', 'art_13_a', lang),
  early: law('1983/797_797_797', 'art_13_b', lang),
  // ch-na-law-opp3 art. 3 al. 1 (from five years before the reference age)
  pillar3a: law('1985/1778_1778_1778', 'art_3', lang),
});

export interface PayoutCopy {
  htmlTitle: string;
  metaDescription: string;
  nav: string;
  title: string;
  amount: string;
  canton: string;
  commune: string;
  /** Asked only where the rate goes by them (BY_AGE), with the sentence that says so. */
  age: string;
  person: string;
  woman: string;
  man: string;
  /** Under the amount. */
  said: string;
  /** "{years}", "{tax}" and "{less}". */
  over: string;
  overSame: string;
  /** Above the glasses, and under each. */
  pick: string;
  year: string;
  years: string;
  scope: string;
  private: string;
  /** Under the amount when the law leaves a small federal tax open. */
  small: string;
  noScript: string;
  share: string;
  copied: string;
  /** What "Share" writes: never the amount. "{years}" and "{percent}". */
  shareLess: string;
  shareTry: string;
  cantonsTitle: string;
  cantonsText: string;
  columns: readonly [canton: string, tax: string];
  why: readonly [title: string, text: string];
  day: readonly [title: string, text: string];
  opinion: string;
  spread: readonly [title: string, text: string];
  life: readonly [title: string, text: string];
  faqTitle: string;
  faq: readonly (readonly [question: string, answer: string])[];
  ctaTitle: string;
  ctaText: string;
}

const AMOUNT = chf(PAYOUT.amount);
const COUNT = grouped(PAYOUT.count);
const { low, high } = PAYOUT;
const [LEAST, MOST] = [chf(low.tax), chf(high.tax)];

export const PAYOUT_COPY: Record<Lang, PayoutCopy> = {
  en: {
    htmlTitle: `Tax on a pension taken in cash in Switzerland: ${CANTONS.length} cantons compared · Taxpresso`,
    metaDescription: `What tax comes off a pension fund or pillar 3a payout? Type the amount: every commune of ${HOW_MANY.en} Swiss cantons, in one year or over several. Nothing is sent.`,
    nav: 'Pension in cash',
    title: 'Your pension in cash. Minus what?',
    amount: 'Paid out, in total',
    canton: 'Canton',
    commune: 'Commune',
    age: 'Your age when it’s paid',
    person: 'In this canton, the rate goes by age and sex.',
    woman: 'Woman',
    man: 'Man',
    said: 'tax, all in one year',
    over: 'Over {years} years: {tax}. That’s {less} less.',
    overSame: 'Over {years} years: {tax}. No less.',
    pick: 'The tax, if it’s paid out over',
    year: '1 year',
    years: '{years} years',
    scope: 'From a pension fund or pillar 3a, in equal parts. Rates of 2026.',
    private: 'Worked out in your browser. The amount never leaves this page.',
    small: 'Up to CHF 25 of federal tax may come on top: the law leaves it open.',
    noScript: `For ${AMOUNT} in Geneva. Turn on JavaScript to try your own.`,
    share: 'Share',
    copied: 'Copied',
    shareLess: `Over {years} years instead of one, my pension in cash is taxed {percent}${NB}% less. And yours?`,
    shareTry: 'How much tax comes off a pension taken in cash? Try yours.',
    cantonsTitle: `Same money, ${HOW_MANY.en} cantons.`,
    cantonsText: 'The tax on it in each main town, all in one year, in francs.',
    columns: ['Canton', 'Tax'],
    why: [
      'A bigger pour, a higher rate.',
      'Pension money is taxed once, [apart from your income](apart). What’s paid out in one year is added up, and in most cantons the rate climbs with the sum. Next year, it starts again from the bottom.',
    ],
    day: [
      'Moving? Payday decides.',
      'Your salary follows 31 December. Pension money doesn’t: [the canton you live in the day it falls due](move) taxes it.',
    ],
    opinion: 'Our opinion',
    spread: [
      'Don’t take it all at once.',
      'Two or three 3a accounts can be paid out in different years, [from five years before the reference age](pillar3a). A pension fund can pay in [up to three steps](steps). Ask yours, and the tax office, before you sign.',
    ],
    life: [
      'Cash runs out. A pension doesn’t.',
      'The tax is the small part. A pension comes every month for as long as you live; cash has to last. Take your time, and ask someone who sells you nothing.',
    ],
    faqTitle: 'Questions people ask',
    faq: [
      [
        'Is it added to my income?',
        'No. Pension money paid out in cash has [a tax of its own](apart), once, for the year it’s paid.',
      ],
      [
        'Where is it taxed least?',
        `On ${AMOUNT} in one year, single, of these ${COUNT} communes: ${low.name} (${low.canton}), with ${LEAST}. Most: ${high.name} (${high.canton}), with ${MOST}. The other ${MISSING.en} cantons aren’t here yet.`,
      ],
      [
        'We’re married. Does it count together?',
        'What you both take out in the same year is added up, for the federal tax and in most of these cantons. The two Basels tax each of you apart. In different years, each payout is taxed on its own.',
      ],
      [
        'Can my pension fund pay in parts?',
        `Yes, [in up to three steps](steps). Everything paid in one calendar year is one step. The first is at least 20${NB}%, unless your fund allows less. Before the reference age, [the share you take can’t be bigger than your pay cut](early).`,
      ],
      [
        'And if I leave Switzerland?',
        'Then it’s taxed at source, by other rules. This page doesn’t work that out.',
      ],
      [
        'What is counted?',
        'Federal, cantonal and communal tax at the rates of 2026, for money paid out at retirement, for your own home or to start out on your own. Without children or church tax. Over several years: equal parts, always at the same rates. In Ticino the rate goes by age and sex, and the table takes a man of 65. It’s an estimate, made with the app’s own engine.',
      ],
    ],
    ctaTitle: 'Took some out this year?',
    ctaText: 'Tell Taxpresso how much. It goes on your tax return, on the right line. Free.',
  },
  fr: {
    htmlTitle: `Impôt sur le retrait en capital du 2e et du 3e pilier${NB}: ${CANTONS.length} cantons comparés · Taxpresso`,
    metaDescription: `Quel impôt sur un capital du 2e pilier ou du pilier 3a${NB}? Entrez le montant${NB}: chaque commune de ${HOW_MANY.fr} cantons suisses, en une année ou en plusieurs. Rien n’est envoyé.`,
    nav: 'Retraite en capital',
    title: `Votre retraite en capital. Moins combien${NB}?`,
    amount: 'Montant versé, en tout',
    canton: 'Canton',
    commune: 'Commune',
    age: 'Votre âge au versement',
    person: 'Dans ce canton, le taux dépend de l’âge et du sexe.',
    woman: 'Femme',
    man: 'Homme',
    said: 'd’impôt, tout en une année',
    over: `Sur {years} ans${NB}: {tax}. Soit {less} de moins.`,
    overSame: `Sur {years} ans${NB}: {tax}. Pas moins.`,
    pick: 'L’impôt, si le versement s’étale sur',
    year: '1 an',
    years: '{years} ans',
    scope: 'D’une caisse de pension ou du pilier 3a, en parts égales. Taux 2026.',
    private: 'Calculé dans votre navigateur. Le montant ne quitte jamais cette page.',
    small: `Jusqu’à CHF${NB}25 d’impôt fédéral peuvent s’ajouter${NB}: la loi laisse ce point ouvert.`,
    noScript: `Pour ${AMOUNT} à Genève. Activez JavaScript pour essayer le vôtre.`,
    share: 'Partager',
    copied: 'Copié',
    shareLess: `Sur {years} ans au lieu d’un, ma retraite en capital est imposée {percent}${NB}% de moins. Et la vôtre${NB}?`,
    shareTry: `Combien d’impôt sur une retraite prise en capital${NB}? Essayez avec la vôtre.`,
    cantonsTitle: `Même capital, ${HOW_MANY.fr} cantons.`,
    cantonsText: 'L’impôt dans chaque chef-lieu, tout en une année, en francs.',
    columns: ['Canton', 'Impôt'],
    why: [
      'Plus on verse, plus le taux monte.',
      'Ce capital est imposé une fois, [à part de votre revenu](apart). Ce qui est versé la même année s’additionne, et dans la plupart des cantons le taux monte avec la somme. L’année suivante, on repart d’en bas.',
    ],
    day: [
      `Vous déménagez${NB}? Le jour du versement décide.`,
      `Pour le salaire, c’est le 31 décembre. Pour ce capital, c’est [le canton où vous habitez le jour où il est dû](move).`,
    ],
    opinion: 'Notre avis',
    spread: [
      'Ne prenez pas tout d’un coup.',
      'Deux ou trois comptes 3a peuvent être versés en des années différentes, [dès cinq ans avant l’âge de référence](pillar3a). Une caisse de pension peut verser [en trois étapes au plus](steps). Demandez à la vôtre, et au fisc, avant de signer.',
    ],
    life: [
      'Un capital s’épuise. Une rente, non.',
      'L’impôt est la petite partie. Une rente tombe chaque mois tant que vous vivez, un capital doit durer. Prenez votre temps, et demandez à quelqu’un qui ne vous vend rien.',
    ],
    faqTitle: 'Les questions qu’on se pose',
    faq: [
      [
        `Est-ce ajouté à mon revenu${NB}?`,
        'Non. Un capital de prévoyance a [un impôt à lui](apart), une seule fois, pour l’année où il est versé.',
      ],
      [
        `Où l’impôt est-il le plus bas${NB}?`,
        `Sur ${AMOUNT} en une année, pour une personne seule, dans ces ${COUNT} communes${NB}: ${low.name} (${low.canton}), avec ${LEAST}. Le plus haut${NB}: ${high.name} (${high.canton}), avec ${MOST}. Les ${MISSING.fr} autres cantons ne sont pas encore là.`,
      ],
      [
        `Nous sommes mariés. Est-ce compté ensemble${NB}?`,
        'Ce que vous retirez tous les deux la même année s’additionne, pour l’impôt fédéral et dans la plupart de ces cantons. Les deux Bâle imposent chacun à part. En des années différentes, chaque versement est imposé seul.',
      ],
      [
        `Ma caisse de pension peut-elle verser en plusieurs fois${NB}?`,
        `Oui, [en trois étapes au plus](steps). Tout ce qui est versé la même année civile compte pour une étape. La première est d’au moins 20${NB}%, sauf si votre caisse permet moins. Avant l’âge de référence, [la part retirée ne peut pas dépasser votre baisse de salaire](early).`,
      ],
      [
        `Et si je quitte la Suisse${NB}?`,
        'L’impôt est alors pris à la source, selon d’autres règles. Cette page ne le calcule pas.',
      ],
      [
        `Qu’est-ce qui est compté${NB}?`,
        `L’impôt fédéral, cantonal et communal aux taux 2026, pour un capital versé à la retraite, pour votre logement ou pour vous mettre à votre compte. Sans enfant ni impôt d’Église. Sur plusieurs années${NB}: des parts égales, toujours aux mêmes taux. Dans ce canton, le taux dépend de l’âge et du sexe, et le tableau prend un homme de 65 ans. C’est une estimation, faite avec le moteur de l’application.`,
      ],
    ],
    ctaTitle: `Un retrait cette année${NB}?`,
    ctaText:
      'Dites à Taxpresso combien. Il le met à la bonne ligne de votre déclaration. Gratuitement.',
  },
  de: {
    htmlTitle: `Kapitalbezugssteuer 2026: Pensionskasse und Säule 3a, ${CANTONS.length} Kantone im Vergleich · Taxpresso`,
    metaDescription: `Wie viel Steuern kostet ein Kapitalbezug aus Pensionskasse oder Säule 3a? Gib den Betrag ein: jede Gemeinde von ${HOW_MANY.de} Kantonen, in einem Jahr oder gestaffelt. Nichts wird gesendet.`,
    nav: 'Kapitalbezug',
    title: 'Kapital statt Rente. Minus wie viel?',
    amount: 'Bezug, insgesamt',
    canton: 'Kanton',
    commune: 'Gemeinde',
    age: 'Dein Alter beim Bezug',
    person: 'In diesem Kanton hängt der Satz von Alter und Geschlecht ab.',
    woman: 'Frau',
    man: 'Mann',
    said: 'Steuer, alles in einem Jahr',
    over: 'Über {years} Jahre: {tax}. Das sind {less} weniger.',
    overSame: 'Über {years} Jahre: {tax}. Nicht weniger.',
    pick: 'Die Steuer, wenn du es verteilst auf',
    year: '1 Jahr',
    years: '{years} Jahre',
    scope: 'Aus Pensionskasse oder Säule 3a, in gleichen Teilen. Sätze von 2026.',
    private: 'In deinem Browser berechnet. Der Betrag verlässt diese Seite nie.',
    small: 'Bis zu CHF 25 Bundessteuer können dazukommen: Das Gesetz lässt es offen.',
    noScript: `Für ${AMOUNT} in Genf. Schalte JavaScript ein, um deinen Betrag zu rechnen.`,
    share: 'Teilen',
    copied: 'Kopiert',
    shareLess: `Über {years} Jahre statt in einem kostet mein Kapitalbezug {percent}${NB}% weniger Steuern. Und deiner?`,
    shareTry: 'Wie viel Steuern kostet ein Kapitalbezug? Rechne deinen.',
    cantonsTitle: `Gleiches Geld, ${HOW_MANY.de} Kantone.`,
    cantonsText: 'Die Steuer darauf im Hauptort, alles in einem Jahr, in Franken.',
    columns: ['Kanton', 'Steuer'],
    why: [
      'Je grösser der Schluck, desto höher der Satz.',
      'Vorsorgegeld wird einmal besteuert, [getrennt von deinem Einkommen](apart). Was im selben Jahr ausbezahlt wird, zählt zusammen, und in den meisten Kantonen steigt der Satz mit der Summe. Im nächsten Jahr beginnt er wieder unten.',
    ],
    day: [
      'Du ziehst um? Der Tag der Auszahlung zählt.',
      'Beim Lohn zählt der 31. Dezember. Beim Vorsorgegeld zählt [der Kanton, in dem du am Tag der Fälligkeit wohnst](move).',
    ],
    opinion: 'Unsere Meinung',
    spread: [
      'Nimm nicht alles auf einmal.',
      'Zwei oder drei 3a-Konten kannst du in verschiedenen Jahren beziehen, [ab fünf Jahren vor dem Referenzalter](pillar3a). Eine Pensionskasse kann [in höchstens drei Schritten](steps) auszahlen. Frag deine und das Steueramt, bevor du unterschreibst.',
    ],
    life: [
      'Kapital geht aus. Eine Rente nicht.',
      'Die Steuer ist der kleine Teil. Eine Rente kommt jeden Monat, solange du lebst; Kapital muss reichen. Lass dir Zeit, und frag jemanden, der dir nichts verkauft.',
    ],
    faqTitle: 'Was viele fragen',
    faq: [
      [
        'Zählt es zu meinem Einkommen?',
        'Nein. Eine Kapitalleistung aus der Vorsorge hat [eine eigene Steuer](apart), einmal, für das Jahr der Auszahlung.',
      ],
      [
        'Wo ist die Steuer am tiefsten?',
        `Auf ${AMOUNT} in einem Jahr, allein, in diesen ${COUNT} Gemeinden: ${low.name} (${low.canton}) mit ${LEAST}. Am höchsten: ${high.name} (${high.canton}) mit ${MOST}. Die anderen ${MISSING.de} Kantone fehlen hier noch.`,
      ],
      [
        'Wir sind verheiratet. Zählt es zusammen?',
        'Was ihr beide im selben Jahr bezieht, wird zusammengezählt, bei der Bundessteuer und in den meisten dieser Kantone. Die beiden Basel besteuern euch getrennt. In verschiedenen Jahren wird jeder Bezug für sich besteuert.',
      ],
      [
        'Kann die Pensionskasse gestaffelt auszahlen?',
        `Ja, [in höchstens drei Schritten](steps). Alles im selben Kalenderjahr ist ein Schritt. Der erste beträgt mindestens 20${NB}%, ausser deine Kasse erlaubt weniger. Vor dem Referenzalter [darf der Anteil nicht grösser sein als deine Lohnreduktion](early).`,
      ],
      [
        'Und wenn ich die Schweiz verlasse?',
        'Dann wird an der Quelle besteuert, nach anderen Regeln. Das rechnet diese Seite nicht.',
      ],
      [
        'Was ist eingerechnet?',
        'Bundes-, Kantons- und Gemeindesteuer zu den Sätzen von 2026, für Geld, das bei der Pensionierung, für dein Eigenheim oder für den Start in die Selbständigkeit ausbezahlt wird. Ohne Kinder und Kirchensteuer. Über mehrere Jahre: gleiche Teile, immer zu denselben Sätzen. In diesem Kanton hängt der Satz von Alter und Geschlecht ab, und die Tabelle nimmt einen Mann von 65 Jahren. Es ist eine Schätzung, gerechnet mit dem Motor der App.',
      ],
    ],
    ctaTitle: 'Dieses Jahr etwas bezogen?',
    ctaText:
      'Sag Taxpresso, wie viel. Es kommt an die richtige Stelle deiner Steuererklärung. Gratis.',
  },
  it: {
    htmlTitle: `Imposta sul ritiro in capitale di cassa pensione e pilastro 3a: ${CANTONS.length} cantoni · Taxpresso`,
    metaDescription: `Quanta imposta su un capitale della cassa pensione o del pilastro 3a? Scrivi l’importo: ogni comune di ${HOW_MANY.it} cantoni svizzeri, in un anno o in più anni. Niente viene inviato.`,
    nav: 'Pensione in capitale',
    title: 'La tua pensione in capitale. Meno quanto?',
    amount: 'Importo ritirato, in tutto',
    canton: 'Cantone',
    commune: 'Comune',
    age: 'La tua età al versamento',
    person: 'In questo cantone il tasso dipende da età e sesso.',
    woman: 'Donna',
    man: 'Uomo',
    said: 'd’imposta, tutto in un anno',
    over: 'In {years} anni: {tax}. Sono {less} in meno.',
    overSame: 'In {years} anni: {tax}. Non di meno.',
    pick: 'L’imposta, se il ritiro è diviso su',
    year: '1 anno',
    years: '{years} anni',
    scope: 'Da una cassa pensione o dal pilastro 3a, in parti uguali. Tassi 2026.',
    private: 'Calcolato nel tuo browser. L’importo non lascia mai questa pagina.',
    small: 'Possono aggiungersi fino a CHF 25 d’imposta federale: la legge lo lascia aperto.',
    noScript: `Per ${AMOUNT} a Ginevra. Attiva JavaScript per provare il tuo.`,
    share: 'Condividi',
    copied: 'Copiato',
    shareLess: `In {years} anni invece di uno, la mia pensione in capitale paga il {percent}${NB}% in meno d’imposta. E la tua?`,
    shareTry: 'Quanta imposta su una pensione presa in capitale? Prova con la tua.',
    cantonsTitle: `Stesso capitale, ${HOW_MANY.it} cantoni.`,
    cantonsText: 'L’imposta in ogni capoluogo, tutto in un anno, in franchi.',
    columns: ['Cantone', 'Imposta'],
    why: [
      'Più ne versi, più sale il tasso.',
      'Questo capitale è tassato una volta, [separatamente dal reddito](apart). Quello che è versato nello stesso anno si somma, e nella maggior parte dei cantoni il tasso sale con la somma. L’anno dopo si riparte dal basso.',
    ],
    day: [
      'Cambi casa? Decide il giorno del versamento.',
      'Per il salario conta il 31 dicembre. Per questo capitale conta [il cantone in cui abiti il giorno in cui è dovuto](move).',
    ],
    opinion: 'La nostra opinione',
    spread: [
      'Non prendere tutto in una volta.',
      'Due o tre conti 3a si possono ritirare in anni diversi, [da cinque anni prima dell’età di riferimento](pillar3a). Una cassa pensione può versare [in tre tappe al massimo](steps). Chiedi alla tua, e al fisco, prima di firmare.',
    ],
    life: [
      'Il capitale finisce. Una rendita no.',
      'L’imposta è la parte piccola. Una rendita arriva ogni mese finché vivi; un capitale deve bastare. Prenditi tempo, e chiedi a qualcuno che non ti vende niente.',
    ],
    faqTitle: 'Le domande più frequenti',
    faq: [
      [
        'Si aggiunge al mio reddito?',
        'No. Un capitale di previdenza ha [un’imposta sua](apart), una sola volta, per l’anno in cui è versato.',
      ],
      [
        'Dove l’imposta è più bassa?',
        `Su ${AMOUNT} in un anno, per una persona sola, in questi ${COUNT} comuni: ${low.name} (${low.canton}), con ${LEAST}. La più alta: ${high.name} (${high.canton}), con ${MOST}. Gli altri ${MISSING.it} cantoni non ci sono ancora.`,
      ],
      [
        'Siamo sposati. Si conta insieme?',
        'Quello che ritirate tutti e due nello stesso anno si somma, per l’imposta federale e nella maggior parte di questi cantoni. I due Basilea tassano ognuno per conto suo. In anni diversi, ogni versamento è tassato da solo.',
      ],
      [
        'La cassa pensione può versare a tappe?',
        `Sì, [in tre tappe al massimo](steps). Tutto quello che è versato nello stesso anno civile è una tappa. La prima è almeno il 20${NB}%, a meno che la tua cassa permetta meno. Prima dell’età di riferimento, [la parte ritirata non può superare la riduzione del salario](early).`,
      ],
      [
        'E se lascio la Svizzera?',
        'Allora è tassato alla fonte, con altre regole. Questa pagina non lo calcola.',
      ],
      [
        'Che cosa è contato?',
        'L’imposta federale, cantonale e comunale ai tassi 2026, per un capitale versato al pensionamento, per la tua casa o per metterti in proprio. Senza figli né imposta di culto. In più anni: parti uguali, sempre agli stessi tassi. In questo cantone il tasso dipende da età e sesso, e la tabella prende un uomo di 65 anni. È una stima, fatta con il motore dell’app.',
      ],
    ],
    ctaTitle: 'Ne hai ritirato quest’anno?',
    ctaText: 'Di’ a Taxpresso quanto. Lo mette alla riga giusta della tua dichiarazione. Gratis.',
  },
  es: {
    htmlTitle: `Impuesto al cobrar en capital la pensión suiza (2.º pilar y 3a): ${CANTONS.length} cantones · Taxpresso`,
    metaDescription: `¿Cuánto impuesto paga un capital de la caja de pensiones o del pilar 3a? Escribe el importe: todos los municipios de ${HOW_MANY.es} cantones suizos, en un año o en varios. No se envía nada.`,
    nav: 'Pensión en capital',
    title: 'Tu pensión en capital. ¿Menos cuánto?',
    amount: 'Importe cobrado, en total',
    canton: 'Cantón',
    commune: 'Municipio',
    age: 'Tu edad al cobrarlo',
    person: 'En este cantón, el tipo depende de la edad y el sexo.',
    woman: 'Mujer',
    man: 'Hombre',
    said: 'de impuesto, en un año',
    over: 'En {years} años: {tax}. Son {less} menos.',
    overSame: 'En {years} años: {tax}. No es menos.',
    pick: 'El impuesto, si lo cobras repartido en',
    year: '1 año',
    years: '{years} años',
    scope: 'De una caja de pensiones o del pilar 3a, en partes iguales. Tipos de 2026.',
    private: 'Calculado en tu navegador. El importe nunca sale de esta página.',
    small: 'Pueden sumarse hasta CHF 25 de impuesto federal: la ley lo deja abierto.',
    noScript: `Para ${AMOUNT} en Ginebra. Activa JavaScript para probar el tuyo.`,
    share: 'Compartir',
    copied: 'Copiado',
    shareLess: `En {years} años en vez de uno, mi pensión en capital paga un {percent}${NB}% menos de impuesto. ¿Y la tuya?`,
    shareTry: '¿Cuánto impuesto paga una pensión cobrada en capital? Prueba con la tuya.',
    cantonsTitle: `El mismo dinero, ${HOW_MANY.es} cantones.`,
    cantonsText: 'El impuesto en cada capital, todo en un año, en francos.',
    columns: ['Cantón', 'Impuesto'],
    why: [
      'Cuanto más de golpe, más alto el tipo.',
      'Este dinero paga impuesto una vez, [aparte de tus ingresos](apart). Lo que cobras en el mismo año se suma, y en la mayoría de los cantones el tipo sube con la suma. Al año siguiente se vuelve a empezar desde abajo.',
    ],
    day: [
      '¿Te mudas? Decide el día del cobro.',
      'Para el sueldo cuenta el 31 de diciembre. Para este dinero cuenta [el cantón donde vives el día en que vence](move).',
    ],
    opinion: 'Nuestra opinión',
    spread: [
      'No lo cobres todo de golpe.',
      'Dos o tres cuentas 3a pueden cobrarse en años distintos, [desde cinco años antes de la edad de referencia](pillar3a). Una caja de pensiones puede pagar [en tres etapas como máximo](steps). Pregunta a la tuya, y a Hacienda, antes de firmar.',
    ],
    life: [
      'El capital se acaba. Una renta, no.',
      'El impuesto es la parte pequeña. Una renta llega cada mes mientras vivas; un capital tiene que durar. Tómate tu tiempo, y pregunta a alguien que no te venda nada.',
    ],
    faqTitle: 'Lo que la gente pregunta',
    faq: [
      [
        '¿Se suma a mis ingresos?',
        'No. Un capital de previsión tiene [un impuesto propio](apart), una sola vez, para el año en que se paga.',
      ],
      [
        '¿Dónde se paga menos?',
        `Por ${AMOUNT} en un año, una persona sola, en estos ${COUNT} municipios: ${low.name} (${low.canton}), con ${LEAST}. Donde más: ${high.name} (${high.canton}), con ${MOST}. Los otros ${MISSING.es} cantones aún no están.`,
      ],
      [
        'Estamos casados. ¿Se cuenta junto?',
        'Lo que cobráis los dos en el mismo año se suma, para el impuesto federal y en la mayoría de estos cantones. Las dos Basileas gravan a cada uno por separado. En años distintos, cada cobro paga su propio impuesto.',
      ],
      [
        '¿Puede la caja de pensiones pagar por partes?',
        `Sí, [en tres etapas como máximo](steps). Todo lo pagado en el mismo año civil es una etapa. La primera es de al menos el 20${NB}%, salvo que tu caja permita menos. Antes de la edad de referencia, [la parte que cobras no puede superar tu reducción de sueldo](early).`,
      ],
      [
        '¿Y si me voy de Suiza?',
        'Entonces se retiene en la fuente, con otras reglas. Esta página no lo calcula.',
      ],
      [
        '¿Qué se cuenta?',
        'El impuesto federal, cantonal y municipal con los tipos de 2026, para dinero cobrado al jubilarte, para tu vivienda o para trabajar por tu cuenta. Sin hijos ni impuesto eclesiástico. En varios años: partes iguales, siempre con los mismos tipos. En el Tesino el tipo depende de la edad y el sexo, y la tabla toma un hombre de 65 años. Es una estimación, hecha con el motor de la aplicación.',
      ],
    ],
    ctaTitle: '¿Has cobrado algo este año?',
    ctaText: 'Dile a Taxpresso cuánto. Lo pone en la línea correcta de tu declaración. Gratis.',
  },
  pt: {
    htmlTitle: `Imposto ao receber em capital a pensão suíça (2.º pilar e 3a): ${CANTONS.length} cantões · Taxpresso`,
    metaDescription: `Quanto imposto paga um capital da caixa de pensões ou do pilar 3a? Escreve o valor: todas as comunas de ${HOW_MANY.pt} cantões suíços, num ano ou em vários. Nada é enviado.`,
    nav: 'Pensão em capital',
    title: 'A tua pensão em capital. Menos quanto?',
    amount: 'Valor recebido, no total',
    canton: 'Cantão',
    commune: 'Comuna',
    age: 'A tua idade ao receber',
    person: 'Neste cantão, a taxa depende da idade e do sexo.',
    woman: 'Mulher',
    man: 'Homem',
    said: 'de imposto, tudo num ano',
    over: 'Em {years} anos: {tax}. São {less} a menos.',
    overSame: 'Em {years} anos: {tax}. Não é menos.',
    pick: 'O imposto, se receberes ao longo de',
    year: '1 ano',
    years: '{years} anos',
    scope: 'De uma caixa de pensões ou do pilar 3a, em partes iguais. Taxas de 2026.',
    private: 'Calculado no teu navegador. O valor nunca sai desta página.',
    small: 'Podem somar-se até CHF 25 de imposto federal: a lei deixa isso em aberto.',
    noScript: `Para ${AMOUNT} em Genebra. Ativa o JavaScript para experimentar o teu.`,
    share: 'Partilhar',
    copied: 'Copiado',
    shareLess: `Em {years} anos em vez de um, a minha pensão em capital paga menos {percent}${NB}% de imposto. E a tua?`,
    shareTry: 'Quanto imposto paga uma pensão recebida em capital? Experimenta com a tua.',
    cantonsTitle: `O mesmo dinheiro, ${HOW_MANY.pt} cantões.`,
    cantonsText: 'O imposto em cada capital, tudo num ano, em francos.',
    columns: ['Cantão', 'Imposto'],
    why: [
      'Quanto mais de uma vez, mais alta a taxa.',
      'Este dinheiro paga imposto uma vez, [à parte do teu rendimento](apart). O que recebes no mesmo ano soma-se, e na maioria dos cantões a taxa sobe com a soma. No ano seguinte recomeça de baixo.',
    ],
    day: [
      'Vais mudar de casa? Decide o dia do pagamento.',
      'Para o salário conta o 31 de dezembro. Para este dinheiro conta [o cantão onde vives no dia em que é devido](move).',
    ],
    opinion: 'A nossa opinião',
    spread: [
      'Não recebas tudo de uma vez.',
      'Duas ou três contas 3a podem ser pagas em anos diferentes, [a partir de cinco anos antes da idade de referência](pillar3a). Uma caixa de pensões pode pagar [em três etapas no máximo](steps). Pergunta à tua, e às finanças, antes de assinar.',
    ],
    life: [
      'O capital acaba. Uma renda não.',
      'O imposto é a parte pequena. Uma renda chega todos os meses enquanto viveres; um capital tem de durar. Leva o teu tempo, e pergunta a alguém que não te venda nada.',
    ],
    faqTitle: 'O que as pessoas perguntam',
    faq: [
      [
        'Soma-se ao meu rendimento?',
        'Não. Um capital de previdência tem [um imposto próprio](apart), uma só vez, para o ano em que é pago.',
      ],
      [
        'Onde se paga menos?',
        `Por ${AMOUNT} num ano, uma pessoa sozinha, nestas ${COUNT} comunas: ${low.name} (${low.canton}), com ${LEAST}. Onde mais: ${high.name} (${high.canton}), com ${MOST}. Os outros ${MISSING.pt} cantões ainda não estão aqui.`,
      ],
      [
        'Somos casados. Conta em conjunto?',
        'O que os dois recebem no mesmo ano soma-se, para o imposto federal e na maioria destes cantões. As duas Basileias tributam cada um à parte. Em anos diferentes, cada pagamento é tributado sozinho.',
      ],
      [
        'A caixa de pensões pode pagar por partes?',
        `Sim, [em três etapas no máximo](steps). Tudo o que é pago no mesmo ano civil é uma etapa. A primeira é de pelo menos 20${NB}%, a não ser que a tua caixa permita menos. Antes da idade de referência, [a parte que recebes não pode ser maior do que a redução do teu salário](early).`,
      ],
      [
        'E se eu sair da Suíça?',
        'Nesse caso é tributado na fonte, com outras regras. Esta página não faz essa conta.',
      ],
      [
        'O que é contado?',
        'O imposto federal, cantonal e comunal às taxas de 2026, para dinheiro pago na reforma, para a tua casa ou para trabalhares por conta própria. Sem filhos nem imposto de culto. Em vários anos: partes iguais, sempre às mesmas taxas. No Ticino a taxa depende da idade e do sexo, e a tabela usa um homem de 65 anos. É uma estimativa, feita com o motor da aplicação.',
      ],
    ],
    ctaTitle: 'Recebeste algum este ano?',
    ctaText: 'Diz ao Taxpresso quanto. Ele põe-no na linha certa da tua declaração. Grátis.',
  },
};
