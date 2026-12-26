// The pillar 3a page (/en/3a/): what a payment saves you, worked out in the browser by the app's own
// engine (site/calc), then what to do about it. The rules rest on the documents named in LAW; what
// we would do ourselves is marked as our opinion, with who else says it.
import { CANTONS, HOW_MANY } from './cantons.ts';
import type { Lang } from './content.ts';

const NB = '\u00a0';

/** The page's path from a language's prefix ('/en/' -> '/en/3a/'). */
export const threeAPath = (p: string) => `${p}3a/`;

/** The address people share: vercel.json sends it to the reader's own language. */
export const THREE_A_SHORT = 'https://www.taxpresso.ch/3a';

/** The page's script, bundled by the build (site/calc/main.ts). */
export const THREE_A_SCRIPT = '/3a.js';

/**
 * The limits, in francs: 2026 and 2027 with a pension fund and without, and the most a catch-up can
 * be in a year (ch-na-ifd-chiffres-reperes-3a, section 9; ch-na-law-opp3 art. 7 and 7a, PDF p. 6-7).
 * A test compares 2026's with the app's (rules-ch, PILLAR3A_2026).
 */
export const LIMITS = {
  2026: { fund: 7258, none: 36_288 },
  2027: { fund: 7373, none: 36_864 },
} as const;

const fedlex = (act: string, lang: Lang, at = '') =>
  `https://www.fedlex.admin.ch/eli/cc/${act}/${lang === 'de' || lang === 'it' ? lang : 'fr'}${at}`;
const finma = (lang: Lang) =>
  `https://www.finma.ch/${lang === 'de' || lang === 'fr' || lang === 'it' ? lang : 'en'}/news/2026/11/20261123-mm-aa-versicherungsvermittler/`;
const moneyland = (lang: Lang) =>
  lang === 'de'
    ? 'https://www.moneyland.ch/de/saeule-3a-fehler'
    : lang === 'fr'
      ? 'https://www.moneyland.ch/fr/pilier-3a-erreurs-eviter-conseils'
      : 'https://www.moneyland.ch/en/pillar-3a-mistakes';

/** Where the page's statements come from. The law and the figures first, then the press. */
export const LINKS = (lang: Lang) => ({
  // ch-na-law-opp3 (RS 831.461.3): art. 3 (withdrawal), 7 (who and how much), 7a (catching up)
  opp3: fedlex('1985/1778_1778_1778', lang),
  catchUp: fedlex('1985/1778_1778_1778', lang, '#art_7_a'),
  // ch-na-law-lifd (RS 642.11): art. 16 al. 3 (private capital gains), 33 al. 1 let. g (insurance)
  lifd: fedlex('1991/1184_1184_1184', lang),
  poorSwiss: 'https://thepoorswiss.com/viac-vs-finpension-3a/',
  srf: 'https://www.srf.ch/sendungen/kassensturz-espresso/tests/finanzen-versicherungen/saeule-3a-im-vergleich-3a-apps-stechen-banken-mit-tiefen-gebuehren-aus',
  vz: 'https://www.vermoegenszentrum.ch/wissen/haende-weg-von-gemischten-lebensversicherungen',
  moneyland: moneyland(lang),
  finma: finma(lang),
});

export interface ThreeACopy {
  htmlTitle: string;
  metaDescription: string;
  /** The link to the page, in the top bar and on the home page's strip. */
  nav: string;
  strip: string;
  /** The same link once the year is over (film.js, by the date). */
  stripAfter: string;
  title: string;
  form: {
    salary: string;
    partner: string;
    canton: string;
    commune: string;
    alone: string;
    married: string;
    children: string;
  };
  /** In the cup: above and under the amount. "{room}" is what is left to pay in. */
  youSave: string;
  ifYouPay: string;
  /** Once the year is over, instead of `ifYouPay`: a payment then counts for the new year. */
  nextYear: string;
  /** The engine gives no tax at a few incomes: Aargau just above a step, Vaud near its legal maximum. */
  noAnswer: string;
  noScript: string;
  private: string;
  atSource: string;
  share: string;
  picture: string;
  copied: string;
  /** What "Share" writes. "{saving}" is the amount on the page. */
  shareText: string;
  cantonsTitle: string;
  cantonsText: string;
  /** The table's columns, for screen readers and search engines. */
  columns: readonly [canton: string, tax: string, saving: string];
  opinion: string;
  /** The four posters under it, each with its drawing. Links: "[text](key)" with a key of LINKS. */
  late: readonly [title: string, text: string];
  /** OPP 3 art. 7a al. 1, in an official language (Fedlex), else translated. */
  law: readonly [quote: string, source: string];
  where: readonly [title: string, text: string];
  agent: readonly [title: string, text: string];
  /** VZ's example: just under CHF 4,900 of CHF 8,000 is saved, the rest pays for all three. */
  kept: readonly [saved: string, rest: string];
  threeB: readonly [title: string, text: string];
  ours: string;
  faqTitle: string;
  faq: readonly (readonly [question: string, answer: string])[];
  sources: string;
  ctaTitle: string;
  ctaText: string;
}

export const THREE_A: Record<Lang, ThreeACopy> = {
  en: {
    htmlTitle: `Pillar 3a calculator 2026: the tax you save, in ${CANTONS.length} cantons · Taxpresso`,
    metaDescription: `Type your salary and see what a pillar 3a payment saves you in tax, in ${HOW_MANY.en} Swiss cantons. It runs in your browser and sends nothing. Then: missed years, where to open one, and why not from an agent.`,
    nav: 'Pillar 3a',
    strip: 'Pillar 3a closes on 31 December. What would it save you?',
    stripAfter: 'Missed pillar 3a in 2026? It’s not lost.',
    title: 'What does pillar 3a save you?',
    form: {
      salary: 'Your gross salary, per year',
      partner: 'Your partner’s gross salary',
      canton: 'Canton',
      commune: 'Commune',
      alone: 'Just me',
      married: 'Married',
      children: 'Children',
    },
    youSave: 'less tax',
    ifYouPay: 'if you pay in {room} by 31 December',
    nextYear: 'a year, for paying in {room}',
    noAnswer: 'At this income, the law leaves a point open here. We don’t guess.',
    noScript: 'For a single person on CHF 100’000 in Geneva. Turn on JavaScript to try your own.',
    private: 'Worked out in your browser. Your salary never leaves this page.',
    atSource:
      'Taxed at source? You only get this with an ordinary tax assessment: ask for it by 31 March. [Does it pay?](/en/source-tax/)',
    share: 'Share',
    picture: 'Save the picture',
    copied: 'Copied',
    shareText: 'Pillar 3a would save me {saving} in tax this year. And you?',
    cantonsTitle: `Same salary, ${HOW_MANY.en} cantons.`,
    cantonsText: 'Your income tax for the year, and what 3a takes off it.',
    columns: ['Canton', 'Income tax', '3a saves'],
    opinion: 'Our opinion',
    late: [
      'Missed it? Not lost.',
      'Miss a year from 2025 on and you can pay it in later, up to ten years back: first this year’s full payment, then the missed one on top. It works for any year you were earning.',
    ],
    law: [
      'Employees and the self-employed may also deduct from their income contributions paid as a buy-in.',
      'OPP 3, art. 7a, our translation',
    ],
    where: [
      'Where we’d open one.',
      'In an app with low yearly costs, like VIAC or finpension. [Swiss public TV](srf) found some cost about half as much as classic bank funds. [Which of the two? The Poor Swiss compares them](poorSwiss)',
    ],
    agent: [
      'Not from an agent, an insurer or the bank counter.',
      'They earn on what they sell you, and you pay for it, year after year. Need life cover? Buy it on its own. In [an example from VZ](vz), which sells advice itself, CHF 8’000 a year goes into a life insurance policy with savings:',
    ],
    kept: ['CHF 4’900 saved', 'CHF 3’100 for cover, admin and commissions'],
    threeB: [
      'Pillar 3b? We’d skip it.',
      'It’s rarely deductible: your health insurance usually fills that deduction already. Geneva and Fribourg deduct part of it. A plain low-cost fund does the same job, its price gains are tax-free too, and you can sell any day. [The law: LIFD, art. 16 and 33](lifd)',
    ],
    ours: 'That’s what we’d do, not advice on your situation. Do what suits you. We earn nothing from these links.',
    faqTitle: 'Good to know',
    faq: [
      [
        'By when?',
        'The money has to be in your 3a account by 31 December. Make the transfer a few days earlier. A payment in January counts for the new year.',
      ],
      [
        'How much can I pay in?',
        'With a pension fund (2nd pillar): CHF 7’258 for 2026, CHF 7’373 for 2027. Without one: 20 % of what you earn, up to CHF 36’288 for 2026 and CHF 36’864 for 2027. In a couple, everyone who earns has their own limit.',
      ],
      [
        'How does catching up work?',
        'Three conditions: you were allowed to pay in that year, you pay the current year in full first, and you haven’t started drawing your 3a. In any one year, you catch up at most the limit for people with a pension fund, however many years you missed: CHF 7’258 in 2026. You ask your 3a provider in writing. Years before 2025 can’t be caught up. You get the tax saving in the year you pay.',
      ],
      [
        'When do I get the money back?',
        'From five years before retirement age. Sooner if you buy the home you live in, start working for yourself or leave Switzerland for good. The payout is taxed, separately from your other income.',
      ],
      [
        'Shares or an account?',
        'Funds go up and down. If you need the money within about ten years, a plain 3a account is safer. SRF’s test says the same.',
      ],
      [
        'How do you work it out?',
        'With the same engine as the Taxpresso app. From your gross salary we take off 12 % for social insurance and your pension fund, then average health premiums and the standard deductions. We leave out church tax, rent and everything else, and use the canton’s main town unless you choose another. It’s an estimate.',
      ],
    ],
    sources: 'Sources',
    ctaTitle: 'That was one line of your tax return.',
    ctaText: 'Taxpresso does the rest with you, in Claude or ChatGPT. Free.',
  },
  fr: {
    htmlTitle: `Calculateur 3e pilier A 2026 : l’impôt économisé, dans ${CANTONS.length} cantons · Taxpresso`,
    metaDescription: `Indiquez votre salaire et voyez l’impôt qu’un versement au 3e pilier A vous fait économiser, dans ${HOW_MANY.fr} cantons. Tout se calcule dans votre navigateur, rien n’est envoyé. Et aussi : les années manquées, où l’ouvrir, et pourquoi pas chez un agent.`,
    nav: 'Pilier 3a',
    strip: `Le 3e pilier A ferme le 31 décembre. Et vous, combien d’impôt en moins${NB}?`,
    stripAfter: `Pilier 3a manqué en 2026${NB}? Il n’est pas perdu.`,
    title: `Combien d’impôt en moins avec le pilier 3a${NB}?`,
    form: {
      salary: 'Votre salaire brut par an',
      partner: 'Le salaire brut de votre conjoint',
      canton: 'Canton',
      commune: 'Commune',
      alone: 'Personne seule',
      married: 'Couple marié',
      children: 'Enfants',
    },
    youSave: 'd’impôt en moins',
    ifYouPay: 'si vous versez {room} d’ici au 31 décembre',
    nextYear: 'par an, en versant {room}',
    noAnswer: 'À ce revenu, la loi laisse ici un point ouvert. Nous ne devinons pas.',
    noScript:
      'Pour une personne seule qui gagne CHF 100’000 à Genève. Activez JavaScript pour essayer avec votre salaire.',
    private: 'Calculé dans votre navigateur. Votre salaire ne quitte pas cette page.',
    atSource: `Imposé à la source${NB}? Il faut alors une taxation ordinaire ultérieure (TOU), à demander avant le 31 mars. [Est-ce que cela vaut la peine${NB}?](/fr/source-tax/)`,
    share: 'Partager',
    picture: 'Enregistrer l’image',
    copied: 'Copié',
    shareText: `Le pilier 3a m’économiserait {saving} d’impôt cette année. Et vous${NB}?`,
    cantonsTitle: `Même salaire, ${HOW_MANY.fr} cantons.`,
    cantonsText: 'Votre impôt sur le revenu pour l’année, et ce que le 3a en retire.',
    columns: ['Canton', 'Impôt sur le revenu', 'Économie avec le 3a'],
    opinion: 'Notre avis',
    late: [
      `Oublié${NB}? Pas perdu.`,
      `Une année manquée depuis 2025 se rattrape, jusqu’à dix ans plus tard${NB}: d’abord le versement complet de l’année en cours, puis celui que vous avez manqué. Cela vaut pour chaque année où vous aviez un revenu du travail.`,
    ],
    law: [
      'Outre les cotisations visées à l’art. 7, al. 1, les salariés et les indépendants peuvent déduire de leur revenu les cotisations versées à titre de rachat […]',
      'OPP 3, art. 7a, al. 1',
    ],
    where: [
      'Où nous l’ouvririons.',
      `Dans une app aux frais annuels bas, comme VIAC ou finpension. [La télévision publique alémanique](srf) a constaté que certaines coûtent environ moitié moins que les fonds classiques des banques. [Laquelle des deux${NB}? The Poor Swiss les compare (en anglais)](poorSwiss)`,
    ],
    agent: [
      'Pas chez un agent, un assureur ou au guichet de la banque.',
      `Ils gagnent sur ce qu’ils vous vendent, et c’est vous qui payez, année après année. Besoin d’une assurance décès${NB}? Prenez-la à part. Dans [un exemple de VZ (en allemand)](vz), qui vend lui-même du conseil, CHF 8’000 par an vont dans une assurance-vie avec épargne${NB}:`,
    ],
    kept: ['CHF 4’900 épargnés', 'CHF 3’100 pour la couverture, la gestion et les commissions'],
    threeB: [
      `Le pilier 3b${NB}? Nous passerions notre tour.`,
      `Il est rarement déductible${NB}: votre assurance-maladie remplit en général déjà cette déduction. Genève et Fribourg en déduisent une partie. Un simple fonds à bas frais fait le même travail, ses gains en capital ne sont pas imposés non plus, et vous vendez quand vous voulez. [La loi${NB}: LIFD, art. 16 et 33](lifd)`,
    ],
    ours: 'C’est ce que nous ferions, pas un conseil pour votre situation. Faites comme vous voulez. Ces liens ne nous rapportent rien.',
    faqTitle: 'Bon à savoir',
    faq: [
      [
        `Jusqu’à quand${NB}?`,
        'L’argent doit être sur votre compte 3a le 31 décembre au plus tard. Faites le virement quelques jours avant. Un versement en janvier compte pour la nouvelle année.',
      ],
      [
        `Combien puis-je verser${NB}?`,
        `Avec une caisse de pension (2e pilier)${NB}: CHF 7’258 pour 2026, CHF 7’373 pour 2027. Sans${NB}: 20 % de ce que vous gagnez, au maximum CHF 36’288 pour 2026 et CHF 36’864 pour 2027. Dans un couple, chaque personne qui travaille a sa propre limite.`,
      ],
      [
        `Comment rattraper une année${NB}?`,
        `Trois conditions${NB}: vous aviez le droit de verser cette année-là, vous versez d’abord le maximum de l’année en cours, et vous n’avez pas commencé à toucher votre 3a. En une année, vous rattrapez au plus la limite des personnes avec caisse de pension${NB}: CHF 7’258 en 2026. La demande se fait par écrit à votre fondation 3a. Les années d’avant 2025 ne se rattrapent pas. L’économie d’impôt vient l’année où vous payez.`,
      ],
      [
        `Quand puis-je récupérer l’argent${NB}?`,
        'Dès cinq ans avant l’âge de référence. Plus tôt si vous achetez le logement où vous habitez, si vous vous mettez à votre compte ou si vous quittez définitivement la Suisse. Le versement est imposé, séparément de vos autres revenus.',
      ],
      [
        `Des fonds ou un compte${NB}?`,
        'Les fonds montent et descendent. Si vous avez besoin de l’argent d’ici une dizaine d’années, un simple compte 3a est plus sûr. Le test de la SRF dit la même chose.',
      ],
      [
        `Comment calculez-vous${NB}?`,
        `Avec le même moteur que l’app Taxpresso. De votre salaire brut, nous retirons 12 % pour les assurances sociales et la caisse de pension, puis des primes maladie moyennes et les déductions forfaitaires. Sans impôt ecclésiastique, ni loyer, ni autre déduction, et au chef-lieu du canton si vous ne choisissez pas de commune. C’est une estimation.`,
      ],
    ],
    sources: 'Sources',
    ctaTitle: 'C’était une ligne de votre déclaration.',
    ctaText: 'Taxpresso fait le reste avec vous, dans Claude ou ChatGPT. Gratuitement.',
  },
  de: {
    htmlTitle: `Säule 3a Rechner 2026: so viel Steuern sparst du, in ${CANTONS.length} Kantonen · Taxpresso`,
    metaDescription: `Gib deinen Lohn ein und sieh, wie viel Steuern dir eine Einzahlung in die Säule 3a spart, in ${HOW_MANY.de} Kantonen. Alles rechnet in deinem Browser, nichts wird verschickt. Dazu: verpasste Jahre, wo eröffnen, und warum nicht beim Vertreter.`,
    nav: 'Säule 3a',
    strip: 'Die Säule 3a schliesst am 31. Dezember. Was spart sie dir?',
    stripAfter: 'Säule 3a 2026 verpasst? Sie ist nicht verloren.',
    title: 'Was spart dir die Säule 3a?',
    form: {
      salary: 'Dein Bruttolohn pro Jahr',
      partner: 'Bruttolohn deiner Partnerin oder deines Partners',
      canton: 'Kanton',
      commune: 'Gemeinde',
      alone: 'Nur ich',
      married: 'Verheiratet',
      children: 'Kinder',
    },
    youSave: 'weniger Steuern',
    ifYouPay: 'wenn du bis 31. Dezember {room} einzahlst',
    nextYear: 'pro Jahr, wenn du {room} einzahlst',
    noAnswer: 'Bei diesem Einkommen lässt das Gesetz hier einen Punkt offen. Wir raten nicht.',
    noScript:
      'Für eine alleinstehende Person mit CHF 100’000 Lohn in Genf. Schalte JavaScript ein, um deinen Lohn zu testen.',
    private: 'In deinem Browser berechnet. Dein Lohn verlässt diese Seite nicht.',
    atSource:
      'Quellenbesteuert? Dann brauchst du eine nachträgliche ordentliche Veranlagung (NOV): bis 31. März beantragen. [Lohnt es sich?](/de/source-tax/)',
    share: 'Teilen',
    picture: 'Bild speichern',
    copied: 'Kopiert',
    shareText: 'Die Säule 3a würde mir dieses Jahr {saving} Steuern sparen. Und dir?',
    cantonsTitle: `Gleicher Lohn, ${HOW_MANY.de} Kantone.`,
    cantonsText: 'Deine Einkommenssteuer im Jahr, und was die 3a davon wegnimmt.',
    columns: ['Kanton', 'Einkommenssteuer', 'Ersparnis mit 3a'],
    opinion: 'Unsere Meinung',
    late: [
      'Verpasst? Nicht verloren.',
      'Ein verpasstes Jahr ab 2025 kannst du nachholen, bis zu zehn Jahre später: zuerst die volle Einzahlung des laufenden Jahres, dann die verpasste obendrauf. Das gilt für jedes Jahr, in dem du Erwerbseinkommen hattest.',
    ],
    law: [
      'Arbeitnehmer und Selbständigerwerbende können […] Beiträge als Einkauf in die gebundene Selbstvorsorge leisten und diese von ihrem Einkommen abziehen […]',
      'BVV 3, Art. 7a Abs. 1',
    ],
    where: [
      'Wo wir sie eröffnen würden.',
      'In einer App mit tiefen jährlichen Kosten, wie VIAC oder finpension. [Der SRF-Kassensturz](srf) fand: Manche kosten nur etwa halb so viel wie klassische Bankfonds. [Welche von beiden? The Poor Swiss vergleicht (auf Englisch)](poorSwiss)',
    ],
    agent: [
      'Nicht beim Vertreter, bei der Versicherung oder am Bankschalter.',
      'Sie verdienen an dem, was sie dir verkaufen, und du zahlst dafür, Jahr für Jahr. Brauchst du eine Todesfallversicherung? Schliess sie separat ab. In [einem Beispiel des VZ](vz), das selbst Beratung verkauft, fliessen CHF 8’000 im Jahr in eine Lebensversicherung mit Sparteil:',
    ],
    kept: ['CHF 4’900 gespart', 'CHF 3’100 für Schutz, Verwaltung und Provisionen'],
    threeB: [
      'Säule 3b? Würden wir lassen.',
      'Sie ist selten abziehbar: Deine Krankenkasse füllt diesen Abzug meist schon. Genf und Freiburg ziehen einen Teil ab. Ein einfacher, günstiger Fonds leistet dasselbe, seine Kursgewinne sind ebenfalls steuerfrei, und du kannst jederzeit verkaufen. [Das Gesetz: DBG, Art. 16 und 33](lifd)',
    ],
    ours: 'So würden wir es machen. Das ist keine Beratung für deine Situation: Mach, was für dich passt. An diesen Links verdienen wir nichts.',
    faqTitle: 'Gut zu wissen',
    faq: [
      [
        'Bis wann?',
        'Das Geld muss spätestens am 31. Dezember auf deinem 3a-Konto sein. Überweise ein paar Tage früher. Eine Einzahlung im Januar zählt für das neue Jahr.',
      ],
      [
        'Wie viel kann ich einzahlen?',
        'Mit Pensionskasse (2. Säule): CHF 7’258 für 2026, CHF 7’373 für 2027. Ohne: 20 % von dem, was du verdienst, höchstens CHF 36’288 für 2026 und CHF 36’864 für 2027. Bei Paaren hat jede Person mit Erwerbseinkommen ihre eigene Grenze.',
      ],
      [
        'Wie hole ich ein Jahr nach?',
        'Drei Bedingungen: Du durftest in jenem Jahr einzahlen, du zahlst zuerst das Maximum des laufenden Jahres ein, und du beziehst deine 3a noch nicht. Pro Jahr kannst du höchstens die Grenze für Leute mit Pensionskasse nachholen: CHF 7’258 im Jahr 2026. Den Antrag stellst du schriftlich bei deiner 3a-Stiftung. Jahre vor 2025 lassen sich nicht nachholen. Die Steuern sparst du in dem Jahr, in dem du zahlst.',
      ],
      [
        'Wann bekomme ich das Geld zurück?',
        'Ab fünf Jahren vor dem Referenzalter. Früher, wenn du das Zuhause kaufst, in dem du wohnst, dich selbständig machst oder die Schweiz endgültig verlässt. Die Auszahlung wird besteuert, getrennt von deinem übrigen Einkommen.',
      ],
      [
        'Fonds oder Konto?',
        'Fonds steigen und fallen. Brauchst du das Geld in den nächsten rund zehn Jahren, ist ein einfaches 3a-Konto sicherer. Das sagt auch der Test von SRF.',
      ],
      [
        'Wie rechnet ihr das aus?',
        'Mit demselben Rechenkern wie die Taxpresso-App. Vom Bruttolohn ziehen wir 12 % für Sozialversicherungen und Pensionskasse ab, dann durchschnittliche Krankenkassenprämien und die Pauschalabzüge. Ohne Kirchensteuer, Miete und weitere Abzüge, und mit dem Hauptort des Kantons, wenn du keine andere Gemeinde wählst. Es ist eine Schätzung.',
      ],
    ],
    sources: 'Quellen',
    ctaTitle: 'Das war eine Zeile deiner Steuererklärung.',
    ctaText: 'Den Rest macht Taxpresso mit dir, in Claude oder ChatGPT. Kostenlos.',
  },
  it: {
    htmlTitle: `Calcolatore pilastro 3a 2026: quante imposte risparmi, in ${CANTONS.length} cantoni · Taxpresso`,
    metaDescription: `Scrivi il tuo salario e guarda quante imposte ti fa risparmiare un versamento nel pilastro 3a, in ${HOW_MANY.it} cantoni. Tutto si calcola nel tuo browser, niente viene inviato. E poi: anni mancati, dove aprirlo e perché non da un agente.`,
    nav: 'Pilastro 3a',
    strip: 'Il pilastro 3a chiude il 31 dicembre. Quanto ti farebbe risparmiare?',
    stripAfter: 'Pilastro 3a mancato nel 2026? Non è perso.',
    title: 'Quanto ti fa risparmiare il pilastro 3a?',
    form: {
      salary: 'Il tuo salario lordo annuo',
      partner: 'Il salario lordo del tuo partner',
      canton: 'Cantone',
      commune: 'Comune',
      alone: 'Solo io',
      married: 'Sposati',
      children: 'Figli',
    },
    youSave: 'di imposte in meno',
    ifYouPay: 'se versi {room} entro il 31 dicembre',
    nextYear: 'all’anno, versando {room}',
    noAnswer: 'Con questo reddito, qui la legge lascia un punto aperto. Non tiriamo a indovinare.',
    noScript:
      'Per una persona sola con CHF 100’000 di salario a Ginevra. Attiva JavaScript per provare con il tuo.',
    private: 'Calcolato nel tuo browser. Il tuo salario non lascia questa pagina.',
    atSource:
      'Tassato alla fonte? Ti serve una tassazione ordinaria ulteriore (TOU), da chiedere entro il 31 marzo. [Conviene?](/it/source-tax/)',
    share: 'Condividi',
    picture: 'Salva l’immagine',
    copied: 'Copiato',
    shareText: 'Il pilastro 3a mi farebbe risparmiare {saving} di imposte quest’anno. E a te?',
    cantonsTitle: `Stesso salario, ${HOW_MANY.it} cantoni.`,
    cantonsText: 'La tua imposta sul reddito dell’anno, e quanto ne toglie il 3a.',
    columns: ['Cantone', 'Imposta sul reddito', 'Risparmio con il 3a'],
    opinion: 'La nostra opinione',
    late: [
      'L’hai saltato? Non è perso.',
      'Un anno mancato dal 2025 in poi si recupera, fino a dieci anni dopo: prima il versamento completo dell’anno in corso, poi quello mancato. Vale per ogni anno in cui avevi un reddito da lavoro.',
    ],
    law: [
      'I salariati e gli indipendenti possono versare e dedurre dal loro reddito […] contributi a titolo di riscatto nella previdenza individuale vincolata […]',
      'OPP 3, art. 7a cpv. 1',
    ],
    where: [
      'Dove lo apriremmo noi.',
      'In un’app con costi annui bassi, come VIAC o finpension. [La televisione pubblica SRF](srf) ha visto che alcune costano circa la metà dei fondi bancari classici. [Quale delle due? The Poor Swiss le confronta (in inglese)](poorSwiss)',
    ],
    agent: [
      'Non da un agente, da un assicuratore o allo sportello della banca.',
      'Guadagnano su quello che ti vendono, e paghi tu, anno dopo anno. Ti serve un’assicurazione in caso di morte? Prendila a parte. In [un esempio di VZ (in tedesco)](vz), che vende a sua volta consulenza, CHF 8’000 all’anno vanno in un’assicurazione sulla vita con risparmio:',
    ],
    kept: ['CHF 4’900 risparmiati', 'CHF 3’100 per copertura, gestione e commissioni'],
    threeB: [
      'Pilastro 3b? Noi lo lasceremmo stare.',
      'È raramente deducibile: di solito la cassa malati riempie già quella deduzione. Ginevra e Friburgo ne deducono una parte. Un semplice fondo a basso costo fa lo stesso lavoro, anche i suoi utili in capitale sono esenti, e vendi quando vuoi. [La legge: LIFD, art. 16 e 33](lifd)',
    ],
    ours: 'Noi faremmo così. Non è una consulenza sulla tua situazione: fai quello che va bene per te. Da questi link non guadagniamo nulla.',
    faqTitle: 'Buono a sapersi',
    faq: [
      [
        'Entro quando?',
        'I soldi devono essere sul tuo conto 3a entro il 31 dicembre. Fai il bonifico qualche giorno prima. Un versamento a gennaio conta per il nuovo anno.',
      ],
      [
        'Quanto posso versare?',
        'Con una cassa pensioni (2° pilastro): CHF 7’258 per il 2026, CHF 7’373 per il 2027. Senza: il 20 % di quello che guadagni, al massimo CHF 36’288 per il 2026 e CHF 36’864 per il 2027. In coppia, chi lavora ha ciascuno il proprio limite.',
      ],
      [
        'Come recupero un anno?',
        'Tre condizioni: in quell’anno avevi il diritto di versare, versi prima il massimo dell’anno in corso e non hai ancora iniziato a riscuotere il tuo 3a. In un anno recuperi al massimo il limite di chi ha una cassa pensioni: CHF 7’258 nel 2026. La richiesta si fa per iscritto alla tua fondazione 3a. Gli anni prima del 2025 non si recuperano. Il risparmio d’imposta arriva nell’anno in cui versi.',
      ],
      [
        'Quando riavrò i soldi?',
        'Da cinque anni prima dell’età di riferimento. Prima, se compri la casa in cui vivi, ti metti in proprio o lasci definitivamente la Svizzera. Il pagamento è tassato, separatamente dagli altri redditi.',
      ],
      [
        'Fondi o conto?',
        'I fondi salgono e scendono. Se ti servono i soldi entro una decina d’anni, un semplice conto 3a è più sicuro. Lo dice anche il test della SRF.',
      ],
      [
        'Come lo calcolate?',
        'Con lo stesso motore dell’app Taxpresso. Dal salario lordo togliamo il 12 % per assicurazioni sociali e cassa pensioni, poi premi medi della cassa malati e le deduzioni forfettarie. Senza imposta di culto, affitto o altre deduzioni, e nel comune principale del cantone se non ne scegli un altro. È una stima.',
      ],
    ],
    sources: 'Fonti',
    ctaTitle: 'Era una riga della tua dichiarazione.',
    ctaText: 'Il resto lo fa Taxpresso con te, in Claude o ChatGPT. Gratis.',
  },
  es: {
    htmlTitle: `Calculadora pilar 3a 2026: los impuestos que ahorras, en ${CANTONS.length} cantones · Taxpresso`,
    metaDescription: `Escribe tu salario y mira cuántos impuestos te ahorra una aportación al pilar 3a, en ${HOW_MANY.es} cantones suizos. Todo se calcula en tu navegador y no se envía nada. Además: años perdidos, dónde abrirlo y por qué no con un agente.`,
    nav: 'Pilar 3a',
    strip: 'El pilar 3a cierra el 31 de diciembre. ¿Cuánto te ahorraría?',
    stripAfter: '¿Se te pasó el pilar 3a en 2026? No está perdido.',
    title: '¿Cuánto te ahorra el pilar 3a?',
    form: {
      salary: 'Tu salario bruto anual',
      partner: 'El salario bruto de tu pareja',
      canton: 'Cantón',
      commune: 'Municipio',
      alone: 'Solo yo',
      married: 'En matrimonio',
      children: 'Hijos',
    },
    youSave: 'menos de impuestos',
    ifYouPay: 'si aportas {room} hasta el 31 de diciembre',
    nextYear: 'al año, aportando {room}',
    noAnswer: 'Con estos ingresos, la ley deja aquí un punto abierto. No lo adivinamos.',
    noScript:
      'Para una persona sola con CHF 100’000 de salario en Ginebra. Activa JavaScript para probar con el tuyo.',
    private: 'Calculado en tu navegador. Tu salario no sale de esta página.',
    atSource:
      '¿Pagas el impuesto en la fuente? Entonces necesitas una tributación ordinaria posterior (TOU): pídela antes del 31 de marzo. [¿Conviene?](/es/source-tax/)',
    share: 'Compartir',
    picture: 'Guardar la imagen',
    copied: 'Copiado',
    shareText: 'El pilar 3a me ahorraría {saving} de impuestos este año. ¿Y a ti?',
    cantonsTitle: `El mismo salario, ${HOW_MANY.es} cantones.`,
    cantonsText: 'Tu impuesto sobre la renta del año, y lo que le quita el 3a.',
    columns: ['Cantón', 'Impuesto sobre la renta', 'Ahorro con el 3a'],
    opinion: 'Nuestra opinión',
    late: [
      '¿Se te pasó? No está perdido.',
      'Un año perdido desde 2025 se puede recuperar, hasta diez años después: primero la aportación completa del año en curso y luego la que faltó. Vale para cada año en que tenías ingresos del trabajo.',
    ],
    law: [
      'Los asalariados y los autónomos también pueden deducir de sus ingresos las aportaciones pagadas como rescate.',
      'OPP 3, art. 7a, traducción nuestra',
    ],
    where: [
      'Dónde lo abriríamos.',
      'En una app con costes anuales bajos, como VIAC o finpension. [La televisión pública suiza SRF](srf) vio que algunas cuestan más o menos la mitad que los fondos clásicos de los bancos. [¿Cuál de las dos? The Poor Swiss las compara (en inglés)](poorSwiss)',
    ],
    agent: [
      'No con un agente, una aseguradora ni en la ventanilla del banco.',
      'Ganan con lo que te venden, y lo pagas tú, año tras año. ¿Necesitas un seguro de vida? Contrátalo aparte. En [un ejemplo de VZ (en alemán)](vz), que también vende asesoría, CHF 8’000 al año van a un seguro de vida con ahorro:',
    ],
    kept: ['CHF 4’900 ahorrados', 'CHF 3’100 para cobertura, gestión y comisiones'],
    threeB: [
      '¿Pilar 3b? Nosotros pasaríamos.',
      'Casi nunca se deduce: tu seguro médico suele llenar ya esa deducción. Ginebra y Friburgo deducen una parte. Un fondo sencillo y barato hace lo mismo, sus ganancias de capital tampoco pagan impuestos y puedes vender cuando quieras. [La ley: LIFD, art. 16 y 33](lifd)',
    ],
    ours: 'Es lo que haríamos nosotros, no un consejo para tu situación. Haz lo que te convenga. No ganamos nada con estos enlaces.',
    faqTitle: 'Conviene saberlo',
    faq: [
      [
        '¿Hasta cuándo?',
        'El dinero tiene que estar en tu cuenta 3a el 31 de diciembre como muy tarde. Haz la transferencia unos días antes. Una aportación en enero cuenta para el nuevo año.',
      ],
      [
        '¿Cuánto puedo aportar?',
        'Con caja de pensiones (2.º pilar): CHF 7’258 para 2026, CHF 7’373 para 2027. Sin ella: el 20 % de lo que ganas, como máximo CHF 36’288 para 2026 y CHF 36’864 para 2027. En pareja, cada persona que trabaja tiene su propio límite.',
      ],
      [
        '¿Cómo recupero un año?',
        'Tres condiciones: ese año tenías derecho a aportar, primero aportas el máximo del año en curso y todavía no has empezado a cobrar tu 3a. En un año recuperas como máximo el límite de quien tiene caja de pensiones: CHF 7’258 en 2026. Se pide por escrito a tu fundación 3a. Los años anteriores a 2025 no se recuperan. El ahorro de impuestos llega el año en que pagas.',
      ],
      [
        '¿Cuándo recupero el dinero?',
        'Desde cinco años antes de la edad de referencia. Antes, si compras la vivienda en la que vives, te haces autónomo o te vas de Suiza definitivamente. El cobro paga impuestos, aparte de tus demás ingresos.',
      ],
      [
        '¿Fondos o cuenta?',
        'Los fondos suben y bajan. Si necesitas el dinero en unos diez años, una cuenta 3a sencilla es más segura. La prueba de la SRF dice lo mismo.',
      ],
      [
        '¿Cómo lo calculáis?',
        'Con el mismo motor que la app Taxpresso. Al salario bruto le quitamos un 12 % para los seguros sociales y la caja de pensiones, y luego unas primas medias del seguro médico y las deducciones fijas. Sin impuesto eclesiástico, alquiler ni otras deducciones, y en el municipio principal del cantón si no eliges otro. Es una estimación.',
      ],
    ],
    sources: 'Fuentes',
    ctaTitle: 'Eso era una línea de tu declaración.',
    ctaText: 'Taxpresso hace el resto contigo, en Claude o ChatGPT. Gratis.',
  },
  pt: {
    htmlTitle: `Calculadora pilar 3a 2026: os impostos que poupas, em ${CANTONS.length} cantões · Taxpresso`,
    metaDescription: `Escreve o teu salário e vê quantos impostos te poupa uma contribuição para o pilar 3a, em ${HOW_MANY.pt} cantões suíços. Tudo é calculado no teu navegador e nada é enviado. E ainda: anos perdidos, onde abrir e porque não com um agente.`,
    nav: 'Pilar 3a',
    strip: 'O pilar 3a fecha a 31 de dezembro. Quanto te pouparia?',
    stripAfter: 'Falhaste o pilar 3a em 2026? Não está perdido.',
    title: 'Quanto te poupa o pilar 3a?',
    form: {
      salary: 'O teu salário bruto anual',
      partner: 'O salário bruto do teu par',
      canton: 'Cantão',
      commune: 'Município',
      alone: 'Só eu',
      married: 'Casados',
      children: 'Filhos',
    },
    youSave: 'a menos de impostos',
    ifYouPay: 'se pagares {room} até 31 de dezembro',
    nextYear: 'por ano, se pagares {room}',
    noAnswer: 'Com este rendimento, a lei deixa aqui um ponto em aberto. Não adivinhamos.',
    noScript:
      'Para uma pessoa sozinha com CHF 100’000 de salário em Genebra. Ativa o JavaScript para experimentar com o teu.',
    private: 'Calculado no teu navegador. O teu salário não sai desta página.',
    atSource:
      'És tributado na fonte? Então precisas de uma tributação ordinária posterior (TOU): pede-a até 31 de março. [Compensa?](/pt/source-tax/)',
    share: 'Partilhar',
    picture: 'Guardar a imagem',
    copied: 'Copiado',
    shareText: 'O pilar 3a poupar-me-ia {saving} de impostos este ano. E a ti?',
    cantonsTitle: `O mesmo salário, ${HOW_MANY.pt} cantões.`,
    cantonsText: 'O teu imposto sobre o rendimento do ano, e o que o 3a lhe tira.',
    columns: ['Cantão', 'Imposto sobre o rendimento', 'Poupança com o 3a'],
    opinion: 'A nossa opinião',
    late: [
      'Falhaste um ano? Não está perdido.',
      'Um ano falhado a partir de 2025 pode ser recuperado, até dez anos depois: primeiro a contribuição completa do ano em curso, depois a que faltou. Vale para cada ano em que tinhas rendimentos do trabalho.',
    ],
    law: [
      'Os trabalhadores por conta de outrem e os independentes também podem deduzir do seu rendimento as contribuições pagas como resgate.',
      'OPP 3, art. 7a, tradução nossa',
    ],
    where: [
      'Onde o abriríamos.',
      'Numa app com custos anuais baixos, como VIAC ou finpension. [A televisão pública suíça SRF](srf) viu que algumas custam cerca de metade dos fundos clássicos dos bancos. [Qual das duas? The Poor Swiss compara (em inglês)](poorSwiss)',
    ],
    agent: [
      'Não com um agente, uma seguradora nem ao balcão do banco.',
      'Ganham com o que te vendem, e és tu que pagas, ano após ano. Precisas de um seguro de vida? Faz um à parte. Num [exemplo da VZ (em alemão)](vz), que também vende consultoria, CHF 8’000 por ano vão para um seguro de vida com poupança:',
    ],
    kept: ['CHF 4’900 poupados', 'CHF 3’100 para cobertura, gestão e comissões'],
    threeB: [
      'Pilar 3b? Nós passávamos.',
      'Raramente é dedutível: o teu seguro de saúde costuma já encher essa dedução. Genebra e Friburgo deduzem uma parte. Um fundo simples e barato faz o mesmo, os seus ganhos de capital também não pagam imposto e podes vender quando quiseres. [A lei: LIFD, art. 16 e 33](lifd)',
    ],
    ours: 'É o que nós faríamos, não um conselho para a tua situação. Faz o que for melhor para ti. Não ganhamos nada com estes links.',
    faqTitle: 'Bom saber',
    faq: [
      [
        'Até quando?',
        'O dinheiro tem de estar na tua conta 3a até 31 de dezembro. Faz a transferência uns dias antes. Um pagamento em janeiro conta para o novo ano.',
      ],
      [
        'Quanto posso pagar?',
        'Com caixa de pensões (2.º pilar): CHF 7’258 para 2026, CHF 7’373 para 2027. Sem ela: 20 % do que ganhas, no máximo CHF 36’288 para 2026 e CHF 36’864 para 2027. Num casal, cada pessoa que trabalha tem o seu próprio limite.',
      ],
      [
        'Como recupero um ano?',
        'Três condições: nesse ano tinhas direito a contribuir, pagas primeiro o máximo do ano em curso e ainda não começaste a receber o teu 3a. Num ano recuperas no máximo o limite de quem tem caixa de pensões: CHF 7’258 em 2026. Pede-se por escrito à tua fundação 3a. Os anos antes de 2025 não se recuperam. A poupança de impostos chega no ano em que pagas.',
      ],
      [
        'Quando recebo o dinheiro?',
        'A partir de cinco anos antes da idade de referência. Mais cedo se comprares a casa onde vives, passares a trabalhar por conta própria ou deixares a Suíça de vez. O pagamento é tributado, à parte dos teus outros rendimentos.',
      ],
      [
        'Fundos ou conta?',
        'Os fundos sobem e descem. Se precisares do dinheiro nos próximos dez anos, uma conta 3a simples é mais segura. O teste da SRF diz o mesmo.',
      ],
      [
        'Como fazem as contas?',
        'Com o mesmo motor da app Taxpresso. Ao salário bruto tiramos 12 % para os seguros sociais e a caixa de pensões, depois prémios médios do seguro de saúde e as deduções fixas. Sem imposto eclesiástico, renda nem outras deduções, e no município principal do cantão se não escolheres outro. É uma estimativa.',
      ],
    ],
    sources: 'Fontes',
    ctaTitle: 'Era uma linha da tua declaração.',
    ctaText: 'O Taxpresso faz o resto contigo, no Claude ou no ChatGPT. Grátis.',
  },
};
