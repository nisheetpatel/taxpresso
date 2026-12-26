// The receipt on File, once the return is ready (Receipt.tsx): the dashboard's words and those on
// the picture. No figure of the return is ever on it.
import type { Language } from './i18n';

const NB = '\u00a0';

export const messages = {
  en: {
    title: 'Your receipt',
    lead: 'It shows nothing of what you earn or pay, so you can send it to anyone.',
    year: 'Tax year {year}',
    return: '1 tax return',
    ready: 'ready',
    almost: 'almost ready',
    document: '1 document',
    documents: '{n} documents',
    checked: 'checked',
    fee: 'Fee',
    thanks: 'Taxes done. Enjoy your coffee.',
    waiting: 'Your part is done. Enjoy your coffee.',
    copy: 'Copy the picture',
    save: 'Save the picture',
    copied: 'Copied: paste it in a message.',
    failed: 'That didn’t work here. A screenshot does.',
    file: 'Taxpresso receipt {year}',
  },
  fr: {
    title: 'Votre ticket',
    lead: `Il ne dit rien de ce que vous gagnez ou payez${NB}: vous pouvez l’envoyer à qui vous voulez.`,
    year: 'Année fiscale {year}',
    return: '1 déclaration',
    ready: 'prête',
    almost: 'presque prête',
    document: '1 document',
    documents: '{n} documents',
    checked: 'vérifiés',
    fee: 'Honoraires',
    thanks: 'Impôts faits. Bon café.',
    waiting: 'Votre part est faite. Bon café.',
    copy: 'Copier l’image',
    save: 'Enregistrer l’image',
    copied: `Copiée${NB}: collez-la dans un message.`,
    failed: 'Cela n’a pas marché ici. Une capture d’écran suffit.',
    file: 'Ticket Taxpresso {year}',
  },
  de: {
    title: 'Dein Kassenzettel',
    lead: 'Er verrät nichts darüber, was du verdienst oder zahlst: Du kannst ihn allen schicken.',
    year: 'Steuerjahr {year}',
    return: '1 Steuererklärung',
    ready: 'bereit',
    almost: 'fast bereit',
    document: '1 Dokument',
    documents: '{n} Dokumente',
    checked: 'geprüft',
    fee: 'Honorar',
    thanks: 'Steuern gemacht. Geniess deinen Kaffee.',
    waiting: 'Dein Teil ist gemacht. Geniess deinen Kaffee.',
    copy: 'Bild kopieren',
    save: 'Bild speichern',
    copied: 'Kopiert: Füg es in eine Nachricht ein.',
    failed: 'Das ging hier nicht. Ein Screenshot tut es auch.',
    file: 'Taxpresso Kassenzettel {year}',
  },
  it: {
    title: 'Il tuo scontrino',
    lead: 'Non dice niente di quanto guadagni o paghi: puoi mandarlo a chi vuoi.',
    year: 'Anno fiscale {year}',
    return: '1 dichiarazione',
    ready: 'pronta',
    almost: 'quasi pronta',
    document: '1 documento',
    documents: '{n} documenti',
    checked: 'controllati',
    fee: 'Onorario',
    thanks: 'Tasse fatte. Goditi il caffè.',
    waiting: 'La tua parte è fatta. Goditi il caffè.',
    copy: 'Copia l’immagine',
    save: 'Salva l’immagine',
    copied: 'Copiata: incollala in un messaggio.',
    failed: 'Qui non ha funzionato. Basta uno screenshot.',
    file: 'Scontrino Taxpresso {year}',
  },
} as const;

export type ReceiptKey = keyof (typeof messages)['en'];

export function tr(
  lang: Language,
  key: ReceiptKey,
  vars: Record<string, string | number> = {},
): string {
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}
