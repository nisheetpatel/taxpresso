// Plain-words texts the engine attaches to a result (SPEC.md section 11b: second person, plain
// words, the official term next to its gloss), so Claude can explain without stating rules from
// memory.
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
    en: 'Rounding: the official documents Taxpresso has for Aargau say that income under CHF 100 and wealth under CHF 1,000 are dropped and that the simple income tax (einfache Steuer) is rounded down to the franc, but not how the cantonal, communal and church taxes are rounded. Taxpresso rounds each to 10 centimes, as the guide’s worked example does (Wegleitung 2025, Anhang II), so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: les documents officiels dont dispose Taxpresso pour Argovie disent que le revenu sous CHF 100 et la fortune sous CHF 1’000 sont laissés de côté et que l’impôt simple sur le revenu (einfache Steuer) est arrondi au franc inférieur, mais pas comment les impôts cantonal, communal et ecclésiastique sont arrondis. Taxpresso arrondit chacun à 10 centimes, comme l’exemple du guide (Wegleitung 2025, Anhang II)${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die amtlichen Unterlagen, die Taxpresso für den Aargau hat, sagen, dass Einkommen unter CHF 100 und Vermögen unter CHF 1’000 wegfallen und dass die einfache Einkommenssteuer auf den Franken abgerundet wird, aber nicht, wie die Kantons-, Gemeinde- und Kirchensteuern gerundet werden. Taxpresso rundet jede auf 10 Rappen, wie es das Rechenbeispiel der Wegleitung tut (Wegleitung 2025, Anhang II), deshalb kann eine Rechnung um einige Rappen abweichen.',
    it: 'Arrotondamenti: i documenti ufficiali di cui Taxpresso dispone per l’Argovia dicono che il reddito sotto CHF 100 e la sostanza sotto CHF 1’000 sono tralasciati e che l’imposta semplice sul reddito (einfache Steuer) è arrotondata al franco inferiore, ma non come sono arrotondate le imposte cantonale, comunale e di culto. Taxpresso arrotonda ciascuna a 10 centesimi, come fa l’esempio delle istruzioni (Wegleitung 2025, Anhang II), quindi un conteggio può differire di qualche centesimo.',
  },
  medicalRounding: {
    en: 'Medical costs (Krankheitskosten): the guide computes the own share (Selbstbehalt) as the net income x 5 : 95 without saying how it is rounded; Taxpresso takes it to the franc.',
    fr: `Frais médicaux (Krankheitskosten)${NB}: le guide calcule la part à charge (Selbstbehalt) comme le revenu net x 5 : 95 sans dire comment elle est arrondie${NB}; Taxpresso la prend au franc.`,
    de: 'Krankheitskosten: Die Wegleitung berechnet den Selbstbehalt als Reineinkommen x 5 : 95, ohne zu sagen, wie gerundet wird; Taxpresso nimmt ihn auf den Franken.',
    it: 'Spese per malattia (Krankheitskosten): le istruzioni calcolano la franchigia (Selbstbehalt) come reddito netto x 5 : 95 senza dire come è arrotondata; Taxpresso la prende al franco.',
  },
  medicalOrder: {
    en: 'Medical costs and donations: the law takes the own share of medical costs on the income less the deductions of §§ 35 to 40, without donations (§ 40a), and caps donations at 20 % of the income after the medical costs; the guide’s form lists donations (15.3) before the medical costs (17) and does not say whether its net income (Ziffer 20) includes them. Taxpresso follows the law.',
    fr: `Frais médicaux et dons${NB}: la loi calcule la part à charge des frais médicaux sur le revenu moins les déductions des §§ 35 à 40, sans les dons (§ 40a), et plafonne les dons à 20${NB}% du revenu après les frais médicaux${NB}; la formule du guide place les dons (15.3) avant les frais médicaux (17) et ne dit pas si son revenu net (Ziffer 20) les inclut. Taxpresso suit la loi.`,
    de: 'Krankheitskosten und Spenden: Das Gesetz berechnet den Selbstbehalt der Krankheitskosten auf dem Einkommen minus die Abzüge der §§ 35 bis 40, ohne Spenden (§ 40a), und begrenzt die Spenden auf 20 % des Einkommens nach den Krankheitskosten; das Formular der Wegleitung führt die Spenden (15.3) vor den Krankheitskosten (17) auf und sagt nicht, ob sein Reineinkommen (Ziffer 20) sie enthält. Taxpresso folgt dem Gesetz.',
    it: 'Spese per malattia e donazioni: la legge calcola la franchigia delle spese per malattia sul reddito meno le deduzioni dei §§ 35 a 40, senza le donazioni (§ 40a), e limita le donazioni al 20 % del reddito dopo le spese per malattia; il modulo delle istruzioni elenca le donazioni (15.3) prima delle spese per malattia (17) e non dice se il suo reddito netto (Ziffer 20) le comprende. Taxpresso segue la legge.',
  },
  maxBurdenRounding: {
    en: 'Maximum burden (Höchstbelastung): the law does not say how the cut is rounded or shared between the canton, the commune and the church. Taxpresso shows it as one cut, to the centime, and reads "jedoch höchstens auf die Hälfte der geschuldeten Vermögenssteuern" (StG § 56 Abs. 1) as: the cut is at most half of the wealth taxes.',
    fr: `Charge maximale (Höchstbelastung)${NB}: la loi ne dit pas comment la réduction est arrondie ni répartie entre le canton, la commune et l’Église. Taxpresso la montre en une seule réduction, au centime, et lit «${NB}jedoch höchstens auf die Hälfte der geschuldeten Vermögenssteuern${NB}» (LI § 56 al. 1) ainsi${NB}: la réduction est au plus la moitié des impôts sur la fortune.`,
    de: 'Höchstbelastung: Das Gesetz sagt nicht, wie die Kürzung gerundet oder zwischen Kanton, Gemeinde und Kirche aufgeteilt wird. Taxpresso zeigt sie als eine Kürzung, auf den Rappen, und liest «jedoch höchstens auf die Hälfte der geschuldeten Vermögenssteuern» (StG § 56 Abs. 1) so: Die Kürzung beträgt höchstens die Hälfte der Vermögenssteuern.',
    it: 'Onere massimo (Höchstbelastung): la legge non dice come la riduzione è arrotondata o ripartita tra il Cantone, il comune e la Chiesa. Taxpresso la mostra come un’unica riduzione, al centesimo, e legge «jedoch höchstens auf die Hälfte der geschuldeten Vermögenssteuern» (StG § 56 Abs. 1) così: la riduzione è al massimo la metà delle imposte sulla sostanza.',
  },
  twoEarnerLosses: {
    en: 'Deduction for two earners (Sonderabzug, 16): the guide limits it to the second earner’s income after professional costs, pillar 3a and buy-ins, and doesn’t say whether business losses of earlier years come off too. Taxpresso doesn’t take them off; if the tax office does, the deduction is lower.',
    fr: `Déduction pour double revenu (Sonderabzug, 16)${NB}: le guide la limite au revenu du deuxième revenu après frais professionnels, pilier 3a et rachats, sans dire si les pertes commerciales des années précédentes viennent aussi en moins. Taxpresso ne les retire pas${NB}; si l’administration le fait, la déduction est plus basse.`,
    de: 'Sonderabzug für zweitverdienende Eheteile (16): Die Wegleitung begrenzt ihn auf das Einkommen des zweiten Eheteils nach Berufskosten, Säule 3a und Einkäufen und sagt nicht, ob Geschäftsverluste früherer Jahre auch abgehen. Taxpresso zieht sie dort nicht ab; tut es das Steueramt, ist der Abzug tiefer.',
    it: 'Deduzione per doppio reddito (Sonderabzug, 16): la guida la limita al reddito del secondo coniuge dopo spese professionali, pilastro 3a e riscatti, senza dire se vanno tolte anche le perdite dell’attività degli anni precedenti. Taxpresso non le toglie; se lo fa l’ufficio delle imposte, la deduzione è più bassa.',
  },
  maxBurdenLosses: {
    en: 'Maximum burden (Höchstbelastung): the law adds exceptional deductions back to the net income before it cuts the taxes (StG § 56), and doesn’t say whether business losses of earlier years are among them. Taxpresso leaves them off, which gives the larger cut: the cantonal tax is at least what is shown.',
    fr: `Charge maximale (Höchstbelastung)${NB}: la loi réintègre les déductions extraordinaires dans le revenu net avant de réduire les impôts (LI § 56), sans dire si les pertes commerciales des années précédentes en font partie. Taxpresso ne les réintègre pas, ce qui donne la réduction la plus forte${NB}: l’impôt cantonal est au moins celui affiché.`,
    de: 'Höchstbelastung: Das Gesetz rechnet ausserordentliche Aufwendungen zum Reineinkommen hinzu, bevor es die Steuern herabsetzt (§ 56 StG), und sagt nicht, ob Geschäftsverluste früherer Jahre dazugehören. Taxpresso rechnet sie nicht hinzu, was die grössere Herabsetzung ergibt: Die Kantonssteuer beträgt mindestens den angezeigten Betrag.',
    it: 'Onere massimo (Höchstbelastung): la legge aggiunge al reddito netto le deduzioni straordinarie prima di ridurre le imposte (StG § 56), senza dire se ne fanno parte le perdite dell’attività degli anni precedenti. Taxpresso non le aggiunge, il che dà la riduzione maggiore: l’imposta cantonale è almeno quella mostrata.',
  },
  // Why the tax is not computed (unsupported).
  childSupport: {
    en: 'Shared parental authority: whether you receive or pay child support decides who counts the children (child deduction, Tarif B). Answer the question on child support.',
    fr: `Autorité parentale conjointe${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants (déduction pour enfants, Tarif B). Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge: Ob du Unterhaltsbeiträge erhältst oder bezahlst, entscheidet, wer die Kinder zählt (Kinderabzug, Tarif B). Beantworte die Frage zu den Unterhaltsbeiträgen.',
    it: 'Autorità parentale congiunta: ricevere o versare alimenti decide chi conta i figli (deduzione per i figli, Tarif B). Rispondi alla domanda sugli alimenti.',
  },
  mainUpkeep: {
    en: 'Shared parental authority without child support: the child deduction and Tarif B go to the parent who mainly bears the children’s upkeep (Wegleitung 2025, 19.1). Say whether that is you.',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: la déduction pour enfants et le Tarif B reviennent au parent qui assume l’essentiel de l’entretien des enfants (Wegleitung 2025, 19.1). Dites si c’est vous.`,
    de: 'Gemeinsame elterliche Sorge ohne Unterhaltsbeiträge: Der Kinderabzug und der Tarif B gehen an den Elternteil, der überwiegend für den Unterhalt der Kinder aufkommt (Wegleitung 2025, 19.1). Gib an, ob du das bist.',
    it: 'Autorità parentale congiunta senza alimenti: la deduzione per i figli e il Tarif B vanno al genitore che provvede in prevalenza al mantenimento dei figli (Wegleitung 2025, 19.1). Indica se sei tu.',
  },
  coupleShared: {
    en: 'A married couple with a child whose parental authority is shared with a parent outside the household is not supported yet: who counts that child is not computed.',
    fr: `Un couple marié avec un enfant dont l’autorité parentale est partagée avec un parent hors du ménage n’est pas encore pris en charge${NB}: qui compte cet enfant n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind, dessen elterliche Sorge mit einem Elternteil ausserhalb des Haushalts geteilt wird, wird noch nicht unterstützt: Wer dieses Kind zählt, wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio la cui autorità parentale è condivisa con un genitore esterno all’economia domestica non è ancora supportata: non è calcolato chi conta questo figlio.',
  },
  childBand: {
    en: 'Say how old each child was at the end of the year (under 14, 14 to 17, or of age and in education): the child deduction (Kinderabzug) depends on it.',
    fr: `Dites quel âge avait chaque enfant à la fin de l’année (moins de 14 ans, 14 à 17 ans, ou majeur en formation)${NB}: la déduction pour enfants (Kinderabzug) en dépend.`,
    de: 'Gib an, wie alt jedes Kind am Jahresende war (unter 14, 14 bis 17 oder volljährig und in Ausbildung): Davon hängt der Kinderabzug ab.',
    it: 'Indica quanti anni aveva ogni figlio a fine anno (meno di 14, da 14 a 17, o maggiorenne e in formazione): da questo dipende la deduzione per i figli (Kinderabzug).',
  },
  parish: {
    en: 'Your commune has a further parish of your church (Zusatzkirche) with its own church tax rate. Say which parish you belong to (the names are those of the canton’s list).',
    fr: `Votre commune a une paroisse supplémentaire de votre Église (Zusatzkirche) avec son propre taux d’impôt ecclésiastique. Dites à quelle paroisse vous appartenez (les noms sont ceux de la liste du canton).`,
    de: 'Deine Gemeinde hat eine weitere Kirchgemeinde deiner Kirche (Zusatzkirche) mit eigenem Kirchensteuersatz. Gib an, zu welcher Kirchgemeinde du gehörst (die Namen sind die der Liste des Kantons).',
    it: 'Il tuo comune ha un’altra parrocchia della tua Chiesa (Zusatzkirche) con una propria aliquota dell’imposta di culto. Indica a quale parrocchia appartieni (i nomi sono quelli della lista del Cantone).',
  },
  churchMixed: {
    en: 'Church tax (Kirchensteuer) left out, so the tax shown is a minimum: when the spouses belong to different churches, or only one to a church, the law shares the church tax by the number of family members of each confession (StG § 154 Abs. 3), and the documents Taxpresso has don’t say how members without a church and children count.',
    fr: `Impôt ecclésiastique non compté, l’impôt affiché est donc un minimum${NB}: quand les époux appartiennent à des Églises différentes, ou un seul à une Église, la loi partage l’impôt selon le nombre de membres de la famille de chaque confession (LI § 154 al. 3), et les documents dont dispose Taxpresso ne disent pas comment comptent les membres sans Église et les enfants.`,
    de: 'Kirchensteuer nicht mitgerechnet, die angezeigte Steuer ist also ein Mindestbetrag: Gehören die Ehegatten verschiedenen Kirchen an, oder nur einer von beiden einer Kirche, teilt das Gesetz die Kirchensteuer nach der Zahl der Familienmitglieder jeder Konfession auf (StG § 154 Abs. 3), und die Unterlagen, die Taxpresso hat, sagen nicht, wie Mitglieder ohne Kirche und Kinder zählen.',
    it: 'Imposta di culto (Kirchensteuer) non compresa, l’imposta indicata è quindi un minimo: se i coniugi appartengono a Chiese diverse, o solo uno a una Chiesa, la legge ripartisce l’imposta di culto secondo il numero di membri della famiglia di ogni confessione (StG § 154 Abs. 3), e i documenti di cui Taxpresso dispone non dicono come contano i membri senza Chiesa e i figli.',
  },
  churchForCap: {
    en: 'Your taxes may be cut by the maximum burden (Höchstbelastung, StG § 56), which counts the church tax too. Say whether you pay church tax, and to which church.',
    fr: `Vos impôts peuvent être réduits par la charge maximale (Höchstbelastung, LI § 56), qui compte aussi l’impôt ecclésiastique. Dites si vous payez l’impôt ecclésiastique, et à quelle Église.`,
    de: 'Deine Steuern können durch die Höchstbelastung (StG § 56) gekürzt werden, die auch die Kirchensteuer mitzählt. Gib an, ob du Kirchensteuer bezahlst, und an welche Kirche.',
    it: 'Le tue imposte possono essere ridotte dall’onere massimo (Höchstbelastung, StG § 56), che conta anche l’imposta di culto. Indica se paghi l’imposta di culto e a quale Chiesa.',
  },
  lowIncomeStep: {
    en: 'Your income is just above a step of the low-income deduction (zusätzlicher Sozialabzug für tiefe Einkommen). The law says the marginal tax burden at a step never exceeds 100 % (StG § 43 Abs. 3) but not how this is applied, so the tax is not computed. Your commune’s tax office (Gemeindesteueramt) can tell you.',
    fr: `Votre revenu dépasse de peu un palier de la déduction supplémentaire pour revenus modestes (zusätzlicher Sozialabzug für tiefe Einkommen). La loi dit que la charge marginale à un palier ne dépasse jamais 100${NB}% (LI § 43 al. 3) mais pas comment l’appliquer${NB}: l’impôt n’est pas calculé. Le service des impôts de votre commune (Gemeindesteueramt) peut vous renseigner.`,
    de: 'Dein Einkommen liegt knapp über einer Stufe des Abzugs für tiefe Einkommen (zusätzlicher Sozialabzug für tiefe Einkommen). Laut Gesetz übersteigt die Grenzsteuerbelastung bei einer Stufe nie 100 % (StG § 43 Abs. 3), aber es sagt nicht, wie das angewendet wird, darum wird die Steuer nicht berechnet. Das Gemeindesteueramt deiner Gemeinde kann dir Auskunft geben.',
    it: 'Il tuo reddito è appena sopra uno scaglione della deduzione per redditi bassi (zusätzlicher Sozialabzug für tiefe Einkommen). La legge dice che l’onere fiscale marginale a uno scaglione non supera mai il 100 % (StG § 43 Abs. 3) ma non come applicarlo, quindi l’imposta non è calcolata. L’ufficio delle imposte del tuo comune (Gemeindesteueramt) può informarti.',
  },
  costsAboveSalary: {
    en: 'Your professional costs are higher than your net salary, and the documents Taxpresso has for Aargau don’t say whether they are cut to it: the tax is not computed.',
    fr: `Vos frais professionnels dépassent votre salaire net, et les documents dont dispose Taxpresso pour Argovie ne disent pas s’ils y sont ramenés${NB}: l’impôt n’est pas calculé.`,
    de: 'Deine Berufskosten sind höher als dein Nettolohn, und die Unterlagen, die Taxpresso für den Aargau hat, sagen nicht, ob sie darauf gekürzt werden: Die Steuer wird nicht berechnet.',
    it: 'Le tue spese professionali superano il tuo salario netto, e i documenti di cui Taxpresso dispone per l’Argovia non dicono se sono ridotte a esso: l’imposta non è calcolata.',
  },
  catchUp2025: {
    en: 'A pillar 3a catch-up payment (Einkauf in die Säule 3a) is possible from tax year 2026 only, for gaps from 2025.',
    fr: `Un rachat dans le pilier 3a (Einkauf in die Säule 3a) n’est possible qu’à partir de l’année fiscale 2026, pour des lacunes dès 2025.`,
    de: 'Eine Nachzahlung in die Säule 3a (Einkauf in die Säule 3a) ist erst ab dem Steuerjahr 2026 möglich, für Lücken ab 2025.',
    it: 'Un riscatto nel pilastro 3a (Einkauf in die Säule 3a) è possibile solo dall’anno fiscale 2026, per lacune dal 2025.',
  },
  // What the engine assumed.
  insuranceFlat: {
    en: 'Insurance premiums and savings interest (Versicherungsprämien und Zinsen von Sparkapitalien): Aargau grants a flat amount whatever you paid, so the premiums you gave don’t change it.',
    fr: `Primes d’assurance et intérêts d’épargne (Versicherungsprämien und Zinsen von Sparkapitalien)${NB}: Argovie accorde un forfait quel que soit le montant payé${NB}; les primes indiquées ne le changent pas.`,
    de: 'Versicherungsprämien und Zinsen von Sparkapitalien: Der Aargau gewährt eine Pauschale, egal was du bezahlt hast, darum ändern die Prämien, die du angegeben hast, nichts daran.',
    it: 'Premi assicurativi e interessi sui risparmi (Versicherungsprämien und Zinsen von Sparkapitalien): l’Argovia concede un forfait qualunque sia l’importo pagato, quindi i premi che hai indicato non lo cambiano.',
  },
  pensions: {
    en: 'Pensions are counted as given: pension fund pensions in full (80 % only for some pensions that began before 2002), and for a life annuity (Leibrente) only its taxable income share (Wegleitung 2025, section 3).',
    fr: `Les rentes sont comptées telles qu’indiquées${NB}: les rentes de caisse de pension en entier (80${NB}% seulement pour certaines rentes ayant commencé avant 2002), et pour une rente viagère (Leibrente) seulement sa part de rendement imposable (Wegleitung 2025, section 3).`,
    de: 'Renten werden wie angegeben gezählt: Pensionskassenrenten voll (nur 80 % bei einigen Renten, die vor 2002 begonnen haben), und bei einer Leibrente nur ihr steuerbarer Ertragsanteil (Wegleitung 2025, Abschnitt 3).',
    it: 'Le rendite sono contate come indicate: le rendite della cassa pensione per intero (solo l’80 % per alcune rendite iniziate prima del 2002), e per una rendita vitalizia (Leibrente) solo la sua quota di reddito imponibile (Wegleitung 2025, sezione 3).',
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
  actualCosts: {
    en: 'Other professional costs: your actual costs are higher than the 3 % flat amount and are used instead; they must be listed and proven in full.',
    fr: `Autres frais professionnels${NB}: vos frais effectifs dépassent le forfait de 3${NB}% et le remplacent${NB}; ils doivent être listés et entièrement justifiés.`,
    de: 'Übrige Berufskosten: Deine effektiven Kosten sind höher als die Pauschale von 3 % und werden stattdessen verwendet; sie müssen vollständig aufgelistet und belegt werden.',
    it: 'Altre spese professionali: le tue spese effettive superano il forfait del 3 % e sono usate al suo posto; devono essere elencate e documentate per intero.',
  },
  driving: {
    en: 'Driving to work: the car or motorbike counts only when public transport can’t reasonably be used (no connection, more than an hour a day saved, required by your employer, or health); otherwise the public transport price counts (Wegleitung 2025, 10.1).',
    fr: `Trajets en voiture ou moto${NB}: ils ne comptent que si les transports publics ne sont pas raisonnablement utilisables (pas de liaison, plus d’une heure gagnée par jour, exigence de l’employeur ou santé)${NB}; sinon, c’est le prix des transports publics qui compte (Wegleitung 2025, 10.1).`,
    de: 'Arbeitsweg mit dem Fahrzeug: Auto oder Motorrad zählen nur, wenn die öffentlichen Verkehrsmittel nicht zumutbar sind (keine Verbindung, mehr als eine Stunde pro Tag gespart, vom Arbeitgeber verlangt oder gesundheitliche Gründe); sonst zählt der Preis der öffentlichen Verkehrsmittel (Wegleitung 2025, 10.1).',
    it: 'Tragitto con veicolo privato: l’auto o la moto contano solo quando i mezzi pubblici non sono ragionevolmente utilizzabili (nessun collegamento, più di un’ora al giorno risparmiata, richiesto dal datore di lavoro o motivi di salute); altrimenti conta il prezzo dei mezzi pubblici (Wegleitung 2025, 10.1).',
  },
  pillar3aEarned: {
    en: 'Pillar 3a: the deduction is at most your earned income after professional costs (Wegleitung 2025, 13.2), so part of what you paid is not deductible.',
    fr: `Pilier 3a${NB}: la déduction est au plus le revenu d’activité après frais professionnels (Wegleitung 2025, 13.2)${NB}; une partie de ce que vous avez versé n’est pas déductible.`,
    de: 'Säule 3a: Der Abzug beträgt höchstens dein Erwerbseinkommen nach Berufskosten (Wegleitung 2025, 13.2), darum ist ein Teil deiner Einzahlung nicht abzugsfähig.',
    it: 'Pilastro 3a: la deduzione è al massimo il tuo reddito da attività lucrativa dopo le spese professionali (Wegleitung 2025, 13.2), quindi una parte di quanto hai versato non è deducibile.',
  },
  pillar3aAbove: {
    en: 'Pillar 3a: what you paid above the limit is not deductible.',
    fr: `Pilier 3a${NB}: ce que vous avez versé au-delà du plafond n’est pas déductible.`,
    de: 'Säule 3a: Was du über dem Höchstbetrag eingezahlt hast, ist nicht abzugsfähig.',
    it: 'Pilastro 3a: quanto hai versato oltre il limite non è deducibile.',
  },
  childcareWork: {
    en: 'Childcare (Kinderbetreuungskosten) is deductible only when the parents caring for the child work, train or can’t work; for a married couple, both at the same time. It is not counted here.',
    fr: `Les frais de garde (Kinderbetreuungskosten) ne sont déductibles que si les parents qui s’occupent de l’enfant travaillent, se forment ou sont incapables de travailler${NB}; pour un couple marié, les deux en même temps. Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuungskosten sind nur abzugsfähig, wenn die Eltern, die das Kind betreuen, arbeiten, in Ausbildung sind oder erwerbsunfähig sind; bei einem Ehepaar beide zur gleichen Zeit. Sie werden hier nicht gezählt.',
    it: 'Le spese di custodia dei figli (Kinderbetreuungskosten) sono deducibili solo quando i genitori che si occupano del figlio lavorano, sono in formazione o sono inabili al lavoro; per una coppia sposata, entrambi allo stesso tempo. Qui non sono contate.',
  },
  childcareYear: {
    en: 'Childcare: the limit per child is for a full year of work or training; for part of the year it is cut in proportion (Wegleitung 2025, 15.0). Taxpresso takes a full year.',
    fr: `Frais de garde${NB}: le plafond par enfant vaut pour une année entière d’activité ou de formation${NB}; pour une partie de l’année, il est réduit en proportion (Wegleitung 2025, 15.0). Taxpresso compte une année entière.`,
    de: 'Kinderbetreuung: Der Höchstbetrag pro Kind gilt für ein ganzes Jahr Arbeit oder Ausbildung; bei einem Teil des Jahres wird er anteilig gekürzt (Wegleitung 2025, 15.0). Taxpresso rechnet mit einem ganzen Jahr.',
    it: 'Custodia dei figli: il limite per figlio vale per un anno intero di lavoro o formazione; per una parte dell’anno è ridotto in proporzione (Wegleitung 2025, 15.0). Taxpresso considera un anno intero.',
  },
  childcareOver14: {
    en: 'Childcare is deductible for children under 14 only; for a child who turned 14 during the year, the costs up to the end of the birthday month count in proportion (Merkblatt Kinderbetreuungskosten, 3.4). It is not counted here.',
    fr: `Les frais de garde ne sont déductibles que pour les enfants de moins de 14 ans${NB}; pour un enfant qui a eu 14 ans dans l’année, les frais jusqu’à la fin du mois de son anniversaire comptent en proportion (Merkblatt Kinderbetreuungskosten, 3.4). Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuung ist nur für Kinder unter 14 abzugsfähig; bei einem Kind, das im Laufe des Jahres 14 wurde, zählen die Kosten bis Ende des Geburtstagsmonats anteilig (Merkblatt Kinderbetreuungskosten, 3.4). Sie wird hier nicht gezählt.',
    it: 'La custodia dei figli è deducibile solo per i figli di meno di 14 anni; per un figlio che ha compiuto 14 anni nel corso dell’anno, le spese fino alla fine del mese del compleanno contano in proporzione (Merkblatt Kinderbetreuungskosten, 3.4). Qui non è contata.',
  },
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  sharedChildcare: {
    en: 'Childcare for a child whose parents live apart and share authority or custody: each parent deducts what they paid, at most CHF 12,500 per child, unless you ask for another split and prove it (Merkblatt Kinderbetreuungskosten, 4.7).',
    fr: `Frais de garde d’un enfant dont les parents vivent séparés et partagent l’autorité ou la garde${NB}: chacun déduit ce qu’il a payé, au plus CHF 12’500 par enfant, sauf autre répartition demandée et prouvée (Merkblatt Kinderbetreuungskosten, 4.7).`,
    de: 'Kinderbetreuung für ein Kind, dessen Eltern getrennt leben und sich Sorge oder Obhut teilen: Jeder Elternteil zieht ab, was er bezahlt hat, höchstens CHF 12’500 pro Kind, ausser du verlangst eine andere Aufteilung und weist sie nach (Merkblatt Kinderbetreuungskosten, 4.7).',
    it: 'Custodia di un figlio i cui genitori vivono separati e condividono l’autorità o la custodia: ogni genitore deduce quanto ha pagato, al massimo CHF 12’500 per figlio, salvo che tu chieda un’altra ripartizione e la comprovi (Merkblatt Kinderbetreuungskosten, 4.7).',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (Wegleitung 2025, 19.1).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (Wegleitung 2025, 19.1).`,
    de: 'Du bezahlst Unterhaltsbeiträge: Die Kinder zählen für den Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (Wegleitung 2025, 19.1).',
    it: 'Versi alimenti: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (Wegleitung 2025, 19.1).',
  },
  notMainUpkeep: {
    en: 'You don’t mainly bear the children’s upkeep: the child deduction and Tarif B go to the other parent (Wegleitung 2025, 19.1).',
    fr: `Vous n’assumez pas l’essentiel de l’entretien des enfants${NB}: la déduction pour enfants et le Tarif B reviennent à l’autre parent (Wegleitung 2025, 19.1).`,
    de: 'Du kommst nicht überwiegend für den Unterhalt der Kinder auf: Der Kinderabzug und der Tarif B gehen an den anderen Elternteil (Wegleitung 2025, 19.1).',
    it: 'Non provvedi in prevalenza al mantenimento dei figli: la deduzione per i figli e il Tarif B vanno all’altro genitore (Wegleitung 2025, 19.1).',
  },
  childrenChurch: {
    en: 'Church tax: your children are taken to belong to your church. A family of several confessions shares the church tax by the number of members of each (StG § 154 Abs. 3).',
    fr: `Impôt ecclésiastique${NB}: vos enfants sont comptés comme membres de votre Église. Une famille de plusieurs confessions partage l’impôt selon le nombre de membres de chacune (LI § 154 al. 3).`,
    de: 'Kirchensteuer: Deine Kinder werden deiner Kirche zugerechnet. Eine Familie mit mehreren Konfessionen teilt die Kirchensteuer nach der Zahl der Mitglieder jeder Konfession auf (StG § 154 Abs. 3).',
    it: 'Imposta di culto: i tuoi figli sono considerati membri della tua Chiesa. Una famiglia di più confessioni ripartisce l’imposta di culto secondo il numero di membri di ciascuna (StG § 154 Abs. 3).',
  },
  maxBurdenChurch: {
    en: 'Maximum burden (Höchstbelastung): the church tax you said you pay is counted, as the law asks.',
    fr: `Charge maximale (Höchstbelastung)${NB}: l’impôt ecclésiastique que vous avez indiqué est compté, comme la loi le demande.`,
    de: 'Höchstbelastung: Die Kirchensteuer, die du laut deiner Angabe bezahlst, wird mitgezählt, wie es das Gesetz verlangt.',
    it: 'Onere massimo (Höchstbelastung): l’imposta di culto che hai indicato di pagare è contata, come chiede la legge.',
  },
  // What is not in the calculation.
  donationsMin: {
    en: 'Donations: under CHF 100 in the year, nothing is deductible.',
    fr: `Dons${NB}: en dessous de CHF 100 dans l’année, rien n’est déductible.`,
    de: 'Spenden: Unter CHF 100 im Jahr ist nichts abzugsfähig.',
    it: 'Donazioni: sotto CHF 100 nell’anno non è deducibile nulla.',
  },
  medicalBelow: {
    en: 'Medical costs: below the own share (Selbstbehalt, 5 % of the net income), nothing is deductible.',
    fr: `Frais médicaux${NB}: en dessous de la part à charge (Selbstbehalt, 5${NB}% du revenu net), rien n’est déductible.`,
    de: 'Krankheitskosten: Unterhalb des Selbstbehalts (5 % des Reineinkommens) ist nichts abzugsfähig.',
    it: 'Spese per malattia: sotto la franchigia (Selbstbehalt, 5 % del reddito netto) non è deducibile nulla.',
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
  fireLevy: {
    en: 'Not in this calculation: the fire service replacement levy (Feuerwehrpflicht-Ersatzabgabe), 2 per mille of the taxable income, at least CHF 30 and at most CHF 300, for people of service age who don’t serve; years of service count, in a way the guide does not detail (Wegleitung 2025, Anhang III).',
    fr: `Pas dans ce calcul${NB}: la taxe d’exemption du service du feu (Feuerwehrpflicht-Ersatzabgabe), 2 pour mille du revenu imposable, au moins CHF 30 et au plus CHF 300, pour les personnes en âge de servir qui ne servent pas${NB}; les années de service comptent, d’une façon que le guide ne détaille pas (Wegleitung 2025, Anhang III).`,
    de: 'Nicht in dieser Berechnung: die Feuerwehrpflicht-Ersatzabgabe, 2 Promille des steuerbaren Einkommens, mindestens CHF 30 und höchstens CHF 300, für Personen im dienstpflichtigen Alter, die keinen Dienst leisten; Dienstjahre zählen, auf eine Weise, die die Wegleitung nicht erklärt (Wegleitung 2025, Anhang III).',
    it: 'Non compresa in questo calcolo: la tassa d’esenzione dal servizio dei pompieri (Feuerwehrpflicht-Ersatzabgabe), 2 per mille del reddito imponibile, almeno CHF 30 e al massimo CHF 300, per le persone in età di servizio che non prestano servizio; gli anni di servizio contano, in un modo che le istruzioni non spiegano (Wegleitung 2025, Anhang III).',
  },
  childcareSplit: {
    en: 'Childcare (Kinderbetreuungskosten, 15.0) not computed: the limit is per child, and the costs you gave for the household are above one child’s limit, so how they split between your children decides the deduction. Say what was paid for each child.',
    fr: `Frais de garde (Kinderbetreuungskosten, 15.0) non calculés${NB}: la limite est par enfant, et les frais indiqués pour le ménage dépassent la limite d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Dites ce qui a été payé pour chaque enfant.`,
    de: 'Kinderbetreuungskosten (15.0) nicht berechnet: Die Grenze gilt pro Kind, und die Kosten, die du für den Haushalt angegeben hast, liegen über der Grenze für ein Kind, darum entscheidet die Aufteilung auf deine Kinder über den Abzug. Gib an, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia dei figli (Kinderbetreuungskosten, 15.0) non calcolate: il limite è per figlio, e le spese che hai indicato per l’economia domestica superano il limite di un figlio, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Indica quanto è stato pagato per ogni figlio.',
  },
  childcareNoChild: {
    en: 'Childcare (Kinderbetreuungskosten, 15.0): not counted, no child under 14 living with you was given.',
    fr: `Frais de garde (Kinderbetreuungskosten, 15.0)${NB}: non comptés, aucun enfant de moins de 14 ans vivant avec vous n’est indiqué.`,
    de: 'Kinderbetreuungskosten (15.0): nicht gezählt, es wurde kein Kind unter 14 angegeben, das bei dir lebt.',
    it: 'Spese di custodia dei figli (Kinderbetreuungskosten, 15.0): non contate, non è stato indicato nessun figlio di meno di 14 anni che vive con te.',
  },
  unionDues: {
    en: 'Not in this calculation: membership fees to professional associations, deductible up to CHF 300 a year besides the flat amount (Wegleitung 2025, 10.5).',
    fr: `Pas dans ce calcul${NB}: les cotisations à des associations professionnelles, déductibles jusqu’à CHF 300 par an en plus du forfait (Wegleitung 2025, 10.5).`,
    de: 'Nicht in dieser Berechnung: Mitgliederbeiträge an Berufsverbände, bis CHF 300 pro Jahr zusätzlich zur Pauschale abzugsfähig (Wegleitung 2025, 10.5).',
    it: 'Non compresi in questo calcolo: le quote di associazioni professionali, deducibili fino a CHF 300 all’anno oltre al forfait (Wegleitung 2025, 10.5).',
  },
} satisfies Record<string, Text>;
