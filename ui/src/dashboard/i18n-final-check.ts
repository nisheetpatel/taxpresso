// UI strings for "Final check" (SPEC.md 10.0). Second person, plain words, official French terms
// next to their gloss. Status labels follow SPEC.md section 11b. The items' own texts come worded
// from the extension (extension/src/final-check.ts), in the page's language.
import { cantonKey, type Language } from './i18n';

const NB = String.fromCharCode(0xa0);

export const messages = {
  en: {
    source: 'Source',
    sources: 'Sources',
    moreTime: 'A document won’t arrive in time? Ask the tax office (AFC) for more time to file',
    moreTimeAfter: 'instead of filing a guess.',
    colon: ': ',
    moreTimeZh:
      'A document won’t arrive in time? Ask the tax office (kantonales Steueramt) for more time to file (Fristerstreckung)',
    moreTimeBe:
      'A document won’t arrive in time? Ask the tax office (Steuerverwaltung des Kantons Bern) for more time to file (Fristverlängerung), online in TaxMe',
    moreTimeBl:
      'A document won’t arrive in time? Ask the tax office (Steuerverwaltung Basel-Landschaft) for more time to file (Fristerstreckung), online at www.steuern.bl.ch',
    moreTimeVd:
      'A document won’t arrive in time? Ask the tax office (Administration cantonale des impôts, ACI) for more time to file (demande de délai), online with e-Délai',
    moreTimeBs:
      'A document won’t arrive in time? Ask the tax office (Steuerverwaltung Basel-Stadt) for more time to file (Fristerstreckung), online in the eSteuern.BS portal',
    moreTimeZg:
      'A document won’t arrive in time? Ask the tax office (Steuerverwaltung des Kantons Zug) for more time to file (Fristerstreckung), online at www.zg.ch/tax with your Pers ID',
    moreTimeLu:
      'A document won’t arrive in time? Ask your commune’s tax office (Gemeindesteueramt) for more time to file (Fristerstreckung), online with the e-Fristerstreckung at steuern.lu.ch',
    moreTimeSg:
      'A document won’t arrive in time? Ask your commune’s tax office (Gemeindesteueramt) for more time to file (Fristverlängerung), before the deadline, online at www.steuern.sg.ch',
    moreTimeFr:
      'A document won’t arrive in time? Ask the cantonal tax office (Service cantonal des contributions, SCC) for more time to file (prolongation du délai): CHF 20 with the QR bill that comes with your return',
    moreTimeTi:
      'A document won’t arrive in time? Ask the tax office (Divisione delle contribuzioni) for more time to file (proroga), online at www.ti.ch/pf-proroga with your registry number',
    moreTimeAg:
      'A document won’t arrive in time? Ask your commune’s tax office (Gemeindesteueramt) for more time to file (Fristverlängerung), online at www.ag.ch/fristerstreckung',
    moreTimeJu:
      'A document won’t arrive in time? Ask the tax office (Service des contributions) for more time to file (prolongation de délai), online at www.jura.ch/guichet with your SwissID or with the form at the end of the guide',
    moreTimeNe:
      'A document won’t arrive in time? Ask the tax office (Service des contributions) for more time to file (prolongation de délai) before the date on your return, in the Guichet unique or at www.ne.ch/impots: filing after 30 April costs CHF 25, after 30 June CHF 40',
    moreTimeTg:
      'A document won’t arrive in time? Ask your commune’s tax office (Gemeindesteueramt) for more time to file (Fristerstreckung) before the deadline: a first request is free',
    moreTimeVs:
      'A document won’t arrive in time? Pay the tax office’s CHF 20 fee with the payment slip that comes with your return, before the return is due: that alone gives you more time to file (prolongation de délai)',
    moreTimeSo:
      'A document won’t arrive in time? Ask the cantonal tax office (Kantonales Steueramt) for more time to file (Fristerstreckung) before the deadline, in writing and with your reason: a long extension costs CHF 30',
  },
  fr: {
    source: 'Source',
    sources: 'Sources',
    moreTime: `Un document n’arrivera pas à temps${NB}? Demandez un délai à l’administration fiscale (AFC)`,
    moreTimeAfter: 'plutôt que de déclarer une estimation.',
    colon: `${NB}: `,
    moreTimeZh: `Un document n’arrivera pas à temps${NB}? Demandez un délai (Fristerstreckung) à l’administration fiscale (kantonales Steueramt)`,
    moreTimeBe: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (Fristverlängerung) à l’Intendance des impôts du canton de Berne, en ligne dans TaxMe`,
    moreTimeBl: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (Fristerstreckung) à l’administration fiscale de Bâle-Campagne (Steuerverwaltung), en ligne sur www.steuern.bl.ch`,
    moreTimeVd: `Un document n’arrivera pas à temps${NB}? Demandez un délai à l’Administration cantonale des impôts (ACI), en ligne avec e-Délai`,
    moreTimeBs: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (Fristerstreckung) à l’administration fiscale (Steuerverwaltung Basel-Stadt), en ligne dans le portail eSteuern.BS`,
    moreTimeZg: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (Fristerstreckung) à l’administration fiscale de Zoug (Steuerverwaltung), en ligne sur www.zg.ch/tax avec votre Pers ID`,
    moreTimeLu: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (Fristerstreckung) au service des impôts de votre commune (Gemeindesteueramt), en ligne avec l’e-Fristerstreckung sur steuern.lu.ch`,
    moreTimeSg: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (Fristverlängerung) au service des impôts de votre commune (Gemeindesteueramt), avant l’échéance, en ligne sur www.steuern.sg.ch`,
    moreTimeFr: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai au Service cantonal des contributions (SCC)${NB}: 20 francs avec la facture QR jointe à votre déclaration`,
    moreTimeTi: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (proroga) à la Division des contributions (Divisione delle contribuzioni), en ligne sur www.ti.ch/pf-proroga avec votre numéro de registre`,
    moreTimeAg: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (Fristverlängerung) au service des impôts de votre commune (Gemeindesteueramt), en ligne sur www.ag.ch/fristerstreckung`,
    moreTimeJu: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation de délai au Service des contributions, en ligne sur www.jura.ch/guichet avec votre SwissID ou avec le formulaire à la fin du guide`,
    moreTimeNe: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation de délai au Service des contributions avant la date indiquée sur votre déclaration, au Guichet unique ou sur www.ne.ch/impots${NB}: 25 francs pour un dépôt après le 30 avril, 40 francs après le 30 juin`,
    moreTimeTg: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (Fristerstreckung) à l’office des impôts de votre commune (Gemeindesteueramt), avant l’échéance${NB}: une première demande est gratuite`,
    moreTimeVs: `Un document n’arrivera pas à temps${NB}? Payez l’émolument de 20 francs avec le bulletin de versement joint à votre déclaration, avant l’échéance${NB}: ce paiement suffit pour obtenir une prolongation de délai`,
    moreTimeSo: `Un document n’arrivera pas à temps${NB}? Demandez une prolongation du délai (Fristerstreckung) à l’office cantonal des impôts (Kantonales Steueramt) avant l’échéance, par écrit et avec votre motif${NB}: une longue prolongation coûte 30 francs`,
  },
  de: {
    source: 'Quelle',
    sources: 'Quellen',
    moreTime:
      'Kommt ein Dokument nicht rechtzeitig? Bitte das Steueramt (AFC) um mehr Zeit für die Einreichung',
    moreTimeAfter: 'statt eine Schätzung einzureichen.',
    colon: ': ',
    moreTimeZh:
      'Kommt ein Dokument nicht rechtzeitig? Bitte das kantonale Steueramt um eine Fristerstreckung',
    moreTimeBe:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage bei der Steuerverwaltung des Kantons Bern eine Fristverlängerung, online in TaxMe',
    moreTimeBl:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage bei der Steuerverwaltung Basel-Landschaft eine Fristerstreckung, online unter www.steuern.bl.ch',
    moreTimeVd:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage bei der kantonalen Steuerverwaltung (Administration cantonale des impôts, ACI) eine Fristverlängerung (demande de délai), online mit e-Délai',
    moreTimeBs:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage bei der Steuerverwaltung Basel-Stadt eine Fristerstreckung, online im Portal eSteuern.BS',
    moreTimeZg:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage bei der Steuerverwaltung des Kantons Zug eine Fristerstreckung, online unter www.zg.ch/tax mit deiner Pers ID',
    moreTimeLu:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage beim Gemeindesteueramt eine Fristerstreckung, online mit der e-Fristerstreckung unter steuern.lu.ch',
    moreTimeSg:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage beim Gemeindesteueramt vor Ablauf der Frist eine Fristverlängerung, online unter www.steuern.sg.ch',
    moreTimeFr:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage beim kantonalen Steueramt (Service cantonal des contributions, SCC) eine Fristerstreckung (prolongation du délai): 20 Franken mit der QR-Rechnung, die deiner Steuererklärung beiliegt',
    moreTimeTi:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage bei der kantonalen Steuerverwaltung (Divisione delle contribuzioni) eine Fristerstreckung (proroga), online unter www.ti.ch/pf-proroga mit deiner Registernummer',
    moreTimeAg:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage beim Gemeindesteueramt eine Fristverlängerung, online unter www.ag.ch/fristerstreckung',
    moreTimeJu:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage bei der Steuerverwaltung (Service des contributions) eine Fristerstreckung (prolongation de délai), online unter www.jura.ch/guichet mit deiner SwissID oder mit dem Formular am Ende der Wegleitung',
    moreTimeNe:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage beim Steueramt (Service des contributions) eine Fristverlängerung (prolongation de délai), vor dem Datum auf deiner Steuererklärung, im Guichet unique oder auf www.ne.ch/impots: Reichst du nach dem 30. April ein, kostet das 25 Franken, nach dem 30. Juni 40 Franken',
    moreTimeTg:
      'Kommt ein Dokument nicht rechtzeitig? Verlang beim Gemeindesteueramt vor Ablauf der Frist eine Fristerstreckung: Ein erstes Gesuch ist gratis',
    moreTimeVs:
      'Kommt ein Dokument nicht rechtzeitig? Bezahl vor Ablauf der Frist die Gebühr von 20 Franken mit dem Einzahlungsschein, der deiner Steuererklärung beiliegt: Das genügt für mehr Zeit (prolongation de délai)',
    moreTimeSo:
      'Kommt ein Dokument nicht rechtzeitig? Beantrage beim Kantonalen Steueramt vor Ablauf der Frist eine Fristerstreckung, schriftlich und mit Begründung: Eine lange Fristerstreckung kostet 30 Franken',
  },
  it: {
    source: 'Fonte',
    sources: 'Fonti',
    moreTime:
      'Un documento non arriverà in tempo? Chiedi all’amministrazione fiscale (AFC) una proroga del termine',
    moreTimeAfter: 'invece di trasmettere una stima.',
    colon: ': ',
    moreTimeZh:
      'Un documento non arriverà in tempo? Chiedi all’amministrazione fiscale (kantonales Steueramt) una proroga del termine (Fristerstreckung)',
    moreTimeBe:
      'Un documento non arriverà in tempo? Chiedi all’amministrazione fiscale (Steuerverwaltung des Kantons Bern) una proroga del termine (Fristverlängerung), online in TaxMe',
    moreTimeBl:
      'Un documento non arriverà in tempo? Chiedi all’amministrazione fiscale (Steuerverwaltung Basel-Landschaft) una proroga del termine (Fristerstreckung), online su www.steuern.bl.ch',
    moreTimeVd:
      'Un documento non arriverà in tempo? Chiedi all’amministrazione fiscale (Administration cantonale des impôts, ACI) una proroga del termine (demande de délai), online con e-Délai',
    moreTimeBs:
      'Un documento non arriverà in tempo? Chiedi all’amministrazione fiscale (Steuerverwaltung Basel-Stadt) una proroga del termine (Fristerstreckung), online nel portale eSteuern.BS',
    moreTimeZg:
      'Un documento non arriverà in tempo? Chiedi all’amministrazione fiscale (Steuerverwaltung des Kantons Zug) una proroga del termine (Fristerstreckung), online su www.zg.ch/tax con il tuo Pers ID',
    moreTimeLu:
      'Un documento non arriverà in tempo? Chiedi all’ufficio delle imposte del tuo Comune (Gemeindesteueramt) una proroga del termine (Fristerstreckung), online con la e-Fristerstreckung su steuern.lu.ch',
    moreTimeSg:
      'Un documento non arriverà in tempo? Chiedi all’ufficio delle imposte del tuo Comune (Gemeindesteueramt) una proroga del termine (Fristverlängerung), prima della scadenza, online su www.steuern.sg.ch',
    moreTimeFr:
      'Un documento non arriverà in tempo? Chiedi all’amministrazione fiscale cantonale (Service cantonal des contributions, SCC) una proroga del termine (prolongation du délai): 20 franchi con la fattura QR allegata alla tua dichiarazione',
    moreTimeTi:
      'Un documento non arriverà in tempo? Chiedi una proroga alla Divisione delle contribuzioni, online su www.ti.ch/pf-proroga con il tuo numero di registro',
    moreTimeAg:
      'Un documento non arriverà in tempo? Chiedi all’ufficio delle imposte del tuo comune (Gemeindesteueramt) una proroga del termine (Fristverlängerung), online su www.ag.ch/fristerstreckung',
    moreTimeJu:
      'Un documento non arriverà in tempo? Chiedi una proroga (prolongation de délai) all’amministrazione fiscale (Service des contributions), online su www.jura.ch/guichet con la tua SwissID o con il modulo alla fine della guida',
    moreTimeNe:
      'Un documento non arriverà in tempo? Chiedi all’amministrazione fiscale (Service des contributions) una proroga del termine (prolongation de délai) prima della data indicata sulla tua dichiarazione, nel Guichet unique o su www.ne.ch/impots: consegnarla dopo il 30 aprile costa 25 franchi, dopo il 30 giugno 40 franchi',
    moreTimeTg:
      'Un documento non arriverà in tempo? Chiedi all’ufficio delle imposte del tuo Comune (Gemeindesteueramt) una proroga del termine (Fristerstreckung), prima della scadenza: una prima richiesta è gratuita',
    moreTimeVs:
      'Un documento non arriverà in tempo? Prima della scadenza paga la tassa di 20 franchi con la polizza di versamento allegata alla tua dichiarazione: basta questo per avere più tempo (prolongation de délai)',
    moreTimeSo:
      'Un documento non arriverà in tempo? Chiedi all’ufficio cantonale delle imposte (Kantonales Steueramt) una proroga del termine (Fristerstreckung) prima della scadenza, per scritto e con il motivo: una proroga lunga costa 30 franchi',
  },
} as const;

export type FinalCheckMessageKey = keyof (typeof messages)['en'];

/** The key of a canton's own text, else Geneva's (./i18n.ts, cantonKey). */
export const fck = (key: FinalCheckMessageKey, canton: string | undefined): FinalCheckMessageKey =>
  cantonKey(messages.en, key, canton);

export function tf(
  lang: Language,
  key: FinalCheckMessageKey,
  vars: Record<string, string | number> = {},
): string {
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}
