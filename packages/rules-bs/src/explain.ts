// Plain-words texts the engine attaches to a result (SPEC.md section 11b: second person, plain
// words, the official term next to its gloss; Basel-Stadt's official terms are German), so Claude
// can explain without stating rules from memory.
import type { BsEstimate } from './amounts.js';
import type { Text } from './types.js';

const NB = ' ';

export const ESTIMATE_TEXT: Record<BsEstimate | 'input-estimate', Text> = {
  'bs-2026-provisional': {
    en: '2026: the factor that turns the income of your accounts and securities into their yield value (Kapitalisierungssatz Wertschriften, 345) is provisional in the canton’s 2026 table. The canton sets it from the interest rates at the end of September 2026.',
    fr: `2026${NB}: le facteur qui convertit le rendement de vos avoirs et titres en valeur de rendement (Kapitalisierungssatz Wertschriften, 345) est provisoire dans le tableau 2026 du canton. Le canton le fixe d’après les taux d’intérêt de fin septembre 2026.`,
    de: '2026: Der Faktor, der den Ertrag deiner Konten und Wertschriften in ihren Ertragswert umrechnet (Kapitalisierungssatz Wertschriften, 345), ist in der Tabelle 2026 des Kantons provisorisch. Der Kanton legt ihn nach den Zinssätzen von Ende September 2026 fest.',
    it: '2026: il fattore che converte il reddito dei tuoi conti e titoli nel loro valore di reddito (Kapitalisierungssatz Wertschriften, 345) è provvisorio nella tabella 2026 del Cantone. Il Cantone lo fissa in base ai tassi d’interesse di fine settembre 2026.',
  },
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
    en: 'Rounding: the documents don’t say how the 5 % threshold for illness costs and the 20 % cap on donations are rounded, nor the mean value of accounts and securities, nor the canton’s and the commune’s shares of the tax in Riehen and Bettingen. Taxpresso rounds the shares of income to the franc, the mean value down to the franc and the shares of the tax to 5 centimes, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: les documents ne disent pas comment arrondir le seuil de 5${NB}% des frais de maladie, le plafond de 20${NB}% des dons, la valeur moyenne des avoirs et titres, ni les parts du canton et de la commune à Riehen et Bettingen. Taxpresso arrondit les parts du revenu au franc, la valeur moyenne au franc inférieur et les parts de l’impôt à 5 centimes${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die Unterlagen sagen nicht, wie die Schwelle von 5 % für Krankheitskosten und die Grenze von 20 % für Spenden gerundet werden, noch der Mittelwert der Konten und Wertschriften, noch die Anteile des Kantons und der Gemeinde an der Steuer in Riehen und Bettingen. Taxpresso rundet die Anteile am Einkommen auf den Franken, den Mittelwert auf den Franken ab und die Anteile an der Steuer auf 5 Rappen, deshalb kann eine Rechnung um einige Rappen abweichen.',
    it: 'Arrotondamenti: i documenti non dicono come sono arrotondati la soglia del 5 % per le spese per malattia e il limite del 20 % per le donazioni, né il valore medio di conti e titoli, né le quote del Cantone e del comune sull’imposta a Riehen e Bettingen. Taxpresso arrotonda le quote del reddito al franco, il valore medio al franco inferiore e le quote dell’imposta a 5 centesimi, quindi un conteggio può differire di qualche centesimo.',
  },
  reductionThenCommune: {
    en: 'Riehen and Bettingen levy their tax in percent of the tax computed under the law; Taxpresso takes the wealth tax after the reduction for a low income (StG § 51) as that tax, which the documents don’t say in so many words.',
    fr: `Riehen et Bettingen prélèvent leur impôt en pour-cent de l’impôt calculé selon la loi${NB}; Taxpresso prend pour cela l’impôt sur la fortune après la réduction pour revenu modeste (StG § 51), ce que les documents ne disent pas expressément.`,
    de: 'Riehen und Bettingen erheben ihre Steuer in Prozent der nach dem Gesetz berechneten Steuer; Taxpresso nimmt als diese Steuer die Vermögenssteuer nach der Ermässigung für ein tiefes Einkommen (StG § 51), was die Unterlagen nicht ausdrücklich sagen.',
    it: 'Riehen e Bettingen prelevano la loro imposta in percento dell’imposta calcolata secondo la legge; Taxpresso prende come tale l’imposta sulla sostanza dopo la riduzione per reddito basso (StG § 51), cosa che i documenti non dicono espressamente.',
  },
  // Why the tax is not computed (unsupported).
  selfEmployed: {
    en: 'Self-employment (selbstständige Erwerbstätigkeit, codes 150 to 175) is not supported yet: the tax is not computed.',
    fr: `L’activité indépendante (selbstständige Erwerbstätigkeit, codes 150 à 175) n’est pas encore prise en charge${NB}: l’impôt n’est pas calculé.`,
    de: 'Selbstständige Erwerbstätigkeit (Ziffern 150 bis 175) wird noch nicht unterstützt: Die Steuer wird nicht berechnet.',
    it: 'L’attività indipendente (selbstständige Erwerbstätigkeit, codici da 150 a 175) non è ancora supportata: l’imposta non è calcolata.',
  },
  vehicles: {
    en: 'Vehicles and collections: vehicles you use every day are tax-free household goods, while others, boats and collections are taxed at their market value (code 835). Taxpresso does not sort them yet, so the tax is not computed.',
    fr: `Véhicules et collections${NB}: les véhicules d’usage quotidien font partie du mobilier de ménage exonéré, les autres, les bateaux et les collections sont imposés à leur valeur vénale (code 835). Taxpresso ne les distingue pas encore${NB}: l’impôt n’est pas calculé.`,
    de: 'Fahrzeuge und Sammlungen: Fahrzeuge, die du täglich brauchst, sind steuerfreier Hausrat, während andere, Boote und Sammlungen zum Verkehrswert besteuert werden (Ziffer 835). Taxpresso unterscheidet sie noch nicht, darum wird die Steuer nicht berechnet.',
    it: 'Veicoli e collezioni: i veicoli usati ogni giorno sono suppellettili domestiche esenti, mentre gli altri, le imbarcazioni e le collezioni sono imposti al valore venale (codice 835). Taxpresso non li distingue ancora, quindi l’imposta non è calcolata.',
  },
  cohabitingAsk: {
    en: 'Say whether you live as a couple with a partner you are not married to (Konkubinat), as the return asks single parents: it decides the deduction for single parents (765), the tariff and the wealth allowance.',
    fr: `Dites si vous vivez en couple avec un partenaire auquel vous n’êtes pas marié (Konkubinat), comme la déclaration le demande aux parents seuls${NB}: cela décide la déduction pour famille monoparentale (765), le barème et le montant exonéré de fortune.`,
    de: 'Gib an, ob du mit einer Partnerin oder einem Partner zusammenlebst, mit der oder dem du nicht verheiratet bist (Konkubinat), wie die Steuererklärung Alleinerziehende fragt: Davon hängen der Abzug für Alleinerziehende (765), der Tarif und der Vermögensfreibetrag ab.',
    it: 'Indica se vivi in coppia con un partner con cui non sei sposato (Konkubinat), come la dichiarazione chiede ai genitori soli: da questo dipendono la deduzione per genitori soli (765), la tariffa e l’importo esente sulla sostanza.',
  },
  cohabiting: {
    en: 'An unmarried couple living with children (Konkubinat mit Kindern) has its own rules in Basel-Stadt (no deduction for single parents, a deduction for supporting the partner, code 757). Taxpresso does not support them yet: the tax is not computed.',
    fr: `Un couple non marié vivant avec des enfants (Konkubinat mit Kindern) a ses propres règles à Bâle-Ville (pas de déduction pour famille monoparentale, une déduction pour l’entretien du partenaire, code 757). Taxpresso ne les prend pas encore en charge${NB}: l’impôt n’est pas calculé.`,
    de: 'Ein Konkubinat mit Kindern hat in Basel-Stadt eigene Regeln (kein Abzug für Alleinerziehende, ein Abzug für den Unterhalt der Partnerin oder des Partners, Ziffer 757). Taxpresso unterstützt sie noch nicht: Die Steuer wird nicht berechnet.',
    it: 'Una coppia non sposata che vive con figli (Konkubinat mit Kindern) ha regole proprie a Basilea Città (nessuna deduzione per genitori soli, una deduzione per il sostentamento del partner, codice 757). Taxpresso non le supporta ancora: l’imposta non è calcolata.',
  },
  childSupport: {
    en: 'Joint parental authority: whether you receive or pay child support (Unterhaltsbeiträge) decides who counts the children (the child deduction is shared half and half only without child support). Answer the question on child support.',
    fr: `Autorité parentale conjointe${NB}: recevoir ou verser une contribution d’entretien (Unterhaltsbeiträge) décide qui compte les enfants (la déduction pour enfant n’est partagée par moitié que sans contribution). Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge: Ob du Unterhaltsbeiträge erhältst oder bezahlst, entscheidet, wer die Kinder zählt (der Kinderabzug wird nur ohne Unterhaltsbeiträge je zur Hälfte geteilt). Beantworte die Frage zu den Unterhaltsbeiträgen.',
    it: 'Autorità parentale congiunta: ricevere o versare alimenti (Unterhaltsbeiträge) decide chi conta i figli (la deduzione per i figli è divisa a metà solo senza alimenti). Rispondi alla domanda sugli alimenti.',
  },
  mainUpkeep: {
    en: 'A child in shared custody: say whether you mainly bear the child’s upkeep, with your own income and wealth and the child support you receive (StV § 42). It decides the deduction for single parents (765), tariff B and the wealth allowance.',
    fr: `Enfant en garde partagée${NB}: dites si vous assumez principalement son entretien, avec vos revenus et votre fortune et la contribution reçue (StV § 42). Cela décide la déduction pour famille monoparentale (765), le barème B et le montant exonéré de fortune.`,
    de: 'Ein Kind in geteilter Obhut: Gib an, ob du hauptsächlich für den Unterhalt des Kindes aufkommst, mit deinem eigenen Einkommen und Vermögen und den Unterhaltsbeiträgen, die du erhältst (StV § 42). Davon hängen der Abzug für Alleinerziehende (765), der Tarif B und der Vermögensfreibetrag ab.',
    it: 'Un figlio in custodia condivisa: indica se provvedi principalmente al suo mantenimento, con il tuo reddito e la tua sostanza e gli alimenti che ricevi (StV § 42). Da questo dipendono la deduzione per genitori soli (765), la tariffa B e l’importo esente sulla sostanza.',
  },
  marriedShared: {
    en: 'A married couple with a child in shared custody with another parent: the documents Taxpresso has don’t say how the child counts for the couple. The tax is not computed.',
    fr: `Couple marié avec un enfant en garde partagée avec un autre parent${NB}: les documents dont dispose Taxpresso ne disent pas comment l’enfant compte pour le couple. L’impôt n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind in geteilter Obhut mit einem anderen Elternteil: Die Unterlagen, die Taxpresso hat, sagen nicht, wie das Kind für das Ehepaar zählt. Die Steuer wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio in custodia condivisa con un altro genitore: i documenti di cui Taxpresso dispone non dicono come il figlio conta per la coppia. L’imposta non è calcolata.',
  },
  workRate: {
    en: 'Say how much you work, as a percentage of full time (Beschäftigungsgrad): the flat amount for professional costs (CHF 4,200) is cut in proportion at 60 % or less (form B, code 500).',
    fr: `Indiquez votre taux d’activité en pour-cent d’un plein temps (Beschäftigungsgrad)${NB}: le forfait des frais professionnels (CHF 4’200) est réduit en proportion à 60${NB}% ou moins (formulaire B, code 500).`,
    de: 'Gib deinen Beschäftigungsgrad in Prozent eines Vollpensums an: Die Pauschale für Berufskosten (CHF 4’200) wird bei 60 % oder weniger anteilig gekürzt (Formular B, Ziffer 500).',
    it: 'Indica il tuo grado d’occupazione (Beschäftigungsgrad) in percento di un tempo pieno: il forfait per le spese professionali (CHF 4’200) è ridotto in proporzione al 60 % o meno (modulo B, codice 500).',
  },
  referenceAge: {
    en: 'Say whether you reached the AHV reference age by the end of the year: it decides the deduction for single retirees (code 770).',
    fr: `Dites si vous aviez atteint l’âge de référence AVS à la fin de l’année${NB}: cela décide la déduction pour retraités seuls (code 770).`,
    de: 'Gib an, ob du bis Jahresende das AHV-Referenzalter erreicht hast: Davon hängt der Abzug für alleinstehende Rentnerinnen und Rentner ab (Ziffer 770).',
    it: 'Indica se entro la fine dell’anno hai raggiunto l’età di riferimento AVS: da questo dipende la deduzione per pensionati soli (codice 770).',
  },
  retireeConflict: {
    en: 'Deduction for single retirees (code 770) not decided: you have not reached the reference age, and whether your pensions are at least half your income depends on the reading. The ordinance counts them against your income (StV § 43), the guide against your pensions and earnings, and counts accident and military pensions (p. 39). The tax is not computed.',
    fr: `Déduction pour retraités seuls (code 770) non tranchée${NB}: vous n’avez pas atteint l’âge de référence, et savoir si vos rentes font au moins la moitié de votre revenu dépend de la lecture. L’ordonnance les compare à votre revenu (StV § 43), le guide à vos rentes et revenus d’activité, en comptant les rentes de l’assurance-accidents et militaire (p. 39). L’impôt n’est pas calculé.`,
    de: 'Abzug für alleinstehende Rentnerinnen und Rentner (Ziffer 770) nicht entschieden: Du hast das Referenzalter nicht erreicht, und ob deine Renten mindestens die Hälfte deines Einkommens ausmachen, hängt von der Lesart ab. Die Verordnung vergleicht sie mit deinem Einkommen (StV § 43), die Wegleitung mit deinen Renten und Erwerbseinkünften, wobei sie Unfall- und Militärrenten mitzählt (S. 39). Die Steuer wird nicht berechnet.',
    it: 'Deduzione per pensionati soli (codice 770) non decisa: non hai raggiunto l’età di riferimento, e se le tue rendite sono almeno la metà del tuo reddito dipende dalla lettura. L’ordinanza le confronta con il tuo reddito (StV § 43), le istruzioni con le tue rendite e i redditi da attività lucrativa, contando le rendite dell’assicurazione infortuni e militare (p. 39). L’imposta non è calcolata.',
  },
  catchUp2025: {
    en: 'A pillar 3a catch-up payment (Einkauf in die Säule 3a) is possible from tax year 2026 only.',
    fr: 'Un rachat dans le pilier 3a (Einkauf in die Säule 3a) n’est possible qu’à partir de l’année fiscale 2026.',
    de: 'Eine Nachzahlung in die Säule 3a (Einkauf in die Säule 3a) ist erst ab dem Steuerjahr 2026 möglich.',
    it: 'Un riscatto nel pilastro 3a (Einkauf in die Säule 3a) è possibile solo dall’anno fiscale 2026.',
  },
  movableIncome: {
    en: 'Give the gross income of each account and security, even when it is zero: in Basel-Stadt their tax value is the market value or, when lower, the mean of the market value and the income times 345 (form W, lines 11 to 16).',
    fr: `Indiquez le rendement brut de chaque compte et titre, même nul${NB}: à Bâle-Ville, leur valeur fiscale est la valeur vénale ou, si elle est plus basse, la moyenne de la valeur vénale et du rendement multiplié par 345 (formulaire W, lignes 11 à 16).`,
    de: 'Gib den Bruttoertrag jedes Kontos und Wertpapiers an, auch wenn er null ist: In Basel-Stadt ist ihr Steuerwert der Verkehrswert oder, falls tiefer, der Mittelwert aus dem Verkehrswert und dem Ertrag mal 345 (Formular W, Zeilen 11 bis 16).',
    it: 'Indica il reddito lordo di ogni conto e titolo, anche se è zero: a Basilea Città il loro valore fiscale è il valore venale o, se è più basso, la media tra il valore venale e il reddito moltiplicato per 345 (modulo W, righe da 11 a 16).',
  },
  lowIncome: {
    en: 'Your wealth tax may be reduced for a low income (StG § 51), and the documents differ on the details: the law says a taxable income of at most CHF 14,000 (CHF 20,000 for couples and parents), the guide less than that, and neither says which wealth sets the band (net or taxable). With your figures the readings give different taxes, so the tax is not computed.',
    fr: `Votre impôt sur la fortune peut être réduit pour revenu modeste (StG § 51), et les documents divergent sur les détails${NB}: la loi dit un revenu imposable d’au plus CHF 14’000 (CHF 20’000 pour les couples et les parents), le guide moins que cela, et aucun ne dit quelle fortune fixe la tranche (nette ou imposable). Avec vos chiffres, les lectures donnent des impôts différents${NB}: l’impôt n’est pas calculé.`,
    de: 'Deine Vermögenssteuer kann wegen eines tiefen Einkommens ermässigt werden (StG § 51), und die Unterlagen weichen in den Einzelheiten voneinander ab: Das Gesetz nennt ein steuerbares Einkommen von höchstens CHF 14’000 (CHF 20’000 für Ehepaare und Eltern), die Wegleitung weniger als das, und keines sagt, welches Vermögen die Stufe bestimmt (Reinvermögen oder steuerbares). Mit deinen Zahlen ergeben die Lesarten verschiedene Steuern, darum wird die Steuer nicht berechnet.',
    it: 'La tua imposta sulla sostanza può essere ridotta per un reddito basso (StG § 51), e i documenti divergono sui dettagli: la legge parla di un reddito imponibile di al massimo CHF 14’000 (CHF 20’000 per le coppie e i genitori), le istruzioni di meno di così, e nessuno dice quale sostanza determina la fascia (netta o imponibile). Con le tue cifre le letture danno imposte diverse, quindi l’imposta non è calcolata.',
  },
  lowYield: {
    en: 'Your wealth tax is above 5 per mille of your taxable wealth, so the reduction for wealth with a low yield may apply (StG § 52), and the documents don’t say how the income tax on that yield is measured. The tax is not computed.',
    fr: `Votre impôt sur la fortune dépasse 5 pour mille de votre fortune imposable${NB}: la réduction pour fortune à faible rendement peut s’appliquer (StG § 52), et les documents ne disent pas comment mesurer l’impôt sur le revenu de cette fortune. L’impôt n’est pas calculé.`,
    de: 'Deine Vermögenssteuer liegt über 5 Promille deines steuerbaren Vermögens, darum kann die Ermässigung für Vermögen mit tiefem Ertrag gelten (StG § 52), und die Unterlagen sagen nicht, wie die Einkommenssteuer auf diesem Ertrag bemessen wird. Die Steuer wird nicht berechnet.',
    it: 'La tua imposta sulla sostanza supera il 5 per mille della tua sostanza imponibile, quindi può applicarsi la riduzione per sostanza a basso rendimento (StG § 52), e i documenti non dicono come si misura l’imposta sul reddito di tale rendimento. L’imposta non è calcolata.',
  },
  partYearLowIncome: {
    en: 'Your wealth tax may be reduced for a low income (StG § 51), and for part of a year the documents don’t say whether that is the income of your time here or a full year’s. With your figures the two give different taxes, so the tax is not computed.',
    fr: `Votre impôt sur la fortune peut être réduit pour revenu modeste (StG § 51), et pour une partie de l’année les documents ne disent pas s’il s’agit du revenu de votre période ici ou de celui d’une année entière. Avec vos chiffres, les deux donnent des impôts différents${NB}: l’impôt n’est pas calculé.`,
    de: 'Deine Vermögenssteuer kann wegen geringen Einkommens ermässigt werden (StG § 51), und für einen Teil des Jahres sagen die Dokumente nicht, ob das Einkommen deiner Zeit hier zählt oder das eines ganzen Jahres. Mit deinen Zahlen ergeben sich verschiedene Steuern: Die Steuer wird nicht berechnet.',
    it: 'La tua imposta sulla sostanza può essere ridotta per un reddito modesto (StG § 51), e per una parte dell’anno i documenti non dicono se conta il reddito del tuo periodo qui o quello di un anno intero. Con le tue cifre le due letture danno imposte diverse: l’imposta non è calcolata.',
  },
  partYearYield: {
    en: 'Basel-Stadt taxes your accounts and securities at their market value or, when lower, at the mean of that value and a yield value (Ertragswert), which takes their income over a whole year, and the previous year’s when you leave before 31 December (StV § 49). Taxpresso does not ask for that income yet, and it changes your wealth tax: the tax is not computed.',
    fr: `Bâle-Ville impose vos comptes et titres à leur valeur vénale ou, si elle est plus basse, à la moyenne entre cette valeur et une valeur de rendement (Ertragswert), qui prend leur rendement sur une année entière, et celui de l’année précédente si vous partez avant le 31 décembre (StV § 49). Taxpresso ne demande pas encore ce rendement, et il change votre impôt sur la fortune${NB}: l’impôt n’est pas calculé.`,
    de: 'Basel-Stadt besteuert deine Konten und Wertschriften zum Verkehrswert oder, wenn er tiefer ist, zum Mittel aus diesem Wert und dem Ertragswert. Der Ertragswert nimmt ihren Ertrag eines ganzen Jahres, und den des Vorjahres, wenn du vor dem 31. Dezember wegziehst (StV § 49). Taxpresso fragt diesen Ertrag noch nicht ab, und er ändert deine Vermögenssteuer: Die Steuer wird nicht berechnet.',
    it: 'Basilea Città tassa i tuoi conti e titoli al valore venale o, se è più basso, alla media tra questo valore e un valore di reddito (Ertragswert), che considera il loro reddito di un anno intero, e quello dell’anno precedente se parti prima del 31 dicembre (StV § 49). Taxpresso non chiede ancora questo reddito, e cambia la tua imposta sulla sostanza: l’imposta non è calcolata.',
  },
  twoEarnerConflict: {
    en: 'Deduction when both spouses work (code 660) not decided: the law excludes replacement income from it (StG § 32 al. 2), the guide counts daily allowances with the earnings (p. 35), and with your figures the two give different amounts. The tax is not computed.',
    fr: `Déduction pour activité des deux conjoints (code 660) non tranchée${NB}: la loi en exclut les revenus de remplacement (StG § 32 al. 2), le guide compte les indemnités journalières avec le revenu d’activité (p. 35), et avec vos chiffres les deux donnent des montants différents. L’impôt n’est pas calculé.`,
    de: 'Abzug für die Erwerbstätigkeit beider Ehegatten (Ziffer 660) nicht entschieden: Das Gesetz schliesst Ersatzeinkommen davon aus (StG § 32 al. 2), die Wegleitung zählt Taggelder zum Erwerbseinkommen (S. 35), und mit deinen Zahlen ergeben die beiden verschiedene Beträge. Die Steuer wird nicht berechnet.',
    it: 'Deduzione per attività di entrambi i coniugi (codice 660) non decisa: la legge ne esclude i redditi sostitutivi (StG § 32 al. 2), le istruzioni contano le indennità giornaliere con i redditi da attività lucrativa (p. 35), e con le tue cifre le due danno importi diversi. L’imposta non è calcolata.',
  },
  sharedChildcare: {
    en: 'Childcare for a child in shared custody: you paid more than half the limit of CHF 26,000, and the documents don’t say whether each parent has the whole limit or half of it. The tax is not computed.',
    fr: `Frais de garde pour un enfant en garde partagée${NB}: vous avez payé plus de la moitié de la limite de CHF 26’000, et les documents ne disent pas si chaque parent a la limite entière ou la moitié. L’impôt n’est pas calculé.`,
    de: 'Kinderbetreuung für ein Kind in geteilter Obhut: Du hast mehr als die Hälfte der Grenze von CHF 26’000 bezahlt, und die Unterlagen sagen nicht, ob jeder Elternteil die ganze Grenze oder die Hälfte hat. Die Steuer wird nicht berechnet.',
    it: 'Custodia di un figlio in custodia condivisa: hai pagato più della metà del limite di CHF 26’000, e i documenti non dicono se ogni genitore ha il limite intero o la metà. L’imposta non è calcolata.',
  },
  childcareSplit: {
    en: 'Childcare for several children (code 670): the limit is per child (form F), and with your total how it splits between the children changes the deduction. Give the childcare paid for each child: until then the tax is not computed.',
    fr: `Frais de garde pour plusieurs enfants (code 670)${NB}: la limite est par enfant (formulaire F), et avec votre total la répartition entre les enfants change la déduction. Indiquez les frais de garde payés pour chaque enfant${NB}: d’ici là, l’impôt n’est pas calculé.`,
    de: 'Kinderbetreuung für mehrere Kinder (Ziffer 670): Die Grenze gilt pro Kind (Formular F), und bei deinem Total ändert die Aufteilung auf die Kinder den Abzug. Gib die für jedes Kind bezahlten Betreuungskosten an: Bis dahin wird die Steuer nicht berechnet.',
    it: 'Custodia di più figli (codice 670): il limite è per figlio (modulo F), e con il tuo totale la ripartizione tra i figli cambia la deduzione. Indica le spese di custodia pagate per ogni figlio: fino ad allora l’imposta non è calcolata.',
  },
  childcareNotCounted: {
    en: 'Childcare for a child who counts for the other parent (you pay child support): the documents don’t say whether you may deduct it. The tax is not computed.',
    fr: `Frais de garde pour un enfant qui compte pour l’autre parent (vous versez la contribution d’entretien)${NB}: les documents ne disent pas si vous pouvez les déduire. L’impôt n’est pas calculé.`,
    de: 'Kinderbetreuung für ein Kind, das für den anderen Elternteil zählt (du bezahlst Unterhaltsbeiträge): Die Unterlagen sagen nicht, ob du sie abziehen darfst. Die Steuer wird nicht berechnet.',
    it: 'Custodia di un figlio che conta per l’altro genitore (versi alimenti): i documenti non dicono se puoi dedurla. L’imposta non è calcolata.',
  },
  trainingCouple: {
    en: 'Professional training (codes 652 and 657): together you paid more than the limit, and the documents don’t say whether it applies to each spouse or to the couple. The tax is not computed.',
    fr: `Formation continue (codes 652 et 657)${NB}: ensemble, vous avez payé plus que la limite, et les documents ne disent pas si elle vaut pour chaque conjoint ou pour le couple. L’impôt n’est pas calculé.`,
    de: 'Berufliche Aus- und Weiterbildung (Ziffern 652 und 657): Zusammen habt ihr mehr als die Grenze bezahlt, und die Unterlagen sagen nicht, ob sie für jede Person oder für das Ehepaar gilt. Die Steuer wird nicht berechnet.',
    it: 'Formazione professionale (codici 652 e 657): insieme avete pagato più del limite, e i documenti non dicono se vale per ciascun coniuge o per la coppia. L’imposta non è calcolata.',
  },
  minorChild: {
    en: 'Say whether each child was under 18 at the end of the year: the wealth allowance of CHF 15,000 (code 892) is only for minor children, and it changes your wealth tax.',
    fr: `Dites si chaque enfant avait moins de 18 ans à la fin de l’année${NB}: le montant exonéré de CHF 15’000 (code 892) ne vaut que pour les enfants mineurs, et il change votre impôt sur la fortune.`,
    de: 'Gib an, ob jedes Kind am Jahresende unter 18 war: Der Vermögensfreibetrag von CHF 15’000 (Ziffer 892) gilt nur für minderjährige Kinder, und er ändert deine Vermögenssteuer.',
    it: 'Indica se ogni figlio aveva meno di 18 anni a fine anno: l’importo esente sulla sostanza di CHF 15’000 (codice 892) vale solo per i figli minorenni e cambia la tua imposta sulla sostanza.',
  },
  sharedAllowance: {
    en: 'Wealth allowance for a child in shared custody without child support (code 892): the law gives it to the parent who mainly provides for the child (StG § 49 al. 1 lit. c) and says nothing of sharing it, unlike the child deduction. With your wealth it changes the tax, so the tax is not computed.',
    fr: `Montant exonéré de fortune pour un enfant en garde partagée sans contribution d’entretien (code 892)${NB}: la loi le donne au parent qui pourvoit principalement à l’entretien (StG § 49 al. 1 let. c) et ne dit rien d’un partage, contrairement à la déduction pour enfant. Avec votre fortune, cela change l’impôt${NB}: l’impôt n’est pas calculé.`,
    de: 'Vermögensfreibetrag für ein Kind in geteilter Obhut ohne Unterhaltsbeiträge (Ziffer 892): Das Gesetz gibt ihn dem Elternteil, der hauptsächlich für das Kind aufkommt (StG § 49 al. 1 lit. c), und sagt nichts über eine Aufteilung, anders als beim Kinderabzug. Bei deinem Vermögen ändert das die Steuer, darum wird die Steuer nicht berechnet.',
    it: 'Importo esente sulla sostanza per un figlio in custodia condivisa senza alimenti (codice 892): la legge lo dà al genitore che provvede principalmente al figlio (StG § 49 al. 1 lit. c) e non dice nulla di una ripartizione, a differenza della deduzione per i figli. Con la tua sostanza questo cambia l’imposta, quindi l’imposta non è calcolata.',
  },
  // What the engine assumed.
  fullYear: {
    en: 'The flat amount for professional costs is for a year of work, and the law cuts it for part of a year (StG § 27 al. 2), which Taxpresso does not ask yet: the calculation takes it that you worked all year.',
    fr: `Le forfait des frais professionnels vaut pour une année de travail, et la loi le réduit pour une partie de l’année (StG § 27 al. 2), ce que Taxpresso ne demande pas encore${NB}: le calcul suppose que vous avez travaillé toute l’année.`,
    de: 'Die Pauschale für Berufskosten gilt für ein Jahr Arbeit, und das Gesetz kürzt sie für einen Teil des Jahres (StG § 27 al. 2), wonach Taxpresso noch nicht fragt: Die Berechnung geht davon aus, dass du das ganze Jahr gearbeitet hast.',
    it: 'Il forfait per le spese professionali vale per un anno di lavoro, e la legge lo riduce per una parte dell’anno (StG § 27 al. 2), cosa che Taxpresso non chiede ancora: il calcolo presume che tu abbia lavorato tutto l’anno.',
  },
  actualCosts: {
    en: 'Professional costs: your actual costs are higher than the flat amount and are used instead; they must be proven in detail (bs-2025-guide-wegleitung p. 30).',
    fr: `Frais professionnels${NB}: vos frais effectifs dépassent le forfait et le remplacent${NB}; ils doivent être prouvés en détail (guide 2025 p. 30).`,
    de: 'Berufskosten: Deine effektiven Kosten sind höher als die Pauschale und werden stattdessen verwendet; sie müssen im Einzelnen nachgewiesen werden (bs-2025-guide-wegleitung S. 30).',
    it: 'Spese professionali: le tue spese effettive superano il forfait e sono usate al suo posto; devono essere comprovate in dettaglio (bs-2025-guide-wegleitung p. 30).',
  },
  insuranceFlat: {
    en: 'Insurance premiums and savings interest: Basel-Stadt gives a flat amount (Pauschalbetrag) whatever you paid, CHF 8,400 for spouses and CHF 4,200 for everyone else (StG § 32 al. 1 lit. g).',
    fr: `Primes d’assurance et intérêts d’épargne${NB}: Bâle-Ville accorde un forfait (Pauschalbetrag) quel que soit le montant payé, CHF 8’400 pour les époux et CHF 4’200 pour les autres (StG § 32 al. 1 let. g).`,
    de: 'Versicherungsprämien und Sparzinsen: Basel-Stadt gewährt einen Pauschalbetrag, egal was du bezahlt hast, CHF 8’400 für Ehegatten und CHF 4’200 für alle anderen (StG § 32 al. 1 lit. g).',
    it: 'Premi assicurativi e interessi sui risparmi: Basilea Città concede un forfait (Pauschalbetrag) qualunque sia l’importo pagato, CHF 8’400 per i coniugi e CHF 4’200 per tutti gli altri (StG § 32 al. 1 lit. g).',
  },
  pensions: {
    en: 'Pensions are counted as given. AHV/IV and pension fund pensions are taxed in full, except some old pension fund pensions taxed at 80 % (guide p. 22); for a life annuity, give only its taxable share, as your insurer’s statement shows it.',
    fr: `Les rentes sont comptées telles qu’indiquées. Les rentes AVS/AI et de la prévoyance professionnelle sont imposées en entier, sauf certaines anciennes rentes imposées à 80${NB}% (guide p. 22)${NB}; pour une rente viagère, indiquez seulement sa part imposable, comme l’attestation de l’assureur la donne.`,
    de: 'Renten werden wie angegeben gezählt. AHV/IV- und Pensionskassenrenten werden voll besteuert, ausser einige alte Pensionskassenrenten, die zu 80 % besteuert werden (Wegleitung S. 22); bei einer Leibrente gib nur ihren steuerbaren Anteil an, wie ihn die Bescheinigung deiner Versicherung zeigt.',
    it: 'Le rendite sono contate come indicate. Le rendite AVS/AI e della cassa pensione sono imposte per intero, salvo alcune vecchie rendite della cassa pensione imposte all’80 % (istruzioni p. 22); per una rendita vitalizia, indica solo la sua quota imponibile, come risulta dall’attestazione del tuo assicuratore.',
  },
  daysCapped: {
    en: 'Travel and lunch away from home count at most 220 working days a year (guide p. 31; form B).',
    fr: `Les trajets et les repas pris à l’extérieur comptent au plus 220 jours de travail par an (guide p. 31${NB}; formulaire B).`,
    de: 'Arbeitsweg und auswärtiges Mittagessen zählen höchstens an 220 Arbeitstagen pro Jahr (Wegleitung S. 31; Formular B).',
    it: 'Il tragitto e i pranzi fuori casa contano al massimo per 220 giorni lavorativi all’anno (istruzioni p. 31; modulo B).',
  },
  canteen: {
    en: 'Lunch with a canteen or meal vouchers counts CHF 7.50 a day; there is no deduction at all when a canteen meal costs you CHF 10 or less (guide p. 31).',
    fr: `Les repas avec cantine ou bons comptent CHF 7.50 par jour${NB}; aucune déduction si un repas de cantine vous coûte CHF 10 ou moins (guide p. 31).`,
    de: 'Ein Mittagessen mit Kantine oder Lunch-Checks zählt CHF 7.50 pro Tag; es gibt gar keinen Abzug, wenn dich ein Kantinenessen CHF 10 oder weniger kostet (Wegleitung S. 31).',
    it: 'Un pranzo con mensa o buoni pasto conta CHF 7.50 al giorno; non c’è alcuna deduzione quando un pasto in mensa ti costa CHF 10 o meno (istruzioni p. 31).',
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
    en: 'Childcare (Abzug für fremdbetreute Kinder, 670) counts only up to the child’s 14th birthday (StG § 32 Abs. 1 lit. i). The costs given for a child of 14 or more at the end of the year are not counted here.',
    fr: `Les frais de garde (Abzug für fremdbetreute Kinder, 670) ne comptent que jusqu’aux 14 ans de l’enfant (StG § 32 al. 1 let. i). Les frais indiqués pour un enfant de 14 ans ou plus à la fin de l’année ne sont pas comptés ici.`,
    de: 'Der Abzug für fremdbetreute Kinder (670) zählt nur bis zum 14. Geburtstag des Kindes (StG § 32 Abs. 1 lit. i). Die Kosten, die für ein Kind angegeben wurden, das am Jahresende 14 oder älter ist, werden hier nicht gezählt.',
    it: 'La custodia dei figli (Abzug für fremdbetreute Kinder, 670) conta solo fino al 14° compleanno del figlio (StG § 32 Abs. 1 lit. i). Le spese indicate per un figlio di 14 anni o più alla fine dell’anno qui non sono contate.',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (code 561).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (code 561).`,
    de: 'Du bezahlst Unterhaltsbeiträge: Die Kinder zählen für den Elternteil, der sie erhält, und du ziehst stattdessen die Beiträge ab (Ziffer 561).',
    it: 'Versi alimenti: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (codice 561).',
  },
  sharedHalf: {
    en: 'Shared custody without child support: you have half the child deduction (code 750), as the law shares it between parents taxed apart (StG § 35 al. 1 lit. a).',
    fr: `Garde partagée sans contribution d’entretien${NB}: vous avez la moitié de la déduction pour enfant (code 750), que la loi partage entre parents imposés séparément (StG § 35 al. 1 let. a).`,
    de: 'Geteilte Obhut ohne Unterhaltsbeiträge: Du hast den halben Kinderabzug (Ziffer 750), weil ihn das Gesetz zwischen getrennt besteuerten Eltern teilt (StG § 35 al. 1 lit. a).',
    it: 'Custodia condivisa senza alimenti: hai la metà della deduzione per i figli (codice 750), perché la legge la divide tra genitori tassati separatamente (StG § 35 al. 1 lit. a).',
  },
  securitiesMean: {
    en: 'Accounts and securities: their tax value is the mean of their market value and their income times the capitalisation factor, because that mean is lower than the market value (form W, lines 11 to 16).',
    fr: `Avoirs et titres${NB}: leur valeur fiscale est la moyenne de leur valeur vénale et de leur rendement multiplié par le facteur de capitalisation, car cette moyenne est inférieure à la valeur vénale (formulaire W, lignes 11 à 16).`,
    de: 'Konten und Wertschriften: Der Steuerwert ist der Mittelwert aus dem Verkehrswert und dem Ertrag mal den Kapitalisierungsfaktor, weil dieser Mittelwert tiefer ist als der Verkehrswert (Formular W, Zeilen 11 bis 16).',
    it: 'Conti e titoli: il loro valore fiscale è la media tra il loro valore venale e il loro reddito moltiplicato per il fattore di capitalizzazione, perché questa media è inferiore al valore venale (modulo W, righe da 11 a 16).',
  },
  // What is not in the calculation.
  transitDetails: {
    en: 'Travel to work not counted: give what your public transport ticket cost (an annual U-Abo TNW, monthly tickets or a GA).',
    fr: `Frais de transport non comptés${NB}: indiquez ce qu’a coûté votre abonnement de transports publics (U-Abo TNW annuel, mensuel ou AG).`,
    de: 'Arbeitsweg nicht gezählt: Gib an, was dein Abonnement für den öffentlichen Verkehr gekostet hat (ein Jahres-U-Abo TNW, Monatsabos oder ein GA).',
    it: 'Tragitto casa-lavoro non conteggiato: indica quanto è costato il tuo abbonamento dei mezzi pubblici (un U-Abo TNW annuale, abbonamenti mensili o un AG).',
  },
  drivingDetails: {
    en: 'Travel to work by car or motorbike not counted: give the kilometres one way and the days driven.',
    fr: `Trajets en voiture ou moto non comptés${NB}: indiquez les kilomètres aller et le nombre de jours.`,
    de: 'Arbeitsweg mit Auto oder Motorrad nicht gezählt: Gib die Kilometer für eine Strecke und die gefahrenen Tage an.',
    it: 'Tragitto con auto o moto non conteggiato: indica i chilometri di sola andata e i giorni percorsi.',
  },
  childcareNoChild: {
    en: 'Childcare is deductible for children under 14 who live with you (code 670): with none, it is not counted.',
    fr: `Les frais de garde sont déductibles pour les enfants de moins de 14 ans qui vivent avec vous (code 670)${NB}: sans enfant de ce genre, ils ne sont pas comptés.`,
    de: 'Kinderbetreuung ist für Kinder unter 14 abzugsfähig, die bei dir leben (Ziffer 670): ohne solche Kinder wird sie nicht gezählt.',
    it: 'La custodia dei figli è deducibile per i figli di meno di 14 anni che vivono con te (codice 670): senza tali figli non è contata.',
  },
  childcareWork: {
    en: 'Childcare is deductible only when the parents caring for the child work, train or can’t work; for a married couple, both. It is not counted here.',
    fr: `Les frais de garde ne sont déductibles que si les parents qui s’occupent de l’enfant travaillent, se forment ou sont incapables de travailler${NB}; pour un couple marié, les deux. Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuung ist nur abzugsfähig, wenn die Eltern, die das Kind betreuen, arbeiten, in Ausbildung sind oder erwerbsunfähig sind; bei einem Ehepaar beide. Sie wird hier nicht gezählt.',
    it: 'La custodia dei figli è deducibile solo quando i genitori che si occupano del figlio lavorano, sono in formazione o sono inabili al lavoro; per una coppia sposata, entrambi. Qui non è contata.',
  },
  medicalBelow: {
    en: 'Illness costs: below 5 % of the net income (Nettoeinkommen II, code 719), nothing is deductible.',
    fr: `Frais de maladie${NB}: en dessous de 5${NB}% du revenu net (Nettoeinkommen II, code 719), rien n’est déductible.`,
    de: 'Krankheitskosten: Unter 5 % des Nettoeinkommens (Nettoeinkommen II, Ziffer 719) ist nichts abzugsfähig.',
    it: 'Spese per malattia: sotto il 5 % del reddito netto (Nettoeinkommen II, codice 719) non è deducibile nulla.',
  },
  donationsMin: {
    en: 'Donations: under CHF 100 in the year, nothing is deductible.',
    fr: `Dons${NB}: en dessous de CHF 100 dans l’année, rien n’est déductible.`,
    de: 'Spenden: Unter CHF 100 im Jahr ist nichts abzugsfähig.',
    it: 'Donazioni: sotto CHF 100 nell’anno non è deducibile nulla.',
  },
  dependents: {
    en: 'Not in this calculation: the deduction for supporting a relative (Unterstützungsabzug, code 755) and disability costs (Behinderungskosten), which Taxpresso does not ask about yet.',
    fr: `Pas dans ce calcul${NB}: la déduction pour personne à charge (Unterstützungsabzug, code 755) et les frais liés au handicap (Behinderungskosten), que Taxpresso ne demande pas encore.`,
    de: 'Nicht in dieser Berechnung: der Unterstützungsabzug für eine verwandte Person (Ziffer 755) und die Behinderungskosten, nach denen Taxpresso noch nicht fragt.',
    it: 'Non compresi in questo calcolo: la deduzione per il sostentamento di un parente (Unterstützungsabzug, codice 755) e le spese per disabilità (Behinderungskosten), di cui Taxpresso non chiede ancora.',
  },
  church: {
    en: 'Not in this calculation: the church tax (Kirchensteuer). The recognised churches levy it on their members (StG § 2a), and Taxpresso doesn’t work it out yet.',
    fr: `Pas dans ce calcul${NB}: l’impôt ecclésiastique (Kirchensteuer). Les Églises reconnues le prélèvent auprès de leurs membres (StG § 2a), et Taxpresso ne le calcule pas encore.`,
    de: 'Nicht in dieser Berechnung: die Kirchensteuer. Die anerkannten Kirchen erheben sie bei ihren Mitgliedern (StG § 2a), und Taxpresso berechnet sie noch nicht.',
    it: 'Non compresa in questo calcolo: l’imposta di culto (Kirchensteuer). Le Chiese riconosciute la prelevano dai loro membri (StG § 2a), e Taxpresso non la calcola ancora.',
  },
} satisfies Record<string, Text>;
