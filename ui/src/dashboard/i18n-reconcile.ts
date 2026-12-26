// UI strings for "Check before you transmit" (SPEC.md 10.4).
// Second person, plain words, official French terms next to their gloss. Status labels follow
// SPEC.md section 11b: a difference is "Fix".
import { ASSISTANT } from '../shared/distribution';
import { cantonKey, type Language } from './i18n';

const NB = String.fromCharCode(0xa0);

export const messages = {
  en: {
    title: 'Check before you transmit',
    notAvailable:
      'Taxpresso checks the PDF of Geneva declarations only, for now. Compare what you typed in your canton’s software with the values to type above. You transmit your declaration yourself.',
    notAvailableZh:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Zurich return, compare what you typed in ZHprivateTax with the values to type above. You transmit your declaration yourself.',
    notAvailableBe:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Bern return, compare what you typed in TaxMe-Online with the values to type above, and TaxMe’s summaries (Zusammenzug) with the last two sections. You transmit your declaration yourself.',
    notAvailableBl:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Basel-Landschaft return, compare what you typed in E-Tax BL with the values to type above. You transmit your declaration yourself.',
    notAvailableBs:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Basel-Stadt return, compare what you typed in BalTax Online with the values to type above. You transmit your declaration yourself.',
    notAvailableZg:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Zug return, compare what you typed in eTax.zug with the values to type above. You transmit your declaration yourself.',
    notAvailableLu:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Lucerne return, compare what you typed in eSteuern.LU with the values to type above. You transmit your declaration yourself.',
    notAvailableSg:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your St. Gallen return, compare what you typed in E-Tax SG with the values to type above. You transmit your declaration yourself.',
    notAvailableFr:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Fribourg return, compare what you typed in FriTax with the values to type above. You transmit your declaration yourself.',
    pdf1: 'Download the PDF of your declaration from GeTax or the online declaration (e-démarches).',
    pdf2: 'Add it here. Taxpresso compares each amount with what you had to type, on this computer, and keeps no name or number from it.',
    pdf3: 'Fix any difference, then press Transmettre (transmit) yourself.',
    add: 'Add the PDF of your declaration',
    addAgain: 'Add the new PDF',
    reading: 'Reading {name}…',
    pending: 'Taxpresso is reading your PDF.',
    checkedAgainst: 'Checked against “{file}”',
    printedBy: 'printed by {software}',
    olderOne: 'Only the latest PDF counts (1 earlier).',
    older: 'Only the latest PDF counts ({n} earlier).',
    summary: '{n} compared · {match} match · {fix} to fix',
    unreadable:
      'Taxpresso can’t read “{file}” as a Geneva declaration. It needs the PDF printed by GeTax or the online declaration, with its text, not a scan or a photo. Download it again from there and add it.',
    otherYear:
      '“{file}” is your {printed} declaration, not the {year} one. Add the PDF of your {year} declaration.',
    clear:
      'Everything Taxpresso compared matches. You can transmit your declaration yourself, in GeTax or the online declaration.',
    toFixLead:
      'Fix these in GeTax or the online declaration, then download the PDF again and add it here: Taxpresso checks it again.',
    notFinalOne:
      '1 compared value is not final in Taxpresso yet (Needs your OK or Estimate). Settle it first, above.',
    notFinal:
      '{n} compared values are not final in Taxpresso yet (Needs your OK or Estimate). Settle them first, above.',
    fix: 'Fix',
    differs: 'Different amount',
    pdfOnly: 'Only in your PDF',
    taxpressoOnly: 'Missing from your PDF',
    matches: 'Matches',
    inPdf: 'In your PDF',
    toType: 'To type',
    nothing: 'nothing',
    unknownCode: 'Taxpresso doesn’t fill this line: check it against your documents.',
    pdfPage: 'page {page} of the PDF',
    showMatches: 'Show the {n} matching values',
    computedTitle: 'Lines the form works out ({n})',
    computedLead:
      'Totals, carried totals and amounts worked out by a rule. Taxpresso checks that totals add up; they never count as differences.',
    addsUp: 'Adds up',
    sameAs: 'Same as on {page}',
    off: 'Doesn’t add up: the lines above give {amount}',
    offFrom: 'Not the same as on {page}: {amount}',
    shown: 'Worked out by the form',
    computed: 'Computed',
    byEyeTitle: 'Check these yourself',
    byEyeTick: 'A box to tick',
    byEyeText: 'Text: {value}',
    byEyeTextNoValue: 'Text',
    byEyeColumns: 'Taxpresso can’t tell the amounts apart on this line',
    notCompared:
      'Names, addresses and the securities list (état des titres, annexe F) are not compared: check them yourself.',
    warnings: 'Read with warnings: {list}',
    transmitTitle: 'Your turn: transmit',
    transmit1: 'Fix any difference in GeTax or the online declaration.',
    transmit2: 'Download the PDF again and add it here, until everything matches.',
    transmit3: `Press Transmettre (transmit) yourself. Neither Taxpresso nor ${ASSISTANT} ever transmits your declaration.`,
    statusNeedsOk: 'Needs your OK',
    statusEstimate: 'Estimate',
    colon: ': ',
    notAvailableVd:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Vaud return, compare what you typed in VaudTax with the values to type above. You transmit your declaration yourself.',
    notAvailableTi:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Ticino return, compare what you typed in eTax PF with the values to type above. You transmit your declaration yourself.',
    notAvailableAg:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Aargau return, compare what you typed in eTAX AARGAU with the values to type above. You transmit your declaration yourself.',
    notAvailableJu:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Jura return, compare what you typed in JuraTax with the values to type above. You transmit your declaration yourself.',
    notAvailableNe:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Neuchâtel return, compare what you typed in Clic&Tax with the values to type above. You transmit your declaration yourself.',
    notAvailableTg:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Thurgau return, compare what you typed in eFisc with the values to type above. You transmit your declaration yourself.',
    notAvailableVs:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Valais return, compare what you typed in VSTax with the values to type above. You transmit your declaration yourself.',
    notAvailableSo:
      'Taxpresso checks the PDF of Geneva declarations only, for now. For your Solothurn return, compare what you typed in eTax Solothurn with the values to type above. You transmit your declaration yourself.',
  },
  fr: {
    title: 'Vérifier avant de transmettre',
    notAvailable:
      'Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Comparez vous-même ce que vous avez saisi dans le logiciel de votre canton avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.',
    notAvailableZh: `Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration zurichoise, comparez vous-même ce que vous avez saisi dans ZHprivateTax avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.`,
    notAvailableBe: `Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration bernoise, comparez vous-même ce que vous avez saisi dans TaxMe-Online avec les valeurs à saisir ci-dessus, et les récapitulatifs de TaxMe (Zusammenzug) avec les deux dernières sections. Vous transmettez votre déclaration vous-même.`,
    notAvailableBl: `Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration de Bâle-Campagne, comparez vous-même ce que vous avez saisi dans E-Tax BL avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.`,
    notAvailableBs: `Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration bâloise, comparez vous-même ce que vous avez saisi dans BalTax Online avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.`,
    notAvailableZg: `Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration zougoise, comparez vous-même ce que vous avez saisi dans eTax.zug avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.`,
    notAvailableLu: `Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration lucernoise, comparez vous-même ce que vous avez saisi dans eSteuern.LU avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.`,
    notAvailableSg: `Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration saint-galloise, comparez vous-même ce que vous avez saisi dans E-Tax SG avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.`,
    notAvailableFr:
      'Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration fribourgeoise, comparez vous-même ce que vous avez saisi dans FriTax avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.',
    pdf1: 'Téléchargez le PDF de votre déclaration depuis GeTax ou la déclaration en ligne (e-démarches).',
    pdf2: 'Ajoutez-le ici. Taxpresso compare chaque montant avec ce que vous deviez saisir, sur cet ordinateur, et n’en garde aucun nom ni numéro.',
    pdf3: 'Corrigez chaque différence, puis appuyez vous-même sur Transmettre.',
    add: 'Ajouter le PDF de votre déclaration',
    addAgain: 'Ajouter le nouveau PDF',
    reading: 'Lecture de {name}…',
    pending: 'Taxpresso lit votre PDF.',
    checkedAgainst: `Comparé avec «${NB}{file}${NB}»`,
    printedBy: 'imprimé par {software}',
    olderOne: 'Seul le dernier PDF compte (1 plus ancien).',
    older: 'Seul le dernier PDF compte ({n} plus anciens).',
    summary: '{n} comparées · {match} identiques · {fix} à corriger',
    unreadable: `Taxpresso ne peut pas lire «${NB}{file}${NB}» comme une déclaration genevoise. Il faut le PDF imprimé par GeTax ou la déclaration en ligne, avec son texte, pas un scan ni une photo. Téléchargez-le à nouveau depuis là et ajoutez-le.`,
    otherYear: `«${NB}{file}${NB}» est votre déclaration {printed}, pas celle de {year}. Ajoutez le PDF de votre déclaration {year}.`,
    clear:
      'Tout ce que Taxpresso a comparé est identique. Vous pouvez transmettre votre déclaration vous-même, dans GeTax ou la déclaration en ligne.',
    toFixLead: `Corrigez ces valeurs dans GeTax ou la déclaration en ligne, puis téléchargez à nouveau le PDF et ajoutez-le ici${NB}: Taxpresso le vérifie à nouveau.`,
    notFinalOne:
      '1 valeur comparée n’est pas encore définitive dans Taxpresso (À confirmer ou Estimation). Réglez-la d’abord, plus haut.',
    notFinal:
      '{n} valeurs comparées ne sont pas encore définitives dans Taxpresso (À confirmer ou Estimation). Réglez-les d’abord, plus haut.',
    fix: 'À corriger',
    differs: 'Montant différent',
    pdfOnly: 'Seulement dans votre PDF',
    taxpressoOnly: 'Absent de votre PDF',
    matches: 'Identique',
    inPdf: 'Dans votre PDF',
    toType: 'À saisir',
    nothing: 'rien',
    unknownCode: `Taxpresso ne remplit pas cette ligne${NB}: vérifiez-la sur vos documents.`,
    pdfPage: 'page {page} du PDF',
    showMatches: 'Voir les {n} valeurs identiques',
    computedTitle: 'Lignes calculées par le formulaire ({n})',
    computedLead:
      'Totaux, reports et montants calculés selon une règle. Taxpresso vérifie que les totaux sont justes, sans jamais les compter comme des différences.',
    addsUp: 'Total juste',
    sameAs: 'Identique à {page}',
    off: `Ne correspond pas${NB}: les lignes au-dessus donnent {amount}`,
    offFrom: `Différent de {page}${NB}: {amount}`,
    shown: 'Calculé par le formulaire',
    computed: 'Calculé',
    byEyeTitle: 'À vérifier vous-même',
    byEyeTick: 'Une case à cocher',
    byEyeText: `Texte${NB}: {value}`,
    byEyeTextNoValue: 'Texte',
    byEyeColumns: 'Taxpresso ne distingue pas les montants de cette ligne',
    notCompared: `Les noms, les adresses et l’état des titres (annexe F) ne sont pas comparés${NB}: vérifiez-les vous-même.`,
    warnings: `Lu avec des remarques${NB}: {list}`,
    transmitTitle: `À vous${NB}: transmettre`,
    transmit1: 'Corrigez chaque différence dans GeTax ou la déclaration en ligne.',
    transmit2:
      'Téléchargez à nouveau le PDF et ajoutez-le ici, jusqu’à ce que tout soit identique.',
    transmit3: `Appuyez vous-même sur Transmettre. Ni Taxpresso ni ${ASSISTANT} ne transmettent jamais votre déclaration.`,
    statusNeedsOk: 'À confirmer',
    statusEstimate: 'Estimation',
    colon: `${NB}: `,
    notAvailableVd: `Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration vaudoise, comparez vous-même ce que vous avez saisi dans VaudTax avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.`,
    notAvailableTi:
      'Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration tessinoise, comparez vous-même ce que vous avez saisi dans eTax PF avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.',
    notAvailableAg: `Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration argovienne, comparez vous-même ce que vous avez saisi dans eTAX AARGAU avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.`,
    notAvailableJu:
      'Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration jurassienne, comparez vous-même ce que vous avez saisi dans JuraTax avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.',
    notAvailableNe:
      'Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration neuchâteloise, comparez vous-même ce que vous avez saisi dans Clic&Tax avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.',
    notAvailableTg:
      'Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration thurgovienne, comparez vous-même ce que vous avez saisi dans eFisc avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.',
    notAvailableVs:
      'Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration valaisanne, comparez vous-même ce que vous avez saisi dans VSTax avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.',
    notAvailableSo:
      'Pour l’instant, Taxpresso ne vérifie que le PDF des déclarations genevoises. Pour votre déclaration soleuroise, comparez vous-même ce que vous avez saisi dans eTax Solothurn avec les valeurs à saisir ci-dessus. Vous transmettez votre déclaration vous-même.',
  },
  de: {
    title: 'Vor dem Übermitteln prüfen',
    notAvailable:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Vergleiche selbst, was du in der Software deines Kantons eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableZh:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Zürcher Steuererklärung vergleiche selbst, was du in ZHprivateTax eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableBe:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Berner Steuererklärung vergleiche selbst, was du in TaxMe-Online eingetragen hast, mit den Werten zum Eintragen oben, und die Zusammenzüge von TaxMe mit den letzten beiden Abschnitten. Du übermittelst deine Steuererklärung selbst.',
    notAvailableBl:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Steuererklärung von Basel-Landschaft vergleiche selbst, was du in E-Tax BL eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableBs:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Basler Steuererklärung vergleiche selbst, was du in BalTax Online eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableZg:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Zuger Steuererklärung vergleiche selbst, was du in eTax.zug eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableLu:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Luzerner Steuererklärung vergleiche selbst, was du in eSteuern.LU eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableSg:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine St. Galler Steuererklärung vergleiche selbst, was du in E-Tax SG eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableFr:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Freiburger Steuererklärung vergleiche selbst, was du in FriTax eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    pdf1: 'Lade das PDF deiner Steuererklärung aus GeTax oder der Online-Steuererklärung (e-démarches) herunter.',
    pdf2: 'Füge es hier hinzu. Taxpresso vergleicht jeden Betrag mit dem, was du eintragen solltest, auf diesem Computer, und behält keinen Namen und keine Nummer daraus.',
    pdf3: 'Korrigiere jede Differenz und drück dann selbst auf Transmettre (übermitteln).',
    add: 'PDF deiner Steuererklärung hinzufügen',
    addAgain: 'Das neue PDF hinzufügen',
    reading: '{name} wird gelesen…',
    pending: 'Taxpresso liest dein PDF.',
    checkedAgainst: 'Geprüft mit «{file}»',
    printedBy: 'gedruckt von {software}',
    olderOne: 'Nur das neueste PDF zählt (1 früheres).',
    older: 'Nur das neueste PDF zählt ({n} frühere).',
    summary: '{n} verglichen · {match} stimmen · {fix} zu korrigieren',
    unreadable:
      'Taxpresso kann «{file}» nicht als Genfer Steuererklärung lesen. Es braucht das von GeTax oder der Online-Steuererklärung gedruckte PDF, mit Text, keinen Scan und kein Foto. Lade es dort nochmals herunter und füge es hinzu.',
    otherYear:
      '«{file}» ist deine Steuererklärung {printed}, nicht die von {year}. Füge das PDF deiner Steuererklärung {year} hinzu.',
    clear:
      'Alles, was Taxpresso verglichen hat, stimmt. Du kannst deine Steuererklärung selbst übermitteln, in GeTax oder der Online-Steuererklärung.',
    toFixLead:
      'Korrigiere diese in GeTax oder der Online-Steuererklärung, lade dann das PDF nochmals herunter und füge es hier hinzu: Taxpresso prüft es erneut.',
    notFinalOne:
      '1 verglichener Wert ist in Taxpresso noch nicht definitiv (Braucht dein OK oder Schätzung). Kläre ihn zuerst, oben.',
    notFinal:
      '{n} verglichene Werte sind in Taxpresso noch nicht definitiv (Braucht dein OK oder Schätzung). Kläre sie zuerst, oben.',
    fix: 'Korrigieren',
    differs: 'Anderer Betrag',
    pdfOnly: 'Nur in deinem PDF',
    taxpressoOnly: 'Fehlt in deinem PDF',
    matches: 'Stimmt',
    inPdf: 'In deinem PDF',
    toType: 'Einzutragen',
    nothing: 'nichts',
    unknownCode: 'Taxpresso füllt diese Zeile nicht aus: Prüfe sie anhand deiner Dokumente.',
    pdfPage: 'Seite {page} des PDFs',
    showMatches: 'Die {n} übereinstimmenden Werte zeigen',
    computedTitle: 'Zeilen, die das Formular ausrechnet ({n})',
    computedLead:
      'Totale, übertragene Totale und Beträge, die eine Regel ausrechnet. Taxpresso prüft, ob die Totale aufgehen; sie zählen nie als Differenzen.',
    addsUp: 'Geht auf',
    sameAs: 'Gleich wie auf {page}',
    off: 'Geht nicht auf: Die Zeilen oben ergeben {amount}',
    offFrom: 'Nicht gleich wie auf {page}: {amount}',
    shown: 'Vom Formular ausgerechnet',
    computed: 'Berechnet',
    byEyeTitle: 'Prüfe diese selbst',
    byEyeTick: 'Ein Feld zum Ankreuzen',
    byEyeText: 'Text: {value}',
    byEyeTextNoValue: 'Text',
    byEyeColumns: 'Taxpresso kann die Beträge auf dieser Zeile nicht auseinanderhalten',
    notCompared:
      'Namen, Adressen und das Wertschriftenverzeichnis (état des titres, annexe F) werden nicht verglichen: Prüfe sie selbst.',
    warnings: 'Mit Warnungen gelesen: {list}',
    transmitTitle: 'Du bist dran: übermitteln',
    transmit1: 'Korrigiere jede Differenz in GeTax oder der Online-Steuererklärung.',
    transmit2: 'Lade das PDF nochmals herunter und füge es hier hinzu, bis alles stimmt.',
    transmit3: `Drück selbst auf Transmettre (übermitteln). Weder Taxpresso noch ${ASSISTANT} übermitteln je deine Steuererklärung.`,
    statusNeedsOk: 'Braucht dein OK',
    statusEstimate: 'Schätzung',
    colon: ': ',
    notAvailableVd:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Waadtländer Steuererklärung vergleiche selbst, was du in VaudTax eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableTi:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Tessiner Steuererklärung vergleiche selbst, was du in eTax PF eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableAg:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Aargauer Steuererklärung vergleiche selbst, was du in eTAX AARGAU eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableJu:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine jurassische Steuererklärung vergleiche selbst, was du in JuraTax eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableNe:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Neuenburger Steuererklärung vergleiche selbst, was du in Clic&Tax eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableTg:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Thurgauer Steuererklärung vergleiche selbst, was du in eFisc eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableVs:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Walliser Steuererklärung vergleiche selbst, was du in VSTax eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
    notAvailableSo:
      'Taxpresso prüft vorerst nur das PDF von Genfer Steuererklärungen. Für deine Solothurner Steuererklärung vergleiche selbst, was du in eTax Solothurn eingetragen hast, mit den Werten zum Eintragen oben. Du übermittelst deine Steuererklärung selbst.',
  },
  it: {
    title: 'Controlla prima di trasmettere',
    notAvailable:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Confronta quello che hai inserito nel software del tuo Cantone con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableZh:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di Zurigo, confronta quello che hai inserito in ZHprivateTax con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableBe:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di Berna, confronta quello che hai inserito in TaxMe-Online con i valori da inserire qui sopra, e i riepiloghi di TaxMe (Zusammenzug) con le ultime due sezioni. La tua dichiarazione la trasmetti tu.',
    notAvailableBl:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di Basilea Campagna, confronta quello che hai inserito in E-Tax BL con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableBs:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di Basilea Città, confronta quello che hai inserito in BalTax Online con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableZg:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di Zugo, confronta quello che hai inserito in eTax.zug con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableLu:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di Lucerna, confronta quello che hai inserito in eSteuern.LU con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableSg:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di San Gallo, confronta quello che hai inserito in E-Tax SG con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableFr:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di Friburgo, confronta quello che hai inserito in FriTax con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    pdf1: 'Scarica il PDF della tua dichiarazione da GeTax o dalla dichiarazione online (e-démarches).',
    pdf2: 'Aggiungilo qui. Taxpresso confronta ogni importo con quello che dovevi inserire, su questo computer, e non ne conserva nessun nome e nessun numero.',
    pdf3: 'Correggi ogni differenza, poi premi tu Transmettre (trasmetti).',
    add: 'Aggiungi il PDF della tua dichiarazione',
    addAgain: 'Aggiungi il nuovo PDF',
    reading: 'Lettura di {name}…',
    pending: 'Taxpresso sta leggendo il tuo PDF.',
    checkedAgainst: 'Confrontato con “{file}”',
    printedBy: 'stampato da {software}',
    olderOne: 'Conta solo il PDF più recente (1 precedente).',
    older: 'Conta solo il PDF più recente ({n} precedenti).',
    summary: '{n} confrontati · {match} corrispondono · {fix} da correggere',
    unreadable:
      'Taxpresso non riesce a leggere “{file}” come una dichiarazione ginevrina. Gli serve il PDF stampato da GeTax o dalla dichiarazione online, con il suo testo, non una scansione né una foto. Scaricalo di nuovo da lì e aggiungilo.',
    otherYear:
      '“{file}” è la tua dichiarazione {printed}, non quella del {year}. Aggiungi il PDF della tua dichiarazione {year}.',
    clear:
      'Tutto quello che Taxpresso ha confrontato corrisponde. Puoi trasmettere tu la tua dichiarazione, in GeTax o nella dichiarazione online.',
    toFixLead:
      'Correggi questi valori in GeTax o nella dichiarazione online, poi scarica di nuovo il PDF e aggiungilo qui: Taxpresso lo ricontrolla.',
    notFinalOne:
      '1 valore confrontato non è ancora definitivo in Taxpresso (Da confermare o Stima). Sistemalo prima, qui sopra.',
    notFinal:
      '{n} valori confrontati non sono ancora definitivi in Taxpresso (Da confermare o Stima). Sistemali prima, qui sopra.',
    fix: 'Da correggere',
    differs: 'Importo diverso',
    pdfOnly: 'Solo nel tuo PDF',
    taxpressoOnly: 'Manca nel tuo PDF',
    matches: 'Corrisponde',
    inPdf: 'Nel tuo PDF',
    toType: 'Da inserire',
    nothing: 'niente',
    unknownCode: 'Taxpresso non compila questa riga: controllala sui tuoi documenti.',
    pdfPage: 'pagina {page} del PDF',
    showMatches: 'Mostra i {n} valori che corrispondono',
    computedTitle: 'Righe calcolate dal modulo ({n})',
    computedLead:
      'Totali, riporti e importi calcolati secondo una regola. Taxpresso controlla che i totali tornino: non contano mai come differenze.',
    addsUp: 'Il totale torna',
    sameAs: 'Uguale a quello di {page}',
    off: 'Non torna: le righe qui sopra danno {amount}',
    offFrom: 'Diverso da quello di {page}: {amount}',
    shown: 'Calcolato dal modulo',
    computed: 'Calcolato',
    byEyeTitle: 'Controllali tu',
    byEyeTick: 'Una casella da spuntare',
    byEyeText: 'Testo: {value}',
    byEyeTextNoValue: 'Testo',
    byEyeColumns: 'Taxpresso non riesce a distinguere gli importi su questa riga',
    notCompared:
      'Nomi, indirizzi e l’elenco dei titoli (état des titres, annexe F) non vengono confrontati: controllali tu.',
    warnings: 'Letto con avvisi: {list}',
    transmitTitle: 'Tocca a te: trasmetti',
    transmit1: 'Correggi ogni differenza in GeTax o nella dichiarazione online.',
    transmit2: 'Scarica di nuovo il PDF e aggiungilo qui, finché tutto corrisponde.',
    transmit3: `Premi tu Transmettre (trasmetti). Né Taxpresso né ${ASSISTANT} trasmettono mai la tua dichiarazione.`,
    statusNeedsOk: 'Da confermare',
    statusEstimate: 'Stima',
    colon: ': ',
    notAvailableVd:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di Vaud, confronta quello che hai inserito in VaudTax con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableTi:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione ticinese, confronta ciò che hai inserito in eTax PF con i valori da inserire qui sopra. Trasmetti tu la tua dichiarazione.',
    notAvailableAg:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione argoviese, confronta quello che hai inserito in eTAX AARGAU con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableJu:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione giurassiana, confronta quello che hai inserito in JuraTax con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableNe:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione di Neuchâtel, confronta quello che hai inserito in Clic&Tax con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableTg:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione turgoviese, confronta quello che hai inserito in eFisc con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableVs:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione vallesana, confronta quello che hai inserito in VSTax con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
    notAvailableSo:
      'Per ora Taxpresso controlla solo il PDF delle dichiarazioni ginevrine. Per la tua dichiarazione solettese, confronta quello che hai inserito in eTax Solothurn con i valori da inserire qui sopra. La tua dichiarazione la trasmetti tu.',
  },
} as const;

export type ReconcileMessageKey = keyof (typeof messages)['en'];

/** The key of a canton's own text, else the default (./i18n.ts, cantonKey). */
export const rck = (key: ReconcileMessageKey, canton: string | undefined): ReconcileMessageKey =>
  cantonKey(messages.en, key, canton);

export function tr(
  lang: Language,
  key: ReconcileMessageKey,
  vars: Record<string, string | number> = {},
): string {
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}
