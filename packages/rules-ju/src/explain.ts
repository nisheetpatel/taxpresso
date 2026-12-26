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
    en: 'Rounding: Taxpresso rounds the cantonal tax, the communal tax and the church tax each to the nearest 5 centimes, which the documents don’t state, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: Taxpresso arrondit l’impôt d’Etat, l’impôt communal et l’impôt ecclésiastique chacun aux 5 centimes les plus proches, ce que les documents ne précisent pas${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Taxpresso rundet die Kantonssteuer, die Gemeindesteuer und die Kirchensteuer je auf die nächsten 5 Rappen, was die Unterlagen nicht angeben, eine Rechnung kann also um einige Rappen abweichen.',
    it: 'Arrotondamento: Taxpresso arrotonda l’imposta cantonale, l’imposta comunale e l’imposta di culto ciascuna ai 5 centesimi più vicini, cosa che i documenti non indicano, quindi una fattura può differire di qualche centesimo.',
  },
  carRate: {
    en: 'Car to work: the rate per kilometre is the one in Jura’s 2025 guide (p. 54). The tax office sets it, and hasn’t published the one for 2026 yet.',
    fr: `Trajets en voiture${NB}: le tarif par kilomètre est celui du guide jurassien 2025 (p. 54). Le Service des contributions le fixe et n’a pas encore publié celui de 2026.`,
    de: 'Arbeitsweg mit dem Auto: Der Ansatz pro Kilometer ist der aus der jurassischen Wegleitung 2025 (S. 54). Das Steueramt legt ihn fest und hat den für 2026 noch nicht veröffentlicht.',
    it: 'Tragitto in auto: la tariffa al chilometro è quella della guida giurassiana 2025 (pag. 54). La fissa l’ufficio delle imposte, che non ha ancora pubblicato quella del 2026.',
  },
  partyCouple: {
    en: 'Political parties: the law and the guide give one amount (LI art. 32 al. 1 let. h); Taxpresso applies it once for the couple.',
    fr: `Partis politiques${NB}: la loi et le guide donnent un seul montant (LI art. 32 al. 1 let. h)${NB}; Taxpresso l’applique une fois pour le couple.`,
    de: 'Politische Parteien: Das Gesetz und die Wegleitung nennen einen Betrag (LI Art. 32 Abs. 1 lit. h); Taxpresso wendet ihn für das Ehepaar einmal an.',
    it: 'Partiti politici: la legge e la guida indicano un solo importo (LI art. 32 cpv. 1 lett. h); Taxpresso lo applica una volta per la coppia.',
  },
  trainingCouple: {
    en: 'Professional training: the law and the guide give one amount (LI art. 32 al. 1 let. i); Taxpresso applies it to each spouse.',
    fr: `Formation et perfectionnement${NB}: la loi et le guide donnent un seul montant (LI art. 32 al. 1 let. i)${NB}; Taxpresso l’applique à chaque conjoint.`,
    de: 'Berufliche Aus- und Weiterbildung: Das Gesetz und die Wegleitung nennen einen Betrag (LI Art. 32 Abs. 1 lit. i); Taxpresso wendet ihn auf jeden Ehegatten an.',
    it: 'Formazione professionale: la legge e la guida indicano un solo importo (LI art. 32 cpv. 1 lett. i); Taxpresso lo applica a ciascun coniuge.',
  },
  parentalScale: {
    en: 'Shared custody without child support, federal tax: Jura’s guide (p. 12) gives the parental scale to the parent with the lower net income, the federal circular 30 (p. 24) to the one with the higher income. Taxpresso follows Jura’s guide, as Jura’s tax office assesses this tax.',
    fr: `Autorité parentale commune sans contribution d’entretien, impôt fédéral${NB}: le guide jurassien (p. 12) attribue le barème parental au parent dont le revenu net est le plus faible, la circulaire fédérale 30 (p. 24) à celui dont le revenu est le plus élevé. Taxpresso suit le guide jurassien, car c’est le Service des contributions du Jura qui taxe.`,
    de: 'Gemeinsame elterliche Sorge ohne Kinderunterhalt, Bundessteuer: Die jurassische Wegleitung (S. 12) gibt den Elterntarif dem Elternteil mit dem tieferen Nettoeinkommen, das Kreisschreiben 30 des Bundes (S. 24) dem mit dem höheren Einkommen. Taxpresso folgt der jurassischen Wegleitung, weil das jurassische Steueramt veranlagt.',
    it: 'Autorità parentale comune senza alimenti per i figli, imposta federale: la guida giurassiana (pag. 12) attribuisce la tariffa per genitori al genitore con il reddito netto più basso, la circolare federale 30 (pag. 24) a quello con il reddito più alto. Taxpresso segue la guida giurassiana, perché è l’ufficio delle imposte del Giura a tassare.',
  },
  oneHousehold: {
    en: 'You and the other parent live together. For the federal tax, if one of you has a taxable income under CHF 18,500, the parental scale goes to the other one (guide p. 11). Taxpresso doesn’t know the other parent’s income, so it gives it to the one with the lower income.',
    fr: `Vous vivez avec l’autre parent. Pour l’impôt fédéral, si l’un de vous a un revenu imposable inférieur à CHF 18’500, le barème parental revient à l’autre (guide p. 11). Taxpresso ne connaît pas le revenu de l’autre parent et l’attribue donc à celui dont le revenu est le plus faible.`,
    de: 'Du lebst mit dem anderen Elternteil zusammen. Hat bei der Bundessteuer eine Person von euch ein steuerbares Einkommen unter CHF 18’500, geht der Elterntarif an die andere (Wegleitung S. 11). Taxpresso kennt das Einkommen des anderen Elternteils nicht und gibt ihn deshalb der Person mit dem tieferen Einkommen.',
    it: 'Vivi con l’altro genitore. Per l’imposta federale, se uno di voi ha un reddito imponibile inferiore a CHF 18’500, la tariffa per genitori spetta all’altro (guida pag. 11). Taxpresso non conosce il reddito dell’altro genitore e la attribuisce quindi a chi ha il reddito più basso.',
  },
  sharedWealth: {
    en: 'Shared custody without child support: the documents don’t say which parent has the wealth deduction per child (code 870). Taxpresso gives each parent half of it, as for the income deductions.',
    fr: `Autorité parentale commune sans contribution d’entretien${NB}: les documents ne disent pas quel parent a droit à la déduction par enfant sur la fortune (code 870). Taxpresso en donne la moitié à chacun, comme pour les déductions sur le revenu.`,
    de: 'Gemeinsame elterliche Sorge ohne Kinderunterhalt: Die Unterlagen sagen nicht, welcher Elternteil den Abzug pro Kind vom Vermögen hat (Code 870). Taxpresso gibt jedem die Hälfte, wie bei den Abzügen vom Einkommen.',
    it: 'Autorità parentale comune senza alimenti per i figli: i documenti non dicono quale genitore ha la deduzione per figlio sulla sostanza (codice 870). Taxpresso ne dà la metà a ciascuno, come per le deduzioni sul reddito.',
  },
  // Why the tax is not computed (unsupported).
  childSupport: {
    en: 'Shared custody (autorité parentale commune): whether you receive or pay child support (contribution d’entretien) decides who counts the children. Answer the question on child support.',
    fr: `Autorité parentale commune${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants. Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge: Ob du Unterhaltsbeiträge für Kinder erhältst oder bezahlst, entscheidet, wer die Kinder zählt. Beantworte die Frage zum Kinderunterhalt.',
    it: 'Autorità parentale comune (autorité parentale commune): il fatto che tu riceva o versi alimenti per i figli (contribution d’entretien) decide chi conta i figli. Rispondi alla domanda sugli alimenti per i figli.',
  },
  familyScale: {
    en: 'Shared custody without child support: one of the two parents has the family scale (tarif marié), the one the child mainly lives with, or, if the child lives equally with both, the one with the lower net income. Answer that question.',
    fr: `Autorité parentale commune sans contribution d’entretien${NB}: un seul des deux parents a le tarif marié, celui avec qui l’enfant vit principalement ou, en cas de garde alternée, celui dont le revenu net est le plus faible. Répondez à cette question.`,
    de: 'Gemeinsame elterliche Sorge ohne Kinderunterhalt: Nur ein Elternteil hat den Familientarif (tarif marié), der, bei dem das Kind hauptsächlich lebt, oder bei alternierender Obhut der mit dem tieferen Nettoeinkommen. Beantworte diese Frage.',
    it: 'Autorità parentale comune senza alimenti per i figli: solo uno dei due genitori ha la tariffa per famiglie (tarif marié), quello con cui il figlio vive principalmente o, in caso di custodia alternata, quello con il reddito netto più basso. Rispondi a questa domanda.',
  },
  marriedShared: {
    en: 'A married couple with a child in shared custody with another parent: the documents Taxpresso has don’t say how the child counts for the couple. The tax is not computed.',
    fr: `Couple marié avec un enfant sous autorité parentale commune avec un autre parent${NB}: les documents dont dispose Taxpresso ne disent pas comment l’enfant compte pour le couple. L’impôt n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind unter gemeinsamer elterlicher Sorge mit einem anderen Elternteil: Die Unterlagen, die Taxpresso hat, sagen nicht, wie das Kind für das Ehepaar zählt. Die Steuer wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio sotto autorità parentale comune con un altro genitore: i documenti che Taxpresso ha non dicono come il figlio conta per la coppia. L’imposta non è calcolata.',
  },
  workRate: {
    en: 'Professional costs (code 500): the general costs of CHF 2,000 are for a full-time job, so the actual costs depend on your work rate (taux d’occupation). Answer that question.',
    fr: `Frais professionnels (code 500)${NB}: les dépenses générales de CHF 2’000 valent pour un poste à 100${NB}%, les frais effectifs dépendent donc de votre taux d’occupation. Répondez à cette question.`,
    de: 'Berufskosten (Code 500): Die allgemeinen Kosten von CHF 2’000 gelten für eine Vollzeitstelle, die tatsächlichen Kosten hängen also von deinem Beschäftigungsgrad (taux d’occupation) ab. Beantworte diese Frage.',
    it: 'Spese professionali (codice 500): le spese generali di CHF 2’000 valgono per un impiego a tempo pieno, quindi le spese effettive dipendono dal tuo grado d’occupazione (taux d’occupation). Rispondi a questa domanda.',
  },
  adultChild: {
    en: 'A child over 25 at your charge: the insurance deduction (code 525) has no amount for them in the documents. The tax is not computed.',
    fr: `Enfant de plus de 25 ans à charge${NB}: les documents ne prévoient pas de montant pour lui dans la déduction des primes d’assurances (code 525). L’impôt n’est pas calculé.`,
    de: 'Ein unterhaltsbedürftiges Kind über 25: Der Versicherungsabzug (Code 525) hat in den Unterlagen keinen Betrag dafür. Die Steuer wird nicht berechnet.',
    it: 'Un figlio di più di 25 anni a tuo carico: nei documenti la deduzione per le assicurazioni (codice 525) non ha un importo per lui. L’imposta non è calcolata.',
  },
  churchMixed: {
    en: 'Church tax: you and your spouse are not members of the same church, and the documents Taxpresso has don’t say how the church tax is then shared. It is left out: it comes on top of the tax shown.',
    fr: `Impôt ecclésiastique${NB}: vous et votre conjoint n’êtes pas membres de la même Eglise, et les documents dont dispose Taxpresso ne disent pas comment l’impôt ecclésiastique est alors réparti. Il n’est pas compté${NB}: il s’ajoute à l’impôt affiché.`,
    de: 'Kirchensteuer: Du und dein Ehegatte gehört nicht derselben Kirche an, und die Unterlagen, die Taxpresso hat, sagen nicht, wie die Kirchensteuer dann aufgeteilt wird. Sie ist nicht mitgerechnet: Sie kommt zur angezeigten Steuer dazu.',
    it: 'Imposta di culto: tu e il tuo coniuge non siete membri della stessa Chiesa, e i documenti di cui Taxpresso dispone non dicono come si ripartisce allora l’imposta di culto. Non è compresa: si aggiunge all’imposta indicata.',
  },
  parish: {
    en: 'Church tax: the Catholic rate still differs between the former communes of yours. Say in which former commune you live.',
    fr: `Impôt ecclésiastique${NB}: la quotité catholique diffère encore entre les anciennes communes de la vôtre. Dites dans quelle ancienne commune vous habitez.`,
    de: 'Kirchensteuer: Der katholische Ansatz ist in den früheren Gemeinden deiner Gemeinde noch verschieden. Sag, in welcher früheren Gemeinde du wohnst.',
    it: 'Imposta di culto: l’aliquota cattolica è ancora diversa tra gli ex comuni del tuo. Di’ in quale ex comune abiti.',
  },
  // What the engine assumed.
  commune: {
    en: 'The commune where you live on 31 December taxes your whole year, also after a move from another Swiss commune (guide p. 13).',
    fr: `La commune où vous habitez le 31 décembre impose toute votre année, même si vous venez d’une autre commune suisse (guide p. 13).`,
    de: 'Die Gemeinde, in der du am 31. Dezember wohnst, besteuert dein ganzes Jahr, auch nach einem Umzug aus einer anderen Schweizer Gemeinde (Wegleitung S. 13).',
    it: 'Il comune in cui abiti il 31 dicembre tassa tutto il tuo anno, anche dopo un trasloco da un altro comune svizzero (guida pag. 13).',
  },
  pensions: {
    en: 'Pensions are counted as given. AVS/AI and pension fund pensions are taxed in full; for a life annuity (rente viagère), give only its taxable income share, as your insurer’s statement shows it.',
    fr: `Les rentes sont comptées telles qu’indiquées. Les rentes AVS/AI et de la prévoyance professionnelle sont imposées en entier${NB}; pour une rente viagère, indiquez seulement sa part de rendement imposable, comme l’attestation de l’assureur la donne.`,
    de: 'Renten werden so gezählt, wie angegeben. Renten der AHV/IV und der Pensionskasse werden voll besteuert; bei einer Leibrente gib nur den steuerbaren Ertragsanteil an, wie ihn die Bescheinigung deiner Versicherung zeigt.',
    it: 'Le rendite sono contate come indicate. Le rendite AVS/AI e della cassa pensione sono tassate per intero; per una rendita vitalizia (rente viagère), indica solo la quota di reddito imponibile, come risulta dall’attestazione del tuo assicuratore.',
  },
  childrenAtCharge: {
    en: 'Your children count as at your charge: you bear most of their upkeep, and their own income is under the limit of the guide (p. 35).',
    fr: `Vos enfants comptent comme étant à votre charge${NB}: vous assumez pour l’essentiel leur entretien, et leur propre revenu ne dépasse pas la limite du guide (p. 35).`,
    de: 'Deine Kinder zählen als von dir unterhalten: Du kommst zur Hauptsache für ihren Unterhalt auf, und ihr eigenes Einkommen liegt unter der Grenze der Wegleitung (S. 35).',
    it: 'I tuoi figli contano come a tuo carico: provvedi in misura essenziale al loro mantenimento, e il loro reddito resta sotto il limite della guida (pag. 35).',
  },
  alone: {
    en: 'The family scale (tarif marié) is for a parent who keeps house alone with their children: no other adult lives with you.',
    fr: `Le tarif marié est réservé au parent qui tient seul ménage avec ses enfants${NB}: aucun autre adulte ne vit avec vous.`,
    de: 'Den Familientarif (tarif marié) hat ein Elternteil, der allein mit den Kindern einen Haushalt führt: Es lebt keine weitere erwachsene Person bei dir.',
    it: 'La tariffa per famiglie (tarif marié) spetta al genitore che vive da solo con i figli: nessun altro adulto abita con te.',
  },
  withPartner: {
    en: 'You live with another adult, so you pay the scale of a person alone, also with children (guide p. 10).',
    fr: `Vous vivez avec un autre adulte${NB}: vous êtes imposé au tarif personne seule, même avec des enfants (guide p. 10).`,
    de: 'Du lebst mit einer anderen erwachsenen Person zusammen, darum gilt für dich der Tarif für Alleinstehende, auch mit Kindern (Wegleitung S. 10).',
    it: 'Vivi con un altro adulto, quindi per te vale la tariffa per persone sole, anche con figli (guida pag. 10).',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (code 545).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (code 545).`,
    de: 'Du bezahlst Unterhaltsbeiträge für Kinder: Die Kinder zählen beim Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (Code 545).',
    it: 'Versi alimenti per i figli: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (codice 545).',
  },
  childSupportReceived: {
    en: 'You receive child support: the children count in full for you, and the support is taxed (code 260).',
    fr: `Vous recevez une contribution d’entretien${NB}: les enfants comptent entièrement pour vous, et la contribution est imposable (code 260).`,
    de: 'Du erhältst Unterhaltsbeiträge für Kinder: Die Kinder zählen voll bei dir, und die Beiträge werden besteuert (Code 260).',
    it: 'Ricevi alimenti per i figli: i figli contano interamente per te, e gli alimenti sono imponibili (codice 260).',
  },
  sharedHalves: {
    en: 'Shared custody without child support: each parent has half of the deductions for the child (codes 525, 555 and 620).',
    fr: `Autorité parentale commune sans contribution d’entretien${NB}: chaque parent a la moitié des déductions pour l’enfant (codes 525, 555 et 620).`,
    de: 'Gemeinsame elterliche Sorge ohne Kinderunterhalt: Jeder Elternteil hat die Hälfte der Abzüge für das Kind (Codes 525, 555 und 620).',
    it: 'Autorità parentale comune senza alimenti per i figli: ciascun genitore ha la metà delle deduzioni per il figlio (codici 525, 555 e 620).',
  },
  partYear: {
    en: 'Travel and lunch are for a full year of 225 working days; for fewer days given, the yearly amounts are cut in proportion.',
    fr: `Les déplacements et les repas valent pour une année de 225 jours de travail${NB}; pour moins de jours indiqués, les montants annuels sont réduits en proportion.`,
    de: 'Fahrten und Mittagessen gelten für ein volles Jahr mit 225 Arbeitstagen; sind weniger Tage angegeben, werden die Jahresbeträge anteilmässig gekürzt.',
    it: 'Tragitto e pranzo valgono per un anno intero di 225 giorni di lavoro; se sono indicati meno giorni, gli importi annui sono ridotti in proporzione.',
  },
  daysCapped: {
    en: 'Travel to work counts at most 225 working days a year.',
    fr: `Les trajets comptent au plus 225 jours de travail par an.`,
    de: 'Der Arbeitsweg zählt höchstens 225 Arbeitstage pro Jahr.',
    it: 'Il tragitto casa-lavoro conta al massimo 225 giorni di lavoro all’anno.',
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
  flatChosen: {
    en: 'Professional costs (code 500): the flat amount (déduction forfaitaire) is the better one for you. It covers travel, lunch and everything else, and needs no proof. The federal tax takes your actual costs, so keep those.',
    fr: `Frais professionnels (code 500)${NB}: la déduction forfaitaire est la plus avantageuse pour vous. Elle couvre les trajets, les repas et le reste, sans justificatifs. L’impôt fédéral prend vos frais effectifs${NB}: gardez-les.`,
    de: 'Berufskosten (Code 500): Die Pauschale (déduction forfaitaire) ist für dich günstiger. Sie deckt Arbeitsweg, Mittagessen und alles andere und braucht keine Belege. Die Bundessteuer nimmt deine tatsächlichen Kosten, behalte sie also.',
    it: 'Spese professionali (codice 500): la deduzione forfettaria (déduction forfaitaire) ti conviene di più. Copre tragitto, pranzi e tutto il resto, senza giustificativi. L’imposta federale prende le tue spese effettive, quindi conservale.',
  },
  actualCosts: {
    en: 'Professional costs (code 500): your actual costs are higher than the flat amount and are used instead; they must be proven on request.',
    fr: `Frais professionnels (code 500)${NB}: vos frais effectifs dépassent la déduction forfaitaire et la remplacent${NB}; ils doivent être justifiés sur demande.`,
    de: 'Berufskosten (Code 500): Deine tatsächlichen Kosten sind höher als die Pauschale und werden stattdessen verwendet; sie müssen auf Verlangen nachgewiesen werden.',
    it: 'Spese professionali (codice 500): le tue spese effettive superano la deduzione forfettaria e sono usate al suo posto; devono essere provate su richiesta.',
  },
  /** Both of the above, one for each spouse: said once (compute.ts). */
  costsDiffer: {
    en: 'Professional costs (code 500): for one of you, the actual costs are higher than the flat amount and count; they must be proven on request. For the other, the flat amount (déduction forfaitaire) is better and needs no proof. The federal tax takes the actual costs of both, so keep the receipts.',
    fr: `Frais professionnels (code 500)${NB}: pour l’un de vous, les frais effectifs dépassent la déduction forfaitaire et comptent${NB}; ils doivent être justifiés sur demande. Pour l’autre, la déduction forfaitaire est plus avantageuse, sans justificatifs. L’impôt fédéral prend les frais effectifs des deux${NB}: gardez les justificatifs.`,
    de: 'Berufskosten (Code 500): Bei einer Person von euch sind die tatsächlichen Kosten höher als die Pauschale und zählen; sie müssen auf Verlangen nachgewiesen werden. Bei der anderen ist die Pauschale (déduction forfaitaire) günstiger und braucht keine Belege. Die Bundessteuer nimmt bei beiden die tatsächlichen Kosten, also bewahrt die Belege auf.',
    it: 'Spese professionali (codice 500): per una persona di voi le spese effettive superano la deduzione forfettaria e contano; devono essere provate su richiesta. Per l’altra conviene di più la deduzione forfettaria (déduction forfaitaire), senza giustificativi. L’imposta federale prende le spese effettive di entrambi, quindi conservate i giustificativi.',
  },
  fullYear: {
    en: 'The general professional costs (dépenses professionnelles générales) are for a job held all year; for part of the year, the guide asks to reduce them (p. 54).',
    fr: `Les dépenses professionnelles générales valent pour une activité exercée toute l’année${NB}; pour une partie de l’année, le guide demande de les réduire (p. 54).`,
    de: 'Die allgemeinen Berufskosten (dépenses professionnelles générales) gelten für eine Stelle während des ganzen Jahres; für einen Teil des Jahres verlangt die Wegleitung, sie zu kürzen (S. 54).',
    it: 'Le spese professionali generali (dépenses professionnelles générales) valgono per un impiego di tutto l’anno; per una parte dell’anno la guida chiede di ridurle (pag. 54).',
  },
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  listedSecurities: {
    en: 'Accounts and securities are taken as accounts and listed securities. Swiss shares that aren’t listed on a stock exchange have a reduced value for the wealth tax (LI art. 45 al. 2), which is not applied here.',
    fr: `Les titres et placements sont comptés comme des comptes et des titres cotés. Les actions suisses non cotées ont une valeur réduite pour l’impôt sur la fortune (LI art. 45 al. 2), non appliquée ici.`,
    de: 'Konten und Wertschriften werden als Konten und kotierte Wertschriften behandelt. Schweizer Aktien, die nicht an einer Börse kotiert sind, haben für die Vermögenssteuer einen reduzierten Wert (LI Art. 45 Abs. 2), der hier nicht angewendet wird.',
    it: 'Conti e titoli sono considerati conti e titoli quotati. Le azioni svizzere non quotate in borsa hanno un valore ridotto per l’imposta sulla sostanza (LI art. 45 cpv. 2), che qui non è applicato.',
  },
  // What is not in the calculation.
  churchNotAsked: {
    en: 'Not in this calculation: the church tax (impôt ecclésiastique), which members of the Roman Catholic or Evangelical Reformed church pay. Say your church to add it.',
    fr: `Pas dans ce calcul${NB}: l’impôt ecclésiastique, dû par les membres de l’Eglise catholique romaine ou évangélique réformée. Indiquez votre Eglise pour l’ajouter.`,
    de: 'Nicht in dieser Berechnung: die Kirchensteuer, die Mitglieder der römisch-katholischen oder der evangelisch-reformierten Kirche bezahlen. Sag deine Kirche, um sie hinzuzufügen.',
    it: 'Non compresa in questo calcolo: l’imposta di culto (impôt ecclésiastique), pagata dai membri della Chiesa cattolica romana o evangelica riformata. Indica la tua Chiesa per aggiungerla.',
  },
  dependents: {
    en: 'Not in this calculation: the deductions for a child who studies away from home (630), for another person you support (640), for yourself in training (660) and for disability costs (550), which Taxpresso does not ask about yet.',
    fr: `Pas dans ce calcul${NB}: les déductions pour un enfant instruit au-dehors (630), pour une personne secourue (640), pour apprenti ou étudiant (660) et pour les frais liés au handicap (550), que Taxpresso ne demande pas encore.`,
    de: 'Nicht in dieser Berechnung: die Abzüge für ein Kind, das auswärts in Ausbildung ist (630), für eine weitere unterstützte Person (640), für dich selbst in Ausbildung (660) und für behinderungsbedingte Kosten (550), nach denen Taxpresso noch nicht fragt.',
    it: 'Non comprese in questo calcolo: le deduzioni per un figlio che studia fuori casa (630), per un’altra persona che sostieni (640), per te se sei in formazione (660) e per le spese legate a una disabilità (550), che Taxpresso non chiede ancora.',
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
    en: 'Childcare is deductible only when you work; for a married couple, both. It is not counted here.',
    fr: `Les frais de garde ne sont déductibles que si vous travaillez${NB}; pour un couple marié, les deux. Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuung ist nur abziehbar, wenn du arbeitest; bei einem Ehepaar beide. Sie ist hier nicht gezählt.',
    it: 'La custodia dei figli è deducibile solo se lavori; per una coppia sposata, entrambi. Qui non è contata.',
  },
  childcarePays: {
    en: 'Childcare: the parent who deducts child support can’t deduct it (guide p. 33). It is not counted here.',
    fr: `Frais de garde${NB}: le parent qui déduit la contribution d’entretien ne peut pas les déduire (guide p. 33). Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuung: Der Elternteil, der Unterhaltsbeiträge abzieht, kann sie nicht abziehen (Wegleitung S. 33). Sie ist hier nicht gezählt.',
    it: 'Custodia dei figli: il genitore che deduce gli alimenti non può dedurla (guida pag. 33). Qui non è contata.',
  },
  medicalBelow: {
    en: 'Medical costs: below 5 % of the net income (code 560), nothing is deductible.',
    fr: `Frais médicaux${NB}: en dessous de 5${NB}% du revenu net (code 560), rien n’est déductible.`,
    de: 'Krankheitskosten: Unter 5 % des Nettoeinkommens (Code 560) ist nichts abziehbar.',
    it: 'Spese di malattia: sotto il 5 % del reddito netto (codice 560) nulla è deducibile.',
  },
  bankFeesAbove: {
    en: 'Costs of keeping securities (frais de gérance) above the income of the accounts and securities (code 340) are not counted.',
    fr: `Les frais de gérance des titres qui dépassent le rendement des titres et placements (code 340) ne sont pas comptés.`,
    de: 'Kosten für die Verwahrung von Wertschriften (frais de gérance), die den Ertrag der Konten und Wertschriften (Code 340) übersteigen, werden nicht gezählt.',
    it: 'Le spese di gestione dei titoli (frais de gérance) che superano il reddito di conti e titoli (codice 340) non sono contate.',
  },
  childcareNotCounted: {
    en: 'Childcare (frais de garde, code 555) counts only for a child under 14 living with you: the costs you gave for another child are not counted.',
    fr: `Les frais de garde (code 555) ne comptent que pour un enfant de moins de 14 ans vivant avec vous${NB}: les frais indiqués pour un autre enfant ne sont pas comptés.`,
    de: 'Kinderbetreuungskosten (Code 555) zählen nur für ein Kind unter 14 Jahren, das bei dir lebt: Die Kosten, die du für ein anderes Kind angegeben hast, werden nicht gezählt.',
    it: 'Le spese di custodia (frais de garde, codice 555) contano solo per un figlio sotto i 14 anni che vive con te: le spese che hai indicato per un altro figlio non sono contate.',
  },
  childcareSplit: {
    en: 'Childcare (frais de garde, code 555) not computed: the limit is per child under 14 (LI art. 32 al. 1 let. g). The costs you gave for the household are above one child’s limit, so how they split between your children decides the deduction. Taxpresso doesn’t compute the tax until it knows what was paid for each child.',
    fr: `Frais de garde (code 555) non calculés${NB}: la limite est par enfant de moins de 14 ans (LI art. 32 al. 1 let. g). Les frais indiqués pour le ménage dépassent la limite d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Taxpresso ne calcule pas l’impôt avant de savoir ce qui a été payé pour chaque enfant.`,
    de: 'Kinderbetreuungskosten (Code 555) nicht berechnet: Die Grenze gilt pro Kind unter 14 Jahren (LI Art. 32 Abs. 1 lit. g). Die Kosten, die du für den Haushalt angegeben hast, liegen über der Grenze für ein Kind, deshalb entscheidet ihre Aufteilung auf deine Kinder über den Abzug. Taxpresso berechnet die Steuer erst, wenn es weiss, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia (frais de garde, codice 555) non calcolate: il limite è per figlio sotto i 14 anni (LI art. 32 cpv. 1 lett. g). Le spese che hai indicato per l’economia domestica superano il limite di un figlio, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Taxpresso non calcola l’imposta finché non sa quanto è stato pagato per ogni figlio.',
  },
  savingsAbove: {
    en: 'Interest on savings (code 525): the deduction is never more than the income of the accounts and securities (code 340); the interest you gave is above it, so only that income counts.',
    fr: `Intérêts de capitaux d’épargne (code 525)${NB}: la déduction ne dépasse jamais le rendement des titres et placements (code 340)${NB}; les intérêts indiqués le dépassent, seul ce rendement compte donc.`,
    de: 'Zinsen auf Sparkapitalien (Code 525): Der Abzug ist nie höher als der Ertrag der Konten und Wertschriften (Code 340); die Zinsen, die du angegeben hast, liegen darüber, deshalb zählt nur dieser Ertrag.',
    it: 'Interessi su capitali di risparmio (codice 525): la deduzione non supera mai il reddito di conti e titoli (codice 340); gli interessi che hai indicato sono superiori, quindi conta solo quel reddito.',
  },
  insuranceBelow: {
    en: 'Life insurance premiums and interest on savings (code 525) also count, up to your household’s maximum; none were given, so only the health premiums are deducted.',
    fr: `Les primes d’assurance sur la vie et les intérêts de capitaux d’épargne (code 525) comptent aussi, jusqu’au maximum de votre ménage${NB}; rien n’est indiqué, seules les primes d’assurance-maladie sont donc déduites.`,
    de: 'Prämien für Lebensversicherungen und Zinsen auf Sparkapitalien (Code 525) zählen auch, bis zum Höchstbetrag deines Haushalts; es wurde nichts angegeben, darum werden nur die Krankenkassenprämien abgezogen.',
    it: 'Contano anche i premi delle assicurazioni sulla vita e gli interessi su capitali di risparmio (codice 525), fino al massimo della tua economia domestica; non è stato indicato nulla, quindi si deducono solo i premi della cassa malati.',
  },
  childcareTwoAdults: {
    en: 'Childcare: you live with another adult, so it is deductible only when both of you work (guide p. 33). Taxpresso takes it that you both do.',
    fr: `Frais de garde${NB}: vous vivez avec un autre adulte, ils ne sont donc déductibles que si vous travaillez tous les deux (guide p. 33). Taxpresso part du principe que c’est le cas.`,
    de: 'Kinderbetreuung: Du lebst mit einer anderen erwachsenen Person zusammen, darum ist sie nur abziehbar, wenn ihr beide arbeitet (Wegleitung S. 33). Taxpresso geht davon aus.',
    it: 'Custodia dei figli: vivi con un altro adulto, quindi è deducibile solo se lavorate entrambi (guida pag. 33). Taxpresso presume che sia così.',
  },
} satisfies Record<string, Text>;
