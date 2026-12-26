// UI strings for the ordinary assessment after tax at source in the cantons other than Geneva
// (nachträgliche ordentliche Veranlagung, NOV; taxation ordinaire ultérieure, TOU; tassazione
// ordinaria ulteriore, TOU). The same keys as Geneva's texts in ./i18n-planning.ts, ./i18n-journey.ts,
// ./i18n-pages.ts and ./i18n-held.ts, which stay Geneva's: its form, its tax office, its name. Here
// {short} is the canton's own short name and {gloss} the short name with the official one. The
// cases and the way to ask come from the extension (source-tax-law.ts), in the canton's words.
// Second person, plain words (German: the informal "du").
import type { Language } from './i18n';
import type { AssessmentName } from './types-planning';

const NB = '\u00a0';

export const messages = {
  en: {
    onlyWithTou:
      'You’re taxed at source: this lowers your tax only with an ordinary assessment afterwards ({gloss}).',
    touOfficial: '{official}',
    touTariffLabel: 'Or your tariff from a payslip',
    touNoTable:
      'Taxpresso has no tariff table for {place} yet, so it can’t estimate the tax taken at source. Your salary certificate shows it (box 12).',
    touMixed:
      'Only one of you is taxed at source: the other isn’t, and has income of their own. Taxpresso can’t compare for you: ask the tax office.',
    touCompulsoryYes: 'The {short} is compulsory for you, by {date}.',
    touCompulsoryCheck:
      'The {short} may be compulsory for you: {place} publishes no amount. Ask the tax office before deciding.',
    touCompulsoryUnknown: 'Two questions decide whether the {short} is compulsory for you:',
    touUnderstand: 'I understand: once sent, a request for the {short} can’t be withdrawn.',
    touRequest: 'Yes, I’ll ask for the {short}',
    touChosenRequest: 'Your choice: ask for the {short} ({date}).',
    touChosenDecline:
      'Your choice: no {short} this year ({date}). The tax taken at source stays final.',
    touNextRequest: 'Next, by {date}: {how} Taxpresso doesn’t send it for you.',
    touNextCompulsory: 'By {date}: {how}',
    touAnswerFirst:
      'Answer these questions first: they decide whether the {short} is compulsory for you, or your choice.',
    touIncomeNotCounted:
      'A pension is part of your income, and this comparison doesn’t count pensions yet. The tax office can tell you which is better.',
    'assume.income_tax_only':
      'The ordinary tax here is income tax only (cantonal, communal and federal). With an ordinary assessment, wealth tax is due as well if your wealth is above the canton’s allowance.',
    'assume.same_pay_each_month':
      'This canton takes the tax month by month, and the estimate assumes the same pay each month. A 13th salary or a bonus paid at once is taxed at a higher rate that month, so the tax taken is likely higher than shown.',
    'assume.church_tax_left_out':
      'The tax taken at source can include church tax, and the ordinary tax here doesn’t. If you pay church tax, your real ordinary tax is higher: with the {short} you’d get back less, or pay more, than shown.',
    'assume.ordinary_may_be_lower':
      'The ordinary tax counts only flat deductions and average health premiums for now: not family deductions or childcare. Your real ordinary tax is likely lower, so the {short} may be better than shown.',
    touCostsMore:
      'You’re taxed at source: a payment lowers your tax only with an ordinary assessment afterwards ({gloss}). By this estimate, it would cost you about {cost} more than the tax already withheld, even with everything paid in. So there is no saving to show.',
    touEatsIt:
      'You’re taxed at source: a payment lowers your tax only with an ordinary assessment afterwards ({gloss}). By this estimate, it would cost you as much as a payment saves. So there is no saving to show.',
    touNet:
      'You’re taxed at source: a payment lowers your tax only with an ordinary assessment afterwards ({gloss}). On its own, it would cost you about {cost} more than the tax already withheld. With everything paid in, you’d end up paying about {net} less.',
    'fact.tou_already.p1':
      'You’re taxed at source and already assessed ordinarily every year ({gloss}): you file an ordinary tax return. Nothing to decide.',
    'fact.tou_already.p2':
      'Your spouse or partner is taxed at source and already assessed ordinarily every year ({gloss}): you file an ordinary tax return. Nothing to decide.',
    'fact.tou_already.both':
      'You’re both taxed at source and already assessed ordinarily every year ({gloss}): you file an ordinary tax return. Nothing to decide.',
    'fact.tou_compulsory':
      'An ordinary assessment after the tax at source ({gloss}) is compulsory for you: you file an ordinary tax return. The tax office must know by {date}.',
    'fact.tou_chosen_request':
      'You chose to ask for the {short}: your request must reach the tax office by {date}. Taxpresso doesn’t send it for you.',
    'fact.tou_chosen_decline':
      'You chose no {short} this year: the tax taken at source stays final.',
    'fact.tou_passed':
      'The deadline to ask for the {short} ({date}) has passed: the tax taken at source stays final.',
    'fact.tou_mixed':
      'Only one of you is taxed at source. Taxpresso can’t compare the {short} for you: ask the tax office.',
    'tax.withheldFinal':
      'Without an ordinary assessment ({gloss}), the tax withheld at source is your tax for {year}: {amount}. The figure above is what the {short} would give.',
    'tax.roughGross':
      'It’s likely better than this: the tax above counts your rough gross salary, without social and pension fund contributions. Your salary certificate settles it.',
    'tax.churchLeftOut':
      'If you pay church tax, you’ll have that much more to pay: the tax taken at source can include it, and the tax above doesn’t.',
    'tax.withheldOpen':
      'Whether you get some back or owe more depends on an ordinary assessment ({gloss}): see Pay less.',
  },
  fr: {
    onlyWithTou: `Vous êtes imposé à la source${NB}: cela ne diminue votre impôt qu’avec une taxation ordinaire ultérieure ({gloss}).`,
    touOfficial: '{official}',
    touTariffLabel: 'Ou votre barème, sur une fiche de salaire',
    touNoTable:
      'Taxpresso n’a pas encore le barème chiffré de ce canton ({place}) et ne peut donc pas estimer l’impôt retenu à la source. Votre certificat de salaire l’indique (chiffre 12).',
    touMixed: `Un seul de vous deux est imposé à la source${NB}: l’autre ne l’est pas et a ses propres revenus. Taxpresso ne peut pas comparer pour vous${NB}: demandez à l’administration fiscale.`,
    touCompulsoryYes: 'La {short} est obligatoire pour vous, d’ici au {date}.',
    touCompulsoryCheck: `La {short} est peut-être obligatoire pour vous${NB}: le canton ({place}) ne publie pas de montant. Demandez à l’administration fiscale avant de décider.`,
    touCompulsoryUnknown: `Deux questions décident si la {short} est obligatoire pour vous${NB}:`,
    touUnderstand: `J’ai compris${NB}: une fois envoyée, une demande de {short} ne peut plus être retirée.`,
    touRequest: 'Oui, je demanderai la {short}',
    touChosenRequest: `Votre choix${NB}: demander la {short} ({date}).`,
    touChosenDecline: `Votre choix${NB}: pas de {short} cette année ({date}). L’impôt retenu à la source reste définitif.`,
    touNextRequest: `Ensuite, d’ici au {date}${NB}: {how} Taxpresso ne l’envoie pas à votre place.`,
    touNextCompulsory: `D’ici au {date}${NB}: {how}`,
    touAnswerFirst: `Répondez d’abord à ces questions${NB}: elles décident si la {short} est obligatoire pour vous ou à votre choix.`,
    touIncomeNotCounted:
      'Une rente fait partie de vos revenus, et cette comparaison ne compte pas encore les rentes. L’administration fiscale peut vous dire ce qui est le plus avantageux.',
    'assume.income_tax_only':
      'L’impôt ordinaire est ici l’impôt sur le revenu seul (cantonal, communal et fédéral). Avec une taxation ordinaire, l’impôt sur la fortune est dû aussi si votre fortune dépasse la franchise du canton.',
    'assume.same_pay_each_month':
      'Ce canton prélève l’impôt mois par mois, et l’estimation suppose le même salaire chaque mois. Un 13e salaire ou un bonus versé en une fois est imposé à un taux plus élevé ce mois-là, donc l’impôt retenu est sans doute plus élevé qu’affiché.',
    'assume.church_tax_left_out': `L’impôt retenu à la source peut contenir l’impôt ecclésiastique, et l’impôt ordinaire affiché ici ne le contient pas. Si vous payez l’impôt ecclésiastique, votre impôt ordinaire réel est plus élevé${NB}: avec la {short}, vous récupéreriez moins, ou paieriez plus, qu’affiché.`,
    'assume.ordinary_may_be_lower': `L’impôt ordinaire ne compte pour l’instant que les déductions forfaitaires et des primes d’assurance-maladie moyennes${NB}: ni les déductions pour charges de famille, ni les frais de garde. Votre impôt ordinaire réel est sans doute plus bas, donc la {short} peut être plus avantageuse qu’affiché.`,
    touCostsMore: `Vous êtes imposé à la source${NB}: un versement ne diminue votre impôt qu’avec une taxation ordinaire ultérieure ({gloss}). Selon cette estimation, elle vous coûterait environ {cost} de plus que l’impôt déjà retenu, même en versant tout. Il n’y a donc pas d’économie à montrer.`,
    touEatsIt: `Vous êtes imposé à la source${NB}: un versement ne diminue votre impôt qu’avec une taxation ordinaire ultérieure ({gloss}). Selon cette estimation, elle vous coûterait autant qu’un versement vous fait économiser. Il n’y a donc pas d’économie à montrer.`,
    touNet: `Vous êtes imposé à la source${NB}: un versement ne diminue votre impôt qu’avec une taxation ordinaire ultérieure ({gloss}). À elle seule, elle vous coûterait environ {cost} de plus que l’impôt déjà retenu. En versant tout, vous paieriez au final environ {net} de moins.`,
    'fact.tou_already.p1': `Vous êtes imposé à la source et déjà taxé de façon ordinaire chaque année ({gloss})${NB}: vous remplissez une déclaration ordinaire. Rien à décider.`,
    'fact.tou_already.p2': `Votre conjoint ou partenaire est imposé à la source et déjà taxé de façon ordinaire chaque année ({gloss})${NB}: vous remplissez une déclaration ordinaire. Rien à décider.`,
    'fact.tou_already.both': `Vous êtes tous les deux imposés à la source et déjà taxés de façon ordinaire chaque année ({gloss})${NB}: vous remplissez une déclaration ordinaire. Rien à décider.`,
    'fact.tou_compulsory': `Une taxation ordinaire après l’impôt à la source ({gloss}) est obligatoire pour vous${NB}: vous remplissez une déclaration ordinaire. L’administration fiscale doit le savoir d’ici au {date}.`,
    'fact.tou_chosen_request': `Vous avez choisi de demander la {short}${NB}: votre demande doit arriver à l’administration fiscale d’ici au {date}. Taxpresso ne l’envoie pas pour vous.`,
    'fact.tou_chosen_decline': `Vous avez choisi de ne pas demander la {short} cette année${NB}: l’impôt retenu à la source reste définitif.`,
    'fact.tou_passed': `Le délai pour demander la {short} ({date}) est passé${NB}: l’impôt retenu à la source reste définitif.`,
    'fact.tou_mixed': `Un seul de vous deux est imposé à la source. Taxpresso ne peut pas comparer la {short} pour vous${NB}: demandez à l’administration fiscale.`,
    'tax.withheldFinal': `Sans taxation ordinaire ultérieure ({gloss}), l’impôt retenu à la source est votre impôt {year}${NB}: {amount}. Le montant ci-dessus est ce que donnerait la {short}.`,
    'tax.roughGross': `Ce sera sans doute mieux${NB}: l’impôt ci-dessus part de votre salaire brut approximatif, sans les cotisations sociales et de caisse de pension. Votre certificat de salaire donnera le bon chiffre.`,
    'tax.churchLeftOut': `Si vous payez l’impôt ecclésiastique, il s’ajoute à ce que vous devez${NB}: l’impôt retenu à la source peut le contenir, et l’impôt ci-dessus ne le compte pas.`,
    'tax.withheldOpen': `Récupérer une partie ou payer plus dépend d’une taxation ordinaire ultérieure ({gloss})${NB}: voir Payer moins.`,
  },
  de: {
    onlyWithTou:
      'Du bist quellenbesteuert: Das senkt deine Steuern nur mit einer nachträglichen ordentlichen Veranlagung ({gloss}).',
    touOfficial: '{official}',
    touTariffLabel: 'Oder dein Tarif auf einer Lohnabrechnung',
    touNoTable:
      'Taxpresso hat für diesen Kanton ({place}) noch keine Tariftabelle und kann die Quellensteuer darum nicht schätzen. Dein Lohnausweis zeigt sie (Ziffer 12).',
    touMixed:
      'Nur eine Person von euch wird an der Quelle besteuert: Die andere nicht, und sie hat ein eigenes Einkommen. Taxpresso kann das für euch nicht vergleichen: Frag das Steueramt.',
    touCompulsoryYes: 'Die {short} ist für dich obligatorisch, bis {date}.',
    touCompulsoryCheck:
      'Die {short} ist für dich vielleicht obligatorisch: Der Kanton ({place}) veröffentlicht keinen Betrag. Frag das Steueramt, bevor du entscheidest.',
    touCompulsoryUnknown: 'Zwei Fragen entscheiden, ob die {short} für dich obligatorisch ist:',
    touUnderstand:
      'Ich habe verstanden: Ein Antrag auf die {short} kann nicht mehr zurückgezogen werden.',
    touRequest: 'Ja, ich beantrage die {short}',
    touChosenRequest: 'Deine Wahl: die {short} beantragen ({date}).',
    touChosenDecline:
      'Deine Wahl: dieses Jahr keine {short} ({date}). Die Quellensteuer bleibt endgültig.',
    touNextRequest: 'Als Nächstes, bis {date}: {how} Taxpresso schickt den Antrag nicht für dich.',
    touNextCompulsory: 'Bis {date}: {how}',
    touAnswerFirst:
      'Beantworte zuerst diese Fragen: Sie entscheiden, ob die {short} für dich obligatorisch oder deine Wahl ist.',
    touIncomeNotCounted:
      'Zu deinem Einkommen gehört eine Rente, und dieser Vergleich zählt Renten noch nicht mit. Das Steueramt kann dir sagen, was besser ist.',
    'assume.income_tax_only':
      'Die ordentliche Steuer ist hier nur die Einkommenssteuer (Kanton, Gemeinde und Bund). Mit einer ordentlichen Veranlagung kommt die Vermögenssteuer dazu, wenn dein Vermögen über dem Freibetrag des Kantons liegt.',
    'assume.same_pay_each_month':
      'Dieser Kanton zieht die Steuer Monat für Monat ab, und die Schätzung nimmt jeden Monat den gleichen Lohn an. Ein 13. Monatslohn oder ein Bonus auf einmal wird in diesem Monat zu einem höheren Satz besteuert. Darum wird wohl mehr abgezogen als angezeigt.',
    'assume.church_tax_left_out':
      'Die Quellensteuer kann Kirchensteuer enthalten, die ordentliche Steuer hier nicht. Wenn du Kirchensteuer zahlst, ist deine wirkliche ordentliche Steuer höher: Mit der {short} bekommst du weniger zurück, oder zahlst mehr, als angezeigt.',
    'assume.ordinary_may_be_lower':
      'Die ordentliche Steuer rechnet vorerst nur mit Pauschalabzügen und durchschnittlichen Krankenkassenprämien: ohne Familienabzüge und Kinderbetreuung. Deine wirkliche ordentliche Steuer ist wohl tiefer, die {short} also vielleicht besser als angezeigt.',
    touCostsMore:
      'Du bist quellenbesteuert: Eine Einzahlung senkt deine Steuern nur mit einer nachträglichen ordentlichen Veranlagung ({gloss}). Nach dieser Schätzung würde sie dich etwa {cost} mehr kosten als die schon abgezogene Steuer, auch wenn du alles einzahlst. Darum wird keine Ersparnis angezeigt.',
    touEatsIt:
      'Du bist quellenbesteuert: Eine Einzahlung senkt deine Steuern nur mit einer nachträglichen ordentlichen Veranlagung ({gloss}). Nach dieser Schätzung würde sie dich so viel kosten, wie eine Einzahlung spart. Darum wird keine Ersparnis angezeigt.',
    touNet:
      'Du bist quellenbesteuert: Eine Einzahlung senkt deine Steuern nur mit einer nachträglichen ordentlichen Veranlagung ({gloss}). Für sich allein würde sie dich etwa {cost} mehr kosten als die schon abgezogene Steuer. Wenn du alles einzahlst, zahlst du am Ende etwa {net} weniger.',
    'fact.tou_already.p1':
      'Du wirst an der Quelle besteuert und schon jedes Jahr ordentlich veranlagt ({gloss}): Du füllst eine ordentliche Steuererklärung aus. Nichts zu entscheiden.',
    'fact.tou_already.p2':
      'Dein Partner oder deine Partnerin wird an der Quelle besteuert und schon jedes Jahr ordentlich veranlagt ({gloss}): Ihr füllt eine ordentliche Steuererklärung aus. Nichts zu entscheiden.',
    'fact.tou_already.both':
      'Ihr werdet beide an der Quelle besteuert und schon jedes Jahr ordentlich veranlagt ({gloss}): Ihr füllt eine ordentliche Steuererklärung aus. Nichts zu entscheiden.',
    'fact.tou_compulsory':
      'Eine ordentliche Veranlagung nach der Quellensteuer ({gloss}) ist für dich obligatorisch: Du füllst eine ordentliche Steuererklärung aus. Das Steueramt muss es bis {date} wissen.',
    'fact.tou_chosen_request':
      'Du hast gewählt, die {short} zu beantragen: Dein Antrag muss bis {date} beim Steueramt sein. Taxpresso schickt ihn nicht für dich.',
    'fact.tou_chosen_decline':
      'Du hast gewählt, dieses Jahr keine {short} zu beantragen: Die Quellensteuer bleibt endgültig.',
    'fact.tou_passed':
      'Die Frist für die {short} ({date}) ist vorbei: Die Quellensteuer bleibt endgültig.',
    'fact.tou_mixed':
      'Nur eine Person von euch wird an der Quelle besteuert. Taxpresso kann die {short} für euch nicht vergleichen: Frag das Steueramt.',
    'tax.withheldFinal':
      'Ohne nachträgliche ordentliche Veranlagung ({gloss}) ist die Quellensteuer deine Steuer für {year}: {amount}. Der Betrag oben ist, was die {short} ergäbe.',
    'tax.roughGross':
      'Es wird wohl besser: Die Steuer oben rechnet mit deinem ungefähren Bruttolohn, ohne Sozial- und Pensionskassenbeiträge. Dein Lohnausweis gibt die genaue Zahl.',
    'tax.churchLeftOut':
      'Wenn du Kirchensteuer zahlst, kommt sie noch dazu: Die Quellensteuer kann sie enthalten, die Steuer oben nicht.',
    'tax.withheldOpen':
      'Ob du etwas zurückbekommst oder mehr zahlst, hängt von einer nachträglichen ordentlichen Veranlagung ({gloss}) ab: siehe Weniger zahlen.',
  },
  it: {
    onlyWithTou:
      'Paghi l’imposta alla fonte: questo riduce le tue imposte solo con una tassazione ordinaria ulteriore ({gloss}).',
    touOfficial: '{official}',
    touTariffLabel: 'Oppure la tua tariffa, su una busta paga',
    touNoTable:
      'Taxpresso non ha ancora la tabella delle aliquote di questo Cantone ({place}) e quindi non può stimare l’imposta trattenuta alla fonte. Il tuo certificato di salario la indica (cifra 12).',
    touMixed:
      'Solo uno di voi paga l’imposta alla fonte: l’altro no, e ha redditi propri. Taxpresso non può fare il confronto per voi: chiedi all’ufficio di tassazione.',
    touCompulsoryYes: 'La {short} è obbligatoria per te, entro il {date}.',
    touCompulsoryCheck:
      'La {short} è forse obbligatoria per te: il Cantone ({place}) non pubblica un importo. Chiedi all’ufficio di tassazione prima di decidere.',
    touCompulsoryUnknown: 'Due domande decidono se la {short} è obbligatoria per te:',
    touUnderstand:
      'Ho capito: una volta inviata, una richiesta di {short} non si può più ritirare.',
    touRequest: 'Sì, chiederò la {short}',
    touChosenRequest: 'La tua scelta: chiedere la {short} ({date}).',
    touChosenDecline:
      'La tua scelta: niente {short} quest’anno ({date}). L’imposta trattenuta alla fonte resta definitiva.',
    touNextRequest: 'Poi, entro il {date}: {how} Taxpresso non la invia al posto tuo.',
    touNextCompulsory: 'Entro il {date}: {how}',
    touAnswerFirst:
      'Rispondi prima a queste domande: decidono se la {short} è obbligatoria per te o una tua scelta.',
    touIncomeNotCounted:
      'Una rendita fa parte dei tuoi redditi, e questo confronto non conta ancora le rendite. L’ufficio di tassazione può dirti che cosa conviene.',
    'assume.income_tax_only':
      'L’imposta ordinaria qui è solo l’imposta sul reddito (cantonale, comunale e federale). Con una tassazione ordinaria è dovuta anche l’imposta sulla sostanza, se la tua sostanza supera la quota esente del Cantone.',
    'assume.same_pay_each_month':
      'Questo Cantone trattiene l’imposta mese per mese, e la stima suppone lo stesso salario ogni mese. Una tredicesima o un bonus versato in una volta è tassato a un’aliquota più alta in quel mese, quindi l’imposta trattenuta è probabilmente più alta di quanto mostrato.',
    'assume.church_tax_left_out':
      'L’imposta alla fonte può contenere l’imposta di culto, l’imposta ordinaria qui no. Se paghi l’imposta di culto, la tua vera imposta ordinaria è più alta: con la {short} riavresti meno, o pagheresti di più, di quanto mostrato.',
    'assume.ordinary_may_be_lower':
      'L’imposta ordinaria per ora conta solo le deduzioni forfettarie e premi medi della cassa malati: non le deduzioni per la famiglia o la custodia dei figli. La tua vera imposta ordinaria è probabilmente più bassa, quindi la {short} può convenire più di quanto mostrato.',
    touCostsMore:
      'Paghi l’imposta alla fonte: un versamento riduce le tue imposte solo con una tassazione ordinaria ulteriore ({gloss}). Secondo questa stima, ti costerebbe circa {cost} in più dell’imposta già trattenuta, anche versando tutto. Quindi non c’è un risparmio da mostrare.',
    touEatsIt:
      'Paghi l’imposta alla fonte: un versamento riduce le tue imposte solo con una tassazione ordinaria ulteriore ({gloss}). Secondo questa stima, ti costerebbe quanto un versamento fa risparmiare. Quindi non c’è un risparmio da mostrare.',
    touNet:
      'Paghi l’imposta alla fonte: un versamento riduce le tue imposte solo con una tassazione ordinaria ulteriore ({gloss}). Da sola, ti costerebbe circa {cost} in più dell’imposta già trattenuta. Versando tutto, alla fine pagheresti circa {net} in meno.',
    'fact.tou_already.p1':
      'Paghi l’imposta alla fonte e sei già tassato in via ordinaria ogni anno ({gloss}): compili una dichiarazione ordinaria. Niente da decidere.',
    'fact.tou_already.p2':
      'Il tuo coniuge o partner paga l’imposta alla fonte ed è già tassato in via ordinaria ogni anno ({gloss}): compilate una dichiarazione ordinaria. Niente da decidere.',
    'fact.tou_already.both':
      'Pagate entrambi l’imposta alla fonte e siete già tassati in via ordinaria ogni anno ({gloss}): compilate una dichiarazione ordinaria. Niente da decidere.',
    'fact.tou_compulsory':
      'Una tassazione ordinaria dopo l’imposta alla fonte ({gloss}) è obbligatoria per te: compili una dichiarazione ordinaria. L’ufficio di tassazione deve saperlo entro il {date}.',
    'fact.tou_chosen_request':
      'Hai scelto di chiedere la {short}: la tua richiesta deve arrivare all’ufficio di tassazione entro il {date}. Taxpresso non la invia per te.',
    'fact.tou_chosen_decline':
      'Hai scelto di non chiedere la {short} quest’anno: l’imposta trattenuta alla fonte resta definitiva.',
    'fact.tou_passed':
      'Il termine per chiedere la {short} ({date}) è passato: l’imposta trattenuta alla fonte resta definitiva.',
    'fact.tou_mixed':
      'Solo uno di voi paga l’imposta alla fonte. Taxpresso non può confrontare la {short} per voi: chiedi all’ufficio di tassazione.',
    'tax.withheldFinal':
      'Senza una tassazione ordinaria ulteriore ({gloss}), l’imposta trattenuta alla fonte è la tua imposta {year}: {amount}. L’importo sopra è quello che darebbe la {short}.',
    'tax.roughGross':
      'Probabilmente andrà meglio: l’imposta sopra parte dal tuo salario lordo approssimativo, senza i contributi sociali e della cassa pensioni. Il certificato di salario darà la cifra giusta.',
    'tax.churchLeftOut':
      'Se paghi l’imposta di culto, si aggiunge a quanto devi: l’imposta alla fonte può contenerla, l’imposta sopra no.',
    'tax.withheldOpen':
      'Se riavrai qualcosa o pagherai di più dipende da una tassazione ordinaria ulteriore ({gloss}): vedi Pagare meno.',
  },
} as const;

export type SourceTaxMessageKey = keyof (typeof messages)['en'];

/** The official name says the same as the sentence in this language: only the short one is added. */
const OWN: Partial<Record<Language, RegExp>> = {
  de: /^nachträgliche/i,
  fr: /^taxation ordinaire/i,
  it: /^tassazione ordinaria/i,
};

/** A text about the ordinary assessment, by the canton's own name for it. */
export function tst(
  lang: Language,
  key: SourceTaxMessageKey,
  name: AssessmentName,
  vars: Record<string, string | number> = {},
): string {
  const all: Record<string, string | number> = {
    short: name.short,
    official: `${name.name} (${name.short})`,
    gloss: OWN[lang]?.test(name.name) ? name.short : `${name.short}, ${name.name}`,
    ...vars,
  };
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, n: string) => String(all[n] ?? ''));
}

export const isSourceTaxKey = (key: string): key is SourceTaxMessageKey => key in messages.en;

/** A text of the extension's in the page's language; English where it lacks one. */
export const lawText = (
  text: { en: string; fr: string; de?: string; it?: string },
  lang: Language,
): string => text[lang] ?? text.en;
