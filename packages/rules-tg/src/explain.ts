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
    en: 'Rounding: the tax is computed on your taxable income in whole CHF 100 and your taxable wealth in whole CHF 1’000, the einfache Steuer (the tax at 100 percent) to the nearest 5 centimes. The documents don’t say how the cantonal, communal and church taxes are rounded; Taxpresso rounds each to the nearest 5 centimes, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: l’impôt est calculé sur votre revenu imposable par CHF 100 entiers et votre fortune imposable par CHF 1’000 entiers, l’impôt simple (einfache Steuer, l’impôt à 100${NB}%) aux 5 centimes les plus proches. Les documents ne disent pas comment les impôts cantonal, communal et ecclésiastique sont arrondis${NB}; Taxpresso arrondit chacun aux 5 centimes les plus proches${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die Steuer wird auf deinem steuerbaren Einkommen in ganzen CHF 100 und deinem steuerbaren Vermögen in ganzen CHF 1’000 berechnet, die einfache Steuer (die Steuer zu 100 Prozent) auf die nächsten 5 Rappen. Die Unterlagen sagen nicht, wie die Staats-, Gemeinde- und Kirchensteuern gerundet werden; Taxpresso rundet jede auf die nächsten 5 Rappen, deshalb kann eine Rechnung um einige Rappen abweichen.',
    it: 'Arrotondamenti: l’imposta è calcolata sul tuo reddito imponibile in CHF 100 interi e sulla tua sostanza imponibile in CHF 1’000 interi, l’imposta semplice (einfache Steuer, l’imposta al 100 percento) ai 5 centesimi più vicini. I documenti non dicono come sono arrotondate le imposte cantonale, comunale e di culto; Taxpresso arrotonda ciascuna ai 5 centesimi più vicini, quindi un conteggio può differire di qualche centesimo.',
  },
  churchRates: {
    en: 'Church tax (Kirchensteuer): the rate is the one the Federal Tax Administration’s calculator gives for your commune. Where a commune has several parishes (Kirchgemeinden), the rate of yours can differ.',
    fr: `Impôt ecclésiastique (Kirchensteuer)${NB}: le taux est celui que le calculateur de l’Administration fédérale des contributions indique pour votre commune. Si une commune compte plusieurs paroisses (Kirchgemeinden), le taux de la vôtre peut différer.`,
    de: 'Kirchensteuer: Der Satz ist jener, den der Steuerrechner der Eidgenössischen Steuerverwaltung für deine Gemeinde angibt. Wo eine Gemeinde mehrere Kirchgemeinden hat, kann der Satz deiner Kirchgemeinde anders sein.',
    it: 'Imposta di culto (Kirchensteuer): l’aliquota è quella che il calcolatore dell’Amministrazione federale delle contribuzioni indica per il tuo comune. Dove un comune ha più parrocchie (Kirchgemeinden), l’aliquota della tua può essere diversa.',
  },
  sideShare: {
    en: 'Side job (Nebenerwerb): its flat costs apply next to a main job. With part-time jobs of 80 percent or less together, the tax office counts them all as main jobs, without this flat amount (StP 29 Nr. 18).',
    fr: `Activité accessoire (Nebenerwerb)${NB}: son forfait s’applique à côté d’une activité principale. Avec des emplois à temps partiel de 80${NB}% ou moins au total, l’administration fiscale les compte tous comme activité principale, sans ce forfait (StP 29 Nr. 18).`,
    de: 'Nebenerwerb: Die Pauschale gilt neben einem Haupterwerb. Bei Teilzeitstellen von zusammen höchstens 80 Prozent zählt die Steuerverwaltung alle als Haupterwerb, ohne diese Pauschale (StP 29 Nr. 18).',
    it: 'Attività accessoria (Nebenerwerb): il suo forfait vale accanto a un’attività principale. Con impieghi a tempo parziale che insieme non superano l’80 percento, l’ufficio delle imposte li conta tutti come attività principale, senza questo forfait (StP 29 Nr. 18).',
  },
  donationsAbove: {
    en: 'Donations (freiwillige Zuwendungen): the law counts them as far as they exceed CHF 200 in the year (StG § 34); the tax office’s practice asks that they exceed CHF 200 together (StP 34 Nr. 23), and Taxpresso then deducts them in full.',
    fr: `Dons (freiwillige Zuwendungen)${NB}: la loi les compte dans la mesure où ils dépassent CHF 200 dans l’année (StG § 34)${NB}; la pratique de l’administration fiscale demande qu’ils dépassent CHF 200 au total (StP 34 Nr. 23), et Taxpresso les déduit alors en entier.`,
    de: 'Freiwillige Zuwendungen: Das Gesetz zählt sie, soweit sie im Jahr gesamthaft CHF 200 übersteigen (StG § 34); die Praxis der Steuerverwaltung verlangt, dass sie zusammen CHF 200 übersteigen (StP 34 Nr. 23), und Taxpresso zieht sie dann ganz ab.',
    it: 'Donazioni (freiwillige Zuwendungen): la legge le conta nella misura in cui superano CHF 200 nell’anno (StG § 34); la prassi dell’ufficio delle imposte chiede che insieme superino CHF 200 (StP 34 Nr. 23), e Taxpresso allora le deduce per intero.',
  },
  // Why the tax is not computed (unsupported).
  childSupport: {
    en: 'Joint custody with a parent you are not taxed with: whether you receive or pay child support (Unterhaltsbeiträge) decides who gets the child deduction (Kinderabzug). Answer the question on child support.',
    fr: `Autorité parentale conjointe avec un parent avec qui vous n’êtes pas taxé${NB}: recevoir ou verser une contribution d’entretien (Unterhaltsbeiträge) décide qui a la déduction pour enfant (Kinderabzug). Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge mit einem Elternteil, mit dem du nicht gemeinsam besteuert wirst: Ob du Unterhaltsbeiträge erhältst oder bezahlst, entscheidet, wer den Kinderabzug erhält. Beantworte die Frage zu den Unterhaltsbeiträgen.',
    it: 'Autorità parentale congiunta con un genitore con cui non sei tassato: ricevere o versare alimenti (Unterhaltsbeiträge) decide chi ha la deduzione per i figli (Kinderabzug). Rispondi alla domanda sugli alimenti.',
  },
  sharedCare: {
    en: 'Shared custody without child support: in Thurgau, who counts the children depends on whether you live together with the other parent, and on who pays more for them or looks after them more. Answer the question on it.',
    fr: `Garde partagée sans contribution d’entretien${NB}: en Thurgovie, qui compte les enfants dépend de savoir si vous vivez avec l’autre parent, et qui paie le plus pour eux ou s’en occupe le plus. Répondez à la question à ce sujet.`,
    de: 'Geteilte Obhut ohne Unterhaltsbeiträge: Wer die Kinder im Thurgau zählt, hängt davon ab, ob du mit dem anderen Elternteil zusammenlebst und wer mehr für sie bezahlt oder sie mehr betreut. Beantworte die Frage dazu.',
    it: 'Custodia alternata senza alimenti: in Turgovia, chi conta i figli dipende dal fatto che tu viva o no con l’altro genitore, e da chi paga di più per loro o se ne occupa di più. Rispondi alla domanda in merito.',
  },
  marriedShared: {
    en: 'A married couple with a child in joint custody with another parent: the documents Taxpresso has don’t say how the child counts for the couple. The tax is not computed.',
    fr: `Couple marié avec un enfant sous autorité parentale conjointe avec un autre parent${NB}: les documents dont dispose Taxpresso ne disent pas comment l’enfant compte pour le couple. L’impôt n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind in gemeinsamer Sorge mit einem anderen Elternteil: Die Unterlagen, die Taxpresso hat, sagen nicht, wie das Kind für das Ehepaar zählt. Die Steuer wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio sotto autorità parentale congiunta con un altro genitore: i documenti di cui Taxpresso dispone non dicono come il figlio conta per la coppia. L’imposta non è calcolata.',
  },
  childBand: {
    en: 'Child deduction (Kinderabzug): it depends on the child’s age and, from 16, on whether the child is in training. Say it for each child.',
    fr: `Déduction pour enfant (Kinderabzug)${NB}: elle dépend de l’âge de l’enfant et, dès 16 ans, de sa formation. Indiquez-le pour chaque enfant.`,
    de: 'Kinderabzug: Er hängt vom Alter des Kindes ab und ab 16 davon, ob es in Ausbildung ist. Gib es für jedes Kind an.',
    it: 'Deduzione per i figli (Kinderabzug): dipende dall’età del figlio e, dai 16 anni, dal fatto che sia in formazione. Indicalo per ogni figlio.',
  },
  adultShared: {
    en: 'A child of 18 or more whose custody you shared with a parent you are not taxed with: the deduction goes to the one of you who bears more than half of the child’s costs, and in the year of the 18th birthday it is split by days (StP 36 Nr. 6). Taxpresso doesn’t prepare that yet: the tax is not computed.',
    fr: `Un enfant de 18 ans ou plus dont vous partagiez la garde avec un parent avec qui vous n’êtes pas taxé${NB}: la déduction va à celui de vous qui assume plus de la moitié des coûts de l’enfant, et l’année des 18 ans elle est partagée selon les jours (StP 36 Nr. 6). Taxpresso ne prépare pas encore ce cas${NB}: l’impôt n’est pas calculé.`,
    de: 'Ein Kind ab 18, dessen Obhut du mit einem Elternteil geteilt hast, mit dem du nicht gemeinsam besteuert wirst: Der Abzug geht an den Elternteil, der mehr als die Hälfte der Kosten des Kindes trägt, und im Jahr des 18. Geburtstags wird er nach Tagen aufgeteilt (StP 36 Nr. 6). Taxpresso bereitet das noch nicht vor: Die Steuer wird nicht berechnet.',
    it: 'Un figlio di 18 anni o più la cui custodia era divisa con un genitore con cui non sei tassato: la deduzione va a chi di voi sostiene più della metà dei costi del figlio, e nell’anno dei 18 anni è divisa secondo i giorni (StP 36 Nr. 6). Taxpresso non prepara ancora questo caso: l’imposta non è calcolata.',
  },
  childcareSplit: {
    en: 'Childcare by third parties (Drittbetreuungskosten) not computed: the limit is per child under 14 (StG § 34 Abs. 1 Ziff. 13), and the costs you gave for the household are too high for every split between your children to give the same deduction. Say what was paid for each child.',
    fr: `Frais de garde par des tiers (Drittbetreuungskosten) non calculés${NB}: la limite est par enfant de moins de 14 ans (StG § 34 Abs. 1 Ziff. 13), et les frais indiqués pour le ménage sont trop élevés pour que toute répartition entre vos enfants donne la même déduction. Dites ce qui a été payé pour chaque enfant.`,
    de: 'Drittbetreuungskosten nicht berechnet: Die Grenze gilt pro Kind unter 14 (StG § 34 Abs. 1 Ziff. 13), und die Kosten, die du für den Haushalt angegeben hast, sind zu hoch, als dass jede Aufteilung auf deine Kinder denselben Abzug ergäbe. Gib an, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia da parte di terzi (Drittbetreuungskosten) non calcolate: il limite è per figlio di meno di 14 anni (StG § 34 Abs. 1 Ziff. 13), e le spese che hai indicato per l’economia domestica sono troppo alte perché ogni ripartizione tra i tuoi figli dia la stessa deduzione. Indica quanto è stato pagato per ogni figlio.',
  },
  // What the engine assumed.
  wholeYear: {
    en: 'The commune where you lived on 31 December taxes the whole year, also after a move inside Thurgau or from another canton.',
    fr: 'La commune où vous habitiez au 31 décembre impose toute l’année, aussi après un déménagement à l’intérieur de la Thurgovie ou depuis un autre canton.',
    de: 'Die Gemeinde, in der du am 31. Dezember gewohnt hast, besteuert das ganze Jahr, auch nach einem Umzug innerhalb des Thurgaus oder aus einem anderen Kanton.',
    it: 'Il comune in cui abitavi il 31 dicembre tassa l’intero anno, anche dopo un trasloco all’interno della Turgovia o da un altro Cantone.',
  },
  fullYear: {
    en: 'You were taxable in Thurgau for the whole year. If you arrived from abroad or left Switzerland during it, say when.',
    fr: 'Vous étiez imposable en Thurgovie toute l’année. Si vous êtes arrivé de l’étranger ou avez quitté la Suisse en cours d’année, dites quand.',
    de: 'Du warst das ganze Jahr im Thurgau steuerpflichtig. Wenn du während des Jahres aus dem Ausland gekommen bist oder die Schweiz verlassen hast, sag wann.',
    it: 'Eri tassato in Turgovia per tutto l’anno. Se durante l’anno sei arrivato dall’estero o hai lasciato la Svizzera, di’ quando.',
  },
  pensions: {
    en: 'Pensions (Renten) are counted as given, at their taxable amount: a pension fund pension that began between 1987 and 2001, from a pension relationship that existed before 1985, is taxable at 80 percent only when you paid at least a fifth of the contributions (StP 24 Nr. 2).',
    fr: `Les rentes (Renten) sont comptées telles que données, pour leur montant imposable${NB}: une rente de caisse de pension qui a commencé entre 1987 et 2001, d’un rapport de prévoyance existant avant 1985, n’est imposable qu’à 80${NB}% si vous avez payé au moins un cinquième des cotisations (StP 24 Nr. 2).`,
    de: 'Renten werden wie angegeben gezählt, mit ihrem steuerbaren Betrag: Eine Pensionskassenrente, die zwischen 1987 und 2001 begonnen hat, aus einem Vorsorgeverhältnis, das vor 1985 bestand, ist nur zu 80 Prozent steuerbar, wenn du mindestens einen Fünftel der Beiträge bezahlt hast (StP 24 Nr. 2).',
    it: 'Le rendite (Renten) sono contate come indicate, per il loro importo imponibile: una rendita della cassa pensione iniziata tra il 1987 e il 2001, da un rapporto di previdenza esistente prima del 1985, è imponibile solo all’80 percento se hai pagato almeno un quinto dei contributi (StP 24 Nr. 2).',
  },
  sideOnly: {
    en: 'A side job without a main job counts as your main job (Haupterwerb), with the usual professional costs (StP 29 Nr. 18).',
    fr: 'Une activité accessoire sans activité principale compte comme activité principale (Haupterwerb), avec les frais professionnels habituels (StP 29 Nr. 18).',
    de: 'Ein Nebenerwerb ohne Haupterwerb zählt als dein Haupterwerb, mit den üblichen Berufskosten (StP 29 Nr. 18).',
    it: 'Un’attività accessoria senza attività principale conta come la tua attività principale (Haupterwerb), con le solite spese professionali (StP 29 Nr. 18).',
  },
  costsFullYear: {
    en: 'Other professional costs (übrige Berufskosten): the flat amount is the one for work all year. For work during part of the year or part time it is reduced (BKV § 5).',
    fr: `Autres frais professionnels (übrige Berufskosten)${NB}: le forfait est celui d’une activité toute l’année. Pour une activité pendant une partie de l’année ou à temps partiel, il est réduit (BKV § 5).`,
    de: 'Übrige Berufskosten: Die Pauschale ist jene für eine ganzjährige Tätigkeit. Bei Arbeit während eines Teils des Jahres oder in Teilzeit wird sie gekürzt (BKV § 5).',
    it: 'Altre spese professionali (übrige Berufskosten): il forfait è quello di un’attività per tutto l’anno. Per un lavoro durante una parte dell’anno o a tempo parziale è ridotto (BKV § 5).',
  },
  freeTransport: {
    en: 'Your employer provides the transport to work (salary certificate, box F): no travel costs.',
    fr: `Votre employeur fournit le transport jusqu’au travail (certificat de salaire, case F)${NB}: pas de frais de déplacement.`,
    de: 'Dein Arbeitgeber stellt den Transport zur Arbeit (Lohnausweis, Feld F): keine Fahrkosten.',
    it: 'Il tuo datore di lavoro fornisce il trasporto al lavoro (certificato di salario, casella F): nessuna spesa di trasferta.',
  },
  bikeFlat: {
    en: 'Bike, moped or small motorbike with a yellow plate: the yearly flat amount (BKV § 1).',
    fr: `Vélo, cyclomoteur ou petite moto à plaque jaune${NB}: le forfait annuel (BKV § 1).`,
    de: 'Velo, Mofa oder Kleinmotorrad mit gelbem Kontrollschild: die Jahrespauschale (BKV § 1).',
    it: 'Bicicletta, ciclomotore o piccola moto con targa gialla: il forfait annuo (BKV § 1).',
  },
  vehicleReason: {
    en: 'Car or motorbike to work: counted because you said public transport can’t be used. The tax office accepts it when public transport takes over 60 minutes a day longer, or for illness or frailty (StP 29 Nr. 3).',
    fr: `Voiture ou moto pour aller au travail${NB}: comptée parce que vous avez dit que les transports publics ne sont pas utilisables. L’administration fiscale l’accepte quand ils prennent plus de 60 minutes de plus par jour, ou en cas de maladie ou d’infirmité (StP 29 Nr. 3).`,
    de: 'Auto oder Motorrad zur Arbeit: gezählt, weil du gesagt hast, dass du den öffentlichen Verkehr nicht nutzen kannst. Die Steuerverwaltung anerkennt das, wenn er pro Tag über 60 Minuten länger dauert, oder bei Krankheit oder Gebrechlichkeit (StP 29 Nr. 3).',
    it: 'Auto o moto per andare al lavoro: contata perché hai detto che i mezzi pubblici non sono utilizzabili. L’ufficio delle imposte lo riconosce quando richiedono oltre 60 minuti in più al giorno, o in caso di malattia o infermità (StP 29 Nr. 3).',
  },
  workFromHome: {
    en: 'Working from home: no travel and no meal costs for those days.',
    fr: `Télétravail${NB}: pas de frais de déplacement ni de repas pour ces jours.`,
    de: 'Homeoffice: keine Fahr- und Verpflegungskosten für diese Tage.',
    it: 'Telelavoro: nessuna spesa di trasferta né di pasti per quei giorni.',
  },
  childSupportReceived: {
    en: 'Shared custody, you receive child support: the children count for you.',
    fr: `Garde partagée, vous recevez une contribution d’entretien${NB}: les enfants comptent pour vous.`,
    de: 'Geteilte Obhut, du erhältst Unterhaltsbeiträge: Die Kinder zählen für dich.',
    it: 'Custodia alternata, ricevi alimenti: i figli contano per te.',
  },
  childSupportPaid: {
    en: 'Shared custody, you pay child support: you deduct the support you pay, and the children count for the other parent.',
    fr: `Garde partagée, vous versez une contribution d’entretien${NB}: vous déduisez ce que vous versez, et les enfants comptent pour l’autre parent.`,
    de: 'Geteilte Obhut, du bezahlst Unterhaltsbeiträge: Du ziehst die Beiträge ab, die du bezahlst, und die Kinder zählen für den anderen Elternteil.',
    it: 'Custodia alternata, versi alimenti: deduci gli alimenti che versi, e i figli contano per l’altro genitore.',
  },
  shared_together_more: {
    en: 'Shared custody without child support, living together with the other parent: you pay more for the children, so they count for you in full, and your tax is at the rate for families (Vollsplitting).',
    fr: `Garde partagée sans contribution d’entretien, en vivant avec l’autre parent${NB}: vous payez le plus pour les enfants, ils comptent donc entièrement pour vous, et votre impôt est au taux des familles (Vollsplitting).`,
    de: 'Geteilte Obhut ohne Unterhaltsbeiträge, im gleichen Haushalt mit dem anderen Elternteil: Du bezahlst mehr für die Kinder, darum zählen sie ganz für dich, und deine Steuer hat den Satz für Familien (Vollsplitting).',
    it: 'Custodia alternata senza alimenti, vivendo con l’altro genitore: paghi di più per i figli, quindi contano per intero per te, e la tua imposta ha l’aliquota per le famiglie (Vollsplitting).',
  },
  shared_together_less: {
    en: 'Shared custody without child support, living together with the other parent, who pays more for the children: they count for the other parent.',
    fr: `Garde partagée sans contribution d’entretien, en vivant avec l’autre parent, qui paie le plus pour les enfants${NB}: ils comptent pour lui.`,
    de: 'Geteilte Obhut ohne Unterhaltsbeiträge, im gleichen Haushalt mit dem anderen Elternteil, der mehr für die Kinder bezahlt: Sie zählen für den anderen Elternteil.',
    it: 'Custodia alternata senza alimenti, vivendo con l’altro genitore, che paga di più per i figli: contano per l’altro genitore.',
  },
  shared_apart_more: {
    en: 'Shared custody without child support, living apart: each parent has half the deductions for the children. You look after them more, so your tax is at the rate for families (Vollsplitting).',
    fr: `Garde partagée sans contribution d’entretien, en vivant séparés${NB}: chaque parent a la moitié des déductions pour les enfants. Vous vous en occupez le plus, votre impôt est donc au taux des familles (Vollsplitting).`,
    de: 'Geteilte Obhut ohne Unterhaltsbeiträge, getrennt lebend: Jeder Elternteil hat die Hälfte der Abzüge für die Kinder. Du betreust sie mehr, darum hat deine Steuer den Satz für Familien (Vollsplitting).',
    it: 'Custodia alternata senza alimenti, vivendo separati: ogni genitore ha la metà delle deduzioni per i figli. Te ne occupi di più, quindi la tua imposta ha l’aliquota per le famiglie (Vollsplitting).',
  },
  shared_apart_less: {
    en: 'Shared custody without child support, living apart: each parent has half the deductions for the children. The other parent looks after them more and has the rate for families (Vollsplitting).',
    fr: `Garde partagée sans contribution d’entretien, en vivant séparés${NB}: chaque parent a la moitié des déductions pour les enfants. L’autre parent s’en occupe le plus et a le taux des familles (Vollsplitting).`,
    de: 'Geteilte Obhut ohne Unterhaltsbeiträge, getrennt lebend: Jeder Elternteil hat die Hälfte der Abzüge für die Kinder. Der andere Elternteil betreut sie mehr und hat den Satz für Familien (Vollsplitting).',
    it: 'Custodia alternata senza alimenti, vivendo separati: ogni genitore ha la metà delle deduzioni per i figli. L’altro genitore se ne occupa di più e ha l’aliquota per le famiglie (Vollsplitting).',
  },
  childNotWithYou: {
    en: 'A child who does not live with you still gets the child deduction when you bear its upkeep, but gives neither the rate for families (Vollsplitting) nor the childcare deduction.',
    fr: 'Un enfant qui ne vit pas avec vous donne la déduction pour enfant si vous assumez son entretien, mais ni le taux des familles (Vollsplitting) ni la déduction pour frais de garde.',
    de: 'Für ein Kind, das nicht bei dir lebt, erhältst du trotzdem den Kinderabzug, wenn du für seinen Unterhalt aufkommst, aber weder den Satz für Familien (Vollsplitting) noch den Abzug für Drittbetreuung.',
    it: 'Un figlio che non vive con te dà comunque la deduzione per i figli quando provvedi al suo mantenimento, ma non dà né l’aliquota per le famiglie (Vollsplitting) né la deduzione per la custodia.',
  },
  childrenAtCharge: {
    en: 'The children you listed are your own, you bear their upkeep, and you pay no child support for them (the conditions of the child deduction, StP 36 Nr. 2). From 18, they are in training or unable to work.',
    fr: 'Les enfants indiqués sont les vôtres, vous assumez leur entretien et ne versez pas de contribution d’entretien pour eux (les conditions de la déduction pour enfant, StP 36 Nr. 2). Dès 18 ans, ils sont en formation ou incapables de travailler.',
    de: 'Die Kinder, die du aufgeführt hast, sind deine eigenen, du kommst für ihren Unterhalt auf und bezahlst für sie keine Unterhaltsbeiträge (die Bedingungen des Kinderabzugs, StP 36 Nr. 2). Ab 18 sind sie in Ausbildung oder erwerbsunfähig.',
    it: 'I figli che hai indicato sono i tuoi, provvedi al loro mantenimento e non versi alimenti per loro (le condizioni della deduzione per i figli, StP 36 Nr. 2). Dai 18 anni sono in formazione o incapaci di lavorare.',
  },
  churchMixed: {
    en: 'Church tax (Kirchensteuer) when you don’t belong to the same church: half goes to the church of each of you, and nothing on the half of a person without one (StV § 56).',
    fr: `Impôt ecclésiastique (Kirchensteuer) quand vous n’êtes pas de la même Eglise${NB}: la moitié va à l’Eglise de chacun, et rien sur la moitié d’une personne sans Eglise (StV § 56).`,
    de: 'Kirchensteuer, wenn ihr nicht der gleichen Kirche angehört: Je die Hälfte geht an die Kirche jeder Person, und auf der Hälfte einer Person ohne Kirche fällt nichts an (StV § 56).',
    it: 'Imposta di culto (Kirchensteuer) quando non appartenete alla stessa Chiesa: metà va alla Chiesa di ciascuno, e niente sulla metà di una persona senza Chiesa (StV § 56).',
  },
  childcareShare: {
    en: 'Childcare (Drittbetreuungskosten): 75 percent of what was paid counts, since the rest is the child’s keep (meals, rooms). With proof that your bill holds no keep, or less, more counts (StP 34 Nr. 24).',
    fr: `Frais de garde (Drittbetreuungskosten)${NB}: 75${NB}% de ce qui a été payé compte, le reste étant l’entretien de l’enfant (repas, locaux). Avec la preuve que votre facture n’en contient pas, ou moins, davantage compte (StP 34 Nr. 24).`,
    de: 'Drittbetreuungskosten: 75 Prozent des Bezahlten zählen, der Rest gilt als Lebenshaltungskosten des Kindes (Mahlzeiten, Räume). Mit dem Nachweis, dass deine Rechnung keine oder weniger davon enthält, zählt mehr (StP 34 Nr. 24).',
    it: 'Spese di custodia (Drittbetreuungskosten): conta il 75 percento di quanto pagato, il resto è mantenimento del figlio (pasti, locali). Con la prova che la tua fattura non ne contiene, o ne contiene meno, conta di più (StP 34 Nr. 24).',
  },
  under14: {
    en: 'Childcare is counted for children under 14, as you gave it.',
    fr: `Les frais de garde sont comptés pour les enfants de moins de 14 ans, tels que donnés.`,
    de: 'Kinderbetreuung wird für Kinder unter 14 gezählt, wie du sie angegeben hast.',
    it: 'La custodia dei figli è contata per i figli di meno di 14 anni, come l’hai indicata.',
  },
  childcareAge: {
    en: 'Childcare (Drittbetreuungskosten) counts only up to the month of the child’s 14th birthday (StP 34 Nr. 24). The costs given for a child of 14 or more at the end of the year are not counted here.',
    fr: 'Les frais de garde (Drittbetreuungskosten) ne comptent que jusqu’au mois des 14 ans de l’enfant (StP 34 Nr. 24). Les frais indiqués pour un enfant de 14 ans ou plus à la fin de l’année ne sont pas comptés ici.',
    de: 'Drittbetreuungskosten zählen nur bis zum Monat des 14. Geburtstags des Kindes (StP 34 Nr. 24). Die Kosten, die für ein Kind angegeben wurden, das am Jahresende 14 oder älter ist, werden hier nicht gezählt.',
    it: 'Le spese di custodia (Drittbetreuungskosten) contano solo fino al mese del 14° compleanno del figlio (StP 34 Nr. 24). Le spese indicate per un figlio di 14 anni o più alla fine dell’anno qui non sono contate.',
  },
  oldNotAsked: {
    en: 'People at the AHV age or unable to work have a further deduction (up to CHF 4’200 each, less as the income grows): you didn’t say whether that is you, so it is not counted.',
    fr: `Les personnes à l’âge AVS ou incapables de travailler ont une déduction de plus (jusqu’à CHF 4’200 chacune, moins quand le revenu augmente)${NB}: vous n’avez pas dit si c’est votre cas, elle n’est donc pas comptée.`,
    de: 'Personen im AHV-Alter oder Erwerbsunfähige haben einen weiteren Abzug (bis CHF 4’200 pro Person, weniger mit steigendem Einkommen): Du hast nicht gesagt, ob das auf dich zutrifft, darum ist er nicht gezählt.',
    it: 'Le persone in età AVS o incapaci di lavorare hanno un’altra deduzione (fino a CHF 4’200 a testa, meno quando il reddito cresce): non hai detto se è il tuo caso, quindi non è contata.',
  },
  // What is not in the calculation (notCounted).
  churchNotAsked: {
    en: 'Church tax (Kirchensteuer) is not included: say whether you are a member of a church to add it.',
    fr: `L’impôt ecclésiastique (Kirchensteuer) n’est pas inclus${NB}: dites si vous êtes membre d’une Eglise pour l’ajouter.`,
    de: 'Die Kirchensteuer ist nicht enthalten: Gib an, ob du Mitglied einer Kirche bist, um sie dazuzurechnen.',
    it: 'L’imposta di culto (Kirchensteuer) non è compresa: indica se sei membro di una Chiesa per aggiungerla.',
  },
  fireLevy: {
    en: 'The fire service levy (Feuerwehrersatzabgabe), which communes ask for apart, is not part of this tax.',
    fr: 'La taxe d’exemption du service du feu (Feuerwehrersatzabgabe), que les communes demandent à part, ne fait pas partie de cet impôt.',
    de: 'Die Feuerwehrersatzabgabe, die die Gemeinden separat verlangen, ist nicht Teil dieser Steuer.',
    it: 'La tassa d’esenzione dal servizio dei pompieri (Feuerwehrersatzabgabe), che i comuni chiedono a parte, non fa parte di questa imposta.',
  },
  otherDeductions: {
    en: 'Not asked, so not counted: the deduction for a person you support (Unterstützungsabzug), costs due to a disability, life annuities you pay, and the costs of a weekly stay near work. If one is yours, add it in your return.',
    fr: `Pas demandé, donc pas compté${NB}: la déduction pour une personne que vous soutenez (Unterstützungsabzug), les frais liés à un handicap, les rentes viagères que vous versez et les frais d’un séjour hebdomadaire près du travail. Si l’un vous concerne, ajoutez-le dans votre déclaration.`,
    de: 'Nicht gefragt, darum nicht gezählt: der Abzug für eine Person, die du unterstützt (Unterstützungsabzug), behinderungsbedingte Kosten, Leibrenten, die du bezahlst, und die Kosten eines Wochenaufenthalts. Wenn etwas davon auf dich zutrifft, trage es in deiner Steuererklärung nach.',
    it: 'Non chiesto, quindi non contato: la deduzione per una persona che sostieni (Unterstützungsabzug), le spese dovute a una disabilità, le rendite vitalizie che versi e le spese di un soggiorno settimanale vicino al lavoro. Se una riguarda te, aggiungila nella tua dichiarazione.',
  },
  custodyFlat: {
    en: 'Costs of managing securities (Kosten für die Verwaltung des Vermögens) are counted as you gave them. Instead, without proof, the canton takes 2 per mille of the value of securities that a bank keeps for you, at most CHF 6’000 (StV § 10a): claim whichever is higher.',
    fr: `Les frais de gestion des titres (Kosten für die Verwaltung des Vermögens) sont comptés tels que donnés. À la place, sans justificatif, le canton admet 2 pour mille de la valeur des titres qu’une banque garde pour vous, au plus CHF 6’000 (StV § 10a)${NB}: demandez le montant le plus élevé.`,
    de: 'Kosten für die Verwaltung des Vermögens werden wie angegeben gezählt. Stattdessen anerkennt der Kanton ohne Nachweis 2 Promille des Werts der Wertschriften, die eine Bank für dich verwahrt, höchstens CHF 6’000 (StV § 10a): Mach das Höhere geltend.',
    it: 'Le spese di gestione dei titoli (Kosten für die Verwaltung des Vermögens) sono contate come indicate. In alternativa, senza prove, il Cantone ammette il 2 per mille del valore dei titoli che una banca custodisce per te, al massimo CHF 6’000 (StV § 10a): fai valere l’importo più alto.',
  },
  childcareNoChild: {
    en: 'Childcare by third parties (Drittbetreuungskosten): not counted, no child under 14 who lives with you and counts for you was given.',
    fr: `Frais de garde par des tiers (Drittbetreuungskosten)${NB}: non comptés, aucun enfant de moins de 14 ans vivant avec vous et compté pour vous n’est indiqué.`,
    de: 'Drittbetreuungskosten: nicht gezählt, es wurde kein Kind unter 14 angegeben, das bei dir lebt und für dich zählt.',
    it: 'Spese di custodia da parte di terzi (Drittbetreuungskosten): non contate, non è stato indicato nessun figlio di meno di 14 anni che vive con te e conta per te.',
  },
  childcareWork: {
    en: 'Childcare (Drittbetreuungskosten) is deductible only while you work, train or cannot work, and for a couple both of you: no earned income was given, so it is not counted.',
    fr: `Les frais de garde (Drittbetreuungskosten) ne sont déductibles que si vous travaillez, êtes en formation ou incapable de travailler, et pour un couple tous les deux${NB}: aucun revenu d’activité n’est indiqué, ils ne sont donc pas comptés.`,
    de: 'Drittbetreuungskosten sind nur abzugsfähig, solange du arbeitest, in Ausbildung bist oder nicht arbeiten kannst, und bei einem Ehepaar ihr beide: Es wurde kein Erwerbseinkommen angegeben, darum werden sie nicht gezählt.',
    it: 'Le spese di custodia (Drittbetreuungskosten) sono deducibili solo finché lavori, sei in formazione o non puoi lavorare, e per una coppia entrambi: non è stato indicato alcun reddito da attività lucrativa, quindi non sono contate.',
  },
  childcareIncome: {
    en: 'Childcare (Drittbetreuungskosten) counts at most up to the lower earned income less its professional costs (StP 34 Nr. 24): the deduction is cut to that.',
    fr: `Les frais de garde (Drittbetreuungskosten) comptent au plus jusqu’au plus petit revenu d’activité moins ses frais professionnels (StP 34 Nr. 24)${NB}: la déduction y est réduite.`,
    de: 'Drittbetreuungskosten zählen höchstens bis zum tieferen Erwerbseinkommen abzüglich seiner Berufskosten (StP 34 Nr. 24): Der Abzug ist darauf gekürzt.',
    it: 'Le spese di custodia (Drittbetreuungskosten) contano al massimo fino al reddito da lavoro più basso meno le sue spese professionali (StP 34 Nr. 24): la deduzione è ridotta a quell’importo.',
  },
  childcareOtherParent: {
    en: 'Childcare for a child who counts for the other parent is not counted here.',
    fr: 'Les frais de garde d’un enfant qui compte pour l’autre parent ne sont pas comptés ici.',
    de: 'Drittbetreuungskosten für ein Kind, das für den anderen Elternteil zählt, werden hier nicht gezählt.',
    it: 'Le spese di custodia di un figlio che conta per l’altro genitore non sono contate qui.',
  },
  catchUpCap: {
    en: 'Pillar 3a catch-up (Einkauf in die Säule 3a): the deduction is at most the small pillar 3a maximum; the rest is not deducted.',
    fr: `Rachat dans le pilier 3a (Einkauf in die Säule 3a)${NB}: la déduction est au plus le petit montant maximal du pilier 3a${NB}; le reste n’est pas déduit.`,
    de: 'Einkauf in die Säule 3a: Der Abzug ist höchstens so hoch wie der kleine Höchstbetrag der Säule 3a; der Rest wird nicht abgezogen.',
    it: 'Riscatto nel pilastro 3a (Einkauf in die Säule 3a): la deduzione è al massimo il piccolo importo massimo del pilastro 3a; il resto non è dedotto.',
  },
  insuranceNone: {
    en: 'Insurance premiums and savings interest (Versicherungsprämien und Zinsen von Sparkapitalien): none were given, so nothing is deducted. Health insurance premiums usually are.',
    fr: `Primes d’assurance et intérêts de l’épargne (Versicherungsprämien und Zinsen von Sparkapitalien)${NB}: aucun montant n’est indiqué, rien n’est donc déduit. Les primes d’assurance maladie le sont d’habitude.`,
    de: 'Versicherungsprämien und Zinsen von Sparkapitalien: Es wurde nichts angegeben, darum wird nichts abgezogen. Krankenkassenprämien sind das meistens.',
    it: 'Premi assicurativi e interessi sui risparmi (Versicherungsprämien und Zinsen von Sparkapitalien): non è stato indicato nulla, quindi non è dedotto nulla. I premi della cassa malati di solito lo sono.',
  },
  savingsInterest: {
    en: 'Savings interest (Zinsen von Sparkapitalien) also counts toward the insurance deduction, up to its maximum; it was not given apart from the other income of your accounts, so it is not counted there.',
    fr: `Les intérêts de l’épargne (Zinsen von Sparkapitalien) comptent aussi dans la déduction pour assurances, jusqu’à son maximum${NB}; ils ne sont pas indiqués à part des autres revenus de vos comptes, ils n’y sont donc pas comptés.`,
    de: 'Zinsen von Sparkapitalien zählen auch zum Versicherungsabzug, bis zu seinem Höchstbetrag; sie wurden nicht getrennt von den übrigen Erträgen deiner Konten angegeben, darum werden sie dort nicht gezählt.',
    it: 'Gli interessi sui risparmi (Zinsen von Sparkapitalien) contano anche per la deduzione per assicurazioni, fino al suo massimo; non sono stati indicati separatamente dagli altri redditi dei tuoi conti, quindi lì non sono contati.',
  },
  drivingDetails: {
    en: 'Travel by car or motorbike without usable public transport: give the km one way and the days driven to count it.',
    fr: `Trajet en voiture ou en moto sans transports publics utilisables${NB}: indiquez les km pour un aller et les jours de trajet pour le compter.`,
    de: 'Fahrt mit dem Auto oder Motorrad ohne nutzbare öffentliche Verkehrsmittel: Gib die km für eine Strecke und die gefahrenen Tage an, damit sie gezählt wird.',
    it: 'Tragitto in auto o in moto senza mezzi pubblici utilizzabili: indica i km di sola andata e i giorni percorsi perché sia contato.',
  },
  transitDetails: {
    en: 'Travel to work: give what public transport cost in the year (or would have cost) to count it.',
    fr: `Trajet jusqu’au travail${NB}: indiquez ce qu’ont coûté (ou auraient coûté) les transports publics dans l’année pour le compter.`,
    de: 'Arbeitsweg: Gib an, was der öffentliche Verkehr im Jahr gekostet hat (oder gekostet hätte), damit er gezählt wird.',
    it: 'Tragitto casa-lavoro: indica quanto sono costati (o sarebbero costati) i mezzi pubblici nell’anno perché sia contato.',
  },
  donationsMinimum: {
    en: 'Donations (freiwillige Zuwendungen) count once they are above CHF 200 in the year: yours are not.',
    fr: `Les dons (freiwillige Zuwendungen) comptent dès qu’ils dépassent CHF 200 dans l’année${NB}: ce n’est pas le cas des vôtres.`,
    de: 'Freiwillige Zuwendungen zählen, sobald sie CHF 200 im Jahr übersteigen: Deine tun das nicht.',
    it: 'Le donazioni (freiwillige Zuwendungen) contano quando superano CHF 200 nell’anno: le tue no.',
  },
  medicalThreshold: {
    en: 'Illness and accident costs (Krankheits- und Unfallkosten): only the part above 5 percent of your Nettoeinkommen counts, and yours are under it.',
    fr: `Frais de maladie et d’accident (Krankheits- und Unfallkosten)${NB}: seule la part au-delà de 5${NB}% du revenu net (Nettoeinkommen) compte, et les vôtres sont en dessous.`,
    de: 'Krankheits- und Unfallkosten: Nur der Teil über 5 Prozent deines Nettoeinkommens zählt, und deine liegen darunter.',
    it: 'Spese per malattia e infortunio (Krankheits- und Unfallkosten): conta solo la parte oltre il 5 percento del tuo reddito netto (Nettoeinkommen), e le tue sono inferiori.',
  },
} satisfies Record<string, Text>;
