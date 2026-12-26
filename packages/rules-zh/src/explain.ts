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
  cantonalRate2026: {
    en: 'The cantonal multiplier (Staatssteuerfuss) for 2026: Taxpresso takes 95 %, as the cantonal parliament set it for 2026 and 2027 (zh-2026-tariff-staatssteuerfuss-2026-2027 p. 1). The canton’s 2026 source tax sheet still prints 98 % (zh-2026-source-tax-grundlagen-parameter p. 1), and no document says why. With 98 %, the cantonal tax (Staatssteuer) would be about 3 % higher.',
    fr: `Le coefficient cantonal (Staatssteuerfuss) 2026${NB}: Taxpresso retient 95${NB}%, fixé par le parlement cantonal pour 2026 et 2027 (zh-2026-tariff-staatssteuerfuss-2026-2027 p. 1). La fiche 2026 de l’impôt à la source du canton indique encore 98${NB}% (zh-2026-source-tax-grundlagen-parameter p. 1), et aucun document ne dit pourquoi. Avec 98${NB}%, l’impôt cantonal (Staatssteuer) serait plus élevé d’environ 3${NB}%.`,
    de: 'Der kantonale Steuerfuss (Staatssteuerfuss) für 2026: Taxpresso nimmt 95 %, wie ihn das Kantonsparlament für 2026 und 2027 festgesetzt hat (zh-2026-tariff-staatssteuerfuss-2026-2027 S. 1). Das Quellensteuerblatt 2026 des Kantons druckt noch 98 % (zh-2026-source-tax-grundlagen-parameter S. 1), und kein Dokument sagt warum. Mit 98 % wäre die Staatssteuer rund 3 % höher.',
    it: 'Il moltiplicatore cantonale (Staatssteuerfuss) per il 2026: Taxpresso applica il 95 %, come fissato dal parlamento cantonale per il 2026 e il 2027 (zh-2026-tariff-staatssteuerfuss-2026-2027 p. 1). La scheda 2026 del Cantone sull’imposta alla fonte riporta ancora il 98 % (zh-2026-source-tax-grundlagen-parameter p. 1) e nessun documento dice perché. Con il 98 %, l’imposta cantonale (Staatssteuer) sarebbe circa il 3 % più alta.',
  },
  childSupport: {
    en: 'Shared parental authority: whether you receive or pay child support decides who counts the children (child deduction, married tariff). Answer the question on child support.',
    fr: `Autorité parentale conjointe${NB}: recevoir ou verser une contribution d’entretien décide qui compte les enfants (déduction pour enfants, barème des personnes mariées). Répondez à la question sur la contribution d’entretien.`,
    de: 'Gemeinsame elterliche Sorge: Ob du Unterhaltsbeiträge für Kinder erhältst oder bezahlst, entscheidet, wer die Kinder zählt (Kinderabzug, Verheiratetentarif). Beantworte die Frage zum Kinderunterhalt.',
    it: 'Autorità parentale congiunta: il fatto che tu riceva o versi alimenti per i figli decide chi conta i figli (deduzione per figli, tariffa per coniugati). Rispondi alla domanda sugli alimenti per i figli.',
  },
  marriedTariff: {
    en: 'Shared custody without child support: the married tariff (Verheiratetentarif) goes to the parent who mainly supports the children from taxed income, as a rule the one who earns more (Weisung ZStB 34.1). Say whether that is you.',
    fr: `Garde partagée sans contribution d’entretien${NB}: le barème des personnes mariées (Verheiratetentarif) revient au parent qui assume l’essentiel de l’entretien avec ses revenus imposés, en règle générale celui qui gagne le plus (directive ZStB 34.1). Dites si c’est vous.`,
    de: 'Alternierende Obhut ohne Kinderunterhalt: Der Verheiratetentarif steht dem Elternteil zu, der hauptsächlich aus versteuertem Einkommen für den Unterhalt der Kinder aufkommt, in der Regel dem, der mehr verdient (Weisung ZStB 34.1). Sag, ob du das bist.',
    it: 'Custodia alternata senza alimenti per i figli: la tariffa per coniugati (Verheiratetentarif) spetta al genitore che mantiene prevalentemente i figli con il reddito tassato, di regola quello che guadagna di più (Weisung ZStB 34.1). Di’ se sei tu.',
  },
  communeVariant: {
    en: 'Your commune has parts with different multipliers (for example two school districts). Say which part you live in: the official table numbers them 1, 2 or 3 without naming them, so ask your commune’s tax office (Gemeindesteueramt) if unsure.',
    fr: `Votre commune a des parties avec des coefficients différents (par exemple deux arrondissements scolaires). Dites dans laquelle vous habitez${NB}: le tableau officiel les numérote 1, 2 ou 3 sans les nommer, demandez à l’office des impôts de la commune (Gemeindesteueramt) en cas de doute.`,
    de: 'Deine Gemeinde hat Teile mit unterschiedlichen Steuerfüssen (zum Beispiel zwei Schulgemeinden). Sag, in welchem Teil du wohnst: Die amtliche Tabelle nummeriert sie 1, 2 oder 3, ohne sie zu benennen, frag also im Zweifel das Gemeindesteueramt deiner Gemeinde.',
    it: 'Il tuo comune ha parti con moltiplicatori diversi (per esempio due circondari scolastici). Di’ in quale parte abiti: la tabella ufficiale le numera 1, 2 o 3 senza nominarle, quindi in caso di dubbio chiedi all’ufficio delle imposte del tuo comune (Gemeindesteueramt).',
  },
  parish: {
    en: 'Your commune has two parishes of your church with different church tax multipliers. Say which one (1 or 2) you belong to.',
    fr: `Votre commune compte deux paroisses de votre Église avec des coefficients d’impôt ecclésiastique différents. Dites à laquelle (1 ou 2) vous appartenez.`,
    de: 'Deine Gemeinde hat zwei Kirchgemeinden deiner Kirche mit unterschiedlichen Kirchensteuerfüssen. Sag, zu welcher (1 oder 2) du gehörst.',
    it: 'Il tuo comune ha due parrocchie della tua Chiesa con moltiplicatori dell’imposta di culto diversi. Di’ a quale (1 o 2) appartieni.',
  },
  pensions100: {
    en: 'Pensions are counted at 100 %. Some are taxed at a lower share (for example 80 % for some pension fund pensions that began before 2002, or only the income share of a life annuity): the guide explains which (Wegleitung 2025 p. 11).',
    fr: `Les rentes sont comptées à 100${NB}%. Certaines le sont à une part moindre (par exemple 80${NB}% pour certaines rentes de caisse de pension ayant commencé avant 2002, ou seulement la part de rendement d’une rente viagère)${NB}: le guide explique lesquelles (Wegleitung 2025 p. 11).`,
    de: 'Renten werden zu 100 % gezählt. Manche werden zu einem tieferen Anteil besteuert (zum Beispiel 80 % bei gewissen Renten der Pensionskasse, die vor 2002 begonnen haben, oder nur der Ertragsanteil einer Leibrente): Die Wegleitung erklärt, welche (Wegleitung 2025 S. 11).',
    it: 'Le rendite sono contate al 100 %. Alcune sono tassate per una quota inferiore (per esempio l’80 % per certe rendite della cassa pensione iniziate prima del 2002, o solo la quota di reddito di una rendita vitalizia): le istruzioni spiegano quali (Wegleitung 2025 p. 11).',
  },
  days240: {
    en: 'Driving to work: the days are limited to 240 a year, as the form does as a rule (Berufsauslagen, Ziffer 1.3).',
    fr: `Trajets en voiture${NB}: les jours sont limités à 240 par an, comme le formulaire le fait en règle générale (Berufsauslagen, chiffre 1.3).`,
    de: 'Autofahrten zur Arbeit: Die Tage sind auf 240 pro Jahr begrenzt, wie es das Formular in der Regel tut (Berufsauslagen, Ziffer 1.3).',
    it: 'Tragitti in auto per il lavoro: i giorni sono limitati a 240 all’anno, come fa di regola il modulo (Berufsauslagen, Ziffer 1.3).',
  },
  transitPrice: {
    en: 'Travel to work not counted: when public transport can be used, the deduction is the price of the pass (Abonnement). Give that price.',
    fr: `Frais de déplacement non comptés${NB}: si les transports publics sont utilisables, la déduction est le prix de l’abonnement. Indiquez ce prix.`,
    de: 'Arbeitsweg nicht gezählt: Wenn der öffentliche Verkehr benutzt werden kann, ist der Abzug der Preis des Abonnements. Gib diesen Preis an.',
    it: 'Tragitto casa-lavoro non contato: quando si possono usare i mezzi pubblici, la deduzione è il prezzo dell’abbonamento. Indica quel prezzo.',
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
    en: 'Other professional costs: your actual costs are higher than the 3 % flat amount and are used instead; they must be listed and proven in full (Verfügung 631.33, Ziff. IV).',
    fr: `Autres frais professionnels${NB}: vos frais effectifs dépassent le forfait de 3${NB}% et le remplacent${NB}; ils doivent être listés et entièrement justifiés (Verfügung 631.33, ch. IV).`,
    de: 'Übrige Berufskosten: Deine tatsächlichen Kosten sind höher als die Pauschale von 3 % und werden stattdessen verwendet; sie müssen vollständig aufgelistet und belegt werden (Verfügung 631.33, Ziff. IV).',
    it: 'Altre spese professionali: le tue spese effettive superano il forfait del 3 % e sono usate al suo posto; devono essere elencate e provate integralmente (Verfügung 631.33, Ziff. IV).',
  },
  catchUp2025: {
    en: 'A pillar 3a catch-up payment (Einkauf in die Säule 3a) is possible from tax year 2026 only, for gaps from 2025.',
    fr: `Un rachat dans le pilier 3a (Einkauf in die Säule 3a) n’est possible qu’à partir de l’année fiscale 2026, pour des lacunes dès 2025.`,
    de: 'Eine Nachzahlung in die Säule 3a (Einkauf in die Säule 3a) ist erst ab dem Steuerjahr 2026 möglich, für Lücken ab 2025.',
    it: 'Un riscatto nel pilastro 3a (Einkauf in die Säule 3a) è possibile solo dall’anno fiscale 2026, per lacune dal 2025.',
  },
  pillar3aAbove: {
    en: 'Pillar 3a: what you paid above the limit is not deductible.',
    fr: `Pilier 3a${NB}: ce que vous avez versé au-delà du plafond n’est pas déductible.`,
    de: 'Säule 3a: Was du über dem Höchstbetrag eingezahlt hast, ist nicht abzugsfähig.',
    it: 'Pilastro 3a: quanto hai versato oltre il limite non è deducibile.',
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
  childcareSplit: {
    en: 'Childcare (Abzug für fremdbetreute Kinder, 376) not computed: the limit is per child (StG § 31 Abs. 1 lit. j), and the costs you gave for the household are above one child’s limit, so how they split between your children decides the deduction. Taxpresso doesn’t compute the tax until it knows what was paid for each child.',
    fr: `Frais de garde (Abzug für fremdbetreute Kinder, 376) non calculés${NB}: la limite est par enfant (StG § 31 al. 1 let. j), et les frais indiqués pour le ménage dépassent la limite d’un enfant${NB}: leur répartition entre vos enfants décide la déduction. Taxpresso ne calcule pas l’impôt avant de savoir ce qui a été payé pour chaque enfant.`,
    de: 'Abzug für fremdbetreute Kinder (376) nicht berechnet: Die Grenze gilt pro Kind (StG § 31 Abs. 1 lit. j), und die Kosten, die du für den Haushalt angegeben hast, liegen über der Grenze für ein Kind, deshalb entscheidet ihre Aufteilung auf deine Kinder über den Abzug. Taxpresso berechnet die Steuer erst, wenn es weiss, was für jedes Kind bezahlt wurde.',
    it: 'Spese di custodia (Abzug für fremdbetreute Kinder, 376) non calcolate: il limite è per figlio (StG § 31 cpv. 1 lett. j) e le spese che hai indicato per l’economia domestica superano il limite di un figlio, quindi la loro ripartizione tra i tuoi figli decide la deduzione. Taxpresso non calcola l’imposta finché non sa quanto è stato pagato per ogni figlio.',
  },
  childcareAge: {
    en: 'Childcare (Abzug für fremdbetreute Kinder, 376) counts only up to the child’s 14th birthday (StG § 31 Abs. 1 lit. j). The costs given for a child of 14 or more at the end of the year are not counted here.',
    fr: `Les frais de garde (Abzug für fremdbetreute Kinder, 376) ne comptent que jusqu’aux 14 ans de l’enfant (StG § 31 al. 1 let. j). Les frais indiqués pour un enfant de 14 ans ou plus à la fin de l’année ne sont pas comptés ici.`,
    de: 'Der Abzug für fremdbetreute Kinder (376) zählt nur bis zum 14. Geburtstag des Kindes (StG § 31 Abs. 1 lit. j). Die Kosten, die für ein Kind angegeben sind, das am Ende des Jahres 14 oder älter ist, werden hier nicht gezählt.',
    it: 'Le spese di custodia (Abzug für fremdbetreute Kinder, 376) contano solo fino al 14° compleanno del figlio (StG § 31 cpv. 1 lett. j). Le spese indicate per un figlio di 14 anni o più alla fine dell’anno non sono contate qui.',
  },
  medicalBelow: {
    en: 'Medical costs: below 5 % of the net income (Nettoeinkommen, line 310), nothing is deductible.',
    fr: `Frais médicaux${NB}: en dessous de 5${NB}% du revenu net (Nettoeinkommen, ligne 310), rien n’est déductible.`,
    de: 'Krankheitskosten: Unter 5 % des Nettoeinkommens (Zeile 310) ist nichts abziehbar.',
    it: 'Spese di malattia: sotto il 5 % del reddito netto (Nettoeinkommen, riga 310) nulla è deducibile.',
  },
  donationsMin: {
    en: 'Donations: under CHF 100 in the year, nothing is deductible.',
    fr: `Dons${NB}: en dessous de CHF 100 dans l’année, rien n’est déductible.`,
    de: 'Spenden: Unter CHF 100 im Jahr ist nichts abzugsfähig.',
    it: 'Donazioni: sotto CHF 100 nell’anno non è deducibile nulla.',
  },
} satisfies Record<string, Text>;
