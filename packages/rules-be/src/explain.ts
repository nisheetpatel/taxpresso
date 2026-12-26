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
    en: 'Rounding: the official documents Taxpresso has for Bern say that income under CHF 100 and wealth under CHF 1,000 are dropped before the tariff, but not how the cantonal, communal and church taxes are rounded. Taxpresso rounds each to the centime, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: les documents officiels dont dispose Taxpresso pour Berne disent que le revenu sous CHF 100 et la fortune sous CHF 1’000 sont laissés de côté avant le barème, mais pas comment les impôts cantonal, communal et ecclésiastique sont arrondis. Taxpresso arrondit chacun au centime${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die amtlichen Unterlagen, die Taxpresso für Bern hat, sagen, dass Einkommen unter CHF 100 und Vermögen unter CHF 1,000 vor dem Tarif wegfallen, aber nicht, wie die Kantons-, Gemeinde- und Kirchensteuern gerundet werden. Taxpresso rundet jede auf den Rappen, eine Rechnung kann also um einige Rappen abweichen.',
    it: 'Arrotondamento: i documenti ufficiali che Taxpresso ha per Berna dicono che il reddito sotto CHF 100 e la sostanza sotto CHF 1,000 sono tralasciati prima della tariffa, ma non come sono arrotondate le imposte cantonale, comunale e di culto. Taxpresso arrotonda ciascuna al centesimo, quindi una fattura può differire di qualche centesimo.',
  },
  modestSteps: {
    en: 'Modest income deduction (Abzug für bescheidene Einkommen): the law cuts it by a fixed amount per CHF 2,000 of income above the limit (StG Art. 40 Abs. 6 and 7) without saying how a part of CHF 2,000 counts. Taxpresso cuts it once per full CHF 2,000, so it can be up to one cut too high.',
    fr: `Déduction pour revenus modestes (Abzug für bescheidene Einkommen)${NB}: la loi la réduit d’un montant fixe par tranche de CHF 2’000 de revenu au-delà de la limite (LI art. 40 al. 6 et 7) sans dire comment compte une tranche entamée. Taxpresso la réduit une fois par tranche entière de CHF 2’000${NB}: elle peut être d’une réduction trop élevée.`,
    de: 'Abzug für bescheidene Einkommen: Das Gesetz kürzt ihn um einen festen Betrag pro CHF 2,000 Einkommen über der Grenze (StG Art. 40 Abs. 6 und 7), ohne zu sagen, wie ein Teil von CHF 2,000 zählt. Taxpresso kürzt ihn einmal pro volle CHF 2,000, er kann also um bis zu eine Kürzung zu hoch sein.',
    it: 'Deduzione per redditi modesti (Abzug für bescheidene Einkommen): la legge la riduce di un importo fisso per ogni CHF 2,000 di reddito oltre il limite (StG art. 40 cpv. 6 e 7) senza dire come conta una parte di CHF 2,000. Taxpresso la riduce una volta per ogni CHF 2,000 interi, quindi può risultare troppo alta fino a una riduzione.',
  },
  insuranceFloor: {
    en: 'Insurance premiums (Versicherungsabzug): without contributions to a pension fund or pillar 3a, the law raises the fixed amount to at most a higher one (StG Art. 38 Abs. 1 lit. g Ziff. 3). You paid less than the fixed amount, and Taxpresso keeps the fixed amount, as the canton’s page describes it as a minimum.',
    fr: `Primes d’assurance (Versicherungsabzug)${NB}: sans cotisations à une caisse de pension ni au pilier 3a, la loi élève le montant fixe jusqu’à un montant plus haut (LI art. 38 al. 1 let. g ch. 3). Vous avez payé moins que le montant fixe, et Taxpresso garde le montant fixe, que la page du canton décrit comme un minimum.`,
    de: 'Versicherungsabzug: Ohne Beiträge an eine Pensionskasse oder die Säule 3a erhöht das Gesetz den festen Betrag auf höchstens einen höheren (StG Art. 38 Abs. 1 lit. g Ziff. 3). Du hast weniger als den festen Betrag bezahlt, und Taxpresso behält den festen Betrag, da ihn die Seite des Kantons als Minimum beschreibt.',
    it: 'Premi assicurativi (Versicherungsabzug): senza contributi a una cassa pensione o al pilastro 3a, la legge aumenta l’importo fisso fino a un importo massimo più alto (StG art. 38 cpv. 1 lett. g n. 3). Hai pagato meno dell’importo fisso e Taxpresso mantiene l’importo fisso, poiché la pagina del Cantone lo descrive come un minimo.',
  },
  trainingCouple: {
    en: 'Professional training: the law caps it at CHF 12,500 (StG Art. 38 Abs. 1 lit. n) and the form has a column for each spouse; Taxpresso applies the cap to each of you.',
    fr: `Formation professionnelle${NB}: la loi la plafonne à CHF 12’500 (LI art. 38 al. 1 let. n) et la formule a une colonne par époux${NB}; Taxpresso applique le plafond à chacun de vous.`,
    de: 'Berufliche Ausbildung: Das Gesetz begrenzt den Abzug auf CHF 12,500 (StG Art. 38 Abs. 1 lit. n), und das Formular hat für jeden Ehegatten eine Spalte; Taxpresso wendet die Grenze auf jeden von euch an.',
    it: 'Formazione professionale: la legge la limita a CHF 12,500 (StG art. 38 cpv. 1 lett. n) e il modulo ha una colonna per ciascun coniuge; Taxpresso applica il limite a ognuno di voi.',
  },
  wealthCapRounding: {
    en: 'Maximum burden (Höchstbelastung): the law does not say how the cut is rounded or shared between the canton, the commune and the church. Taxpresso shows it as one cut, to the centime.',
    fr: `Charge maximale (Höchstbelastung)${NB}: la loi ne dit pas comment la réduction est arrondie ni répartie entre le canton, la commune et l’Église. Taxpresso la montre en une seule réduction, au centime.`,
    de: 'Höchstbelastung: Das Gesetz sagt nicht, wie die Kürzung gerundet oder zwischen Kanton, Gemeinde und Kirche aufgeteilt wird. Taxpresso zeigt sie als eine Kürzung, auf den Rappen.',
    it: 'Onere massimo (Höchstbelastung): la legge non dice come la riduzione è arrotondata o ripartita tra Cantone, comune e Chiesa. Taxpresso la mostra come un’unica riduzione, al centesimo.',
  },
  // Why the tax is not computed (unsupported).
  childSupport: {
    en: 'Shared parental authority: whether you receive or pay child support decides who counts the children (child deduction, tariff). Answer the question on child support.',
    fr: `Autorité parentale conjointe${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants (déduction pour enfants, barème). Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge: Ob du Unterhaltsbeiträge für Kinder erhältst oder bezahlst, entscheidet, wer die Kinder zählt (Kinderabzug, Tarif). Beantworte die Frage zum Kinderunterhalt.',
    it: 'Autorità parentale congiunta: il fatto che tu riceva o versi alimenti per i figli decide chi conta i figli (deduzione per figli, tariffa). Rispondi alla domanda sugli alimenti per i figli.',
  },
  marriedTariff: {
    en: 'Shared custody without child support: the tariff for married couples and single parents (Art. 42 Abs. 1) goes to the parent who mainly bears the children’s upkeep, and the documents Taxpresso has don’t say how Bern decides it between two households. Say whether your last assessment (Veranlagungsverfügung) applied it to you.',
    fr: `Garde partagée sans contribution d’entretien${NB}: le barème des couples mariés et des familles monoparentales (art. 42 al. 1) revient au parent qui assume l’essentiel de l’entretien des enfants, et les documents dont dispose Taxpresso ne disent pas comment Berne le décide entre deux ménages. Dites si votre dernière taxation (Veranlagungsverfügung) vous l’a appliqué.`,
    de: 'Alternierende Obhut ohne Kinderunterhalt: Der Tarif für Verheiratete und Alleinerziehende (Art. 42 Abs. 1) steht dem Elternteil zu, der hauptsächlich für den Unterhalt der Kinder aufkommt, und die Unterlagen, die Taxpresso hat, sagen nicht, wie Bern zwischen zwei Haushalten entscheidet. Sag, ob deine letzte Veranlagungsverfügung ihn bei dir angewendet hat.',
    it: 'Custodia alternata senza alimenti per i figli: la tariffa per coniugati e famiglie monoparentali (art. 42 cpv. 1) spetta al genitore che sostiene prevalentemente il mantenimento dei figli, e i documenti che Taxpresso ha non dicono come Berna decide tra due economie domestiche. Di’ se la tua ultima decisione di tassazione (Veranlagungsverfügung) l’ha applicata a te.',
  },
  sharedChildWealth: {
    en: 'Shared custody without child support: the law gives a wealth deduction per child with the child deduction (Art. 64 Abs. 1 lit. b) but does not say whether a shared child deduction gives it in full or half. Say which your last assessment (Veranlagungsverfügung) applied.',
    fr: `Garde partagée sans contribution d’entretien${NB}: la loi accorde une déduction sur la fortune par enfant donnant droit à la déduction pour enfant (art. 64 al. 1 let. b) mais ne dit pas si une déduction pour enfant partagée la donne en entier ou à moitié. Dites ce que votre dernière taxation (Veranlagungsverfügung) a appliqué.`,
    de: 'Alternierende Obhut ohne Kinderunterhalt: Das Gesetz gewährt einen Abzug auf dem Vermögen pro Kind mit Kinderabzug (Art. 64 Abs. 1 lit. b), sagt aber nicht, ob ein geteilter Kinderabzug ihn ganz oder zur Hälfte gibt. Sag, was deine letzte Veranlagungsverfügung angewendet hat.',
    it: 'Custodia alternata senza alimenti per i figli: la legge concede una deduzione sulla sostanza per ogni figlio con la deduzione per figli (art. 64 cpv. 1 lett. b), ma non dice se una deduzione per figli divisa la dà intera o a metà. Di’ cosa ha applicato la tua ultima decisione di tassazione (Veranlagungsverfügung).',
  },
  ownHousehold: {
    en: 'Say whether you keep your own household alone, or only with your own children or people in need you support (form 1.2, "Führen Sie alleine einen eigenen Haushalt?"): it decides the deduction for people living alone (Abzug für Alleinstehende).',
    fr: `Dites si vous tenez seul votre propre ménage, ou seulement avec vos propres enfants ou des personnes à votre charge (formule 1.2, «${NB}Führen Sie alleine einen eigenen Haushalt?${NB}»)${NB}: cela décide la déduction pour personnes seules (Abzug für Alleinstehende).`,
    de: 'Sag, ob du alleine einen eigenen Haushalt führst, oder nur mit deinen eigenen Kindern oder mit unterstützungsbedürftigen Personen, die du unterstützt (Formular 1.2, «Führen Sie alleine einen eigenen Haushalt?»): Davon hängt der Abzug für Alleinstehende ab.',
    it: 'Di’ se tieni da solo una tua economia domestica, o solo con i tuoi figli o con persone bisognose che sostieni (modulo 1.2, «Führen Sie alleine einen eigenen Haushalt?»): da questo dipende la deduzione per persone sole (Abzug für Alleinstehende).',
  },
  part: {
    en: 'Your commune has parts whose parishes levy different church tax rates. Say which part you live in (the names are those of the canton’s table).',
    fr: `Votre commune a des parties dont les paroisses prélèvent des taux d’impôt ecclésiastique différents. Dites dans quelle partie vous habitez (les noms sont ceux du tableau du canton).`,
    de: 'Deine Gemeinde hat Teile, deren Kirchgemeinden unterschiedliche Kirchensteuersätze erheben. Sag, in welchem Teil du wohnst (die Namen sind die aus der Tabelle des Kantons).',
    it: 'Il tuo comune ha parti le cui parrocchie prelevano aliquote diverse dell’imposta di culto. Di’ in quale parte abiti (i nomi sono quelli della tabella del Cantone).',
  },
  churchConflict: {
    en: 'Church tax not computed: the canton’s two official tables give different church tax rates for your church in your commune this year. Taxpresso does not choose between them; your commune’s tax office (Steuerbüro) can tell you the rate.',
    fr: `Impôt ecclésiastique non calculé${NB}: les deux tableaux officiels du canton donnent des taux différents pour votre Église dans votre commune cette année. Taxpresso ne choisit pas entre eux${NB}; le service des impôts de votre commune (Steuerbüro) peut vous indiquer le taux.`,
    de: 'Kirchensteuer nicht berechnet: Die zwei amtlichen Tabellen des Kantons geben für deine Kirche in deiner Gemeinde in diesem Jahr unterschiedliche Steuersätze an. Taxpresso wählt nicht zwischen ihnen; das Steuerbüro deiner Gemeinde kann dir den Satz sagen.',
    it: 'Imposta di culto non calcolata: le due tabelle ufficiali del Cantone indicano aliquote diverse per la tua Chiesa nel tuo comune quest’anno. Taxpresso non sceglie tra le due; l’ufficio delle imposte del tuo comune (Steuerbüro) può dirti l’aliquota.',
  },
  churchMixed: {
    en: 'Church tax (Kirchensteuer) left out, so the tax shown is a minimum: when only one spouse belongs to a church with a church tax, or each to a different one, the Kirchensteuergesetz decides how the tax is shared, and Taxpresso does not have it yet.',
    fr: `Impôt ecclésiastique non compté, l’impôt affiché est donc un minimum${NB}: quand un seul des époux appartient à une Église prélevant un impôt, ou chacun à une Église différente, la loi sur les impôts paroissiaux (Kirchensteuergesetz) décide du partage, et Taxpresso ne l’a pas encore.`,
    de: 'Kirchensteuer nicht mitgerechnet, die angezeigte Steuer ist also ein Mindestbetrag: Gehört nur einer der Ehegatten einer Kirche mit Kirchensteuer an, oder jeder einer anderen, entscheidet das Kirchensteuergesetz, wie die Steuer aufgeteilt wird, und Taxpresso hat es noch nicht.',
    it: 'Imposta di culto (Kirchensteuer) non compresa, l’imposta indicata è quindi un minimo: se solo uno dei coniugi appartiene a una Chiesa che preleva un’imposta, o ciascuno a una diversa, è il Kirchensteuergesetz a decidere come si ripartisce l’imposta, e Taxpresso non lo ha ancora.',
  },
  churchForCap: {
    en: 'Your wealth tax may be cut by the maximum burden (Höchstbelastung, Art. 66), which counts the church tax too. Say whether you pay church tax, and to which church.',
    fr: `Votre impôt sur la fortune peut être réduit par la charge maximale (Höchstbelastung, art. 66), qui compte aussi l’impôt ecclésiastique. Dites si vous payez l’impôt ecclésiastique, et à quelle Église.`,
    de: 'Deine Vermögenssteuer kann durch die Höchstbelastung (Art. 66) gekürzt werden, die auch die Kirchensteuer mitzählt. Sag, ob du Kirchensteuer bezahlst, und an welche Kirche.',
    it: 'La tua imposta sulla sostanza può essere ridotta dall’onere massimo (Höchstbelastung, art. 66), che conta anche l’imposta di culto. Di’ se paghi l’imposta di culto, e a quale Chiesa.',
  },
  catchUp2025: {
    en: 'A pillar 3a catch-up payment (Einkauf in die Säule 3a) is possible from tax year 2026 only, for gaps from 2025.',
    fr: `Un rachat dans le pilier 3a (Einkauf in die Säule 3a) n’est possible qu’à partir de l’année fiscale 2026, pour des lacunes dès 2025.`,
    de: 'Eine Nachzahlung in die Säule 3a (Einkauf in die Säule 3a) ist erst ab dem Steuerjahr 2026 möglich, für Lücken ab 2025.',
    it: 'Un riscatto nel pilastro 3a (Einkauf in die Säule 3a) è possibile solo dall’anno fiscale 2026, per lacune dal 2025.',
  },
  twoEarnerBuyIn: {
    en: 'Two-earner deduction (Zweiverdienerabzug) not computed: it may not exceed the lower earned income less certain contributions, and the law counts pension fund buy-ins among them (StG Art. 38 Abs. 2 lit. a, Abs. 1 lit. d) while the canton’s practice page leaves them out ("ohne Einkauf"). With your buy-in the two give different amounts.',
    fr: `Déduction pour double revenu (Zweiverdienerabzug) non calculée${NB}: elle ne peut dépasser le plus bas des revenus du travail moins certaines cotisations, et la loi y compte les rachats de prévoyance (LI art. 38 al. 2 let. a, al. 1 let. d) alors que la page de pratique du canton les exclut («${NB}ohne Einkauf${NB}»). Avec votre rachat, les deux donnent des montants différents.`,
    de: 'Zweiverdienerabzug nicht berechnet: Er darf das tiefere Erwerbseinkommen minus bestimmte Beiträge nicht übersteigen, und das Gesetz zählt Einkäufe in die Pensionskasse dazu (StG Art. 38 Abs. 2 lit. a, Abs. 1 lit. d), während die Praxisseite des Kantons sie weglässt («ohne Einkauf»). Mit deinem Einkauf ergeben die beiden unterschiedliche Beträge.',
    it: 'Deduzione per doppio reddito (Zweiverdienerabzug) non calcolata: non può superare il reddito del lavoro più basso meno certi contributi, e la legge vi conta i riscatti della cassa pensione (StG art. 38 cpv. 2 lett. a, cpv. 1 lett. d), mentre la pagina di prassi del Cantone li esclude («ohne Einkauf»). Con il tuo riscatto i due danno importi diversi.',
  },
  partySplit: {
    en: 'Payments to political parties: the limit is CHF 5,300 per person, so for more than that, say how much each of you paid.',
    fr: `Versements aux partis politiques${NB}: la limite est de CHF 5’300 par personne${NB}; au-delà, dites combien chacun de vous a versé.`,
    de: 'Beiträge an politische Parteien: Die Grenze ist CHF 5,300 pro Person; bei mehr sag, wie viel jeder von euch bezahlt hat.',
    it: 'Versamenti ai partiti politici: il limite è di CHF 5,300 per persona; per importi superiori, di’ quanto ha versato ciascuno di voi.',
  },
  // What the engine assumed.
  pensions100: {
    en: 'Pensions are counted as given. The canton taxes pension fund pensions at 100 %; for a life annuity (Leibrente), give only its taxable income share, as your insurer’s statement shows it (Wegleitung 2025, Seite 104).',
    fr: `Les rentes sont comptées telles qu’indiquées. Le canton impose les rentes de caisse de pension à 100${NB}%${NB}; pour une rente viagère (Leibrente), indiquez seulement sa part de rendement imposable, comme l’attestation de l’assureur la donne (Wegleitung 2025, Seite 104).`,
    de: 'Renten werden so gezählt, wie angegeben. Der Kanton besteuert Renten der Pensionskasse zu 100 %; bei einer Leibrente gib nur den steuerbaren Ertragsanteil an, wie ihn die Bescheinigung deiner Versicherung zeigt (Wegleitung 2025, Seite 104).',
    it: 'Le rendite sono contate come indicate. Il Cantone tassa le rendite della cassa pensione al 100 %; per una rendita vitalizia (Leibrente), indica solo la quota di reddito imponibile, come risulta dall’attestazione del tuo assicuratore (Wegleitung 2025, Seite 104).',
  },
  days220: {
    en: 'Driving to work: more than 220 working days. The guide takes 220 days for a full year of full-time work as a rule (Wegleitung 2025, Seite 179); be ready to explain more.',
    fr: `Trajets en voiture${NB}: plus de 220 jours de travail. Le guide compte en règle générale 220 jours pour une année entière à plein temps (Wegleitung 2025, Seite 179)${NB}; soyez prêt à justifier davantage.`,
    de: 'Autofahrten zur Arbeit: mehr als 220 Arbeitstage. Die Wegleitung rechnet für ein volles Jahr Vollzeitarbeit in der Regel mit 220 Tagen (Wegleitung 2025, Seite 179); sei bereit, mehr zu begründen.',
    it: 'Tragitti in auto per il lavoro: più di 220 giorni di lavoro. Le istruzioni contano di regola 220 giorni per un anno intero a tempo pieno (Wegleitung 2025, Seite 179); sii pronto a giustificarne di più.',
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
  costCap: {
    en: 'Professional costs are deductible at most up to the net salary (Wegleitung 2025, Seite 175): Taxpresso cut the other costs first, then meals, then travel.',
    fr: `Les frais professionnels ne sont déductibles qu’à hauteur du salaire net (Wegleitung 2025, Seite 175)${NB}: Taxpresso a réduit d’abord les autres frais, puis les repas, puis les déplacements.`,
    de: 'Berufskosten sind höchstens bis zum Nettolohn abziehbar (Wegleitung 2025, Seite 175): Taxpresso hat zuerst die übrigen Kosten gekürzt, dann die Verpflegung, dann die Fahrtkosten.',
    it: 'Le spese professionali sono deducibili al massimo fino al salario netto (Wegleitung 2025, Seite 175): Taxpresso ha ridotto prima le altre spese, poi i pasti, poi il tragitto.',
  },
  partTime: {
    en: 'The flat amounts for professional costs are for a full year of full-time work; the ordinance reduces them "appropriately" for part of a year or part-time work without saying how (BKV Art. 6 Abs. 3), so they are counted in full.',
    fr: `Les forfaits pour frais professionnels valent pour une année entière à plein temps${NB}; l’ordonnance les réduit «${NB}de manière appropriée${NB}» pour une partie de l’année ou un temps partiel sans dire comment (BKV art. 6 al. 3), ils sont donc comptés en entier.`,
    de: 'Die Pauschalen für Berufskosten gelten für ein volles Jahr Vollzeitarbeit; die Verordnung kürzt sie bei einem Teil des Jahres oder bei Teilzeit «angemessen», ohne zu sagen wie (BKV Art. 6 Abs. 3), sie werden deshalb voll gezählt.',
    it: 'I forfait per le spese professionali valgono per un anno intero a tempo pieno; l’ordinanza li riduce «in modo adeguato» per una parte dell’anno o per il tempo parziale senza dire come (BKV art. 6 cpv. 3), quindi sono contati per intero.',
  },
  pillar3aAbove: {
    en: 'Pillar 3a: what you paid above the limit is not deductible.',
    fr: `Pilier 3a${NB}: ce que vous avez versé au-delà du plafond n’est pas déductible.`,
    de: 'Säule 3a: Was du über dem Höchstbetrag eingezahlt hast, ist nicht abzugsfähig.',
    it: 'Pilastro 3a: quanto hai versato oltre il limite non è deducibile.',
  },
  childcareSplit: {
    en: 'Childcare (Kinderdrittbetreuungskosten) not computed: the limit is per child (StG Art. 38 Abs. 1 lit. l), and the costs you gave for the household are above one child’s limit, so how they split between your children decides the deduction. Taxpresso doesn’t compute the tax until it knows what was paid for each child.',
    fr: `Frais de garde (Kinderdrittbetreuungskosten) non calculés${NB}: la limite est par enfant (LI art. 38 al. 1 let. l), et les frais indiqués pour le ménage dépassent la limite d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Taxpresso ne calcule pas l’impôt avant de savoir ce qui a été payé pour chaque enfant.`,
    de: 'Kinderdrittbetreuungskosten nicht berechnet: Die Grenze gilt pro Kind (StG Art. 38 Abs. 1 lit. l), und die Kosten, die du für den Haushalt angegeben hast, liegen über der Grenze für ein Kind, deshalb entscheidet ihre Aufteilung auf deine Kinder über den Abzug. Taxpresso berechnet die Steuer erst, wenn es weiss, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia dei figli (Kinderdrittbetreuungskosten) non calcolate: il limite è per figlio (StG art. 38 cpv. 1 lett. l) e le spese che hai indicato per l’economia domestica superano il limite di un figlio, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Taxpresso non calcola l’imposta finché non sa quanto è stato pagato per ogni figlio.',
  },
  childcareNoChild: {
    en: 'Childcare (Kinderdrittbetreuungskosten): not counted, no child under 14 living with you was given.',
    fr: `Frais de garde (Kinderdrittbetreuungskosten)${NB}: non comptés, aucun enfant de moins de 14 ans vivant avec vous n’est indiqué.`,
    de: 'Kinderdrittbetreuungskosten: nicht gezählt, es wurde kein Kind unter 14 Jahren angegeben, das bei dir lebt.',
    it: 'Spese di custodia dei figli (Kinderdrittbetreuungskosten): non contate, non è stato indicato alcun figlio sotto i 14 anni che vive con te.',
  },
  childcareWork: {
    en: 'Childcare (Kinderdrittbetreuung) is deductible only when the parents caring for the child work, train or can’t work; for a married couple, both. It is not counted here.',
    fr: `Les frais de garde (Kinderdrittbetreuung) ne sont déductibles que si les parents qui s’occupent de l’enfant travaillent, se forment ou sont incapables de travailler${NB}; pour un couple marié, les deux. Ils ne sont pas comptés ici.`,
    de: 'Kinderdrittbetreuung ist nur abziehbar, wenn die Eltern, die das Kind betreuen, arbeiten, in Ausbildung sind oder nicht arbeiten können; bei einem Ehepaar beide. Sie ist hier nicht gezählt.',
    it: 'La custodia dei figli da parte di terzi (Kinderdrittbetreuung) è deducibile solo se i genitori che si occupano del figlio lavorano, seguono una formazione o sono incapaci di lavorare; per una coppia sposata, entrambi. Qui non è contata.',
  },
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  childcareAge: {
    en: 'Childcare (Kinderdrittbetreuungskosten, 2.1) counts only up to the child’s 14th birthday (StG Art. 38 Abs. 1 lit. l). The costs given for a child of 14 or more at the end of the year are not counted here.',
    fr: `Les frais de garde (Kinderdrittbetreuungskosten, 2.1) ne comptent que jusqu’aux 14 ans de l’enfant (StG art. 38 al. 1 let. l). Les frais indiqués pour un enfant de 14 ans ou plus à la fin de l’année ne sont pas comptés ici.`,
    de: 'Kinderdrittbetreuungskosten (2.1) zählen nur bis zum 14. Geburtstag des Kindes (StG Art. 38 Abs. 1 lit. l). Die Kosten, die für ein Kind angegeben sind, das am Ende des Jahres 14 oder älter ist, werden hier nicht gezählt.',
    it: 'Le spese di custodia dei figli (Kinderdrittbetreuungskosten, 2.1) contano solo fino al 14° compleanno del figlio (StG art. 38 cpv. 1 lett. l). Le spese indicate per un figlio di 14 anni o più alla fine dell’anno non sono contate qui.',
  },
  sharedChildcare: {
    en: 'Childcare for a child living with each parent in turn: each parent deducts what they paid, at most half the limit per child (the two together at most the limit).',
    fr: `Frais de garde d’un enfant vivant tour à tour chez chaque parent${NB}: chacun déduit ce qu’il a payé, au plus la moitié du plafond par enfant (les deux ensemble au plus le plafond).`,
    de: 'Kinderbetreuung für ein Kind, das abwechselnd bei beiden Elternteilen lebt: Jeder Elternteil zieht ab, was er bezahlt hat, höchstens die halbe Grenze pro Kind (beide zusammen höchstens die Grenze).',
    it: 'Custodia di un figlio che vive alternativamente con ciascun genitore: ogni genitore deduce quanto ha pagato, al massimo la metà del limite per figlio (i due insieme al massimo il limite).',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (StG Art. 40 Abs. 4).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (LI art. 40 al. 4).`,
    de: 'Du bezahlst Unterhaltsbeiträge für Kinder: Die Kinder zählen beim Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (StG Art. 40 Abs. 4).',
    it: 'Versi alimenti per i figli: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (StG art. 40 cpv. 4).',
  },
  singleParentFull: {
    en: 'Single parent: the amount per child for living alone with your children (CHF 1,300) is counted in full for a child whose deduction you share; the law halves only the child-related deductions it lists (StG Art. 40 Abs. 8).',
    fr: `Parent seul${NB}: le montant par enfant pour un ménage tenu seul avec vos enfants (CHF 1’300) est compté en entier pour un enfant dont vous partagez la déduction${NB}; la loi ne réduit de moitié que les déductions liées aux enfants qu’elle énumère (LI art. 40 al. 8).`,
    de: 'Alleinerziehend: Der Betrag pro Kind, wenn du alleine mit deinen Kindern lebst (CHF 1,300), wird für ein Kind, dessen Abzug du teilst, voll gezählt; das Gesetz halbiert nur die kinderbezogenen Abzüge, die es aufzählt (StG Art. 40 Abs. 8).',
    it: 'Genitore solo: l’importo per figlio quando vivi solo con i tuoi figli (CHF 1,300) è contato per intero per un figlio la cui deduzione condividi; la legge dimezza solo le deduzioni legate ai figli che elenca (StG art. 40 cpv. 8).',
  },
  wealthCapChurch: {
    en: 'Maximum burden (Höchstbelastung): the church tax you said you pay is counted in the comparison, as the law asks.',
    fr: `Charge maximale (Höchstbelastung)${NB}: l’impôt ecclésiastique que vous avez indiqué est compté dans la comparaison, comme la loi le demande.`,
    de: 'Höchstbelastung: Die Kirchensteuer, die du laut deinen Angaben bezahlst, wird im Vergleich mitgezählt, wie es das Gesetz verlangt.',
    it: 'Onere massimo (Höchstbelastung): l’imposta di culto che hai detto di pagare è contata nel confronto, come chiede la legge.',
  },
  wealthCapBusiness: {
    en: 'Maximum burden (Höchstbelastung) on the wealth tax: Bern also counts an interest on your business’s wealth in the income from wealth (StG Art. 66 Abs. 2). Its rate is the one of the AVS, which no document Taxpresso has gives for 2026, so it is left out: the wealth tax is at least what is shown.',
    fr: `Charge maximale (Höchstbelastung) de l’impôt sur la fortune${NB}: Berne compte aussi un intérêt sur la fortune de votre activité dans le rendement de la fortune (StG art. 66 al. 2). Son taux est celui de l’AVS, qu’aucun document dont dispose Taxpresso ne donne pour 2026${NB}; il n’est donc pas compté${NB}: l’impôt sur la fortune est au moins celui affiché.`,
    de: 'Höchstbelastung bei der Vermögenssteuer: Bern zählt zum Ertrag des Vermögens auch einen Zins auf dem Vermögen deines Geschäfts (StG Art. 66 Abs. 2). Sein Satz ist der der AHV, und keines der Dokumente von Taxpresso nennt ihn für 2026. Darum ist er weggelassen: Die Vermögenssteuer beträgt mindestens so viel wie angezeigt.',
    it: 'Onere massimo (Höchstbelastung) dell’imposta sulla sostanza: Berna conta nel reddito della sostanza anche un interesse sulla sostanza della tua attività (StG art. 66 cpv. 2). Il suo tasso è quello dell’AVS, che nessun documento di cui dispone Taxpresso indica per il 2026, quindi non è contato: l’imposta sulla sostanza è almeno quella mostrata.',
  },
  // What is not in the calculation.
  medicalBelow: {
    en: 'Medical costs: below 5 % of the net income (Reineinkommen), nothing is deductible.',
    fr: `Frais médicaux${NB}: en dessous de 5${NB}% du revenu net (Reineinkommen), rien n’est déductible.`,
    de: 'Krankheitskosten: Unter 5 % des Reineinkommens ist nichts abziehbar.',
    it: 'Spese di malattia: sotto il 5 % del reddito netto (Reineinkommen) nulla è deducibile.',
  },
  donationsMin: {
    en: 'Donations: under CHF 100 in the year, nothing is deductible.',
    fr: `Dons${NB}: en dessous de CHF 100 dans l’année, rien n’est déductible.`,
    de: 'Spenden: Unter CHF 100 im Jahr ist nichts abzugsfähig.',
    it: 'Donazioni: sotto CHF 100 nell’anno non è deducibile nulla.',
  },
  fireLevy: {
    en: 'Not in this calculation: the fire service replacement levy (Feuerwehrdienstersatzabgabe) your commune may charge. The guide lists it among the facts the commune’s register gives (Wegleitung 2025, Seite 9); the documents Taxpresso has don’t give its amounts.',
    fr: `Pas dans ce calcul${NB}: la taxe d’exemption du service du feu (Feuerwehrdienstersatzabgabe) que votre commune peut prélever. Le guide la range parmi les données du registre de la commune (Wegleitung 2025, Seite 9)${NB}; les documents dont dispose Taxpresso n’en donnent pas les montants.`,
    de: 'Nicht in dieser Berechnung: die Feuerwehrdienstersatzabgabe, die deine Gemeinde erheben kann. Die Wegleitung zählt sie zu den Angaben aus dem Register der Gemeinde (Wegleitung 2025, Seite 9); die Unterlagen, die Taxpresso hat, nennen ihre Beträge nicht.',
    it: 'Non compresa in questo calcolo: la tassa d’esenzione dal servizio pompieri (Feuerwehrdienstersatzabgabe) che il tuo comune può prelevare. Le istruzioni la elencano tra i dati forniti dal registro del comune (Wegleitung 2025, Seite 9); i documenti che Taxpresso ha non ne indicano gli importi.',
  },
} satisfies Record<string, Text>;
