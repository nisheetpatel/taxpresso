// The two days a year worth a reminder, as a calendar file (RFC 5545) people add to their own
// calendar: /<language>/taxpresso.ics, linked from the pillar 3a page. Both come back every year, and
// each links to the page that helps. No date of a canton's filing deadline: it differs by canton and
// by year, and the letter that comes with the return gives it.
import type { Lang } from './content.ts';
import { BASE_URL, LANGS } from './content.ts';
import { THREE_A_SHORT } from './three-a.ts';

const NB = '\u00a0';

export interface CalendarCopy {
  /** The link on the pillar 3a page. */
  link: string;
  /** 1 December: a month left to pay into pillar 3a. */
  pay: [title: string, text: string];
  /** 1 February: the papers are in. */
  file: [title: string, text: string];
}

export const CALENDAR: Record<Lang, CalendarCopy> = {
  en: {
    link: 'Remind me every year',
    pay: [
      'Pillar 3a: pay in this month',
      'What reaches your 3a account by 31 December lowers this year’s tax. See how much:',
    ],
    file: [
      'Swiss tax return: your papers are in',
      'By now you should have your salary certificate and bank statements. The date on the letter from your canton is your deadline. Start here:',
    ],
  },
  fr: {
    link: 'Me le rappeler chaque année',
    pay: [
      `3e pilier A${NB}: versez ce mois-ci`,
      `Ce qui arrive sur votre compte 3a d’ici au 31 décembre baisse l’impôt de cette année. Combien${NB}? Voyez ici${NB}:`,
    ],
    file: [
      `Déclaration d’impôts${NB}: vos papiers sont là`,
      `Vous devriez avoir reçu votre certificat de salaire et vos relevés bancaires. Votre délai est la date sur la lettre de votre canton. Commencez ici${NB}:`,
    ],
  },
  de: {
    link: 'Jedes Jahr daran erinnern',
    pay: [
      'Säule 3a: diesen Monat einzahlen',
      'Was bis am 31. Dezember auf deinem 3a-Konto ist, senkt die Steuern dieses Jahres. Wie viel, siehst du hier:',
    ],
    file: [
      'Steuererklärung: Deine Unterlagen sind da',
      'Lohnausweis und Kontoauszüge solltest du jetzt haben. Deine Frist steht im Brief deines Kantons. Hier geht es los:',
    ],
  },
  it: {
    link: 'Ricordamelo ogni anno',
    pay: [
      'Pilastro 3a: versa questo mese',
      'Ciò che arriva sul tuo conto 3a entro il 31 dicembre riduce le imposte di quest’anno. Quanto? Guarda qui:',
    ],
    file: [
      'Dichiarazione d’imposta: i tuoi documenti ci sono',
      'Ormai dovresti avere il certificato di salario e gli estratti conto. Il tuo termine è la data sulla lettera del Cantone. Inizia qui:',
    ],
  },
  es: {
    link: 'Recordármelo cada año',
    pay: [
      'Pilar 3a: aporta este mes',
      'Lo que llegue a tu cuenta 3a hasta el 31 de diciembre baja los impuestos de este año. Mira cuánto:',
    ],
    file: [
      'Declaración de impuestos: ya tienes los papeles',
      'Ya deberías tener tu certificado de salario y los extractos del banco. Tu plazo es la fecha de la carta de tu cantón. Empieza aquí:',
    ],
  },
  pt: {
    link: 'Lembrar-me todos os anos',
    pay: [
      'Pilar 3a: contribui este mês',
      'O que chegar à tua conta 3a até 31 de dezembro baixa os impostos deste ano. Vê quanto:',
    ],
    file: [
      'Declaração de impostos: já tens os papéis',
      'Já deves ter o certificado de salário e os extratos do banco. O teu prazo é a data na carta do teu cantão. Começa aqui:',
    ],
  },
};

export const calendarPath = (langPath: string): string => `${langPath}taxpresso.ics`;

/** Text in a calendar file: commas, semicolons and backslashes are escaped (RFC 5545, 3.3.11). */
const ics = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

/** No line is longer than 75 bytes: the rest goes on the next, after a space (3.1). */
function fold(line: string): string {
  const out: string[] = [];
  let now = '';
  let bytes = 0;
  for (const c of line) {
    const n = new TextEncoder().encode(c).length;
    if (bytes + n > 75) {
      out.push(now);
      now = ' ';
      bytes = 1;
    }
    now += c;
    bytes += n;
  }
  return [...out, now].join('\r\n');
}

/** The reminders' first days. The file is the same at every build: DTSTAMP is when it was written. */
const FIRST = { file: '20270201', pay: '20271201' } as const;

export function calendar(lang: Lang): string {
  const t = CALENDAR[lang];
  const home = `${BASE_URL}${LANGS.find((l) => l.lang === lang)!.path}`;
  const event = (id: keyof typeof FIRST, [title, text]: [string, string], url: string) => [
    'BEGIN:VEVENT',
    `UID:${id}-every-year@taxpresso.ch`,
    'DTSTAMP:20261226T080000Z',
    `DTSTART;VALUE=DATE:${FIRST[id]}`,
    'RRULE:FREQ=YEARLY',
    `SUMMARY:${ics(title)}`,
    `DESCRIPTION:${ics(`${text} ${url}`)}`,
    `URL:${url}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${ics(title)}`,
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT',
  ];
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Taxpresso//Reminders//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...event('file', t.file, home),
    ...event('pay', t.pay, THREE_A_SHORT),
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
