// Plain-words texts the engine attaches to a result (SPEC.md section 11b: second person, plain
// words, official French terms next to their gloss), so Claude can explain without stating rules
// from memory.
import { IFD_NOTE } from '@taxpresso/rules-ch';
import type { TaxYear } from './params.js';
import type { EstimateReason, Text } from './types.js';

const NB = '\u00a0';

export const ESTIMATE_TEXT: Record<EstimateReason, Text> = {
  'ge-2026-unpublished': {
    en: 'Geneva has not published two of its 2026 amounts yet: the limit for health insurance premiums (52.21) and the amounts for meals (31.60). They come with the 2026 guide, in January 2027. Until then the 2025 ones are used, so the cantonal and communal tax is an estimate where they count. The 2026 scales and the other 2026 amounts are the official ones.',
    fr: `Genève n’a pas encore publié deux de ses montants 2026${NB}: la limite des primes d’assurance-maladie (52.21) et les montants pour les repas (31.60). Ils arrivent avec le guide 2026, en janvier 2027. D’ici là, ceux de 2025 sont utilisés${NB}: l’impôt cantonal et communal est une estimation là où ils comptent. Les barèmes 2026 et les autres montants 2026 sont les officiels.`,
    de: 'Genf hat zwei seiner Beträge für 2026 noch nicht veröffentlicht: die Grenze für die Krankenkassenprämien (52.21) und die Beträge für die Mahlzeiten (31.60). Sie kommen mit der Wegleitung 2026, im Januar 2027. Bis dahin werden die von 2025 verwendet, deshalb ist die Kantons- und Gemeindesteuer dort, wo sie zählen, eine Schätzung. Die Tarife 2026 und die übrigen Beträge 2026 sind die offiziellen.',
    it: 'Ginevra non ha ancora pubblicato due dei suoi importi 2026: il limite per i premi della cassa malati (52.21) e gli importi per i pasti (31.60). Arrivano con la guida 2026, nel gennaio 2027. Fino ad allora si usano quelli del 2025, quindi l’imposta cantonale e comunale è una stima dove contano. Le scale 2026 e gli altri importi 2026 sono quelli ufficiali.',
  },
};

export const NOTE = {
  ages: {
    en: 'Health premium limits: adults are taken as 26 or older and children as 18 or younger, unless their age was given.',
    fr: `Limites des primes d’assurance-maladie${NB}: les adultes sont comptés dès 26 ans et les enfants jusqu’à 18 ans, sauf si leur âge est indiqué.`,
    de: 'Grenzen für die Krankenkassenprämien: Erwachsene gelten als 26 Jahre oder älter und Kinder als 18 Jahre oder jünger, sofern ihr Alter nicht angegeben wurde.',
    it: 'Limiti per i premi della cassa malati: gli adulti sono considerati di 26 anni o più e i figli di 18 anni o meno, salvo che la loro età sia stata indicata.',
  },
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  childcareSplit: {
    en: 'Childcare (frais de garde, 59.10 and 59.12) not computed: the maximum is per child (guide p. 30), and the childcare you gave for the household is above one child’s maximum, so how it splits between your children decides the deduction. Give what you paid for each child; until then the tax is not computed.',
    fr: `Frais de garde (59.10 et 59.12) non calculés${NB}: le maximum est par enfant (guide p. 30), et les frais indiqués pour le ménage dépassent le maximum d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Indiquez ce que vous avez payé pour chaque enfant${NB}; d’ici là, l’impôt n’est pas calculé.`,
    de: 'Kinderbetreuung (frais de garde, 59.10 und 59.12) nicht berechnet: das Maximum gilt pro Kind (Wegleitung S. 30), und die für den Haushalt angegebene Kinderbetreuung liegt über dem Maximum für ein Kind, die Aufteilung auf deine Kinder entscheidet also über den Abzug. Gib an, was du für jedes Kind bezahlt hast; bis dahin wird die Steuer nicht berechnet.',
    it: 'Custodia dei figli (frais de garde, 59.10 e 59.12) non calcolata: il massimo è per figlio (guida p. 30) e le spese di custodia che hai indicato per l’economia domestica superano il massimo di un figlio, quindi la ripartizione tra i tuoi figli determina la deduzione. Indica quanto hai pagato per ogni figlio; fino ad allora l’imposta non è calcolata.',
  },
  childcareAge: {
    en: 'Childcare (frais de garde, 59.10 and 59.12) counts only up to the month of the child’s 14th birthday (guide p. 30). The costs given for a child of 14 or more at the end of the year are not counted here.',
    fr: `Les frais de garde (59.10 et 59.12) ne comptent que jusqu’au mois du 14e anniversaire de l’enfant (guide p. 30). Les frais indiqués pour un enfant de 14 ans ou plus à la fin de l’année ne sont pas comptés ici.`,
    de: 'Kinderbetreuung (frais de garde, 59.10 und 59.12) zählt nur bis zum Monat des 14. Geburtstags des Kindes (Wegleitung S. 30). Die Kosten für ein Kind, das am Jahresende 14 oder älter ist, werden hier nicht gezählt.',
    it: 'La custodia dei figli (frais de garde, 59.10 e 59.12) conta solo fino al mese del 14° compleanno del figlio (guida p. 30). Le spese indicate per un figlio di 14 anni o più alla fine dell’anno non sono conteggiate qui.',
  },
  partialSplitting: {
    en: 'Shared custody: partial splitting (55.56 %) assumes a judgment or a signed agreement that you share the children’s care and costs half and half (LIPP art. 41 al. 4). Otherwise the parent who mainly supports them gets full splitting.',
    fr: `Garde alternée${NB}: le splitting partiel (55,56${NB}%) suppose un jugement ou une convention signée prévoyant une prise en charge et des frais partagés pour moitié (LIPP art. 41 al. 4). Sinon, le parent qui assume l’essentiel de l’entretien a le splitting intégral.`,
    de: 'Alternierende Obhut: das Teilsplitting (55,56 %) setzt ein Urteil oder eine unterzeichnete Vereinbarung voraus, dass ihr die Betreuung und die Kosten der Kinder je zur Hälfte tragt (LIPP art. 41 al. 4). Sonst erhält der Elternteil, der hauptsächlich für sie aufkommt, das volle Splitting.',
    it: 'Custodia alternata: lo splitting parziale (55,56 %) presuppone una sentenza o una convenzione firmata secondo cui vi dividete a metà la cura e le spese dei figli (LIPP art. 41 al. 4). Altrimenti il genitore che provvede principalmente al loro mantenimento ha lo splitting integrale.',
  },
  sharedCharges: {
    en: 'Shared custody without child support: each child counts as half a family charge (half the cantonal and federal child deductions, half the federal insurance amount per child, half the wealth deduction per child); the parent on the federal parental scale gets the whole reduction per child.',
    fr: `Garde alternée sans contribution d’entretien${NB}: chaque enfant compte pour une demi-charge de famille (moitié des déductions pour enfants, cantonale et fédérale, du montant fédéral d’assurance par enfant et de la déduction sur la fortune par enfant)${NB}; le parent au barème parental fédéral a toute la réduction par enfant.`,
    de: 'Alternierende Obhut ohne Unterhaltsbeiträge: jedes Kind zählt als halbe Familienlast (die Hälfte der kantonalen und der Bundes-Kinderabzüge, die Hälfte des Versicherungsbetrags des Bundes pro Kind, die Hälfte des Vermögensabzugs pro Kind); der Elternteil mit dem Elterntarif des Bundes erhält die ganze Ermässigung pro Kind.',
    it: 'Custodia alternata senza alimenti per i figli: ogni figlio conta come mezzo carico di famiglia (metà delle deduzioni per i figli cantonali e federali, metà dell’importo federale di assicurazione per figlio, metà della deduzione sulla sostanza per figlio); il genitore con la tariffa federale per genitori ha l’intera riduzione per figlio.',
  },
  ifdShared: IFD_NOTE.ifdShared,
  supportReceived: {
    en: 'Shared custody, child support received: you count as the parent who mainly supports the children, so they are full family charges here, with full splitting and the federal parental scale (barème parental).',
    fr: `Garde alternée, contribution d’entretien reçue${NB}: vous êtes le parent qui assure l’essentiel de l’entretien, les enfants sont donc des charges de famille entières ici, avec le splitting intégral et le barème parental fédéral.`,
    de: 'Alternierende Obhut, Unterhaltsbeiträge erhalten: du giltst als der Elternteil, der hauptsächlich für die Kinder aufkommt, sie sind deshalb hier volle Familienlasten, mit vollem Splitting und dem Elterntarif des Bundes (barème parental).',
    it: 'Custodia alternata, alimenti per i figli ricevuti: conti come il genitore che provvede principalmente ai figli, quindi qui sono carichi di famiglia interi, con splitting integrale e la tariffa federale per genitori (barème parental).',
  },
  supportPaid: {
    en: 'Shared custody, child support paid: the children count for the other parent, so no family charge, child deduction or parental scale here; the child support itself is what you deduct (53.10).',
    fr: `Garde alternée, contribution d’entretien versée${NB}: les enfants comptent pour l’autre parent, donc ni charge de famille, ni déduction pour enfant, ni barème parental ici${NB}; c’est la contribution elle-même que vous déduisez (53.10).`,
    de: 'Alternierende Obhut, Unterhaltsbeiträge bezahlt: die Kinder zählen beim anderen Elternteil, also hier keine Familienlast, kein Kinderabzug und kein Elterntarif; abziehen kannst du die Unterhaltsbeiträge selbst (53.10).',
    it: 'Custodia alternata, alimenti per i figli versati: i figli contano per l’altro genitore, quindi qui nessun carico di famiglia, deduzione per figli o tariffa per genitori; ciò che deduci sono gli alimenti stessi (53.10).',
  },
  iccCommutePricing: {
    en: 'Travel costs, cantonal tax: the Geneva guide caps them whatever the means of transport (p. 19 and 21) without saying how a bike or the kilometres are priced; Taxpresso prices them as the federal tax does (Form. 2a 2026 p. 6), then applies the Geneva cap.',
    fr: `Frais de déplacement, impôt cantonal${NB}: le guide genevois les plafonne quel que soit le moyen de transport (p. 19 et 21) sans dire comment compter un vélo ou les kilomètres${NB}; Taxpresso les compte comme l’impôt fédéral (formule 2a 2026 p. 6), puis applique le plafond genevois.`,
    de: 'Fahrkosten, Kantonssteuer: die Genfer Wegleitung begrenzt sie, egal mit welchem Verkehrsmittel (S. 19 und 21), ohne zu sagen, wie ein Velo oder die Kilometer bewertet werden; Taxpresso bewertet sie wie die direkte Bundessteuer (Form. 2a 2026 S. 6) und wendet dann die Genfer Grenze an.',
    it: 'Spese di trasferta, imposta cantonale: la guida ginevrina le limita qualunque sia il mezzo di trasporto (p. 19 e 21) senza dire come valutare una bicicletta o i chilometri; Taxpresso li valuta come l’imposta federale (Form. 2a 2026 p. 6) e poi applica il limite di Ginevra.',
  },
  bikeFlat: IFD_NOTE.bikeFlat,
  mealsIccLimited: {
    en: 'Meals (frais de repas), cantonal tax: counted only when the trip to work by public transport takes over 2 hours a day (guide p. 19), so here they count for the federal tax only.',
    fr: `Frais de repas, impôt cantonal${NB}: comptés seulement si le trajet en transports publics dépasse 2 heures par jour (guide p. 19)${NB}; ici, ils comptent pour l’impôt fédéral seulement.`,
    de: 'Mahlzeiten (frais de repas), Kantonssteuer: nur gezählt, wenn der Arbeitsweg mit dem öffentlichen Verkehr mehr als 2 Stunden pro Tag dauert (Wegleitung S. 19), hier zählen sie also nur für die direkte Bundessteuer.',
    it: 'Pasti (frais de repas), imposta cantonale: contati solo quando il tragitto con i mezzi pubblici dura più di 2 ore al giorno (guida p. 19), quindi qui contano solo per l’imposta federale.',
  },
  workFromHome: {
    en: 'Working from home almost every day: no travel costs or meals are counted, as neither is deductible on days worked from home (guide p. 20).',
    fr: `Télétravail presque tous les jours${NB}: ni frais de déplacement ni frais de repas ne sont comptés, car ils ne sont pas déductibles les jours de télétravail (guide p. 20).`,
    de: 'Fast täglich im Homeoffice: keine Fahrkosten und keine Mahlzeiten gezählt, da beides an Homeoffice-Tagen nicht abziehbar ist (Wegleitung S. 20).',
    it: 'Telelavoro quasi tutti i giorni: non sono contate né spese di trasferta né pasti, perché nessuno dei due è deducibile nei giorni di telelavoro (guida p. 20).',
  },
  shield: {
    en: 'Cantonal and communal tax not computed: your income and wealth taxes may exceed 60 % of your taxable income, where the tax shield (bouclier fiscal, LIPP art. 60) lowers the wealth tax. Taxpresso does not compute the shield yet; GeTax does.',
    fr: `Impôt cantonal et communal non calculé${NB}: vos impôts sur le revenu et la fortune pourraient dépasser 60${NB}% du revenu imposable, seuil du bouclier fiscal (LIPP art. 60) qui réduit l’impôt sur la fortune. Taxpresso ne le calcule pas encore${NB}; GeTax le fait.`,
    de: 'Kantons- und Gemeindesteuer nicht berechnet: deine Einkommens- und Vermögenssteuern könnten 60 % deines steuerbaren Einkommens übersteigen, dann senkt die Steuerbremse (bouclier fiscal, LIPP art. 60) die Vermögenssteuer. Taxpresso berechnet sie noch nicht; GeTax tut es.',
    it: 'Imposta cantonale e comunale non calcolata: le tue imposte sul reddito e sulla sostanza potrebbero superare il 60 % del tuo reddito imponibile, caso in cui lo scudo fiscale (bouclier fiscal, LIPP art. 60) riduce l’imposta sulla sostanza. Taxpresso non lo calcola ancora; GeTax sì.',
  },
  lineRounding: {
    en: 'Each cantonal and communal line (centimes, reduction, home care, communal shares) is rounded to the nearest 5 centimes, like every amount in the official tariff; the tariff does not spell out the rounding of these lines.',
    fr: `Chaque ligne cantonale et communale (centimes, diminution, aide à domicile, parts communales) est arrondie aux 5 centimes les plus proches, comme tous les montants du barème officiel${NB}; le barème ne précise pas l’arrondi de ces lignes.`,
    de: 'Jede Zeile der Kantons- und Gemeindesteuer (Zusatzrappen, Ermässigung, Hilfe zu Hause, Gemeindeanteile) wird auf die nächsten 5 Rappen gerundet, wie jeder Betrag im offiziellen Tarif; der Tarif erläutert die Rundung dieser Zeilen nicht.',
    it: 'Ogni riga cantonale e comunale (centesimi addizionali, riduzione, cure a domicilio, quote comunali) è arrotondata ai 5 centesimi più vicini, come ogni importo della tariffa ufficiale; la tariffa non precisa l’arrotondamento di queste righe.',
  },
  communalSplit: {
    en: 'Salary earned in another commune: your home commune taxes its privileged share of the base tax, and the rest goes to the communes in proportion to the income earned in each (LCP art. 295A). No document says which income measures it: Taxpresso takes the gross income (91.00), each salary in the commune where it is earned and all your other income in your home commune. The tax office may share it otherwise.',
    fr: `Salaire gagné dans une autre commune${NB}: votre commune de domicile impose sa part privilégiée de l’impôt de base, et le solde revient aux communes au prorata du revenu gagné dans chacune (LCP art. 295A). Aucun document ne dit quel revenu le mesure${NB}: Taxpresso prend le revenu brut (91.00), chaque salaire dans la commune où il est gagné et tous vos autres revenus dans votre commune de domicile. L’administration fiscale peut le répartir autrement.`,
    de: 'Lohn, der in einer anderen Gemeinde verdient wird: deine Wohngemeinde besteuert ihren privilegierten Anteil der Grundsteuer, und der Rest geht im Verhältnis zum in jeder Gemeinde verdienten Einkommen an die Gemeinden (LCP art. 295A). Kein Dokument sagt, welches Einkommen dafür massgebend ist: Taxpresso nimmt das Bruttoeinkommen (91.00), jeden Lohn in der Gemeinde, wo er verdient wird, und dein ganzes übriges Einkommen in deiner Wohngemeinde. Das Steueramt kann es anders aufteilen.',
    it: 'Salario guadagnato in un altro comune: il tuo comune di domicilio tassa la sua quota privilegiata dell’imposta di base, e il resto va ai comuni in proporzione al reddito guadagnato in ciascuno (LCP art. 295A). Nessun documento dice quale reddito lo misura: Taxpresso prende il reddito lordo (91.00), ogni salario nel comune in cui è guadagnato e tutti gli altri tuoi redditi nel tuo comune di domicilio. L’ufficio di tassazione può ripartirlo diversamente.',
  },
  subsidyIfd: {
    en: 'Health insurance subsidy: income for the cantonal tax (guide p. 27); for the federal tax it is left out of income (LIFD art. 24 let. d) and only the premiums left to pay are deducted. The Geneva guide does not say how the federal tax treats it.',
    fr: `Subside d’assurance-maladie${NB}: revenu pour l’impôt cantonal (guide p. 27)${NB}; pour l’impôt fédéral, il n’est pas compté comme revenu (LIFD art. 24 let. d) et seules les primes restant à charge sont déduites. Le guide genevois ne précise pas le traitement fédéral.`,
    de: 'Prämienverbilligung der Krankenkasse: Einkommen für die Kantonssteuer (Wegleitung S. 27); für die direkte Bundessteuer zählt sie nicht zum Einkommen (LIFD art. 24 let. d), und nur die noch selbst zu zahlenden Prämien werden abgezogen. Die Genfer Wegleitung sagt nicht, wie die direkte Bundessteuer sie behandelt.',
    it: 'Sussidio per la cassa malati: reddito per l’imposta cantonale (guida p. 27); per l’imposta federale non entra nel reddito (LIFD art. 24 let. d) e si deducono solo i premi rimasti a carico. La guida ginevrina non dice come lo tratta l’imposta federale.',
  },
  coupleOrder: {
    en: 'The federal married couple deduction (59.20) is taken before the medical costs and donations limits, as on the Geneva form; the federal law counts it among the social deductions, after them.',
    fr: `La déduction fédérale pour conjoints (59.20) est prise avant les limites des frais médicaux et des dons, comme sur la formule genevoise${NB}; la loi fédérale la classe parmi les déductions sociales, après elles.`,
    de: 'Der Ehepaarabzug des Bundes (59.20) wird vor den Grenzen für Krankheitskosten und Spenden abgezogen, wie auf dem Genfer Formular; das Bundesgesetz zählt ihn zu den Sozialabzügen, die danach kommen.',
    it: 'La deduzione federale per coniugi (59.20) è presa prima dei limiti per le spese mediche e le donazioni, come sul modulo ginevrino; la legge federale la conta tra le deduzioni sociali, dopo di essi.',
  },
  personalTax: {
    en: 'Taxe personnelle: not due when you have no taxable wealth and a taxable income under the law’s limit (LCP art. 377); the law says "revenu", read here as the taxable income.',
    fr: `Taxe personnelle${NB}: pas due sans fortune imposable et avec un revenu imposable sous la limite de la loi (LCP art. 377)${NB}; la loi dit «${NB}revenu${NB}», lu ici comme le revenu imposable.`,
    de: 'Taxe personnelle: nicht geschuldet, wenn du kein steuerbares Vermögen und ein steuerbares Einkommen unter der gesetzlichen Grenze hast (LCP art. 377); das Gesetz sagt "revenu", hier als steuerbares Einkommen gelesen.',
    it: 'Taxe personnelle: non dovuta quando non hai sostanza imponibile e hai un reddito imponibile sotto il limite di legge (LCP art. 377); la legge dice "revenu", qui inteso come reddito imponibile.',
  },
  capitalBuyIn: {
    en: 'Tax on your income not computed: you bought into your pension fund and took a lump sum from the 2nd pillar in the same year. The tax office may take back the buy-in’s deduction (rachat, 31.30; LPP art. 79b al. 3; guide p. 18), and the documents don’t say how much. The tax on the lump sum itself is computed. GeTax or the AFC can tell you more.',
    fr: `Impôt sur votre revenu non calculé${NB}: vous avez fait un rachat dans votre caisse de pension et reçu un capital du 2e pilier la même année. L’administration peut supprimer la déduction du rachat (31.30${NB}; LPP art. 79b al. 3${NB}; guide p. 18), et les documents ne disent pas de combien. L’impôt sur le capital lui-même est calculé. GeTax ou l’AFC peuvent vous en dire plus.`,
    de: 'Steuer auf deinem Einkommen nicht berechnet: du hast dich im selben Jahr in deine Pensionskasse eingekauft und eine Kapitalleistung aus der 2. Säule bezogen. Das Steueramt kann den Abzug für den Einkauf (rachat, 31.30; LPP art. 79b al. 3; Wegleitung S. 18) wieder aufrechnen, und die Dokumente sagen nicht, um wie viel. Die Steuer auf der Kapitalleistung selbst ist berechnet. GeTax oder die AFC können dir mehr sagen.',
    it: 'Imposta sul tuo reddito non calcolata: hai fatto un riscatto nella tua cassa pensione e ricevuto un capitale del 2° pilastro nello stesso anno. L’ufficio di tassazione può riprendere la deduzione del riscatto (rachat, 31.30; LPP art. 79b al. 3; guida p. 18), e i documenti non dicono in che misura. L’imposta sul capitale stesso è calcolata. GeTax o l’AFC possono dirti di più.',
  },
  capitalRounding: {
    en: 'Tax on pension capital, cantonal and communal: a fifth of the scale’s tax and each line after it are rounded to the nearest 5 centimes, and the commune of residence taxes the whole base. The AFC’s capital tariffs give the same rates to the hundredth of a percent (ge-2025-source-capital-icc-tariff); they don’t spell out the rounding of each line.',
    fr: `Impôt cantonal et communal sur les prestations en capital${NB}: le cinquième de l’impôt du barème et chaque ligne qui suit sont arrondis aux 5 centimes les plus proches, et la commune de domicile impose toute la base. Les barèmes de l’AFC pour les prestations en capital donnent les mêmes taux au centième de pour cent (ge-2025-source-capital-icc-tariff)${NB}; ils ne précisent pas l’arrondi de chaque ligne.`,
    de: 'Steuer auf Kapitalleistungen, Kanton und Gemeinde: ein Fünftel der Steuer laut Tarif und jede folgende Zeile werden auf die nächsten 5 Rappen gerundet, und die Wohngemeinde besteuert die ganze Basis. Die Kapitaltarife der AFC geben dieselben Sätze auf den Hundertstelprozent (ge-2025-source-capital-icc-tariff); sie erläutern die Rundung jeder Zeile nicht.',
    it: 'Imposta cantonale e comunale sulle prestazioni in capitale: un quinto dell’imposta della scala e ogni riga successiva sono arrotondati ai 5 centesimi più vicini, e il comune di domicilio tassa l’intera base. Le tariffe AFC per i capitali danno le stesse aliquote al centesimo di punto percentuale (ge-2025-source-capital-icc-tariff); non precisano l’arrotondamento di ogni riga.',
  },
  /** The same for 2026: its own tariff, where one line of 622 comes out a hundredth apart. */
  capitalRounding2026: {
    en: 'Tax on pension capital, cantonal and communal: a fifth of the scale’s tax and each line after it are rounded to the nearest 5 centimes, and the commune of residence taxes the whole base. The AFC’s 2026 capital tariff gives the same rates to the hundredth of a percent, but for one of its 622 lines (ge-2026-source-capital-icc-tariff); it doesn’t spell out the rounding of each line.',
    fr: `Impôt cantonal et communal sur les prestations en capital${NB}: le cinquième de l’impôt du barème et chaque ligne qui suit sont arrondis aux 5 centimes les plus proches, et la commune de domicile impose toute la base. Le barème 2026 de l’AFC pour les prestations en capital donne les mêmes taux au centième de pour cent, sauf pour une de ses 622 lignes (ge-2026-source-capital-icc-tariff)${NB}; il ne précise pas l’arrondi de chaque ligne.`,
    de: 'Steuer auf Kapitalleistungen, Kanton und Gemeinde: ein Fünftel der Steuer laut Tarif und jede folgende Zeile werden auf die nächsten 5 Rappen gerundet, und die Wohngemeinde besteuert die ganze Basis. Der Kapitaltarif 2026 der AFC gibt dieselben Sätze auf den Hundertstelprozent, ausser bei einer seiner 622 Zeilen (ge-2026-source-capital-icc-tariff); er erläutert die Rundung jeder Zeile nicht.',
    it: 'Imposta cantonale e comunale sulle prestazioni in capitale: un quinto dell’imposta della scala e ogni riga successiva sono arrotondati ai 5 centesimi più vicini, e il comune di domicilio tassa l’intera base. La tariffa AFC 2026 per i capitali dà le stesse aliquote al centesimo di punto percentuale, tranne per una delle sue 622 righe (ge-2026-source-capital-icc-tariff); non precisa l’arrotondamento di ogni riga.',
  },
  halfFranc: {
    en: 'Life insurance limit (52.15): half as much again gives a half franc, rounded down.',
    fr: `Limite assurance-vie (52.15)${NB}: l’augmentation de moitié donne un demi-franc, arrondi vers le bas.`,
    de: 'Grenze für die Lebensversicherung (52.15): die Erhöhung um die Hälfte ergibt einen halben Franken, abgerundet.',
    it: 'Limite assicurazione sulla vita (52.15): l’aumento della metà dà un mezzo franco, arrotondato per difetto.',
  },
} as const satisfies Record<string, Text>;

/**
 * The note on pricing travel costs for the cantonal tax, by tax year: it cites that year's document
 * for the federal pricing (docs/design/tax-years.md). For 2025, whose federal instructions are not
 * in the library, the 2025 guide gives the federal pricing itself (p. 20).
 */
export const ICC_COMMUTE_PRICING: Readonly<Record<TaxYear, Text>> = {
  2025: {
    en: 'Travel costs, cantonal tax: the Geneva guide caps them whatever the means of transport (p. 19 and 21) without saying how a bike or the kilometres are priced; Taxpresso prices them as the federal tax does (guide p. 20), then applies the Geneva cap.',
    fr: `Frais de déplacement, impôt cantonal${NB}: le guide genevois les plafonne quel que soit le moyen de transport (p. 19 et 21) sans dire comment compter un vélo ou les kilomètres${NB}; Taxpresso les compte comme l’impôt fédéral (guide p. 20), puis applique le plafond genevois.`,
    de: 'Fahrkosten, Kantonssteuer: die Genfer Wegleitung begrenzt sie, egal mit welchem Verkehrsmittel (S. 19 und 21), ohne zu sagen, wie ein Velo oder die Kilometer bewertet werden; Taxpresso bewertet sie wie die direkte Bundessteuer (Wegleitung S. 20) und wendet dann die Genfer Grenze an.',
    it: 'Spese di trasferta, imposta cantonale: la guida ginevrina le limita qualunque sia il mezzo di trasporto (p. 19 e 21) senza dire come valutare una bicicletta o i chilometri; Taxpresso li valuta come l’imposta federale (guida p. 20) e poi applica il limite di Ginevra.',
  },
  2026: NOTE.iccCommutePricing,
};
