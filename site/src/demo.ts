// The demo page (/en/demo/): a conversation of five lines beside the real dashboard, on a recorded
// return of an invented person (site/demo). The amounts come from that recording, so the page can't
// say one thing and the dashboard another. The lines are written; nothing here is an assistant.
import { readFileSync } from 'node:fs';
import { chf } from '../calc/francs.ts';
import { BASE_URL, type Lang } from './content.ts';

/** The short address, for telling a friend: the reader's own language (vercel.json). */
export const DEMO_SHORT = `${BASE_URL}/demo`;
export const demoPath = (prefix: string) => `${prefix}demo/`;
/** The dashboard in its frame, and the page's own script. */
export const DEMO_APP = '/demo/app/';
export const DEMO_SCRIPT = '/demo.js';
/**
 * The dashboard's language beside each page's, with the name of its last page. German and Italian
 * wait for the last of the app's texts in them (site/demo/record.mjs, then a line here).
 */
const APP = { en: 'File', fr: 'Déclarer' } as const;
export type AppLang = keyof typeof APP;
export const appLang = (lang: Lang): AppLang => (lang in APP ? (lang as AppLang) : 'en');

/** What the dashboard shows once the assistant has answered each line. */
export const TURN_STEPS = ['start', 'read', 'confirmed', 'paid', 'paid'] as const;

interface Recorded {
  estimate: { total: number };
  plan: { result: { roomCentimes: number; saving: { totalCentimes: number } } };
}
const recording = JSON.parse(
  readFileSync(new URL('../demo/states/en.json', import.meta.url), 'utf8'),
) as Record<'confirmed' | 'paid', Recorded>;
/** Rounded as the dashboard rounds an estimate: a tax to CHF 100, a saving to CHF 10. */
const about = (centimes: number, to: number) => chf(Math.round(centimes / 100 / to) * to);
export const AMOUNTS: Record<string, string> = {
  tax: about(recording.confirmed.estimate.total, 100),
  room: chf(recording.confirmed.plan.result.roomCentimes / 100),
  saving: about(recording.confirmed.plan.result.saving.totalCentimes, 10),
  after: about(recording.paid.estimate.total, 100),
};

export interface DemoCopy {
  htmlTitle: string;
  metaDescription: string;
  /** The link to the page. */
  nav: string;
  title: string;
  /** Who this is. */
  intro: string;
  you: string;
  /** Your line, then the answer: one per step of TURN_STEPS. */
  turns: readonly (readonly [you: string, answer: string])[];
  /** After a line the demo has no answer for. */
  offScript: string;
  again: string;
  frame: string;
  note: string;
  noScript: string;
  /** The end: what you just saw, and what to do next. */
  end: readonly [title: string, text: string];
}

const NB = '\u00a0';

export const DEMO: Record<Lang, DemoCopy> = {
  en: {
    htmlTitle: 'Try Taxpresso without installing it: a Swiss tax return in five clicks',
    metaDescription:
      'Click through a Swiss tax return with an invented person: papers read, tax worked out, pillar 3a, the official form. In your browser, nothing to install.',
    nav: 'Try it',
    title: 'Try it on Sophie.',
    intro: 'She’s invented. The app is real. Five clicks through a whole tax return.',
    you: 'Sophie',
    turns: [
      [
        'Help me with my taxes using Taxpresso.',
        'Happy to. Where do you live, are you single or married, and what do you live on?',
      ],
      [
        'In Carouge, single, one job. My papers are in the folder.',
        'I’ve read three: your salary certificate, your health premiums and your bank statement. Look at the values: are they right?',
      ],
      [
        'Yes, that’s right.',
        'Then your 2026 tax is about {tax}. Pay {room} into pillar 3a before 31 December, and it’s about {saving} less.',
      ],
      [
        'Done. The certificate is in the folder.',
        'Got it. You’re at about {after}. Every value is under {file}, in the order of the official form, ready to copy.',
      ],
      [
        'And you send it for me?',
        'No, that stays yours. I never type your password or send anything. You check it, then you press the button.',
      ],
    ],
    offScript:
      'In this demo I only know my lines. In your own chat, ask me anything about your taxes.',
    again: 'Start again',
    frame: 'The Taxpresso dashboard of Sophie Essai, an invented person',
    note: 'The conversation is written in advance and shortened. The dashboard is the real one, recorded on 20 December 2026.',
    noScript: 'To click through the dashboard, turn on JavaScript.',
    end: ['That was it. Now yours.', 'Free, on your computer, in twelve cantons.'],
  },
  fr: {
    htmlTitle: `Essayer Taxpresso sans rien installer${NB}: une déclaration d’impôt suisse en cinq clics`,
    metaDescription: `Parcourez une déclaration d’impôt suisse avec une personne inventée${NB}: documents lus, impôt calculé, pilier 3a, formulaire officiel. Dans le navigateur, rien à installer.`,
    nav: 'Essayer',
    title: 'Essayez avec Sophie.',
    intro: `Elle est inventée. L’application est vraie. Toute une déclaration en cinq clics.`,
    you: 'Sophie',
    turns: [
      [
        'Aide-moi avec mes impôts, avec Taxpresso.',
        `Avec plaisir. Où habitez-vous, êtes-vous seule ou mariée, et de quoi vivez-vous${NB}?`,
      ],
      [
        'À Carouge, célibataire, un seul emploi. Mes papiers sont dans le dossier.',
        `J’en ai lu trois${NB}: votre certificat de salaire, vos primes d’assurance maladie et votre relevé bancaire. Regardez les valeurs${NB}: sont-elles justes${NB}?`,
      ],
      [
        'Oui, c’est juste.',
        'Votre impôt 2026 est donc d’environ {tax}. Versez {room} dans le pilier 3a d’ici au 31 décembre, et c’est environ {saving} de moins.',
      ],
      [
        'C’est fait. L’attestation est dans le dossier.',
        'Je l’ai. Vous êtes à environ {after}. Chaque valeur est sous «\u00a0{file}\u00a0», dans l’ordre du formulaire officiel, prête à copier.',
      ],
      [
        `Et vous l’envoyez pour moi${NB}?`,
        'Non, cela reste à vous. Je ne tape jamais votre mot de passe et je n’envoie rien. Vous vérifiez, puis vous appuyez sur Transmettre.',
      ],
    ],
    offScript:
      'Dans cette démo, je ne connais que mes répliques. Dans votre chat, demandez-moi ce que vous voulez sur vos impôts.',
    again: 'Recommencer',
    frame: 'Le tableau de bord Taxpresso de Sophie Essai, une personne inventée',
    note: 'La conversation est écrite d’avance et raccourcie. Le tableau de bord est le vrai, enregistré le 20 décembre 2026.',
    noScript: 'Pour parcourir le tableau de bord, activez JavaScript.',
    end: ['Voilà, c’était tout. À vous.', 'Gratuit, sur votre ordinateur, dans douze cantons.'],
  },
  de: {
    htmlTitle: 'Taxpresso ausprobieren, ohne zu installieren: eine Steuererklärung in fünf Klicks',
    metaDescription:
      'Klick dich durch eine Schweizer Steuererklärung mit einer erfundenen Person: Papiere gelesen, Steuer berechnet, Säule 3a, amtliches Formular. Im Browser, ohne Installation.',
    nav: 'Ausprobieren',
    title: 'Probier es mit Sophie.',
    intro: 'Sie ist erfunden. Die App ist echt. Eine ganze Steuererklärung in fünf Klicks.',
    you: 'Sophie',
    turns: [
      [
        'Hilf mir mit meinen Steuern, mit Taxpresso.',
        'Gerne. Wo wohnst du, bist du ledig oder verheiratet, und wovon lebst du?',
      ],
      [
        'In Carouge, ledig, eine Stelle. Meine Papiere sind im Ordner.',
        'Ich habe drei gelesen: deinen Lohnausweis, deine Krankenkassenprämien und deinen Bankauszug. Schau dir die Werte an: Stimmen sie?',
      ],
      [
        'Ja, das stimmt.',
        'Dann beträgt deine Steuer 2026 etwa {tax}. Zahl bis zum 31. Dezember {room} in die Säule 3a ein, und es sind etwa {saving} weniger.',
      ],
      [
        'Erledigt. Die Bescheinigung ist im Ordner.',
        'Hab sie. Du bist jetzt bei etwa {after}. Jeder Wert steht unter «{file}», in der Reihenfolge des amtlichen Formulars, bereit zum Kopieren.',
      ],
      [
        'Und du schickst sie für mich ab?',
        'Nein, das bleibt bei dir. Ich tippe nie dein Passwort und sende nichts. Du prüfst alles, dann drückst du den Knopf.',
      ],
    ],
    offScript:
      'In dieser Demo kenne ich nur meinen Text. In deinem eigenen Chat kannst du mich alles zu deinen Steuern fragen.',
    again: 'Von vorn',
    frame: 'Das Taxpresso-Dashboard von Sophie Essai, einer erfundenen Person',
    note: 'Das Gespräch ist im Voraus geschrieben und gekürzt. Das Dashboard ist das echte, aufgenommen am 20. Dezember 2026, hier auf Englisch.',
    noScript: 'Um dich durchs Dashboard zu klicken, schalte JavaScript ein.',
    end: ['Das war’s. Jetzt deine.', 'Gratis, auf deinem Computer, in zwölf Kantonen.'],
  },
  it: {
    htmlTitle: 'Prova Taxpresso senza installare niente: una dichiarazione in cinque clic',
    metaDescription:
      'Scorri una dichiarazione d’imposta svizzera con una persona inventata: documenti letti, imposta calcolata, pilastro 3a, modulo ufficiale. Nel browser, niente da installare.',
    nav: 'Provalo',
    title: 'Provalo con Sophie.',
    intro: 'Lei è inventata. L’app è vera. Un’intera dichiarazione in cinque clic.',
    you: 'Sophie',
    turns: [
      [
        'Aiutami con le imposte, con Taxpresso.',
        'Volentieri. Dove abiti, sei nubile o sposata, e di che cosa vivi?',
      ],
      [
        'A Carouge, nubile, un solo lavoro. I miei documenti sono nella cartella.',
        'Ne ho letti tre: il certificato di salario, i premi della cassa malati e l’estratto della banca. Guarda i valori: sono giusti?',
      ],
      [
        'Sì, sono giusti.',
        'Allora la tua imposta 2026 è di circa {tax}. Versa {room} nel pilastro 3a entro il 31 dicembre, e sono circa {saving} in meno.',
      ],
      [
        'Fatto. L’attestato è nella cartella.',
        'Eccolo. Ora sei a circa {after}. Ogni valore è in «{file}», nell’ordine del modulo ufficiale, pronto da copiare.',
      ],
      [
        'E la invii tu per me?',
        'No, quello resta a te. Non digito mai la tua password e non invio niente. Tu controlli, poi premi il pulsante.',
      ],
    ],
    offScript:
      'In questa demo so solo le mie battute. Nella tua chat, chiedimi quello che vuoi sulle tue imposte.',
    again: 'Ricomincia',
    frame: 'La dashboard Taxpresso di Sophie Essai, una persona inventata',
    note: 'La conversazione è scritta in anticipo e accorciata. La dashboard è quella vera, registrata il 20 dicembre 2026, qui in inglese.',
    noScript: 'Per usare la dashboard, attiva JavaScript.',
    end: ['Tutto qui. Ora la tua.', 'Gratis, sul tuo computer, in dodici cantoni.'],
  },
  es: {
    htmlTitle: 'Prueba Taxpresso sin instalar nada: una declaración suiza en cinco clics',
    metaDescription:
      'Recorre una declaración de impuestos suiza con una persona inventada: documentos leídos, impuesto calculado, pilar 3a, formulario oficial. En el navegador, sin instalar nada.',
    nav: 'Pruébalo',
    title: 'Pruébalo con Sophie.',
    intro: 'Ella es inventada. La app es real. Toda una declaración en cinco clics.',
    you: 'Sophie',
    turns: [
      [
        'Ayúdame con mis impuestos, con Taxpresso.',
        'Con gusto. ¿Dónde vives, estás soltera o casada, y de qué vives?',
      ],
      [
        'En Carouge, soltera, un solo trabajo. Mis papeles están en la carpeta.',
        'He leído tres: tu certificado de salario, tus primas del seguro médico y tu extracto del banco. Mira los valores: ¿son correctos?',
      ],
      [
        'Sí, son correctos.',
        'Entonces tu impuesto de 2026 es de unos {tax}. Ingresa {room} en el pilar 3a antes de que acabe el 31 de diciembre, y son unos {saving} menos.',
      ],
      [
        'Hecho. El certificado está en la carpeta.',
        'Lo tengo. Ahora son unos {after}. Todos los valores están en «{file}», en el orden del formulario oficial, listos para copiar.',
      ],
      [
        '¿Y la envías tú por mí?',
        'No, eso te toca a ti. Nunca escribo tu contraseña ni envío nada. Tú lo revisas y luego pulsas el botón.',
      ],
    ],
    offScript:
      'En esta demo solo me sé mis frases. En tu propio chat, pregúntame lo que quieras sobre tus impuestos.',
    again: 'Empezar de nuevo',
    frame: 'El panel de Taxpresso de Sophie Essai, una persona inventada',
    note: 'La conversación está escrita de antemano y abreviada. El panel es el real, grabado el 20 de diciembre de 2026, aquí en inglés.',
    noScript: 'Para usar el panel, activa JavaScript.',
    end: ['Eso fue todo. Ahora la tuya.', 'Gratis, en tu ordenador, en doce cantones.'],
  },
  pt: {
    htmlTitle: 'Experimenta o Taxpresso sem instalar nada: uma declaração suíça em cinco cliques',
    metaDescription:
      'Percorre uma declaração de impostos suíça com uma pessoa inventada: documentos lidos, imposto calculado, pilar 3a, formulário oficial. No navegador, sem instalar nada.',
    nav: 'Experimenta',
    title: 'Experimenta com a Sophie.',
    intro: 'Ela é inventada. A app é real. Uma declaração inteira em cinco cliques.',
    you: 'Sophie',
    turns: [
      [
        'Ajuda-me com os impostos, com o Taxpresso.',
        'Com gosto. Onde vives, és solteira ou casada, e de que vives?',
      ],
      [
        'Em Carouge, solteira, um só emprego. Os meus papéis estão na pasta.',
        'Li três: o teu certificado de salário, os prémios do seguro de saúde e o extrato do banco. Vê os valores: estão certos?',
      ],
      [
        'Sim, estão certos.',
        'Então o teu imposto de 2026 é de cerca de {tax}. Paga {room} para o pilar 3a até 31 de dezembro, e são cerca de {saving} a menos.',
      ],
      [
        'Feito. O comprovativo está na pasta.',
        'Já o tenho. Agora são cerca de {after}. Todos os valores estão em «{file}», pela ordem do formulário oficial, prontos a copiar.',
      ],
      [
        'E tu envias por mim?',
        'Não, isso fica contigo. Nunca escrevo a tua palavra-passe nem envio nada. Tu confirmas tudo e depois carregas no botão.',
      ],
    ],
    offScript:
      'Nesta demo só sei as minhas falas. No teu próprio chat, pergunta-me o que quiseres sobre os teus impostos.',
    again: 'Recomeçar',
    frame: 'O painel Taxpresso de Sophie Essai, uma pessoa inventada',
    note: 'A conversa está escrita de antemão e abreviada. O painel é o verdadeiro, gravado a 20 de dezembro de 2026, aqui em inglês.',
    noScript: 'Para usar o painel, ativa o JavaScript.',
    end: ['Foi só isto. Agora a tua.', 'Grátis, no teu computador, em doze cantões.'],
  },
};

/** An answer with the recording's amounts and the dashboard's own page name in it. */
export const spoken = (text: string, lang: Lang) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => {
    const word = { ...AMOUNTS, file: APP[appLang(lang)] }[key];
    if (!word) throw new Error(`demo.ts: nothing for {${key}}`);
    return word;
  });
