// The couples page (/en/married/): the same two salaries taxed as two people and as a married
// couple, worked out in the browser by the app's own engine (site/calc). The rules rest on the
// documents named in COUPLE_LINKS.
import { chf } from '../calc/francs.ts';
import { CANTONS, HOW_MANY } from './cantons.ts';
import type { Lang } from './content.ts';
import { COUPLE } from './married-example.ts';

const NB = '\u00a0';

export const marriedPath = (p: string) => `${p}married/`;
/** The address people share: vercel.json sends it to the reader's own language. */
export const MARRIED_SHORT = 'https://www.taxpresso.ch/married';
/** The page's script, bundled by the build (site/calc/married.ts). */
export const MARRIED_SCRIPT = '/married.js';

const law = (act: string, article: string, lang: Lang) =>
  `https://www.fedlex.admin.ch/eli/cc/${act}/${lang === 'de' || lang === 'it' ? lang : 'fr'}#${article}`;
const VOTE = {
  de: 'https://www.estv.admin.ch/de/individualbesteuerung',
  fr: 'https://www.estv.admin.ch/fr/imposition-individuelle',
  it: 'https://www.estv.admin.ch/it/imposizione-individuale',
  en: 'https://www.estv.admin.ch/en/individual-taxation',
};
/** The Finance Department's answers, which give the latest date: not in English. */
const DATE = {
  de: 'https://www.efd.admin.ch/de/abstimmung-individualbesteurung',
  fr: 'https://www.efd.admin.ch/fr/votation-imposition-individuelle',
  it: 'https://www.efd.admin.ch/it/votazione-imposizione-individuale',
};
const of = <T>(pages: Partial<Record<Lang, T>>, lang: Lang, other: T) => pages[lang] ?? other;

export const COUPLE_LINKS = (lang: Lang) => ({
  // ch-na-law-lifd: art. 9 (taxed together, registered partners too) and art. 42 (the year of the
  // wedding, and of a separation); ch-na-law-lhid art. 18 says the same for the cantons' taxes
  together: law('1991/1184_1184_1184', 'art_9', lang),
  year: law('1991/1184_1184_1184', 'art_42', lang),
  vote: of(VOTE, lang, VOTE.en),
  date: of(DATE, lang, DATE.de),
});

export interface MarriedCopy {
  htmlTitle: string;
  metaDescription: string;
  nav: string;
  title: string;
  you: string;
  partner: string;
  canton: string;
  commune: string;
  /** Under the amount, by what the wedding does to the tax. */
  more: string;
  less: string;
  same: string;
  /** Under the glasses. */
  apart: string;
  married: string;
  /** In the glasses, short. */
  yours: string;
  theirs: string;
  scope: string;
  private: string;
  noAnswer: string;
  noScript: string;
  share: string;
  copied: string;
  /** What "Share" writes; "{amount}" is the amount on the page. */
  shareMore: string;
  shareLess: string;
  cantonsTitle: string;
  cantonsText: string;
  columns: readonly [canton: string, difference: string];
  why: readonly [title: string, text: string];
  day: readonly [title: string, text: string];
  change: readonly [title: string, text: string];
  opinion: string;
  love: readonly [title: string, text: string];
  faqTitle: string;
  faq: readonly (readonly [question: string, answer: string])[];
  ctaTitle: string;
  ctaText: string;
}

const EQUAL = chf(COUPLE.equal);
const ONE = chf(-COUPLE.one);
const SALARY = chf(100_000);

export const MARRIED: Record<Lang, MarriedCopy> = {
  en: {
    htmlTitle: `Marriage tax in Switzerland: what a wedding costs or saves, in ${CANTONS.length} cantons · Taxpresso`,
    metaDescription: `Type two salaries and compare the tax of a married couple with that of two single people, in ${HOW_MANY.en} Swiss cantons. It runs in your browser and sends nothing.`,
    nav: 'Married or not?',
    title: `What does “I${NB}do” cost?`,
    you: 'Your gross salary, per year',
    partner: 'Your partner’s gross salary',
    canton: 'Canton',
    commune: 'Commune',
    more: 'more tax a year, married',
    less: 'less tax a year, married',
    same: 'Married or not, the same tax',
    apart: 'Not married',
    married: 'Married',
    yours: 'You',
    theirs: 'Partner',
    scope: 'Two employees, one home, no children. Income tax for 2026.',
    private: 'Worked out in your browser. Your salaries never leave this page.',
    noAnswer: 'At this income, the law leaves a point open here. We don’t guess.',
    noScript: 'For CHF 100’000 and CHF 80’000 in Geneva. Turn on JavaScript to try your own.',
    share: 'Share',
    copied: 'Copied',
    shareMore: 'Married, we’d pay {amount} more tax a year. And you?',
    shareLess: 'Married, we’d pay {amount} less tax a year. And you?',
    cantonsTitle: `Same couple, ${HOW_MANY.en} cantons.`,
    cantonsText: 'What the wedding adds to the year’s tax, or takes off it.',
    columns: ['Canton', 'Married'],
    why: [
      'Two salaries, one staircase.',
      'Married, your salaries are added up, and tax climbs with income. Two good salaries climb higher together. With one salary, the couple’s lower rates win.',
    ],
    day: [
      '31 December counts.',
      'Say yes on the last day of the year, and [you’re taxed as a couple for the whole of it](year). Separate, and each of you is taxed alone for the whole year.',
    ],
    change: [
      'It’s going to change.',
      'On 8 March 2026, [54.23% voted](vote) to tax everyone on their own, married or not. The law takes effect [by 2032 at the latest](date), and the cantons must follow. Until then, couples are taxed together.',
    ],
    opinion: 'Our opinion',
    love: [
      'Marry for love.',
      'Pensions, inheritance, a home: a wedding changes far more than a tax bill. Know the number, then do what you were going to do.',
    ],
    faqTitle: 'Questions couples ask',
    faq: [
      [
        'Do married couples pay more tax in Switzerland?',
        `It depends on the two salaries. In Geneva, two salaries of ${SALARY} pay ${EQUAL} more a year when married. One salary of ${SALARY} alone pays ${ONE} less.`,
      ],
      [
        'And with children?',
        'Not here yet. For unmarried parents it depends on who has the deductions for the children, and every canton has its own rule. We’d rather show nothing than a guess.',
      ],
      ['What about a registered partnership?', 'It is [taxed like a marriage](together).'],
      [
        'What is counted?',
        'Income tax for 2026: federal, cantonal and communal. From the gross salaries we take off 12\u00a0% for social insurance and pension fund, then average health premiums and the standard deductions. Church tax, wealth, pillar 3a and rent are left out. In Zug and Vaud, tenants can deduct part of their rent and pay less than shown. It’s an estimate, made with the app’s own engine.',
      ],
    ],
    ctaTitle: 'Married or not, it’s one espresso.',
    ctaText: 'Taxpresso prepares the return with you, on your computer. Free.',
  },
  fr: {
    htmlTitle: `Impôt du mariage en Suisse${NB}: ce qu’il coûte ou rapporte, dans ${CANTONS.length} cantons · Taxpresso`,
    metaDescription: `Entrez deux salaires et comparez l’impôt d’un couple marié à celui de deux célibataires, dans ${HOW_MANY.fr} cantons suisses. Tout se calcule dans votre navigateur, rien n’est envoyé.`,
    nav: `Marié ou pas${NB}?`,
    title: `Combien coûte un «${NB}oui${NB}»${NB}?`,
    you: 'Votre salaire brut, par an',
    partner: 'Le salaire brut de votre partenaire',
    canton: 'Canton',
    commune: 'Commune',
    more: 'd’impôt en plus par an, mariés',
    less: 'd’impôt en moins par an, mariés',
    same: 'Mariés ou pas, le même impôt',
    apart: 'Pas mariés',
    married: 'Mariés',
    yours: 'Vous',
    theirs: 'Partenaire',
    scope: 'Deux salariés, un logement, sans enfant. Impôt sur le revenu 2026.',
    private: 'Calculé dans votre navigateur. Vos salaires ne quittent jamais cette page.',
    noAnswer: 'À ce revenu, la loi laisse ici un point ouvert. Nous ne devinons pas.',
    noScript:
      'Pour CHF 100’000 et CHF 80’000 à Genève. Activez JavaScript pour essayer les vôtres.',
    share: 'Partager',
    copied: 'Copié',
    shareMore: `Mariés, nous paierions {amount} d’impôt en plus par an. Et vous${NB}?`,
    shareLess: `Mariés, nous paierions {amount} d’impôt en moins par an. Et vous${NB}?`,
    cantonsTitle: `Même couple, ${HOW_MANY.fr} cantons.`,
    cantonsText: 'Ce que le mariage ajoute à l’impôt de l’année, ou en retire.',
    columns: ['Canton', 'Mariés'],
    why: [
      'Deux salaires, un escalier.',
      'Mariés, vos salaires s’additionnent, et l’impôt monte avec le revenu. Deux bons salaires montent plus haut ensemble. Avec un seul salaire, le barème plus bas des couples l’emporte.',
    ],
    day: [
      'Le 31 décembre compte.',
      'Dites oui le dernier jour de l’année, et [vous êtes imposés en couple pour toute l’année](year). Séparez-vous, et chacun est imposé seul pour toute l’année.',
    ],
    change: [
      'Cela va changer.',
      `Le 8 mars 2026, [54,23${NB}% ont voté](vote) pour imposer chacun séparément, marié ou non. La loi entre en vigueur [en 2032 au plus tard](date), et les cantons devront suivre. D’ici là, les couples sont imposés ensemble.`,
    ],
    opinion: 'Notre avis',
    love: [
      'Mariez-vous par amour.',
      'Retraite, héritage, logement\u00a0: un mariage change bien plus qu’une facture d’impôt. Regardez le chiffre, puis faites ce que vous alliez faire.',
    ],
    faqTitle: 'Questions de couples',
    faq: [
      [
        `Les couples mariés paient-ils plus d’impôts en Suisse${NB}?`,
        `Cela dépend des deux salaires. À Genève, deux salaires de ${SALARY} paient ${EQUAL} de plus par an une fois mariés. Un seul salaire de ${SALARY} paie ${ONE} de moins.`,
      ],
      [
        `Et avec des enfants${NB}?`,
        'Pas encore ici. Pour des parents non mariés, cela dépend de qui a les déductions pour les enfants, et chaque canton a sa règle. Nous préférons ne rien montrer plutôt que deviner.',
      ],
      [`Et le partenariat enregistré${NB}?`, 'Il est [imposé comme un mariage](together).'],
      [
        `Qu’est-ce qui est compté${NB}?`,
        'L’impôt sur le revenu 2026, fédéral, cantonal et communal. Des salaires bruts, nous retirons 12\u00a0% pour les assurances sociales et la caisse de pension, puis des primes maladie moyennes et les déductions forfaitaires. Sans impôt ecclésiastique, ni fortune, ni pilier 3a, ni loyer. À Zoug et dans le canton de Vaud, les locataires peuvent déduire une partie du leur et paient moins qu’indiqué. C’est une estimation, faite avec le moteur de l’app.',
      ],
    ],
    ctaTitle: 'Mariés ou pas, c’est un espresso.',
    ctaText: 'Taxpresso prépare la déclaration avec vous, sur votre ordinateur. Gratuit.',
  },
  de: {
    htmlTitle: `Heiratsstrafe berechnen: Was Heiraten an Steuern kostet, in ${CANTONS.length} Kantonen · Taxpresso`,
    metaDescription: `Gib zwei Löhne ein und vergleiche die Steuern eines Ehepaars mit denen von zwei Ledigen, in ${HOW_MANY.de} Kantonen. Alles wird in deinem Browser berechnet, nichts wird gesendet.`,
    nav: 'Heiraten oder nicht?',
    title: 'Was kostet ein Ja?',
    you: 'Dein Bruttolohn pro Jahr',
    partner: 'Bruttolohn deines Partners oder deiner Partnerin',
    canton: 'Kanton',
    commune: 'Gemeinde',
    more: 'mehr Steuern pro Jahr, verheiratet',
    less: 'weniger Steuern pro Jahr, verheiratet',
    same: 'Verheiratet oder nicht, gleich viel Steuern',
    apart: 'Nicht verheiratet',
    married: 'Verheiratet',
    yours: 'Du',
    theirs: 'Partner/in',
    scope: 'Zwei Angestellte, ein Haushalt, keine Kinder. Einkommenssteuer 2026.',
    private: 'In deinem Browser berechnet. Eure Löhne verlassen diese Seite nie.',
    noAnswer: 'Bei diesem Einkommen lässt das Gesetz hier einen Punkt offen. Wir raten nicht.',
    noScript:
      'Für CHF 100’000 und CHF 80’000 in Genf. Schalte JavaScript ein, um eure Löhne einzugeben.',
    share: 'Teilen',
    copied: 'Kopiert',
    shareMore: 'Verheiratet würden wir {amount} mehr Steuern pro Jahr zahlen. Und ihr?',
    shareLess: 'Verheiratet würden wir {amount} weniger Steuern pro Jahr zahlen. Und ihr?',
    cantonsTitle: `Gleiches Paar, ${HOW_MANY.de} Kantone.`,
    cantonsText: 'Was die Heirat zu den Steuern des Jahres dazugibt oder davon wegnimmt.',
    columns: ['Kanton', 'Verheiratet'],
    why: [
      'Zwei Löhne, eine Treppe.',
      'Verheiratet werden eure Löhne zusammengezählt, und die Steuer steigt mit dem Einkommen. Zwei gute Löhne steigen zusammen höher. Mit nur einem Lohn gewinnt der tiefere Tarif für Ehepaare.',
    ],
    day: [
      'Der 31. Dezember zählt.',
      'Sagt am letzten Tag des Jahres Ja, und [ihr werdet für das ganze Jahr als Paar besteuert](year). Trennt euch, und jeder wird für das ganze Jahr allein besteuert.',
    ],
    change: [
      'Das wird sich ändern.',
      `Am 8. März 2026 [stimmten 54,23${NB}%](vote) dafür, alle einzeln zu besteuern, verheiratet oder nicht. Das Gesetz gilt [spätestens 2032](date), und die Kantone müssen nachziehen. Bis dahin werden Ehepaare gemeinsam besteuert.`,
    ],
    opinion: 'Unsere Meinung',
    love: [
      'Heiratet aus Liebe.',
      'Rente, Erbe, Wohnung: Eine Heirat ändert viel mehr als eine Steuerrechnung. Schaut euch die Zahl an und macht dann, was ihr ohnehin vorhattet.',
    ],
    faqTitle: 'Was Paare fragen',
    faq: [
      [
        'Zahlen Ehepaare in der Schweiz mehr Steuern?',
        `Das hängt von den beiden Löhnen ab. In Genf zahlen zwei Löhne von ${SALARY} verheiratet ${EQUAL} mehr pro Jahr. Ein einziger Lohn von ${SALARY} zahlt ${ONE} weniger.`,
      ],
      [
        'Und mit Kindern?',
        'Hier noch nicht. Bei unverheirateten Eltern hängt es davon ab, wer die Abzüge für die Kinder hat, und jeder Kanton hat seine eigene Regel. Lieber zeigen wir nichts, als zu raten.',
      ],
      ['Und die eingetragene Partnerschaft?', 'Sie wird [wie eine Ehe besteuert](together).'],
      [
        'Was ist eingerechnet?',
        'Die Einkommenssteuer 2026 von Bund, Kanton und Gemeinde. Von den Bruttolöhnen ziehen wir 12\u00a0% für Sozialversicherungen und Pensionskasse ab, dann durchschnittliche Krankenkassenprämien und die Pauschalabzüge. Ohne Kirchensteuer, Vermögen, Säule 3a und Miete. In Zug und in der Waadt können Mieterinnen und Mieter einen Teil der Miete abziehen und zahlen weniger als hier gezeigt. Es ist eine Schätzung, gerechnet mit dem Rechenkern der App.',
      ],
    ],
    ctaTitle: 'Verheiratet oder nicht: ein Espresso.',
    ctaText: 'Taxpresso macht die Steuererklärung mit dir, auf deinem Computer. Gratis.',
  },
  it: {
    htmlTitle: `Tasse e matrimonio in Svizzera: quanto costa sposarsi, in ${CANTONS.length} cantoni · Taxpresso`,
    metaDescription: `Inserisci due stipendi e confronta le imposte di una coppia sposata con quelle di due persone sole, in ${HOW_MANY.it} cantoni svizzeri. Tutto nel tuo browser, niente viene inviato.`,
    nav: 'Sposarsi o no?',
    title: 'Quanto costa un sì?',
    you: 'Il tuo stipendio lordo annuo',
    partner: 'Lo stipendio lordo del tuo partner',
    canton: 'Cantone',
    commune: 'Comune',
    more: 'di imposte in più all’anno, da sposati',
    less: 'di imposte in meno all’anno, da sposati',
    same: 'Sposati o no, le stesse imposte',
    apart: 'Non sposati',
    married: 'Sposati',
    yours: 'Tu',
    theirs: 'Partner',
    scope: 'Due dipendenti, una casa, senza figli. Imposta sul reddito 2026.',
    private: 'Calcolato nel tuo browser. I vostri stipendi non lasciano mai questa pagina.',
    noAnswer:
      'Con questo reddito, qui la legge lascia aperto un punto. Noi non tiriamo a indovinare.',
    noScript: 'Per CHF 100’000 e CHF 80’000 a Ginevra. Attiva JavaScript per provare i vostri.',
    share: 'Condividi',
    copied: 'Copiato',
    shareMore: 'Da sposati pagheremmo {amount} di imposte in più all’anno. E voi?',
    shareLess: 'Da sposati pagheremmo {amount} di imposte in meno all’anno. E voi?',
    cantonsTitle: `Stessa coppia, ${HOW_MANY.it} cantoni.`,
    cantonsText: 'Quanto il matrimonio aggiunge alle imposte dell’anno, o toglie.',
    columns: ['Cantone', 'Sposati'],
    why: [
      'Due stipendi, una scala.',
      'Da sposati gli stipendi si sommano, e l’imposta sale con il reddito. Due buoni stipendi salgono più in alto insieme. Con uno stipendio solo vince la tariffa più bassa delle coppie.',
    ],
    day: [
      'Il 31 dicembre conta.',
      'Dite sì l’ultimo giorno dell’anno e [siete tassati come coppia per tutto l’anno](year). Separatevi, e ognuno è tassato da solo per tutto l’anno.',
    ],
    change: [
      'Cambierà.',
      'L’8 marzo 2026 [il 54,23% ha votato](vote) per tassare ognuno per conto suo, sposato o no. La legge entra in vigore [al più tardi nel 2032](date), e i cantoni dovranno seguire. Fino ad allora le coppie sono tassate insieme.',
    ],
    opinion: 'La nostra opinione',
    love: [
      'Sposatevi per amore.',
      'Pensione, eredità, casa: un matrimonio cambia molto più di una fattura fiscale. Guardate il numero, poi fate quello che avreste fatto comunque.',
    ],
    faqTitle: 'Le domande delle coppie',
    faq: [
      [
        'Le coppie sposate pagano più imposte in Svizzera?',
        `Dipende dai due stipendi. A Ginevra due stipendi di ${SALARY} pagano ${EQUAL} in più all’anno da sposati. Un solo stipendio di ${SALARY} paga ${ONE} in meno.`,
      ],
      [
        'E con i figli?',
        'Qui non ancora. Per i genitori non sposati dipende da chi ha le deduzioni per i figli, e ogni cantone ha la sua regola. Preferiamo non mostrare niente piuttosto che indovinare.',
      ],
      ['E l’unione domestica registrata?', 'È [tassata come un matrimonio](together).'],
      [
        'Che cosa è compreso?',
        'L’imposta sul reddito 2026, federale, cantonale e comunale. Dagli stipendi lordi togliamo il 12\u00a0% per assicurazioni sociali e cassa pensioni, poi premi medi della cassa malati e le deduzioni forfettarie. Senza imposta di culto, sostanza, pilastro 3a e affitto. Nei Cantoni di Zugo e Vaud chi è in affitto può dedurne una parte e paga meno di quanto mostrato. È una stima, fatta con il motore dell’app.',
      ],
    ],
    ctaTitle: 'Sposati o no, è un espresso.',
    ctaText: 'Taxpresso prepara la dichiarazione con te, sul tuo computer. Gratis.',
  },
  es: {
    htmlTitle: `Impuestos y matrimonio en Suiza: lo que cuesta casarse, en ${CANTONS.length} cantones · Taxpresso`,
    metaDescription: `Escribe dos sueldos y compara los impuestos de una pareja casada con los de dos personas solteras, en ${HOW_MANY.es} cantones suizos. Se calcula en tu navegador y no se envía nada.`,
    nav: '¿Casarse o no?',
    title: '¿Cuánto cuesta un «sí»?',
    you: 'Tu sueldo bruto al año',
    partner: 'El sueldo bruto de tu pareja',
    canton: 'Cantón',
    commune: 'Municipio',
    more: 'más de impuestos al año, casados',
    less: 'menos de impuestos al año, casados',
    same: 'Casados o no, los mismos impuestos',
    apart: 'Sin casarse',
    married: 'Casados',
    yours: 'Tú',
    theirs: 'Tu pareja',
    scope: 'Dos empleados, una casa, sin hijos. Impuesto sobre la renta de 2026.',
    private: 'Se calcula en tu navegador. Vuestros sueldos nunca salen de esta página.',
    noAnswer: 'Con estos ingresos, la ley deja aquí un punto abierto. Nosotros no adivinamos.',
    noScript:
      'Para CHF 100’000 y CHF 80’000 en Ginebra. Activa JavaScript para probar los vuestros.',
    share: 'Compartir',
    copied: 'Copiado',
    shareMore: 'Casados pagaríamos {amount} más de impuestos al año. ¿Y vosotros?',
    shareLess: 'Casados pagaríamos {amount} menos de impuestos al año. ¿Y vosotros?',
    cantonsTitle: `La misma pareja, ${HOW_MANY.es} cantones.`,
    cantonsText: 'Lo que la boda añade a los impuestos del año, o les quita.',
    columns: ['Cantón', 'Casados'],
    why: [
      'Dos sueldos, una escalera.',
      'Casados, vuestros sueldos se suman, y el impuesto sube con los ingresos. Dos buenos sueldos suben más alto juntos. Con un solo sueldo, gana la tarifa más baja de las parejas.',
    ],
    day: [
      'El 31 de diciembre cuenta.',
      'Dad el sí el último día del año y [tributáis como pareja por el año entero](year). Separaos, y cada uno tributa solo por el año entero.',
    ],
    change: [
      'Va a cambiar.',
      `El 8 de marzo de 2026, [el 54,23${NB}% votó](vote) que cada persona tribute por su cuenta, casada o no. La ley entra en vigor [en 2032 a más tardar](date), y los cantones tendrán que seguirla. Hasta entonces, las parejas tributan juntas.`,
    ],
    opinion: 'Nuestra opinión',
    love: [
      'Casaos por amor.',
      'Pensión, herencia, casa: una boda cambia mucho más que una factura de impuestos. Mirad la cifra y luego haced lo que ibais a hacer.',
    ],
    faqTitle: 'Lo que preguntan las parejas',
    faq: [
      [
        '¿Las parejas casadas pagan más impuestos en Suiza?',
        `Depende de los dos sueldos. En Ginebra, dos sueldos de ${SALARY} pagan ${EQUAL} más al año casados. Un solo sueldo de ${SALARY} paga ${ONE} menos.`,
      ],
      [
        '¿Y con hijos?',
        'Aquí todavía no. Para padres no casados depende de quién tiene las deducciones por los hijos, y cada cantón tiene su regla. Preferimos no mostrar nada antes que adivinar.',
      ],
      ['¿Y la pareja registrada?', 'Tributa [como un matrimonio](together).'],
      [
        '¿Qué se cuenta?',
        'El impuesto sobre la renta de 2026: federal, cantonal y municipal. De los sueldos brutos quitamos un 12\u00a0% para los seguros sociales y la caja de pensiones, y luego unas primas medias del seguro médico y las deducciones fijas. Sin impuesto eclesiástico, patrimonio, pilar 3a ni alquiler. En Zug y en Vaud, quien vive de alquiler puede deducir una parte y paga menos de lo que se muestra. Es una estimación, hecha con el motor de la app.',
      ],
    ],
    ctaTitle: 'Casados o no, es un espresso.',
    ctaText: 'Taxpresso prepara la declaración contigo, en tu ordenador. Gratis.',
  },
  pt: {
    htmlTitle: `Impostos e casamento na Suíça: quanto custa casar, em ${CANTONS.length} cantões · Taxpresso`,
    metaDescription: `Escreve dois salários e compara os impostos de um casal com os de duas pessoas solteiras, em ${HOW_MANY.pt} cantões suíços. É calculado no teu navegador e nada é enviado.`,
    nav: 'Casar ou não?',
    title: 'Quanto custa um «sim»?',
    you: 'O teu salário bruto por ano',
    partner: 'O salário bruto do teu par',
    canton: 'Cantão',
    commune: 'Município',
    more: 'a mais de impostos por ano, casados',
    less: 'a menos de impostos por ano, casados',
    same: 'Casados ou não, os mesmos impostos',
    apart: 'Sem casar',
    married: 'Casados',
    yours: 'Tu',
    theirs: 'O teu par',
    scope: 'Dois empregados, uma casa, sem filhos. Imposto sobre o rendimento de 2026.',
    private: 'Calculado no teu navegador. Os vossos salários nunca saem desta página.',
    noAnswer: 'Com este rendimento, a lei deixa aqui um ponto em aberto. Nós não adivinhamos.',
    noScript:
      'Para CHF 100’000 e CHF 80’000 em Genebra. Ativa o JavaScript para experimentar os vossos.',
    share: 'Partilhar',
    copied: 'Copiado',
    shareMore: 'Casados, pagaríamos {amount} a mais de impostos por ano. E vocês?',
    shareLess: 'Casados, pagaríamos {amount} a menos de impostos por ano. E vocês?',
    cantonsTitle: `O mesmo casal, ${HOW_MANY.pt} cantões.`,
    cantonsText: 'O que o casamento acrescenta aos impostos do ano, ou lhes tira.',
    columns: ['Cantão', 'Casados'],
    why: [
      'Dois salários, uma escada.',
      'Casados, os vossos salários somam-se, e o imposto sobe com o rendimento. Dois bons salários sobem mais alto juntos. Com um só salário, ganha a tabela mais baixa dos casais.',
    ],
    day: [
      'O 31 de dezembro conta.',
      'Digam sim no último dia do ano e [são tributados como casal pelo ano inteiro](year). Separem-se, e cada um é tributado sozinho pelo ano inteiro.',
    ],
    change: [
      'Vai mudar.',
      `A 8 de março de 2026, [54,23${NB}% votaram](vote) para que cada pessoa seja tributada por si, casada ou não. A lei entra em vigor [o mais tardar em 2032](date), e os cantões terão de a seguir. Até lá, os casais são tributados em conjunto.`,
    ],
    opinion: 'A nossa opinião',
    love: [
      'Casem por amor.',
      'Reforma, herança, casa: um casamento muda muito mais do que uma conta de impostos. Vejam o número e depois façam o que já iam fazer.',
    ],
    faqTitle: 'O que os casais perguntam',
    faq: [
      [
        'Os casais pagam mais impostos na Suíça?',
        `Depende dos dois salários. Em Genebra, dois salários de ${SALARY} pagam mais ${EQUAL} por ano depois de casados. Um só salário de ${SALARY} paga menos ${ONE}.`,
      ],
      [
        'E com filhos?',
        'Aqui ainda não. Para pais não casados depende de quem tem as deduções pelos filhos, e cada cantão tem a sua regra. Preferimos não mostrar nada a adivinhar.',
      ],
      ['E a parceria registada?', 'É [tributada como um casamento](together).'],
      [
        'O que é contado?',
        'O imposto sobre o rendimento de 2026: federal, cantonal e municipal. Dos salários brutos tiramos 12\u00a0% para os seguros sociais e a caixa de pensões, depois prémios médios do seguro de saúde e as deduções fixas. Sem imposto eclesiástico, património, pilar 3a nem renda da casa. Em Zug e em Vaud, quem arrenda pode deduzir uma parte da renda e paga menos do que aqui se mostra. É uma estimativa, feita com o motor da app.',
      ],
    ],
    ctaTitle: 'Casados ou não, é um espresso.',
    ctaText: 'O Taxpresso prepara a declaração contigo, no teu computador. Grátis.',
  },
};
