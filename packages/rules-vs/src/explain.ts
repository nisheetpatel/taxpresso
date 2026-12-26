// Plain-words texts the engine attaches to a result (SPEC.md section 11b: second person, plain
// words, the official French term next to its gloss), so the assistant can explain without stating
// rules from memory.
import type { Text } from './types.js';

const NB = '\u00a0';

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
    en: 'Rounding: the income tax by the scale is the one the law’s own table gives, to 5 centimes. Taxpresso rounds each of the other taxes to the nearest 5 centimes, which the documents don’t state, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: l’impôt sur le revenu selon le barème est celui du tableau de la loi, à 5 centimes. Taxpresso arrondit chacun des autres impôts aux 5 centimes les plus proches, ce que les documents ne précisent pas${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die Einkommenssteuer nach Tarif ist die der Tabelle im Gesetz, auf 5 Rappen. Taxpresso rundet jede der anderen Steuern auf die nächsten 5 Rappen, was die Unterlagen nicht angeben, eine Rechnung kann also um einige Rappen abweichen.',
    it: 'Arrotondamento: l’imposta sul reddito secondo la tariffa è quella della tabella della legge, a 5 centesimi. Taxpresso arrotonda ciascuna delle altre imposte ai 5 centesimi più vicini, cosa che i documenti non indicano, quindi una fattura può differire di qualche centesimo.',
  },
  childAge: {
    en: 'Child deduction (2510): the law gives one amount “up to the age of six”, one “from six to 16” and one “from 16”. Taxpresso takes the middle one for a child of 6 to 15 on 31 December and the highest from 16. The tax office may read the year a child turns 6 or 16 differently.',
    fr: `Déduction pour enfants (2510)${NB}: la loi donne un montant «${NB}jusqu’à l’âge de six ans${NB}», un «${NB}de six ans à 16 ans${NB}» et un «${NB}dès l’âge de 16 ans${NB}». Taxpresso prend le deuxième pour un enfant de 6 à 15 ans au 31 décembre et le plus élevé dès 16 ans. L’autorité fiscale peut lire autrement l’année des 6 ou des 16 ans.`,
    de: 'Kinderabzug (2510): Das Gesetz nennt einen Betrag «bis zum Alter von 6 Jahren», einen «von 6 bis 16 Jahren» und einen «ab 16 Jahren». Taxpresso nimmt den mittleren für ein Kind, das am 31. Dezember 6 bis 15 Jahre alt ist, und den höchsten ab 16. Die Steuerverwaltung kann das Jahr, in dem ein Kind 6 oder 16 wird, anders lesen.',
    it: 'Deduzione per figli (2510): la legge prevede un importo «fino a sei anni», uno «da sei a 16 anni» e uno «dai 16 anni». Taxpresso prende il secondo per un figlio che al 31 dicembre ha da 6 a 15 anni e il più alto dai 16. L’autorità fiscale può leggere diversamente l’anno dei 6 o dei 16 anni.',
  },
  secondEarner: {
    en: 'Both spouses work (2520): the deduction is at most the lower of your two incomes from work. Taxpresso takes that income after its professional costs, as the federal calculator does; the law doesn’t say.',
    fr: `Activité des deux conjoints (2520)${NB}: la déduction ne dépasse pas le plus bas de vos deux revenus du travail. Taxpresso prend ce revenu après ses frais professionnels, comme le simulateur fédéral${NB}; la loi ne le précise pas.`,
    de: 'Erwerbstätigkeit beider Ehegatten (2520): Der Abzug ist höchstens so hoch wie das tiefere eurer beiden Erwerbseinkommen. Taxpresso nimmt dieses Einkommen nach den Berufskosten, wie der Steuerrechner des Bundes; das Gesetz sagt es nicht.',
    it: 'Attività di entrambi i coniugi (2520): la deduzione non supera il più basso dei vostri due redditi da lavoro. Taxpresso prende questo reddito dopo le spese professionali, come il simulatore federale; la legge non lo precisa.',
  },
  pensionerAlone: {
    en: 'AVS pensioner living alone: the law puts this deduction in its article on the canton’s tax only (LF art. 32 al. 3 let. d). Taxpresso takes it off for the commune’s tax too, as the federal calculator does, since both taxes rest on the same income (art. 176).',
    fr: `Rentière ou rentier AVS vivant seul${NB}: la loi place cette déduction dans l’article sur l’impôt cantonal seulement (LF art. 32 al. 3 let. d). Taxpresso la compte aussi pour l’impôt communal, comme le simulateur fédéral, puisque les deux impôts reposent sur le même revenu (art. 176).`,
    de: 'AHV-Rentnerin oder AHV-Rentner, allein lebend: Das Gesetz nennt diesen Abzug nur im Artikel zur Kantonssteuer (LF Art. 32 Abs. 3 lit. d). Taxpresso zählt ihn auch bei der Gemeindesteuer, wie der Steuerrechner des Bundes, da beide Steuern auf demselben Einkommen beruhen (Art. 176).',
    it: 'Persona pensionata AVS che vive sola: la legge mette questa deduzione solo nell’articolo sull’imposta cantonale (LF art. 32 cpv. 3 lett. d). Taxpresso la conta anche per l’imposta comunale, come il simulatore federale, dato che le due imposte si basano sullo stesso reddito (art. 176).',
  },
  carBands: {
    en: 'Car to work, more than 15,000 km a year: the guide gives a lower rate per km for each band without saying whether it applies to all the km or only to those above. Taxpresso applies it to all of them, which deducts less.',
    fr: `Voiture jusqu’au travail, plus de 15’000 km par an${NB}: le guide donne un tarif par km plus bas pour chaque tranche sans dire s’il vaut pour tous les km ou seulement pour ceux de la tranche. Taxpresso l’applique à tous, ce qui déduit moins.`,
    de: 'Auto zur Arbeit, mehr als 15’000 km pro Jahr: Die Wegleitung nennt für jede Stufe einen tieferen Ansatz pro km, ohne zu sagen, ob er für alle km gilt oder nur für die der Stufe. Taxpresso wendet ihn auf alle an, was weniger abzieht.',
    it: 'Auto per andare al lavoro, più di 15’000 km all’anno: le istruzioni danno per ogni fascia una tariffa al km più bassa senza dire se vale per tutti i km o solo per quelli della fascia. Taxpresso la applica a tutti, il che deduce meno.',
  },
  sharedOpen: {
    en: 'Child shared half and half: the documents don’t say how the extra amount from the third child, the CHF 90,000 off your wealth and the childcare limit are split. Taxpresso takes half of the first, and the other two in full for each parent.',
    fr: `Enfant partagé par moitié${NB}: les documents ne disent pas comment se partagent le supplément dès le troisième enfant, les CHF 90’000 déduits de la fortune et la limite des frais de garde. Taxpresso compte la moitié du premier, et les deux autres en entier pour chaque parent.`,
    de: 'Je zur Hälfte geteiltes Kind: Die Unterlagen sagen nicht, wie der Zuschlag ab dem dritten Kind, die CHF 90’000 Abzug vom Vermögen und die Grenze für die Kinderbetreuung aufgeteilt werden. Taxpresso nimmt vom ersten die Hälfte und die beiden anderen für jeden Elternteil voll.',
    it: 'Figlio diviso a metà: i documenti non dicono come si dividono il supplemento dal terzo figlio, i CHF 90’000 dedotti dalla sostanza e il limite per la custodia. Taxpresso prende metà del primo e gli altri due per intero per ciascun genitore.',
  },
  childcareLaw: {
    en: 'Childcare by others (2512) and looking after your own children (2512a): the law says the two can’t be added up (LF art. 29 al. 1 let. l), while the guide says they can, up to CHF 10,000 a child. Taxpresso follows the law and takes the higher one for each child.',
    fr: `Garde par des tiers (2512) et garde de vos propres enfants (2512a)${NB}: la loi dit que les deux ne se cumulent pas (LF art. 29 al. 1 let. l), alors que le guide l’admet jusqu’à CHF 10’000 par enfant. Taxpresso suit la loi et prend la plus élevée pour chaque enfant.`,
    de: 'Betreuung durch Dritte (2512) und Betreuung der eigenen Kinder (2512a): Das Gesetz sagt, dass die beiden nicht zusammengezählt werden (LF Art. 29 Abs. 1 lit. l), die Wegleitung lässt es bis CHF 10’000 pro Kind zu. Taxpresso folgt dem Gesetz und nimmt für jedes Kind den höheren Abzug.',
    it: 'Custodia da parte di terzi (2512) e custodia dei propri figli (2512a): la legge dice che le due non si sommano (LF art. 29 cpv. 1 lett. l), mentre le istruzioni lo ammettono fino a CHF 10’000 per figlio. Taxpresso segue la legge e prende la più alta per ogni figlio.',
  },
  // Why the tax is not computed (unsupported).
  childSupport: {
    en: 'Shared custody (autorité parentale commune): whether you receive or pay child support (contribution d’entretien) decides who counts the children. Answer the question on child support.',
    fr: `Garde partagée (autorité parentale commune)${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants. Répondez à la question sur la contribution d’entretien.`,
    de: 'Geteilte Obhut (gemeinsame elterliche Sorge): Ob du Unterhaltsbeiträge für Kinder erhältst oder bezahlst, entscheidet, wer die Kinder zählt. Beantworte die Frage zum Kinderunterhalt.',
    it: 'Custodia condivisa (autorité parentale commune): il fatto che tu riceva o versi alimenti per i figli decide chi conta i figli. Rispondi alla domanda sugli alimenti per i figli.',
  },
  marriedShared: {
    en: 'A married couple with a child shared with another parent: the documents Taxpresso has don’t say how the child counts for the couple. The tax is not computed.',
    fr: `Couple marié avec un enfant partagé avec un autre parent${NB}: les documents dont dispose Taxpresso ne disent pas comment l’enfant compte pour le couple. L’impôt n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind, das mit einem anderen Elternteil geteilt wird: Die Unterlagen, die Taxpresso hat, sagen nicht, wie das Kind für das Ehepaar zählt. Die Steuer wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio condiviso con un altro genitore: i documenti che Taxpresso ha non dicono come il figlio conta per la coppia. L’imposta non è calcolata.',
  },
  childBand: {
    en: 'The child deduction (2510) depends on each child’s age on 31 December. Say how old each child is.',
    fr: `La déduction pour enfants (2510) dépend de l’âge de chaque enfant au 31 décembre. Indiquez l’âge de chacun.`,
    de: 'Der Kinderabzug (2510) hängt vom Alter jedes Kindes am 31. Dezember ab. Sag, wie alt jedes Kind ist.',
    it: 'La deduzione per figli (2510) dipende dall’età di ogni figlio al 31 dicembre. Indica l’età di ciascuno.',
  },
  living: {
    en: 'Your tax depends on whether you live alone, as a couple without being married (union libre) or with others. Answer the question on who you live with.',
    fr: `Votre impôt dépend de votre situation${NB}: vivre seul, en union libre ou avec d’autres personnes. Répondez à la question sur votre ménage.`,
    de: 'Deine Steuer hängt davon ab, ob du allein, im Konkubinat (union libre) oder mit anderen lebst. Beantworte die Frage, mit wem du lebst.',
    it: 'La tua imposta dipende dal fatto che tu viva da solo, in unione libera (union libre) o con altri. Rispondi alla domanda su con chi vivi.',
  },
  referenceAge: {
    en: 'You receive an AVS or AI pension: whether you have reached the AVS reference age changes your tax. Answer that question.',
    fr: `Vous recevez une rente AVS ou AI${NB}: avoir atteint l’âge de référence AVS change votre impôt. Répondez à cette question.`,
    de: 'Du erhältst eine AHV- oder IV-Rente: Ob du das AHV-Referenzalter erreicht hast, ändert deine Steuer. Beantworte diese Frage.',
    it: 'Ricevi una rendita AVS o AI: aver raggiunto l’età di riferimento AVS cambia la tua imposta. Rispondi a questa domanda.',
  },
  wealthLimit: {
    en: 'Your taxes on wealth may be cut: when the canton’s and the commune’s taxes on your wealth and on what it earns pass 20 % of your net taxable income, the tax office lowers them itself (guide p. 48). Taxpresso does not work out that cut, so it gives no tax here. Use VSTax, or ask a fiduciary.',
    fr: `Vos impôts sur la fortune peuvent être réduits${NB}: quand les impôts cantonal et communal sur votre fortune et sur son rendement dépassent 20${NB}% de votre revenu net imposable, l’autorité fiscale les réduit d’office (guide p. 48). Taxpresso ne calcule pas cette réduction et ne donne donc pas d’impôt ici. Utilisez VSTax ou demandez à une fiduciaire.`,
    de: 'Deine Vermögenssteuern können sinken: Wenn die Kantons- und Gemeindesteuern auf deinem Vermögen und dessen Ertrag 20 % deines steuerbaren Nettoeinkommens übersteigen, senkt sie die Steuerverwaltung von sich aus (Wegleitung S. 48). Taxpresso berechnet diese Senkung nicht und gibt hier darum keine Steuer an. Nimm VSTax oder frag ein Treuhandbüro.',
    it: 'Le tue imposte sulla sostanza possono essere ridotte: quando le imposte cantonali e comunali sulla tua sostanza e sul suo reddito superano il 20 % del tuo reddito netto imponibile, l’autorità fiscale le riduce d’ufficio (istruzioni p. 48). Taxpresso non calcola questa riduzione e quindi qui non dà alcuna imposta. Usa VSTax o rivolgiti a un fiduciario.',
  },
  paysLiving: {
    en: 'A child in shared custody who lives with you while you pay child support: the documents don’t say who counts the child. The tax is not computed.',
    fr: `Enfant en garde partagée qui vit chez vous alors que vous versez une contribution d’entretien${NB}: les documents ne disent pas qui compte l’enfant. L’impôt n’est pas calculé.`,
    de: 'Ein Kind in geteilter Obhut, das bei dir lebt, während du Unterhalt bezahlst: Die Unterlagen sagen nicht, wer das Kind zählt. Die Steuer wird nicht berechnet.',
    it: 'Un figlio in custodia condivisa che vive con te mentre versi gli alimenti: i documenti non dicono chi conta il figlio. L’imposta non è calcolata.',
  },
  childcarePays: {
    en: 'Childcare for a child who counts for the other parent (you pay child support): the documents don’t say whether you can deduct it. The tax is not computed.',
    fr: `Frais de garde d’un enfant qui compte pour l’autre parent (vous versez une contribution d’entretien)${NB}: les documents ne disent pas si vous pouvez les déduire. L’impôt n’est pas calculé.`,
    de: 'Kinderbetreuung für ein Kind, das beim anderen Elternteil zählt (du bezahlst Unterhaltsbeiträge): Die Unterlagen sagen nicht, ob du sie abziehen kannst. Die Steuer wird nicht berechnet.',
    it: 'Custodia di un figlio che conta per l’altro genitore (tu versi alimenti): i documenti non dicono se puoi dedurla. L’imposta non è calcolata.',
  },
  childcareSplit: {
    en: 'Childcare: the limit is per child, so say how much was for each child.',
    fr: `Frais de garde${NB}: la limite est par enfant, indiquez donc le montant pour chacun.`,
    de: 'Kinderbetreuung: Die Grenze gilt pro Kind, gib also an, wie viel für jedes Kind war.',
    it: 'Custodia dei figli: il limite è per figlio, indica quindi l’importo per ciascuno.',
  },
  farDrive: {
    en: 'Car to work, more than 40,000 km a year: the guide gives no rate for it. The tax is not computed.',
    fr: `Voiture jusqu’au travail, plus de 40’000 km par an${NB}: le guide ne donne pas de tarif. L’impôt n’est pas calculé.`,
    de: 'Auto zur Arbeit, mehr als 40’000 km pro Jahr: Die Wegleitung nennt dafür keinen Ansatz. Die Steuer wird nicht berechnet.',
    it: 'Auto per andare al lavoro, più di 40’000 km all’anno: le istruzioni non danno alcuna tariffa. L’imposta non è calcolata.',
  },
  // What the engine assumed.
  pensions: {
    en: 'Pensions are counted as given, in full. For a life annuity (rente viagère) give only its taxable share, as your insurer’s statement shows it. A pension fund pension that began before 2002 can be taxed in part only (guide p. 36): tell the tax office if yours is one.',
    fr: `Les rentes sont comptées telles qu’indiquées, en entier. Pour une rente viagère, indiquez seulement sa part imposable, comme l’attestation de l’assureur la donne. Une rente du 2e pilier qui a commencé avant 2002 peut n’être imposée qu’en partie (guide p. 36)${NB}: signalez-le à l’autorité fiscale si c’est votre cas.`,
    de: 'Renten werden so gezählt, wie angegeben, und voll. Bei einer Leibrente gib nur den steuerbaren Anteil an, wie ihn die Bescheinigung deiner Versicherung zeigt. Eine Rente der Pensionskasse, die vor 2002 begonnen hat, kann nur teilweise steuerbar sein (Wegleitung S. 36): Melde es der Steuerverwaltung, wenn deine eine solche ist.',
    it: 'Le rendite sono contate come indicate, per intero. Per una rendita vitalizia (rente viagère) indica solo la quota imponibile, come risulta dall’attestazione del tuo assicuratore. Una rendita della cassa pensione iniziata prima del 2002 può essere tassata solo in parte (istruzioni p. 36): segnalalo all’autorità fiscale se è il tuo caso.',
  },
  childrenAtCharge: {
    en: 'Your children count as at your charge: a minor, or in apprenticeship or studies, and you mainly provide for them.',
    fr: `Vos enfants comptent comme à votre charge${NB}: mineurs, ou en apprentissage ou aux études, et vous assurez l’essentiel de leur entretien.`,
    de: 'Deine Kinder zählen als von dir unterhalten: minderjährig oder in Lehre oder Studium, und du kommst zur Hauptsache für sie auf.',
    it: 'I tuoi figli contano come a tuo carico: minorenni, in tirocinio o agli studi, e provvedi in misura essenziale al loro mantenimento.',
  },
  childSupportReceived: {
    en: 'You receive child support: the children count in full for you, and the support is taxed (code 1420).',
    fr: `Vous recevez une contribution d’entretien${NB}: les enfants comptent entièrement pour vous, et la contribution est imposable (code 1420).`,
    de: 'Du erhältst Unterhaltsbeiträge für Kinder: Die Kinder zählen voll bei dir, und die Beiträge werden besteuert (Code 1420).',
    it: 'Ricevi alimenti per i figli: i figli contano interamente per te, e gli alimenti sono imponibili (codice 1420).',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (code 2531).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (code 2531).`,
    de: 'Du bezahlst Unterhaltsbeiträge für Kinder: Die Kinder zählen beim Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (Code 2531).',
    it: 'Versi alimenti per i figli: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (codice 2531).',
  },
  sharedHalf: {
    en: 'Shared custody without child support: each parent has half the child deduction, half the insurance amount for the child and half the tax cut (LF art. 29, 31 and 32).',
    fr: `Garde partagée sans contribution d’entretien${NB}: chaque parent a la moitié de la déduction pour enfant, la moitié du montant d’assurance pour l’enfant et la moitié de l’abattement (LF art. 29, 31 et 32).`,
    de: 'Geteilte Obhut ohne Kinderunterhalt: Jeder Elternteil hat die Hälfte des Kinderabzugs, die Hälfte des Versicherungsbetrags für das Kind und die Hälfte der Steuerermässigung (LF Art. 29, 31 und 32).',
    it: 'Custodia condivisa senza alimenti: ciascun genitore ha metà della deduzione per figli, metà dell’importo assicurativo per il figlio e metà della riduzione d’imposta (LF art. 29, 31 e 32).',
  },
  freeTransport: {
    en: 'Your employer provides transport to work (box F of the salary certificate): no travel costs.',
    fr: `Votre employeur fournit le transport (case F du certificat de salaire)${NB}: pas de frais de déplacement.`,
    de: 'Dein Arbeitgeber stellt den Transport zur Arbeit (Feld F des Lohnausweises): keine Fahrkosten.',
    it: 'Il tuo datore di lavoro fornisce il trasporto al lavoro (casella F del certificato di salario): nessuna spesa di trasferta.',
  },
  workFromHome: {
    en: 'Working from home: neither travel costs nor lunch away from home count.',
    fr: `Télétravail${NB}: ni les frais de déplacement ni les repas hors du domicile ne comptent.`,
    de: 'Homeoffice: Es zählen weder Fahrkosten noch auswärtige Mittagessen.',
    it: 'Telelavoro: non contano né le spese di trasferta né i pasti fuori casa.',
  },
  daysCapped: {
    en: 'Driving to work counts at most 220 working days a year (guide p. 27).',
    fr: `Les trajets en voiture ou à moto comptent au plus 220 jours de travail par an (guide p. 27).`,
    de: 'Die Fahrt zur Arbeit zählt höchstens 220 Arbeitstage pro Jahr (Wegleitung S. 27).',
    it: 'Il tragitto in auto o moto conta al massimo 220 giorni di lavoro all’anno (istruzioni p. 27).',
  },
  canteen: {
    en: 'Your certificate shows a canteen or meal vouchers (box G): meals count at half the rate.',
    fr: `Votre certificat indique une cantine ou des bons de repas (case G)${NB}: les repas comptent à moitié.`,
    de: 'Dein Lohnausweis zeigt eine Kantine oder Essensgutscheine (Feld G): Mahlzeiten zählen zur Hälfte.',
    it: 'Il tuo certificato indica una mensa o buoni pasto (casella G): i pasti contano a metà.',
  },
  actualCosts: {
    en: 'Other professional costs: your actual costs are higher than the 3 % flat amount and are used instead. They need a list with the receipts.',
    fr: `Autres frais professionnels${NB}: vos frais effectifs dépassent le forfait de 3${NB}% et le remplacent. Ils demandent une liste avec les justificatifs.`,
    de: 'Übrige Berufskosten: Deine tatsächlichen Kosten sind höher als die Pauschale von 3 % und werden stattdessen verwendet. Sie brauchen eine Liste mit den Belegen.',
    it: 'Altre spese professionali: le tue spese effettive superano il forfait del 3 % e sono usate al suo posto. Serve un elenco con i giustificativi.',
  },
  securitiesFlat: {
    en: 'Costs of keeping securities (1800): the flat amount of 1 ‰ of your accounts and securities, at most CHF 1,000. It doesn’t cover private loans or shares in your own company: tell Taxpresso your actual costs if you have some.',
    fr: `Frais de gestion des titres (1800)${NB}: le forfait de 1${NB}‰ de vos comptes et titres, au plus CHF 1’000. Il ne couvre pas les prêts privés ni les participations dans votre propre société${NB}: indiquez vos frais effectifs si vous en avez.`,
    de: 'Kosten der Wertschriftenverwaltung (1800): die Pauschale von 1 ‰ deiner Konten und Wertschriften, höchstens CHF 1’000. Private Darlehen und Beteiligungen an der eigenen Firma deckt sie nicht: Gib deine tatsächlichen Kosten an, wenn du solche hast.',
    it: 'Spese di gestione dei titoli (1800): il forfait dell’1 ‰ dei tuoi conti e titoli, al massimo CHF 1’000. Non copre i prestiti privati né le quote della tua società: indica le spese effettive se ne hai.',
  },
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  ownChildcare: {
    en: 'Looking after your own children (2512a): for a parent alone working at most 80 %, or a couple at most 160 % together. You have to ask for it on the return.',
    fr: `Garde de vos propres enfants (2512a)${NB}: pour un parent seul qui travaille au plus à 80${NB}%, ou un couple au plus à 160${NB}% ensemble. Elle se demande dans la déclaration.`,
    de: 'Betreuung der eigenen Kinder (2512a): für einen alleinstehenden Elternteil mit höchstens 80 % Pensum oder ein Paar mit höchstens 160 % zusammen. Du musst sie in der Steuererklärung geltend machen.',
    it: 'Custodia dei propri figli (2512a): per un genitore solo che lavora al massimo all’80 %, o una coppia al massimo al 160 % insieme. Va chiesta nella dichiarazione.',
  },
  // What is not in the calculation.
  churchOpen: {
    en: 'Church tax (impôt de culte): your commune levies one, a small share of its own tax. Not counted until each adult says which church they belong to.',
    fr: `Impôt de culte${NB}: votre commune en prélève un, une petite part de son propre impôt. Pas compté tant que chaque adulte n’a pas indiqué son Église.`,
    de: 'Kirchensteuer (impôt de culte): Deine Gemeinde erhebt eine, einen kleinen Anteil ihrer eigenen Steuer. Nicht gezählt, bis jede erwachsene Person ihre Kirche angegeben hat.',
    it: 'Imposta di culto (impôt de culte): il tuo comune ne preleva una, una piccola parte della propria imposta. Non conteggiata finché ogni adulto non ha indicato la sua Chiesa.',
  },
  churchReformed: {
    en: 'Church tax (impôt de culte): your commune levies one. The federal calculator has it for the Roman Catholic church only, but the law lets it cover the Evangelical Reformed church too, so your bill could show a small share of the communal tax more. Not counted: ask your commune.',
    fr: `Impôt de culte${NB}: votre commune en prélève un. Le simulateur fédéral ne l’indique que pour l’Église catholique romaine, mais la loi permet qu’il vaille aussi pour l’Église réformée évangélique${NB}: votre bordereau pourrait comporter une petite part de l’impôt communal en plus. Pas compté${NB}: demandez à votre commune.`,
    de: 'Kirchensteuer (impôt de culte): Deine Gemeinde erhebt eine. Der Steuerrechner des Bundes nennt sie nur für die römisch-katholische Kirche, das Gesetz erlaubt sie aber auch für die evangelisch-reformierte: Auf deiner Rechnung könnte ein kleiner Anteil der Gemeindesteuer dazukommen. Nicht gezählt: Frag deine Gemeinde.',
    it: 'Imposta di culto (impôt de culte): il tuo comune ne preleva una. Il simulatore federale la indica solo per la Chiesa cattolica romana, ma la legge la permette anche per la Chiesa evangelica riformata: la tua fattura potrebbe contenere una piccola parte dell’imposta comunale in più. Non conteggiata: chiedi al tuo comune.',
  },
  notAsked: {
    en: 'Not in this calculation, as Taxpresso does not ask about it yet: another person you support (2511), boarding of a pupil (2513) or a student’s room (2514), caring for a relative (2515), an apprentice’s or student’s own income (2580), costs of a disability (2565 b), a birth or adoption allowance, a pensioner in a care home (EMS), shift work and weekly stays.',
    fr: `Pas dans ce calcul, car Taxpresso ne le demande pas encore${NB}: une autre personne à charge (2511), l’internat d’un élève (2513) ou le logement d’un étudiant (2514), l’aide à un proche (2515), le revenu d’un apprenti ou d’un étudiant (2580), les frais liés à un handicap (2565 b), l’allocation de naissance ou d’adoption, le séjour en EMS, le travail par équipe et le séjour hebdomadaire.`,
    de: 'Nicht in dieser Berechnung, da Taxpresso noch nicht danach fragt: eine weitere unterstützte Person (2511), das Internat (2513) oder das Zimmer eines Kindes in Ausbildung (2514), die Pflege von Angehörigen (2515), das eigene Einkommen von Lernenden oder Studierenden (2580), behinderungsbedingte Kosten (2565 b), eine Geburts- oder Adoptionszulage, der Aufenthalt im Pflegeheim (EMS), Schichtarbeit und Wochenaufenthalt.',
    it: 'Non compresi in questo calcolo, perché Taxpresso non li chiede ancora: un’altra persona a carico (2511), il convitto di un allievo (2513) o la camera di uno studente (2514), la cura di un familiare (2515), il reddito di un apprendista o studente (2580), le spese legate a una disabilità (2565 b), l’assegno di nascita o adozione, il soggiorno in casa di cura (EMS), il lavoro a turni e il soggiorno settimanale.',
  },
  transitDetails: {
    en: 'Travel to work not counted: give what the trip cost a year by public transport.',
    fr: `Frais de déplacement non comptés${NB}: indiquez ce que le trajet a coûté par an en transports publics.`,
    de: 'Arbeitsweg nicht gezählt: Gib an, was die Fahrt pro Jahr mit den öffentlichen Verkehrsmitteln gekostet hat.',
    it: 'Tragitto casa-lavoro non contato: indica quanto è costato il tragitto all’anno con i mezzi pubblici.',
  },
  drivingDetails: {
    en: 'Travel to work by car or motorbike not counted: give the kilometres one way and the days driven, or, when public transport could be used, what it would have cost.',
    fr: `Trajets en voiture ou à moto non comptés${NB}: indiquez les kilomètres aller et le nombre de jours, ou, si les transports publics pouvaient être utilisés, ce qu’ils auraient coûté.`,
    de: 'Arbeitsweg mit Auto oder Motorrad nicht gezählt: Gib die Kilometer für eine Strecke und die gefahrenen Tage an oder, wenn die öffentlichen Verkehrsmittel benutzt werden könnten, was sie gekostet hätten.',
    it: 'Tragitto in auto o moto non contato: indica i chilometri di sola andata e i giorni percorsi oppure, se si potevano usare i mezzi pubblici, quanto sarebbero costati.',
  },
  childcareWork: {
    en: 'Childcare by others counts only when you work (or train, or can’t earn for health reasons); for a married couple, both. It is not counted here.',
    fr: `La garde par des tiers ne compte que si vous travaillez (ou suivez une formation, ou êtes en incapacité de gain)${NB}; pour un couple marié, les deux. Elle n’est pas comptée ici.`,
    de: 'Betreuung durch Dritte zählt nur, wenn du arbeitest (oder in Ausbildung oder erwerbsunfähig bist); bei einem Ehepaar beide. Sie ist hier nicht gezählt.',
    it: 'La custodia da parte di terzi conta solo se lavori (o segui una formazione, o sei incapace al guadagno); per una coppia sposata, entrambi. Qui non è contata.',
  },
  childcareAway: {
    en: 'Childcare counts only for a child under 14 who lives with you: the rest is left out.',
    fr: `Les frais de garde ne comptent que pour un enfant de moins de 14 ans qui vit avec vous${NB}: le reste est laissé de côté.`,
    de: 'Kinderbetreuung zählt nur für ein Kind unter 14, das bei dir lebt: Der Rest bleibt weg.',
    it: 'La custodia conta solo per un figlio di meno di 14 anni che vive con te: il resto è escluso.',
  },
  medicalBelow: {
    en: 'Illness costs (2565): at 2 % of the net income or less, nothing is deductible.',
    fr: `Frais de maladie (2565)${NB}: jusqu’à 2${NB}% du revenu net, rien n’est déductible.`,
    de: 'Krankheitskosten (2565): Bis 2 % des Nettoeinkommens ist nichts abziehbar.',
    it: 'Spese di malattia (2565): fino al 2 % del reddito netto, nulla è deducibile.',
  },
} as const satisfies Record<string, Text>;
