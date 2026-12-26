// The page for people taxed at source (/en/source-tax/): whether asking for a tax return pays, worked
// out in the browser by the app's own engine and the cantons' official tables (site/calc). The rules
// rest on the documents named in ASK_LINKS.
import { chf } from '../calc/francs.ts';
import { ASK_EXAMPLE } from './ask-example.ts';
import { howMany } from './cantons.ts';
import type { Lang } from './content.ts';

const NB = '\u00a0';

/** The cantons whose tax-at-source table the app has. */
const HOW_MANY = howMany(ASK_EXAMPLE.rows.length);

export const askPath = (p: string) => `${p}source-tax/`;
/** The address people share: vercel.json sends it to the reader's own language. */
export const ASK_SHORT = 'https://www.taxpresso.ch/source-tax';
/** The page's script, bundled by the build (site/calc/ask.ts). */
export const ASK_SCRIPT = '/source-tax.js';

const law = (act: string, article: string, lang: Lang) =>
  `https://www.fedlex.admin.ch/eli/cc/${act}/${lang === 'de' || lang === 'it' ? lang : 'fr'}#${article}`;
const LIFD = '1991/1184_1184_1184';

export const ASK_LINKS = (lang: Lang) => ({
  // ch-na-law-lifd: art. 83 (who), art. 85 (average costs in the table), art. 89 (compulsory, every
  // year until the end, credited without interest), art. 89a (on request: 31 March, the spouse, on
  // leaving, nothing more to deduct without it)
  who: law(LIFD, 'art_83', lang),
  counted: law(LIFD, 'art_85', lang),
  other: law(LIFD, 'art_89', lang),
  ask: law(LIFD, 'art_89_a', lang),
  // ch-na-ordonnance-impot-source: art. 9 (CHF 120'000) and art. 10 (can't be withdrawn)
  must: law('2018/274', 'art_9', lang),
  back: law('2018/274', 'art_10', lang),
});

export interface AskCopy {
  htmlTitle: string;
  metaDescription: string;
  nav: string;
  title: string;
  salary: string;
  alone: string;
  married: string;
  partner: string;
  canton: string;
  commune: string;
  /** "{room}" is the 2026 limit, once per person who earns. */
  threeA: string;
  more: string;
  moreHint: string;
  scope: string;
  private: string;
  /** Under the amount: what asking does to the tax. */
  pays: string;
  costs: string;
  /** In place of the amount, with what follows it. */
  close: readonly [word: string, text: string];
  must: readonly [word: string, text: string];
  nothing: readonly [word: string, text: string];
  noAnswer: string;
  /** Under the verdict; "{need}" and "{have}" are amounts. */
  line: string;
  already: string;
  /** On the coffee press. */
  needed: string;
  yours: string;
  noScript: string;
  share: string;
  copied: string;
  /** What "Share" writes: no figure, which with the canton would give the salary away. */
  sharePays: string;
  shareCosts: string;
  cantonsTitle: string;
  cantonsText: string;
  columns: readonly [canton: string, need: string];
  counted: readonly [title: string, text: string];
  oneWay: readonly [title: string, text: string];
  deadline: readonly [title: string, text: string];
  limit: readonly [title: string, text: string];
  faqTitle: string;
  faq: readonly (readonly [question: string, answer: string])[];
  ctaTitle: string;
  ctaText: string;
}

const need = (canton: string) => chf(ASK_EXAMPLE.rows.find((r) => r.canton === canton)!.need);
const [SALARY, THREE_A, GE, ZH] = [
  chf(ASK_EXAMPLE.salary),
  chf(ASK_EXAMPLE.deductions),
  need('GE'),
  need('ZH'),
];
const FROM = chf(120_000);

export const ASK: Record<Lang, AskCopy> = {
  en: {
    htmlTitle: `Tax at source in Switzerland: should you ask for a tax return? ${ASK_EXAMPLE.rows.length} cantons · Taxpresso`,
    metaDescription: `Taxed at source on a B or L permit? See how much you need to deduct before asking for a tax return (TOU, NOV) pays, in ${HOW_MANY.en} Swiss cantons. It runs in your browser and sends nothing.`,
    nav: 'Taxed at source?',
    title: 'Should you ask for a tax return?',
    salary: 'Your gross salary, per year',
    alone: 'On my own',
    married: 'Married',
    partner: 'Your spouse’s gross salary',
    canton: 'Canton',
    commune: 'Commune',
    threeA: 'A full pillar 3a ({room})',
    more: 'Anything else to deduct',
    moreHint: 'Commute, lunches at work, pension fund buy-in, training, interest, donations.',
    scope: 'For employees taxed at source, without children or church tax. An estimate for 2026.',
    private: 'Worked out in your browser. Your salary never leaves this page.',
    pays: 'less tax if you ask',
    costs: 'more tax if you ask',
    close: ['A toss-up', 'Too close to call from a rough salary.'],
    must: ['No choice', `From ${FROM} a year, the return is compulsory.`],
    nothing: ['CHF 0', 'No tax is taken from this pay.'],
    noAnswer: 'At this income, the law leaves a point open here. We don’t guess.',
    line: 'Asking pays from {need} of deductions. You have {have}.',
    already: 'Here, asking pays even with nothing more to deduct.',
    needed: 'You need',
    yours: 'You have',
    noScript: `For ${SALARY} in Geneva with a full pillar 3a. Turn on JavaScript to try your own.`,
    share: 'Share',
    copied: 'Copied',
    sharePays: 'I’m taxed at source, and asking for a tax return pays for me. Does it for you?',
    shareCosts:
      'I’m taxed at source, and asking for a tax return would cost me more. Check before you ask:',
    cantonsTitle: `Same salary, ${HOW_MANY.en} cantons.`,
    cantonsText:
      'What you need to deduct before asking pays. Ticino and Jura are missing: we don’t have Ticino’s table yet, and Jura’s always includes church tax.',
    columns: ['Canton', 'You need'],
    counted: [
      'Your payslip already guesses.',
      'The tax taken from your pay [counts average job costs and insurance](counted), and your family. Pillar 3a, a pension fund buy-in, interest: [only with a tax return](ask).',
    ],
    oneWay: [
      'No U-turns.',
      '[You can’t take the request back](back). From then on you file every year, [until you’re no longer taxed at source](other). Your spouse too.',
    ],
    deadline: [
      'By 31 March.',
      'For 2026, your request has to be in [by 31 March 2027](ask). Leaving Switzerland? Ask when you deregister.',
    ],
    limit: [
      'From 120, no choice.',
      `From [${FROM} gross a year](must), the return is compulsory. So it is with [income that isn’t taxed at source](other).`,
    ],
    faqTitle: 'Questions people ask',
    faq: [
      [
        'Who is taxed at source?',
        'Employees who live in Switzerland without a Swiss passport or a C permit, [unless they live with a husband or wife who has one](who). The employer takes the tax from each month’s pay.',
      ],
      [
        'Does a full pillar 3a make it worth it?',
        `Not everywhere. On your own with ${SALARY} a year, you need ${GE} of deductions in Geneva and ${ZH} in Zurich. A full pillar 3a is ${THREE_A}: enough in Geneva, not in Zurich.`,
      ],
      [
        'How do I ask?',
        'In writing, to your canton’s tax office. In French it’s a “taxation ordinaire ultérieure” (TOU), in German a “nachträgliche ordentliche Veranlagung” (NOV). What was taken from your pay [counts towards the bill, without interest](other).',
      ],
      [
        'And with children, church tax or part of a year?',
        'Not on this page. The Taxpresso app counts them, with your own payslips.',
      ],
      [
        'I live abroad and work in Switzerland.',
        'Other rules apply to you, and this page doesn’t cover them.',
      ],
      [
        'How do you work it out?',
        `The tax withheld comes from the canton’s official 2026 table, for the same pay every month. The tax with a return comes from the app’s engine: 12${NB}% off for social insurance and pension fund, average health premiums and the standard deductions, in the canton’s main town unless you choose another commune. Your own pension fund contributions can shift it by a few hundred francs, so anything under CHF 500 is a toss-up.`,
      ],
    ],
    ctaTitle: 'Do the sum before you ask.',
    ctaText: 'Taxpresso reads your payslips and does both sums for your household. Free.',
  },
  fr: {
    htmlTitle: `Impôt à la source${NB}: faut-il demander une déclaration (TOU)${NB}? ${ASK_EXAMPLE.rows.length} cantons · Taxpresso`,
    metaDescription: `Imposé à la source avec un permis B ou L ? Voyez à partir de combien de déductions une taxation ordinaire ultérieure (TOU) vaut la peine, dans ${HOW_MANY.fr} cantons. Tout se calcule dans votre navigateur, rien n’est envoyé.`,
    nav: `Imposé à la source${NB}?`,
    title: `Faut-il demander une déclaration${NB}?`,
    salary: 'Votre salaire brut, par an',
    alone: 'Personne seule',
    married: 'Couple marié',
    partner: 'Le salaire brut de votre conjoint',
    canton: 'Canton',
    commune: 'Commune',
    threeA: 'Un pilier 3a complet ({room})',
    more: 'Autres déductions',
    moreHint: 'Trajets, repas au travail, rachat de 2e pilier, formation, intérêts, dons.',
    scope:
      'Pour les salariés imposés à la source, sans enfant ni impôt ecclésiastique. Estimation pour 2026.',
    private: 'Calculé dans votre navigateur. Votre salaire ne quitte jamais cette page.',
    pays: 'd’impôt en moins si vous demandez',
    costs: 'd’impôt en plus si vous demandez',
    close: ['Kif-kif', 'Trop serré pour trancher avec un salaire approximatif.'],
    must: ['Pas le choix', `Dès ${FROM} par an, la déclaration est obligatoire.`],
    nothing: ['CHF 0', 'Aucun impôt n’est retenu sur ce salaire.'],
    noAnswer: 'À ce revenu, la loi laisse ici un point ouvert. Nous ne devinons pas.',
    line: 'Demander vaut la peine dès {need} de déductions. Vous avez {have}.',
    already: 'Ici, demander vaut la peine même sans autre déduction.',
    needed: 'Il faut',
    yours: 'Vous avez',
    noScript: `Pour ${SALARY} à Genève avec un pilier 3a complet. Activez JavaScript pour essayer le vôtre.`,
    share: 'Partager',
    copied: 'Copié',
    sharePays: `Je suis imposé à la source, et demander une déclaration vaut la peine pour moi. Et pour vous${NB}?`,
    shareCosts: `Je suis imposé à la source, et demander une déclaration me coûterait plus. À vérifier avant de demander${NB}:`,
    cantonsTitle: `Même salaire, ${HOW_MANY.fr} cantons.`,
    cantonsText:
      'Ce qu’il faut pouvoir déduire pour que demander vaille la peine. Il manque le Tessin, dont nous n’avons pas encore le barème, et le Jura, dont le barème comprend toujours l’impôt ecclésiastique.',
    columns: ['Canton', 'Il faut'],
    counted: [
      'Votre fiche de paie devine déjà.',
      'L’impôt retenu sur votre salaire [compte des frais professionnels et des assurances moyens](counted), et votre famille. Pilier 3a, rachat de 2e pilier, intérêts : [seulement avec une déclaration](ask).',
    ],
    oneWay: [
      'C’est un sens unique.',
      '[La demande ne peut pas être retirée](back). Ensuite, vous déclarez chaque année, [tant que vous êtes imposé à la source](other). Votre conjoint aussi.',
    ],
    deadline: [
      'D’ici au 31 mars.',
      `Pour 2026, votre demande doit arriver [au plus tard le 31 mars 2027](ask). Vous quittez la Suisse${NB}? Demandez en annonçant votre départ.`,
    ],
    limit: [
      'Dès 120, pas le choix.',
      `À partir de [${FROM} brut par an](must), la déclaration est obligatoire. De même avec [des revenus qui ne sont pas imposés à la source](other).`,
    ],
    faqTitle: 'Questions fréquentes',
    faq: [
      [
        `Qui est imposé à la source${NB}?`,
        'Les salariés qui vivent en Suisse sans passeport suisse ni permis C, [sauf s’ils vivent avec un conjoint qui en a un](who). L’employeur retient l’impôt sur chaque salaire.',
      ],
      [
        `Un pilier 3a complet suffit-il${NB}?`,
        `Pas partout. Seul avec ${SALARY} par an, il faut ${GE} de déductions à Genève et ${ZH} à Zurich. Un pilier 3a complet, c’est ${THREE_A}${NB}: assez à Genève, pas à Zurich.`,
      ],
      [
        `Comment demander${NB}?`,
        'Par écrit, à l’administration fiscale de votre canton. C’est la taxation ordinaire ultérieure (TOU), en allemand «\u00a0nachträgliche ordentliche Veranlagung\u00a0» (NOV). L’impôt déjà retenu [est déduit de la facture, sans intérêts](other).',
      ],
      [
        `Et avec des enfants, l’impôt ecclésiastique ou une année incomplète${NB}?`,
        'Pas sur cette page. L’application Taxpresso en tient compte, avec vos propres fiches de paie.',
      ],
      [
        'J’habite à l’étranger et je travaille en Suisse.',
        'D’autres règles s’appliquent, et cette page ne les couvre pas.',
      ],
      [
        `Comment calculez-vous${NB}?`,
        `L’impôt retenu vient du barème officiel 2026 du canton, pour le même salaire chaque mois. L’impôt avec une déclaration vient du moteur de l’application : 12${NB}% en moins pour les assurances sociales et la caisse de pension, des primes maladie moyennes et les déductions forfaitaires, dans le chef-lieu sauf si vous choisissez une autre commune. Vos propres cotisations de 2e pilier peuvent le décaler de quelques centaines de francs : en dessous de CHF 500, c’est kif-kif.`,
      ],
    ],
    ctaTitle: 'Calculez avant de demander.',
    ctaText:
      'Taxpresso lit vos fiches de paie et fait les deux calculs pour votre ménage. Gratuit.',
  },
  de: {
    htmlTitle: `Quellensteuer: Lohnt sich eine Steuererklärung (NOV)? ${ASK_EXAMPLE.rows.length} Kantone · Taxpresso`,
    metaDescription: `Quellenbesteuert mit B- oder L-Bewilligung? Sieh, ab wie viel Abzügen sich eine nachträgliche ordentliche Veranlagung (NOV) lohnt, in ${HOW_MANY.de} Kantonen. Alles wird in deinem Browser berechnet, nichts wird gesendet.`,
    nav: 'Quellensteuer?',
    title: 'Steuererklärung verlangen oder nicht?',
    salary: 'Dein Bruttolohn pro Jahr',
    alone: 'Alleinstehend',
    married: 'Verheiratet',
    partner: 'Bruttolohn deines Ehepartners oder deiner Ehepartnerin',
    canton: 'Kanton',
    commune: 'Gemeinde',
    threeA: 'Volle Säule 3a ({room})',
    more: 'Weitere Abzüge',
    moreHint:
      'Arbeitsweg, Essen bei der Arbeit, Einkauf in die Pensionskasse, Weiterbildung, Zinsen, Spenden.',
    scope:
      'Für quellenbesteuerte Angestellte, ohne Kinder und ohne Kirchensteuer. Schätzung für 2026.',
    private: 'In deinem Browser berechnet. Dein Lohn verlässt diese Seite nie.',
    pays: 'weniger Steuern, wenn du sie verlangst',
    costs: 'mehr Steuern, wenn du sie verlangst',
    close: ['Fast gleich', 'Mit einem ungefähren Lohn ist es zu knapp, um es zu sagen.'],
    must: ['Keine Wahl', `Ab ${FROM} pro Jahr ist die Steuererklärung Pflicht.`],
    nothing: ['CHF 0', 'Von diesem Lohn wird keine Steuer abgezogen.'],
    noAnswer: 'Bei diesem Einkommen lässt das Gesetz hier einen Punkt offen. Wir raten nicht.',
    line: 'Es lohnt sich ab {need} Abzügen. Du hast {have}.',
    already: 'Hier lohnt es sich sogar ohne weitere Abzüge.',
    needed: 'Nötig',
    yours: 'Du hast',
    noScript: `Für ${SALARY} in Genf mit voller Säule 3a. Schalte JavaScript ein, um deinen Lohn einzugeben.`,
    share: 'Teilen',
    copied: 'Kopiert',
    sharePays:
      'Ich bin quellenbesteuert, und eine Steuererklärung zu verlangen lohnt sich für mich. Für dich auch?',
    shareCosts:
      'Ich bin quellenbesteuert, und eine Steuererklärung zu verlangen würde mich mehr kosten. Prüf es vorher:',
    cantonsTitle: `Gleicher Lohn, ${HOW_MANY.de} Kantone.`,
    cantonsText:
      'So viel musst du abziehen können, damit es sich lohnt. Es fehlen das Tessin, dessen Tarif wir noch nicht haben, und der Jura, dessen Tarif die Kirchensteuer immer enthält.',
    columns: ['Kanton', 'Nötig'],
    counted: [
      'Deine Lohnabrechnung schätzt schon.',
      'Die Steuer, die vom Lohn abgeht, [rechnet mit durchschnittlichen Berufskosten und Versicherungen](counted) und mit deiner Familie. Säule 3a, Einkauf in die Pensionskasse, Zinsen: [nur mit einer Steuererklärung](ask).',
    ],
    oneWay: [
      'Es ist eine Einbahnstrasse.',
      '[Der Antrag lässt sich nicht zurückziehen](back). Danach füllst du jedes Jahr eine Steuererklärung aus, [solange du quellenbesteuert bist](other). Dein Ehepartner auch.',
    ],
    deadline: [
      'Bis zum 31. März.',
      'Für 2026 muss dein Antrag [bis zum 31. März 2027](ask) da sein. Du verlässt die Schweiz? Dann stell ihn bei der Abmeldung.',
    ],
    limit: [
      'Ab 120 keine Wahl.',
      `Ab [${FROM} brutto pro Jahr](must) ist die Steuererklärung Pflicht. Auch mit [Einkommen, das nicht an der Quelle besteuert wird](other).`,
    ],
    faqTitle: 'Häufige Fragen',
    faq: [
      [
        'Wer wird an der Quelle besteuert?',
        'Angestellte, die in der Schweiz wohnen und weder den Schweizer Pass noch die C-Bewilligung haben, [ausser sie leben mit einem Ehepartner zusammen, der eines davon hat](who). Der Arbeitgeber zieht die Steuer jeden Monat vom Lohn ab.',
      ],
      [
        'Reicht eine volle Säule 3a?',
        `Nicht überall. Alleinstehend mit ${SALARY} pro Jahr brauchst du in Genf ${GE} Abzüge und in Zürich ${ZH}. Eine volle Säule 3a sind ${THREE_A}: in Genf genug, in Zürich nicht.`,
      ],
      [
        'Wie verlange ich sie?',
        'Schriftlich beim Steueramt deines Kantons. Das heisst nachträgliche ordentliche Veranlagung (NOV), auf Französisch «taxation ordinaire ultérieure» (TOU). Die abgezogene Steuer [wird angerechnet, ohne Zins](other).',
      ],
      [
        'Und mit Kindern, Kirchensteuer oder nur einem Teil des Jahres?',
        'Nicht auf dieser Seite. Die Taxpresso-App rechnet das mit ein, mit deinen eigenen Lohnabrechnungen.',
      ],
      [
        'Ich wohne im Ausland und arbeite in der Schweiz.',
        'Für dich gelten andere Regeln, und diese Seite deckt sie nicht ab.',
      ],
      [
        'Wie rechnet ihr?',
        `Die abgezogene Steuer kommt aus dem offiziellen Tarif 2026 des Kantons, bei gleichem Lohn jeden Monat. Die Steuer mit Steuererklärung kommt aus dem Rechner der App: 12${NB}% weniger für Sozialversicherungen und Pensionskasse, durchschnittliche Krankenkassenprämien und die Pauschalabzüge, im Hauptort, ausser du wählst eine andere Gemeinde. Deine eigenen Pensionskassenbeiträge können das um ein paar hundert Franken verschieben, darum gilt alles unter CHF 500 als fast gleich.`,
      ],
    ],
    ctaTitle: 'Erst rechnen, dann verlangen.',
    ctaText:
      'Taxpresso liest deine Lohnabrechnungen und rechnet beides für deinen Haushalt. Gratis.',
  },
  it: {
    htmlTitle: `Imposta alla fonte: conviene chiedere la dichiarazione? ${ASK_EXAMPLE.rows.length} cantoni · Taxpresso`,
    metaDescription: `Tassato alla fonte con un permesso B o L? Guarda da quante deduzioni conviene una tassazione ordinaria ulteriore (TOU), in ${HOW_MANY.it} cantoni. Tutto nel tuo browser, niente viene inviato.`,
    nav: 'Tassato alla fonte?',
    title: 'Conviene chiedere la dichiarazione?',
    salary: 'Il tuo stipendio lordo annuo',
    alone: 'Da solo',
    married: 'Sposato',
    partner: 'Lo stipendio lordo del tuo coniuge',
    canton: 'Cantone',
    commune: 'Comune',
    threeA: 'Un pilastro 3a completo ({room})',
    more: 'Altre deduzioni',
    moreHint:
      'Tragitto, pranzi al lavoro, riscatto del 2° pilastro, formazione, interessi, donazioni.',
    scope:
      'Per i dipendenti tassati alla fonte, senza figli né imposta di culto. Stima per il 2026.',
    private: 'Calcolato nel tuo browser. Il tuo stipendio non lascia mai questa pagina.',
    pays: 'di imposte in meno se la chiedi',
    costs: 'di imposte in più se la chiedi',
    close: ['Quasi pari', 'Troppo vicino per dirlo con uno stipendio approssimativo.'],
    must: ['Nessuna scelta', `Da ${FROM} all’anno la dichiarazione è obbligatoria.`],
    nothing: ['CHF 0', 'Su questo stipendio non viene trattenuta nessuna imposta.'],
    noAnswer:
      'Con questo reddito, qui la legge lascia aperto un punto. Noi non tiriamo a indovinare.',
    line: 'Conviene da {need} di deduzioni. Tu hai {have}.',
    already: 'Qui conviene anche senza altre deduzioni.',
    needed: 'Servono',
    yours: 'Tu hai',
    noScript: `Per ${SALARY} a Ginevra con un pilastro 3a completo. Attiva JavaScript per provare il tuo.`,
    share: 'Condividi',
    copied: 'Copiato',
    sharePays: 'Sono tassato alla fonte, e a me conviene chiedere la dichiarazione. E a te?',
    shareCosts:
      'Sono tassato alla fonte, e chiedere la dichiarazione mi costerebbe di più. Controlla prima di chiederla:',
    cantonsTitle: `Stesso stipendio, ${HOW_MANY.it} cantoni.`,
    cantonsText:
      'Quanto devi poter dedurre perché convenga. Mancano il Ticino, di cui non abbiamo ancora la tabella, e il Giura, la cui tabella comprende sempre l’imposta di culto.',
    columns: ['Cantone', 'Servono'],
    counted: [
      'La busta paga tira già a indovinare.',
      'L’imposta trattenuta sullo stipendio [conta spese professionali e assicurazioni medie](counted), e la tua famiglia. Pilastro 3a, riscatto del 2° pilastro, interessi: [solo con la dichiarazione](ask).',
    ],
    oneWay: [
      'È un senso unico.',
      '[La richiesta non si può ritirare](back). Da lì in poi compili la dichiarazione ogni anno, [finché sei tassato alla fonte](other). Anche il tuo coniuge.',
    ],
    deadline: [
      'Entro il 31 marzo.',
      'Per il 2026 la richiesta deve arrivare [entro il 31 marzo 2027](ask). Lasci la Svizzera? Chiedila quando annunci la partenza.',
    ],
    limit: [
      'Da 120, nessuna scelta.',
      `Da [${FROM} lordi all’anno](must) la dichiarazione è obbligatoria. Lo è anche con [redditi non tassati alla fonte](other).`,
    ],
    faqTitle: 'Domande frequenti',
    faq: [
      [
        'Chi è tassato alla fonte?',
        'I dipendenti che vivono in Svizzera senza passaporto svizzero né permesso C, [salvo che vivano con un coniuge che ne ha uno](who). Il datore di lavoro trattiene l’imposta da ogni stipendio.',
      ],
      [
        'Basta un pilastro 3a completo?',
        `Non ovunque. Da solo con ${SALARY} all’anno servono ${GE} di deduzioni a Ginevra e ${ZH} a Zurigo. Un pilastro 3a completo sono ${THREE_A}: abbastanza a Ginevra, non a Zurigo.`,
      ],
      [
        'Come si chiede?',
        'Per iscritto, all’ufficio delle imposte del tuo cantone. In francese è la «taxation ordinaire ultérieure» (TOU), in tedesco la «nachträgliche ordentliche Veranlagung» (NOV). L’imposta già trattenuta [viene computata, senza interessi](other).',
      ],
      [
        'E con figli, imposta di culto o solo una parte dell’anno?',
        'Non in questa pagina. L’app Taxpresso ne tiene conto, con le tue buste paga.',
      ],
      [
        'Vivo all’estero e lavoro in Svizzera.',
        'Per te valgono altre regole, e questa pagina non le copre.',
      ],
      [
        'Come lo calcolate?',
        `L’imposta trattenuta viene dalla tabella ufficiale 2026 del cantone, con lo stesso stipendio ogni mese. L’imposta con la dichiarazione viene dal motore dell’app: 12${NB}% in meno per assicurazioni sociali e cassa pensioni, premi medi della cassa malati e le deduzioni forfettarie, nel capoluogo salvo che tu scelga un altro comune. I tuoi contributi alla cassa pensioni possono spostarlo di qualche centinaio di franchi: sotto CHF 500 è quasi pari.`,
      ],
    ],
    ctaTitle: 'Prima il conto, poi la richiesta.',
    ctaText: 'Taxpresso legge le tue buste paga e fa entrambi i conti per la tua famiglia. Gratis.',
  },
  es: {
    htmlTitle: `Impuesto en la fuente en Suiza: ¿conviene pedir la declaración? ${ASK_EXAMPLE.rows.length} cantones · Taxpresso`,
    metaDescription: `¿Pagas el impuesto en la fuente con un permiso B o L? Mira a partir de cuántas deducciones conviene pedir una declaración (TOU, NOV), en ${HOW_MANY.es} cantones suizos. Se calcula en tu navegador y no se envía nada.`,
    nav: '¿Impuesto en la fuente?',
    title: '¿Conviene pedir la declaración?',
    salary: 'Tu sueldo bruto al año',
    alone: 'Por mi cuenta',
    married: 'Casado',
    partner: 'El sueldo bruto de tu cónyuge',
    canton: 'Cantón',
    commune: 'Municipio',
    threeA: 'Un pilar 3a completo ({room})',
    more: 'Otras deducciones',
    moreHint:
      'Trayecto, comidas en el trabajo, aportación extra a la caja de pensiones, formación, intereses, donativos.',
    scope:
      'Para empleados con impuesto en la fuente, sin hijos ni impuesto eclesiástico. Estimación para 2026.',
    private: 'Se calcula en tu navegador. Tu sueldo nunca sale de esta página.',
    pays: 'menos de impuestos si la pides',
    costs: 'más de impuestos si la pides',
    close: ['Casi igual', 'Está demasiado justo para saberlo con un sueldo aproximado.'],
    must: ['Sin opción', `Desde ${FROM} al año, la declaración es obligatoria.`],
    nothing: ['CHF 0', 'De este sueldo no se retiene ningún impuesto.'],
    noAnswer: 'Con estos ingresos, la ley deja aquí un punto abierto. Nosotros no adivinamos.',
    line: 'Conviene a partir de {need} de deducciones. Tú tienes {have}.',
    already: 'Aquí conviene incluso sin más deducciones.',
    needed: 'Hacen falta',
    yours: 'Tú tienes',
    noScript: `Para ${SALARY} en Ginebra con un pilar 3a completo. Activa JavaScript para probar el tuyo.`,
    share: 'Compartir',
    copied: 'Copiado',
    sharePays: 'Pago el impuesto en la fuente, y a mí me conviene pedir la declaración. ¿Y a ti?',
    shareCosts:
      'Pago el impuesto en la fuente, y pedir la declaración me costaría más. Compruébalo antes de pedirla:',
    cantonsTitle: `El mismo sueldo, ${HOW_MANY.es} cantones.`,
    cantonsText:
      'Lo que tienes que poder deducir para que convenga. Faltan el Tesino, cuya tabla todavía no tenemos, y el Jura, cuya tabla incluye siempre el impuesto eclesiástico.',
    columns: ['Cantón', 'Hacen falta'],
    counted: [
      'Tu nómina ya hace un cálculo a ojo.',
      'El impuesto que se retiene de tu sueldo [cuenta gastos profesionales y seguros medios](counted), y tu familia. Pilar 3a, aportaciones extra a la caja de pensiones, intereses: [solo con una declaración](ask).',
    ],
    oneWay: [
      'Es una calle de un solo sentido.',
      '[La solicitud no se puede retirar](back). A partir de ahí haces la declaración cada año, [mientras pagues el impuesto en la fuente](other). Tu cónyuge también.',
    ],
    deadline: [
      'Hasta el 31 de marzo.',
      'Para 2026, tu solicitud tiene que llegar [a más tardar el 31 de marzo de 2027](ask). ¿Te vas de Suiza? Pídela al darte de baja.',
    ],
    limit: [
      'Desde 120, sin opción.',
      `A partir de [${FROM} brutos al año](must), la declaración es obligatoria. También con [ingresos que no pagan el impuesto en la fuente](other).`,
    ],
    faqTitle: 'Preguntas frecuentes',
    faq: [
      [
        '¿Quién paga el impuesto en la fuente?',
        'Los empleados que viven en Suiza sin pasaporte suizo ni permiso C, [salvo que vivan con un cónyuge que tenga uno](who). La empresa retiene el impuesto de cada sueldo.',
      ],
      [
        '¿Basta con un pilar 3a completo?',
        `No en todas partes. Por tu cuenta con ${SALARY} al año, hacen falta ${GE} de deducciones en Ginebra y ${ZH} en Zúrich. Un pilar 3a completo son ${THREE_A}: suficiente en Ginebra, no en Zúrich.`,
      ],
      [
        '¿Cómo se pide?',
        'Por escrito, a la oficina de impuestos de tu cantón. En francés es la «taxation ordinaire ultérieure» (TOU) y en alemán la «nachträgliche ordentliche Veranlagung» (NOV). Lo que ya se retuvo [se descuenta de la factura, sin intereses](other).',
      ],
      [
        '¿Y con hijos, impuesto eclesiástico o solo parte del año?',
        'En esta página no. La aplicación Taxpresso lo cuenta, con tus propias nóminas.',
      ],
      [
        'Vivo en el extranjero y trabajo en Suiza.',
        'Para ti valen otras reglas, y esta página no las cubre.',
      ],
      [
        '¿Cómo lo calculáis?',
        `El impuesto retenido sale de la tabla oficial de 2026 del cantón, con el mismo sueldo cada mes. El impuesto con declaración sale del motor de la aplicación: un 12${NB}% menos para los seguros sociales y la caja de pensiones, unas primas medias del seguro médico y las deducciones fijas, en la capital del cantón salvo que elijas otro municipio. Tus propias cotizaciones a la caja de pensiones pueden moverlo unos cientos de francos: por debajo de CHF 500 es casi igual.`,
      ],
    ],
    ctaTitle: 'Primero la cuenta, luego la solicitud.',
    ctaText: 'Taxpresso lee tus nóminas y hace las dos cuentas para tu hogar. Gratis.',
  },
  pt: {
    htmlTitle: `Imposto na fonte na Suíça: compensa pedir a declaração? ${ASK_EXAMPLE.rows.length} cantões · Taxpresso`,
    metaDescription: `Pagas o imposto na fonte com uma autorização B ou L? Vê a partir de que deduções compensa pedir uma declaração (TOU, NOV), em ${HOW_MANY.pt} cantões suíços. É calculado no teu navegador e nada é enviado.`,
    nav: 'Imposto na fonte?',
    title: 'Compensa pedir a declaração?',
    salary: 'O teu salário bruto por ano',
    alone: 'Por minha conta',
    married: 'Casado',
    partner: 'O salário bruto do teu cônjuge',
    canton: 'Cantão',
    commune: 'Município',
    threeA: 'Um pilar 3a completo ({room})',
    more: 'Outras deduções',
    moreHint:
      'Trajeto, refeições no trabalho, reforço da caixa de pensões, formação, juros, donativos.',
    scope:
      'Para empregados com imposto na fonte, sem filhos nem imposto eclesiástico. Estimativa para 2026.',
    private: 'Calculado no teu navegador. O teu salário nunca sai desta página.',
    pays: 'a menos de impostos se a pedires',
    costs: 'a mais de impostos se a pedires',
    close: ['Quase igual', 'Está demasiado perto para dizer com um salário aproximado.'],
    must: ['Sem escolha', `A partir de ${FROM} por ano, a declaração é obrigatória.`],
    nothing: ['CHF 0', 'Neste salário não é retido nenhum imposto.'],
    noAnswer: 'Com este rendimento, a lei deixa aqui um ponto em aberto. Nós não adivinhamos.',
    line: 'Compensa a partir de {need} de deduções. Tu tens {have}.',
    already: 'Aqui compensa mesmo sem mais deduções.',
    needed: 'É preciso',
    yours: 'Tu tens',
    noScript: `Para ${SALARY} em Genebra com um pilar 3a completo. Ativa o JavaScript para experimentar o teu.`,
    share: 'Partilhar',
    copied: 'Copiado',
    sharePays: 'Pago o imposto na fonte, e para mim compensa pedir a declaração. E para ti?',
    shareCosts:
      'Pago o imposto na fonte, e pedir a declaração ficava-me mais caro. Verifica antes de a pedires:',
    cantonsTitle: `O mesmo salário, ${HOW_MANY.pt} cantões.`,
    cantonsText:
      'O que precisas de poder deduzir para compensar. Faltam o Ticino, cuja tabela ainda não temos, e o Jura, cuja tabela inclui sempre o imposto eclesiástico.',
    columns: ['Cantão', 'É preciso'],
    counted: [
      'O teu recibo já faz uma conta por alto.',
      'O imposto retido no teu salário [conta despesas profissionais e seguros médios](counted), e a tua família. Pilar 3a, reforço da caixa de pensões, juros: [só com uma declaração](ask).',
    ],
    oneWay: [
      'É uma rua de sentido único.',
      '[O pedido não pode ser retirado](back). A partir daí fazes a declaração todos os anos, [enquanto pagares o imposto na fonte](other). O teu cônjuge também.',
    ],
    deadline: [
      'Até 31 de março.',
      'Para 2026, o teu pedido tem de chegar [até 31 de março de 2027](ask). Vais deixar a Suíça? Pede-a quando comunicares a partida.',
    ],
    limit: [
      'A partir de 120, sem escolha.',
      `A partir de [${FROM} brutos por ano](must), a declaração é obrigatória. Também com [rendimentos que não pagam imposto na fonte](other).`,
    ],
    faqTitle: 'Perguntas frequentes',
    faq: [
      [
        'Quem paga o imposto na fonte?',
        'Os empregados que vivem na Suíça sem passaporte suíço nem autorização C, [a não ser que vivam com um cônjuge que tenha um deles](who). O empregador retém o imposto em cada salário.',
      ],
      [
        'Basta um pilar 3a completo?',
        `Não em todo o lado. Por tua conta com ${SALARY} por ano, são precisos ${GE} de deduções em Genebra e ${ZH} em Zurique. Um pilar 3a completo são ${THREE_A}: chega em Genebra, não em Zurique.`,
      ],
      [
        'Como se pede?',
        'Por escrito, à administração fiscal do teu cantão. Em francês é a «taxation ordinaire ultérieure» (TOU) e em alemão a «nachträgliche ordentliche Veranlagung» (NOV). O que já foi retido [é descontado na conta, sem juros](other).',
      ],
      [
        'E com filhos, imposto eclesiástico ou só parte do ano?',
        'Nesta página não. A aplicação Taxpresso conta-os, com os teus próprios recibos.',
      ],
      [
        'Vivo no estrangeiro e trabalho na Suíça.',
        'Para ti valem outras regras, e esta página não as cobre.',
      ],
      [
        'Como calculam?',
        `O imposto retido vem da tabela oficial de 2026 do cantão, com o mesmo salário todos os meses. O imposto com declaração vem do motor da aplicação: menos 12${NB}% para os seguros sociais e a caixa de pensões, prémios médios do seguro de saúde e as deduções fixas, na capital do cantão a não ser que escolhas outro município. As tuas próprias contribuições para a caixa de pensões podem mudá-lo em algumas centenas de francos: abaixo de CHF 500 é quase igual.`,
      ],
    ],
    ctaTitle: 'Primeiro a conta, depois o pedido.',
    ctaText: 'O Taxpresso lê os teus recibos e faz as duas contas para o teu agregado. Grátis.',
  },
};
