// Plain-words texts the engine attaches to a result (SPEC.md section 11b: second person, plain
// words, the official term next to its gloss), so Claude can explain without stating rules from
// memory.
import type { Text } from './types.js';

const NB = ' ';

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
    en: 'Rounding: the canton’s tariff sheets print the simple tax (einfache Steuer) at each bracket’s end in centimes, but no document says how a tax between two ends, or the canton’s, the commune’s, the parish’s and the Bürgergemeinde’s share of it, is rounded. Taxpresso rounds the simple tax to the centime and each of those taxes to the nearest 5 centimes, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: les barèmes du canton impriment l’impôt simple (einfache Steuer) à la fin de chaque tranche, en centimes, mais aucun document ne dit comment arrondir un impôt entre deux fins de tranche, ni la part du canton, de la commune, de la paroisse et de la bourgeoisie. Taxpresso arrondit l’impôt simple au centime et chacun de ces impôts aux 5 centimes les plus proches${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die Tarifblätter des Kantons drucken die einfache Steuer am Ende jeder Stufe in Rappen, aber kein Dokument sagt, wie eine Steuer zwischen zwei Stufenenden oder der Anteil des Kantons, der Gemeinde, der Kirchgemeinde und der Bürgergemeinde daran gerundet wird. Taxpresso rundet die einfache Steuer auf den Rappen und jede dieser Steuern auf die nächsten 5 Rappen, eine Rechnung kann also um einige Rappen abweichen.',
    it: 'Arrotondamento: le tabelle tariffarie del Cantone riportano l’imposta semplice (einfache Steuer) alla fine di ogni scaglione in centesimi, ma nessun documento dice come si arrotonda un’imposta tra due limiti di scaglione, né la quota del Cantone, del comune, della parrocchia e del patriziato. Taxpresso arrotonda l’imposta semplice al centesimo e ciascuna di quelle imposte ai 5 centesimi più vicini, quindi una fattura può differire di qualche centesimo.',
  },
  partyCouple: {
    en: 'Political parties (252): the law gives one total (bis zum Gesamtbetrag von 20’000 Franken); Taxpresso applies it once for the couple.',
    fr: `Partis politiques (252)${NB}: la loi donne un montant total (bis zum Gesamtbetrag von 20’000 Franken)${NB}; Taxpresso l’applique une fois pour le couple.`,
    de: 'Politische Parteien (252): Das Gesetz nennt einen Gesamtbetrag (bis zum Gesamtbetrag von 20’000 Franken); Taxpresso wendet ihn für das Ehepaar einmal an.',
    it: 'Partiti politici (252): la legge indica un importo totale (bis zum Gesamtbetrag von 20’000 Franken); Taxpresso lo applica una volta per la coppia.',
  },
  trainingCouple2026: {
    en: 'Professional training (245, 246): the 2025 guide caps it per person; the 2026 guide is not published yet, and Taxpresso keeps the cap per person.',
    fr: `Formation continue (245, 246)${NB}: le guide 2025 la plafonne par personne${NB}; le guide 2026 n’est pas encore publié, et Taxpresso garde le plafond par personne.`,
    de: 'Berufliche Weiterbildung (245, 246): Die Wegleitung 2025 begrenzt sie pro Person; die Wegleitung 2026 ist noch nicht veröffentlicht, und Taxpresso behält die Grenze pro Person.',
    it: 'Formazione continua (245, 246): le istruzioni 2025 la limitano per persona; le istruzioni 2026 non sono ancora pubblicate e Taxpresso mantiene il limite per persona.',
  },
  churchShares: {
    en: 'Church tax in a mixed marriage: the law levies it in proportion of the family members who belong to each parish (StG § 169 Abs. 2). With no children, Taxpresso counts the two of you, half each.',
    fr: `Impôt ecclésiastique d’un couple de confessions différentes${NB}: la loi le prélève en proportion des membres de la famille appartenant à chaque paroisse (StG § 169 al. 2). Sans enfants, Taxpresso compte vous deux, moitié chacun.`,
    de: 'Kirchensteuer in einer konfessionell gemischten Ehe: Das Gesetz erhebt sie im Verhältnis der Familienmitglieder, die zu jeder Kirchgemeinde gehören (StG § 169 Abs. 2). Ohne Kinder zählt Taxpresso euch beide, je zur Hälfte.',
    it: 'Imposta di culto in un matrimonio misto: la legge la preleva in proporzione ai membri della famiglia che appartengono a ciascuna parrocchia (StG § 169 cpv. 2). Senza figli, Taxpresso conta voi due, metà ciascuno.',
  },
  // Why the tax is not computed (unsupported).
  selfEmployed: {
    en: 'Self-employment (selbständige Erwerbstätigkeit, 115, 116) is not supported yet: the tax is not computed.',
    fr: `L’activité indépendante (selbständige Erwerbstätigkeit, 115, 116) n’est pas encore prise en charge${NB}: l’impôt n’est pas calculé.`,
    de: 'Selbständige Erwerbstätigkeit (115, 116) wird noch nicht unterstützt: Die Steuer wird nicht berechnet.',
    it: 'L’attività indipendente (selbständige Erwerbstätigkeit, 115, 116) non è ancora supportata: l’imposta non è calcolata.',
  },
  catchUp2025: {
    en: 'A pillar 3a catch-up payment (Einkauf in die Säule 3a) is possible from tax year 2026 only.',
    fr: `Un rachat dans le pilier 3a n’est possible qu’à partir de l’année fiscale 2026.`,
    de: 'Eine Nachzahlung in die Säule 3a (Einkauf in die Säule 3a) ist erst ab dem Steuerjahr 2026 möglich.',
    it: 'Un riscatto nel pilastro 3a (Einkauf in die Säule 3a) è possibile solo dall’anno fiscale 2026.',
  },
  childSupport: {
    en: 'Joint custody with a parent you are not taxed with: whether you receive or pay child support (Unterhaltsbeiträge) decides who counts the children. Answer the question on child support.',
    fr: `Autorité parentale conjointe avec un parent avec qui vous n’êtes pas taxé${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants. Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge mit einem Elternteil, mit dem du nicht gemeinsam besteuert wirst: Ob du Unterhaltsbeiträge erhältst oder bezahlst, entscheidet, wer die Kinder zählt. Beantworte die Frage zu den Unterhaltsbeiträgen.',
    it: 'Autorità parentale congiunta con un genitore con cui non sei tassato: ricevere o versare alimenti (Unterhaltsbeiträge) decide chi conta i figli. Rispondi alla domanda sugli alimenti.',
  },
  mainCare: {
    en: 'Joint custody without child support: the children count for the parent with the larger share of their actual care (Verordnung § 18 Abs. 2). Say whether that is you.',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: les enfants comptent pour le parent qui en assume la plus grande part de la garde effective (Verordnung § 18 al. 2). Dites si c’est vous.`,
    de: 'Gemeinsame elterliche Sorge ohne Kinderunterhalt: Die Kinder zählen beim Elternteil, der den grösseren Anteil der tatsächlichen Betreuung trägt (Verordnung § 18 Abs. 2). Sag, ob du das bist.',
    it: 'Autorità parentale congiunta senza alimenti per i figli: i figli contano per il genitore che assume la parte maggiore della loro custodia effettiva (Verordnung § 18 cpv. 2). Di’ se sei tu.',
  },
  marriedShared: {
    en: 'A married couple with a child in joint custody with another parent: the documents Taxpresso has don’t say how the child counts for the couple. The tax is not computed.',
    fr: `Couple marié avec un enfant sous autorité parentale conjointe avec un autre parent${NB}: les documents dont dispose Taxpresso ne disent pas comment l’enfant compte pour le couple. L’impôt n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind in gemeinsamer Sorge mit einem anderen Elternteil: Die Unterlagen, die Taxpresso hat, sagen nicht, wie das Kind für das Ehepaar zählt. Die Steuer wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio sotto autorità parentale congiunta con un altro genitore: i documenti di cui Taxpresso dispone non dicono come il figlio conta per la coppia. L’imposta non è calcolata.',
  },
  under15: {
    en: 'Say whether each child was under 15 on 31 December: under 15, you get the deduction for your own care (Eigenbetreuungsabzug, 404); from the year the child turns 15, a higher child deduction (Kinderabzug Zusatz, 403a).',
    fr: `Dites si chaque enfant avait moins de 15 ans au 31 décembre${NB}: avant 15 ans, vous avez la déduction pour la garde par les parents (Eigenbetreuungsabzug, 404)${NB}; dès l’année des 15 ans, une déduction pour enfant plus élevée (Kinderabzug Zusatz, 403a).`,
    de: 'Sag, ob jedes Kind am 31. Dezember unter 15 war: Unter 15 bekommst du den Eigenbetreuungsabzug (404); ab dem Jahr, in dem das Kind 15 wird, einen höheren Kinderabzug (Kinderabzug Zusatz, 403a).',
    it: 'Di’ se ogni figlio aveva meno di 15 anni al 31 dicembre: sotto i 15 anni hai la deduzione per la custodia propria (Eigenbetreuungsabzug, 404); dall’anno in cui il figlio compie 15 anni, una deduzione per figli più alta (Kinderabzug Zusatz, 403a).',
  },
  minor: {
    en: 'Say whether each child aged 15 or more was a minor (under 18) on 31 December: only minors give the tax-free wealth per child (673).',
    fr: `Dites si chaque enfant de 15 ans ou plus était mineur (moins de 18 ans) au 31 décembre${NB}: seuls les mineurs donnent droit à la fortune exonérée par enfant (673).`,
    de: 'Sag, ob jedes Kind ab 15 Jahren am 31. Dezember minderjährig (unter 18) war: Nur Minderjährige geben das steuerfreie Vermögen pro Kind (673).',
    it: 'Di’ se ogni figlio di 15 anni o più era minorenne (sotto i 18 anni) al 31 dicembre: solo i minorenni danno diritto alla sostanza esente per figlio (673).',
  },
  churchMixedChildren: {
    en: 'Church tax: you and your spouse do not belong to the same parish, and you have children. The law shares the tax by the family members who belong to each parish (StG § 169 Abs. 2), but the documents don’t say which children count. It is left out: it comes on top of the tax shown; your parish can tell you the amount.',
    fr: `Impôt ecclésiastique${NB}: vous et votre conjoint n’appartenez pas à la même paroisse et vous avez des enfants. La loi répartit l’impôt selon les membres de la famille appartenant à chaque paroisse (StG § 169 al. 2), mais les documents ne disent pas quels enfants comptent. Il n’est pas compté${NB}: il s’ajoute à l’impôt affiché${NB}; votre paroisse peut vous donner le montant.`,
    de: 'Kirchensteuer: Du und dein Ehegatte gehört nicht derselben Kirchgemeinde an, und ihr habt Kinder. Das Gesetz teilt die Steuer nach den Familienmitgliedern auf, die jeder Kirchgemeinde angehören (StG § 169 Abs. 2), aber die Unterlagen sagen nicht, welche Kinder zählen. Sie ist nicht mitgerechnet: Sie kommt zur angezeigten Steuer dazu; deine Kirchgemeinde kann dir den Betrag nennen.',
    it: 'Imposta di culto: tu e il tuo coniuge non appartenete alla stessa parrocchia e avete figli. La legge ripartisce l’imposta secondo i membri della famiglia che appartengono a ogni parrocchia (StG § 169 Abs. 2), ma i documenti non dicono quali figli contano. Non è compresa: si aggiunge all’imposta indicata; la tua parrocchia può dirti l’importo.',
  },
  citizensDifferent: {
    en: 'Bürgergemeinde tax: you and your spouse are Ortsbürger (citizens) of two different Zug communes. The law says a couple pays where both are citizens (StG § 170 Abs. 3), not what happens otherwise. The tax is not computed; your Bürgergemeinde can tell you the amount.',
    fr: `Impôt de la bourgeoisie${NB}: vous et votre conjoint êtes bourgeois (Ortsbürger) de deux communes zougoises différentes. La loi dit qu’un couple paie là où les deux sont bourgeois (StG § 170 al. 3), pas ce qui se passe sinon. L’impôt n’est pas calculé${NB}; votre bourgeoisie peut vous donner le montant.`,
    de: 'Bürgersteuer: Du und dein Partner oder deine Partnerin seid Ortsbürger von zwei verschiedenen Zuger Gemeinden. Das Gesetz sagt, ein Ehepaar bezahlt dort, wo beide Bürger sind (StG § 170 Abs. 3), nicht, was sonst gilt. Die Steuer wird nicht berechnet; deine Bürgergemeinde kann dir den Betrag sagen.',
    it: 'Imposta patriziale: tu e il tuo coniuge siete patrizi (Ortsbürger) di due diversi comuni di Zugo. La legge dice che una coppia paga là dove entrambi sono cittadini patrizi (StG § 170 cpv. 3), non cosa succede altrimenti. L’imposta non è calcolata; il tuo patriziato può indicarti l’importo.',
  },
  days2026: {
    en: 'Travel to work by car or motorbike on more than 220 days: the 2025 guide counts at most 220 days, and no 2026 document says how many count. The tax is not computed; give 220 days at most, or ask the Steuerverwaltung.',
    fr: `Trajets en voiture ou moto plus de 220 jours${NB}: le guide 2025 compte au plus 220 jours, et aucun document 2026 ne dit combien comptent. L’impôt n’est pas calculé${NB}; indiquez 220 jours au plus, ou demandez à l’administration fiscale.`,
    de: 'Arbeitsweg mit dem Auto oder Motorrad an mehr als 220 Tagen: Die Wegleitung 2025 zählt höchstens 220 Tage, und kein Dokument von 2026 sagt, wie viele zählen. Die Steuer wird nicht berechnet; gib höchstens 220 Tage an oder frag die Steuerverwaltung.',
    it: 'Tragitto in auto o moto per più di 220 giorni: le istruzioni 2025 contano al massimo 220 giorni e nessun documento 2026 dice quanti contano. L’imposta non è calcolata; indica al massimo 220 giorni o chiedi alla Steuerverwaltung.',
  },
  // What the engine assumed.
  wholeYear: {
    en: 'The commune where you lived on 31 December taxes the whole year, and so do its parish and its Bürgergemeinde (StG § 171).',
    fr: `La commune où vous habitiez le 31 décembre impose toute l’année, de même que sa paroisse et sa bourgeoisie (StG § 171).`,
    de: 'Die Gemeinde, in der du am 31. Dezember gewohnt hast, besteuert das ganze Jahr, ebenso ihre Kirchgemeinde und ihre Bürgergemeinde (StG § 171).',
    it: 'Il comune in cui abitavi il 31 dicembre tassa l’intero anno, come pure la sua parrocchia e il suo patriziato (StG § 171).',
  },
  fullYear: {
    en: 'The flat professional costs are for a full year of work; for a job held part of the year, the guide asks to reduce them in proportion.',
    fr: `Les frais professionnels forfaitaires valent pour une année entière de travail${NB}; pour une activité exercée une partie de l’année, le guide demande de les réduire en proportion.`,
    de: 'Die Pauschale für Berufskosten gilt für ein volles Arbeitsjahr; bei einer Stelle während eines Teils des Jahres verlangt die Wegleitung, sie anteilmässig zu kürzen.',
    it: 'Il forfait per le spese professionali vale per un anno intero di lavoro; per un impiego esercitato solo una parte dell’anno, le istruzioni chiedono di ridurlo in proporzione.',
  },
  childrenAtCharge: {
    en: 'Your children count for the child deduction (Kinderabzug): minors in your care, or adult children in training whom you mainly support.',
    fr: `Vos enfants comptent pour la déduction pour enfant (Kinderabzug)${NB}: mineurs sous votre garde, ou enfants majeurs en formation dont vous assumez l’essentiel de l’entretien.`,
    de: 'Deine Kinder zählen für den Kinderabzug: Minderjährige in deiner Obhut oder volljährige Kinder in Ausbildung, für deren Unterhalt du zur Hauptsache aufkommst.',
    it: 'I tuoi figli contano per la deduzione per figli (Kinderabzug): minorenni sotto la tua custodia, o figli maggiorenni in formazione che mantieni in misura essenziale.',
  },
  childNotWithYou: {
    en: 'A child who does not live with you still gives the child deduction, but not the large personal deduction or the Mehrpersonentarif, which need the child to live with you.',
    fr: `Un enfant qui ne vit pas avec vous donne quand même droit à la déduction pour enfant, mais pas à la grande déduction personnelle ni au Mehrpersonentarif, qui supposent qu’il vive avec vous.`,
    de: 'Ein Kind, das nicht bei dir lebt, gibt trotzdem den Kinderabzug, aber nicht den grossen persönlichen Abzug oder den Mehrpersonentarif, für die das Kind bei dir leben muss.',
    it: 'Un figlio che non vive con te dà comunque la deduzione per figli, ma non la grande deduzione personale né il Mehrpersonentarif, che richiedono che il figlio viva con te.',
  },
  childSupportReceived: {
    en: 'You receive child support: the children count for you (child deduction, large personal deduction, Mehrpersonentarif), and the support is taxed (171).',
    fr: `Vous recevez une contribution d’entretien${NB}: les enfants comptent pour vous (déduction pour enfant, grande déduction personnelle, Mehrpersonentarif), et la contribution est imposable (171).`,
    de: 'Du erhältst Unterhaltsbeiträge für Kinder: Die Kinder zählen bei dir (Kinderabzug, grosser persönlicher Abzug, Mehrpersonentarif), und die Beiträge werden besteuert (171).',
    it: 'Ricevi alimenti per i figli: i figli contano per te (deduzione per figli, grande deduzione personale, Mehrpersonentarif), e gli alimenti sono imponibili (171).',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (211).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (211).`,
    de: 'Du bezahlst Unterhaltsbeiträge für Kinder: Die Kinder zählen beim Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (211).',
    it: 'Versi alimenti per i figli: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (211).',
  },
  mainCareYes: {
    en: 'Joint custody without child support: you have the larger share of the children’s care, so they count for you. The insurance deduction for them is shared half and half with the other parent.',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: vous assumez la plus grande part de la garde, les enfants comptent donc pour vous. La déduction d’assurance pour eux est partagée par moitié avec l’autre parent.`,
    de: 'Gemeinsame elterliche Sorge ohne Kinderunterhalt: Du trägst den grösseren Anteil der Betreuung, deshalb zählen die Kinder bei dir. Der Versicherungsabzug für sie wird je zur Hälfte mit dem anderen Elternteil geteilt.',
    it: 'Autorità parentale congiunta senza alimenti per i figli: assumi la parte maggiore della custodia, quindi i figli contano per te. La deduzione assicurativa per loro è divisa a metà con l’altro genitore.',
  },
  mainCareNo: {
    en: 'Joint custody without child support: the other parent has the larger share of the children’s care, so they count for the other parent. You keep half the insurance deduction for them.',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: l’autre parent assume la plus grande part de la garde, les enfants comptent donc pour lui. Vous gardez la moitié de la déduction d’assurance pour eux.`,
    de: 'Gemeinsame elterliche Sorge ohne Kinderunterhalt: Der andere Elternteil trägt den grösseren Anteil der Betreuung, deshalb zählen die Kinder bei ihm. Du behältst die Hälfte des Versicherungsabzugs für sie.',
    it: 'Autorità parentale congiunta senza alimenti per i figli: l’altro genitore assume la parte maggiore della custodia, quindi i figli contano per lui. Tu mantieni metà della deduzione assicurativa per loro.',
  },
  ownCareInstead: {
    en: 'For a child under 15, you get either the childcare deduction (253) or the deduction for your own care (404), not both; Taxpresso takes the higher one for each child.',
    fr: `Pour un enfant de moins de 15 ans, vous avez soit la déduction des frais de garde (253), soit la déduction pour la garde par les parents (404), pas les deux${NB}; Taxpresso prend la plus élevée pour chaque enfant.`,
    de: 'Für ein Kind unter 15 bekommst du entweder den Kinderbetreuungsabzug (253) oder den Eigenbetreuungsabzug (404), nicht beide; Taxpresso nimmt für jedes Kind den höheren.',
    it: 'Per un figlio sotto i 15 anni ottieni la deduzione per la custodia (253) o quella per la custodia propria (404), non entrambe; Taxpresso prende la più alta per ogni figlio.',
  },
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  pensions: {
    en: 'Pensions are counted as given. AHV/IV pensions are taxed in full; for a pension fund pension, give the taxable share your statement shows.',
    fr: `Les rentes sont comptées telles qu’indiquées. Les rentes AVS/AI sont imposées en entier${NB}; pour une rente de caisse de pension, indiquez la part imposable figurant sur l’attestation.`,
    de: 'Renten werden so gezählt, wie angegeben. AHV/IV-Renten werden voll besteuert; bei einer Rente der Pensionskasse gib den steuerbaren Anteil an, den deine Bescheinigung zeigt.',
    it: 'Le rendite sono contate come indicate. Le rendite AVS/AI sono tassate per intero; per una rendita della cassa pensione, indica la quota imponibile che figura sull’attestazione.',
  },
  listedSecurities: {
    en: 'Accounts and securities are counted at the value and gross income you gave. The reduction for qualifying participations of 10 % or more (wirtschaftliche Doppelbelastung, 410) is not applied.',
    fr: `Les titres et avoirs sont comptés à la valeur et au rendement brut indiqués. La réduction pour participations qualifiées de 10${NB}% ou plus (wirtschaftliche Doppelbelastung, 410) n’est pas appliquée.`,
    de: 'Konten und Wertschriften werden mit dem Wert und dem Bruttoertrag gezählt, die du angegeben hast. Die Ermässigung für qualifizierte Beteiligungen von 10 % oder mehr (wirtschaftliche Doppelbelastung, 410) wird nicht angewendet.',
    it: 'Conti e titoli sono contati al valore e al reddito lordo che hai indicato. La riduzione per partecipazioni qualificate del 10 % o più (wirtschaftliche Doppelbelastung, 410) non è applicata.',
  },
  bikeFlat: {
    en: 'Travel by bike, moped or yellow-plate motorbike: the flat amount a year of the federal ordinance, which the canton applies too (Steuerbuch 16.1).',
    fr: `Déplacements à vélo, cyclomoteur ou motocycle à plaque jaune${NB}: le forfait annuel de l’ordonnance fédérale, que le canton applique aussi (Steuerbuch 16.1).`,
    de: 'Fahrten mit Velo, Mofa oder Motorrad mit gelbem Kontrollschild: die Jahrespauschale der Bundesverordnung, die auch der Kanton anwendet (Steuerbuch 16.1).',
    it: 'Tragitti in bicicletta, ciclomotore o motocicletta con targa gialla: il forfait annuo dell’ordinanza federale, che anche il Cantone applica (Steuerbuch 16.1).',
  },
  freeTransport: {
    en: 'Your employer provides transport to work (box F of the salary certificate): no travel costs.',
    fr: `Votre employeur fournit le transport (case F du certificat de salaire)${NB}: pas de frais de déplacement.`,
    de: 'Dein Arbeitgeber stellt den Transport zur Arbeit (Feld F des Lohnausweises): keine Fahrkosten.',
    it: 'Il tuo datore di lavoro fornisce il trasporto al lavoro (casella F del certificato di salario): nessuna spesa di trasferta.',
  },
  workFromHome: {
    en: 'Working from home: neither travel costs nor lunch away from home count for those days.',
    fr: `Télétravail${NB}: ni les frais de déplacement ni les repas pris à l’extérieur ne comptent pour ces jours.`,
    de: 'Homeoffice: An diesen Tagen zählen weder Fahrkosten noch das Mittagessen auswärts.',
    it: 'Telelavoro: per quei giorni non contano né le spese di trasferta né il pranzo fuori casa.',
  },
  citizensNone: {
    en: 'Your Bürgergemeinde levies no tax this year (the table of Steuerfüsse prints "-").',
    fr: `Votre bourgeoisie ne prélève pas d’impôt cette année (le tableau des Steuerfüsse indique «${NB}-${NB}»).`,
    de: 'Deine Bürgergemeinde erhebt dieses Jahr keine Steuer (die Tabelle der Steuerfüsse druckt «-»).',
    it: 'Il tuo patriziato quest’anno non preleva imposte (la tabella dei Steuerfüsse riporta «-»).',
  },
  citizensSpecial: {
    en: 'Your Bürgergemeinde taxes only income under the special taxes (Sondersteuern), such as pension capital, not your ordinary income and wealth.',
    fr: `Votre bourgeoisie n’impose que les revenus soumis aux impôts spéciaux (Sondersteuern), comme les prestations en capital, pas votre revenu et votre fortune ordinaires.`,
    de: 'Deine Bürgergemeinde besteuert nur Einkommen unter den Sondersteuern, etwa Pensionskapital, nicht dein ordentliches Einkommen und Vermögen.',
    it: 'Il tuo patriziato tassa solo i redditi soggetti alle imposte speciali (Sondersteuern), come il capitale previdenziale, non il tuo reddito e la tua sostanza ordinari.',
  },
  citizensHalf: {
    en: 'Only one of you is an Ortsbürger of a Zug commune, so the Bürgergemeinde levies half its tax (StG § 170 Abs. 3).',
    fr: `Un seul de vous est bourgeois (Ortsbürger) d’une commune zougoise, la bourgeoisie prélève donc la moitié de son impôt (StG § 170 al. 3).`,
    de: 'Nur eine Person von euch ist Ortsbürger einer Zuger Gemeinde, deshalb erhebt die Bürgergemeinde die Hälfte ihrer Steuer (StG § 170 Abs. 3).',
    it: 'Solo uno di voi è patrizio (Ortsbürger) di un comune di Zugo, quindi il patriziato preleva la metà della sua imposta (StG § 170 cpv. 3).',
  },
  // What is not in the calculation.
  churchNotAsked: {
    en: 'Not in this calculation: the church tax (Kirchensteuer), which members of the Roman Catholic or the Evangelical Reformed parish pay. Say your church to add it.',
    fr: `Pas dans ce calcul${NB}: l’impôt ecclésiastique (Kirchensteuer), dû par les membres de la paroisse catholique romaine ou évangélique réformée. Indiquez votre Eglise pour l’ajouter.`,
    de: 'Nicht in dieser Berechnung: die Kirchensteuer, die Mitglieder der römisch-katholischen oder der evangelisch-reformierten Kirchgemeinde bezahlen. Sag deine Kirche, um sie hinzuzufügen.',
    it: 'Non compresa in questo calcolo: l’imposta di culto (Kirchensteuer), pagata dai membri della parrocchia cattolica romana o evangelica riformata. Indica la tua Chiesa per aggiungerla.',
  },
  citizensNotAsked: {
    en: 'Not in this calculation: the Bürgergemeinde tax, which some Bürgergemeinden levy on their Ortsbürger (citizens) living in the canton. Say whether you are an Ortsbürger of a Zug commune to add it.',
    fr: `Pas dans ce calcul${NB}: l’impôt de la bourgeoisie (Bürgergemeinde), que certaines bourgeoisies prélèvent sur leurs bourgeois (Ortsbürger) habitant le canton. Dites si vous êtes bourgeois d’une commune zougoise pour l’ajouter.`,
    de: 'Nicht in dieser Berechnung: die Bürgersteuer, die manche Bürgergemeinden auf ihren im Kanton wohnenden Ortsbürgern erheben. Sag, ob du Ortsbürger einer Zuger Gemeinde bist, um sie hinzuzufügen.',
    it: 'Non compresa in questo calcolo: l’imposta patriziale (Bürgergemeinde), che alcuni patriziati prelevano sui loro patrizi (Ortsbürger) residenti nel Cantone. Di’ se sei patrizio di un comune di Zugo per aggiungerla.',
  },
  dependents: {
    en: 'Not in this calculation: the deduction for supporting a person who cannot work (Unterstützungsabzug, 405), which Taxpresso does not ask about yet.',
    fr: `Pas dans ce calcul${NB}: la déduction pour personne à charge incapable de travailler (Unterstützungsabzug, 405), que Taxpresso ne demande pas encore.`,
    de: 'Nicht in dieser Berechnung: der Unterstützungsabzug (405) für eine erwerbsunfähige unterstützte Person, nach dem Taxpresso noch nicht fragt.',
    it: 'Non compresa in questo calcolo: la deduzione per il sostegno di una persona incapace di lavorare (Unterstützungsabzug, 405), che Taxpresso non chiede ancora.',
  },
  rentNotGiven: {
    en: 'Not in this calculation: the renters’ deduction (Mietzinsabzug, 407), 30 % of the net rent of your home in Zug, up to a yearly maximum. Give the rent you paid in the year, without service charges, to add it.',
    fr: `Pas dans ce calcul${NB}: la déduction pour locataires (Mietzinsabzug, 407), 30${NB}% du loyer net de votre logement à Zoug, jusqu’à un maximum annuel. Indiquez le loyer payé dans l’année, sans les charges, pour l’ajouter.`,
    de: 'Nicht in dieser Berechnung: der Mietzinsabzug (407), 30 % der Nettomiete deiner Wohnung in Zug, bis zu einem jährlichen Höchstbetrag. Gib die im Jahr bezahlte Miete ohne Nebenkosten an, um ihn hinzuzufügen.',
    it: 'Non compresa in questo calcolo: la deduzione per inquilini (Mietzinsabzug, 407), il 30 % della pigione netta della tua abitazione a Zugo, fino a un massimo annuo. Indica la pigione pagata nell’anno, senza spese accessorie, per aggiungerla.',
  },
  insuranceNotGiven: {
    en: 'Not in this calculation: the deduction for insurance premiums and savings interest (230), which is at most what you paid. Give your health insurance premiums to add it.',
    fr: `Pas dans ce calcul${NB}: la déduction des primes d’assurance et des intérêts de l’épargne (230), qui est au plus ce que vous avez payé. Indiquez vos primes d’assurance maladie pour l’ajouter.`,
    de: 'Nicht in dieser Berechnung: der Abzug für Versicherungsprämien und Sparzinsen (230), der höchstens so hoch ist, wie du bezahlt hast. Gib deine Krankenkassenprämien an, um ihn hinzuzufügen.',
    it: 'Non compresa in questo calcolo: la deduzione per premi assicurativi e interessi su risparmi (230), che è al massimo quanto hai pagato. Indica i tuoi premi della cassa malati per aggiungerla.',
  },
  transitDetails: {
    en: 'Travel to work not counted: give what your public transport ticket cost in the year.',
    fr: `Frais de déplacement non comptés${NB}: indiquez ce que votre abonnement de transports publics a coûté dans l’année.`,
    de: 'Arbeitsweg nicht gezählt: Gib an, was dein Abonnement für den öffentlichen Verkehr im Jahr gekostet hat.',
    it: 'Tragitto casa-lavoro non conteggiato: indica quanto è costato nell’anno il tuo abbonamento dei mezzi pubblici.',
  },
  drivingDetails: {
    en: 'Travel to work by car or motorbike not counted: give the kilometres one way and the days driven, or, when public transport could be used, what it would have cost.',
    fr: `Trajets en voiture ou moto non comptés${NB}: indiquez les kilomètres aller et le nombre de jours, ou, si les transports publics pouvaient être utilisés, ce qu’ils auraient coûté.`,
    de: 'Arbeitsweg mit Auto oder Motorrad nicht gezählt: Gib die Kilometer für eine Strecke und die gefahrenen Tage an oder, wenn die öffentlichen Verkehrsmittel benutzt werden könnten, was sie gekostet hätten.',
    it: 'Tragitto con auto o moto non conteggiato: indica i chilometri di sola andata e i giorni percorsi oppure, se si potevano usare i mezzi pubblici, quanto sarebbero costati.',
  },
  childcareWork: {
    en: 'Childcare by others is deductible when it is needed because you work, train or cannot work; for a married couple, both of you. It is not counted here.',
    fr: `Les frais de garde par des tiers sont déductibles lorsqu’ils sont nécessaires parce que vous travaillez, êtes en formation ou ne pouvez pas travailler${NB}; pour un couple marié, les deux. Ils ne sont pas comptés ici.`,
    de: 'Kinderdrittbetreuung ist abziehbar, wenn sie nötig ist, weil du arbeitest, in Ausbildung bist oder nicht arbeiten kannst; bei einem Ehepaar ihr beide. Sie ist hier nicht gezählt.',
    it: 'La custodia dei figli da parte di terzi è deducibile quando è necessaria perché lavori, segui una formazione o non puoi lavorare; per una coppia sposata, entrambi. Qui non è contata.',
  },
  childcareOther: {
    en: 'Childcare you paid for a child who counts for the other parent is not counted here: the documents give the deduction to the parent the child lives with and who supports it.',
    fr: `Les frais de garde payés pour un enfant qui compte pour l’autre parent ne sont pas comptés ici${NB}: les documents donnent la déduction au parent avec qui l’enfant vit et qui l’entretient.`,
    de: 'Kinderbetreuung, die du für ein Kind bezahlt hast, das beim anderen Elternteil zählt, wird hier nicht gezählt: Die Unterlagen geben den Abzug dem Elternteil, bei dem das Kind lebt und der für es aufkommt.',
    it: 'Le spese di custodia che hai pagato per un figlio che conta per l’altro genitore non sono contate qui: i documenti attribuiscono la deduzione al genitore con cui il figlio vive e che lo mantiene.',
  },
  pensionerWealth: {
    en: 'The pensioners’ deduction (406) is not given: your net wealth (660) is above the limit.',
    fr: `La déduction pour rentiers (406) n’est pas accordée${NB}: votre fortune nette (660) dépasse la limite.`,
    de: 'Der Rentnerabzug (406) wird nicht gewährt: Dein Reinvermögen (660) liegt über der Grenze.',
    it: 'La deduzione per beneficiari di rendite (406) non è concessa: la tua sostanza netta (660) supera il limite.',
  },
  pensionerIncome: {
    en: 'The pensioners’ deduction (406) is not given: your net income (299) is above the limit.',
    fr: `La déduction pour rentiers (406) n’est pas accordée${NB}: votre revenu net (299) dépasse la limite.`,
    de: 'Der Rentnerabzug (406) wird nicht gewährt: Dein Nettoeinkommen (299) liegt über der Grenze.',
    it: 'La deduzione per beneficiari di rendite (406) non è concessa: il tuo reddito netto (299) supera il limite.',
  },
  childcareSplit: {
    en: 'Childcare by others (Kinderdrittbetreuungskostenabzug, 253) not computed: the limit is per child, and for a child under 15 the deduction for your own care (Eigenbetreuungsabzug, 404) applies when it is higher (StG § 30 Abs. 1 Bst. l, § 33 Abs. 2bis). The costs you gave for the household are too high for every split to give the same, so how they split between your children decides the deduction. Taxpresso doesn’t compute the tax until it knows what was paid for each child.',
    fr: `Frais de garde par des tiers (Kinderdrittbetreuungskostenabzug, 253) non calculés${NB}: la limite est par enfant, et pour un enfant de moins de 15 ans la déduction pour la garde par les parents (Eigenbetreuungsabzug, 404) s’applique quand elle est plus élevée (StG § 30 al. 1 let. l, § 33 al. 2bis). Les frais indiqués pour le ménage sont trop élevés pour que toute répartition donne le même résultat${NB}: leur répartition entre vos enfants décide la déduction. Taxpresso ne calcule pas l’impôt avant de savoir ce qui a été payé pour chaque enfant.`,
    de: 'Kinderdrittbetreuungskostenabzug (253) nicht berechnet: Die Grenze gilt pro Kind, und für ein Kind unter 15 gilt der Eigenbetreuungsabzug (404), wenn er höher ist (StG § 30 Abs. 1 Bst. l, § 33 Abs. 2bis). Die Kosten, die du für den Haushalt angegeben hast, sind zu hoch, als dass jede Aufteilung dasselbe ergäbe, deshalb entscheidet ihre Aufteilung auf deine Kinder über den Abzug. Taxpresso berechnet die Steuer erst, wenn es weiss, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia da parte di terzi (Kinderdrittbetreuungskostenabzug, 253) non calcolate: il limite è per figlio, e per un figlio sotto i 15 anni si applica la deduzione per la custodia propria (Eigenbetreuungsabzug, 404) quando è più alta (StG § 30 cpv. 1 lett. l, § 33 cpv. 2bis). Le spese che hai indicato per l’economia domestica sono troppo alte perché ogni ripartizione dia lo stesso risultato, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Taxpresso non calcola l’imposta finché non sa quanto è stato pagato per ogni figlio.',
  },
  childcareAge: {
    en: 'Childcare by others (Kinderdrittbetreuungskostenabzug, 253): not counted for a child aged 15 or more on 31 December; the deduction is for children under 14.',
    fr: `Frais de garde par des tiers (Kinderdrittbetreuungskostenabzug, 253)${NB}: non comptés pour un enfant de 15 ans ou plus au 31 décembre${NB}; la déduction vaut pour les enfants de moins de 14 ans.`,
    de: 'Kinderdrittbetreuungskostenabzug (253): nicht gezählt für ein Kind, das am 31. Dezember 15 oder älter ist; der Abzug gilt für Kinder unter 14.',
    it: 'Spese di custodia da parte di terzi (Kinderdrittbetreuungskostenabzug, 253): non contate per un figlio di 15 anni o più al 31 dicembre; la deduzione vale per i figli sotto i 14 anni.',
  },
  childcareNoChild: {
    en: 'Childcare by others (Kinderdrittbetreuungskostenabzug, 253): not counted, no child under 14 living with you was given.',
    fr: `Frais de garde par des tiers (Kinderdrittbetreuungskostenabzug, 253)${NB}: non comptés, aucun enfant de moins de 14 ans vivant avec vous n’est indiqué.`,
    de: 'Kinderdrittbetreuungskostenabzug (253): nicht gezählt, es wurde kein Kind unter 14 Jahren angegeben, das bei dir lebt.',
    it: 'Spese di custodia da parte di terzi (Kinderdrittbetreuungskostenabzug, 253): non contate, non è stato indicato alcun figlio sotto i 14 anni che vive con te.',
  },
} satisfies Record<string, Text>;
