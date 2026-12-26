// Plain-words texts the engine attaches to a result (SPEC.md section 11b: second person, plain
// words, the official French term next to its gloss), so Claude can explain without stating rules
// from memory.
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
    en: 'Rounding: the base tax is the one the canton’s detailed tariff prints, to 5 centimes. Taxpresso rounds the cantonal tax (96 % of it on income), the communal tax and the church tax each to the nearest 5 centimes, which the documents don’t state, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: l’impôt de base est celui du barème détaillé du canton, à 5 centimes. Taxpresso arrondit l’impôt cantonal (96${NB}% de celui-ci sur le revenu), l’impôt communal et l’impôt ecclésiastique chacun aux 5 centimes les plus proches, ce que les documents ne précisent pas${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die einfache Steuer ist die aus dem ausführlichen Tarif des Kantons, auf 5 Rappen. Taxpresso rundet die Kantonssteuer (auf dem Einkommen 96 % davon), die Gemeindesteuer und die Kirchensteuer je auf die nächsten 5 Rappen, was die Unterlagen nicht angeben, eine Rechnung kann also um einige Rappen abweichen.',
    it: 'Arrotondamento: l’imposta di base è quella della tariffa dettagliata del Cantone, a 5 centesimi. Taxpresso arrotonda l’imposta cantonale (sul reddito il 96 % di essa), l’imposta comunale e l’imposta di culto ciascuna ai 5 centesimi più vicini, cosa che i documenti non indicano, quindi una fattura può differire di qualche centesimo.',
  },
  sharedCustody: {
    en: 'Alternating custody: the canton’s source-tax documents give the child (the child deduction and the reduced rate) to the parent who receives child support, and none to the parent who pays it. Taxpresso applies the same to your return; the law and the guide don’t spell it out.',
    fr: `Garde alternée${NB}: les documents du canton sur l’impôt à la source attribuent l’enfant (la déduction pour enfant et le taux réduit) au parent qui reçoit la contribution d’entretien, et pas au parent qui la verse. Taxpresso applique la même règle à votre déclaration${NB}; la loi et le guide ne le précisent pas.`,
    de: 'Alternierende Obhut: Die Unterlagen des Kantons zur Quellensteuer weisen das Kind (den Kinderabzug und den reduzierten Satz) dem Elternteil zu, der Unterhaltsbeiträge erhält, und nicht dem Elternteil, der sie bezahlt. Taxpresso wendet dasselbe auf deine Steuererklärung an; das Gesetz und die Wegleitung sagen es nicht ausdrücklich.',
    it: 'Custodia alternata: i documenti del Cantone sull’imposta alla fonte attribuiscono il figlio (la deduzione per figli e l’aliquota ridotta) al genitore che riceve gli alimenti, e nulla a quello che li versa. Taxpresso applica lo stesso alla tua dichiarazione; la legge e le istruzioni non lo precisano.',
  },
  partyCouple: {
    en: 'Political parties: the law and the guide give one amount (LICD art. 34 al. 1 let. i); Taxpresso applies it once for the couple.',
    fr: `Partis politiques${NB}: la loi et le guide donnent un seul montant (LICD art. 34 al. 1 let. i)${NB}; Taxpresso l’applique une fois pour le couple.`,
    de: 'Politische Parteien: Das Gesetz und die Wegleitung nennen einen Betrag (LICD Art. 34 Abs. 1 lit. i); Taxpresso wendet ihn für das Ehepaar einmal an.',
    it: 'Partiti politici: la legge e le istruzioni indicano un solo importo (LICD art. 34 cpv. 1 lett. i); Taxpresso lo applica una volta per la coppia.',
  },
  trainingCouple: {
    en: 'Professional training: the law and the guide give one amount (LICD art. 34 al. 1 let. j); Taxpresso applies it to each spouse.',
    fr: `Formation et perfectionnement${NB}: la loi et le guide donnent un seul montant (LICD art. 34 al. 1 let. j)${NB}; Taxpresso l’applique à chaque conjoint.`,
    de: 'Berufliche Aus- und Weiterbildung: Das Gesetz und die Wegleitung nennen einen Betrag (LICD Art. 34 Abs. 1 lit. j); Taxpresso wendet ihn auf jeden Ehegatten an.',
    it: 'Formazione professionale: la legge e le istruzioni indicano un solo importo (LICD art. 34 cpv. 1 lett. j); Taxpresso lo applica a ciascun coniuge.',
  },
  // Why the tax is not computed (unsupported).
  selfEmployed: {
    en: 'Self-employment (activité indépendante, codes 1.210 and 1.220) is not supported yet: the tax is not computed.',
    fr: `L’activité indépendante (codes 1.210 et 1.220) n’est pas encore prise en charge${NB}: l’impôt n’est pas calculé.`,
    de: 'Selbständige Erwerbstätigkeit (Codes 1.210 und 1.220) wird noch nicht unterstützt: Die Steuer wird nicht berechnet.',
    it: 'L’attività indipendente (activité indépendante, codici 1.210 e 1.220) non è ancora supportata: l’imposta non è calcolata.',
  },
  catchUp2025: {
    en: 'A pillar 3a catch-up payment (rachat 3a) is possible from tax year 2026 only.',
    fr: `Un rachat dans le pilier 3a n’est possible qu’à partir de l’année fiscale 2026.`,
    de: 'Ein Einkauf in die Säule 3a (rachat 3a) ist erst ab dem Steuerjahr 2026 möglich.',
    it: 'Un riscatto nel pilastro 3a (rachat 3a) è possibile solo dall’anno fiscale 2026.',
  },
  childSupport: {
    en: 'Alternating custody (garde alternée): whether you receive or pay child support (contribution d’entretien) decides who counts the children. Answer the question on child support.',
    fr: `Garde alternée${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants. Répondez à la question sur la contribution d’entretien.`,
    de: 'Alternierende Obhut: Ob du Unterhaltsbeiträge für Kinder erhältst oder bezahlst, entscheidet, wer die Kinder zählt. Beantworte die Frage zum Kinderunterhalt.',
    it: 'Custodia alternata (garde alternée): il fatto che tu riceva o versi alimenti per i figli (contribution d’entretien) decide chi conta i figli. Rispondi alla domanda sugli alimenti per i figli.',
  },
  sharedNoSupport: {
    en: 'Alternating custody without child support: the documents differ. The law splits the child deduction in proportion to the upkeep each parent bears (LICD art. 36 al. 3) without saying how, while the canton’s source-tax documents give the child to the parent with the higher income. The tax is not computed.',
    fr: `Garde alternée sans contribution d’entretien${NB}: les documents divergent. La loi répartit la déduction pour enfant proportionnellement à la charge de chaque parent (LICD art. 36 al. 3) sans dire comment, alors que les documents du canton sur l’impôt à la source attribuent l’enfant au parent dont le revenu est le plus élevé. L’impôt n’est pas calculé.`,
    de: 'Alternierende Obhut ohne Kinderunterhalt: Die Unterlagen widersprechen sich. Das Gesetz teilt den Kinderabzug im Verhältnis zum Unterhalt, den jeder Elternteil trägt (LICD Art. 36 Abs. 3), ohne zu sagen wie, während die Unterlagen des Kantons zur Quellensteuer das Kind dem Elternteil mit dem höheren Einkommen zuweisen. Die Steuer wird nicht berechnet.',
    it: 'Custodia alternata senza alimenti per i figli: i documenti divergono. La legge ripartisce la deduzione per figli in proporzione al mantenimento sostenuto da ciascun genitore (LICD art. 36 cpv. 3) senza dire come, mentre i documenti del Cantone sull’imposta alla fonte attribuiscono il figlio al genitore con il reddito più alto. L’imposta non è calcolata.',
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
    it: 'Custodia di un figlio che conta per l’altro genitore (tu versi alimenti): i documenti non dicono se puoi dedurla. L’imposta non è calcolata.',
  },
  adultChild: {
    en: 'A child over 25 at your charge: the health insurance flat amount (code 4.110) has no category for them in the documents. The tax is not computed.',
    fr: `Enfant de plus de 25 ans à charge${NB}: les documents ne prévoient pas de catégorie pour lui dans la déduction forfaitaire d’assurance-maladie (code 4.110). L’impôt n’est pas calculé.`,
    de: 'Ein unterhaltsbedürftiges Kind über 25: Die Pauschale für die Krankenversicherung (Code 4.110) hat in den Unterlagen keine Kategorie dafür. Die Steuer wird nicht berechnet.',
    it: 'Un figlio di più di 25 anni a tuo carico: nei documenti il forfait per l’assicurazione malattia (codice 4.110) non ha una categoria per lui. L’imposta non è calcolata.',
  },
  avsCouple: {
    en: 'Modest income deduction (code 7.110): one of you receives AVS/AI benefits and the other doesn’t, and the documents don’t say which amount applies to the couple, which changes your deduction. The tax is not computed.',
    fr: `Déduction pour revenu modeste (code 7.110)${NB}: l’un de vous reçoit des prestations AVS/AI et l’autre non, et les documents ne disent pas quel montant s’applique au couple, ce qui change votre déduction. L’impôt n’est pas calculé.`,
    de: 'Abzug für bescheidene Einkommen (Code 7.110): Eine Person von euch erhält Leistungen der AHV/IV und die andere nicht, und die Unterlagen sagen nicht, welcher Betrag für das Ehepaar gilt, was euren Abzug ändert. Die Steuer wird nicht berechnet.',
    it: 'Deduzione per redditi modesti (codice 7.110): uno di voi riceve prestazioni AVS/AI e l’altro no, e i documenti non dicono quale importo vale per la coppia, il che cambia la vostra deduzione. L’imposta non è calcolata.',
  },
  lowSalary: {
    en: 'Other professional costs (code 2.130): your net salary is below the CHF 2,000 minimum of the flat amount, and the documents don’t say whether the flat amount can exceed the salary. The tax is not computed.',
    fr: `Autres frais professionnels (code 2.130)${NB}: votre salaire net est inférieur au minimum de CHF 2’000 de la déduction forfaitaire, et les documents ne disent pas si celle-ci peut dépasser le salaire. L’impôt n’est pas calculé.`,
    de: 'Übrige Berufskosten (Code 2.130): Dein Nettolohn liegt unter dem Minimum der Pauschale von CHF 2,000, und die Unterlagen sagen nicht, ob die Pauschale den Lohn übersteigen darf. Die Steuer wird nicht berechnet.',
    it: 'Altre spese professionali (codice 2.130): il tuo salario netto è inferiore al minimo di CHF 2,000 del forfait, e i documenti non dicono se il forfait può superare il salario. L’imposta non è calcolata.',
  },
  churchMixed: {
    en: 'Church tax: you and your spouse are not members of the same church, and the documents Taxpresso has don’t say how the church tax is then shared. It is left out: it comes on top of the tax shown.',
    fr: `Impôt ecclésiastique${NB}: vous et votre conjoint n’êtes pas membres de la même Eglise, et les documents dont dispose Taxpresso ne disent pas comment l’impôt ecclésiastique est alors réparti. Il n’est pas compté${NB}: il s’ajoute à l’impôt affiché.`,
    de: 'Kirchensteuer: Du und dein Ehegatte gehört nicht derselben Kirche an, und die Unterlagen, die Taxpresso hat, sagen nicht, wie die Kirchensteuer dann aufgeteilt wird. Sie ist nicht mitgerechnet: Sie kommt zur angezeigten Steuer dazu.',
    it: 'Imposta di culto: tu e il tuo coniuge non siete membri della stessa Chiesa, e i documenti di cui Taxpresso dispone non dicono come si ripartisce allora l’imposta di culto. Non è compresa: si aggiunge all’imposta indicata.',
  },
  parish: {
    en: 'Church tax: your commune has several parishes of your church with different coefficients. Say which parish you belong to.',
    fr: `Impôt ecclésiastique${NB}: votre commune compte plusieurs paroisses de votre Eglise avec des coefficients différents. Dites de quelle paroisse vous faites partie.`,
    de: 'Kirchensteuer: Deine Gemeinde hat mehrere Pfarreien bzw. Kirchgemeinden deiner Kirche mit unterschiedlichen Steuerfüssen. Sag, zu welcher du gehörst.',
    it: 'Imposta di culto: il tuo comune ha più parrocchie della tua Chiesa con coefficienti diversi. Di’ a quale parrocchia appartieni.',
  },
  // What the engine assumed.
  healthFlat: {
    en: 'Health and accident insurance (code 4.110): the deduction is a flat amount per insured person, whatever premiums you paid, less any premium subsidy (réduction de primes).',
    fr: `Caisse-maladie et accidents (code 4.110)${NB}: la déduction est un montant forfaitaire par personne assurée, quelles que soient les primes payées, moins les éventuels subsides (réduction de primes).`,
    de: 'Kranken- und Unfallversicherung (Code 4.110): Der Abzug ist ein Pauschalbetrag pro versicherte Person, egal welche Prämien du bezahlt hast, minus allfällige Prämienverbilligung.',
    it: 'Assicurazione malattia e infortuni (codice 4.110): la deduzione è un importo forfettario per persona assicurata, qualunque siano i premi pagati, meno l’eventuale riduzione dei premi (réduction de primes).',
  },
  pensions: {
    en: 'Pensions are counted as given. AVS/AI and pension fund pensions are taxed in full; for a life annuity (rente viagère), give only its taxable income share, as your insurer’s statement shows it.',
    fr: `Les rentes sont comptées telles qu’indiquées. Les rentes AVS/AI et de la prévoyance professionnelle sont imposées en entier${NB}; pour une rente viagère, indiquez seulement sa part de rendement imposable, comme l’attestation de l’assureur la donne.`,
    de: 'Renten werden so gezählt, wie angegeben. Renten der AHV/IV und der Pensionskasse werden voll besteuert; bei einer Leibrente gib nur den steuerbaren Ertragsanteil an, wie ihn die Bescheinigung deiner Versicherung zeigt.',
    it: 'Le rendite sono contate come indicate. Le rendite AVS/AI e della cassa pensione sono tassate per intero; per una rendita vitalizia (rente viagère), indica solo la quota di reddito imponibile, come risulta dall’attestazione del tuo assicuratore.',
  },
  childrenAtCharge: {
    en: 'Your children count as at your charge: you bear the main part of their upkeep (LICD art. 37 al. 3). The reduced rate for single parents needs at least one of them to live with you.',
    fr: `Vos enfants comptent comme étant à votre charge${NB}: vous assumez pour l’essentiel leur entretien (LICD art. 37 al. 3). Le taux réduit des familles monoparentales suppose qu’au moins l’un d’eux vive avec vous.`,
    de: 'Deine Kinder zählen als von dir unterhalten: Du kommst zur Hauptsache für ihren Unterhalt auf (LICD Art. 37 Abs. 3). Der reduzierte Satz für Alleinerziehende setzt voraus, dass mindestens eines bei dir lebt.',
    it: 'I tuoi figli contano come a tuo carico: provvedi in misura essenziale al loro mantenimento (LICD art. 37 cpv. 3). L’aliquota ridotta per le famiglie monoparentali richiede che almeno uno di loro viva con te.',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (code 4.340).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (code 4.340).`,
    de: 'Du bezahlst Unterhaltsbeiträge für Kinder: Die Kinder zählen beim Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (Code 4.340).',
    it: 'Versi alimenti per i figli: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (codice 4.340).',
  },
  childSupportReceived: {
    en: 'You receive child support: the children count in full for you, and the support is taxed (code 3.150).',
    fr: `Vous recevez une contribution d’entretien${NB}: les enfants comptent entièrement pour vous, et la contribution est imposable (code 3.150).`,
    de: 'Du erhältst Unterhaltsbeiträge für Kinder: Die Kinder zählen voll bei dir, und die Beiträge werden besteuert (Code 3.150).',
    it: 'Ricevi alimenti per i figli: i figli contano interamente per te, e gli alimenti sono imponibili (codice 3.150).',
  },
  partYear: {
    en: 'Travel and lunch are for a full year of 220 working days; for fewer days given, the yearly amounts are cut in proportion.',
    fr: `Les déplacements et les repas valent pour une année de 220 jours de travail${NB}; pour moins de jours indiqués, les montants annuels sont réduits en proportion.`,
    de: 'Fahrten und Mittagessen gelten für ein volles Jahr mit 220 Arbeitstagen; sind weniger Tage angegeben, werden die Jahresbeträge anteilmässig gekürzt.',
    it: 'Tragitto e pranzo valgono per un anno intero di 220 giorni di lavoro; se sono indicati meno giorni, gli importi annui sono ridotti in proporzione.',
  },
  daysCapped: {
    en: 'Travel to work counts at most 220 working days a year.',
    fr: `Les trajets comptent au plus 220 jours de travail par an.`,
    de: 'Der Arbeitsweg zählt höchstens 220 Arbeitstage pro Jahr.',
    it: 'Il tragitto casa-lavoro conta al massimo 220 giorni di lavoro all’anno.',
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
  actualCosts: {
    en: 'Other professional costs: your actual costs are higher than the 3 % flat amount and are used instead; they must be proven on request.',
    fr: `Autres frais professionnels${NB}: vos frais effectifs dépassent le forfait de 3${NB}% et le remplacent${NB}; ils doivent être justifiés sur demande.`,
    de: 'Übrige Berufskosten: Deine tatsächlichen Kosten sind höher als die Pauschale von 3 % und werden stattdessen verwendet; sie müssen auf Verlangen nachgewiesen werden.',
    it: 'Altre spese professionali: le tue spese effettive superano il forfait del 3 % e sono usate al suo posto; devono essere provate su richiesta.',
  },
  fullYear: {
    en: 'The flat professional costs are for a full year of work; for a job held part of the year, the guide asks to reduce them.',
    fr: `La déduction forfaitaire pour frais professionnels vaut pour une année entière${NB}; pour une activité exercée une partie de l’année, le guide demande de la réduire.`,
    de: 'Die Pauschale für Berufskosten gilt für ein volles Arbeitsjahr; bei einer Stelle während eines Teils des Jahres verlangt die Wegleitung, sie zu kürzen.',
    it: 'Il forfait per le spese professionali vale per un anno intero di lavoro; per un impiego esercitato solo una parte dell’anno, le istruzioni chiedono di ridurlo.',
  },
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  wholeYear: {
    en: 'You lived in the same Fribourg commune all year. After a move between Fribourg communes, each commune taxes its share of the year (LICo art. 9 al. 2), which Taxpresso does not compute yet.',
    fr: `Vous avez habité la même commune fribourgeoise toute l’année. Après un déménagement entre communes fribourgeoises, chaque commune impose sa part de l’année (LICo art. 9 al. 2), ce que Taxpresso ne calcule pas encore.`,
    de: 'Du hast das ganze Jahr in derselben Freiburger Gemeinde gewohnt. Nach einem Umzug zwischen Freiburger Gemeinden besteuert jede Gemeinde ihren Teil des Jahres (LICo Art. 9 Abs. 2), was Taxpresso noch nicht berechnet.',
    it: 'Hai abitato nello stesso comune friborghese per tutto l’anno. Dopo un trasloco tra comuni friborghesi, ogni comune tassa la sua parte dell’anno (LICo art. 9 cpv. 2), cosa che Taxpresso non calcola ancora.',
  },
  listedSecurities: {
    en: 'Accounts and securities are taken as accounts and listed securities. Shares not listed on a stock exchange (code 3.250) have a reduced wealth tax rate, which is not applied here.',
    fr: `Les titres et placements sont comptés comme des comptes et des titres cotés. Les titres non cotés (code 3.250) bénéficient d’un taux réduit de l’impôt sur la fortune, non appliqué ici.`,
    de: 'Konten und Wertschriften werden als Konten und kotierte Wertschriften behandelt. Nicht an einer Börse kotierte Titel (Code 3.250) haben einen reduzierten Vermögenssteuersatz, der hier nicht angewendet wird.',
    it: 'Conti e titoli sono considerati conti e titoli quotati. Le azioni non quotate in borsa (codice 3.250) hanno un’aliquota ridotta dell’imposta sulla sostanza, che qui non è applicata.',
  },
  // What is not in the calculation.
  churchNotAsked: {
    en: 'Not in this calculation: the church tax (impôt ecclésiastique), which members of the Roman Catholic or Evangelical Reformed church pay. Say your church to add it.',
    fr: `Pas dans ce calcul${NB}: l’impôt ecclésiastique, dû par les membres de l’Eglise catholique romaine ou évangélique réformée. Indiquez votre Eglise pour l’ajouter.`,
    de: 'Nicht in dieser Berechnung: die Kirchensteuer, die Mitglieder der römisch-katholischen oder der evangelisch-reformierten Kirche bezahlen. Sag deine Kirche, um sie hinzuzufügen.',
    it: 'Non compresa in questo calcolo: l’imposta di culto (impôt ecclésiastique), pagata dai membri della Chiesa cattolica romana o evangelica riformata. Indica la tua Chiesa per aggiungerla.',
  },
  dependents: {
    en: 'Not in this calculation: the deductions for another person you support (6.120), for a taxpayer in training up to 25 (6.130), in a wheelchair or orphaned (6.140), and for home care allowances (6.145), which Taxpresso does not ask about yet.',
    fr: `Pas dans ce calcul${NB}: les déductions pour personne nécessiteuse à charge (6.120), pour contribuable aux études ou en apprentissage jusqu’à 25 ans (6.130), en fauteuil roulant ou orphelin (6.140) et pour les soins à domicile (6.145), que Taxpresso ne demande pas encore.`,
    de: 'Nicht in dieser Berechnung: die Abzüge für eine weitere unterstützte Person (6.120), für Steuerpflichtige in Ausbildung bis 25 (6.130), im Rollstuhl oder verwaist (6.140) und für die Pflege zu Hause (6.145), nach denen Taxpresso noch nicht fragt.',
    it: 'Non comprese in questo calcolo: le deduzioni per un’altra persona che sostieni (6.120), per un contribuente in formazione fino a 25 anni (6.130), in sedia a rotelle o orfano (6.140) e per le indennità di cure a domicilio (6.145), che Taxpresso non chiede ancora.',
  },
  transitDetails: {
    en: 'Travel to work not counted: give what the trip cost a year by public transport (2nd class).',
    fr: `Frais de transport non comptés${NB}: indiquez ce que le trajet a coûté par an en transports publics (2e classe).`,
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
  medicalBelow: {
    en: 'Medical costs: below 5 % of the net income (code 4.910), nothing is deductible.',
    fr: `Frais médicaux${NB}: en dessous de 5${NB}% du revenu net (code 4.910), rien n’est déductible.`,
    de: 'Krankheitskosten: Unter 5 % des Nettoeinkommens (Code 4.910) ist nichts abziehbar.',
    it: 'Spese di malattia: sotto il 5 % del reddito netto (codice 4.910) nulla è deducibile.',
  },
  donationsMin: {
    en: 'Donations: under CHF 100 in the year, nothing is deductible.',
    fr: `Dons${NB}: en dessous de CHF 100 dans l’année, rien n’est déductible.`,
    de: 'Spenden: Unter CHF 100 im Jahr ist nichts abzugsfähig.',
    it: 'Donazioni: sotto CHF 100 nell’anno non è deducibile nulla.',
  },
  savingsAbove: {
    en: 'Interest on savings (code 4.150): the deduction is never more than the income of the accounts and securities (code 3.210); the interest you gave is above it, so only that income counts.',
    fr: `Intérêts de capitaux d’épargne (code 4.150)${NB}: la déduction ne dépasse jamais le rendement des titres et placements (code 3.210)${NB}; les intérêts indiqués le dépassent, seul ce rendement compte donc.`,
    de: 'Zinsen auf Sparkapitalien (Code 4.150): Der Abzug ist nie höher als der Ertrag der Konten und Wertschriften (Code 3.210); die Zinsen, die du angegeben hast, liegen darüber, deshalb zählt nur dieser Ertrag.',
    it: 'Interessi su capitali di risparmio (codice 4.150): la deduzione non supera mai il reddito di conti e titoli (codice 3.210); gli interessi che hai indicato sono superiori, quindi conta solo quel reddito.',
  },
  childcareNotCounted: {
    en: 'Childcare (frais de garde, code 4.380) counts only for a child under 14 living with you: the costs you gave for another child are not counted.',
    fr: `Les frais de garde (code 4.380) ne comptent que pour un enfant de moins de 14 ans vivant avec vous${NB}: les frais indiqués pour un autre enfant ne sont pas comptés.`,
    de: 'Kinderbetreuungskosten (Code 4.380) zählen nur für ein Kind unter 14 Jahren, das bei dir lebt: Die Kosten, die du für ein anderes Kind angegeben hast, werden nicht gezählt.',
    it: 'Le spese di custodia (frais de garde, codice 4.380) contano solo per un figlio sotto i 14 anni che vive con te: le spese che hai indicato per un altro figlio non sono contate.',
  },
  childcareSplit: {
    en: 'Childcare (frais de garde, code 4.380) not computed: the limit is per child under 14 living with you (LICD art. 34 al. 3). The costs you gave for the household are above one child’s limit, so how they split between your children decides the deduction. Taxpresso doesn’t compute the tax until it knows what was paid for each child.',
    fr: `Frais de garde (code 4.380) non calculés${NB}: la limite est par enfant de moins de 14 ans vivant avec vous (LICD art. 34 al. 3). Les frais indiqués pour le ménage dépassent la limite d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Taxpresso ne calcule pas l’impôt avant de savoir ce qui a été payé pour chaque enfant.`,
    de: 'Kinderbetreuungskosten (Code 4.380) nicht berechnet: Die Grenze gilt pro Kind unter 14 Jahren, das bei dir lebt (LICD Art. 34 Abs. 3). Die Kosten, die du für den Haushalt angegeben hast, liegen über der Grenze für ein Kind, deshalb entscheidet ihre Aufteilung auf deine Kinder über den Abzug. Taxpresso berechnet die Steuer erst, wenn es weiss, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia (frais de garde, codice 4.380) non calcolate: il limite è per figlio sotto i 14 anni che vive con te (LICD art. 34 cpv. 3). Le spese che hai indicato per l’economia domestica superano il limite di un figlio, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Taxpresso non calcola l’imposta finché non sa quanto è stato pagato per ogni figlio.',
  },
  savingsNoIncome: {
    en: 'Interest on savings (code 4.150): only deductible when the accounts and securities have an income; none was given.',
    fr: `Intérêts de capitaux d’épargne (code 4.150)${NB}: déductibles seulement si les titres et placements ont un rendement${NB}; aucun n’est indiqué.`,
    de: 'Zinsen auf Sparkapitalien (Code 4.150): nur abziehbar, wenn die Konten und Wertschriften einen Ertrag haben; es wurde keiner angegeben.',
    it: 'Interessi su capitali di risparmio (codice 4.150): deducibili solo se conti e titoli hanno un reddito; non ne è stato indicato alcuno.',
  },
} satisfies Record<string, Text>;
