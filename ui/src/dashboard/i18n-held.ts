// UI strings for a saving that can't be offered as it is, and why: tax at source, where only TOU
// makes a payment count and TOU can cost more than it saves (extension/src/planning.ts, touNet);
// and for a tax that is a ceiling, because a deduction isn't in it yet (extension/src/estimate.ts).
// Second person, plain words (German: the informal "du"), official terms next to their gloss.
import type { Language } from './i18n';

const NB = '\u00a0';

const messages = {
  en: {
    left: 'You have left Switzerland: this year’s return stops at the day you left, so there is nothing left to pay in for it. What you paid in before is in your return.',
    atMost: 'at most',
    atMostTotal: 'At most',
    without: 'Not in these figures, because Taxpresso doesn’t support it yet:',
    touCostsMore:
      'You’re taxed at source: a payment lowers your tax only with ordinary taxation afterwards (TOU, taxation ordinaire ultérieure). By this estimate, TOU would cost you about {cost} more than the tax already withheld, even with everything paid in. So there is no saving to show.',
    touEatsIt:
      'You’re taxed at source: a payment lowers your tax only with ordinary taxation afterwards (TOU, taxation ordinaire ultérieure). By this estimate, TOU would cost you as much as a payment saves. So there is no saving to show.',
    touNet:
      'You’re taxed at source: a payment lowers your tax only with ordinary taxation afterwards (TOU, taxation ordinaire ultérieure). On its own, TOU would cost you about {cost} more than the tax already withheld. With everything paid in, you’d end up paying about {net} less.',
  },
  fr: {
    left: `Vous avez quitté la Suisse${NB}: la déclaration de cette année s’arrête au jour de votre départ, il n’y a donc plus rien à verser pour elle. Ce que vous avez versé avant figure dans votre déclaration.`,
    atMost: 'au plus',
    atMostTotal: 'Au plus',
    without: `Pas compté dans ces montants, car Taxpresso ne le prend pas encore en charge${NB}:`,
    touCostsMore: `Vous êtes imposé à la source${NB}: un versement ne diminue votre impôt qu’avec une taxation ordinaire ultérieure (TOU). Selon cette estimation, la TOU vous coûterait environ {cost} de plus que l’impôt déjà retenu, même en versant tout. Il n’y a donc pas d’économie à montrer.`,
    touEatsIt: `Vous êtes imposé à la source${NB}: un versement ne diminue votre impôt qu’avec une taxation ordinaire ultérieure (TOU). Selon cette estimation, la TOU vous coûterait autant qu’un versement vous fait économiser. Il n’y a donc pas d’économie à montrer.`,
    touNet: `Vous êtes imposé à la source${NB}: un versement ne diminue votre impôt qu’avec une taxation ordinaire ultérieure (TOU). À elle seule, la TOU vous coûterait environ {cost} de plus que l’impôt déjà retenu. En versant tout, vous paieriez au final environ {net} de moins.`,
  },
  de: {
    left: 'Du hast die Schweiz verlassen: Die Steuererklärung für dieses Jahr endet am Tag deines Wegzugs, darum gibt es dafür nichts mehr einzuzahlen. Was du vorher eingezahlt hast, steht in deiner Steuererklärung.',
    atMost: 'höchstens',
    atMostTotal: 'Höchstens',
    without: 'In diesen Beträgen nicht enthalten, weil Taxpresso es noch nicht unterstützt:',
    touCostsMore:
      'Du bist quellenbesteuert: Eine Einzahlung senkt deine Steuern nur mit einer nachträglichen ordentlichen Veranlagung (TOU, taxation ordinaire ultérieure). Nach dieser Schätzung würde dich die TOU etwa {cost} mehr kosten als die schon abgezogene Steuer, auch wenn du alles einzahlst. Darum wird keine Ersparnis angezeigt.',
    touEatsIt:
      'Du bist quellenbesteuert: Eine Einzahlung senkt deine Steuern nur mit einer nachträglichen ordentlichen Veranlagung (TOU, taxation ordinaire ultérieure). Nach dieser Schätzung würde dich die TOU so viel kosten, wie eine Einzahlung spart. Darum wird keine Ersparnis angezeigt.',
    touNet:
      'Du bist quellenbesteuert: Eine Einzahlung senkt deine Steuern nur mit einer nachträglichen ordentlichen Veranlagung (TOU, taxation ordinaire ultérieure). Für sich allein würde dich die TOU etwa {cost} mehr kosten als die schon abgezogene Steuer. Wenn du alles einzahlst, zahlst du am Ende etwa {net} weniger.',
  },
  it: {
    left: 'Hai lasciato la Svizzera: la dichiarazione di quest’anno si ferma al giorno della partenza, quindi non c’è più niente da versare per quest’anno. Quello che hai versato prima è nella tua dichiarazione.',
    atMost: 'al massimo',
    atMostTotal: 'Al massimo',
    without: 'Non incluso in questi importi, perché Taxpresso non lo supporta ancora:',
    touCostsMore:
      'Paghi l’imposta alla fonte: un versamento riduce le tue imposte solo con una tassazione ordinaria ulteriore (TOU, taxation ordinaire ultérieure). Secondo questa stima, la TOU ti costerebbe circa {cost} in più dell’imposta già trattenuta, anche versando tutto. Quindi non c’è un risparmio da mostrare.',
    touEatsIt:
      'Paghi l’imposta alla fonte: un versamento riduce le tue imposte solo con una tassazione ordinaria ulteriore (TOU, taxation ordinaire ultérieure). Secondo questa stima, la TOU ti costerebbe quanto un versamento fa risparmiare. Quindi non c’è un risparmio da mostrare.',
    touNet:
      'Paghi l’imposta alla fonte: un versamento riduce le tue imposte solo con una tassazione ordinaria ulteriore (TOU, taxation ordinaire ultérieure). Da sola, la TOU ti costerebbe circa {cost} in più dell’imposta già trattenuta. Versando tutto, alla fine pagheresti circa {net} in meno.',
  },
} as const;

export type HeldMessageKey = keyof (typeof messages)['en'];

export function th(lang: Language, key: HeldMessageKey, vars: Record<string, string> = {}): string {
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => vars[name] ?? '');
}
