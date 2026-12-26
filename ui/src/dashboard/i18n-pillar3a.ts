// UI strings for who may pay into pillar 3a, and with which limit (extension/src/pillar3a-right.ts).
// Second person, plain words (German: the informal "du").
import type { Language } from './i18n';

const NB = '\u00a0';

const messages = {
  en: {
    no_earned_income:
      'Pillar 3a is for years with a salary or a business of your own. You had neither this year, so there is nothing to pay in.',
    no_earned_income_of:
      '{who}: no salary or business this year, so nothing can be paid into pillar 3a.',
    benefits_unclear:
      'You had only benefits this year. Ask your tax office or your 3a provider whether you may pay in before you do.',
    benefits_unclear_of:
      '{who}: only benefits this year. Ask the tax office or the 3a provider first whether paying in is possible.',
    status_unclear:
      'Taxpresso has no official document that says whether you may pay into pillar 3a in your situation. Ask your 3a provider or your tax office before you do.',
    status_unclear_of:
      '{who}: no official document Taxpresso has says whether paying into pillar 3a is possible here. Ask the 3a provider or the tax office first.',
    fundAssumed:
      'Taxpresso assumes you have no pension fund: at your salary it isn’t compulsory. Change it below if your payslip shows a contribution.',
    fundAssumedOf:
      '{who}: no pension fund assumed, as it isn’t compulsory at that salary. Change it below if the payslip shows a contribution.',
    catchUpNotAllowed:
      'No catch-up this year: like the payment itself, for the reason given under pillar 3a.',
  },
  fr: {
    no_earned_income:
      'Le 3e pilier A suppose un salaire ou une activité indépendante dans l’année. Vous n’avez eu ni l’un ni l’autre cette année, il n’y a donc rien à verser.',
    no_earned_income_of: `{who}${NB}: ni salaire ni activité indépendante cette année, donc rien à verser au 3e pilier A.`,
    benefits_unclear:
      'Vous n’avez eu que des indemnités cette année. Avant de verser, demandez à l’administration fiscale ou à votre fondation 3a si vous y avez droit.',
    benefits_unclear_of: `{who}${NB}: seulement des indemnités cette année. Avant de verser, demandez à l’administration fiscale ou à la fondation 3a si c’est possible.`,
    status_unclear:
      'Taxpresso n’a pas de document officiel qui dise si vous pouvez verser au 3e pilier A dans votre situation. Demandez-le à votre fondation 3a ou à l’administration fiscale avant de verser.',
    status_unclear_of: `{who}${NB}: aucun document officiel dont dispose Taxpresso ne dit si un versement au 3e pilier A est possible ici. Demandez-le d’abord à la fondation 3a ou à l’administration fiscale.`,
    fundAssumed: `Taxpresso suppose que vous n’avez pas de caisse de pension${NB}: à votre salaire, elle n’est pas obligatoire. Changez-le ci-dessous si votre fiche de paie indique une cotisation.`,
    fundAssumedOf: `{who}${NB}: pas de caisse de pension supposée, car elle n’est pas obligatoire à ce salaire. Changez-le ci-dessous si la fiche de paie indique une cotisation.`,
    catchUpNotAllowed: `Pas de rachat cette année${NB}: comme pour le versement, voir la raison sous 3e pilier A.`,
  },
  de: {
    no_earned_income:
      'Für die Säule 3a brauchst du im Jahr einen Lohn oder ein eigenes Geschäft. Du hattest dieses Jahr keines von beidem, also gibt es nichts einzuzahlen.',
    no_earned_income_of:
      '{who}: dieses Jahr kein Lohn und kein eigenes Geschäft, also keine Einzahlung in die Säule 3a.',
    benefits_unclear:
      'Du hattest dieses Jahr nur Taggelder. Frag vor einer Einzahlung das Steueramt oder deine 3a-Stiftung, ob du einzahlen darfst.',
    benefits_unclear_of:
      '{who}: dieses Jahr nur Taggelder. Vor einer Einzahlung beim Steueramt oder bei der 3a-Stiftung nachfragen, ob sie möglich ist.',
    status_unclear:
      'Taxpresso hat kein offizielles Dokument, das sagt, ob du in deiner Situation in die Säule 3a einzahlen darfst. Frag vorher deine 3a-Stiftung oder das Steueramt.',
    status_unclear_of:
      '{who}: Kein offizielles Dokument, das Taxpresso hat, sagt, ob eine Einzahlung in die Säule 3a hier möglich ist. Vorher bei der 3a-Stiftung oder beim Steueramt nachfragen.',
    fundAssumed:
      'Taxpresso nimmt an, dass du keine Pensionskasse hast: Bei deinem Lohn ist sie nicht obligatorisch. Ändere es unten, wenn deine Lohnabrechnung einen Beitrag zeigt.',
    fundAssumedOf:
      '{who}: keine Pensionskasse angenommen, weil sie bei diesem Lohn nicht obligatorisch ist. Ändere es unten, wenn die Lohnabrechnung einen Beitrag zeigt.',
    catchUpNotAllowed:
      'Dieses Jahr kein Nachholen: wie bei der Einzahlung selbst, siehe den Grund bei der Säule 3a.',
  },
  it: {
    no_earned_income:
      'Per il pilastro 3a serve, nell’anno, un salario o un’attività indipendente. Quest’anno non hai avuto né l’uno né l’altra, quindi non c’è nulla da versare.',
    no_earned_income_of:
      '{who}: né salario né attività indipendente quest’anno, quindi nulla da versare nel pilastro 3a.',
    benefits_unclear:
      'Quest’anno hai avuto solo indennità. Prima di versare, chiedi all’ufficio di tassazione o alla tua fondazione 3a se puoi farlo.',
    benefits_unclear_of:
      '{who}: solo indennità quest’anno. Prima di versare, chiedere all’ufficio di tassazione o alla fondazione 3a se è possibile.',
    status_unclear:
      'Taxpresso non ha un documento ufficiale che dica se nella tua situazione puoi versare nel pilastro 3a. Prima di farlo, chiedi alla tua fondazione 3a o all’ufficio di tassazione.',
    status_unclear_of:
      '{who}: nessun documento ufficiale di cui dispone Taxpresso dice se qui è possibile versare nel pilastro 3a. Chiedere prima alla fondazione 3a o all’ufficio di tassazione.',
    fundAssumed:
      'Taxpresso suppone che tu non abbia una cassa pensione: con il tuo salario non è obbligatoria. Cambialo qui sotto se la tua busta paga indica un contributo.',
    fundAssumedOf:
      '{who}: nessuna cassa pensione supposta, perché con quel salario non è obbligatoria. Cambialo qui sotto se la busta paga indica un contributo.',
    catchUpNotAllowed:
      'Nessun riscatto quest’anno: come per il versamento, vedi il motivo sotto pilastro 3a.',
  },
} as const;

export type Pillar3aMessageKey = keyof (typeof messages)['en'];

export function t3a(lang: Language, key: Pillar3aMessageKey, vars: Record<string, string> = {}) {
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => vars[name] ?? '');
}
