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
    en: 'Rounding: the base tax (impôt de base) is the one the canton’s tables print, to 5 centimes. Taxpresso rounds the cantonal tax (124 % of it) and the communal tax each to the nearest 5 centimes, as the guide’s examples do. A bill can still differ by a few centimes.',
    fr: `Arrondis${NB}: l’impôt de base est celui des tables du canton, à 5 centimes. Taxpresso arrondit l’impôt cantonal (124${NB}% de celui-ci) et l’impôt communal chacun aux 5 centimes les plus proches, comme les exemples des instructions générales. Un bordereau peut quand même différer de quelques centimes.`,
    de: 'Rundung: Die einfache Steuer (impôt de base) ist die aus den Tabellen des Kantons, auf 5 Rappen. Taxpresso rundet die Kantonssteuer (124 % davon) und die Gemeindesteuer je auf die nächsten 5 Rappen, wie die Beispiele der Wegleitung. Eine Rechnung kann trotzdem um einige Rappen abweichen.',
    it: 'Arrotondamento: l’imposta di base (impôt de base) è quella delle tabelle del Cantone, a 5 centesimi. Taxpresso arrotonda l’imposta cantonale (il 124 % di essa) e l’imposta comunale ciascuna ai 5 centesimi più vicini, come gli esempi delle istruzioni. Una fattura può comunque differire di qualche centesimo.',
  },
  amounts2026: {
    en: 'The guide for 2026 isn’t published yet. The amounts are those of the canton’s own table of deductions for 2026 and of its law; how each line works comes from the 2025 guide.',
    fr: `Les instructions générales 2026 ne sont pas encore publiées. Les montants sont ceux de l’aperçu des déductions 2026 du canton et de sa loi${NB}; le fonctionnement de chaque ligne vient des instructions 2025.`,
    de: 'Die Wegleitung für 2026 ist noch nicht veröffentlicht. Die Beträge stammen aus der Abzugsübersicht 2026 des Kantons und aus seinem Gesetz; wie jede Zeile funktioniert, steht in der Wegleitung 2025.',
    it: 'Le istruzioni per il 2026 non sono ancora pubblicate. Gli importi sono quelli della tabella delle deduzioni 2026 del Cantone e della sua legge; il funzionamento di ogni riga viene dalle istruzioni 2025.',
  },
  sharedScale: {
    en: 'Alternating custody without child support: the canton’s regulation gives the lower rate (splitting) to the parent with the higher net income. Taxpresso gives that parent the larger modest income deduction (line 7.1) too, and splits the rebate and the insurance limit per child in half like the child deduction. The texts don’t spell that out.',
    fr: `Garde alternée sans contribution d’entretien${NB}: le règlement du canton donne le taux réduit (splitting) au parent dont le revenu net est le plus élevé. Taxpresso lui donne aussi la déduction pour revenu modeste la plus élevée (chiffre 7.1), et partage par moitié, comme la déduction pour enfant, le rabais d’impôt et la limite d’assurance par enfant. Les textes ne le précisent pas.`,
    de: 'Alternierende Obhut ohne Unterhaltsbeiträge: Die Verordnung des Kantons gibt den tieferen Satz (splitting) dem Elternteil mit dem höheren Nettoeinkommen. Taxpresso gibt ihm auch den höheren Abzug für bescheidene Einkommen (Ziffer 7.1) und teilt den Steuerrabatt und die Versicherungslimite pro Kind hälftig, wie den Kinderabzug. Ausdrücklich steht das nicht in den Texten.',
    it: 'Custodia alternata senza contributi di mantenimento: il regolamento del Cantone dà l’aliquota ridotta (splitting) al genitore con il reddito netto più alto. Taxpresso gli dà anche la deduzione più alta per redditi modesti (cifra 7.1) e divide a metà, come la deduzione per figli, lo sconto d’imposta e il limite assicurativo per figlio. I testi non lo precisano.',
  },
  donationsBase: {
    en: 'Donations: the form takes 5 % of the net income before the medical costs (line 6.16). The law could be read as after them. Taxpresso follows the form.',
    fr: `Dons${NB}: le formulaire prend 5${NB}% du revenu net avant les frais médicaux (chiffre 6.16). La loi pourrait se lire comme après ceux-ci. Taxpresso suit le formulaire.`,
    de: 'Spenden: Das Formular nimmt 5 % des Nettoeinkommens vor den Krankheitskosten (Ziffer 6.16). Das Gesetz liesse sich so lesen, dass es danach ist. Taxpresso folgt dem Formular.',
    it: 'Donazioni: il modulo prende il 5 % del reddito netto prima delle spese mediche (cifra 6.16). La legge si potrebbe leggere come dopo queste. Taxpresso segue il modulo.',
  },
  partyCouple: {
    en: 'Political parties: the law and the guide give one amount (line 6.12); Taxpresso applies it once for the couple.',
    fr: `Partis politiques${NB}: la loi et les instructions donnent un seul montant (chiffre 6.12)${NB}; Taxpresso l’applique une fois pour le couple.`,
    de: 'Politische Parteien: Das Gesetz und die Wegleitung nennen einen Betrag (Ziffer 6.12); Taxpresso wendet ihn für das Ehepaar einmal an.',
    it: 'Partiti politici: la legge e le istruzioni indicano un solo importo (cifra 6.12); Taxpresso lo applica una volta per la coppia.',
  },
  trainingCouple: {
    en: 'Professional training: the law and the guide give one amount (line 6.14); Taxpresso applies it to each spouse.',
    fr: `Formation et perfectionnement${NB}: la loi et les instructions donnent un seul montant (chiffre 6.14)${NB}; Taxpresso l’applique à chaque conjoint.`,
    de: 'Berufliche Aus- und Weiterbildung: Das Gesetz und die Wegleitung nennen einen Betrag (Ziffer 6.14); Taxpresso wendet ihn auf jeden Ehegatten an.',
    it: 'Formazione professionale: la legge e le istruzioni indicano un solo importo (cifra 6.14); Taxpresso lo applica a ciascun coniuge.',
  },
  // Why the tax is not computed (unsupported).
  childAge: {
    en: 'The child deduction (line 7.2) depends on each child’s age on 31 December: 0 to 3, 4 to 13, or 14 and over. Say each child’s age.',
    fr: `La déduction pour enfant (chiffre 7.2) dépend de l’âge de chaque enfant au 31 décembre${NB}: 0 à 3 ans, 4 à 13 ans, ou 14 ans et plus. Indiquez l’âge de chaque enfant.`,
    de: 'Der Kinderabzug (Ziffer 7.2) hängt vom Alter jedes Kindes am 31. Dezember ab: 0 bis 3, 4 bis 13 oder 14 und älter. Sag das Alter jedes Kindes.',
    it: 'La deduzione per figli (cifra 7.2) dipende dall’età di ogni figlio al 31 dicembre: da 0 a 3, da 4 a 13, o 14 e più. Indica l’età di ogni figlio.',
  },
  childSupport: {
    en: 'Alternating custody (garde alternée): child support (contribution d’entretien) decides who counts the children, and without it, who earns more. Answer the question on child support.',
    fr: `Garde alternée${NB}: la contribution d’entretien décide qui compte les enfants, et sans elle, qui gagne le plus. Répondez à la question sur la contribution d’entretien.`,
    de: 'Alternierende Obhut (garde alternée): Die Unterhaltsbeiträge (contribution d’entretien) entscheiden, wer die Kinder zählt, und ohne sie, wer mehr verdient. Beantworte die Frage zu den Unterhaltsbeiträgen.',
    it: 'Custodia alternata (garde alternée): i contributi di mantenimento (contribution d’entretien) decidono chi conta i figli e, senza di essi, chi guadagna di più. Rispondi alla domanda sui contributi di mantenimento.',
  },
  earnsMore: {
    en: 'Alternating custody without child support: the parent with the higher net income has the lower rate (splitting). Say whether you or the other parent earns more.',
    fr: `Garde alternée sans contribution d’entretien${NB}: le parent dont le revenu net est le plus élevé a le taux réduit (splitting). Dites qui de vous ou de l’autre parent gagne le plus.`,
    de: 'Alternierende Obhut ohne Unterhaltsbeiträge: Der Elternteil mit dem höheren Nettoeinkommen hat den tieferen Satz (splitting). Sag, ob du oder der andere Elternteil mehr verdient.',
    it: 'Custodia alternata senza contributi di mantenimento: il genitore con il reddito netto più alto ha l’aliquota ridotta (splitting). Di’ se guadagni di più tu o l’altro genitore.',
  },
  marriedShared: {
    en: 'A married couple with a child in alternating custody with another parent: the documents Taxpresso has don’t say how the child counts for the couple. The tax is not computed.',
    fr: `Couple marié avec un enfant en garde alternée avec un autre parent${NB}: les documents dont dispose Taxpresso ne disent pas comment l’enfant compte pour le couple. L’impôt n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind in alternierender Obhut mit einem anderen Elternteil: Die Unterlagen, die Taxpresso hat, sagen nicht, wie das Kind für das Ehepaar zählt. Die Steuer wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio in custodia alternata con un altro genitore: i documenti che Taxpresso ha non dicono come il figlio conta per la coppia. L’imposta non è calcolata.',
  },
  childcarePays: {
    en: 'Childcare for a child who counts for the other parent (you pay child support): the documents don’t say whether you can deduct it. The tax is not computed.',
    fr: `Frais de garde d’un enfant qui compte pour l’autre parent (vous versez une contribution d’entretien)${NB}: les documents ne disent pas si vous pouvez les déduire. L’impôt n’est pas calculé.`,
    de: 'Kinderbetreuung für ein Kind, das beim anderen Elternteil zählt (du bezahlst Unterhaltsbeiträge): Die Unterlagen sagen nicht, ob du sie abziehen kannst. Die Steuer wird nicht berechnet.',
    it: 'Custodia di un figlio che conta per l’altro genitore (tu versi contributi di mantenimento): i documenti non dicono se puoi dedurla. L’imposta non è calcolata.',
  },
  childcareHalf: {
    en: 'Childcare (line 6.13) in alternating custody without child support: what you paid for a child is above half the limit, and the documents don’t say how the two parents share the limit. The tax is not computed.',
    fr: `Frais de garde (chiffre 6.13) en garde alternée sans contribution d’entretien${NB}: ce que vous avez payé pour un enfant dépasse la moitié de la limite, et les documents ne disent pas comment les deux parents se la partagent. L’impôt n’est pas calculé.`,
    de: 'Kinderbetreuung (Ziffer 6.13) bei alternierender Obhut ohne Unterhaltsbeiträge: Was du für ein Kind bezahlt hast, liegt über der Hälfte der Limite, und die Unterlagen sagen nicht, wie sich die Eltern die Limite teilen. Die Steuer wird nicht berechnet.',
    it: 'Custodia dei figli (cifra 6.13) con custodia alternata senza contributi di mantenimento: quanto hai pagato per un figlio supera la metà del limite, e i documenti non dicono come i due genitori si dividono il limite. L’imposta non è calcolata.',
  },
  childcareSplit: {
    en: 'Childcare (frais de garde, line 6.13) not computed: the limit is per child under 14 living with you. The costs you gave for the household are above one child’s limit, so how they split between your children decides the deduction. Taxpresso doesn’t compute the tax until it knows what was paid for each child.',
    fr: `Frais de garde (chiffre 6.13) non calculés${NB}: la limite est par enfant de moins de 14 ans vivant avec vous. Les frais indiqués pour le ménage dépassent la limite d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Taxpresso ne calcule pas l’impôt avant de savoir ce qui a été payé pour chaque enfant.`,
    de: 'Kinderbetreuungskosten (frais de garde, Ziffer 6.13) nicht berechnet: Die Limite gilt pro Kind unter 14 Jahren, das bei dir lebt. Die Kosten, die du für den Haushalt angegeben hast, liegen über der Limite für ein Kind, deshalb entscheidet ihre Aufteilung auf deine Kinder über den Abzug. Taxpresso berechnet die Steuer erst, wenn es weiss, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia (frais de garde, cifra 6.13) non calcolate: il limite è per figlio sotto i 14 anni che vive con te. Le spese che hai indicato per l’economia domestica superano il limite di un figlio, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Taxpresso non calcola l’imposta finché non sa quanto è stato pagato per ogni figlio.',
  },
  // What the engine assumed.
  pensions: {
    en: 'Pensions are counted as given. AVS/AI and pension fund pensions are taxed in full; for a life annuity (rente viagère), give only its taxable part, as your insurer’s statement shows it.',
    fr: `Les rentes sont comptées telles qu’indiquées. Les rentes AVS/AI et du 2e pilier sont imposées en entier${NB}; pour une rente viagère, indiquez seulement sa part imposable, comme l’attestation de l’assureur la donne.`,
    de: 'Renten werden so gezählt, wie angegeben. Renten der AHV/IV und der Pensionskasse werden voll besteuert; bei einer Leibrente (rente viagère) gib nur den steuerbaren Teil an, wie ihn die Bescheinigung deiner Versicherung zeigt.',
    it: 'Le rendite sono contate come indicate. Le rendite AVS/AI e della cassa pensione sono tassate per intero; per una rendita vitalizia (rente viagère), indica solo la parte imponibile, come risulta dall’attestazione del tuo assicuratore.',
  },
  allowances: {
    en: 'Allowances you described are put on line 1.42 (sickness, accident and disability). Military service (APG) and maternity benefits belong on line 1.41 with unemployment benefits. The tax is the same.',
    fr: `Les indemnités indiquées sont mises au chiffre 1.42 (maladie, accident, AI). Les allocations pour service militaire (APG) et de maternité vont au chiffre 1.41 avec l’assurance-chômage. L’impôt est le même.`,
    de: 'Die Entschädigungen, die du angegeben hast, stehen auf Ziffer 1.42 (Krankheit, Unfall, IV). Der Erwerbsersatz für Militärdienst (APG) und Mutterschaft gehört auf Ziffer 1.41, zur Arbeitslosenentschädigung. Die Steuer ist dieselbe.',
    it: 'Le indennità che hai indicato sono messe alla cifra 1.42 (malattia, infortunio, AI). Le indennità per servizio militare (APG) e maternità vanno alla cifra 1.41 con la disoccupazione. L’imposta è la stessa.',
  },
  childrenAtCharge: {
    en: 'Your children count as at your charge: you bear the main part of their upkeep. The lower rate for single parents (splitting) needs at least one of them to live with you.',
    fr: `Vos enfants comptent comme étant à votre charge${NB}: vous assumez pour l’essentiel leur entretien. Le taux réduit des familles monoparentales (splitting) suppose qu’au moins l’un d’eux vive avec vous.`,
    de: 'Deine Kinder zählen als von dir unterhalten: Du kommst zur Hauptsache für ihren Unterhalt auf. Der tiefere Satz für Alleinerziehende (splitting) setzt voraus, dass mindestens eines bei dir lebt.',
    it: 'I tuoi figli contano come a tuo carico: provvedi in misura essenziale al loro mantenimento. L’aliquota ridotta per le famiglie monoparentali (splitting) richiede che almeno uno di loro viva con te.',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (line 6.10).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (chiffre 6.10).`,
    de: 'Du bezahlst Unterhaltsbeiträge für Kinder: Die Kinder zählen beim Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (Ziffer 6.10).',
    it: 'Versi contributi di mantenimento per i figli: i figli contano per il genitore che li riceve, e tu deduci invece i contributi (cifra 6.10).',
  },
  childSupportReceived: {
    en: 'You receive child support: the children count in full for you, and the support is taxed (line 2.5).',
    fr: `Vous recevez une contribution d’entretien${NB}: les enfants comptent entièrement pour vous, et la contribution est imposable (chiffre 2.5).`,
    de: 'Du erhältst Unterhaltsbeiträge für Kinder: Die Kinder zählen voll bei dir, und die Beiträge werden besteuert (Ziffer 2.5).',
    it: 'Ricevi contributi di mantenimento per i figli: i figli contano interamente per te, e i contributi sono imponibili (cifra 2.5).',
  },
  sharedHalf: {
    en: 'Alternating custody without child support: each parent has half the child deduction. If a court ratified an agreement that splits it otherwise, that split applies instead.',
    fr: `Garde alternée sans contribution d’entretien${NB}: chaque parent a la moitié de la déduction pour enfant. Si une convention ratifiée par le juge la partage autrement, c’est ce partage qui vaut.`,
    de: 'Alternierende Obhut ohne Unterhaltsbeiträge: Jeder Elternteil hat die Hälfte des Kinderabzugs. Teilt ihn eine gerichtlich genehmigte Vereinbarung anders auf, gilt diese Aufteilung.',
    it: 'Custodia alternata senza contributi di mantenimento: ogni genitore ha la metà della deduzione per figli. Se una convenzione ratificata dal giudice la divide diversamente, vale quella ripartizione.',
  },
  partYear: {
    en: 'Travel and lunch are for a full year of 230 working days; for fewer days given, the yearly amounts are cut in proportion.',
    fr: `Les déplacements et les repas valent pour une année de 230 jours de travail${NB}; pour moins de jours indiqués, les montants annuels sont réduits en proportion.`,
    de: 'Fahrten und Mittagessen gelten für ein volles Jahr mit 230 Arbeitstagen; sind weniger Tage angegeben, werden die Jahresbeträge anteilmässig gekürzt.',
    it: 'Tragitto e pranzo valgono per un anno intero di 230 giorni di lavoro; se sono indicati meno giorni, gli importi annui sono ridotti in proporzione.',
  },
  // Part of a year (ne-2026-guide-depart-deces-pp p. 2, 5 and 6).
  partYearKept: {
    en: 'In Neuchâtel two limits stay a full year’s, as the canton’s own example shows: the minimum and the maximum of the flat professional costs, and the maximum for insurance premiums and savings interest.',
    fr: `A Neuchâtel, deux limites restent celles d’une année entière, comme le montre l’exemple du canton${NB}: le minimum et le maximum du forfait pour frais professionnels, et le maximum pour les primes d’assurances et les intérêts d’épargne.`,
    de: 'In Neuenburg bleiben zwei Grenzen die eines ganzen Jahres, wie das Beispiel des Kantons zeigt: Minimum und Maximum der Berufskostenpauschale und das Maximum für Versicherungsprämien und Sparzinsen.',
    it: 'A Neuchâtel due limiti restano quelli di un anno intero, come mostra l’esempio del Cantone: il minimo e il massimo del forfait per le spese professionali e il massimo per i premi assicurativi e gli interessi di risparmio.',
  },
  departurePaper: {
    en: 'The return for the year you leave can’t be made in Clic&Tax or sent through the canton’s Guichet unique: fill in the paper return and post it.',
    fr: `La déclaration de l’année du départ ne peut être ni remplie dans Clic&Tax ni envoyée par le Guichet unique${NB}: remplissez la déclaration sur papier et envoyez-la par la poste.`,
    de: 'Die Steuererklärung für das Jahr des Wegzugs kannst du weder in Clic&Tax ausfüllen noch über den Guichet unique des Kantons senden: Füll sie auf Papier aus und schick sie per Post.',
    it: 'La dichiarazione dell’anno della partenza non si può compilare in Clic&Tax né inviare tramite il Guichet unique del Cantone: compila quella cartacea e spediscila per posta.',
  },
  departureAges: {
    en: 'The child deduction goes by each child’s age on the day you leave, not on 31 December. If a child turns 4 or 14 between the two, give their age on the day you leave.',
    fr: `La déduction pour enfant dépend de l’âge de chaque enfant le jour de votre départ, pas au 31 décembre. Si un enfant fête ses 4 ou 14 ans entre les deux, indiquez son âge le jour du départ.`,
    de: 'Der Kinderabzug richtet sich nach dem Alter jedes Kindes am Tag deines Wegzugs, nicht am 31. Dezember. Wird ein Kind dazwischen 4 oder 14, gib sein Alter am Tag des Wegzugs an.',
    it: 'La deduzione per i figli dipende dall’età di ogni figlio il giorno della tua partenza, non il 31 dicembre. Se un figlio compie 4 o 14 anni nel frattempo, indica la sua età il giorno della partenza.',
  },
  daysCapped: {
    en: 'Travel to work counts at most 230 working days a year.',
    fr: `Les trajets comptent au plus 230 jours de travail par an.`,
    de: 'Der Arbeitsweg zählt höchstens 230 Arbeitstage pro Jahr.',
    it: 'Il tragitto casa-lavoro conta al massimo 230 giorni di lavoro all’anno.',
  },
  freeTransport: {
    en: 'Your employer provides transport to work (box F of the salary certificate): no travel costs.',
    fr: `Votre employeur fournit le transport (case F du certificat de salaire)${NB}: pas de frais de déplacement.`,
    de: 'Dein Arbeitgeber stellt den Transport zur Arbeit (Feld F des Lohnausweises): keine Fahrkosten.',
    it: 'Il tuo datore di lavoro fornisce il trasporto al lavoro (casella F del certificato di salario): nessuna spesa di trasferta.',
  },
  workFromHome: {
    en: 'Working from home: neither travel costs nor lunch away from home count for those days. For 2025 the canton gave a flat amount for telework (télétravail); Taxpresso has no document that gives one for 2026, so it doesn’t count one.',
    fr: `Télétravail${NB}: ni les frais de déplacement ni les repas pris à l’extérieur ne comptent pour ces jours. Pour 2025, le canton accordait un forfait pour le télétravail${NB}; Taxpresso n’a pas de document qui en donne un pour 2026 et n’en compte donc pas.`,
    de: 'Homeoffice: An diesen Tagen zählen weder Fahrkosten noch das Mittagessen auswärts. Für 2025 gab der Kanton eine Pauschale für Homeoffice (télétravail); Taxpresso hat keine Unterlage, die für 2026 eine nennt, und zählt deshalb keine.',
    it: 'Telelavoro (télétravail): per quei giorni non contano né le spese di trasferta né il pranzo fuori casa. Per il 2025 il Cantone concedeva un forfait per il telelavoro; Taxpresso non ha documenti che ne indichino uno per il 2026 e quindi non lo conta.',
  },
  actualCosts: {
    en: 'Other professional costs: your actual costs are higher than the flat amount and are used instead. Add a list of them to your return.',
    fr: `Autres frais professionnels${NB}: vos frais effectifs dépassent le forfait et le remplacent. Joignez-en la liste à votre déclaration.`,
    de: 'Übrige Berufskosten: Deine tatsächlichen Kosten sind höher als die Pauschale und zählen an ihrer Stelle. Leg deiner Steuererklärung eine Liste bei.',
    it: 'Altre spese professionali: le tue spese effettive superano il forfait e contano al suo posto. Allega un elenco alla tua dichiarazione.',
  },
  fullYear: {
    en: 'The flat professional costs are for a full year of full-time work. The canton’s regulation asks to reduce them for part of the year or part time, without saying by how much; Taxpresso doesn’t reduce them.',
    fr: `Le forfait pour frais professionnels vaut pour une année entière à plein temps. Le règlement du canton demande de le réduire pour une partie de l’année ou un temps partiel, sans dire de combien${NB}; Taxpresso ne le réduit pas.`,
    de: 'Die Pauschale für Berufskosten gilt für ein ganzes Jahr mit vollem Pensum. Die Verordnung des Kantons verlangt eine Kürzung bei einem Teil des Jahres oder Teilzeit, sagt aber nicht, um wie viel; Taxpresso kürzt sie nicht.',
    it: 'Il forfait per le spese professionali vale per un anno intero a tempo pieno. Il regolamento del Cantone chiede di ridurlo per una parte dell’anno o per il tempo parziale, senza dire di quanto; Taxpresso non lo riduce.',
  },
  wholeYear: {
    en: 'You lived in the same Neuchâtel commune all year. After a move between Neuchâtel communes, the tax is split between them by the time in each, which Taxpresso does not compute yet.',
    fr: `Vous avez habité la même commune neuchâteloise toute l’année. Après un déménagement entre communes neuchâteloises, l’impôt se répartit entre elles selon le temps passé dans chacune, ce que Taxpresso ne calcule pas encore.`,
    de: 'Du hast das ganze Jahr in derselben Neuenburger Gemeinde gewohnt. Nach einem Umzug zwischen Neuenburger Gemeinden wird die Steuer nach der Zeit in jeder Gemeinde aufgeteilt, was Taxpresso noch nicht berechnet.',
    it: 'Hai abitato nello stesso comune neocastellano per tutto l’anno. Dopo un trasloco tra comuni neocastellani, l’imposta si divide tra loro secondo il tempo passato in ciascuno, cosa che Taxpresso non calcola ancora.',
  },
  listedSecurities: {
    en: 'Accounts and securities are taken as accounts and listed securities. For Swiss shares not listed on a stock exchange, the canton takes 60 % off their value for the wealth tax (line 9), which is not applied here.',
    fr: `Les titres et placements sont comptés comme des comptes et des titres cotés. Pour les actions et parts sociales de sociétés suisses non cotées, le canton déduit 60${NB}% de leur valeur pour l’impôt sur la fortune (chiffre 9), ce qui n’est pas appliqué ici.`,
    de: 'Konten und Wertschriften werden als Konten und kotierte Wertschriften behandelt. Bei nicht kotierten Aktien von Schweizer Gesellschaften zieht der Kanton für die Vermögenssteuer 60 % des Werts ab (Ziffer 9), was hier nicht angewendet wird.',
    it: 'Conti e titoli sono considerati conti e titoli quotati. Per le azioni non quotate di società svizzere il Cantone toglie il 60 % del valore per l’imposta sulla sostanza (cifra 9), che qui non è applicato.',
  },
  churchVoluntary: {
    en: 'No church tax: in Neuchâtel the churches’ contribution (contribution ecclésiastique) is voluntary. The canton sends the churches’ bill with yours, and it isn’t in this calculation.',
    fr: `Pas d’impôt ecclésiastique${NB}: à Neuchâtel, la contribution ecclésiastique est volontaire. Le canton envoie la facture des Eglises avec la vôtre, et elle n’est pas dans ce calcul.`,
    de: 'Keine Kirchensteuer: In Neuenburg ist der Beitrag an die Kirchen (contribution ecclésiastique) freiwillig. Der Kanton verschickt die Rechnung der Kirchen mit deiner, sie ist in dieser Berechnung nicht enthalten.',
    it: 'Nessuna imposta di culto: a Neuchâtel il contributo alle Chiese (contribution ecclésiastique) è volontario. Il Cantone invia la fattura delle Chiese con la tua, e non è compresa in questo calcolo.',
  },
  lumpSumSingleParent: {
    en: 'Pension capital of a single parent: the rate is the one of 52 % of the lump sum, as the law’s income scale and the federal calculator have it for parents living with their children. The canton’s guide names only married couples.',
    fr: `Capital de prévoyance d’un parent seul${NB}: le taux est celui de 52${NB}% du capital, comme le prévoient le barème de la loi et le calculateur de la Confédération pour un parent qui vit avec ses enfants. Les instructions du canton ne nomment que les couples mariés.`,
    de: 'Kapitalleistung bei Alleinerziehenden: Es gilt der Satz von 52 % der Kapitalleistung, wie es die Einkommensskala des Gesetzes und der Rechner des Bundes für Eltern vorsehen, die mit ihren Kindern leben. Die Wegleitung des Kantons nennt nur Ehepaare.',
    it: 'Capitale di previdenza di un genitore solo: vale l’aliquota del 52 % del capitale, come prevedono la scala del reddito della legge e il calcolatore della Confederazione per un genitore che vive con i suoi figli. Le istruzioni del Cantone nominano solo i coniugi.',
  },
  // What is not in the calculation.
  dependents: {
    en: 'Not in this calculation: the deductions for a needy person you support (line 7.3), for costs linked to a disability (6.11), for life annuities and lasting charges (6.3) and for AVS contributions paid without working (6.7), which Taxpresso does not ask about yet.',
    fr: `Pas dans ce calcul${NB}: les déductions pour personne nécessiteuse à charge (chiffre 7.3), pour les frais liés à un handicap (6.11), pour les rentes viagères et charges durables (6.3) et pour les cotisations AVS versées sans activité lucrative (6.7), que Taxpresso ne demande pas encore.`,
    de: 'Nicht in dieser Berechnung: die Abzüge für eine bedürftige Person, die du unterstützt (Ziffer 7.3), für behinderungsbedingte Kosten (6.11), für Leibrenten und dauernde Lasten (6.3) und für AHV-Beiträge ohne Erwerbstätigkeit (6.7), nach denen Taxpresso noch nicht fragt.',
    it: 'Non comprese in questo calcolo: le deduzioni per una persona bisognosa che sostieni (cifra 7.3), per i costi legati a un handicap (6.11), per rendite vitalizie e oneri permanenti (6.3) e per i contributi AVS versati senza attività lucrativa (6.7), che Taxpresso non chiede ancora.',
  },
  transitDetails: {
    en: 'Travel to work not counted: give what the trip cost a year by public transport (2nd class).',
    fr: `Frais de déplacement non comptés${NB}: indiquez ce que le trajet a coûté par an en transports publics (2e classe).`,
    de: 'Arbeitsweg nicht gezählt: Gib an, was die Fahrt pro Jahr mit den öffentlichen Verkehrsmitteln (2. Klasse) gekostet hat.',
    it: 'Tragitto casa-lavoro non contato: indica quanto è costato il tragitto all’anno con i mezzi pubblici (2a classe).',
  },
  drivingDetails: {
    en: 'Travel to work by car or motorbike not counted: give the kilometres one way and the days driven, or, when public transport could be used, what it would have cost.',
    fr: `Trajets en voiture ou moto non comptés${NB}: indiquez les kilomètres aller et le nombre de jours, ou, si les transports publics pouvaient être utilisés, ce qu’ils auraient coûté.`,
    de: 'Arbeitsweg mit Auto oder Motorrad nicht gezählt: Gib die Kilometer für eine Strecke und die gefahrenen Tage an oder, wenn die öffentlichen Verkehrsmittel benutzt werden könnten, was sie gekostet hätten.',
    it: 'Tragitto con auto o moto non conteggiato: indica i chilometri di sola andata e i giorni percorsi oppure, se si potevano usare i mezzi pubblici, quanto sarebbero costati.',
  },
  childcareWork: {
    en: 'Childcare is deductible only when you work (or train, or receive an AI pension); for a married couple, both. It is not counted here.',
    fr: `Les frais de garde ne sont déductibles que si vous travaillez (ou suivez une formation, ou touchez une rente AI)${NB}; pour un couple marié, les deux. Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuung ist nur abziehbar, wenn du arbeitest (oder in Ausbildung bist oder eine IV-Rente erhältst); bei einem Ehepaar beide. Sie ist hier nicht gezählt.',
    it: 'La custodia dei figli è deducibile solo se lavori (o segui una formazione, o ricevi una rendita AI); per una coppia sposata, entrambi. Qui non è contata.',
  },
  childcareNotCounted: {
    en: 'Childcare (frais de garde, line 6.13) counts only for a child under 14 living with you: the costs you gave for another child are not counted.',
    fr: `Les frais de garde (chiffre 6.13) ne comptent que pour un enfant de moins de 14 ans vivant avec vous${NB}: les frais indiqués pour un autre enfant ne sont pas comptés.`,
    de: 'Kinderbetreuungskosten (frais de garde, Ziffer 6.13) zählen nur für ein Kind unter 14 Jahren, das bei dir lebt: Die Kosten, die du für ein anderes Kind angegeben hast, werden nicht gezählt.',
    it: 'Le spese di custodia (frais de garde, cifra 6.13) contano solo per un figlio sotto i 14 anni che vive con te: le spese che hai indicato per un altro figlio non sono contate.',
  },
  savingsAbove: {
    en: 'Interest on savings (line 6.8): the interest you gave is above the income of the accounts and securities (line 3.1), so only that income counts.',
    fr: `Intérêts des capitaux d’épargne (chiffre 6.8)${NB}: les intérêts indiqués dépassent le rendement des titres et placements (chiffre 3.1), seul ce rendement compte donc.`,
    de: 'Zinsen auf Sparkapitalien (Ziffer 6.8): Die Zinsen, die du angegeben hast, liegen über dem Ertrag der Konten und Wertschriften (Ziffer 3.1), deshalb zählt nur dieser Ertrag.',
    it: 'Interessi su capitali di risparmio (cifra 6.8): gli interessi che hai indicato superano il reddito di conti e titoli (cifra 3.1), quindi conta solo quel reddito.',
  },
  twoEarnerLoss: {
    en: 'Both spouses work (line 6.9): no deduction when a business makes a loss.',
    fr: `Déduction sur l’un des revenus du travail des conjoints (chiffre 6.9)${NB}: aucune quand une activité indépendante génère une perte.`,
    de: 'Abzug, wenn beide Ehegatten arbeiten (Ziffer 6.9): keiner, wenn eine selbständige Tätigkeit einen Verlust macht.',
    it: 'Deduzione quando entrambi i coniugi lavorano (cifra 6.9): nessuna se un’attività indipendente è in perdita.',
  },
  medicalBelow: {
    en: 'Medical costs: below 5 % of the net income (line 6.16), nothing is deductible.',
    fr: `Frais médicaux${NB}: en dessous de 5${NB}% du revenu net (chiffre 6.16), rien n’est déductible.`,
    de: 'Krankheitskosten: Unter 5 % des Nettoeinkommens (Ziffer 6.16) ist nichts abziehbar.',
    it: 'Spese di malattia: sotto il 5 % del reddito netto (cifra 6.16) nulla è deducibile.',
  },
  donationsMin: {
    en: 'Donations: under CHF 100 in the year, nothing is deductible.',
    fr: `Dons${NB}: en dessous de CHF 100 dans l’année, rien n’est déductible.`,
    de: 'Spenden: Unter CHF 100 im Jahr ist nichts abziehbar.',
    it: 'Donazioni: sotto CHF 100 nell’anno non è deducibile nulla.',
  },
} satisfies Record<string, Text>;
