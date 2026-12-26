// The guide on doing a Swiss tax return with an AI assistant, in any canton (guides.ts renders it
// with the others and says how they are written). What Taxpresso and the assistants do follows
// SPEC.md, the privacy page and the README; the one rule of law is named above its French section.
import { HOW_MANY } from './cantons.ts';
import type { Lang } from './content.ts';
import type { Guide } from './guides.ts';

const fr: Guide = {
  title:
    'Déclaration d’impôt suisse avec ChatGPT ou Claude : ce qui marche, et ce qui ne marche pas',
  summary:
    'Une IA peut-elle remplir votre déclaration d’impôt suisse ? Ce que ChatGPT et Claude font bien, où ils se trompent, ce que deviennent vos documents, et ce qui reste à vous.',
  sections: [
    {
      h: 'La réponse courte',
      p: [
        'Oui, pour vous aider. Non, si vous leur demandez le montant de l’impôt : seuls, ChatGPT et Claude peuvent donner un chiffre qui sonne juste et qui est faux.',
      ],
    },
    {
      h: 'Ce qu’ils font bien',
      p: [],
      list: [
        'Expliquer un mot de la déclaration, dans votre langue.',
        'Lire un certificat de salaire ou une attestation et en sortir les montants.',
        'Vous poser les questions une par une, sans jargon.',
      ],
    },
    {
      h: 'Où ils se trompent',
      p: [
        'Les barèmes, les plafonds et les déductions changent chaque année, et d’un canton à l’autre. Chaque commune a son propre taux. Une IA qui n’a pas le bon document sous les yeux complète de mémoire, et elle n’est pas faite pour les longs calculs.',
        'Demandez toujours d’où vient un chiffre. Sans source officielle, ne le recopiez pas.',
      ],
    },
    {
      h: 'Avec Taxpresso',
      p: [
        'Taxpresso est une extension gratuite qui donne à l’IA ce qui lui manque : le calcul. Il se fait sur votre ordinateur, avec les barèmes officiels de votre canton et de votre commune, et chaque chiffre cite sa source. L’IA pose les questions et explique, elle ne calcule pas.',
        `Il couvre ${HOW_MANY.fr} cantons, dans Claude Desktop et dans l’application ChatGPT sur Mac. [Voyez comment commencer](/fr/start/), ou [essayez sans rien installer](/fr/demo/).`,
      ],
    },
    {
      h: 'Vos documents',
      p: [
        'Ce que vous montrez à l’IA part chez l’entreprise qui la fabrique, sous votre propre compte : Anthropic pour Claude, OpenAI pour ChatGPT. Regardez les réglages de votre compte avant d’y mettre un certificat de salaire. Taxpresso, lui, n’envoie rien.',
      ],
    },
    // ch-na-law-lifd art. 124 al. 2 (PDF p. 66)
    {
      h: 'Ce qui reste à vous',
      p: [
        'La déclaration doit être complète et conforme à la vérité, et c’est vous qui en répondez, avec ou sans IA. Relisez-la, puis envoyez-la vous-même avec l’outil officiel de votre canton.',
        'Si votre situation est compliquée, demandez à l’administration fiscale ou à une fiduciaire.',
      ],
    },
  ],
  sources: ['Loi sur l’impôt fédéral direct (LIFD), art. 124 : la déclaration d’impôt, PDF p. 66'],
};

const en: Guide = {
  title: 'Swiss tax return with ChatGPT or Claude: what works, and what doesn’t',
  summary:
    'Can an AI do your Swiss tax return? What ChatGPT and Claude do well, where they go wrong, what happens to your documents, and what stays with you.',
  sections: [
    {
      h: 'The short answer',
      p: [
        'Yes, to help you. No, if you ask them how much tax you owe: on their own, ChatGPT and Claude can give you a number that sounds right and is wrong.',
      ],
    },
    {
      h: 'What they do well',
      p: [],
      list: [
        'Explain a word on the return, in your language.',
        'Read a salary certificate or a statement and pick out the amounts.',
        'Ask you the questions one at a time, without jargon.',
      ],
    },
    {
      h: 'Where they go wrong',
      p: [
        'Tax scales, limits and deductions change every year, and from canton to canton. Every commune has its own rate. An AI without the right document in front of it fills in from memory, and it isn’t made for long sums.',
        'Always ask where a number comes from. Without an official source, don’t copy it.',
      ],
    },
    {
      h: 'With Taxpresso',
      p: [
        'Taxpresso is a free add-on that gives the AI what it lacks: the sums. They run on your computer, with the official rates of your canton and commune, and every figure cites its source. The AI asks the questions and explains, it doesn’t calculate.',
        `It covers ${HOW_MANY.en} cantons, in Claude Desktop and in the ChatGPT desktop app on a Mac. [See how to start](/en/start/), or [try it without installing anything](/en/demo/).`,
      ],
    },
    {
      h: 'Your documents',
      p: [
        'What you show the AI goes to the company that makes it, under your own account: Anthropic for Claude, OpenAI for ChatGPT. Look at your account’s settings before you put a salary certificate in. Taxpresso itself sends nothing.',
      ],
    },
    {
      h: 'What stays with you',
      p: [
        'The return has to be complete and true, and you answer for it, with or without an AI. Read it through, then send it yourself with your canton’s official tool.',
        'If your situation is complicated, ask the tax office or a fiduciary.',
      ],
    },
  ],
  sources: ['Federal direct tax act (LIFD), art. 124: the tax return, PDF p. 66'],
};

const de: Guide = {
  title: 'Schweizer Steuererklärung mit ChatGPT oder Claude: was geht, und was nicht',
  summary:
    'Kann eine KI deine Schweizer Steuererklärung ausfüllen? Was ChatGPT und Claude gut können, wo sie sich irren, was mit deinen Dokumenten passiert und was bei dir bleibt.',
  sections: [
    {
      h: 'Die kurze Antwort',
      p: [
        'Ja, als Hilfe. Nein, wenn du sie fragst, wie viel Steuern du zahlst: Allein nennen dir ChatGPT und Claude manchmal eine Zahl, die richtig klingt und falsch ist.',
      ],
    },
    {
      h: 'Was sie gut können',
      p: [],
      list: [
        'Ein Wort der Steuererklärung erklären, in deiner Sprache.',
        'Einen Lohnausweis oder eine Bescheinigung lesen und die Beträge herausholen.',
        'Dir die Fragen einzeln stellen, ohne Fachsprache.',
      ],
    },
    {
      h: 'Wo sie sich irren',
      p: [
        'Tarife, Obergrenzen und Abzüge ändern jedes Jahr, und von Kanton zu Kanton. Jede Gemeinde hat ihren eigenen Steuerfuss. Eine KI, die das richtige Dokument nicht vor sich hat, ergänzt aus dem Gedächtnis, und für lange Rechnungen ist sie nicht gemacht.',
        'Frag immer, woher eine Zahl kommt. Ohne offizielle Quelle übernimm sie nicht.',
      ],
    },
    {
      h: 'Mit Taxpresso',
      p: [
        'Taxpresso ist eine kostenlose Erweiterung und gibt der KI, was ihr fehlt: die Rechnung. Sie läuft auf deinem Computer, mit den offiziellen Tarifen deines Kantons und deiner Gemeinde, und jede Zahl nennt ihre Quelle. Die KI stellt die Fragen und erklärt, sie rechnet nicht.',
        `Es kennt ${HOW_MANY.de} Kantone und läuft in Claude Desktop und in der ChatGPT-App auf dem Mac. [So fängst du an](/de/start/), oder [probier es aus, ohne etwas zu installieren](/de/demo/).`,
      ],
    },
    {
      h: 'Deine Dokumente',
      p: [
        'Was du der KI zeigst, geht an die Firma dahinter, unter deinem eigenen Konto: Anthropic bei Claude, OpenAI bei ChatGPT. Schau dir die Einstellungen deines Kontos an, bevor du einen Lohnausweis hineingibst. Taxpresso selbst verschickt nichts.',
      ],
    },
    {
      h: 'Was bei dir bleibt',
      p: [
        'Die Steuererklärung muss vollständig und wahr sein, und du stehst dafür ein, mit oder ohne KI. Lies sie durch und reich sie dann selbst ein, mit dem offiziellen Programm deines Kantons.',
        'Ist deine Situation kompliziert, frag die Steuerverwaltung oder ein Treuhandbüro.',
      ],
    },
  ],
  sources: [
    'Bundesgesetz über die direkte Bundessteuer (LIFD, DBG), Art. 124: die Steuererklärung, PDF S. 66',
  ],
};

const it: Guide = {
  title: 'Dichiarazione d’imposta svizzera con ChatGPT o Claude: cosa funziona, e cosa no',
  summary:
    'Un’IA può compilare la tua dichiarazione d’imposta svizzera? Cosa fanno bene ChatGPT e Claude, dove sbagliano, che fine fanno i tuoi documenti e cosa resta a te.',
  sections: [
    {
      h: 'La risposta breve',
      p: [
        'Sì, per aiutarti. No, se chiedi quanto paghi d’imposta: da soli, ChatGPT e Claude possono darti una cifra che sembra giusta ed è sbagliata.',
      ],
    },
    {
      h: 'Cosa fanno bene',
      p: [],
      list: [
        'Spiegare una parola della dichiarazione, nella tua lingua.',
        'Leggere un certificato di salario o un attestato e ricavarne gli importi.',
        'Farti le domande una alla volta, senza gergo.',
      ],
    },
    {
      h: 'Dove sbagliano',
      p: [
        'Tariffe, limiti e deduzioni cambiano ogni anno, e da un cantone all’altro. Ogni comune ha il suo moltiplicatore. Un’IA che non ha davanti il documento giusto completa a memoria, e non è fatta per i calcoli lunghi.',
        'Chiedi sempre da dove viene una cifra. Senza una fonte ufficiale, non copiarla.',
      ],
    },
    {
      h: 'Con Taxpresso',
      p: [
        'Taxpresso è un’estensione gratuita che dà all’IA quello che le manca: il calcolo. Si fa sul tuo computer, con le tariffe ufficiali del tuo cantone e del tuo comune, e ogni cifra cita la sua fonte. L’IA fa le domande e spiega, non calcola.',
        `Copre ${HOW_MANY.it} cantoni, in Claude Desktop e nell’app ChatGPT su Mac. [Ecco come iniziare](/it/start/), oppure [provalo senza installare niente](/it/demo/).`,
      ],
    },
    {
      h: 'I tuoi documenti',
      p: [
        'Quello che mostri all’IA va all’azienda che la produce, con il tuo account: Anthropic per Claude, OpenAI per ChatGPT. Guarda le impostazioni del tuo account prima di metterci un certificato di salario. Taxpresso, da parte sua, non invia niente.',
      ],
    },
    {
      h: 'Cosa resta a te',
      p: [
        'La dichiarazione dev’essere completa e veritiera, e ne rispondi tu, con o senza IA. Rileggila, poi inviala tu con lo strumento ufficiale del tuo cantone.',
        'Se la tua situazione è complicata, chiedi all’ufficio di tassazione o a una fiduciaria.',
      ],
    },
  ],
  sources: [
    'Legge federale sull’imposta federale diretta (LIFD), art. 124: la dichiarazione d’imposta, PDF p. 66',
  ],
};

const es: Guide = {
  title: 'Declaración de impuestos suiza con ChatGPT o Claude: qué funciona, y qué no',
  summary:
    '¿Puede una IA hacer tu declaración de impuestos suiza? Qué hacen bien ChatGPT y Claude, dónde se equivocan, qué pasa con tus documentos y qué te toca a ti.',
  sections: [
    {
      h: 'La respuesta corta',
      p: [
        'Sí, para ayudarte. No, si les preguntas cuánto vas a pagar: por sí solos, ChatGPT y Claude pueden darte una cifra que suena bien y es falsa.',
      ],
    },
    {
      h: 'Lo que hacen bien',
      p: [],
      list: [
        'Explicarte una palabra de la declaración, en tu idioma.',
        'Leer un certificado de salario u otro justificante y sacar los importes.',
        'Hacerte las preguntas una a una, sin tecnicismos.',
      ],
    },
    {
      h: 'Dónde se equivocan',
      p: [
        'Las tarifas, los límites y las deducciones cambian cada año, y de un cantón a otro. Cada municipio tiene su propio tipo. Una IA que no tiene delante el documento correcto rellena de memoria, y no está hecha para cálculos largos.',
        'Pregunta siempre de dónde sale una cifra. Sin una fuente oficial, no la copies.',
      ],
    },
    {
      h: 'Con Taxpresso',
      p: [
        'Taxpresso es una extensión gratuita que le da a la IA lo que le falta: el cálculo. Se hace en tu ordenador, con las tarifas oficiales de tu cantón y tu municipio, y cada cifra cita su fuente. La IA hace las preguntas y explica, no calcula.',
        `Cubre ${HOW_MANY.es} cantones, en Claude Desktop y en la app de ChatGPT en un Mac. [Mira cómo empezar](/es/start/), o [pruébalo sin instalar nada](/es/demo/).`,
      ],
    },
    {
      h: 'Tus documentos',
      p: [
        'Lo que le enseñas a la IA va a la empresa que la hace, con tu propia cuenta: Anthropic para Claude, OpenAI para ChatGPT. Mira los ajustes de tu cuenta antes de meter un certificado de salario. Taxpresso, por su parte, no envía nada.',
      ],
    },
    {
      h: 'Lo que te toca a ti',
      p: [
        'La declaración tiene que ser completa y verdadera, y respondes tú, con o sin IA. Repásala y envíala tú mismo con la herramienta oficial de tu cantón.',
        'Si tu situación es complicada, pregunta a la administración fiscal o a una fiduciaria.',
      ],
    },
  ],
  sources: [
    'Ley del impuesto federal directo (LIFD), art. 124: la declaración de impuestos, PDF p. 66',
  ],
};

const pt: Guide = {
  title: 'Declaração de impostos suíça com o ChatGPT ou o Claude: o que funciona, e o que não',
  summary:
    'Uma IA pode fazer a tua declaração de impostos suíça? O que o ChatGPT e o Claude fazem bem, onde se enganam, o que acontece aos teus documentos e o que te cabe a ti.',
  sections: [
    {
      h: 'A resposta curta',
      p: [
        'Sim, para te ajudar. Não, se lhes perguntares quanto vais pagar: sozinhos, o ChatGPT e o Claude podem dar-te um número que soa bem e está errado.',
      ],
    },
    {
      h: 'O que fazem bem',
      p: [],
      list: [
        'Explicar uma palavra da declaração, na tua língua.',
        'Ler um certificado de salário ou outro comprovativo e tirar de lá os valores.',
        'Fazer-te as perguntas uma a uma, sem jargão.',
      ],
    },
    {
      h: 'Onde se enganam',
      p: [
        'As tabelas, os limites e as deduções mudam todos os anos, e de cantão para cantão. Cada comuna tem a sua própria taxa. Uma IA que não tem à frente o documento certo completa de memória, e não é feita para contas longas.',
        'Pergunta sempre de onde vem um número. Sem uma fonte oficial, não o copies.',
      ],
    },
    {
      h: 'Com o Taxpresso',
      p: [
        'O Taxpresso é uma extensão gratuita que dá à IA o que lhe falta: as contas. Fazem-se no teu computador, com as tabelas oficiais do teu cantão e da tua comuna, e cada número indica a sua fonte. A IA faz as perguntas e explica, não calcula.',
        `Cobre ${HOW_MANY.pt} cantões, no Claude Desktop e na app do ChatGPT num Mac. [Vê como começar](/pt/start/), ou [experimenta sem instalar nada](/pt/demo/).`,
      ],
    },
    {
      h: 'Os teus documentos',
      p: [
        'O que mostras à IA vai para a empresa que a faz, com a tua própria conta: Anthropic no caso do Claude, OpenAI no do ChatGPT. Vê as definições da tua conta antes de lá pores um certificado de salário. O Taxpresso, por si, não envia nada.',
      ],
    },
    {
      h: 'O que te cabe a ti',
      p: [
        'A declaração tem de ser completa e verdadeira, e quem responde por ela és tu, com ou sem IA. Relê-a e envia-a tu, com a ferramenta oficial do teu cantão.',
        'Se a tua situação for complicada, pergunta à administração fiscal ou a uma fiduciária.',
      ],
    },
  ],
  sources: ['Lei do imposto federal direto (LIFD), art. 124: a declaração de impostos, PDF p. 66'],
};

/** Every language's guide, by the guide's place in guides.ts. */
export const assistant: Record<Lang, Guide> = { fr, en, de, it, es, pt };
