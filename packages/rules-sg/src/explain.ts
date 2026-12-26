// Plain-words texts the engine attaches to a result (SPEC.md section 11b: second person, plain
// words, the official term next to its gloss), so Claude can explain without stating rules from
// memory.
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
    en: 'Rounding: the tax is computed on your taxable income rounded down to CHF 100, as the worked examples of the canton’s tax manual do (Steuerbuch, StB 66 Nr. 2), and the canton’s tariff gives the einfache Steuer (the tax at 100 percent) to the nearest 5 Rappen (kaufmännisch gerundet). The documents don’t say how the cantonal, communal and church taxes are rounded; Taxpresso rounds each tax to the nearest 5 centimes, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: l’impôt est calculé sur votre revenu imposable arrondi à la centaine de francs inférieure, comme dans les exemples du manuel fiscal du canton (Steuerbuch, StB 66 Nr. 2), et le tarif du canton donne l’impôt simple (einfache Steuer, l’impôt à 100${NB}%) aux 5 centimes les plus proches (kaufmännisch gerundet). Les documents ne disent pas comment les impôts cantonal, communal et ecclésiastique sont arrondis${NB}; Taxpresso arrondit chaque impôt aux 5 centimes les plus proches${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die Steuer wird auf deinem steuerbaren Einkommen berechnet, auf CHF 100 abgerundet, wie es die Rechenbeispiele im Steuerbuch des Kantons tun (Steuerbuch, StB 66 Nr. 2), und der Tarif des Kantons gibt die einfache Steuer (die Steuer zu 100 Prozent) auf die nächsten 5 Rappen an (kaufmännisch gerundet). Die Unterlagen sagen nicht, wie die Kantons-, Gemeinde- und Kirchensteuern gerundet werden; Taxpresso rundet jede Steuer auf die nächsten 5 Rappen, deshalb kann eine Rechnung um einige Rappen abweichen.',
    it: 'Arrotondamenti: l’imposta è calcolata sul tuo reddito imponibile arrotondato ai CHF 100 inferiori, come fanno gli esempi di calcolo del manuale fiscale del Cantone (Steuerbuch, StB 66 Nr. 2), e la tariffa del Cantone indica l’imposta semplice (einfache Steuer, l’imposta al 100 percento) ai 5 centesimi più vicini (kaufmännisch gerundet). I documenti non dicono come sono arrotondate le imposte cantonale, comunale e di culto; Taxpresso arrotonda ogni imposta ai 5 centesimi più vicini, quindi un conteggio può differire di qualche centesimo.',
  },
  otherFlatRounding: {
    en: 'Other professional costs (übrige Berufskosten, Form 4, 3.1): the flat amount is under its maximum, and the documents don’t say how 10 percent of the net salary is rounded; Taxpresso takes it to the nearest franc.',
    fr: `Autres frais professionnels (übrige Berufskosten, formulaire 4, 3.1)${NB}: le forfait est sous son maximum, et les documents ne disent pas comment 10${NB}% du salaire net est arrondi${NB}; Taxpresso l’arrondit au franc le plus proche.`,
    de: 'Übrige Berufskosten (Formular 4, 3.1): Die Pauschale liegt unter ihrem Höchstbetrag, und die Unterlagen sagen nicht, wie 10 Prozent des Nettolohns gerundet werden; Taxpresso nimmt sie auf den nächsten Franken.',
    it: 'Altre spese professionali (übrige Berufskosten, modulo 4, 3.1): il forfait è sotto il suo massimo, e i documenti non dicono come si arrotonda il 10 percento del salario netto; Taxpresso lo prende al franco più vicino.',
  },
  insuranceExtra: {
    en: 'Insurance premiums (Versicherungsprämien, 14): you get the higher maximum because no pension fund or pillar 3a contributions are deducted, as the guide and Form 6 word the rule. The law (StG Art. 45 Abs. 1 lit. g) refers to all the contributions of lit. d, which names the AHV/IV too; Taxpresso follows the guide.',
    fr: `Primes d’assurance (Versicherungsprämien, 14)${NB}: vous avez le maximum plus élevé parce qu’aucune cotisation à une caisse de pension ni au pilier 3a n’est déduite, comme le guide et le formulaire 6 formulent la règle. La loi (StG Art. 45 al. 1 let. g) renvoie à toutes les cotisations de la let. d, qui nomme aussi l’AVS/AI${NB}; Taxpresso suit le guide.`,
    de: 'Versicherungsprämien (14): Du erhältst den höheren Höchstbetrag, weil keine Beiträge an eine Pensionskasse oder die Säule 3a abgezogen werden, so wie die Wegleitung und das Formular 6 die Regel formulieren. Das Gesetz (StG Art. 45 Abs. 1 lit. g) verweist auf alle Beiträge von lit. d, das auch die AHV/IV nennt; Taxpresso folgt der Wegleitung.',
    it: 'Premi assicurativi (Versicherungsprämien, 14): hai il massimo più alto perché non sono dedotti contributi a una cassa pensione né al pilastro 3a, come le istruzioni e il modulo 6 formulano la regola. La legge (StG Art. 45 Abs. 1 lit. g) rimanda a tutti i contributi della lit. d, che nomina anche l’AVS/AI; Taxpresso segue le istruzioni.',
  },
  churchHalfNone: {
    en: 'Church tax (Kirchensteuer): only one of you is a member of a church. In a mixed marriage half the tax goes to each spouse’s church (StV Art. 2 Abs. 1); the ordinance doesn’t say what happens to the half of a spouse without a church, and Taxpresso levies no church tax on it.',
    fr: `Impôt ecclésiastique (Kirchensteuer)${NB}: un seul de vous est membre d’une Eglise. Dans un mariage mixte, la moitié de l’impôt va à l’Eglise de chaque conjoint (StV Art. 2 al. 1)${NB}; l’ordonnance ne dit pas ce qu’il advient de la moitié d’un conjoint sans Eglise, et Taxpresso n’y prélève pas d’impôt ecclésiastique.`,
    de: 'Kirchensteuer: Nur eine Person von euch ist Mitglied einer Kirche. In einer gemischten Ehe geht die halbe Steuer an die Kirche jeder Person (StV Art. 2 Abs. 1); die Verordnung sagt nicht, was mit der Hälfte einer Person ohne Kirche geschieht, und Taxpresso erhebt darauf keine Kirchensteuer.',
    it: 'Imposta di culto (Kirchensteuer): solo uno di voi è membro di una Chiesa. In un matrimonio misto metà dell’imposta va alla Chiesa di ciascun coniuge (StV Art. 2 Abs. 1); l’ordinanza non dice cosa succede alla metà di un coniuge senza Chiesa, e Taxpresso non vi preleva imposta di culto.',
  },
  churchFootnote3: {
    en: 'Church tax: the canton’s table marks your church area’s rate with footnote 3: parts of the area belong to a parish outside the canton (ausserkantonale Kirchgemeinde), whose rate is not in the table. Taxpresso uses the area’s rate; if you belong to the parish outside the canton, your church tax differs.',
    fr: `Impôt ecclésiastique${NB}: le tableau du canton marque le taux de votre paroisse de la note 3${NB}: des parties du territoire appartiennent à une paroisse d’un autre canton (ausserkantonale Kirchgemeinde), dont le taux n’est pas dans le tableau. Taxpresso utilise le taux de la paroisse${NB}; si vous appartenez à la paroisse de l’autre canton, votre impôt ecclésiastique diffère.`,
    de: 'Kirchensteuer: Die Tabelle des Kantons versieht den Satz deines Kirchgebiets mit Fussnote 3: Teile des Gebiets gehören zu einer ausserkantonalen Kirchgemeinde, deren Satz nicht in der Tabelle steht. Taxpresso verwendet den Satz des Gebiets; wenn du zur ausserkantonalen Kirchgemeinde gehörst, ist deine Kirchensteuer anders.',
    it: 'Imposta di culto: la tabella del Cantone segna l’aliquota del tuo territorio parrocchiale con la nota 3: parti del territorio appartengono a una parrocchia fuori dal Cantone (ausserkantonale Kirchgemeinde), la cui aliquota non è nella tabella. Taxpresso usa l’aliquota del territorio; se appartieni alla parrocchia fuori Cantone, la tua imposta di culto è diversa.',
  },
  churchFootnote4: {
    en: 'Church tax: the canton’s table marks your church area’s rate with footnote 4: larger parts of it belong to other parishes (Kirchgemeinden). Taxpresso uses the rate printed for the area; if you belong to another parish, your church tax differs.',
    fr: `Impôt ecclésiastique${NB}: le tableau du canton marque le taux de votre paroisse de la note 4${NB}: de grandes parties du territoire appartiennent à d’autres paroisses (Kirchgemeinden). Taxpresso utilise le taux imprimé pour ce territoire${NB}; si vous appartenez à une autre paroisse, votre impôt ecclésiastique diffère.`,
    de: 'Kirchensteuer: Die Tabelle des Kantons versieht den Satz deines Kirchgebiets mit Fussnote 4: Grössere Teile davon gehören zu anderen Kirchgemeinden. Taxpresso verwendet den für das Gebiet gedruckten Satz; wenn du zu einer anderen Kirchgemeinde gehörst, ist deine Kirchensteuer anders.',
    it: 'Imposta di culto: la tabella del Cantone segna l’aliquota del tuo territorio parrocchiale con la nota 4: parti più grandi di esso appartengono ad altre parrocchie (Kirchgemeinden). Taxpresso usa l’aliquota stampata per il territorio; se appartieni a un’altra parrocchia, la tua imposta di culto è diversa.',
  },
  twoEarnerAllowances: {
    en: 'Both spouses work (Zweiverdienerabzug, 17): one of you has allowances (unemployment or loss of earnings) but no salary. The law speaks of earned income (Erwerbseinkommen); Taxpresso counts such allowances as earned income.',
    fr: `Activité des deux conjoints (Zweiverdienerabzug, 17)${NB}: l’un de vous a des indemnités (chômage ou perte de gain) mais pas de salaire. La loi parle de revenu d’activité (Erwerbseinkommen)${NB}; Taxpresso compte ces indemnités comme revenu d’activité.`,
    de: 'Zweiverdienerabzug (17): Eine Person von euch hat Entschädigungen (Arbeitslosigkeit oder Erwerbsausfall), aber keinen Lohn. Das Gesetz spricht von Erwerbseinkommen; Taxpresso zählt solche Entschädigungen als Erwerbseinkommen.',
    it: 'Attività di entrambi i coniugi (Zweiverdienerabzug, 17): uno di voi ha indennità (disoccupazione o perdita di guadagno) ma nessun salario. La legge parla di reddito da attività lucrativa (Erwerbseinkommen); Taxpresso conta tali indennità come reddito da attività lucrativa.',
  },
  // Why the tax is not computed (unsupported).
  selfEmployed: {
    en: 'Self-employment (selbständige Erwerbstätigkeit, 2.1 and 2.2) is not supported yet: the tax is not computed.',
    fr: `L’activité indépendante (selbständige Erwerbstätigkeit, 2.1 et 2.2) n’est pas encore prise en charge${NB}: l’impôt n’est pas calculé.`,
    de: 'Selbständige Erwerbstätigkeit (2.1 und 2.2) wird noch nicht unterstützt: Die Steuer wird nicht berechnet.',
    it: 'L’attività indipendente (selbständige Erwerbstätigkeit, 2.1 e 2.2) non è ancora supportata: l’imposta non è calcolata.',
  },
  childSupport: {
    en: 'Joint custody with a parent you are not taxed with: whether you receive or pay child support (Unterhaltsbeiträge) decides who gets the child deduction (Kinderabzug). Answer the question on child support.',
    fr: `Autorité parentale conjointe avec un parent avec qui vous n’êtes pas taxé${NB}: recevoir ou verser une contribution d’entretien (Unterhaltsbeiträge) décide qui a la déduction pour enfant (Kinderabzug). Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge mit einem Elternteil, mit dem du nicht gemeinsam besteuert wirst: Ob du Unterhaltsbeiträge erhältst oder bezahlst, entscheidet, wer den Kinderabzug erhält. Beantworte die Frage zu den Unterhaltsbeiträgen.',
    it: 'Autorità parentale congiunta con un genitore con cui non sei tassato: ricevere o versare alimenti (Unterhaltsbeiträge) decide chi ha la deduzione per i figli (Kinderabzug). Rispondi alla domanda sugli alimenti.',
  },
  mainUpkeep: {
    en: 'Joint custody without child support: the child deduction goes to the parent who mainly bears the children’s upkeep; when you share it equally, the canton’s practice presumes it is the parent with the lower net income (Steuerbuch StB 48 Nr. 1). Say whether that is you.',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: la déduction pour enfant va au parent qui assume l’essentiel de l’entretien des enfants${NB}; si vous le partagez à parts égales, la pratique du canton présume que c’est le parent au revenu net le plus bas (Steuerbuch StB 48 Nr. 1). Dites si c’est vous.`,
    de: 'Gemeinsame elterliche Sorge ohne Unterhaltsbeiträge: Der Kinderabzug geht an den Elternteil, der überwiegend für den Unterhalt der Kinder aufkommt; wenn ihr ihn zu gleichen Teilen tragt, vermutet die Praxis des Kantons, dass es der Elternteil mit dem tieferen Nettoeinkommen ist (Steuerbuch StB 48 Nr. 1). Gib an, ob du das bist.',
    it: 'Autorità parentale congiunta senza alimenti: la deduzione per i figli va al genitore che provvede in prevalenza al mantenimento dei figli; quando lo dividete in parti uguali, la prassi del Cantone presume che sia il genitore con il reddito netto più basso (Steuerbuch StB 48 Nr. 1). Indica se sei tu.',
  },
  marriedShared: {
    en: 'A married couple with a child in joint custody with another parent: the documents Taxpresso has don’t say how the child counts for the couple. The tax is not computed.',
    fr: `Couple marié avec un enfant sous autorité parentale conjointe avec un autre parent${NB}: les documents dont dispose Taxpresso ne disent pas comment l’enfant compte pour le couple. L’impôt n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind in gemeinsamer Sorge mit einem anderen Elternteil: Die Unterlagen, die Taxpresso hat, sagen nicht, wie das Kind für das Ehepaar zählt. Die Steuer wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio sotto autorità parentale congiunta con un altro genitore: i documenti di cui Taxpresso dispone non dicono come il figlio conta per la coppia. L’imposta non è calcolata.',
  },
  childStage: {
    en: 'Child deduction (Kinderabzug): say for each child whether it is not yet of school age (before the 1 August after its fourth birthday) or in school or training. The two deductions differ.',
    fr: `Déduction pour enfant (Kinderabzug)${NB}: dites pour chaque enfant s’il n’a pas encore l’âge scolaire (avant le 1er août qui suit son quatrième anniversaire) ou s’il est à l’école ou en formation. Les deux déductions diffèrent.`,
    de: 'Kinderabzug: Gib für jedes Kind an, ob es noch nicht schulpflichtig ist (vor dem 1. August nach seinem vierten Geburtstag) oder in Schule oder Ausbildung. Die beiden Abzüge sind verschieden.',
    it: 'Deduzione per i figli (Kinderabzug): indica per ogni figlio se non è ancora in età scolastica (prima del 1° agosto successivo al suo quarto compleanno) o se è a scuola o in formazione. Le due deduzioni sono diverse.',
  },
  childMinor: {
    en: 'Wealth deduction for children (36.3): say whether each child in school or training was under 18 on 31 December. Only minor children count.',
    fr: `Déduction sur la fortune pour enfants (36.3)${NB}: dites si chaque enfant à l’école ou en formation avait moins de 18 ans au 31 décembre. Seuls les enfants mineurs comptent.`,
    de: 'Vermögensabzug für Kinder (36.3): Gib an, ob jedes Kind in Schule oder Ausbildung am 31. Dezember unter 18 war. Nur minderjährige Kinder zählen.',
    it: 'Deduzione sulla sostanza per i figli (36.3): indica se ogni figlio a scuola o in formazione aveva meno di 18 anni al 31 dicembre. Contano solo i figli minorenni.',
  },
  motorbikeRate: {
    en: 'Travel to work by motorbike without usable public transport: the canton’s practice (Steuerbuch StB 39 Nr. 3) and the 2025 guide give the same rate per km as for a car, while the ordinance (StV Art. 18 Abs. 3) refers to the federal rates, which are lower for motorbikes. The documents disagree: the tax is not computed.',
    fr: `Trajet en moto sans transports publics utilisables${NB}: la pratique du canton (Steuerbuch StB 39 Nr. 3) et le guide 2025 donnent le même taux par km que pour une voiture, alors que l’ordonnance (StV Art. 18 al. 3) renvoie aux taux fédéraux, plus bas pour les motos. Les documents divergent${NB}: l’impôt n’est pas calculé.`,
    de: 'Arbeitsweg mit dem Motorrad ohne nutzbare öffentliche Verkehrsmittel: Die Praxis des Kantons (Steuerbuch StB 39 Nr. 3) und die Wegleitung 2025 geben denselben Kilometeransatz wie für ein Auto, während die Verordnung (StV Art. 18 Abs. 3) auf die Ansätze des Bundes verweist, die für Motorräder tiefer sind. Die Unterlagen widersprechen sich: Die Steuer wird nicht berechnet.',
    it: 'Tragitto in moto senza mezzi pubblici utilizzabili: la prassi del Cantone (Steuerbuch StB 39 Nr. 3) e le istruzioni 2025 indicano la stessa aliquota per km di un’auto, mentre l’ordinanza (StV Art. 18 Abs. 3) rimanda alle aliquote federali, che sono più basse per le moto. I documenti sono in disaccordo: l’imposta non è calcolata.',
  },
  churchOther: {
    en: 'Church tax of another religious community (for example the Jewish community, jüdische Gemeinde): its rate is not in the canton’s table. It is left out: it comes on top of the tax shown; your community can tell you its rate.',
    fr: `Impôt d’une autre communauté religieuse (par exemple la communauté juive, jüdische Gemeinde)${NB}: son taux n’est pas dans le tableau du canton. Il n’est pas compté${NB}: il s’ajoute à l’impôt affiché${NB}; votre communauté peut vous donner son taux.`,
    de: 'Kirchensteuer einer anderen Religionsgemeinschaft (zum Beispiel der jüdischen Gemeinde): Ihr Satz steht nicht in der Tabelle des Kantons. Sie ist nicht mitgerechnet: Sie kommt zur angezeigten Steuer dazu; deine Gemeinschaft kann dir ihren Satz nennen.',
    it: 'Imposta di un’altra comunità religiosa (per esempio la comunità ebraica, jüdische Gemeinde): la sua aliquota non è nella tabella del Cantone. Non è compresa: si aggiunge all’imposta indicata; la tua comunità può dirti la sua aliquota.',
  },
  childcareSplit: {
    en: 'Childcare by third parties (Kinderbetreuungskosten bei Drittbetreuung, 16.2) not computed: the limit is per child under 14 (StG Art. 45 Abs. 1 lit. h), and the costs you gave for the household are too high for every split between your children to give the same deduction. Taxpresso doesn’t compute the tax until it knows what was paid for each child.',
    fr: `Frais de garde par des tiers (Kinderbetreuungskosten bei Drittbetreuung, 16.2) non calculés${NB}: la limite est par enfant de moins de 14 ans (StG Art. 45 al. 1 let. h), et les frais indiqués pour le ménage sont trop élevés pour que toute répartition entre vos enfants donne la même déduction. Taxpresso ne calcule pas l’impôt avant de savoir ce qui a été payé pour chaque enfant.`,
    de: 'Kinderbetreuungskosten bei Drittbetreuung (16.2) nicht berechnet: Die Grenze gilt pro Kind unter 14 (StG Art. 45 Abs. 1 lit. h), und die Kosten, die du für den Haushalt angegeben hast, sind zu hoch, als dass jede Aufteilung auf deine Kinder denselben Abzug ergäbe. Taxpresso berechnet die Steuer erst, wenn bekannt ist, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia da parte di terzi (Kinderbetreuungskosten bei Drittbetreuung, 16.2) non calcolate: il limite è per figlio di meno di 14 anni (StG Art. 45 Abs. 1 lit. h), e le spese che hai indicato per l’economia domestica sono troppo alte perché ogni ripartizione tra i tuoi figli dia la stessa deduzione. Taxpresso non calcola l’imposta finché non sa quanto è stato pagato per ogni figlio.',
  },
  childcareNoChild: {
    en: 'Childcare by third parties (Kinderbetreuungskosten bei Drittbetreuung, 16.2): not counted, no child under 14 who lives with you and counts for you was given.',
    fr: `Frais de garde par des tiers (Kinderbetreuungskosten bei Drittbetreuung, 16.2)${NB}: non comptés, aucun enfant de moins de 14 ans vivant avec vous et compté pour vous n’est indiqué.`,
    de: 'Kinderbetreuungskosten bei Drittbetreuung (16.2): nicht gezählt, es wurde kein Kind unter 14 angegeben, das bei dir lebt und für dich zählt.',
    it: 'Spese di custodia da parte di terzi (Kinderbetreuungskosten bei Drittbetreuung, 16.2): non contate, non è stato indicato nessun figlio di meno di 14 anni che vive con te e conta per te.',
  },
  educationScholarships: {
    en: 'Children’s education costs with scholarships (Stipendien, 23.3): the law reduces the deduction by the scholarships (StG Art. 48 Abs. 1 lit. a), while Form 10 takes them off the costs before the excess and the maximum, and here the two give different amounts. The documents disagree: the tax is not computed.',
    fr: `Frais de formation des enfants avec bourses (Stipendien, 23.3)${NB}: la loi réduit la déduction des bourses (StG Art. 48 al. 1 let. a), alors que le formulaire 10 les retire des frais avant la franchise et le maximum, et ici les deux donnent des montants différents. Les documents divergent${NB}: l’impôt n’est pas calculé.`,
    de: 'Ausbildungskosten der Kinder mit Stipendien (23.3): Das Gesetz kürzt den Abzug um die Stipendien (StG Art. 48 Abs. 1 lit. a), während das Formular 10 sie vor dem Selbstbehalt und dem Höchstbetrag von den Kosten abzieht, und hier ergeben die beiden verschiedene Beträge. Die Unterlagen widersprechen sich: Die Steuer wird nicht berechnet.',
    it: 'Spese di formazione dei figli con borse di studio (Stipendien, 23.3): la legge riduce la deduzione delle borse (StG Art. 48 Abs. 1 lit. a), mentre il modulo 10 le toglie dalle spese prima della franchigia e del massimo, e qui i due danno importi diversi. I documenti sono in disaccordo: l’imposta non è calcolata.',
  },
  // What the engine assumed.
  wholeYear: {
    en: 'The commune where you lived on 31 December taxes the whole year; a move inside St. Gallen does not split the communal tax.',
    fr: `La commune où vous habitiez au 31 décembre impose toute l’année${NB}; un déménagement à l’intérieur de Saint-Gall ne partage pas l’impôt communal.`,
    de: 'Die Gemeinde, in der du am 31. Dezember gewohnt hast, besteuert das ganze Jahr; ein Umzug innerhalb von St. Gallen teilt die Gemeindesteuer nicht auf.',
    it: 'Il comune in cui abitavi il 31 dicembre tassa l’intero anno; un trasloco all’interno di San Gallo non divide l’imposta comunale.',
  },
  fullYear: {
    en: 'You were taxable in St. Gallen for the whole year. If you arrived from abroad or left Switzerland during it, say when: the tax is then worked out for your time here.',
    fr: `Vous étiez imposable à Saint-Gall toute l’année. Si vous êtes arrivé de l’étranger ou avez quitté la Suisse en cours d’année, dites quand${NB}: l’impôt est alors calculé pour votre période ici.`,
    de: 'Du warst das ganze Jahr in St. Gallen steuerpflichtig. Wenn du während des Jahres aus dem Ausland gekommen bist oder die Schweiz verlassen hast, sag wann: Die Steuer wird dann für deine Zeit hier berechnet.',
    it: 'Eri tassato a San Gallo per tutto l’anno. Se durante l’anno sei arrivato dall’estero o hai lasciato la Svizzera, di’ quando: l’imposta è allora calcolata per il tuo periodo qui.',
  },
  pensions: {
    en: 'Pensions (Renten und Pensionen, 3.2) are counted as given, at their taxable amount: a pension fund pension that began before 2002, from a pension relationship that existed before 1985, is taxable at 80 percent only.',
    fr: `Les rentes (Renten und Pensionen, 3.2) sont comptées telles que données, pour leur montant imposable${NB}: une rente de caisse de pension qui a commencé avant 2002, d’un rapport de prévoyance existant avant 1985, n’est imposable qu’à 80${NB}%.`,
    de: 'Renten und Pensionen (3.2) werden wie angegeben gezählt, mit ihrem steuerbaren Betrag: Eine Pensionskassenrente, die vor 2002 begonnen hat, aus einem Vorsorgeverhältnis, das vor 1985 bestand, ist nur zu 80 Prozent steuerbar.',
    it: 'Le rendite (Renten und Pensionen, 3.2) sono contate come indicate, per il loro importo imponibile: una rendita della cassa pensione iniziata prima del 2002, da un rapporto di previdenza esistente prima del 1985, è imponibile solo all’80 percento.',
  },
  sideOnly: {
    en: 'A side job without a main job: the guide (p. 25) says that people without a main job get no flat costs for a side job (Nebenerwerb, Form 4, 5.1) and refers them to "the deductions of Ziffer 1 to 5"; Taxpresso counts the job as your main job (Haupterwerb, 1.1), with the usual professional costs (Form 4, 1 to 3).',
    fr: `Une activité accessoire sans activité principale\u00a0: le guide (p. 25) dit que les personnes sans activité principale n’ont pas le forfait de l’activité accessoire (Nebenerwerb, formulaire 4, 5.1) et les renvoie «\u00a0aux déductions des chiffres 1 à 5\u00a0»\u00a0; Taxpresso compte cette activité comme activité principale (Haupterwerb, 1.1), avec les frais professionnels habituels (formulaire 4, 1 à 3).`,
    de: 'Ein Nebenerwerb ohne Haupterwerb: Die Wegleitung (S. 25) sagt, dass Personen ohne Haupterwerb keine Pauschale für den Nebenerwerb erhalten (Formular 4, 5.1), und verweist sie auf «die Abzüge der Ziffer 1 bis 5»; Taxpresso zählt die Stelle als deinen Haupterwerb (1.1), mit den üblichen Berufskosten (Formular 4, 1 bis 3).',
    it: 'Un’attività accessoria senza attività principale: le istruzioni (p. 25) dicono che le persone senza attività principale non hanno il forfait per l’attività accessoria (Nebenerwerb, modulo 4, 5.1) e le rimandano alle «deduzioni delle cifre da 1 a 5»; Taxpresso conta l’impiego come la tua attività principale (Haupterwerb, 1.1), con le solite spese professionali (modulo 4, da 1 a 3).',
  },
  freeTransport: {
    en: 'Your employer provides the transport to work (salary certificate, box F): no travel costs.',
    fr: `Votre employeur fournit le transport jusqu’au travail (certificat de salaire, case F)${NB}: pas de frais de déplacement.`,
    de: 'Dein Arbeitgeber stellt den Transport zur Arbeit (Lohnausweis, Feld F): keine Fahrkosten.',
    it: 'Il tuo datore di lavoro fornisce il trasporto al lavoro (certificato di salario, casella F): nessuna spesa di trasferta.',
  },
  bikeFlat: {
    en: 'Bike, moped or small motorbike (yellow plate): the yearly flat amount, given that the walk to work or to the next stop takes more than 10 minutes (Steuerbuch StB 39 Nr. 3).',
    fr: `Vélo, cyclomoteur ou petite moto (plaque jaune)${NB}: le forfait annuel, si le trajet à pied jusqu’au travail ou à l’arrêt le plus proche prend plus de 10 minutes (Steuerbuch StB 39 Nr. 3).`,
    de: 'Velo, Mofa oder Kleinmotorrad (gelbes Kontrollschild): die Jahrespauschale, sofern der Fussweg zur Arbeit oder zur nächsten Haltestelle mehr als 10 Minuten dauert (Steuerbuch StB 39 Nr. 3).',
    it: 'Bicicletta, ciclomotore o piccola moto (targa gialla): il forfait annuo, se il percorso a piedi fino al lavoro o alla fermata più vicina richiede più di 10 minuti (Steuerbuch StB 39 Nr. 3).',
  },
  workFromHome: {
    en: 'Working from home: no travel and no meal costs for those days.',
    fr: `Télétravail${NB}: pas de frais de déplacement ni de repas pour ces jours.`,
    de: 'Homeoffice: keine Fahr- und Verpflegungskosten für diese Tage.',
    it: 'Telelavoro: nessuna spesa di trasferta né di pasti per quei giorni.',
  },
  childSupportReceived: {
    en: 'Joint custody, you receive child support: the children count for you (child deduction, Vollsplitting when they live with you).',
    fr: `Autorité parentale conjointe, vous recevez une contribution d’entretien${NB}: les enfants comptent pour vous (déduction pour enfant, Vollsplitting s’ils vivent avec vous).`,
    de: 'Gemeinsame elterliche Sorge, du erhältst Unterhaltsbeiträge: Die Kinder zählen für dich (Kinderabzug, Vollsplitting, wenn sie bei dir leben).',
    it: 'Autorità parentale congiunta, ricevi alimenti: i figli contano per te (deduzione per i figli, Vollsplitting se vivono con te).',
  },
  childSupportPaid: {
    en: 'Joint custody, you pay child support: you deduct the support you pay (12.2) and the children count for the other parent.',
    fr: `Autorité parentale conjointe, vous versez une contribution d’entretien${NB}: vous déduisez ce que vous versez (12.2) et les enfants comptent pour l’autre parent.`,
    de: 'Gemeinsame elterliche Sorge, du bezahlst Unterhaltsbeiträge: Du ziehst die Beiträge ab, die du bezahlst (12.2), und die Kinder zählen für den anderen Elternteil.',
    it: 'Autorità parentale congiunta, versi alimenti: deduci gli alimenti che versi (12.2) e i figli contano per l’altro genitore.',
  },
  mainUpkeepYes: {
    en: 'Joint custody without child support: you mainly bear the children’s upkeep, so they count for you.',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: vous assumez l’essentiel de l’entretien des enfants, ils comptent donc pour vous.`,
    de: 'Gemeinsame elterliche Sorge ohne Unterhaltsbeiträge: Du kommst überwiegend für den Unterhalt der Kinder auf, darum zählen sie für dich.',
    it: 'Autorità parentale congiunta senza alimenti: provvedi in prevalenza al mantenimento dei figli, quindi contano per te.',
  },
  mainUpkeepNo: {
    en: 'Joint custody without child support: the other parent mainly bears the children’s upkeep, so they count for the other parent.',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: l’autre parent assume l’essentiel de l’entretien des enfants, ils comptent donc pour lui.`,
    de: 'Gemeinsame elterliche Sorge ohne Unterhaltsbeiträge: Der andere Elternteil kommt überwiegend für den Unterhalt der Kinder auf, darum zählen sie für den anderen Elternteil.',
    it: 'Autorità parentale congiunta senza alimenti: l’altro genitore provvede in prevalenza al mantenimento dei figli, quindi contano per l’altro genitore.',
  },
  childNotWithYou: {
    en: 'A child who does not live with you still gets the child deduction when you mainly bear its upkeep, but gives neither Vollsplitting nor the childcare deduction.',
    fr: `Un enfant qui ne vit pas avec vous donne la déduction pour enfant si vous assumez l’essentiel de son entretien, mais ni le Vollsplitting ni la déduction pour frais de garde.`,
    de: 'Für ein Kind, das nicht bei dir lebt, erhältst du trotzdem den Kinderabzug, wenn du überwiegend für seinen Unterhalt aufkommst, aber weder das Vollsplitting noch den Kinderbetreuungsabzug.',
    it: 'Un figlio che non vive con te dà comunque la deduzione per i figli quando provvedi in prevalenza al suo mantenimento, ma non dà né il Vollsplitting né la deduzione per la custodia.',
  },
  childrenAtCharge: {
    en: 'The children you listed are those whose upkeep you mainly bear and for whom you pay no child support (the conditions of the child deduction).',
    fr: `Les enfants indiqués sont ceux dont vous assumez l’essentiel de l’entretien et pour qui vous ne versez pas de contribution d’entretien (les conditions de la déduction pour enfant).`,
    de: 'Die Kinder, die du aufgeführt hast, sind jene, für deren Unterhalt du überwiegend aufkommst und für die du keine Unterhaltsbeiträge bezahlst (die Bedingungen des Kinderabzugs).',
    it: 'I figli che hai indicato sono quelli al cui mantenimento provvedi in prevalenza e per i quali non versi alimenti (le condizioni della deduzione per i figli).',
  },
  churchMixed: {
    en: 'Church tax in a mixed marriage: half the tax goes to each spouse’s church (StV Art. 2 Abs. 1). Either of you can ask for it to follow the whole family’s membership instead (Abs. 2); Taxpresso does not compute that.',
    fr: `Impôt ecclésiastique dans un mariage mixte${NB}: la moitié de l’impôt va à l’Eglise de chaque conjoint (StV Art. 2 al. 1). Chacun de vous peut demander qu’il suive plutôt l’appartenance de toute la famille (al. 2)${NB}; Taxpresso ne le calcule pas.`,
    de: 'Kirchensteuer in einer gemischten Ehe: Die halbe Steuer geht an die Kirche jeder Person (StV Art. 2 Abs. 1). Jede Person von euch kann verlangen, dass sie stattdessen der Zugehörigkeit der ganzen Familie folgt (Abs. 2); Taxpresso berechnet das nicht.',
    it: 'Imposta di culto in un matrimonio misto: metà dell’imposta va alla Chiesa di ciascun coniuge (StV Art. 2 Abs. 1). Ognuno di voi può chiedere che segua invece l’appartenenza di tutta la famiglia (Abs. 2); Taxpresso non lo calcola.',
  },
  childcareMeals: {
    en: 'Childcare (16.2) is counted as you gave it: meals are not care costs, and when the bill does not show them apart, CHF 8 a day comes off (guide p. 28). Give the amount without meals.',
    fr: `Les frais de garde (16.2) sont comptés tels que donnés\u00a0: les repas ne sont pas des frais de garde, et si la facture ne les indique pas à part, CHF 8 par jour sont retirés (guide p. 28). Indiquez le montant sans les repas.`,
    de: 'Kinderbetreuung (16.2) wird so gezählt, wie du sie angegeben hast: Mahlzeiten sind keine Betreuungskosten, und wenn die Rechnung sie nicht separat ausweist, werden CHF 8 pro Tag abgezogen (Wegleitung S. 28). Gib den Betrag ohne Mahlzeiten an.',
    it: 'Le spese di custodia (16.2) sono contate come le hai indicate: i pasti non sono spese di custodia, e quando la fattura non li indica a parte, si tolgono CHF 8 al giorno (istruzioni p. 28). Indica l’importo senza i pasti.',
  },
  under14: {
    en: 'Childcare is counted for children under 14, as you gave it.',
    fr: `Les frais de garde sont comptés pour les enfants de moins de 14 ans, tels que donnés.`,
    de: 'Kinderbetreuung wird für Kinder unter 14 gezählt, wie du sie angegeben hast.',
    it: 'La custodia dei figli è contata per i figli di meno di 14 anni, come l’hai indicata.',
  },
  childcareAge: {
    en: 'Childcare (Kinderbetreuungskosten, 16.2) counts only up to the child’s 14th birthday (StG Art. 45 Abs. 1 lit. h). The costs given for a child of 14 or more at the end of the year are not counted here.',
    fr: `Les frais de garde (Kinderbetreuungskosten, 16.2) ne comptent que jusqu’aux 14 ans de l’enfant (StG art. 45 al. 1 let. h). Les frais indiqués pour un enfant de 14 ans ou plus à la fin de l’année ne sont pas comptés ici.`,
    de: 'Kinderbetreuungskosten (16.2) zählen nur bis zum 14. Geburtstag des Kindes (StG Art. 45 Abs. 1 lit. h). Die Kosten, die für ein Kind angegeben wurden, das am Jahresende 14 oder älter ist, werden hier nicht gezählt.',
    it: 'Le spese di custodia dei figli (Kinderbetreuungskosten, 16.2) contano solo fino al 14° compleanno del figlio (StG Art. 45 Abs. 1 lit. h). Le spese indicate per un figlio di 14 anni o più alla fine dell’anno qui non sono contate.',
  },
  // What is not in the calculation (notCounted).
  churchNotAsked: {
    en: 'Church tax (Kirchensteuer) is not included: say whether you are a member of a church to add it.',
    fr: `L’impôt ecclésiastique (Kirchensteuer) n’est pas inclus${NB}: dites si vous êtes membre d’une Eglise pour l’ajouter.`,
    de: 'Die Kirchensteuer ist nicht enthalten: Gib an, ob du Mitglied einer Kirche bist, um sie dazuzurechnen.',
    it: 'L’imposta di culto (Kirchensteuer) non è compresa: indica se sei membro di una Chiesa per aggiungerla.',
  },
  fireLevy: {
    en: 'The communal fire service levy (Feuerwehrabgabe), which communes levy apart, is not part of this tax.',
    fr: `La taxe communale d’exemption du service du feu (Feuerwehrabgabe), perçue à part par les communes, ne fait pas partie de cet impôt.`,
    de: 'Die Feuerwehrabgabe der Gemeinde, die die Gemeinden separat erheben, ist nicht Teil dieser Steuer.',
    it: 'La tassa comunale d’esenzione dal servizio dei pompieri (Feuerwehrabgabe), che i comuni prelevano a parte, non fa parte di questa imposta.',
  },
  childcareWork: {
    en: 'Childcare (Kinderbetreuungskosten, 16.2) is deductible only while you work, train or cannot work, and for a couple both of you: no earned income was given, so it is not counted.',
    fr: `Les frais de garde (Kinderbetreuungskosten, 16.2) ne sont déductibles que si vous travaillez, êtes en formation ou incapable de travailler, et pour un couple tous les deux${NB}: aucun revenu d’activité n’est indiqué, ils ne sont donc pas comptés.`,
    de: 'Kinderbetreuungskosten (16.2) sind nur abzugsfähig, solange du arbeitest, in Ausbildung bist oder nicht arbeiten kannst, und bei einem Ehepaar ihr beide: Es wurde kein Erwerbseinkommen angegeben, darum werden sie nicht gezählt.',
    it: 'Le spese di custodia dei figli (Kinderbetreuungskosten, 16.2) sono deducibili solo finché lavori, sei in formazione o non puoi lavorare, e per una coppia entrambi: non è stato indicato alcun reddito da attività lucrativa, quindi non sono contate.',
  },
  childcareOtherParent: {
    en: 'Childcare for a child who counts for the other parent: the childcare deduction follows the child deduction (Steuerbuch StB 45 Nr. 14), so it is not counted here.',
    fr: `Frais de garde d’un enfant qui compte pour l’autre parent${NB}: la déduction pour frais de garde suit la déduction pour enfant (Steuerbuch StB 45 Nr. 14), elle n’est donc pas comptée ici.`,
    de: 'Kinderbetreuung für ein Kind, das für den anderen Elternteil zählt: Der Betreuungsabzug folgt dem Kinderabzug (Steuerbuch StB 45 Nr. 14), darum wird sie hier nicht gezählt.',
    it: 'Custodia di un figlio che conta per l’altro genitore: la deduzione per la custodia segue la deduzione per i figli (Steuerbuch StB 45 Nr. 14), quindi qui non è contata.',
  },
  catchUp2025: {
    en: 'A pillar 3a catch-up payment (Einkauf in die Säule 3a) can be deducted from the 2026 return on, for gaps from 2025: it is not deducted in 2025.',
    fr: `Un rachat dans le pilier 3a (Einkauf in die Säule 3a) se déduit dès la déclaration 2026, pour des lacunes dès 2025${NB}: il n’est pas déduit en 2025.`,
    de: 'Eine Nachzahlung in die Säule 3a (Einkauf in die Säule 3a) kann ab der Steuererklärung 2026 abgezogen werden, für Lücken ab 2025: 2025 wird sie nicht abgezogen.',
    it: 'Un riscatto nel pilastro 3a (Einkauf in die Säule 3a) può essere dedotto dalla dichiarazione 2026 in poi, per lacune dal 2025: nel 2025 non è dedotto.',
  },
  catchUpCap: {
    en: 'Pillar 3a catch-up (Einkauf in die Säule 3a): the deduction is at most the small pillar 3a maximum (Merkblatt 8); the rest is not deducted.',
    fr: `Rachat dans le pilier 3a (Einkauf in die Säule 3a)${NB}: la déduction est au plus le petit montant maximal du pilier 3a (Merkblatt 8)${NB}; le reste n’est pas déduit.`,
    de: 'Nachzahlung in die Säule 3a (Einkauf in die Säule 3a): Der Abzug ist höchstens so hoch wie der kleine Höchstbetrag der Säule 3a (Merkblatt 8); der Rest wird nicht abgezogen.',
    it: 'Riscatto nel pilastro 3a (Einkauf in die Säule 3a): la deduzione è al massimo il piccolo importo massimo del pilastro 3a (Merkblatt 8); il resto non è dedotto.',
  },
  trainingFlat2026: {
    en: 'Professional training (16.4): the 2025 guide lets employees deduct a flat amount without proof for the cantonal tax; no 2026 document gives it yet, so only what you paid is deducted.',
    fr: `Formation professionnelle (16.4)${NB}: le guide 2025 permet aux salariés de déduire un forfait sans justificatif pour l’impôt cantonal${NB}; aucun document 2026 ne le donne encore, seul ce que vous avez payé est déduit.`,
    de: 'Berufliche Aus- und Weiterbildung (16.4): Die Wegleitung 2025 erlaubt Angestellten bei der Kantonssteuer eine Pauschale ohne Nachweis; kein Dokument 2026 nennt sie bisher, darum wird nur abgezogen, was du bezahlt hast.',
    it: 'Formazione professionale (16.4): le istruzioni 2025 permettono ai dipendenti di dedurre un forfait senza giustificativi per l’imposta cantonale; nessun documento 2026 lo indica ancora, quindi è dedotto solo quanto hai pagato.',
  },
  insuranceNone: {
    en: 'Insurance premiums and savings interest (Versicherungsprämien und Sparzinsen, 14): none were given, so nothing is deducted. Health insurance premiums usually are.',
    fr: `Primes d’assurance et intérêts de l’épargne (Versicherungsprämien und Sparzinsen, 14)${NB}: aucun montant n’est indiqué, rien n’est donc déduit. Les primes d’assurance maladie le sont d’habitude.`,
    de: 'Versicherungsprämien und Sparzinsen (14): Es wurde nichts angegeben, darum wird nichts abgezogen. Krankenkassenprämien sind das meistens.',
    it: 'Premi assicurativi e interessi sui risparmi (Versicherungsprämien und Sparzinsen, 14): non è stato indicato nulla, quindi non è dedotto nulla. I premi della cassa malati di solito lo sono.',
  },
  savingsInterest: {
    en: 'Savings interest (Sparzinsen) also counts toward the insurance deduction (14, up to its maximum); it was not given apart from the other income of your accounts, so it is not counted there.',
    fr: `Les intérêts de l’épargne (Sparzinsen) comptent aussi dans la déduction pour assurances (14, jusqu’à son maximum)${NB}; ils ne sont pas indiqués à part des autres revenus de vos comptes, ils n’y sont donc pas comptés.`,
    de: 'Sparzinsen zählen auch zum Versicherungsabzug (14, bis zu seinem Höchstbetrag); sie wurden nicht getrennt von den übrigen Erträgen deiner Konten angegeben, darum werden sie dort nicht gezählt.',
    it: 'Gli interessi sui risparmi (Sparzinsen) contano anche per la deduzione per assicurazioni (14, fino al suo massimo); non sono stati indicati separatamente dagli altri redditi dei tuoi conti, quindi lì non sono contati.',
  },
  drivingDetails: {
    en: 'Travel by car without usable public transport: give the km one way and the days driven to count it.',
    fr: `Trajet en voiture sans transports publics utilisables${NB}: indiquez les km pour un aller et les jours de trajet pour le compter.`,
    de: 'Fahrt mit dem Auto ohne nutzbare öffentliche Verkehrsmittel: Gib die km für eine Strecke und die gefahrenen Tage an, damit sie gezählt wird.',
    it: 'Tragitto in auto senza mezzi pubblici utilizzabili: indica i km di sola andata e i giorni percorsi perché sia contato.',
  },
  transitDetails: {
    en: 'Travel to work: give what public transport cost in the year (or would have cost) to count it.',
    fr: `Trajet jusqu’au travail${NB}: indiquez ce qu’ont coûté (ou auraient coûté) les transports publics dans l’année pour le compter.`,
    de: 'Arbeitsweg: Gib an, was der öffentliche Verkehr im Jahr gekostet hat (oder gekostet hätte), damit er gezählt wird.',
    it: 'Tragitto casa-lavoro: indica quanto sono costati (o sarebbero costati) i mezzi pubblici nell’anno perché sia contato.',
  },
  donationsMinimum: {
    en: 'Donations (freiwillige Zuwendungen, 21.3) count once they reach CHF 100 in the year: yours are under that.',
    fr: `Les dons (freiwillige Zuwendungen, 21.3) comptent dès qu’ils atteignent CHF 100 dans l’année${NB}: les vôtres sont en dessous.`,
    de: 'Spenden (freiwillige Zuwendungen, 21.3) zählen, sobald sie CHF 100 im Jahr erreichen: Deine liegen darunter.',
    it: 'Le donazioni (freiwillige Zuwendungen, 21.3) contano quando raggiungono CHF 100 nell’anno: le tue sono inferiori.',
  },
  medicalThreshold: {
    en: 'Illness and accident costs (Krankheits- und Unfallkosten, 21.1): only the part above 2 percent of your Nettoeinkommen counts, and yours are under it.',
    fr: `Frais de maladie et d’accident (Krankheits- und Unfallkosten, 21.1)${NB}: seule la part au-delà de 2${NB}% du revenu net (Nettoeinkommen) compte, et les vôtres sont en dessous.`,
    de: 'Krankheits- und Unfallkosten (21.1): Nur der Teil über 2 Prozent deines Nettoeinkommens zählt, und deine liegen darunter.',
    it: 'Spese per malattia e infortunio (Krankheits- und Unfallkosten, 21.1): conta solo la parte oltre il 2 percento del tuo reddito netto (Nettoeinkommen), e le tue sono inferiori.',
  },
} satisfies Record<string, Text>;

/** The church areas of a commune, for the question that names them. */
export function churchAreaNote(commune: string, areas: readonly string[]): Text {
  const list = areas.join(', ');
  return {
    en: `Church tax: the church areas (Kirchgemeinden) of ${commune} levy different rates. Say which one you live in: ${list}.`,
    fr: `Impôt ecclésiastique${NB}: les paroisses (Kirchgemeinden) de ${commune} ont des taux différents. Dites dans laquelle vous habitez${NB}: ${list}.`,
    de: `Kirchensteuer: Die Kirchgemeinden von ${commune} erheben verschiedene Sätze. Gib an, in welcher du wohnst: ${list}.`,
    it: `Imposta di culto: le parrocchie (Kirchgemeinden) di ${commune} applicano aliquote diverse. Indica in quale abiti: ${list}.`,
  };
}
