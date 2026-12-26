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
    en: 'Rounding: the canton’s tariff rules round the state income tax to 5 centimes. The documents don’t say how the wealth tax, the communal tax and the church tax are rounded; Taxpresso rounds each to the nearest 5 centimes, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: les règles du tarif arrondissent l’impôt cantonal sur le revenu à 5 centimes. Les documents ne disent pas comment l’impôt sur la fortune, l’impôt communal et l’impôt ecclésiastique sont arrondis${NB}; Taxpresso arrondit chacun aux 5 centimes les plus proches${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die Tarifregeln des Kantons runden die Staatssteuer auf dem Einkommen auf 5 Rappen. Die Unterlagen sagen nicht, wie die Vermögenssteuer, die Gemeindesteuer und die Kirchensteuer gerundet werden; Taxpresso rundet jede auf die nächsten 5 Rappen, deshalb kann eine Rechnung um einige Rappen abweichen.',
    it: 'Arrotondamenti: le regole della tariffa del Cantone arrotondano l’imposta cantonale sul reddito a 5 centesimi. I documenti non dicono come sono arrotondate l’imposta sulla sostanza, l’imposta comunale e l’imposta di culto; Taxpresso arrotonda ciascuna ai 5 centesimi più vicini, quindi un conteggio può differire di qualche centesimo.',
  },
  splittingMinimum: {
    en: 'Vollsplitting (the rate of half your income): half your taxable income is under the tax-free limit, so Taxpresso applies the minimum rate to the whole income, as the law (StG § 34 Abs. 2) and the canton’s tariff tables do. The canton’s practice handbook (Steuerbuch, 34 Nr. 3) says such an income stays tax-free; the documents disagree.',
    fr: `Vollsplitting (le taux de la moitié du revenu)${NB}: la moitié de votre revenu imposable est sous la limite d’exonération, Taxpresso applique donc le taux minimal à tout le revenu, comme la loi (StG § 34 al. 2) et les tableaux du tarif du canton. Le manuel de pratique du canton (Steuerbuch, 34 Nr. 3) dit qu’un tel revenu reste exonéré${NB}; les documents divergent.`,
    de: 'Vollsplitting (der Satz des halben Einkommens): Die Hälfte deines steuerbaren Einkommens liegt unter der Steuerfreigrenze, darum wendet Taxpresso den Minimalsteuersatz auf das ganze Einkommen an, wie es das Gesetz (StG § 34 Abs. 2) und die Tariftabellen des Kantons tun. Das Praxishandbuch des Kantons (Steuerbuch, 34 Nr. 3) sagt, ein solches Einkommen bleibe steuerfrei; die Unterlagen widersprechen sich.',
    it: 'Vollsplitting (l’aliquota della metà del reddito): la metà del tuo reddito imponibile è sotto il limite di esenzione, quindi Taxpresso applica l’aliquota minima a tutto il reddito, come fanno la legge (StG § 34 Abs. 2) e le tabelle della tariffa del Cantone. Il manuale di prassi del Cantone (Steuerbuch, 34 Nr. 3) dice che un tale reddito resta esente; i documenti sono in disaccordo.',
  },
  twoEarnerLow: {
    en: 'Both spouses work (680): the lower earned income is under CHF 1,000. The law takes the lower earned income without saying whether its professional costs come off first; Taxpresso takes the net salary and allowances as declared.',
    fr: `Activité des deux conjoints (680)${NB}: le revenu d’activité le plus bas est inférieur à CHF 1’000. La loi prend le revenu d’activité le plus bas sans dire si ses frais professionnels sont déduits d’abord${NB}; Taxpresso prend le salaire net et les indemnités tels que déclarés.`,
    de: 'Erwerbstätigkeit beider Ehegatten (680): Das tiefere Erwerbseinkommen liegt unter CHF 1’000. Das Gesetz nimmt das tiefere Erwerbseinkommen, ohne zu sagen, ob seine Berufskosten zuerst abgezogen werden; Taxpresso nimmt den Nettolohn und die Entschädigungen wie deklariert.',
    it: 'Attività di entrambi i coniugi (680): il reddito da attività lucrativa più basso è inferiore a CHF 1’000. La legge prende il reddito da attività lucrativa più basso senza dire se prima se ne tolgono le spese professionali; Taxpresso prende il salario netto e le indennità come dichiarati.',
  },
  partyCouple: {
    en: 'Political parties (735): the law gives one total (bis zum Gesamtbetrag von CHF 10’000); Taxpresso applies it once for the couple.',
    fr: `Partis politiques (735)${NB}: la loi donne un montant total (bis zum Gesamtbetrag von CHF 10’000)${NB}; Taxpresso l’applique une fois pour le couple.`,
    de: 'Politische Parteien (735): Das Gesetz nennt einen Gesamtbetrag (bis zum Gesamtbetrag von CHF 10’000); Taxpresso wendet ihn einmal für das Ehepaar an.',
    it: 'Partiti politici (735): la legge indica un importo totale (bis zum Gesamtbetrag von CHF 10’000); Taxpresso lo applica una volta per la coppia.',
  },
  churchBase: {
    en: 'Church tax: the canton’s table gives the Roman Catholic church tax in percent of the state tax; Taxpresso applies it to the state tax on income and on wealth together, as the canton’s example adds the communal and church tax to the state tax.',
    fr: `Impôt ecclésiastique${NB}: le tableau du canton donne l’impôt de l’Eglise catholique romaine en pour-cent de l’impôt cantonal${NB}; Taxpresso l’applique à l’impôt cantonal sur le revenu et sur la fortune ensemble, comme l’exemple du canton ajoute l’impôt communal et ecclésiastique à l’impôt cantonal.`,
    de: 'Kirchensteuer: Die Tabelle des Kantons gibt die römisch-katholische Kirchensteuer in Prozent der Staatssteuer an; Taxpresso wendet sie auf die Staatssteuer auf Einkommen und Vermögen zusammen an, so wie das Beispiel des Kantons Gemeinde- und Kirchensteuer zur Staatssteuer hinzuzählt.',
    it: 'Imposta di culto: la tabella del Cantone indica l’imposta di culto cattolica romana in percento dell’imposta cantonale; Taxpresso la applica all’imposta cantonale sul reddito e sulla sostanza insieme, come l’esempio del Cantone aggiunge l’imposta comunale e di culto all’imposta cantonale.',
  },
  // Why the tax is not computed (unsupported).
  selfEmployed: {
    en: 'Self-employment (selbständige Erwerbstätigkeit, 150 to 165) is not supported yet: the tax is not computed.',
    fr: `L’activité indépendante (selbständige Erwerbstätigkeit, 150 à 165) n’est pas encore prise en charge${NB}: l’impôt n’est pas calculé.`,
    de: 'Selbständige Erwerbstätigkeit (150 bis 165) wird noch nicht unterstützt: Die Steuer wird nicht berechnet.',
    it: 'L’attività indipendente (selbständige Erwerbstätigkeit, da 150 a 165) non è ancora supportata: l’imposta non è calcolata.',
  },
  catchUp2025: {
    en: 'A pillar 3a catch-up payment (Einkauf in die Säule 3a) is possible from tax year 2026 only.',
    fr: `Un rachat dans le pilier 3a n’est possible qu’à partir de l’année fiscale 2026.`,
    de: 'Eine Nachzahlung in die Säule 3a (Einkauf in die Säule 3a) ist erst ab dem Steuerjahr 2026 möglich.',
    it: 'Un riscatto nel pilastro 3a (Einkauf in die Säule 3a) è possibile solo dall’anno fiscale 2026.',
  },
  childSupport: {
    en: 'Joint custody with a parent you are not taxed with: whether you receive or pay child support (Unterhaltsbeiträge) decides who counts the children. Answer the question on child support.',
    fr: `Autorité parentale conjointe avec un parent avec qui vous n’êtes pas taxé${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants. Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge mit einem Elternteil, mit dem du nicht gemeinsam besteuert wirst: Ob du Unterhaltsbeiträge erhältst oder bezahlst, entscheidet, wer die Kinder zählt. Beantworte die Frage zu den Unterhaltsbeiträgen.',
    it: 'Autorità parentale congiunta con un genitore con cui non sei tassato: ricevere o versare alimenti (Unterhaltsbeiträge) decide chi conta i figli. Rispondi alla domanda sugli alimenti.',
  },
  mainUpkeep: {
    en: 'Joint custody without child support: the children count for the parent who mainly bears their upkeep, in practice the one with the higher income. Say whether that is you.',
    fr: `Autorité parentale conjointe sans contribution d’entretien${NB}: les enfants comptent pour le parent qui assume l’essentiel de leur entretien, en pratique celui qui a le revenu le plus élevé. Dites si c’est vous.`,
    de: 'Gemeinsame elterliche Sorge ohne Unterhaltsbeiträge: Die Kinder zählen für den Elternteil, der überwiegend für ihren Unterhalt aufkommt, in der Praxis jener mit dem höheren Einkommen. Gib an, ob du das bist.',
    it: 'Autorità parentale congiunta senza alimenti: i figli contano per il genitore che provvede in prevalenza al loro mantenimento, in pratica quello con il reddito più alto. Indica se sei tu.',
  },
  marriedShared: {
    en: 'A married couple with a child in joint custody with another parent: the documents Taxpresso has don’t say how the child counts for the couple. The tax is not computed.',
    fr: `Couple marié avec un enfant sous autorité parentale conjointe avec un autre parent${NB}: les documents dont dispose Taxpresso ne disent pas comment l’enfant compte pour le couple. L’impôt n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind in gemeinsamer Sorge mit einem anderen Elternteil: Die Unterlagen, die Taxpresso hat, sagen nicht, wie das Kind für das Ehepaar zählt. Die Steuer wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio sotto autorità parentale congiunta con un altro genitore: i documenti di cui Taxpresso dispone non dicono come il figlio conta per la coppia. L’imposta non è calcolata.',
  },
  pensionKind: {
    en: 'From 2026 the pensioners’ deduction differs for AHV pensions (old age, 770) and IV pensions (disability, 771). Say which one you receive.',
    fr: `Dès 2026, la déduction pour rentiers diffère pour les rentes AVS (vieillesse, 770) et AI (invalidité, 771). Dites laquelle vous recevez.`,
    de: 'Ab 2026 ist der Rentnerabzug für AHV-Renten (Alter, 770) und IV-Renten (Invalidität, 771) verschieden. Gib an, welche du erhältst.',
    it: 'Dal 2026 la deduzione per beneficiari di rendite è diversa per le rendite AVS (vecchiaia, 770) e AI (invalidità, 771). Indica quale ricevi.',
  },
  pensionKindMixed: {
    en: 'Pensioners’ deduction (770, 771): one of you receives an AHV pension and the other an IV pension, and the 2026 guide doesn’t say which table applies to the couple. The tax is not computed.',
    fr: `Déduction pour rentiers (770, 771)${NB}: l’un de vous reçoit une rente AVS et l’autre une rente AI, et le guide 2026 ne dit pas quel tableau s’applique au couple. L’impôt n’est pas calculé.`,
    de: 'Rentnerabzug (770, 771): Eine Person von euch erhält eine AHV-Rente und die andere eine IV-Rente, und die Wegleitung 2026 sagt nicht, welche Tabelle für das Ehepaar gilt. Die Steuer wird nicht berechnet.',
    it: 'Deduzione per beneficiari di rendite (770, 771): uno di voi riceve una rendita AVS e l’altro una rendita AI, e le istruzioni 2026 non dicono quale tabella si applica alla coppia. L’imposta non è calcolata.',
  },
  church2025: {
    en: 'Church tax (Kirchensteuer) 2025: the documents Taxpresso has give the parishes’ rates for 2026 only. It is left out: it comes on top of the tax shown; your commune’s tax office (Gemeindesteuerverwaltung) can tell you the 2025 rate.',
    fr: `Impôt ecclésiastique (Kirchensteuer) 2025${NB}: les documents dont dispose Taxpresso donnent les taux des paroisses pour 2026 seulement. Il n’est pas compté${NB}: il s’ajoute à l’impôt affiché${NB}; l’administration fiscale de votre commune peut vous donner le taux 2025.`,
    de: 'Kirchensteuer 2025: Die Unterlagen, die Taxpresso hat, geben die Sätze der Kirchgemeinden nur für 2026 an. Sie ist nicht mitgerechnet: Sie kommt zur angezeigten Steuer dazu; die Gemeindesteuerverwaltung kann dir den Satz 2025 nennen.',
    it: 'Imposta di culto (Kirchensteuer) 2025: i documenti di cui Taxpresso dispone danno le aliquote delle parrocchie solo per il 2026. Non è compresa: si aggiunge all’imposta indicata; l’ufficio delle imposte del tuo comune (Gemeindesteuerverwaltung) può dirti l’aliquota 2025.',
  },
  churchRules: {
    en: 'Church tax of the Evangelical Reformed or the Christ Catholic church: the canton’s table gives their rates in percent of the taxable income and wealth and an amount per child, but the documents Taxpresso has don’t say how the church applies them. It is left out: it comes on top of the tax shown; your parish can tell you the amount.',
    fr: `Impôt de l’Eglise évangélique réformée ou catholique chrétienne${NB}: le tableau du canton donne leurs taux en pour-cent du revenu et de la fortune imposables et un montant par enfant, mais les documents dont dispose Taxpresso ne disent pas comment l’Eglise les applique. Il n’est pas compté${NB}: il s’ajoute à l’impôt affiché${NB}; votre paroisse peut vous donner le montant.`,
    de: 'Kirchensteuer der evangelisch-reformierten oder der christkatholischen Kirche: Die Tabelle des Kantons gibt ihre Sätze in Prozent des steuerbaren Einkommens und Vermögens und einen Betrag pro Kind an, aber die Unterlagen, die Taxpresso hat, sagen nicht, wie die Kirche sie anwendet. Sie ist nicht mitgerechnet: Sie kommt zur angezeigten Steuer dazu; deine Kirchgemeinde kann dir den Betrag nennen.',
    it: 'Imposta di culto della Chiesa evangelica riformata o cattolica cristiana: la tabella del Cantone indica le loro aliquote in percento del reddito e della sostanza imponibili e un importo per figlio, ma i documenti di cui Taxpresso dispone non dicono come la Chiesa le applica. Non è compresa: si aggiunge all’imposta indicata; la tua parrocchia può dirti l’importo.',
  },
  churchMixed: {
    en: 'Church tax: you and your spouse are not members of the same church, and the documents Taxpresso has don’t say how the church tax is then shared. It is left out: it comes on top of the tax shown.',
    fr: `Impôt ecclésiastique${NB}: vous et votre conjoint n’êtes pas membres de la même Eglise, et les documents dont dispose Taxpresso ne disent pas comment l’impôt ecclésiastique est alors réparti. Il n’est pas compté${NB}: il s’ajoute à l’impôt affiché.`,
    de: 'Kirchensteuer: Du und dein Ehegatte gehört nicht derselben Kirche an, und die Unterlagen, die Taxpresso hat, sagen nicht, wie die Kirchensteuer dann aufgeteilt wird. Sie ist nicht mitgerechnet: Sie kommt zur angezeigten Steuer dazu.',
    it: 'Imposta di culto: tu e il tuo coniuge non siete membri della stessa Chiesa, e i documenti di cui Taxpresso dispone non dicono come si ripartisce allora l’imposta di culto. Non è compresa: si aggiunge all’imposta indicata.',
  },
  // What the engine assumed.
  wholeYear: {
    en: 'The commune where you lived on 31 December taxes the whole year; a move inside Basel-Landschaft does not split the communal tax.',
    fr: `La commune où vous habitiez le 31 décembre impose toute l’année${NB}; un déménagement à l’intérieur de Bâle-Campagne ne partage pas l’impôt communal.`,
    de: 'Die Gemeinde, in der du am 31. Dezember gewohnt hast, besteuert das ganze Jahr; ein Umzug innerhalb von Basel-Landschaft teilt die Gemeindesteuer nicht auf.',
    it: 'Il comune in cui abitavi il 31 dicembre tassa l’intero anno; un trasloco all’interno di Basilea Campagna non divide l’imposta comunale.',
  },
  insuranceFlat: {
    en: 'Insurance premiums and savings interest (620 to 630): the canton deducts the maximum whatever you paid, CHF 4,000 for a married couple and CHF 2,000 for anyone else, plus CHF 450 for each child with the child reduction.',
    fr: `Primes d’assurance et intérêts d’épargne (620 à 630)${NB}: le canton déduit le maximum quels que soient les montants payés, CHF 4’000 pour un couple marié et CHF 2’000 pour les autres, plus CHF 450 par enfant donnant droit à la réduction pour enfant.`,
    de: 'Versicherungsprämien und Zinsen von Sparkapitalien (620 bis 630): Der Kanton zieht den Höchstbetrag ab, egal was du bezahlt hast, CHF 4’000 für ein Ehepaar und CHF 2’000 für alle anderen, plus CHF 450 für jedes Kind mit Kinderermässigung.',
    it: 'Premi assicurativi e interessi sui risparmi (da 620 a 630): il Cantone deduce il massimo qualunque sia l’importo pagato, CHF 4’000 per una coppia sposata e CHF 2’000 per gli altri, più CHF 450 per ogni figlio con la riduzione per figli.',
  },
  childrenAtCharge: {
    en: 'Your children count for the child reduction (Kinderabzug, CHF 750 off the income tax each): they are minors, or in training or unable to work, live with you, and have no taxable income of their own above the tax-free limit, unless you said otherwise.',
    fr: `Vos enfants comptent pour la réduction pour enfant (Kinderabzug, CHF 750 de moins sur l’impôt sur le revenu chacun)${NB}: ils sont mineurs, en formation ou incapables de travailler, vivent avec vous et n’ont pas de revenu imposable propre au-dessus de la limite d’exonération, sauf si vous avez indiqué le contraire.`,
    de: 'Deine Kinder zählen für die Kinderermässigung (Kinderabzug, je CHF 750 weniger Einkommenssteuer): Sie sind minderjährig oder in Ausbildung oder erwerbsunfähig, leben bei dir und haben kein eigenes steuerbares Einkommen über der Steuerfreigrenze, ausser du hast etwas anderes angegeben.',
    it: 'I tuoi figli contano per la riduzione per figli (Kinderabzug, CHF 750 in meno sull’imposta sul reddito per ciascuno): sono minorenni, in formazione o inabili al lavoro, vivono con te e non hanno un proprio reddito imponibile sopra il limite di esenzione, salvo che tu abbia indicato il contrario.',
  },
  childNotWithYou: {
    en: 'A child who does not live with you gets no child reduction in Basel-Landschaft (it needs a common household); child support you pay is deducted instead (575).',
    fr: `Un enfant qui ne vit pas avec vous ne donne pas droit à la réduction pour enfant à Bâle-Campagne (il faut un ménage commun)${NB}; la contribution d’entretien versée est déduite à la place (575).`,
    de: 'Für ein Kind, das nicht bei dir lebt, gibt es in Basel-Landschaft keine Kinderermässigung (sie verlangt einen gemeinsamen Haushalt); stattdessen werden die Unterhaltsbeiträge abgezogen, die du bezahlst (575).',
    it: 'Per un figlio che non vive con te non c’è la riduzione per figli a Basilea Campagna (serve un’economia domestica comune); si deducono invece gli alimenti che versi (575).',
  },
  childOwnIncome: {
    en: 'A child with taxable income of their own above the tax-free limit gets no child reduction (StG § 34 Abs. 4).',
    fr: `Un enfant ayant un revenu imposable propre au-dessus de la limite d’exonération ne donne pas droit à la réduction pour enfant (StG § 34 al. 4).`,
    de: 'Für ein Kind mit eigenem steuerbarem Einkommen über der Steuerfreigrenze gibt es keine Kinderermässigung (StG § 34 Abs. 4).',
    it: 'Un figlio con un proprio reddito imponibile sopra il limite di esenzione non dà diritto alla riduzione per figli (StG § 34 Abs. 4).',
  },
  childSupportReceived: {
    en: 'You receive child support: the children count for you (child reduction, Vollsplitting, the higher wealth allowance), and the support is taxed (320).',
    fr: `Vous recevez une contribution d’entretien${NB}: les enfants comptent pour vous (réduction pour enfant, Vollsplitting, montant exonéré plus élevé sur la fortune), et la contribution est imposable (320).`,
    de: 'Du erhältst Unterhaltsbeiträge: Die Kinder zählen für dich (Kinderermässigung, Vollsplitting, der höhere Vermögensfreibetrag), und die Beiträge werden besteuert (320).',
    it: 'Ricevi alimenti: i figli contano per te (riduzione per figli, Vollsplitting, l’importo esente sulla sostanza più alto), e gli alimenti sono imposti (320).',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (575).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (575).`,
    de: 'Du bezahlst Unterhaltsbeiträge: Die Kinder zählen für den Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (575).',
    it: 'Versi alimenti: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (575).',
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
  childcareShared: {
    en: 'Alternating custody: each parent deducts the childcare they paid (640). If you pay child support, the childcare must be paid on top of it.',
    fr: `Garde alternée${NB}: chaque parent déduit les frais de garde qu’il a payés (640). Si vous versez une contribution d’entretien, les frais de garde doivent être payés en plus de celle-ci.`,
    de: 'Alternierende Obhut: Jeder Elternteil zieht die Kinderbetreuungskosten ab, die er bezahlt hat (640). Wenn du Unterhaltsbeiträge bezahlst, muss die Kinderbetreuung zusätzlich dazu bezahlt werden.',
    it: 'Custodia alternata: ogni genitore deduce le spese di custodia che ha pagato (640). Se versi alimenti, la custodia deve essere pagata in aggiunta.',
  },
  childReductionCapped: {
    en: 'The child reduction is larger than your income tax, so your income tax is zero; the rest is lost.',
    fr: `La réduction pour enfant dépasse votre impôt sur le revenu, qui est donc nul${NB}; le solde est perdu.`,
    de: 'Die Kinderermässigung ist grösser als deine Einkommenssteuer, darum ist deine Einkommenssteuer null; der Rest verfällt.',
    it: 'La riduzione per figli supera la tua imposta sul reddito, che quindi è zero; il resto va perso.',
  },
  pensions: {
    en: 'Pensions are counted as given. AHV/IV pensions are taxed in full; for a pension fund pension, give the taxable share; for a life annuity (Leibrente), its taxable income share as your insurer’s statement shows it.',
    fr: `Les rentes sont comptées telles qu’indiquées. Les rentes AVS/AI sont imposées en entier${NB}; pour une rente de caisse de pension, indiquez la part imposable${NB}; pour une rente viagère (Leibrente), sa part de rendement imposable, comme l’attestation de l’assureur la donne.`,
    de: 'Renten werden wie angegeben gezählt. AHV/IV-Renten werden voll besteuert; bei einer Pensionskassenrente gib den steuerbaren Anteil an; bei einer Leibrente ihren steuerbaren Ertragsanteil, wie ihn die Bescheinigung deiner Versicherung zeigt.',
    it: 'Le rendite sono contate come indicate. Le rendite AVS/AI sono imposte per intero; per una rendita della cassa pensione, indica la quota imponibile; per una rendita vitalizia (Leibrente), la sua quota di reddito imponibile come risulta dall’attestazione del tuo assicuratore.',
  },
  pensionerWealth: {
    en: 'The pensioners’ deduction (770, 771) is not given: you have taxable wealth of CHF 10,000 or more.',
    fr: `La déduction pour rentiers (770, 771) n’est pas accordée${NB}: vous avez une fortune imposable de CHF 10’000 ou plus.`,
    de: 'Der Rentnerabzug (770, 771) wird nicht gewährt: Du hast ein steuerbares Vermögen von CHF 10’000 oder mehr.',
    it: 'La deduzione per beneficiari di rendite (770, 771) non è concessa: hai una sostanza imponibile di CHF 10’000 o più.',
  },
  pensionerCouple: {
    en: 'The pensioners’ deduction for a married couple needs both spouses to receive an AHV or IV pension.',
    fr: `La déduction pour rentiers d’un couple marié suppose que les deux conjoints reçoivent une rente AVS ou AI.`,
    de: 'Der Rentnerabzug für ein Ehepaar verlangt, dass beide Ehegatten eine AHV- oder IV-Rente erhalten.',
    it: 'La deduzione per beneficiari di rendite per una coppia sposata richiede che entrambi i coniugi ricevano una rendita AVS o AI.',
  },
  fullYear: {
    en: 'The flat professional costs are for a full year of work; for a job held part of the year, or part-time, the ordinance asks to reduce them (Verordnung § 3 Abs. 2).',
    fr: `Les déductions forfaitaires pour frais professionnels valent pour une année entière${NB}; pour une activité exercée une partie de l’année ou à temps partiel, l’ordonnance demande de les réduire (Verordnung § 3 al. 2).`,
    de: 'Die pauschalen Berufskosten gelten für ein ganzes Jahr Arbeit; bei einer Stelle während eines Teils des Jahres oder in Teilzeit verlangt die Verordnung, sie zu kürzen (Verordnung § 3 Abs. 2).',
    it: 'Le spese professionali forfettarie valgono per un anno intero di lavoro; per un impiego di una parte dell’anno o a tempo parziale, l’ordinanza chiede di ridurle (Verordnung § 3 Abs. 2).',
  },
  bikeFlat: {
    en: 'Travel by bike, moped or yellow-plate motorbike: the canton’s flat amount for a full year, CHF 700.',
    fr: `Déplacements à vélo, cyclomoteur ou motocycle à plaque jaune${NB}: le forfait annuel du canton, CHF 700.`,
    de: 'Arbeitsweg mit Velo, Mofa oder Motorrad mit gelbem Kontrollschild: die Pauschale des Kantons für ein ganzes Jahr, CHF 700.',
    it: 'Tragitto in bicicletta, ciclomotore o motoveicolo con targa gialla: il forfait del Cantone per un anno intero, CHF 700.',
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
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  childcareAge: {
    en: 'Childcare (Kinderbetreuung durch Dritte, 640) counts only up to the child’s 14th birthday (StG § 29 Abs. 1 lit. c). The costs given for a child of 14 or more at the end of the year are not counted here.',
    fr: `Les frais de garde (Kinderbetreuung durch Dritte, 640) ne comptent que jusqu’aux 14 ans de l’enfant (StG § 29 al. 1 let. c). Les frais indiqués pour un enfant de 14 ans ou plus à la fin de l’année ne sont pas comptés ici.`,
    de: 'Kinderbetreuung durch Dritte (640) zählt nur bis zum 14. Geburtstag des Kindes (StG § 29 Abs. 1 lit. c). Die Kosten, die für ein Kind angegeben wurden, das am Jahresende 14 oder älter ist, werden hier nicht gezählt.',
    it: 'La custodia dei figli da parte di terzi (Kinderbetreuung durch Dritte, 640) conta solo fino al 14° compleanno del figlio (StG § 29 Abs. 1 lit. c). Le spese indicate per un figlio di 14 anni o più alla fine dell’anno qui non sono contate.',
  },
  listedSecurities: {
    en: 'Accounts and securities are counted at the value and gross income you gave (the ESTV price list on 31 December).',
    fr: `Les titres et avoirs sont comptés à la valeur et au rendement brut indiqués (cours de l’AFC au 31 décembre).`,
    de: 'Konten und Wertschriften werden mit dem Wert und dem Bruttoertrag gezählt, die du angegeben hast (die Kursliste der ESTV am 31. Dezember).',
    it: 'Conti e titoli sono contati al valore e al reddito lordo che hai indicato (la lista dei corsi dell’AFC al 31 dicembre).',
  },
  // What is not in the calculation.
  churchNotAsked: {
    en: 'Not in this calculation: the church tax (Kirchensteuer), which members of the Roman Catholic, Evangelical Reformed or Christ Catholic church pay. Say your church to add it.',
    fr: `Pas dans ce calcul${NB}: l’impôt ecclésiastique (Kirchensteuer), dû par les membres de l’Eglise catholique romaine, évangélique réformée ou catholique chrétienne. Indiquez votre Eglise pour l’ajouter.`,
    de: 'Nicht in dieser Berechnung: die Kirchensteuer, die Mitglieder der römisch-katholischen, evangelisch-reformierten oder christkatholischen Kirche bezahlen. Gib deine Kirche an, um sie dazuzurechnen.',
    it: 'Non compresa in questo calcolo: l’imposta di culto (Kirchensteuer), pagata dai membri della Chiesa cattolica romana, evangelica riformata o cattolica cristiana. Indica la tua Chiesa per aggiungerla.',
  },
  dependents: {
    en: 'Not in this calculation: the deductions for a person you support (760) or care for at home (765), which Taxpresso does not ask about yet. Supporting someone in your household also gives Vollsplitting and the higher wealth allowance.',
    fr: `Pas dans ce calcul${NB}: les déductions pour une personne que vous soutenez (760) ou soignez à domicile (765), que Taxpresso ne demande pas encore. Soutenir une personne vivant chez vous donne aussi droit au Vollsplitting et au montant exonéré plus élevé sur la fortune.`,
    de: 'Nicht in dieser Berechnung: die Abzüge für eine Person, die du unterstützt (760) oder zu Hause pflegst (765), nach denen Taxpresso noch nicht fragt. Wer jemanden im eigenen Haushalt unterstützt, erhält auch das Vollsplitting und den höheren Vermögensfreibetrag.',
    it: 'Non comprese in questo calcolo: le deduzioni per una persona che sostieni (760) o curi a domicilio (765), di cui Taxpresso non chiede ancora. Sostenere una persona nella propria economia domestica dà diritto anche al Vollsplitting e all’importo esente sulla sostanza più alto.',
  },
  fireLevy: {
    en: 'Not in this calculation: the commune’s fire service levy (Feuerwehrersatzabgabe), which the commune bills on its own.',
    fr: `Pas dans ce calcul${NB}: la taxe d’exemption du service du feu de la commune (Feuerwehrersatzabgabe), facturée à part par la commune.`,
    de: 'Nicht in dieser Berechnung: die Feuerwehrersatzabgabe der Gemeinde, die die Gemeinde separat in Rechnung stellt.',
    it: 'Non compresa in questo calcolo: la tassa d’esenzione dal servizio dei pompieri del comune (Feuerwehrersatzabgabe), che il comune fattura a parte.',
  },
  transitDetails: {
    en: 'Travel to work not counted: give what your public transport ticket cost in the year.',
    fr: `Frais de déplacement non comptés${NB}: indiquez ce que votre abonnement de transports publics a coûté dans l’année.`,
    de: 'Arbeitsweg nicht gezählt: Gib an, was dein Abonnement für den öffentlichen Verkehr im Jahr gekostet hat.',
    it: 'Tragitto casa-lavoro non conteggiato: indica quanto è costato nell’anno il tuo abbonamento dei mezzi pubblici.',
  },
  drivingDetails: {
    en: 'Travel to work by car or motorbike not counted: give the kilometres one way and the days driven, or, when public transport could be used, what it would have cost.',
    fr: `Trajets en voiture ou moto non comptés${NB}: indiquez les kilomètres aller et le nombre de jours, ou, si les transports publics pouvaient être utilisés, ce qu’ils auraient coûté.`,
    de: 'Arbeitsweg mit Auto oder Motorrad nicht gezählt: Gib die Kilometer für eine Strecke und die gefahrenen Tage an oder, wenn die öffentlichen Verkehrsmittel benutzt werden könnten, was sie gekostet hätten.',
    it: 'Tragitto con auto o moto non conteggiato: indica i chilometri di sola andata e i giorni percorsi oppure, se si potevano usare i mezzi pubblici, quanto sarebbero costati.',
  },
  childcareWork: {
    en: 'Childcare is deductible when it is needed because you work (or train, or are disabled); for a married couple, both. It is not counted here.',
    fr: `Les frais de garde sont déductibles lorsqu’ils sont nécessaires parce que vous travaillez (ou êtes en formation, ou invalide)${NB}; pour un couple marié, les deux. Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuung ist abzugsfähig, wenn sie nötig ist, weil du arbeitest (oder in Ausbildung bist oder invalid bist); bei einem Ehepaar beide. Sie wird hier nicht gezählt.',
    it: 'La custodia dei figli è deducibile quando è necessaria perché lavori (o sei in formazione, o invalido); per una coppia sposata, entrambi. Qui non è contata.',
  },
  childcareSplit: {
    en: 'Childcare (Kinderbetreuung durch Dritte, 640) not computed: the limit is per child (StG § 29 Abs. 1 lit. c), and the costs you gave for the household are above one child’s limit, so how they split between your children decides the deduction. Taxpresso doesn’t compute the tax until it knows what was paid for each child.',
    fr: `Frais de garde (Kinderbetreuung durch Dritte, 640) non calculés${NB}: la limite est par enfant (StG § 29 al. 1 let. c), et les frais indiqués pour le ménage dépassent la limite d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Taxpresso ne calcule pas l’impôt avant de savoir ce qui a été payé pour chaque enfant.`,
    de: 'Kinderbetreuung durch Dritte (640) nicht berechnet: Die Grenze gilt pro Kind (StG § 29 Abs. 1 lit. c), und die Kosten, die du für den Haushalt angegeben hast, liegen über der Grenze für ein Kind, darum entscheidet die Aufteilung auf deine Kinder über den Abzug. Taxpresso berechnet die Steuer erst, wenn bekannt ist, was für jedes Kind bezahlt wurde.',
    it: 'Custodia dei figli da parte di terzi (Kinderbetreuung durch Dritte, 640) non calcolata: il limite è per figlio (StG § 29 Abs. 1 lit. c), e le spese che hai indicato per l’economia domestica superano il limite di un figlio, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Taxpresso non calcola l’imposta finché non sa quanto è stato pagato per ogni figlio.',
  },
  childcareNoChild: {
    en: 'Childcare (Kinderbetreuung durch Dritte, 640): not counted, no child under 14 living with you was given.',
    fr: `Frais de garde (Kinderbetreuung durch Dritte, 640)${NB}: non comptés, aucun enfant de moins de 14 ans vivant avec vous n’est indiqué.`,
    de: 'Kinderbetreuung durch Dritte (640): nicht gezählt, es wurde kein Kind unter 14 angegeben, das bei dir lebt.',
    it: 'Custodia dei figli da parte di terzi (Kinderbetreuung durch Dritte, 640): non contata, non è stato indicato nessun figlio di meno di 14 anni che vive con te.',
  },
} satisfies Record<string, Text>;
