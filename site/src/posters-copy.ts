// The home page's posters (posters.ts): one short sentence each, and at most two lines under it.
import type { Lang } from './content.ts';

type Poster = readonly [title: string, text: string];

export interface PostersCopy {
  watch: string;
  privacy: Poster;
  source: Poster;
  geneva: Poster;
  /** "{n}" is how many cantons work; the text says for whom, and what only Geneva has for now. */
  cantons: Poster;
  /** What a full cup and an empty one mean. */
  legend: readonly [works: string, vote: string];
  tips: string;
}

const NB = '\u00a0';

export const POSTERS_COPY: Record<Lang, PostersCopy> = {
  en: {
    watch: 'Watch: 1 minute',
    privacy: [
      'We never see your taxes.',
      'They stay in a folder on your computer. Only the AI you use sees what you share with it, under your own account.',
    ],
    source: [
      'Every number has a source.',
      'The math follows the official tax guides and cites the page. The AI explains, it doesn’t calculate.',
    ],
    geneva: [
      'Made in Geneva.',
      'By people who wanted to stop worrying about their own taxes. Independent of any tax office, of Anthropic and of OpenAI.',
    ],
    cantons: [
      '{n} cantons on the menu.',
      'For employees, retirees and families. If you own your home, work for yourself or are taxed at source: Geneva does more for now.',
    ],
    legend: ['Works today', 'Not yet: vote for it'],
    tips: 'It’s free. Tips are welcome.',
  },
  fr: {
    watch: `La vidéo${NB}: 1 minute`,
    privacy: [
      `Vos impôts${NB}? On ne les voit jamais.`,
      'Ils restent dans un dossier sur votre ordinateur. Seule l’IA que vous utilisez voit ce que vous partagez avec elle, sous votre propre compte.',
    ],
    source: [
      'Chaque chiffre a sa source.',
      'Le calcul suit les guides fiscaux officiels et cite la page. L’IA explique, elle ne calcule pas.',
    ],
    geneva: [
      'Fait à Genève.',
      'Par des gens qui ne voulaient plus se soucier de leurs propres impôts. Indépendant de toute administration fiscale, d’Anthropic et d’OpenAI.',
    ],
    cantons: [
      '{n} cantons à la carte.',
      `Pour les personnes salariées ou retraitées et les familles. Propriétaire de votre logement, à votre compte ou imposé à la source${NB}: Genève en fait plus, pour l’instant.`,
    ],
    legend: ['Disponible', `Pas encore${NB}: votez`],
    tips: 'C’est gratuit. Pourboire bienvenu.',
  },
  de: {
    watch: 'Das Video: 1 Minute',
    privacy: [
      'Deine Steuern sehen wir nie.',
      'Sie bleiben in einem Ordner auf deinem Computer. Nur die KI, die du nutzt, sieht, was du mit ihr teilst, unter deinem eigenen Konto.',
    ],
    source: [
      'Jede Zahl hat eine Quelle.',
      'Gerechnet wird nach den offiziellen Steuerwegleitungen, mit Seitenangabe. Die KI erklärt, sie rechnet nicht.',
    ],
    geneva: [
      'In Genf gemacht.',
      'Von Leuten, die sich um ihre eigenen Steuern keine Sorgen mehr machen wollten. Unabhängig von jeder Steuerverwaltung, von Anthropic und von OpenAI.',
    ],
    cantons: [
      '{n} Kantone auf der Karte.',
      'Für Angestellte, Pensionierte und Familien. Eigenes Zuhause, selbständig oder an der Quelle besteuert: Genf kann vorerst mehr.',
    ],
    legend: ['Läuft heute', 'Noch nicht: stimm ab'],
    tips: 'Es ist gratis. Trinkgeld ist willkommen.',
  },
  it: {
    watch: 'Il video: 1 minuto',
    privacy: [
      'Le tue imposte non le vediamo mai.',
      'Restano in una cartella sul tuo computer. Solo l’IA che usi vede quello che condividi con lei, con il tuo account.',
    ],
    source: [
      'Ogni cifra ha una fonte.',
      'Il calcolo segue le istruzioni fiscali ufficiali e cita la pagina. L’IA spiega, non calcola.',
    ],
    geneva: [
      'Fatto a Ginevra.',
      'Da persone che non volevano più preoccuparsi delle proprie imposte. Indipendente da ogni amministrazione fiscale, da Anthropic e da OpenAI.',
    ],
    cantons: [
      '{n} cantoni nel menu.',
      'Per dipendenti, pensionati e famiglie. Se la casa è tua, lavori in proprio o sei tassato alla fonte: per ora Ginevra fa di più.',
    ],
    legend: ['Funziona oggi', 'Non ancora: vota'],
    tips: 'È gratis. Le mance sono benvenute.',
  },
  es: {
    watch: 'El vídeo: 1 minuto',
    privacy: [
      'Nunca vemos tus impuestos.',
      'Se quedan en una carpeta de tu ordenador. Solo la IA que usas ve lo que compartes con ella, con tu propia cuenta.',
    ],
    source: [
      'Cada cifra tiene su fuente.',
      'El cálculo sigue las guías fiscales oficiales y cita la página. La IA explica, no calcula.',
    ],
    geneva: [
      'Hecho en Ginebra.',
      'Por gente que quería dejar de preocuparse por sus propios impuestos. Independiente de cualquier administración fiscal, de Anthropic y de OpenAI.',
    ],
    cantons: [
      '{n} cantones en la carta.',
      'Para asalariados, jubilados y familias. Si la vivienda es tuya, trabajas por cuenta propia o pagas el impuesto en la fuente: por ahora, Ginebra hace más.',
    ],
    legend: ['Funciona hoy', 'Todavía no: vota'],
    tips: 'Es gratis. Las propinas son bienvenidas.',
  },
  pt: {
    watch: 'O vídeo: 1 minuto',
    privacy: [
      'Nunca vemos os teus impostos.',
      'Ficam numa pasta no teu computador. Só a IA que usas vê o que partilhas com ela, com a tua própria conta.',
    ],
    source: [
      'Cada número tem uma fonte.',
      'O cálculo segue os guias fiscais oficiais e cita a página. A IA explica, não calcula.',
    ],
    geneva: [
      'Feito em Genebra.',
      'Por pessoas que queriam deixar de se preocupar com os seus próprios impostos. Independente de qualquer administração fiscal, da Anthropic e da OpenAI.',
    ],
    cantons: [
      '{n} cantões na ementa.',
      'Para trabalhadores por conta de outrem, reformados e famílias. Se a casa é tua, trabalhas por conta própria ou és tributado na fonte: por agora, Genebra faz mais.',
    ],
    legend: ['Funciona hoje', 'Ainda não: vota'],
    tips: 'É grátis. As gorjetas são bem-vindas.',
  },
};
