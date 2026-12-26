// What the Solothurn engine says besides its lines: what it assumed, what it left out, what the
// documents don't spell out, and why a tax is not computed. Written for the person filing.
import type { Text } from '@taxpresso/rules-ch';

const NB = '\u00a0';

export const ESTIMATE_TEXT = {
  'input-estimate': {
    en: 'Some amounts are estimates.',
    fr: 'Certains montants sont des estimations.',
    de: 'Einige Beträge sind Schätzungen.',
    it: 'Alcuni importi sono stime.',
  },
} as const satisfies Record<string, Text>;

export const NOTE = {
  // Rules applied whose detail the documents don't spell out (unverifiedRules).
  rounding: {
    en: 'Rounding: the ordinance sets the income tax rate to seven decimals (VVStG § 4), but no document Taxpresso has says how the taxes themselves are rounded. Taxpresso rounds each to 5 centimes, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: l’ordonnance fixe le taux de l’impôt sur le revenu à sept décimales (VVStG § 4), mais aucun document dont dispose Taxpresso ne dit comment les impôts eux-mêmes sont arrondis. Taxpresso arrondit chacun à 5 centimes${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die Vollzugsverordnung legt den Steuersatz auf sieben Dezimalstellen fest (VVStG § 4), aber keine Unterlage, die Taxpresso hat, sagt, wie die Steuern selbst gerundet werden. Taxpresso rundet jede auf 5 Rappen, deshalb kann eine Rechnung um einige Rappen abweichen.',
    it: 'Arrotondamenti: l’ordinanza fissa l’aliquota dell’imposta sul reddito a sette decimali (VVStG § 4), ma nessun documento di cui Taxpresso dispone dice come si arrotondano le imposte stesse. Taxpresso arrotonda ciascuna a 5 centesimi, quindi un conteggio può differire di qualche centesimo.',
  },
  multipliers: {
    en: 'The 2026 multipliers (Steuerfüsse) of the canton, the communes and the churches, and the communes’ personal tax, come from the federal tax administration’s calculator: the canton’s own table could not be read. Check them on your bill.',
    fr: `Les coefficients 2026 (Steuerfüsse) du canton, des communes et des Églises, et l’impôt personnel des communes, viennent du calculateur de l’Administration fédérale des contributions${NB}: le tableau du canton n’a pas pu être lu. Vérifiez-les sur votre bordereau.`,
    de: 'Die Steuerfüsse 2026 des Kantons, der Gemeinden und der Kirchen und die Personalsteuer der Gemeinden stammen aus dem Steuerrechner der Eidgenössischen Steuerverwaltung: Die Tabelle des Kantons konnte nicht gelesen werden. Prüf sie auf deiner Rechnung.',
    it: 'I moltiplicatori 2026 (Steuerfüsse) del Cantone, dei comuni e delle Chiese, e l’imposta personale dei comuni, vengono dal calcolatore dell’Amministrazione federale delle contribuzioni: la tabella del Cantone non ha potuto essere letta. Controllali sul tuo conteggio.',
  },
  medicalBase: {
    en: 'Medical costs (Krankheitskosten): the law counts what is above 5 % of the net income (Reineinkommen) without saying whether these costs and donations are already off it. Taxpresso takes the income before both, as the federal tax does.',
    fr: `Frais médicaux (Krankheitskosten)${NB}: la loi retient ce qui dépasse 5${NB}% du revenu net (Reineinkommen) sans dire si ces frais et les dons en sont déjà retirés. Taxpresso prend le revenu avant les deux, comme l’impôt fédéral.`,
    de: 'Krankheitskosten: Das Gesetz zählt, was 5 % des Reineinkommens übersteigt, ohne zu sagen, ob diese Kosten und die Spenden davon schon abgezogen sind. Taxpresso nimmt das Einkommen vor beiden, wie die direkte Bundessteuer.',
    it: 'Spese per malattia (Krankheitskosten): la legge conta ciò che supera il 5 % del reddito netto (Reineinkommen) senza dire se queste spese e le donazioni ne sono già tolte. Taxpresso prende il reddito prima di entrambe, come l’imposta federale.',
  },
  childcareShared: {
    en: 'Childcare for a child whose parents live apart: the law gives a maximum per child and doesn’t say how two parents share it. Taxpresso counts what you paid up to that maximum; if the other parent deducts costs too, the tax office may accept less.',
    fr: `Frais de garde d’un enfant dont les parents vivent séparés${NB}: la loi donne un maximum par enfant sans dire comment deux parents se le partagent. Taxpresso compte ce que vous avez payé jusqu’à ce maximum${NB}; si l’autre parent déduit aussi des frais, l’administration peut admettre moins.`,
    de: 'Kinderbetreuung für ein Kind, dessen Eltern getrennt leben: Das Gesetz nennt einen Höchstbetrag pro Kind und sagt nicht, wie zwei Eltern ihn teilen. Taxpresso zählt, was du bezahlt hast, bis zu diesem Höchstbetrag; zieht der andere Elternteil auch Kosten ab, kann das Steueramt weniger anerkennen.',
    it: 'Custodia di un figlio i cui genitori vivono separati: la legge indica un massimo per figlio e non dice come lo dividono due genitori. Taxpresso conta quanto hai pagato fino a quel massimo; se anche l’altro genitore deduce spese, l’ufficio delle imposte può ammettere meno.',
  },
  churchHalfChild: {
    en: 'Church tax: a child of parents with joint authority counts with the parent who has the child deduction (StG § 249 Abs. 4bis). The law doesn’t say how it counts when each parent has half of it; Taxpresso counts the child with you.',
    fr: `Impôt ecclésiastique${NB}: un enfant dont les parents exercent l’autorité conjointe compte avec le parent qui a la déduction pour enfants (StG § 249 al. 4bis). La loi ne dit pas comment il compte quand chaque parent en a la moitié${NB}; Taxpresso compte l’enfant avec vous.`,
    de: 'Kirchensteuer: Ein Kind von Eltern mit gemeinsamer Sorge zählt beim Elternteil, der den Kinderabzug hat (StG § 249 Abs. 4bis). Das Gesetz sagt nicht, wie es zählt, wenn beide je die Hälfte haben; Taxpresso zählt das Kind bei dir.',
    it: 'Imposta di culto: un figlio di genitori con autorità congiunta conta con il genitore che ha la deduzione per i figli (StG § 249 Abs. 4bis). La legge non dice come conta quando ciascuno ne ha la metà; Taxpresso conta il figlio con te.',
  },
  // Why the tax is not computed (unsupported).
  childSupport: {
    en: 'Joint parental authority: whether you receive or pay child support decides how much of the child deduction is yours. Answer the question on child support.',
    fr: `Autorité parentale conjointe${NB}: recevoir ou verser une contribution d’entretien décide quelle part de la déduction pour enfants vous revient. Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge: Ob du Unterhaltsbeiträge erhältst oder bezahlst, entscheidet, wie viel vom Kinderabzug dir zusteht. Beantworte die Frage zu den Unterhaltsbeiträgen.',
    it: 'Autorità parentale congiunta: ricevere o versare alimenti decide quanta parte della deduzione per i figli ti spetta. Rispondi alla domanda sugli alimenti.',
  },
  mainUpkeep: {
    en: 'Joint parental authority without child support: the lower rate for parents (income divided by 1.9, StG § 44 Abs. 2), and the deduction for a child of age, go to the parent who mainly bears the children’s upkeep. Say whether that is you.',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: le taux réduit des parents (revenu divisé par 1,9, StG § 44 al. 2), et la déduction pour un enfant majeur, reviennent au parent qui assume l’essentiel de l’entretien des enfants. Dites si c’est vous.`,
    de: 'Gemeinsame elterliche Sorge ohne Unterhaltsbeiträge: Der tiefere Satz für Eltern (Einkommen geteilt durch 1,9, StG § 44 Abs. 2) und der Abzug für ein volljähriges Kind gehen an den Elternteil, der den Unterhalt der Kinder zur Hauptsache bestreitet. Gib an, ob du das bist.',
    it: 'Autorità parentale congiunta senza alimenti: l’aliquota ridotta dei genitori (reddito diviso per 1,9, StG § 44 Abs. 2), e la deduzione per un figlio maggiorenne, vanno al genitore che provvede in prevalenza al mantenimento dei figli. Indica se sei tu.',
  },
  coupleShared: {
    en: 'A married couple with a child whose parental authority is shared with a parent outside the household is not supported yet: how much of the child deduction is yours is not computed.',
    fr: `Un couple marié avec un enfant dont l’autorité parentale est partagée avec un parent hors du ménage n’est pas encore pris en charge${NB}: la part de la déduction pour enfants qui vous revient n’est pas calculée.`,
    de: 'Ein Ehepaar mit einem Kind, dessen elterliche Sorge mit einem Elternteil ausserhalb des Haushalts geteilt wird, wird noch nicht unterstützt: Wie viel vom Kinderabzug euch zusteht, wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio la cui autorità parentale è condivisa con un genitore esterno all’economia domestica non è ancora supportata: non è calcolata la parte della deduzione per i figli che vi spetta.',
  },
  childAge: {
    en: 'Say how old each child was at the end of the year (under 14, 14 or 15, 16 or 17, or of age and in training): the child deduction in joint custody and the church tax of a family of several confessions depend on it.',
    fr: `Dites quel âge avait chaque enfant à la fin de l’année (moins de 14 ans, 14 ou 15 ans, 16 ou 17 ans, ou majeur en formation)${NB}: la déduction pour enfants en garde conjointe et l’impôt ecclésiastique d’une famille de plusieurs confessions en dépendent.`,
    de: 'Gib an, wie alt jedes Kind am Jahresende war (unter 14, 14 oder 15, 16 oder 17, oder volljährig und in Ausbildung): Davon hängen der Kinderabzug bei gemeinsamer Sorge und die Kirchensteuer einer Familie mit mehreren Konfessionen ab.',
    it: 'Indica quanti anni aveva ogni figlio a fine anno (meno di 14, 14 o 15, 16 o 17, o maggiorenne e in formazione): ne dipendono la deduzione per i figli in custodia congiunta e l’imposta di culto di una famiglia di più confessioni.',
  },
  childChurch: {
    en: 'Church tax (Kirchensteuer): a family of several confessions shares it between the spouses and the children under 16 (StG § 249 Abs. 3). Say which church each child belongs to, or none.',
    fr: `Impôt ecclésiastique (Kirchensteuer)${NB}: une famille de plusieurs confessions le partage entre les conjoints et les enfants de moins de 16 ans (StG § 249 al. 3). Dites à quelle Église appartient chaque enfant, ou aucune.`,
    de: 'Kirchensteuer: Eine Familie mit mehreren Konfessionen teilt sie zwischen den Ehegatten und den Kindern unter 16 auf (StG § 249 Abs. 3). Gib an, zu welcher Kirche jedes Kind gehört, oder zu keiner.',
    it: 'Imposta di culto (Kirchensteuer): una famiglia di più confessioni la ripartisce tra i coniugi e i figli di meno di 16 anni (StG § 249 Abs. 3). Indica a quale Chiesa appartiene ogni figlio, o a nessuna.',
  },
  costsAboveSalary: {
    en: 'Your professional costs are higher than your net salary. For part-time work or part of the year the ordinance cuts the flat amounts “appropriately” without saying by how much (StVO 13 § 2 Abs. 3), so the tax is not computed.',
    fr: `Vos frais professionnels dépassent votre salaire net. Pour un travail à temps partiel ou une partie de l’année, l’ordonnance réduit les forfaits «${NB}de façon appropriée${NB}» sans dire de combien (StVO 13 § 2 al. 3)${NB}: l’impôt n’est pas calculé.`,
    de: 'Deine Berufskosten sind höher als dein Nettolohn. Bei Teilzeitarbeit oder einem Teil des Jahres kürzt die Verordnung die Pauschalen «angemessen», ohne zu sagen, um wie viel (StVO 13 § 2 Abs. 3), darum wird die Steuer nicht berechnet.',
    it: 'Le tue spese professionali superano il tuo salario netto. Per un lavoro a tempo parziale o una parte dell’anno l’ordinanza riduce i forfait «in modo adeguato» senza dire di quanto (StVO 13 § 2 Abs. 3), quindi l’imposta non è calcolata.',
  },
  childcareSplit: {
    en: 'Childcare (Drittbetreuung von Kindern) not computed: the maximum is per child, and the costs you gave for the household are above one child’s, so how they split between your children decides the deduction. Say what was paid for each child.',
    fr: `Frais de garde (Drittbetreuung von Kindern) non calculés${NB}: le maximum est par enfant, et les frais indiqués pour le ménage dépassent celui d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Dites ce qui a été payé pour chaque enfant.`,
    de: 'Drittbetreuung von Kindern nicht berechnet: Der Höchstbetrag gilt pro Kind, und die Kosten, die du für den Haushalt angegeben hast, liegen über dem für ein Kind, darum entscheidet die Aufteilung auf deine Kinder über den Abzug. Gib an, was für jedes Kind bezahlt wurde.',
    it: 'Custodia dei figli (Drittbetreuung von Kindern) non calcolata: il massimo è per figlio, e le spese che hai indicato per l’economia domestica superano quello di un figlio, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Indica quanto è stato pagato per ogni figlio.',
  },
  // What the engine assumed.
  pensions: {
    en: 'Pensions are counted as given: pension fund pensions in full (60 or 80 % only for some that began before 2002, StG § 30), and for a life annuity (Leibrente) only its taxable income share (§ 29 Abs. 2).',
    fr: `Les rentes sont comptées telles qu’indiquées${NB}: les rentes de caisse de pension en entier (60 ou 80${NB}% seulement pour certaines ayant commencé avant 2002, StG § 30), et pour une rente viagère (Leibrente) seulement sa part de rendement imposable (§ 29 al. 2).`,
    de: 'Renten werden wie angegeben gezählt: Pensionskassenrenten voll (nur 60 oder 80 % bei einigen, die vor 2002 begonnen haben, StG § 30), und bei einer Leibrente nur ihr steuerbarer Ertragsanteil (§ 29 Abs. 2).',
    it: 'Le rendite sono contate come indicate: le rendite della cassa pensione per intero (solo il 60 o l’80 % per alcune iniziate prima del 2002, StG § 30), e per una rendita vitalizia (Leibrente) solo la sua quota di reddito imponibile (§ 29 Abs. 2).',
  },
  pensioner: {
    en: 'Deduction for pensioners with a low income (Sozialabzug bei ungenügendem Reineinkommen): counted because an AHV or IV pension was given.',
    fr: `Déduction pour rentiers à revenu modeste (Sozialabzug bei ungenügendem Reineinkommen)${NB}: comptée parce qu’une rente AVS ou AI est indiquée.`,
    de: 'Sozialabzug bei ungenügendem Reineinkommen: gezählt, weil eine AHV- oder IV-Rente angegeben ist.',
    it: 'Deduzione per pensionati con reddito basso (Sozialabzug bei ungenügendem Reineinkommen): contata perché è indicata una rendita AVS o AI.',
  },
  pensionerMaybe: {
    en: 'With an AHV or IV pension and a low net income, a deduction for pensioners (Sozialabzug bei ungenügendem Reineinkommen) lowers this tax. Taxpresso counts it once your AHV or IV pension is in, from its attestation.',
    fr: `Avec une rente AVS ou AI et un revenu net modeste, une déduction pour rentiers (Sozialabzug bei ungenügendem Reineinkommen) réduit cet impôt. Taxpresso la compte dès que votre rente AVS ou AI est saisie, d’après son attestation.`,
    de: 'Mit einer AHV- oder IV-Rente und einem tiefen Reineinkommen senkt ein Abzug für Rentner (Sozialabzug bei ungenügendem Reineinkommen) diese Steuer. Taxpresso zählt ihn, sobald deine AHV- oder IV-Rente aus der Bescheinigung erfasst ist.',
    it: 'Con una rendita AVS o AI e un reddito netto basso, una deduzione per pensionati (Sozialabzug bei ungenügendem Reineinkommen) riduce questa imposta. Taxpresso la conta appena la tua rendita AVS o AI è inserita, dall’attestazione.',
  },
  freeTransport: {
    en: 'Your employer provides transport to work (box F of the salary certificate): no travel costs.',
    fr: `Votre employeur fournit le transport (case F du certificat de salaire)${NB}: pas de frais de déplacement.`,
    de: 'Dein Arbeitgeber stellt den Transport zur Arbeit (Feld F des Lohnausweises): keine Fahrkosten.',
    it: 'Il tuo datore di lavoro fornisce il trasporto al lavoro (casella F del certificato di salario): nessuna spesa di trasferta.',
  },
  workFromHome: {
    en: 'Working from home: neither travel costs nor meals away from home count for those days.',
    fr: `Télétravail${NB}: ni les frais de déplacement ni les repas pris à l’extérieur ne comptent pour ces jours.`,
    de: 'Homeoffice: An diesen Tagen zählen weder Fahrkosten noch auswärtige Verpflegung.',
    it: 'Telelavoro: per quei giorni non contano né le spese di trasferta né i pasti fuori casa.',
  },
  fullYearWork: {
    en: 'The flat work costs that don’t follow your salary (bicycle, meals for the year, the least amount of the other costs) are for a full year at full time. For part-time work or part of the year the canton cuts them, without saying by how much (StVO 13 § 2 Abs. 3).',
    fr: `Les forfaits professionnels qui ne suivent pas le salaire (vélo, repas pour l’année, minimum des autres frais) valent pour une année entière à plein temps. Pour un temps partiel ou une partie de l’année, le canton les réduit, sans dire de combien (StVO 13 § 2 al. 3).`,
    de: 'Die Pauschalen für Berufskosten, die nicht vom Lohn abhängen (Velo, Verpflegung fürs ganze Jahr, Mindestbetrag der übrigen Kosten), gelten für ein ganzes Jahr Vollzeit. Bei Teilzeit oder einem Teil des Jahres kürzt der Kanton sie, ohne zu sagen, um wie viel (StVO 13 § 2 Abs. 3).',
    it: 'I forfait professionali che non seguono il salario (bicicletta, pasti per l’anno, minimo delle altre spese) valgono per un anno intero a tempo pieno. Per un tempo parziale o una parte dell’anno il Cantone li riduce, senza dire di quanto (StVO 13 § 2 Abs. 3).',
  },
  actualCosts: {
    en: 'Other professional costs: your actual costs are higher than the 3 % flat amount and are used instead; you must prove all of them and that your job needs them.',
    fr: `Autres frais professionnels${NB}: vos frais effectifs dépassent le forfait de 3${NB}% et le remplacent${NB}; vous devez les prouver tous, ainsi que leur nécessité professionnelle.`,
    de: 'Übrige Berufskosten: Deine tatsächlichen Kosten sind höher als die Pauschale von 3 % und werden stattdessen verwendet; du musst sie alle und ihre berufliche Notwendigkeit nachweisen.',
    it: 'Altre spese professionali: le tue spese effettive superano il forfait del 3 % e sono usate al suo posto; devi comprovarle tutte, e la loro necessità professionale.',
  },
  driving: {
    en: 'Driving to work: the car or motorbike counts per kilometre only when there is no public transport or it can’t reasonably be used (health, a stop far away, a poor timetable); otherwise the public transport price counts (StVO 13 § 3).',
    fr: `Trajets en voiture ou moto${NB}: ils ne comptent au kilomètre que s’il n’y a pas de transports publics ou s’ils ne sont pas raisonnablement utilisables (santé, arrêt éloigné, horaire défavorable)${NB}; sinon, c’est leur prix qui compte (StVO 13 § 3).`,
    de: 'Arbeitsweg mit dem Fahrzeug: Auto oder Motorrad zählen nur dann pro Kilometer, wenn kein öffentliches Verkehrsmittel vorhanden oder zumutbar ist (Gebrechlichkeit, weit entfernte Haltestelle, ungünstiger Fahrplan); sonst zählt der Preis des öffentlichen Verkehrs (StVO 13 § 3).',
    it: 'Tragitto con veicolo privato: l’auto o la moto contano al chilometro solo se non ci sono mezzi pubblici o se non sono ragionevolmente utilizzabili (salute, fermata lontana, orario sfavorevole); altrimenti conta il loro prezzo (StVO 13 § 3).',
  },
  pillar3aAbove: {
    en: 'Pillar 3a: what you paid above the limit is not deductible.',
    fr: `Pilier 3a${NB}: ce que vous avez versé au-delà du plafond n’est pas déductible.`,
    de: 'Säule 3a: Was du über dem Höchstbetrag eingezahlt hast, ist nicht abzugsfähig.',
    it: 'Pilastro 3a: quanto hai versato oltre il limite non è deducibile.',
  },
  childcareWork: {
    en: 'Childcare is deductible only when it lets you work, train, or is due to an incapacity to work; for a married couple, both spouses. It is not counted here.',
    fr: `Les frais de garde ne sont déductibles que s’ils vous permettent de travailler ou de vous former, ou s’ils tiennent à une incapacité de travail${NB}; pour un couple marié, chez les deux conjoints. Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuung ist nur abzugsfähig, wenn sie mit Erwerbstätigkeit, Ausbildung oder Erwerbsunfähigkeit zusammenhängt; bei einem Ehepaar bei beiden. Sie wird hier nicht gezählt.',
    it: 'La custodia dei figli è deducibile solo se è legata al lavoro, alla formazione o a un’incapacità lavorativa; per una coppia sposata, di entrambi. Qui non è contata.',
  },
  childcareOver14: {
    en: 'Childcare is deductible for children under 14 only. It is not counted here.',
    fr: `Les frais de garde ne sont déductibles que pour les enfants de moins de 14 ans. Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuung ist nur für Kinder unter 14 abzugsfähig. Sie wird hier nicht gezählt.',
    it: 'La custodia dei figli è deducibile solo per i figli di meno di 14 anni. Qui non è contata.',
  },
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  childSupportPaid: {
    en: 'You pay child support: the child deduction goes to the parent who receives it, and you deduct the support instead (StG § 43 Abs. 1 Bst. a).',
    fr: `Vous versez une contribution d’entretien${NB}: la déduction pour enfants revient au parent qui la reçoit, et vous déduisez la contribution à la place (StG § 43 al. 1 let. a).`,
    de: 'Du bezahlst Unterhaltsbeiträge: Der Kinderabzug steht dem Elternteil zu, der sie erhält, und du ziehst stattdessen die Beiträge ab (StG § 43 Abs. 1 Bst. a).',
    it: 'Versi alimenti: la deduzione per i figli spetta al genitore che li riceve, e tu deduci invece gli alimenti (StG § 43 Abs. 1 Bst. a).',
  },
  halfChild: {
    en: 'Joint parental authority without child support: each parent has half of the child deduction (StG § 43 Abs. 1 Bst. a).',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: chaque parent a la moitié de la déduction pour enfants (StG § 43 al. 1 let. a).`,
    de: 'Gemeinsame elterliche Sorge ohne Unterhaltsbeiträge: Jeder Elternteil hat die Hälfte des Kinderabzugs (StG § 43 Abs. 1 Bst. a).',
    it: 'Autorità parentale congiunta senza alimenti: ogni genitore ha la metà della deduzione per i figli (StG § 43 Abs. 1 Bst. a).',
  },
  childIncome: {
    en: 'The child deduction ends when the child’s own taxable income is above CHF 11,400 (VVStG § 23). Say so if that is the case.',
    fr: `La déduction pour enfants tombe quand le revenu imposable de l’enfant dépasse CHF 11’400 (VVStG § 23). Signalez-le si c’est le cas.`,
    de: 'Der Kinderabzug fällt weg, wenn das steuerbare Einkommen des Kindes CHF 11’400 übersteigt (VVStG § 23). Sag es, wenn das der Fall ist.',
    it: 'La deduzione per i figli cade quando il reddito imponibile del figlio supera CHF 11’400 (VVStG § 23). Segnalalo se è il caso.',
  },
  aloneWithChildren: {
    en: 'You are taken to live alone with your children: the rate of your income divided by 1.9, and CHF 100,000 off your wealth instead of 60,000 (StG § 44 Abs. 2, § 71).',
    fr: `Vous êtes considéré comme vivant seul avec vos enfants${NB}: le taux de votre revenu divisé par 1,9, et CHF 100’000 de moins sur votre fortune au lieu de 60’000 (StG § 44 al. 2, § 71).`,
    de: 'Es wird angenommen, dass du allein mit deinen Kindern lebst: der Satz deines durch 1,9 geteilten Einkommens und CHF 100’000 statt 60’000 weniger Vermögen (StG § 44 Abs. 2, § 71).',
    it: 'Si considera che vivi solo con i tuoi figli: l’aliquota del tuo reddito diviso per 1,9, e CHF 100’000 in meno sulla sostanza invece di 60’000 (StG § 44 Abs. 2, § 71).',
  },
  adultElsewhere: {
    en: 'A child of age: the deduction goes to the parent who mainly bears its upkeep, and you said that isn’t you (StG § 43 Abs. 1 Bst. a).',
    fr: `Enfant majeur${NB}: la déduction revient au parent qui assume l’essentiel de son entretien, et vous avez dit que ce n’est pas vous (StG § 43 al. 1 let. a).`,
    de: 'Volljähriges Kind: Der Abzug steht dem Elternteil zu, der den Unterhalt überwiegend bestreitet, und du hast gesagt, dass du das nicht bist (StG § 43 Abs. 1 Bst. a).',
    it: 'Figlio maggiorenne: la deduzione spetta al genitore che provvede in prevalenza al suo mantenimento, e hai detto di non essere tu (StG § 43 Abs. 1 Bst. a).',
  },
  widowed: {
    en: 'Your spouse died in one of the last two years: the rate of your income divided by 1.9 still holds for you (StG § 44 Abs. 2 Bst. c).',
    fr: `Votre conjoint est décédé l’une des deux dernières années${NB}: le taux de votre revenu divisé par 1,9 vaut encore pour vous (StG § 44 al. 2 let. c).`,
    de: 'Dein Ehegatte ist in einem der letzten zwei Jahre gestorben: Der Satz deines durch 1,9 geteilten Einkommens gilt für dich weiterhin (StG § 44 Abs. 2 Bst. c).',
    it: 'Il tuo coniuge è morto in uno degli ultimi due anni: l’aliquota del tuo reddito diviso per 1,9 vale ancora per te (StG § 44 Abs. 2 Bst. c).',
  },
  churchNoRate: (church: Text, commune: string): Text => ({
    en: `Church tax: the federal calculator has no multiplier (Steuerfuss) for the ${church.en} church in ${commune}, so none is counted. The parish can confirm it.`,
    fr: `Impôt ecclésiastique${NB}: le calculateur fédéral n’a pas de coefficient (Steuerfuss) pour l’Église ${church.fr} à ${commune}, il n’est donc pas compté. La paroisse peut le confirmer.`,
    de: `Kirchensteuer: Der Steuerrechner des Bundes hat für die Kirche ${church.de} in ${commune} keinen Steuerfuss, darum wird keine gezählt. Die Kirchgemeinde kann es bestätigen.`,
    it: `Imposta di culto: il calcolatore federale non ha un moltiplicatore (Steuerfuss) per la Chiesa ${church.it} a ${commune}, quindi non è contata. La parrocchia può confermarlo.`,
  }),
  // What is not in the calculation.
  donationsMin: {
    en: 'Donations: under CHF 100 in the year, nothing is deductible.',
    fr: `Dons${NB}: en dessous de CHF 100 dans l’année, rien n’est déductible.`,
    de: 'Spenden: Unter CHF 100 im Jahr ist nichts abzugsfähig.',
    it: 'Donazioni: sotto CHF 100 nell’anno non è deducibile nulla.',
  },
  medicalBelow: {
    en: 'Medical costs: up to 5 % of the net income, nothing is deductible.',
    fr: `Frais médicaux${NB}: jusqu’à 5${NB}% du revenu net, rien n’est déductible.`,
    de: 'Krankheitskosten: Bis 5 % des Reineinkommens ist nichts abzugsfähig.',
    it: 'Spese per malattia: fino al 5 % del reddito netto non è deducibile nulla.',
  },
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
  drivingShort: {
    en: 'Travel to work by car or motorbike not counted: the way must be at least 1 km (StVO 13 § 3).',
    fr: `Trajets en voiture ou moto non comptés${NB}: le trajet doit faire au moins 1 km (StVO 13 § 3).`,
    de: 'Arbeitsweg mit Auto oder Motorrad nicht gezählt: Der Weg muss mindestens 1 km lang sein (StVO 13 § 3).',
    it: 'Tragitto con auto o moto non conteggiato: il percorso deve essere di almeno 1 km (StVO 13 § 3).',
  },
  localLevies: {
    en: 'Not in this calculation: the fire service replacement levy (Feuerwehrersatzabgabe), and the tax a citizens’ commune (Bürgergemeinde) may levy on its own citizens who live there (StG § 248).',
    fr: `Pas dans ce calcul${NB}: la taxe d’exemption du service du feu (Feuerwehrersatzabgabe), et l’impôt qu’une commune bourgeoise (Bürgergemeinde) peut lever sur ses propres bourgeois qui y vivent (StG § 248).`,
    de: 'Nicht in dieser Berechnung: die Feuerwehrersatzabgabe und die Steuer, die eine Bürgergemeinde von ihren eigenen Bürgerinnen und Bürgern erheben kann, die dort wohnen (StG § 248).',
    it: 'Non comprese in questo calcolo: la tassa d’esenzione dal servizio dei pompieri (Feuerwehrersatzabgabe) e l’imposta che un comune patriziale (Bürgergemeinde) può prelevare dai propri cittadini che vi abitano (StG § 248).',
  },
  otherDeductions: {
    en: 'Not in this calculation: the deductions for someone you support who can’t work (CHF 2,100), for a person in permanent care in your household (CHF 4,300) and for costs due to a disability. If one fits you, add it on the return.',
    fr: `Pas dans ce calcul${NB}: les déductions pour une personne à charge incapable de gagner sa vie (CHF 2’100), pour une personne nécessitant des soins permanents dans votre ménage (CHF 4’300) et pour des frais liés à un handicap. Si l’une vous concerne, ajoutez-la dans la déclaration.`,
    de: 'Nicht in dieser Berechnung: die Abzüge für eine unterstützte erwerbsunfähige Person (CHF 2’100), für eine dauernd pflegebedürftige Person in deinem Haushalt (CHF 4’300) und für behinderungsbedingte Kosten. Wenn einer auf dich zutrifft, trag ihn in der Steuererklärung ein.',
    it: 'Non comprese in questo calcolo: le deduzioni per una persona a carico inabile al lavoro (CHF 2’100), per una persona bisognosa di cure permanenti nella tua economia domestica (CHF 4’300) e per spese dovute a una disabilità. Se una ti riguarda, aggiungila nella dichiarazione.',
  },
  meanValue: {
    en: 'Securities with a low yield can count for less than their market value (StG § 67 Abs. 3): the canton takes the mean of that value and of their income capitalised at the savings rate of October. That rate isn’t known to Taxpresso, so your wealth tax is at most what is shown.',
    fr: `Les titres à faible rendement peuvent compter pour moins que leur valeur vénale (StG § 67 al. 3)${NB}: le canton prend la moyenne de cette valeur et de leur rendement capitalisé au taux de l’épargne d’octobre. Taxpresso ne connaît pas ce taux${NB}: votre impôt sur la fortune est au plus celui affiché.`,
    de: 'Wertschriften mit tiefem Ertrag können weniger zählen als ihr Verkehrswert (StG § 67 Abs. 3): Der Kanton nimmt das Mittel aus diesem Wert und ihrem Ertrag, kapitalisiert zum Zinssatz für Spareinlagen vom Oktober. Diesen Satz kennt Taxpresso nicht, darum ist deine Vermögenssteuer höchstens so hoch wie angezeigt.',
    it: 'I titoli a basso rendimento possono contare meno del loro valore venale (StG § 67 Abs. 3): il Cantone prende la media tra questo valore e il loro reddito capitalizzato al tasso del risparmio di ottobre. Taxpresso non conosce questo tasso, quindi la tua imposta sulla sostanza è al massimo quella indicata.',
  },
  childAssets: {
    en: 'Accounts of a child in joint custody: each parent declares half of their income and value (VVStG § 5 Abs. 3). Taxpresso counts them as you gave them.',
    fr: `Comptes d’un enfant en garde conjointe${NB}: chaque parent déclare la moitié de leur rendement et de leur valeur (VVStG § 5 al. 3). Taxpresso les compte tels que vous les avez indiqués.`,
    de: 'Konten eines Kindes in gemeinsamer Sorge: Jeder Elternteil gibt die Hälfte von Ertrag und Wert an (VVStG § 5 Abs. 3). Taxpresso zählt sie so, wie du sie angegeben hast.',
    it: 'Conti di un figlio in custodia congiunta: ogni genitore dichiara la metà del loro reddito e valore (VVStG § 5 Abs. 3). Taxpresso li conta come li hai indicati.',
  },
  childcareNoChild: {
    en: 'Childcare (Drittbetreuung von Kindern): not counted, no child under 14 living with you was given.',
    fr: `Frais de garde (Drittbetreuung von Kindern)${NB}: non comptés, aucun enfant de moins de 14 ans vivant avec vous n’est indiqué.`,
    de: 'Drittbetreuung von Kindern: nicht gezählt, es wurde kein Kind unter 14 angegeben, das bei dir lebt.',
    it: 'Custodia dei figli (Drittbetreuung von Kindern): non contata, non è stato indicato nessun figlio di meno di 14 anni che vive con te.',
  },
} satisfies Record<string, Text | ((church: Text, commune: string) => Text)>;
