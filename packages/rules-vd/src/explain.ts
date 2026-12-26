// Plain-words texts the engine attaches to a result (SPEC.md section 11b: second person, plain
// words, the official French term next to its gloss), so Claude can explain without stating rules
// from memory.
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
    en: 'Rounding: the guide’s worked examples take the rate to six decimals of a percent and round the base tax, the LRIPP reduction, the cantonal and the communal tax to 5 centimes, for the income tax. Taxpresso rounds the wealth tax the same way and the 5 % and 20 % shares to the franc, which the documents don’t state, so a bill can differ by a few centimes.',
    fr: `Arrondis${NB}: les exemples du guide prennent le taux à six décimales et arrondissent l’impôt de base, la réduction LRIPP, l’impôt cantonal et l’impôt communal à 5 centimes, pour l’impôt sur le revenu. Taxpresso arrondit de même l’impôt sur la fortune, et au franc les parts de 5${NB}% et 20${NB}%, ce que les documents ne précisent pas${NB}: un bordereau peut différer de quelques centimes.`,
    de: 'Rundung: Die Rechenbeispiele der Wegleitung nehmen den Satz auf sechs Dezimalen eines Prozents und runden die Grundsteuer, die LRIPP-Ermässigung, die Kantons- und die Gemeindesteuer auf 5 Rappen, für die Einkommenssteuer. Taxpresso rundet die Vermögenssteuer gleich und die Anteile von 5 % und 20 % auf den Franken, was die Dokumente nicht angeben, eine Rechnung kann also um ein paar Rappen abweichen.',
    it: 'Arrotondamenti: gli esempi di calcolo della guida prendono l’aliquota con sei decimali di un per cento e arrotondano l’imposta base, la riduzione LRIPP, l’imposta cantonale e quella comunale ai 5 centesimi, per l’imposta sul reddito. Taxpresso arrotonda allo stesso modo l’imposta sulla sostanza e al franco le quote del 5 % e del 20 %, cosa che i documenti non precisano, quindi un conteggio può differire di qualche centesimo.',
  },
  guide2026: {
    en: '2026: the 2026 guide (instructions générales) is not published yet. Taxpresso uses the 2026 table of deductions and scales, and the 2025 guide’s methods where the table gives none (240 working days a year for travel and meals, the rate to six decimals, the rounding of the modest taxpayer deduction).',
    fr: `2026${NB}: le guide 2026 (instructions générales) n’est pas encore publié. Taxpresso utilise le tableau des déductions et les barèmes 2026, et les méthodes du guide 2025 là où le tableau n’en donne pas (240 jours de travail par an pour les déplacements et les repas, le taux à six décimales, l’arrondi de la déduction pour contribuable modeste).`,
    de: '2026: Die Wegleitung 2026 (instructions générales) ist noch nicht veröffentlicht. Taxpresso verwendet die Tabelle der Abzüge und die Tarife 2026 sowie die Methoden der Wegleitung 2025, wo die Tabelle keine angibt (240 Arbeitstage pro Jahr für Fahrten und Mahlzeiten, der Satz auf sechs Dezimalen, die Rundung des Abzugs für Steuerpflichtige mit bescheidenem Einkommen).',
    it: '2026: la guida 2026 (instructions générales) non è ancora pubblicata. Taxpresso usa la tabella delle deduzioni e le scale 2026, e i metodi della guida 2025 dove la tabella non ne dà (240 giorni lavorativi all’anno per trasferte e pasti, l’aliquota con sei decimali, l’arrotondamento della deduzione per contribuenti di modeste condizioni).',
  },
  sharedChildcare: {
    en: 'Childcare with shared custody: each parent deducts what they paid up to CHF 7,500 a child (RIFam art. 4 al. 2). The regulation keeps this figure while the full limit is adjusted each year (CHF 15,200); Taxpresso uses the regulation’s figure.',
    fr: `Frais de garde en garde partagée${NB}: chaque parent déduit ce qu’il a payé, jusqu’à CHF 7’500 par enfant (RIFam art. 4 al. 2). Le règlement garde ce montant alors que la limite entière est adaptée chaque année (CHF 15’200)${NB}; Taxpresso applique le montant du règlement.`,
    de: 'Kinderbetreuung bei geteilter Obhut: Jeder Elternteil zieht ab, was er bezahlt hat, bis CHF 7,500 pro Kind (RIFam art. 4 al. 2). Die Verordnung behält diesen Betrag bei, während die volle Grenze jedes Jahr angepasst wird (CHF 15,200); Taxpresso verwendet den Betrag der Verordnung.',
    it: 'Custodia dei figli in custodia condivisa: ogni genitore deduce quanto ha pagato, fino a CHF 7,500 per figlio (RIFam art. 4 al. 2). Il regolamento mantiene questa cifra mentre il limite intero è adeguato ogni anno (CHF 15,200); Taxpresso usa la cifra del regolamento.',
  },
  partyCouple: {
    en: 'Political parties: the law and the guide give one amount a year (LI art. 37 al. 1 lit. j); Taxpresso applies it once for the couple.',
    fr: `Partis politiques${NB}: la loi et le guide donnent un seul montant par an (LI art. 37 al. 1 let. j)${NB}; Taxpresso l’applique une fois pour le couple.`,
    de: 'Politische Parteien: Gesetz und Wegleitung nennen einen Betrag pro Jahr (LI art. 37 al. 1 lit. j); Taxpresso wendet ihn einmal für das Paar an.',
    it: 'Partiti politici: la legge e la guida danno un solo importo all’anno (LI art. 37 al. 1 lit. j); Taxpresso lo applica una volta per la coppia.',
  },
  // Why the tax is not computed (unsupported).
  selfEmployed: {
    en: 'Self-employment (activité indépendante, codes 180 to 190) is not supported yet: the tax is not computed.',
    fr: `L’activité indépendante (codes 180 à 190) n’est pas encore prise en charge${NB}: l’impôt n’est pas calculé.`,
    de: 'Selbständige Erwerbstätigkeit (activité indépendante, codes 180 bis 190) wird noch nicht unterstützt: Die Steuer wird nicht berechnet.',
    it: 'L’attività indipendente (activité indépendante, codes 180 a 190) non è ancora supportata: l’imposta non è calcolata.',
  },
  catchUp2025: {
    en: 'A pillar 3a catch-up payment (rachat 3a) is possible from tax year 2026 only.',
    fr: `Un rachat dans le pilier 3a n’est possible qu’à partir de l’année fiscale 2026.`,
    de: 'Ein Einkauf in die Säule 3a (rachat 3a) ist erst ab dem Steuerjahr 2026 möglich.',
    it: 'Un riscatto nel pilastro 3a (rachat 3a) è possibile solo dall’anno fiscale 2026.',
  },
  ownHousehold: {
    en: 'Say whether you keep a household alone with your children, not living as a couple (annex 03: "Tenez-vous un ménage indépendant seul avec cet (ces) enfant(s) ?"): it decides the part of 1.3 of the quotient familial and several deductions.',
    fr: `Dites si vous tenez un ménage indépendant seul avec vos enfants, sans vivre en couple (annexe 03${NB}: «${NB}Tenez-vous un ménage indépendant seul avec cet (ces) enfant(s)${NB}?${NB}»)${NB}: cela décide la part de 1,3 du quotient familial et plusieurs déductions.`,
    de: 'Gib an, ob du allein mit deinen Kindern einen Haushalt führst, ohne als Paar zu leben (Beilage 03: "Tenez-vous un ménage indépendant seul avec cet (ces) enfant(s) ?"): Das entscheidet über den Teil von 1.3 des quotient familial und mehrere Abzüge.',
    it: 'Indica se tieni un’economia domestica indipendente da solo con i tuoi figli, senza vivere in coppia (allegato 03: "Tenez-vous un ménage indépendant seul avec cet (ces) enfant(s) ?"): questo decide la parte di 1.3 del quotient familial e diverse deduzioni.',
  },
  childSupport: {
    en: 'Shared parental authority: whether you receive or pay child support (contribution d’entretien) decides who counts the children (the part of 0.5 and the deductions per child). Answer the question on child support.',
    fr: `Autorité parentale conjointe${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants (la part de 0,5 et les déductions par enfant). Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge: Ob du Kinderalimente (contribution d’entretien) erhältst oder bezahlst, entscheidet, wer die Kinder zählt (den Teil von 0.5 und die Abzüge pro Kind). Beantworte die Frage zu den Kinderalimenten.',
    it: 'Autorità parentale congiunta: il fatto di ricevere o versare alimenti (contribution d’entretien) decide chi conta i figli (la parte di 0.5 e le deduzioni per figlio). Rispondi alla domanda sugli alimenti.',
  },
  mainUpkeep: {
    en: 'Shared custody without child support: the part of 1.3 goes to the parent who mainly bears the child’s upkeep (RIFam art. 5 al. 2). Say whether that is you.',
    fr: `Garde partagée sans contribution d’entretien${NB}: la part de 1,3 revient au parent qui assume principalement l’entretien de l’enfant (RIFam art. 5 al. 2). Dites si c’est vous.`,
    de: 'Geteilte Obhut ohne Kinderalimente: Der Teil von 1.3 geht an den Elternteil, der hauptsächlich für den Unterhalt des Kindes aufkommt (RIFam art. 5 al. 2). Gib an, ob du das bist.',
    it: 'Custodia condivisa senza alimenti: la parte di 1.3 spetta al genitore che assume principalmente il mantenimento del figlio (RIFam art. 5 al. 2). Indica se sei tu.',
  },
  marriedShared: {
    en: 'A married couple with a child in shared custody with another parent: the documents Taxpresso has don’t say how the child counts for the couple. The tax is not computed.',
    fr: `Couple marié avec un enfant en garde partagée avec un autre parent${NB}: les documents dont dispose Taxpresso ne disent pas comment l’enfant compte pour le couple. L’impôt n’est pas calculé.`,
    de: 'Ein Ehepaar mit einem Kind in geteilter Obhut mit einem anderen Elternteil: Die Unterlagen, die Taxpresso hat, sagen nicht, wie das Kind für das Ehepaar zählt. Die Steuer wird nicht berechnet.',
    it: 'Una coppia sposata con un figlio in custodia condivisa con un altro genitore: i documenti di cui Taxpresso dispone non dicono come il figlio conta per la coppia. L’imposta non è calcolata.',
  },
  rent: {
    en: 'Say the yearly net rent of your home, without charges (loyer annuel net), or zero if you pay none: it decides the housing deduction (déduction sociale pour le logement, code 660). For a home you own, its rental value takes the rent’s place.',
    fr: `Indiquez le loyer annuel net de votre logement, sans les charges, ou zéro si vous n’en payez pas${NB}: il décide la déduction sociale pour le logement (code 660). Pour un logement dont vous êtes propriétaire, sa valeur locative remplace le loyer.`,
    de: 'Gib die jährliche Nettomiete deines Zuhauses ohne Nebenkosten an (loyer annuel net), oder null, wenn du keine bezahlst: Sie entscheidet über den Wohnkostenabzug (déduction sociale pour le logement, code 660). Gehört dir dein Zuhause, tritt sein Eigenmietwert an die Stelle der Miete.',
    it: 'Indica la pigione annua netta della tua abitazione, senza spese accessorie (loyer annuel net), o zero se non ne paghi: decide la deduzione per l’alloggio (déduction sociale pour le logement, code 660). Per un’abitazione di tua proprietà, il suo valore locativo prende il posto della pigione.',
  },
  communePart: {
    en: 'Your commune has fractions (fractions de commune) that levy their own tax on top of the commune’s. Say which fraction you live in, or that you live in the rest of the commune.',
    fr: `Votre commune a des fractions de commune qui prélèvent leur propre impôt en plus de celui de la commune. Dites dans quelle fraction vous habitez, ou que vous habitez le reste de la commune.`,
    de: 'Deine Gemeinde hat Fraktionen (fractions de commune), die zusätzlich zur Gemeinde eine eigene Steuer erheben. Gib an, in welcher Fraktion du wohnst oder dass du im übrigen Teil der Gemeinde wohnst.',
    it: 'Il tuo comune ha frazioni (fractions de commune) che prelevano una propria imposta oltre a quella del comune. Indica in quale frazione abiti, o che abiti nel resto del comune.',
  },
  familyConflict: {
    en: 'Family deduction (déduction pour famille, code 725) not computed: you have children with a part of 0.5 but not the part of 1.3, and the documents differ. The law gives the deduction only to spouses and to single parents with the part of 1.3 (LI art. 42a al. 1), as the guide’s text does; the guide’s example 3 and the family regulation give CHF 1,000 per child in your situation (vd-2025-guide p. 51, RIFam art. 10, 12, 14).',
    fr: `Déduction pour famille (code 725) non calculée${NB}: vous avez des enfants avec une part de 0,5 mais pas la part de 1,3, et les documents divergent. La loi n’accorde la déduction qu’aux époux et aux familles monoparentales avec la part de 1,3 (LI art. 42a al. 1), comme le texte du guide${NB}; l’exemple 3 du guide et le règlement sur l’imposition de la famille donnent CHF 1’000 par enfant dans votre situation (guide 2025 p. 51, RIFam art. 10, 12, 14).`,
    de: 'Familienabzug (déduction pour famille, code 725) nicht berechnet: Du hast Kinder mit einem Teil von 0.5, aber nicht den Teil von 1.3, und die Dokumente widersprechen sich. Das Gesetz gewährt den Abzug nur Ehepaaren und Alleinerziehenden mit dem Teil von 1.3 (LI art. 42a al. 1), wie auch der Text der Wegleitung; Beispiel 3 der Wegleitung und die Familienverordnung geben in deiner Lage CHF 1,000 pro Kind (vd-2025-guide p. 51, RIFam art. 10, 12, 14).',
    it: 'Deduzione per famiglia (déduction pour famille, code 725) non calcolata: hai figli con una parte di 0.5 ma non la parte di 1.3, e i documenti divergono. La legge concede la deduzione solo ai coniugi e ai genitori soli con la parte di 1.3 (LI art. 42a al. 1), come il testo della guida; l’esempio 3 della guida e il regolamento sulla famiglia danno CHF 1,000 per figlio nella tua situazione (vd-2025-guide p. 51, RIFam art. 10, 12, 14).',
  },
  housingShared: {
    en: 'Housing deduction (code 660) not computed: with a child in shared custody without child support, the documents don’t say whether the rent counted is raised for the child (LI art. 39 al. 2; RIFam shares only other deductions), and with your rent it changes the deduction.',
    fr: `Déduction pour le logement (code 660) non calculée${NB}: avec un enfant en garde partagée sans contribution d’entretien, les documents ne disent pas si le loyer pris en compte est augmenté pour l’enfant (LI art. 39 al. 2${NB}; le RIFam ne partage que d’autres déductions), et avec votre loyer cela change la déduction.`,
    de: 'Wohnkostenabzug (code 660) nicht berechnet: Bei einem Kind in geteilter Obhut ohne Kinderalimente sagen die Dokumente nicht, ob die angerechnete Miete für das Kind erhöht wird (LI art. 39 al. 2; das RIFam teilt nur andere Abzüge), und mit deiner Miete ändert das den Abzug.',
    it: 'Deduzione per l’alloggio (code 660) non calcolata: con un figlio in custodia condivisa senza alimenti, i documenti non dicono se la pigione considerata è aumentata per il figlio (LI art. 39 al. 2; il RIFam ripartisce solo altre deduzioni), e con la tua pigione questo cambia la deduzione.',
  },
  housing2026: {
    en: 'Housing deduction (code 660): the most rent counted for 2026 is not published yet, and your rent is above the 2025 amount, which is used here. The law can only raise that amount (LI art. 60 al. 1 and 2), so the deduction can only grow and the tax can only come out lower.',
    fr: `Déduction pour le logement (code 660)${NB}: le loyer maximum pris en compte pour 2026 n’est pas encore publié, et votre loyer dépasse le montant 2025, utilisé ici. La loi ne peut qu’augmenter ce montant (LI art. 60 al. 1 et 2)${NB}: la déduction ne peut que croître et l’impôt que baisser.`,
    de: 'Wohnkostenabzug (code 660): Die höchste angerechnete Miete für 2026 ist noch nicht veröffentlicht, und deine Miete liegt über dem Betrag 2025, der hier verwendet wird. Das Gesetz kann diesen Betrag nur erhöhen (LI art. 60 al. 1 und 2), der Abzug kann also nur grösser und die Steuer nur tiefer werden.',
    it: 'Deduzione per l’alloggio (code 660): la pigione massima considerata per il 2026 non è ancora pubblicata, e la tua pigione supera l’importo 2025, che è usato qui. La legge può solo aumentare quell’importo (LI art. 60 al. 1 e 2), quindi la deduzione può solo crescere e l’imposta solo diminuire.',
  },
  quotientCap: {
    en: 'Rate-determining income (code 820) not computed: above the first threshold, the cap on what the children’s parts take off (LI art. 43 al. 3) needs the guide’s table for your situation, which is not published for it (shared parts, more children than the table lists, or tax year 2026).',
    fr: `Revenu déterminant pour le taux (code 820) non calculé${NB}: au-delà du premier seuil, le plafonnement de l’effet des parts pour enfants (LI art. 43 al. 3) demande le tableau du guide pour votre situation, qui n’est pas publié pour elle (parts partagées, plus d’enfants que le tableau, ou année fiscale 2026).`,
    de: 'Satzbestimmendes Einkommen (code 820) nicht berechnet: Über der ersten Schwelle braucht die Begrenzung dessen, was die Teile der Kinder abziehen (LI art. 43 al. 3), die Tabelle der Wegleitung für deine Situation, die dafür nicht veröffentlicht ist (geteilte Teile, mehr Kinder, als die Tabelle aufführt, oder Steuerjahr 2026).',
    it: 'Reddito determinante per l’aliquota (code 820) non calcolato: oltre la prima soglia, il limite a quanto le parti dei figli tolgono (LI art. 43 al. 3) richiede la tabella della guida per la tua situazione, che non è pubblicata per essa (parti condivise, più figli di quanti ne elenca la tabella, o anno fiscale 2026).',
  },
  furniture2026: {
    en: 'Household contents (objets mobiliers, code 440): the 2026 deduction is not published yet, so the 2025 one is used here. The law can only raise it (LI art. 60 al. 1 and 2), so your taxable wealth, and the tax, can only come out lower.',
    fr: `Objets mobiliers (code 440)${NB}: la déduction 2026 n’est pas encore publiée, c’est donc celle de 2025 qui est utilisée ici. La loi ne peut que l’augmenter (LI art. 60 al. 1 et 2)${NB}: votre fortune imposable, et l’impôt, ne peuvent que baisser.`,
    de: 'Hausrat (objets mobiliers, code 440): Der Abzug 2026 ist noch nicht veröffentlicht, deshalb wird hier der von 2025 verwendet. Das Gesetz kann ihn nur erhöhen (LI art. 60 al. 1 und 2), dein steuerbares Vermögen und die Steuer können also nur tiefer ausfallen.',
    it: 'Mobilia domestica (objets mobiliers, code 440): la deduzione 2026 non è ancora pubblicata, quindi qui si usa quella del 2025. La legge può solo aumentarla (LI art. 60 al. 1 e 2), quindi la tua sostanza imponibile, e l’imposta, possono solo diminuire.',
  },
  transport2026: {
    en: 'Travel to work (code 140) is left out: the 2026 flat amounts for public transport, bikes and motorbikes are in the 2026 guide, which is not published yet. This deduction will lower the tax.',
    fr: `Les frais de transport (code 140) ne sont pas comptés${NB}: les forfaits 2026 pour les transports publics, le vélo et la moto figurent dans le guide 2026, pas encore publié. Cette déduction diminuera l’impôt.`,
    de: 'Der Arbeitsweg (code 140) ist nicht mitgerechnet: Die Pauschalen 2026 für öffentliche Verkehrsmittel, Velo und Motorrad stehen in der Wegleitung 2026, die noch nicht veröffentlicht ist. Dieser Abzug wird die Steuer senken.',
    it: 'Il tragitto casa-lavoro (code 140) non è compreso: i forfait 2026 per i trasporti pubblici, la bicicletta e la moto sono nella guida 2026, non ancora pubblicata. Questa deduzione farà diminuire l’imposta.',
  },
  childcareSplit: {
    en: 'Childcare (déduction pour frais de garde, code 670): the limit is per child under 14, and what you paid for the household is more than one child’s limit, so how it splits between the children changes the deduction. Say how much you paid for each child.',
    fr: `Frais de garde (code 670)${NB}: la limite est par enfant de moins de 14 ans, et ce que vous avez payé pour le ménage dépasse la limite d’un enfant${NB}: la répartition entre les enfants change la déduction. Indiquez combien vous avez payé pour chaque enfant.`,
    de: 'Kinderbetreuung (déduction pour frais de garde, code 670): Die Grenze gilt pro Kind unter 14 Jahren, und was du für den Haushalt bezahlt hast, ist mehr als die Grenze für ein Kind, deshalb ändert die Aufteilung auf die Kinder den Abzug. Gib an, wie viel du für jedes Kind bezahlt hast.',
    it: 'Custodia dei figli (déduction pour frais de garde, code 670): il limite è per figlio sotto i 14 anni, e quanto hai pagato per l’economia domestica supera il limite di un figlio, quindi la ripartizione tra i figli cambia la deduzione. Indica quanto hai pagato per ogni figlio.',
  },
  maxima: {
    en: 'Your cantonal and communal tax may reach a legal maximum (LICom art. 8: 30 % of income, 10 per mille of wealth, or 60 % of net income for both), and the documents don’t say how the cut is computed in detail. The tax is not computed.',
    fr: `Votre impôt cantonal et communal peut atteindre un maximum légal (LICom art. 8${NB}: 30${NB}% du revenu, 10 pour mille de la fortune, ou 60${NB}% du revenu net pour les deux), et les documents ne précisent pas le calcul de la réduction. L’impôt n’est pas calculé.`,
    de: 'Deine Kantons- und Gemeindesteuer erreicht vielleicht ein gesetzliches Maximum (LICom art. 8: 30 % des Einkommens, 10 Promille des Vermögens oder 60 % des Nettoeinkommens für beide), und die Dokumente sagen nicht im Einzelnen, wie die Kürzung berechnet wird. Die Steuer wird nicht berechnet.',
    it: 'La tua imposta cantonale e comunale può raggiungere un massimo legale (LICom art. 8: 30 % del reddito, 10 per mille della sostanza, o 60 % del reddito netto per entrambe), e i documenti non dicono nel dettaglio come si calcola la riduzione. L’imposta non è calcolata.',
  },
  // What the engine assumed.
  pensions: {
    en: 'Pensions are counted as given. AVS/AI and pension fund pensions are taxed in full (LI art. 26 al. 1); for a life annuity (rente viagère), give only its taxable income share, as your insurer’s statement shows it.',
    fr: `Les rentes sont comptées telles qu’indiquées. Les rentes AVS/AI et de la prévoyance professionnelle sont imposées en entier (LI art. 26 al. 1)${NB}; pour une rente viagère, indiquez seulement sa part de rendement imposable, comme l’attestation de l’assureur la donne.`,
    de: 'Renten werden so gezählt, wie angegeben. AHV/IV- und Pensionskassenrenten werden voll besteuert (LI art. 26 al. 1); bei einer Leibrente (rente viagère) gib nur ihren steuerbaren Ertragsanteil an, wie ihn die Bescheinigung deines Versicherers zeigt.',
    it: 'Le rendite sono contate così come indicate. Le rendite AVS/AI e della cassa pensione sono tassate per intero (LI art. 26 al. 1); per una rendita vitalizia (rente viagère), indica solo la sua quota di reddito imponibile, come la mostra l’attestazione del tuo assicuratore.',
  },
  partYear: {
    en: 'Travel and lunch deductions are for a full year of 240 working days and are cut in proportion for fewer days (vd-2025-guide p. 19).',
    fr: `Les déductions pour déplacements et repas valent pour une année de 240 jours de travail et sont réduites en proportion pour moins de jours (guide 2025 p. 19).`,
    de: 'Die Abzüge für Fahrten und Mittagessen gelten für ein ganzes Jahr mit 240 Arbeitstagen und werden bei weniger Tagen anteilsmässig gekürzt (vd-2025-guide p. 19).',
    it: 'Le deduzioni per trasferte e pranzi valgono per un anno intero di 240 giorni lavorativi e sono ridotte in proporzione per meno giorni (vd-2025-guide p. 19).',
  },
  daysCapped: {
    en: 'Driving to work counts at most 240 days a year (annex 04).',
    fr: `Les trajets en voiture comptent au plus 240 jours par an (annexe 04).`,
    de: 'Die Fahrt zur Arbeit mit dem Auto zählt höchstens 240 Tage pro Jahr (Beilage 04).',
    it: 'Il tragitto casa-lavoro in automobile conta al massimo 240 giorni all’anno (allegato 04).',
  },
  actualTransport: {
    en: 'Travel to work: what you paid is more than the flat amount and is used instead; keep the proof (vd-2025-guide p. 20).',
    fr: `Frais de transport${NB}: ce que vous avez payé dépasse le forfait et le remplace${NB}; gardez les justificatifs (guide 2025 p. 20).`,
    de: 'Arbeitsweg: Was du bezahlt hast, ist mehr als die Pauschale und wird an ihrer Stelle verwendet; bewahre den Beleg auf (vd-2025-guide p. 20).',
    it: 'Tragitto casa-lavoro: quanto hai pagato supera il forfait ed è usato al suo posto; conserva il giustificativo (vd-2025-guide p. 20).',
  },
  transitCostOnly: {
    en: 'Travel to work: what you paid is counted as given. The flat amount for public transport depends on the one-way distance and may be higher; give the distance to compare (vd-2025-guide p. 19).',
    fr: `Frais de transport${NB}: ce que vous avez payé est compté tel qu’indiqué. Le forfait des transports publics dépend de la distance aller et peut être plus élevé${NB}; indiquez la distance pour comparer (guide 2025 p. 19).`,
    de: 'Arbeitsweg: Was du bezahlt hast, wird so gezählt, wie angegeben. Die Pauschale für den öffentlichen Verkehr hängt von der einfachen Strecke ab und kann höher sein; gib die Distanz an, um zu vergleichen (vd-2025-guide p. 19).',
    it: 'Tragitto casa-lavoro: quanto hai pagato è contato così come indicato. Il forfait per il trasporto pubblico dipende dalla distanza di sola andata e può essere più alto; indica la distanza per confrontare (vd-2025-guide p. 19).',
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
  under14: {
    en: 'Childcare: the children are taken as under 14, unless their age was given.',
    fr: `Frais de garde${NB}: les enfants sont comptés comme ayant moins de 14 ans, sauf si leur âge est indiqué.`,
    de: 'Kinderbetreuung: Die Kinder gelten als unter 14, ausser ihr Alter wurde angegeben.',
    it: 'Custodia dei figli: i figli sono considerati di meno di 14 anni, a meno che sia stata indicata la loro età.',
  },
  childcareAge: {
    en: 'Childcare (déduction pour frais de garde, code 670) counts only for a child under 14 (LI art. 37 al. 1 let. k). The costs given for a child of 14 or more at the end of the year are not counted here.',
    fr: `La déduction pour frais de garde (code 670) ne vaut que pour un enfant de moins de 14 ans (LI art. 37 al. 1 let. k). Les frais indiqués pour un enfant de 14 ans ou plus à la fin de l’année ne sont pas comptés ici.`,
    de: 'Die Kinderbetreuung (déduction pour frais de garde, code 670) zählt nur für ein Kind unter 14 Jahren (LI art. 37 al. 1 let. k). Die Kosten, die für ein Kind angegeben sind, das am Jahresende 14 oder älter ist, werden hier nicht gezählt.',
    it: 'La custodia dei figli (déduction pour frais de garde, code 670) conta solo per un figlio sotto i 14 anni (LI art. 37 al. 1 let. k). Le spese indicate per un figlio di 14 anni o più alla fine dell’anno qui non sono contate.',
  },
  childSupportPaid: {
    en: 'You pay child support: the children count for the parent who receives it, and you deduct the support instead (code 630).',
    fr: `Vous versez une contribution d’entretien${NB}: les enfants comptent pour le parent qui la reçoit, et vous déduisez la contribution à la place (code 630).`,
    de: 'Du bezahlst Kinderalimente: Die Kinder zählen für den Elternteil, der sie erhält, und du ziehst stattdessen die Alimente ab (code 630).',
    it: 'Versi alimenti per i figli: i figli contano per il genitore che li riceve, e tu deduci invece gli alimenti (code 630).',
  },
  sharedHalf: {
    en: 'Shared custody without child support: you have half the part of 0.5 for the child (0.25), and half its insurance, savings, modest taxpayer and family amounts (RIFam art. 5 al. 2 and art. 6).',
    fr: `Garde partagée sans contribution d’entretien${NB}: vous avez la moitié de la part de 0,5 pour l’enfant (0,25), et la moitié des montants pour enfant des déductions d’assurances et d’épargne, pour contribuable modeste et pour famille (RIFam art. 5 al. 2 et art. 6).`,
    de: 'Geteilte Obhut ohne Kinderalimente: Du hast die Hälfte des Teils von 0.5 für das Kind (0.25) und die Hälfte seiner Beträge für Versicherungen, Sparen, bescheidenes Einkommen und Familie (RIFam art. 5 al. 2 und art. 6).',
    it: 'Custodia condivisa senza alimenti: hai la metà della parte di 0.5 per il figlio (0.25) e la metà dei suoi importi per assicurazioni, risparmio, contribuenti di modeste condizioni e famiglia (RIFam art. 5 al. 2 e art. 6).',
  },
  furnitureNotGiven: {
    en: 'Household contents (objets mobiliers): not given, so taken as no more than the deduction for household contents (30 % of their fire insurance value up to CHF 60,000, CHF 120,000 for a couple, is not taxed).',
    fr: `Objets mobiliers${NB}: non indiqués, donc comptés comme ne dépassant pas la déduction (30${NB}% de la valeur d’assurance incendie jusqu’à CHF 60’000, CHF 120’000 pour un couple, ne sont pas imposés).`,
    de: 'Hausrat (objets mobiliers): nicht angegeben, deshalb angenommen, dass er den Abzug für Hausrat nicht übersteigt (30 % seines Feuerversicherungswerts bis CHF 60,000, CHF 120,000 für ein Paar, werden nicht besteuert).',
    it: 'Mobilia domestica (objets mobiliers): non indicata, quindi considerata non superiore alla deduzione per la mobilia domestica (il 30 % del suo valore di assicurazione incendio fino a CHF 60,000, CHF 120,000 per una coppia, non è tassato).',
  },
  // What is not in the calculation.
  transitDetails: {
    en: 'Travel to work not counted: give the one-way distance in km for the flat amount, or what the trip actually cost.',
    fr: `Frais de transport non comptés${NB}: indiquez la distance aller en km pour le forfait, ou ce que le trajet a réellement coûté.`,
    de: 'Arbeitsweg nicht gezählt: Gib die einfache Strecke in km für die Pauschale an, oder was die Fahrt tatsächlich gekostet hat.',
    it: 'Tragitto casa-lavoro non contato: indica la distanza di sola andata in km per il forfait, o quanto è costato effettivamente il tragitto.',
  },
  drivingDetails: {
    en: 'Travel to work by car or motorbike not counted: give the kilometres one way and the days driven.',
    fr: `Trajets en voiture ou moto non comptés${NB}: indiquez les kilomètres aller et le nombre de jours.`,
    de: 'Arbeitsweg mit Auto oder Motorrad nicht gezählt: Gib die Kilometer für eine Strecke und die gefahrenen Tage an.',
    it: 'Tragitto con auto o moto non conteggiato: indica i chilometri di sola andata e i giorni percorsi.',
  },
  savingsAbove410: {
    en: 'Interest on savings (code 480): more than the income of your accounts and securities (code 410), so only that income is counted. Add the documents of the accounts that paid it, or check the amount.',
    fr: `Intérêts de capitaux d’épargne (code 480)${NB}: plus que le rendement de vos titres et autres placements (code 410), seul ce rendement est donc compté. Ajoutez les documents des comptes qui les ont versés, ou vérifiez le montant.`,
    de: 'Sparzinsen (code 480): mehr als der Ertrag deiner Konten und Wertschriften (code 410), deshalb wird nur dieser Ertrag gezählt. Füge die Dokumente der Konten hinzu, die ihn bezahlt haben, oder prüfe den Betrag.',
    it: 'Interessi da risparmi (code 480): più del reddito dei tuoi averi e titoli (code 410), quindi è contato solo quel reddito. Aggiungi i documenti dei conti che li hanno versati, o controlla l’importo.',
  },
  childcareNoChild: {
    en: 'Childcare not counted: it is deductible for a child under 14 who lives with you (code 670), and no child you gave is one.',
    fr: `Frais de garde non comptés${NB}: ils sont déductibles pour un enfant de moins de 14 ans qui vit avec vous (code 670), et aucun des enfants indiqués ne l’est.`,
    de: 'Kinderbetreuung nicht gezählt: Sie ist für ein Kind unter 14 Jahren abziehbar, das bei dir lebt (code 670), und keines deiner angegebenen Kinder ist eines.',
    it: 'Custodia dei figli non contata: è deducibile per un figlio sotto i 14 anni che vive con te (code 670), e nessun figlio che hai indicato lo è.',
  },
  childcareWork: {
    en: 'Childcare is deductible only when the parents caring for the child work, train or can’t work; for a married couple, both. It is not counted here.',
    fr: `Les frais de garde ne sont déductibles que si les parents qui s’occupent de l’enfant travaillent, se forment ou sont incapables de travailler${NB}; pour un couple marié, les deux. Ils ne sont pas comptés ici.`,
    de: 'Kinderbetreuung ist nur abzugsfähig, wenn die Eltern, die das Kind betreuen, arbeiten, in Ausbildung sind oder erwerbsunfähig sind; bei einem Ehepaar beide. Sie wird hier nicht gezählt.',
    it: 'La custodia dei figli è deducibile solo quando i genitori che si occupano del figlio lavorano, sono in formazione o sono inabili al lavoro; per una coppia sposata, entrambi. Qui non è contata.',
  },
  medicalBelow: {
    en: 'Medical costs: below 5 % of the intermediate income (revenu intermédiaire, code 700), nothing is deductible.',
    fr: `Frais médicaux${NB}: en dessous de 5${NB}% du revenu intermédiaire (code 700), rien n’est déductible.`,
    de: 'Krankheitskosten: unter 5 % des Zwischeneinkommens (revenu intermédiaire, code 700) ist nichts abziehbar.',
    it: 'Spese mediche: sotto il 5 % del reddito intermedio (revenu intermédiaire, code 700) non è deducibile nulla.',
  },
  donationsMin: {
    en: 'Donations: under CHF 100 in the year, nothing is deductible.',
    fr: `Dons${NB}: en dessous de CHF 100 dans l’année, rien n’est déductible.`,
    de: 'Spenden: Unter CHF 100 im Jahr ist nichts abzugsfähig.',
    it: 'Donazioni: sotto CHF 100 nell’anno non è deducibile nulla.',
  },
  dependents: {
    en: 'Not in this calculation: the deduction for another person you support (déduction pour personne à charge, code 680), which Taxpresso does not ask about yet.',
    fr: `Pas dans ce calcul${NB}: la déduction pour personne à charge (code 680), que Taxpresso ne demande pas encore.`,
    de: 'Nicht in dieser Berechnung: der Abzug für eine weitere Person, die du unterstützt (déduction pour personne à charge, code 680), nach dem Taxpresso noch nicht fragt.',
    it: 'Non incluso in questo calcolo: la deduzione per un’altra persona a tuo carico (déduction pour personne à charge, code 680), che Taxpresso non chiede ancora.',
  },
} satisfies Record<string, Text>;

/** The fixed personal tax (impôt personnel fixe) of a commune: not in the calculation. */
export function personalTaxNote(commune: string, amount: string): Text {
  return {
    en: `Not in this calculation: ${commune}’s fixed personal tax (impôt personnel fixe), ${amount} a year per adult living in the commune on 1 January, less for spouses and with the commune’s exemptions (LICom art. 21).`,
    fr: `Pas dans ce calcul${NB}: l’impôt personnel fixe de ${commune}, ${amount} par an et par adulte domicilié dans la commune au 1er janvier, moins pour les époux et selon les exonérations de la commune (LICom art. 21).`,
    de: `Nicht in dieser Berechnung: die feste Personalsteuer von ${commune} (impôt personnel fixe), ${amount} pro Jahr je erwachsene Person, die am 1. Januar in der Gemeinde wohnt, weniger für Ehepaare und mit den Befreiungen der Gemeinde (LICom art. 21).`,
    it: `Non inclusa in questo calcolo: l’imposta personale fissa di ${commune} (impôt personnel fixe), ${amount} all’anno per adulto domiciliato nel comune il 1° gennaio, meno per i coniugi e con le esenzioni del comune (LICom art. 21).`,
  };
}
