// Plain-words texts the engine attaches to a result (SPEC.md section 11b: second person, plain
// words, the official term next to its gloss), so Claude can explain without stating rules from
// memory. "Wegleitung 2025" is lu-2025-guide-wegleitung; the 2026 guide has the same pages.
import type { Text } from './types.js';

const NB = ' ';

export const ESTIMATE_TEXT: Record<'input-estimate', Text> = {
  'input-estimate': {
    en: 'Some amounts are estimates for now, so the taxes that rest on them are estimates too.',
    fr: `Certains montants sont encore des estimations${NB}: les impôts qui en dépendent le sont aussi.`,
    de: 'Einige Beträge sind vorerst Schätzungen, darum sind es auch die Steuern, die darauf beruhen.',
    it: 'Alcuni importi sono per ora stime, quindi lo sono anche le imposte che ne dipendono.',
  },
};

export const NOTE = {
  // Rules applied whose detail the documents don't spell out (unverifiedRules).
  rounding: {
    en: 'Rounding: the documents Taxpresso has for Lucerne say that income under CHF 100 and wealth under CHF 1,000 are dropped (StG § 57 Abs. 3, § 60 Abs. 2), but not how the tax per unit times the units is rounded: the guide’s own examples round CHF 2,201.50 x 3.75 = 8,255.625 up to 8,255.65 and CHF 55.50 x 3.75 = 208.125 down to 208.10 (Wegleitung 2025, p. 58 and 60). Taxpresso rounds each tax to the centime, and the shares of the deductions (3 %, 5 %, 14 %, 20 %) to the franc, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: les documents dont dispose Taxpresso pour Lucerne disent que le revenu sous CHF 100 et la fortune sous CHF 1’000 sont laissés de côté (StG § 57 al. 3, § 60 al. 2), mais pas comment l’impôt par unité multiplié par les unités est arrondi${NB}: les exemples du guide arrondissent CHF 2’201.50 x 3,75 = 8’255.625 vers le haut à 8’255.65 et CHF 55.50 x 3,75 = 208.125 vers le bas à 208.10 (Wegleitung 2025, p. 58 et 60). Taxpresso arrondit chaque impôt au centime, et les parts des déductions (3${NB}%, 5${NB}%, 14${NB}%, 20${NB}%) au franc${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die Unterlagen, die Taxpresso für Luzern hat, sagen, dass Einkommen unter CHF 100 und Vermögen unter CHF 1,000 wegfallen (StG § 57 Abs. 3, § 60 Abs. 2), aber nicht, wie die Steuer je Einheit mal die Einheiten gerundet wird: Die Beispiele der Wegleitung selbst runden CHF 2,201.50 x 3.75 = 8,255.625 auf 8,255.65 auf und CHF 55.50 x 3.75 = 208.125 auf 208.10 ab (Wegleitung 2025, S. 58 und 60). Taxpresso rundet jede Steuer auf den Rappen und die Anteile der Abzüge (3 %, 5 %, 14 %, 20 %) auf den Franken, eine Rechnung kann also um einige Rappen abweichen.',
    it: 'Arrotondamento: i documenti che Taxpresso ha per Lucerna dicono che il reddito sotto CHF 100 e la sostanza sotto CHF 1,000 sono tralasciati (StG § 57 cpv. 3, § 60 cpv. 2), ma non come si arrotonda l’imposta per unità moltiplicata per le unità: gli esempi delle istruzioni arrotondano CHF 2,201.50 x 3.75 = 8,255.625 per eccesso a 8,255.65 e CHF 55.50 x 3.75 = 208.125 per difetto a 208.10 (Wegleitung 2025, p. 58 e 60). Taxpresso arrotonda ogni imposta al centesimo e le quote delle deduzioni (3 %, 5 %, 14 %, 20 %) al franco, quindi una fattura può differire di qualche centesimo.',
  },
  churchShares: {
    en: 'Church tax (Kirchensteuer): your family’s members belong to different churches, or not all to one. The law shares the church tax in proportion of each church’s members to all the family’s members (StG § 240 Abs. 2); Taxpresso counts you, your spouse and the children on your return, as the return asks each one’s confession, and applies each church’s units to its share. The documents give no worked example.',
    fr: `Impôt ecclésiastique (Kirchensteuer)${NB}: les membres de votre famille appartiennent à des Églises différentes, ou pas tous à une Église. La loi partage l’impôt en proportion des membres de chaque Église parmi tous les membres de la famille (StG § 240 al. 2)${NB}; Taxpresso compte vous, votre conjoint et les enfants de votre déclaration, dont la déclaration demande la confession, et applique les unités de chaque Église à sa part. Les documents ne donnent pas d’exemple chiffré.`,
    de: 'Kirchensteuer: Die Mitglieder deiner Familie gehören verschiedenen Kirchen an, oder nicht alle einer. Das Gesetz teilt die Kirchensteuer im Verhältnis der Mitglieder jeder Kirche zu allen Familienmitgliedern auf (StG § 240 Abs. 2); Taxpresso zählt dich, deinen Partner oder deine Partnerin und die Kinder auf deiner Steuererklärung, da die Steuererklärung nach der Konfession jeder Person fragt, und wendet die Einheiten jeder Kirche auf ihren Anteil an. Die Unterlagen geben kein Rechenbeispiel.',
    it: 'Imposta di culto (Kirchensteuer): i membri della tua famiglia appartengono a Chiese diverse, o non tutti a una. La legge ripartisce l’imposta di culto in proporzione ai membri di ciascuna Chiesa rispetto a tutti i membri della famiglia (StG § 240 cpv. 2); Taxpresso conta te, il tuo coniuge e i figli della tua dichiarazione, poiché la dichiarazione chiede la confessione di ciascuno, e applica le unità di ogni Chiesa alla sua quota. I documenti non danno un esempio di calcolo.',
  },
  capShare: {
    en: 'Maximum burden (Höchstbelastung, StG § 62): the documents don’t say how the cut is rounded or shared between the state, the commune and the parish. Taxpresso shows it as one cut, to the centime.',
    fr: `Charge maximale (Höchstbelastung, StG § 62)${NB}: les documents ne disent pas comment la réduction est arrondie ni répartie entre l’État, la commune et la paroisse. Taxpresso la montre en une seule réduction, au centime.`,
    de: 'Höchstbelastung (StG § 62): Die Unterlagen sagen nicht, wie die Kürzung gerundet oder zwischen Staat, Gemeinde und Kirchgemeinde aufgeteilt wird. Taxpresso zeigt sie als eine Kürzung, auf den Rappen.',
    it: 'Onere massimo (Höchstbelastung, StG § 62): i documenti non dicono come la riduzione è arrotondata o ripartita tra Stato, comune e parrocchia. Taxpresso la mostra come un’unica riduzione, al centesimo.',
  },
  childcareCap: {
    en: 'Childcare by others (Fremdbetreuungskosten): the law counts them up to CHF 20,000 in § 40 Abs. 1 lit. l but, in § 42 Abs. 1 lit. b, raises the own care amount to at most CHF 20,000 with them. Taxpresso follows § 42 with the Steuerbuch and the guide: own care plus childcare at most that amount (CHF 18,000 of childcare on top of own care in 2025, 18,200 in 2026).',
    fr: `Frais de garde par des tiers (Fremdbetreuungskosten)${NB}: la loi les compte jusqu’à CHF 20’000 au § 40 al. 1 let. l mais, au § 42 al. 1 let. b, élève avec eux la déduction pour garde par les parents à CHF 20’000 au plus. Taxpresso suit le § 42 avec le Steuerbuch et le guide${NB}: garde par les parents et frais de garde au plus ce montant (CHF 18’000 de frais de garde en plus en 2025, 18’200 en 2026).`,
    de: 'Fremdbetreuungskosten: Das Gesetz zählt sie in § 40 Abs. 1 lit. l bis CHF 20,000, erhöht aber in § 42 Abs. 1 lit. b den Eigenbetreuungsabzug mit ihnen auf höchstens CHF 20,000. Taxpresso folgt mit dem Steuerbuch und der Wegleitung dem § 42: Eigenbetreuung plus Kinderbetreuung höchstens dieser Betrag (CHF 18,000 Kinderbetreuung zusätzlich zur Eigenbetreuung 2025, 18,200 2026).',
    it: 'Custodia da parte di terzi (Fremdbetreuungskosten): la legge la conta fino a CHF 20,000 nel § 40 cpv. 1 lett. l ma, nel § 42 cpv. 1 lett. b, aumenta con essa la deduzione per custodia propria fino a un massimo di CHF 20,000. Taxpresso segue il § 42 con il Steuerbuch e le istruzioni: custodia propria più custodia di terzi al massimo tale importo (CHF 18,000 di custodia di terzi oltre alla custodia propria nel 2025, 18,200 nel 2026).',
  },
  trainingCouple: {
    en: 'Professional training: the law caps it at CHF 13,000 (StG § 40 Abs. 1 lit. m) and the form has a line for each spouse (Ziffer 248 and 249); Taxpresso applies the cap to each of you.',
    fr: `Formation professionnelle${NB}: la loi la plafonne à CHF 13’000 (StG § 40 al. 1 let. m) et la formule a une ligne par époux (Ziffer 248 et 249)${NB}; Taxpresso applique le plafond à chacun de vous.`,
    de: 'Berufliche Ausbildung: Das Gesetz begrenzt den Abzug auf CHF 13,000 (StG § 40 Abs. 1 lit. m), und das Formular hat für jeden Ehegatten eine Zeile (Ziffer 248 und 249); Taxpresso wendet die Grenze auf jeden von euch an.',
    it: 'Formazione professionale: la legge la limita a CHF 13,000 (StG § 40 cpv. 1 lett. m) e il modulo ha una riga per ciascun coniuge (Ziffer 248 e 249); Taxpresso applica il limite a ognuno di voi.',
  },
  lossesDiffer: {
    en: 'Your losses of earlier years differ between the two taxes. The return has one line for both taxes (290), and it takes the canton’s. The federal sheet (Ergänzungsblatt) has no line for the difference: Taxpresso counts it in the federal tax, and you tell the tax office about it.',
    fr: `Vos pertes des années précédentes diffèrent entre les deux impôts. La déclaration a une seule ligne pour les deux (290), qui prend celles du canton. La feuille fédérale (Ergänzungsblatt) n’a pas de ligne pour l’écart${NB}: Taxpresso en tient compte dans l’impôt fédéral, et vous le signalez à l’administration fiscale.`,
    de: 'Deine früheren Verluste sind in den beiden Steuern verschieden hoch. Die Steuererklärung hat für beide Steuern eine einzige Zeile (290), und dort steht der Betrag für den Kanton. Das Ergänzungsblatt für die Bundessteuer hat keine Zeile für den Unterschied: Taxpresso zählt ihn bei der Bundessteuer, und du meldest ihn dem Steueramt.',
    it: 'Le tue perdite precedenti sono diverse nelle due imposte. La dichiarazione ha una sola riga per entrambe (290), che riprende quelle del Cantone. Il foglio federale (Ergänzungsblatt) non ha una riga per la differenza: Taxpresso ne tiene conto nell’imposta federale, e tu la segnali all’ufficio di tassazione.',
  },
  // Why the tax is not computed (unsupported).
  catchUp: {
    en: 'A pillar 3a catch-up payment (Einkauf in die Säule 3a) was given, and no Lucerne document Taxpresso has says how it is deducted: the tax is not computed. Your commune’s tax office (Gemeindesteueramt) can tell you.',
    fr: `Un rachat dans le pilier 3a (Einkauf in die Säule 3a) est indiqué, et aucun document lucernois dont dispose Taxpresso ne dit comment il se déduit${NB}: l’impôt n’est pas calculé. Le service des impôts de votre commune (Gemeindesteueramt) peut vous renseigner.`,
    de: 'Ein Einkauf in die Säule 3a wurde angegeben, und kein Luzerner Dokument, das Taxpresso hat, sagt, wie ein Einkauf in die Säule 3a abgezogen wird: Die Steuer wird nicht berechnet. Das Gemeindesteueramt deiner Gemeinde kann es dir sagen.',
    it: 'È stato indicato un riscatto nel pilastro 3a (Einkauf in die Säule 3a) e nessun documento lucernese che Taxpresso ha dice come si deduce: l’imposta non è calcolata. L’ufficio delle imposte del tuo comune (Gemeindesteueramt) può dirtelo.',
  },
  childSupport: {
    en: 'Shared parental authority: whether you receive or pay child support decides who counts the children (child deduction, family tariff). Answer the question on child support.',
    fr: `Autorité parentale conjointe${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants (déduction pour enfants, barème des familles). Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge: Ob du Unterhaltsbeiträge für Kinder erhältst oder bezahlst, entscheidet, wer die Kinder zählt (Kinderabzug, Familientarif). Beantworte die Frage zum Kinderunterhalt.',
    it: 'Autorità parentale congiunta: il fatto che tu riceva o versi alimenti per i figli decide chi conta i figli (deduzione per figli, tariffa per famiglie). Rispondi alla domanda sugli alimenti per i figli.',
  },
  familyTariff: {
    en: 'Shared custody without child support: the family tariff (Familientarif, StG § 57 Abs. 2) goes to the parent who cares for the children longer, or, at equal time, earns more; living with the other parent, to the one who bears more of their costs (Wegleitung 2025, p. 20). Say whether that is you.',
    fr: `Garde partagée sans contribution d’entretien${NB}: le barème des familles (Familientarif, StG § 57 al. 2) revient au parent qui s’occupe le plus longtemps des enfants ou, à temps égal, gagne le plus${NB}; en vivant avec l’autre parent, à celui qui assume la plus grande part de leurs frais (Wegleitung 2025, p. 20). Dites si c’est vous.`,
    de: 'Alternierende Obhut ohne Kinderunterhalt: Der Familientarif (StG § 57 Abs. 2) steht dem Elternteil zu, der die Kinder länger betreut oder, bei gleicher Zeit, mehr verdient; wer mit dem anderen Elternteil zusammenlebt, dem, der mehr von ihren Kosten trägt (Wegleitung 2025, S. 20). Sag, ob du das bist.',
    it: 'Custodia alternata senza alimenti per i figli: la tariffa per famiglie (Familientarif, StG § 57 cpv. 2) spetta al genitore che si occupa più a lungo dei figli o, a parità di tempo, guadagna di più; se vive con l’altro genitore, a quello che sostiene la parte maggiore dei loro costi (Wegleitung 2025, p. 20). Di’ se sei tu.',
  },
  under14: {
    en: 'Say for each child living with you whether they were still under 14 at the end of the year: it decides the deduction for own care (Abzug für Eigenbetreuung, Ziffer 353).',
    fr: `Dites pour chaque enfant vivant avec vous s’il avait encore moins de 14 ans à la fin de l’année${NB}: cela décide la déduction pour garde par les parents (Abzug für Eigenbetreuung, Ziffer 353).`,
    de: 'Sag für jedes Kind, das bei dir lebt, ob es am Ende des Jahres noch unter 14 war: Davon hängt der Abzug für Eigenbetreuung ab (Ziffer 353).',
    it: 'Di’ per ogni figlio che vive con te se alla fine dell’anno aveva ancora meno di 14 anni: da questo dipende la deduzione per custodia propria (Abzug für Eigenbetreuung, Ziffer 353).',
  },
  childConfession: {
    en: 'Church tax: say each child’s confession too (the return asks it, page 1 Ziffer 3): when the members of a family belong to different churches, the law shares the church tax among them (StG § 240 Abs. 2).',
    fr: `Impôt ecclésiastique${NB}: indiquez aussi la confession de chaque enfant (la déclaration la demande, page 1 Ziffer 3)${NB}: quand les membres d’une famille appartiennent à des Églises différentes, la loi partage l’impôt ecclésiastique entre elles (StG § 240 al. 2).`,
    de: 'Kirchensteuer: Gib auch die Konfession jedes Kindes an (die Steuererklärung fragt danach, Seite 1 Ziffer 3): Gehören die Mitglieder einer Familie verschiedenen Kirchen an, teilt das Gesetz die Kirchensteuer unter ihnen auf (StG § 240 Abs. 2).',
    it: 'Imposta di culto: indica anche la confessione di ogni figlio (la dichiarazione la chiede, pagina 1 Ziffer 3): quando i membri di una famiglia appartengono a Chiese diverse, la legge ripartisce l’imposta di culto tra esse (StG § 240 cpv. 2).',
  },
  churchForCap: {
    en: 'Your income or wealth tax may be cut by the maximum burden (Höchstbelastung, StG § 62), which counts the church tax too. Say whether you pay church tax, and to which church.',
    fr: `Votre impôt sur le revenu ou la fortune peut être réduit par la charge maximale (Höchstbelastung, StG § 62), qui compte aussi l’impôt ecclésiastique. Dites si vous payez l’impôt ecclésiastique, et à quelle Église.`,
    de: 'Deine Einkommens- oder Vermögenssteuer kann durch die Höchstbelastung (StG § 62) gekürzt werden, die auch die Kirchensteuer mitzählt. Sag, ob du Kirchensteuer bezahlst, und an welche Kirche.',
    it: 'La tua imposta sul reddito o sulla sostanza può essere ridotta dall’onere massimo (Höchstbelastung, StG § 62), che conta anche l’imposta di culto. Di’ se paghi l’imposta di culto, e a quale Chiesa.',
  },
  trainingBase: {
    en: 'Medical costs or donations not computed: the law takes their limit from the income after the deductions up to § 40 Abs. 1 lit. g, so before professional training (StG § 40 Abs. 1 lit. h and i), while the form and the guide take it from the Nettoeinkommen (Ziffer 310), after training. With your training costs the two give different amounts; your commune’s tax office (Gemeindesteueramt) can tell you which applies.',
    fr: `Frais médicaux ou dons non calculés${NB}: la loi prend leur limite sur le revenu après les déductions jusqu’au § 40 al. 1 let. g, donc avant la formation professionnelle (StG § 40 al. 1 let. h et i), alors que la formule et le guide la prennent sur le revenu net (Ziffer 310), après la formation. Avec vos frais de formation, les deux donnent des montants différents${NB}; le service des impôts de votre commune (Gemeindesteueramt) peut vous dire lequel s’applique.`,
    de: 'Krankheitskosten oder Spenden nicht berechnet: Das Gesetz bemisst ihre Grenze am Einkommen nach den Abzügen bis § 40 Abs. 1 lit. g, also vor der beruflichen Ausbildung (StG § 40 Abs. 1 lit. h und i), während das Formular und die Wegleitung sie vom Nettoeinkommen (Ziffer 310) nehmen, nach der Ausbildung. Mit deinen Ausbildungskosten ergeben die beiden unterschiedliche Beträge; das Gemeindesteueramt deiner Gemeinde kann dir sagen, was gilt.',
    it: 'Spese di malattia o donazioni non calcolate: la legge calcola il loro limite sul reddito dopo le deduzioni fino al § 40 cpv. 1 lett. g, quindi prima della formazione professionale (StG § 40 cpv. 1 lett. h e i), mentre il modulo e le istruzioni lo calcolano sul reddito netto (Nettoeinkommen, Ziffer 310), dopo la formazione. Con le tue spese di formazione i due danno importi diversi; l’ufficio delle imposte del tuo comune (Gemeindesteueramt) può dirti quale si applica.',
  },
  // What the engine assumed.
  pensions100: {
    en: 'Pension fund pensions (Renten/Pensionen, Ziffer 132/133) are counted in full, as most are. A pension that began before 2002 under a pension relationship that existed at the end of 1986 can be taxed at 60 % or 80 % (Wegleitung 2025, p. 22): then give only the taxable part.',
    fr: `Les rentes de prévoyance (Renten/Pensionen, Ziffer 132/133) sont comptées en entier, comme la plupart. Une rente ayant commencé avant 2002 sur un rapport de prévoyance existant fin 1986 peut être imposée à 60${NB}% ou 80${NB}% (Wegleitung 2025, p. 22)${NB}: indiquez alors seulement la part imposable.`,
    de: 'Renten der Pensionskasse (Renten/Pensionen, Ziffer 132/133) werden voll gezählt, wie die meisten. Eine Rente, die vor 2002 aus einem Vorsorgeverhältnis begonnen hat, das Ende 1986 bestand, kann zu 60 % oder 80 % besteuert werden (Wegleitung 2025, S. 22): Gib dann nur den steuerbaren Teil an.',
    it: 'Le rendite della cassa pensione (Renten/Pensionen, Ziffer 132/133) sono contate per intero, come la maggior parte. Una rendita iniziata prima del 2002 in base a un rapporto di previdenza esistente alla fine del 1986 può essere tassata al 60 % o all’80 % (Wegleitung 2025, p. 22): indica allora solo la parte imponibile.',
  },
  otherPensions: {
    en: 'Other pensions are counted in full (übrige Renten, Ziffer 136/137). A life annuity (Leibrente, Ziffer 134/135) is not covered: the 2025 law taxes 40 % of it (StG § 29 Abs. 3) while the 2025 guide taxes its income share (Wegleitung 2025, p. 22).',
    fr: `Les autres rentes sont comptées en entier (übrige Renten, Ziffer 136/137). Une rente viagère (Leibrente, Ziffer 134/135) n’est pas couverte${NB}: la loi de 2025 en impose 40${NB}% (StG § 29 al. 3) alors que le guide 2025 impose sa part de rendement (Wegleitung 2025, p. 22).`,
    de: 'Übrige Renten (Ziffer 136/137) werden voll gezählt. Eine Leibrente (Ziffer 134/135) ist nicht abgedeckt: Das Gesetz 2025 besteuert 40 % davon (StG § 29 Abs. 3), während die Wegleitung 2025 ihren Ertragsanteil besteuert (Wegleitung 2025, S. 22).',
    it: 'Le altre rendite sono contate per intero (übrige Renten, Ziffer 136/137). Una rendita vitalizia (Leibrente, Ziffer 134/135) non è coperta: la legge 2025 ne tassa il 40 % (StG § 29 cpv. 3), mentre le istruzioni 2025 tassano la sua quota di reddito (Wegleitung 2025, p. 22).',
  },
  days220: {
    en: 'Driving to work: more than 220 working days. The Steuerbuch takes 220 days for a year as a rule (§ 33 Nr. 1); be ready to explain more.',
    fr: `Trajets en voiture${NB}: plus de 220 jours de travail. Le Steuerbuch compte en règle générale 220 jours par an (§ 33 Nr. 1)${NB}; soyez prêt à justifier davantage.`,
    de: 'Autofahrten zur Arbeit: mehr als 220 Arbeitstage. Das Steuerbuch rechnet in der Regel mit 220 Tagen pro Jahr (§ 33 Nr. 1); sei bereit, mehr zu begründen.',
    it: 'Tragitti in auto per il lavoro: più di 220 giorni di lavoro. Il Steuerbuch conta di regola 220 giorni all’anno (§ 33 n. 1); sii pronto a giustificarne di più.',
  },
  freeTransport: {
    en: 'Your employer provides transport to work or a company car (box F of the salary certificate): no travel costs.',
    fr: `Votre employeur fournit le transport ou une voiture de service (case F du certificat de salaire)${NB}: pas de frais de déplacement.`,
    de: 'Dein Arbeitgeber stellt den Transport zur Arbeit oder ein Geschäftsauto (Feld F des Lohnausweises): keine Fahrtkosten.',
    it: 'Il tuo datore di lavoro fornisce il trasporto al lavoro o un’auto aziendale (casella F del certificato di salario): nessuna spesa di trasferta.',
  },
  workFromHome: {
    en: 'Working from home: neither travel costs nor meals away from home count for those days.',
    fr: `Télétravail${NB}: ni les frais de déplacement ni les repas pris à l’extérieur ne comptent pour ces jours.`,
    de: 'Homeoffice: An diesen Tagen zählen weder Fahrkosten noch auswärtige Verpflegung.',
    it: 'Telelavoro: per quei giorni non contano né le spese di trasferta né i pasti fuori casa.',
  },
  actualCosts: {
    en: 'Other professional costs: your actual costs are higher than the 3 % flat amount and are used instead; they must be listed and proven in full (Wegleitung 2025, p. 28).',
    fr: `Autres frais professionnels${NB}: vos frais effectifs dépassent le forfait de 3${NB}% et le remplacent${NB}; ils doivent être listés et entièrement justifiés (Wegleitung 2025, p. 28).`,
    de: 'Übrige Berufskosten: Deine tatsächlichen Kosten sind höher als die Pauschale von 3 % und werden stattdessen verwendet; sie müssen vollständig aufgelistet und belegt werden (Wegleitung 2025, S. 28).',
    it: 'Altre spese professionali: le tue spese effettive superano il forfait del 3 % e sono usate al suo posto; devono essere elencate e provate integralmente (Wegleitung 2025, p. 28).',
  },
  partYear: {
    en: 'The flat amounts for professional costs are for a full year of work: for part of a year they are reduced by whole months (Wegleitung 2025, p. 28; Steuerbuch § 33 Nr. 3). Taxpresso counts a full year.',
    fr: `Les forfaits pour frais professionnels valent pour une année entière de travail${NB}: pour une partie de l’année, ils sont réduits par mois entiers (Wegleitung 2025, p. 28${NB}; Steuerbuch § 33 Nr. 3). Taxpresso compte une année entière.`,
    de: 'Die Pauschalen für Berufskosten gelten für ein volles Arbeitsjahr: Für einen Teil des Jahres werden sie nach ganzen Monaten gekürzt (Wegleitung 2025, S. 28; Steuerbuch § 33 Nr. 3). Taxpresso zählt ein volles Jahr.',
    it: 'I forfait per le spese professionali valgono per un anno intero di lavoro: per una parte dell’anno sono ridotti per mesi interi (Wegleitung 2025, p. 28; Steuerbuch § 33 n. 3). Taxpresso conta un anno intero.',
  },
  flatReplacement: {
    en: 'Other professional costs: the 3 % flat amount is taken on your net salary and your daily allowances or unemployment benefits together, as the Steuerbuch counts them like a salary (§ 33 Nr. 3), and never above them.',
    fr: `Autres frais professionnels${NB}: le forfait de 3${NB}% est pris sur votre salaire net et vos indemnités journalières ou de chômage ensemble, que le Steuerbuch compte comme un salaire (§ 33 Nr. 3), et jamais au-delà.`,
    de: 'Übrige Berufskosten: Die Pauschale von 3 % wird auf deinem Nettolohn und deinen Taggeldern oder Arbeitslosenentschädigungen zusammen genommen, da das Steuerbuch sie wie einen Lohn zählt (§ 33 Nr. 3), und nie über diese hinaus.',
    it: 'Altre spese professionali: il forfait del 3 % è calcolato sul tuo salario netto e sulle tue indennità giornaliere o di disoccupazione insieme, poiché il Steuerbuch le conta come un salario (§ 33 n. 3), e mai oltre tali importi.',
  },
  assetFlat: {
    en: 'Costs of keeping securities and accounts: the flat amount (0.3 % of their tax value up to CHF 3 million, at most their income) is taken on all the accounts and securities you gave; it does not apply to loans and unlisted private shares (Wegleitung 2025, p. 40).',
    fr: `Frais de gestion des titres et avoirs${NB}: le forfait (0,3${NB}% de leur valeur fiscale jusqu’à CHF 3 millions, au plus leur rendement) est pris sur tous les comptes et titres indiqués${NB}; il ne s’applique pas aux prêts ni aux participations privées non cotées (Wegleitung 2025, p. 40).`,
    de: 'Kosten für die Verwaltung von Wertschriften und Konten: Die Pauschale (0.3 % ihres Steuerwerts bis CHF 3 Millionen, höchstens ihr Ertrag) wird auf alle Konten und Wertschriften genommen, die du angegeben hast; sie gilt nicht für Darlehen und nicht kotierte private Beteiligungen (Wegleitung 2025, S. 40).',
    it: 'Spese di gestione di titoli e conti: il forfait (0.3 % del loro valore fiscale fino a CHF 3 milioni, al massimo il loro reddito) è calcolato su tutti i conti e titoli che hai indicato; non si applica ai prestiti né alle partecipazioni private non quotate (Wegleitung 2025, p. 40).',
  },
  assetActual: {
    en: 'Costs of keeping securities and accounts: the costs you gave are higher than the flat amount and are used instead; both what you paid and that it is deductible must be proven (Wegleitung 2025, p. 40).',
    fr: `Frais de gestion des titres et avoirs${NB}: les frais indiqués dépassent le forfait et le remplacent${NB}; il faut prouver ce qui a été payé et que c’est déductible (Wegleitung 2025, p. 40).`,
    de: 'Kosten für die Verwaltung von Wertschriften und Konten: Die Kosten, die du angegeben hast, sind höher als die Pauschale und werden stattdessen verwendet; sowohl die Zahlung als auch die Abziehbarkeit müssen belegt werden (Wegleitung 2025, S. 40).',
    it: 'Spese di gestione di titoli e conti: le spese che hai indicato superano il forfait e sono usate al suo posto; vanno provati sia il pagamento sia la deducibilità (Wegleitung 2025, p. 40).',
  },
  personalTax: {
    en: 'The Personalsteuer of CHF 50 (StG § 232) is counted once for your return: you are taken as 18 or older and not exempt for need (§ 231).',
    fr: `La Personalsteuer de CHF 50 (StG § 232) est comptée une fois pour votre déclaration${NB}: vous êtes considéré comme ayant 18 ans ou plus et non exonéré pour indigence (§ 231).`,
    de: 'Die Personalsteuer von CHF 50 (StG § 232) wird einmal für deine Steuererklärung gezählt: Du giltst als 18 oder älter und nicht wegen Bedürftigkeit befreit (§ 231).',
    it: 'La Personalsteuer di CHF 50 (StG § 232) è contata una volta per la tua dichiarazione: sei considerato di almeno 18 anni e non esentato per bisogno (§ 231).',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (Steuerbuch § 42 Nr. 2, Kumulationsverbot).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (Steuerbuch § 42 Nr. 2, Kumulationsverbot).`,
    de: 'Du bezahlst Unterhaltsbeiträge für Kinder: Die Kinder zählen beim Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (Steuerbuch § 42 Nr. 2, Kumulationsverbot).',
    it: 'Versi alimenti per i figli: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (Steuerbuch § 42 n. 2, Kumulationsverbot).',
  },
  sharedCare: {
    en: 'A child living with each parent in turn: each parent deducts CHF 1,000 for own care and their childcare costs up to the limit for each parent (StV § 14b), as when both parents qualify; a different split must be proven.',
    fr: `Enfant vivant tour à tour chez chaque parent${NB}: chaque parent déduit CHF 1’000 pour la garde par les parents et ses frais de garde jusqu’à la limite de chaque parent (StV § 14b), comme lorsque les deux parents y ont droit${NB}; une autre répartition doit être prouvée.`,
    de: 'Ein Kind, das abwechselnd bei beiden Elternteilen lebt: Jeder Elternteil zieht CHF 1,000 für die Eigenbetreuung und seine Kinderbetreuungskosten bis zur Grenze pro Elternteil ab (StV § 14b), wie wenn beide Elternteile die Voraussetzungen erfüllen; eine andere Aufteilung muss belegt werden.',
    it: 'Un figlio che vive alternativamente con ciascun genitore: ogni genitore deduce CHF 1,000 per la custodia propria e le sue spese di custodia fino al limite per genitore (StV § 14b), come quando entrambi i genitori ne hanno diritto; una ripartizione diversa deve essere provata.',
  },
  receivesShared: {
    en: 'Shared custody with child support received: the child counts in full for you, own care and childcare included. If the child lives with each of you in turn, each parent has half of those two (StV § 14b).',
    fr: `Garde partagée avec contribution d’entretien reçue${NB}: l’enfant compte en entier pour vous, garde par les parents et frais de garde compris. S’il vit tour à tour chez chacun de vous, chaque parent a la moitié de ces deux déductions (StV § 14b).`,
    de: 'Alternierende Obhut mit erhaltenem Kinderunterhalt: Das Kind zählt voll bei dir, Eigenbetreuung und Kinderbetreuung eingeschlossen. Lebt das Kind abwechselnd bei euch beiden, hat jeder Elternteil die Hälfte dieser beiden (StV § 14b).',
    it: 'Custodia alternata con alimenti per i figli ricevuti: il figlio conta interamente per te, custodia propria e custodia di terzi incluse. Se vive alternativamente con ciascuno di voi, ogni genitore ha la metà di queste due (StV § 14b).',
  },
  childAway: {
    en: 'A child in education who stays away from home for it all the time has the higher child deduction (Ziffer 352), when the stay is due to the education (Steuerbuch § 42 Nr. 2).',
    fr: `Un enfant en formation qui doit pour cela séjourner en permanence hors du domicile a la déduction pour enfant plus élevée (Ziffer 352), si le séjour est dû à la formation (Steuerbuch § 42 Nr. 2).`,
    de: 'Ein Kind in Ausbildung, das sich dafür ständig auswärts aufhält, hat den höheren Kinderabzug (Ziffer 352), wenn der Aufenthalt durch die Ausbildung bedingt ist (Steuerbuch § 42 Nr. 2).',
    it: 'Un figlio in formazione che per questo soggiorna costantemente fuori casa ha la deduzione per figli più alta (Ziffer 352), se il soggiorno è dovuto alla formazione (Steuerbuch § 42 n. 2).',
  },
  // What is not in the calculation.
  transitPrice: {
    en: 'Travel to work not counted: when public transport can be used, the deduction is what it costs (or would cost). Give that price.',
    fr: `Frais de déplacement non comptés${NB}: si les transports publics sont utilisables, la déduction est ce qu’ils coûtent (ou coûteraient). Indiquez ce prix.`,
    de: 'Arbeitsweg nicht gezählt: Wenn die öffentlichen Verkehrsmittel benutzt werden können, ist der Abzug das, was sie kosten (oder kosten würden). Gib diesen Preis an.',
    it: 'Tragitto casa-lavoro non conteggiato: quando si possono usare i mezzi pubblici, la deduzione è quanto costano (o costerebbero). Indica questo prezzo.',
  },
  drivingDetails: {
    en: 'Travel to work by car or motorbike not counted: give the kilometres one way and the days driven.',
    fr: `Trajets en voiture ou moto non comptés${NB}: indiquez les kilomètres aller et le nombre de jours.`,
    de: 'Arbeitsweg mit Auto oder Motorrad nicht gezählt: Gib die Kilometer für eine Strecke und die gefahrenen Tage an.',
    it: 'Tragitto con auto o moto non conteggiato: indica i chilometri di sola andata e i giorni percorsi.',
  },
  pillar3aAbove: {
    en: 'Pillar 3a: what you paid above the limit is not deductible.',
    fr: `Pilier 3a${NB}: ce que vous avez versé au-delà du plafond n’est pas déductible.`,
    de: 'Säule 3a: Was du über dem Höchstbetrag eingezahlt hast, ist nicht abzugsfähig.',
    it: 'Pilastro 3a: quanto hai versato oltre il limite non è deducibile.',
  },
  childcareWork: {
    en: 'Childcare by others (Fremdbetreuungskosten) is deductible only when it is due to work or education (StG § 42 Abs. 1 lit. b); for a married couple Taxpresso counts it when both of you earn. It is not counted here; costs due to an inability to work have no limit and are not covered.',
    fr: `Les frais de garde par des tiers (Fremdbetreuungskosten) ne sont déductibles que s’ils sont dus à une activité ou une formation (StG § 42 al. 1 let. b)${NB}; pour un couple marié, Taxpresso les compte quand vous gagnez tous deux un revenu. Ils ne sont pas comptés ici${NB}; les frais dus à une incapacité de travail n’ont pas de limite et ne sont pas couverts.`,
    de: 'Fremdbetreuungskosten sind nur abziehbar, wenn sie wegen Erwerbstätigkeit oder Ausbildung entstehen (StG § 42 Abs. 1 lit. b); bei einem Ehepaar zählt Taxpresso sie, wenn ihr beide verdient. Sie sind hier nicht gezählt; Kosten wegen Erwerbsunfähigkeit haben keine Grenze und sind nicht abgedeckt.',
    it: 'Le spese di custodia da parte di terzi (Fremdbetreuungskosten) sono deducibili solo se dovute a un’attività lucrativa o a una formazione (StG § 42 cpv. 1 lett. b); per una coppia sposata Taxpresso le conta quando entrambi avete un reddito. Qui non sono contate; le spese dovute a un’incapacità lavorativa non hanno limite e non sono coperte.',
  },
  medicalBelow: {
    en: 'Medical costs: below 5 % of the net income (Nettoeinkommen, Ziffer 310), nothing is deductible.',
    fr: `Frais médicaux${NB}: en dessous de 5${NB}% du revenu net (Nettoeinkommen, Ziffer 310), rien n’est déductible.`,
    de: 'Krankheitskosten: Unter 5 % des Nettoeinkommens (Ziffer 310) ist nichts abziehbar.',
    it: 'Spese di malattia: sotto il 5 % del reddito netto (Nettoeinkommen, Ziffer 310) nulla è deducibile.',
  },
  donationsMin: {
    en: 'Donations: under CHF 100 in the year, nothing is deductible.',
    fr: `Dons${NB}: en dessous de CHF 100 dans l’année, rien n’est déductible.`,
    de: 'Spenden: Unter CHF 100 im Jahr ist nichts abzugsfähig.',
    it: 'Donazioni: sotto CHF 100 nell’anno non è deducibile nulla.',
  },
  childcareNotCounted: {
    en: 'Childcare by others (Fremdbetreuungskosten, Ziffer 360) counts only for a child under 14 living with you (StG § 42 Abs. 1 lit. b): the costs you gave for another child are not counted.',
    fr: `Les frais de garde par des tiers (Fremdbetreuungskosten, Ziffer 360) ne comptent que pour un enfant de moins de 14 ans vivant avec vous (StG § 42 al. 1 let. b)${NB}: les frais indiqués pour un autre enfant ne sont pas comptés.`,
    de: 'Fremdbetreuungskosten (Ziffer 360) zählen nur für ein Kind unter 14 Jahren, das bei dir lebt (StG § 42 Abs. 1 lit. b): Die Kosten, die du für ein anderes Kind angegeben hast, werden nicht gezählt.',
    it: 'Le spese di custodia da parte di terzi (Fremdbetreuungskosten, Ziffer 360) contano solo per un figlio sotto i 14 anni che vive con te (StG § 42 cpv. 1 lett. b): le spese che hai indicato per un altro figlio non sono contate.',
  },
  childcareSplit: {
    en: 'Childcare by others (Fremdbetreuungskosten, Ziffer 360) not computed: the limit is per child under 14 living with you (StG § 42 Abs. 1 lit. b). The costs you gave for the household are above one child’s limit, so how they split between your children decides the deduction. Taxpresso doesn’t compute the tax until it knows what was paid for each child.',
    fr: `Frais de garde par des tiers (Fremdbetreuungskosten, Ziffer 360) non calculés${NB}: la limite est par enfant de moins de 14 ans vivant avec vous (StG § 42 al. 1 let. b). Les frais indiqués pour le ménage dépassent la limite d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Taxpresso ne calcule pas l’impôt avant de savoir ce qui a été payé pour chaque enfant.`,
    de: 'Fremdbetreuungskosten (Ziffer 360) nicht berechnet: Die Grenze gilt pro Kind unter 14 Jahren, das bei dir lebt (StG § 42 Abs. 1 lit. b). Die Kosten, die du für den Haushalt angegeben hast, liegen über der Grenze für ein Kind, deshalb entscheidet ihre Aufteilung auf deine Kinder über den Abzug. Taxpresso berechnet die Steuer erst, wenn es weiss, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia da parte di terzi (Fremdbetreuungskosten, Ziffer 360) non calcolate: il limite è per figlio sotto i 14 anni che vive con te (StG § 42 cpv. 1 lett. b). Le spese che hai indicato per l’economia domestica superano il limite di un figlio, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Taxpresso non calcola l’imposta finché non sa quanto è stato pagato per ogni figlio.',
  },
  fireLevy: {
    en: 'Not in this calculation: the fire service replacement levy (Feuerwehrersatzabgabe) your commune may charge. The documents Taxpresso has give its amount only for people taxed at source (CHF 100 a year, Steuerbuch Band 2).',
    fr: `Pas dans ce calcul${NB}: la taxe d’exemption du service du feu (Feuerwehrersatzabgabe) que votre commune peut prélever. Les documents dont dispose Taxpresso n’en donnent le montant que pour les personnes imposées à la source (CHF 100 par an, Steuerbuch Band 2).`,
    de: 'Nicht in dieser Berechnung: die Feuerwehrersatzabgabe, die deine Gemeinde erheben kann. Die Unterlagen, die Taxpresso hat, nennen ihren Betrag nur für quellenbesteuerte Personen (CHF 100 pro Jahr, Steuerbuch Band 2).',
    it: 'Non compresa in questo calcolo: la tassa d’esenzione dal servizio pompieri (Feuerwehrersatzabgabe) che il tuo comune può prelevare. I documenti che Taxpresso ha ne indicano l’importo solo per le persone tassate alla fonte (CHF 100 all’anno, Steuerbuch Band 2).',
  },
} satisfies Record<string, Text>;
