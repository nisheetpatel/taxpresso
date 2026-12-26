// The communes page (/en/communes/): one salary in every commune of the cantons that work, a coffee
// bean each, worked out in the browser by the app's own engine (site/calc). The rules rest on the
// law named in PLACE_LINKS.
import { chf, grouped } from '../calc/francs.ts';
import { PLACES } from './communes-example.ts';
import { HOW_MANY, HOW_MANY_MISSING as MISSING } from './cantons.ts';
import type { Lang } from './content.ts';
import { marriedPath } from './married.ts';

const NB = '\u00a0';

const capital = (word: string) => word[0]!.toUpperCase() + word.slice(1);

export const communesPath = (p: string) => `${p}communes/`;
/** The address people share: vercel.json sends it to the reader's own language. */
export const COMMUNES_SHORT = 'https://www.taxpresso.ch/communes';
/** The page's script, bundled by the build (site/calc/communes.ts). */
export const COMMUNES_SCRIPT = '/communes.js';

/** The commune a page starts from: one its readers know. */
export const startsIn = (lang: Lang) =>
  PLACES.you[lang === 'de' ? 'ZH' : lang === 'it' ? 'TI' : 'GE'];

const law = (article: string, lang: Lang) =>
  `https://www.fedlex.admin.ch/eli/cc/1991/1256_1256_1256/${lang === 'de' || lang === 'it' ? lang : 'fr'}#${article}`;

export const PLACE_LINKS = (lang: Lang) => ({
  // ch-na-law-lhid: art. 1 al. 3 (each canton sets its own scales and rates) and art. 4b al. 1 (the
  // canton of the last day of the year taxes all of it)
  scale: law('art_1', lang),
  move: law('art_4_b', lang),
  couple: marriedPath(`/${lang}/`),
});

export interface CommunesCopy {
  htmlTitle: string;
  metaDescription: string;
  nav: string;
  /** Two short sentences, a line each. */
  title: string;
  salary: string;
  commune: string;
  /** When what was typed is no commune of the list, or several. */
  missing: string;
  /** Under the amount; "{commune}" is yours, "{low}" the one with the least tax. */
  said: string;
  gap: string;
  lowest: string;
  /** How many communes ask less and more. */
  rank: string;
  scope: string;
  private: string;
  noScript: string;
  share: string;
  copied: string;
  /** What "Share" writes: the rank, never the amount, which would give the salary away. */
  shared: string;
  shareLowest: string;
  /** Under the beans. */
  legend: readonly [you: string, canton: string, others: string];
  hint: string;
  cantonsTitle: string;
  cantonsText: string;
  columns: readonly [canton: string, lowest: string, highest: string];
  why: readonly [title: string, text: string];
  move: readonly [title: string, text: string];
  opinion: string;
  stay: readonly [title: string, text: string];
  faqTitle: string;
  faq: readonly (readonly [question: string, answer: string])[];
  ctaTitle: string;
  ctaText: string;
}

const COUNT = grouped(PLACES.count);
const SALARY = chf(PLACES.salary);
const LOW = PLACES.rows[0].low;
const TOP = PLACES.rows.reduce((a, b) => (b.high.tax > a.high.tax ? b : a));
const [BEST, WORST] = [chf(LOW.tax), chf(TOP.high.tax)];

export const PLACES_COPY: Record<Lang, CommunesCopy> = {
  en: {
    htmlTitle: `Income tax by commune in Switzerland: the same salary in ${COUNT} communes · Taxpresso`,
    metaDescription: `Type a salary and see its income tax in ${COUNT} communes of ${HOW_MANY.en} Swiss cantons, from the lowest to the highest. It runs in your browser and sends nothing.`,
    nav: 'Tax by commune',
    title: `Same salary. ${COUNT} tax bills.`,
    salary: 'Gross salary, per year',
    commune: 'Commune',
    missing: `Pick your commune from the list. ${capital(MISSING.en)} cantons aren’t here yet.`,
    said: 'income tax a year in {commune}',
    gap: '{amount} more than in {low}, the lowest.',
    lowest: 'The lowest of them all.',
    rank: '{less} communes ask less, {more} ask more.',
    scope: 'One employee, single, no children. Income tax for 2026.',
    private: 'Worked out in your browser. Your salary never leaves this page.',
    noScript: 'Turn on JavaScript to try your own salary and commune.',
    share: 'Share',
    copied: 'Copied',
    shared: '{commune}: {less} communes tax my salary less, {more} tax it more. And yours?',
    shareLowest: 'In {commune}, my salary is taxed less than in any other commune here. And you?',
    legend: ['Your commune', 'The rest of its canton', 'Everywhere else'],
    hint: 'One bean, one commune. Tap one to go there.',
    cantonsTitle: 'The lowest and the highest, canton by canton.',
    cantonsText: 'The year’s income tax on the salary above, in francs.',
    columns: ['Canton', 'Lowest', 'Highest'],
    why: [
      'It changes at the town sign.',
      'Federal tax is the same everywhere. [Each canton sets its own rates](scale), and its communes add theirs on top.',
    ],
    move: [
      'Moving? 31 December decides.',
      'Change canton during the year, and [the one you live in on the last day](move) taxes your salary for all of it.',
    ],
    opinion: 'Our opinion',
    stay: [
      'Don’t move for tax.',
      'Where tax is low, rent is often high, and a longer commute is paid in evenings. Look at the whole bill, then live where you like living.',
    ],
    faqTitle: 'Questions people ask',
    faq: [
      [
        'Which commune has the lowest income tax?',
        `Of these ${COUNT}, ${LOW.name}: ${BEST} in 2026 on a salary of ${SALARY}, single and without children. The highest is ${TOP.high.name}, with ${WORST}. The other ${MISSING.en} cantons aren’t here yet.`,
      ],
      [
        'And for a couple, or with children?',
        'The amounts change, and so can the order. [Two salaries, married or not](couple) has its own page.',
      ],
      [
        'What is counted?',
        'Income tax for 2026: federal, cantonal and communal. From the gross salary we take off 12\u00a0% for social insurance and pension fund, then average health premiums and the standard deductions. Church tax, wealth, pillar 3a and rent are left out. In Zug and Vaud, tenants can deduct part of their rent and pay less than shown. It’s an estimate, made with the app’s own engine.',
      ],
      [
        'Why are a few communes there more than once?',
        'Uster, Turbenthal, Le Chenit and L’Abbaye ask different rates in different parts of the commune. Each part has its own bean.',
      ],
    ],
    ctaTitle: 'Wherever you live, it’s one espresso.',
    ctaText: 'Taxpresso prepares the return with you, on your computer. Free.',
  },
  fr: {
    htmlTitle: `Impôt sur le revenu par commune en Suisse${NB}: le même salaire dans ${COUNT} communes · Taxpresso`,
    metaDescription: `Entrez un salaire et voyez son impôt sur le revenu dans ${COUNT} communes de ${HOW_MANY.fr} cantons suisses, de la moins chère à la plus chère. Tout se calcule dans votre navigateur, rien n’est envoyé.`,
    nav: 'L’impôt par commune',
    title: `Un salaire. ${COUNT} impôts.`,
    salary: 'Salaire brut, par an',
    commune: 'Commune',
    missing: `Choisissez votre commune dans la liste. ${capital(MISSING.fr)} cantons n’y sont pas encore.`,
    said: 'd’impôt sur le revenu par an à {commune}',
    gap: '{amount} de plus qu’à {low}, la moins chère.',
    lowest: 'La moins chère de toutes.',
    rank: '{less} communes demandent moins, {more} demandent plus.',
    scope: 'Une personne salariée, célibataire, sans enfant. Impôt sur le revenu 2026.',
    private: 'Calculé dans votre navigateur. Votre salaire ne quitte jamais cette page.',
    noScript: 'Activez JavaScript pour essayer votre salaire et votre commune.',
    share: 'Partager',
    copied: 'Copié',
    shared: `{commune}${NB}: {less} communes imposent moins mon salaire, {more} l’imposent plus. Et la vôtre${NB}?`,
    shareLowest: `À {commune}, mon salaire est moins imposé que dans toutes les autres communes ici. Et vous${NB}?`,
    legend: ['Votre commune', 'Le reste de son canton', 'Partout ailleurs'],
    hint: 'Un grain, une commune. Touchez-en un pour y aller.',
    cantonsTitle: 'La moins chère et la plus chère, canton par canton.',
    cantonsText: 'L’impôt sur le revenu de l’année pour le salaire ci-dessus, en francs.',
    columns: ['Canton', 'La moins chère', 'La plus chère'],
    why: [
      'Tout change au panneau de la commune.',
      'L’impôt fédéral est le même partout. [Chaque canton fixe ses propres taux](scale), et ses communes ajoutent les leurs.',
    ],
    move: [
      `Vous déménagez${NB}? Le 31 décembre décide.`,
      'Changez de canton en cours d’année, et [celui où vous habitez le dernier jour](move) impose votre salaire de toute l’année.',
    ],
    opinion: 'Notre avis',
    stay: [
      'Ne déménagez pas pour l’impôt.',
      'Là où l’impôt est bas, le loyer est souvent haut, et un trajet plus long se paie en soirées. Regardez toute la facture, puis vivez là où vous aimez vivre.',
    ],
    faqTitle: 'Les questions qu’on nous pose',
    faq: [
      [
        `Quelle commune a l’impôt sur le revenu le plus bas${NB}?`,
        `Sur ces ${COUNT}, ${LOW.name}${NB}: ${BEST} en 2026 pour un salaire de ${SALARY}, célibataire et sans enfant. La plus chère est ${TOP.high.name}, avec ${WORST}. Les ${MISSING.fr} autres cantons ne sont pas encore là.`,
      ],
      [
        `Et pour un couple, ou avec des enfants${NB}?`,
        'Les montants changent, et l’ordre peut changer aussi. [Deux salaires, mariés ou pas](couple), ont leur propre page.',
      ],
      [
        `Qu’est-ce qui est compté${NB}?`,
        'L’impôt sur le revenu 2026, fédéral, cantonal et communal. Du salaire brut, nous retirons 12\u00a0% pour les assurances sociales et la caisse de pension, puis des primes maladie moyennes et les déductions forfaitaires. Sans impôt ecclésiastique, ni fortune, ni pilier 3a, ni loyer. À Zoug et dans le canton de Vaud, les locataires peuvent déduire une partie du leur et paient moins qu’indiqué. C’est une estimation, faite avec le moteur de l’app.',
      ],
      [
        `Pourquoi quelques communes apparaissent-elles plusieurs fois${NB}?`,
        'Uster, Turbenthal, Le Chenit et L’Abbaye ont des taux différents selon la partie de la commune. Chaque partie a son grain.',
      ],
    ],
    ctaTitle: 'Où que vous habitiez, c’est un espresso.',
    ctaText: 'Taxpresso prépare la déclaration avec vous, sur votre ordinateur. Gratuit.',
  },
  de: {
    htmlTitle: `Einkommenssteuer nach Gemeinde: derselbe Lohn in ${COUNT} Schweizer Gemeinden · Taxpresso`,
    metaDescription: `Gib einen Lohn ein und sieh seine Einkommenssteuer in ${COUNT} Gemeinden von ${HOW_MANY.de} Kantonen, von der tiefsten bis zur höchsten. Alles läuft in deinem Browser, nichts wird gesendet.`,
    nav: 'Steuern nach Gemeinde',
    title: `Ein Lohn. ${COUNT} Steuern.`,
    salary: 'Bruttolohn pro Jahr',
    commune: 'Gemeinde',
    missing: `Wähle deine Gemeinde aus der Liste. ${capital(MISSING.de)} Kantone sind noch nicht dabei.`,
    said: 'Einkommenssteuer pro Jahr in {commune}',
    gap: '{amount} mehr als in {low}, der günstigsten Gemeinde.',
    lowest: 'Die günstigste von allen.',
    rank: '{less} Gemeinden verlangen weniger, {more} verlangen mehr.',
    scope: 'Eine angestellte Person, ledig, ohne Kinder. Einkommenssteuer 2026.',
    private: 'In deinem Browser berechnet. Dein Lohn verlässt diese Seite nie.',
    noScript: 'Schalte JavaScript ein, um deinen Lohn und deine Gemeinde auszuprobieren.',
    share: 'Teilen',
    copied: 'Kopiert',
    shared: '{commune}: {less} Gemeinden besteuern meinen Lohn tiefer, {more} höher. Und deine?',
    shareLowest:
      'In {commune} wird mein Lohn tiefer besteuert als in jeder anderen Gemeinde hier. Und du?',
    legend: ['Deine Gemeinde', 'Der Rest ihres Kantons', 'Überall sonst'],
    hint: 'Eine Bohne, eine Gemeinde. Tippe auf eine, um dorthin zu gehen.',
    cantonsTitle: 'Die günstigste und die teuerste, Kanton für Kanton.',
    cantonsText: 'Die Einkommenssteuer des Jahres auf dem Lohn oben, in Franken.',
    columns: ['Kanton', 'Günstigste', 'Teuerste'],
    why: [
      'Am Ortsschild ändert sich alles.',
      'Die Bundessteuer ist überall gleich. [Jeder Kanton legt seine eigenen Tarife fest](scale), und seine Gemeinden schlagen ihre dazu.',
    ],
    move: [
      'Du ziehst um? Der 31. Dezember entscheidet.',
      'Wechselst du während des Jahres den Kanton, besteuert [der, in dem du am letzten Tag wohnst](move), deinen Lohn des ganzen Jahres.',
    ],
    opinion: 'Unsere Meinung',
    stay: [
      'Zieh nicht wegen der Steuern um.',
      'Wo die Steuern tief sind, ist die Miete oft hoch, und ein längerer Arbeitsweg kostet Feierabende. Schau dir die ganze Rechnung an und wohn dann dort, wo du gern wohnst.',
    ],
    faqTitle: 'Fragen, die man uns stellt',
    faq: [
      [
        'Welche Gemeinde hat die tiefste Einkommenssteuer?',
        `Von diesen ${COUNT} ist es ${LOW.name}: ${BEST} im Jahr 2026 auf einem Lohn von ${SALARY}, ledig und ohne Kinder. Am teuersten ist ${TOP.high.name} mit ${WORST}. Die anderen ${MISSING.de} Kantone sind noch nicht dabei.`,
      ],
      [
        'Und für ein Paar oder mit Kindern?',
        'Die Beträge ändern sich, und die Reihenfolge vielleicht auch. [Zwei Löhne, verheiratet oder nicht](couple), haben ihre eigene Seite.',
      ],
      [
        'Was ist eingerechnet?',
        'Die Einkommenssteuer 2026 von Bund, Kanton und Gemeinde. Vom Bruttolohn ziehen wir 12\u00a0% für Sozialversicherungen und Pensionskasse ab, dann durchschnittliche Krankenkassenprämien und die Pauschalabzüge. Ohne Kirchensteuer, Vermögen, Säule 3a und Miete. In Zug und in der Waadt können Mieterinnen und Mieter einen Teil der Miete abziehen und zahlen weniger als hier gezeigt. Es ist eine Schätzung, gerechnet mit dem Rechenkern der App.',
      ],
      [
        'Warum kommen ein paar Gemeinden mehrmals vor?',
        'In Uster, Turbenthal, Le Chenit und L’Abbaye gelten je nach Ortsteil andere Steuerfüsse. Jeder Teil hat seine eigene Bohne.',
      ],
    ],
    ctaTitle: 'Wo du auch wohnst, es dauert einen Espresso.',
    ctaText: 'Taxpresso bereitet die Steuererklärung mit dir vor, auf deinem Computer. Kostenlos.',
  },
  it: {
    htmlTitle: `Imposta sul reddito per comune in Svizzera: lo stesso stipendio in ${COUNT} comuni · Taxpresso`,
    metaDescription: `Inserisci uno stipendio e guarda la sua imposta sul reddito in ${COUNT} comuni di ${HOW_MANY.it} Cantoni svizzeri, dalla più bassa alla più alta. Tutto si calcola nel tuo browser, niente viene inviato.`,
    nav: 'Le imposte per comune',
    title: `Uno stipendio. ${COUNT} imposte.`,
    salary: 'Stipendio lordo, all’anno',
    commune: 'Comune',
    missing: `Scegli il tuo comune dalla lista. ${capital(MISSING.it)} Cantoni non ci sono ancora.`,
    said: 'd’imposta sul reddito all’anno a {commune}',
    gap: '{amount} in più che a {low}, il comune meno caro.',
    lowest: 'Il meno caro di tutti.',
    rank: '{less} comuni chiedono di meno, {more} chiedono di più.',
    scope: 'Una persona dipendente, non sposata, senza figli. Imposta sul reddito 2026.',
    private: 'Calcolato nel tuo browser. Il tuo stipendio non lascia mai questa pagina.',
    noScript: 'Attiva JavaScript per provare il tuo stipendio e il tuo comune.',
    share: 'Condividi',
    copied: 'Copiato',
    shared:
      '{commune}: {less} comuni tassano meno il mio stipendio, {more} lo tassano di più. E il tuo?',
    shareLowest:
      'A {commune} il mio stipendio è tassato meno che in tutti gli altri comuni qui. E tu?',
    legend: ['Il tuo comune', 'Il resto del suo Cantone', 'Tutti gli altri'],
    hint: 'Un chicco, un comune. Toccane uno per andarci.',
    cantonsTitle: 'Il meno caro e il più caro, Cantone per Cantone.',
    cantonsText: 'L’imposta sul reddito dell’anno per lo stipendio qui sopra, in franchi.',
    columns: ['Cantone', 'Il meno caro', 'Il più caro'],
    why: [
      'Cambia tutto al cartello del comune.',
      'L’imposta federale è uguale ovunque. [Ogni Cantone fissa le proprie aliquote](scale), e i suoi comuni aggiungono le loro.',
    ],
    move: [
      'Traslochi? Decide il 31 dicembre.',
      'Se cambi Cantone durante l’anno, [quello in cui abiti l’ultimo giorno](move) tassa il tuo stipendio di tutto l’anno.',
    ],
    opinion: 'La nostra opinione',
    stay: [
      'Non traslocare per le imposte.',
      'Dove le imposte sono basse, l’affitto è spesso alto, e un tragitto più lungo si paga in serate. Guarda tutto il conto, poi vivi dove ti piace vivere.',
    ],
    faqTitle: 'Le domande che ci fanno',
    faq: [
      [
        'Quale comune ha l’imposta sul reddito più bassa?',
        `Tra questi ${COUNT} è ${LOW.name}: ${BEST} nel 2026 per uno stipendio di ${SALARY}, senza matrimonio e senza figli. Il più caro è ${TOP.high.name}, con ${WORST}. Gli altri ${MISSING.it} Cantoni non ci sono ancora.`,
      ],
      [
        'E per una coppia, o con figli?',
        'Gli importi cambiano, e può cambiare anche l’ordine. [Due stipendi, sposati o no](couple), hanno la loro pagina.',
      ],
      [
        'Che cosa è compreso?',
        'L’imposta sul reddito 2026, federale, cantonale e comunale. Dallo stipendio lordo togliamo il 12\u00a0% per assicurazioni sociali e cassa pensioni, poi premi medi della cassa malati e le deduzioni forfettarie. Senza imposta di culto, sostanza, pilastro 3a e affitto. Nei Cantoni di Zugo e Vaud chi è in affitto può dedurne una parte e paga meno di quanto mostrato. È una stima, fatta con il motore dell’app.',
      ],
      [
        'Perché alcuni comuni compaiono più volte?',
        'Uster, Turbenthal, Le Chenit e L’Abbaye hanno aliquote diverse a seconda della parte del comune. Ogni parte ha il suo chicco.',
      ],
    ],
    ctaTitle: 'Ovunque abiti, è un espresso.',
    ctaText: 'Taxpresso prepara la dichiarazione con te, sul tuo computer. Gratis.',
  },
  es: {
    htmlTitle: `Impuesto sobre la renta por municipio en Suiza: el mismo sueldo en ${COUNT} municipios · Taxpresso`,
    metaDescription: `Escribe un sueldo y mira su impuesto sobre la renta en ${COUNT} municipios de ${HOW_MANY.es} cantones suizos, del más bajo al más alto. Todo se calcula en tu navegador y no se envía nada.`,
    nav: 'Impuestos por municipio',
    title: `Un sueldo. ${COUNT} impuestos.`,
    salary: 'Sueldo bruto, al año',
    commune: 'Municipio',
    missing: `Elige tu municipio en la lista. ${capital(MISSING.es)} cantones todavía no están.`,
    said: 'de impuesto sobre la renta al año en {commune}',
    gap: '{amount} más que en {low}, el municipio más barato.',
    lowest: 'El más barato de todos.',
    rank: '{less} municipios piden menos, {more} piden más.',
    scope: 'Una persona asalariada, soltera, sin hijos. Impuesto sobre la renta de 2026.',
    private: 'Calculado en tu navegador. Tu sueldo nunca sale de esta página.',
    noScript: 'Activa JavaScript para probar tu sueldo y tu municipio.',
    share: 'Compartir',
    copied: 'Copiado',
    shared:
      '{commune}: {less} municipios cobran menos impuestos por mi sueldo, {more} cobran más. ¿Y el tuyo?',
    shareLowest:
      'En {commune} mi sueldo paga menos impuestos que en cualquier otro municipio de aquí. ¿Y tú?',
    legend: ['Tu municipio', 'El resto de su cantón', 'Todos los demás'],
    hint: 'Un grano, un municipio. Toca uno para ir allí.',
    cantonsTitle: 'El más barato y el más caro, cantón por cantón.',
    cantonsText: 'El impuesto sobre la renta del año para el sueldo de arriba, en francos.',
    columns: ['Cantón', 'El más barato', 'El más caro'],
    why: [
      'Todo cambia en el cartel del pueblo.',
      'El impuesto federal es igual en todas partes. [Cada cantón fija sus propios tipos](scale), y sus municipios añaden los suyos.',
    ],
    move: [
      '¿Te mudas? Decide el 31 de diciembre.',
      'Si cambias de cantón durante el año, [el cantón donde vives el último día](move) grava tu sueldo de todo el año.',
    ],
    opinion: 'Nuestra opinión',
    stay: [
      'No te mudes por los impuestos.',
      'Donde los impuestos son bajos, el alquiler suele ser alto, y un trayecto más largo se paga en tardes. Mira la cuenta entera y luego vive donde te guste vivir.',
    ],
    faqTitle: 'Preguntas que nos hacen',
    faq: [
      [
        '¿Qué municipio tiene el impuesto sobre la renta más bajo?',
        `De estos ${COUNT}, ${LOW.name}: ${BEST} en 2026 con un sueldo de ${SALARY}, sin matrimonio ni hijos. El más caro es ${TOP.high.name}, con ${WORST}. Los otros ${MISSING.es} cantones todavía no están.`,
      ],
      [
        '¿Y para una pareja, o con hijos?',
        'Los importes cambian, y el orden también puede cambiar. [Dos sueldos, con boda o sin ella](couple), tienen su propia página.',
      ],
      [
        '¿Qué se cuenta?',
        'El impuesto sobre la renta de 2026: federal, cantonal y municipal. Del sueldo bruto quitamos un 12\u00a0% para los seguros sociales y la caja de pensiones, y luego unas primas medias del seguro médico y las deducciones fijas. Sin impuesto eclesiástico, patrimonio, pilar 3a ni alquiler. En Zug y en Vaud, quien vive de alquiler puede deducir una parte y paga menos de lo que se muestra. Es una estimación, hecha con el motor de la app.',
      ],
      [
        '¿Por qué algunos municipios salen más de una vez?',
        'Uster, Turbenthal, Le Chenit y L’Abbaye tienen tipos distintos según la parte del municipio. Cada parte tiene su grano.',
      ],
    ],
    ctaTitle: 'Vivas donde vivas, es un espresso.',
    ctaText: 'Taxpresso prepara la declaración contigo, en tu ordenador. Gratis.',
  },
  pt: {
    htmlTitle: `Imposto sobre o rendimento por município na Suíça: o mesmo salário em ${COUNT} municípios · Taxpresso`,
    metaDescription: `Escreve um salário e vê o seu imposto sobre o rendimento em ${COUNT} municípios de ${HOW_MANY.pt} cantões suíços, do mais baixo ao mais alto. Tudo é calculado no teu navegador e nada é enviado.`,
    nav: 'Impostos por município',
    title: `Um salário. ${COUNT} impostos.`,
    salary: 'Salário bruto, por ano',
    commune: 'Município',
    missing: `Escolhe o teu município na lista. ${capital(MISSING.pt)} cantões ainda não estão aqui.`,
    said: 'de imposto sobre o rendimento por ano em {commune}',
    gap: '{amount} a mais do que em {low}, o município mais barato.',
    lowest: 'O mais barato de todos.',
    rank: '{less} municípios pedem menos, {more} pedem mais.',
    scope: 'Uma pessoa assalariada, solteira, sem filhos. Imposto sobre o rendimento de 2026.',
    private: 'Calculado no teu navegador. O teu salário nunca sai desta página.',
    noScript: 'Ativa o JavaScript para experimentar o teu salário e o teu município.',
    share: 'Partilhar',
    copied: 'Copiado',
    shared:
      '{commune}: {less} municípios cobram menos impostos pelo meu salário, {more} cobram mais. E o teu?',
    shareLowest:
      'Em {commune} o meu salário paga menos impostos do que em qualquer outro município daqui. E tu?',
    legend: ['O teu município', 'O resto do seu cantão', 'Todos os outros'],
    hint: 'Um grão, um município. Toca num para ir até lá.',
    cantonsTitle: 'O mais barato e o mais caro, cantão a cantão.',
    cantonsText: 'O imposto sobre o rendimento do ano para o salário acima, em francos.',
    columns: ['Cantão', 'O mais barato', 'O mais caro'],
    why: [
      'Tudo muda na placa da terra.',
      'O imposto federal é igual em todo o lado. [Cada cantão define as suas próprias taxas](scale), e os seus municípios juntam as deles.',
    ],
    move: [
      'Vais mudar de casa? O 31 de dezembro decide.',
      'Se mudares de cantão durante o ano, [o cantão onde vives no último dia](move) tributa o teu salário do ano inteiro.',
    ],
    opinion: 'A nossa opinião',
    stay: [
      'Não mudes de casa por causa dos impostos.',
      'Onde os impostos são baixos, a renda costuma ser alta, e um trajeto mais longo paga-se em serões. Olha para a conta toda e depois vive onde gostas de viver.',
    ],
    faqTitle: 'Perguntas que nos fazem',
    faq: [
      [
        'Que município tem o imposto sobre o rendimento mais baixo?',
        `Destes ${COUNT}, ${LOW.name}: ${BEST} em 2026 com um salário de ${SALARY}, sem casamento nem filhos. O mais caro é ${TOP.high.name}, com ${WORST}. Os outros ${MISSING.pt} cantões ainda não estão aqui.`,
      ],
      [
        'E para um casal, ou com filhos?',
        'Os valores mudam, e a ordem também pode mudar. [Dois salários, com ou sem casamento](couple), têm a sua própria página.',
      ],
      [
        'O que é contado?',
        'O imposto sobre o rendimento de 2026: federal, cantonal e municipal. Do salário bruto tiramos 12\u00a0% para os seguros sociais e a caixa de pensões, depois prémios médios do seguro de saúde e as deduções fixas. Sem imposto eclesiástico, património, pilar 3a nem renda da casa. Em Zug e em Vaud, quem arrenda pode deduzir uma parte da renda e paga menos do que aqui se mostra. É uma estimativa, feita com o motor da app.',
      ],
      [
        'Porque é que alguns municípios aparecem mais de uma vez?',
        'Uster, Turbenthal, Le Chenit e L’Abbaye têm taxas diferentes consoante a parte do município. Cada parte tem o seu grão.',
      ],
    ],
    ctaTitle: 'Vivas onde viveres, é um espresso.',
    ctaText: 'O Taxpresso prepara a declaração contigo, no teu computador. Grátis.',
  },
};
