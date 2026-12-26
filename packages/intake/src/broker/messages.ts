// Warnings about broker exports, in English and French. Second person, plain words; the official
// French term next to its gloss. Placeholders: {name}.
import type { BrokerWarning } from './types.js';

const MESSAGES = {
  unreadable: {
    en: 'This file looks like a {broker} export but can’t be read ({detail}). Export it again.',
    fr: 'Ce fichier ressemble à un export {broker} mais ne peut pas être lu ({detail}). Exportez-le à nouveau.',
    de: 'Diese Datei sieht wie ein Export von {broker} aus, kann aber nicht gelesen werden ({detail}). Exportiere sie erneut.',
    it: 'Questo file sembra un’esportazione di {broker} ma non può essere letto ({detail}). Esportalo di nuovo.',
  },
  no_statement: {
    en: 'This {broker} export has no statement in it.',
    fr: 'Cet export {broker} ne contient aucun relevé.',
    de: 'Dieser Export von {broker} enthält keinen Auszug.',
    it: 'Questa esportazione di {broker} non contiene alcun estratto.',
  },
  unknown_date_format: {
    en: 'The dates in this export can’t be read for sure (day or month first?). Dates are left out.',
    fr: 'Les dates de cet export ne peuvent pas être lues avec certitude (jour ou mois en premier ?). Elles sont laissées de côté.',
    de: 'Die Daten in diesem Export können nicht sicher gelesen werden (Tag oder Monat zuerst?). Die Daten werden weggelassen.',
    it: 'Le date di questa esportazione non possono essere lette con certezza (prima il giorno o il mese?). Le date vengono tralasciate.',
  },
  unknown_decimal: {
    en: 'The amounts in this export can’t be read for sure (decimal comma or point?). Check them.',
    fr: 'Les montants de cet export ne peuvent pas être lus avec certitude (virgule ou point décimal ?). Vérifiez-les.',
    de: 'Die Beträge in diesem Export können nicht sicher gelesen werden (Dezimalkomma oder Dezimalpunkt?). Prüfe sie.',
    it: 'Gli importi di questa esportazione non possono essere letti con certezza (virgola o punto decimale?). Verificali.',
  },
  bad_value: {
    en: 'Line {line}: “{value}” can’t be read, so this row is left out.',
    fr: 'Ligne {line} : « {value} » ne peut pas être lu, cette ligne est donc laissée de côté.',
    de: 'Zeile {line}: «{value}» kann nicht gelesen werden, deshalb wird diese Zeile weggelassen.',
    it: 'Riga {line}: «{value}» non può essere letto, quindi questa riga viene tralasciata.',
  },
  bad_isin: {
    en: '{name}: “{isin}” is not a valid ISIN. Check the security number.',
    fr: '{name} : « {isin} » n’est pas un ISIN valide. Vérifiez le numéro du titre.',
    de: '{name}: «{isin}» ist keine gültige ISIN. Prüfe die Valorennummer.',
    it: '{name}: «{isin}» non è un ISIN valido. Verifica il numero del titolo.',
  },
  asset_not_read: {
    en: '{name} ({kind}) is not read: Taxpresso reads shares, funds and bonds. Add it to your securities list (état des titres) yourself.',
    fr: '{name} ({kind}) n’est pas lu : Taxpresso lit les actions, les fonds et les obligations. Ajoutez-le vous-même à l’état des titres.',
    de: '{name} ({kind}) wird nicht gelesen: Taxpresso liest Aktien, Fonds und Obligationen. Füge es selbst deinem Wertschriftenverzeichnis hinzu.',
    it: '{name} ({kind}) non viene letto: Taxpresso legge azioni, fondi e obbligazioni. Aggiungilo tu stesso al tuo elenco dei titoli.',
  },
  short_position: {
    en: '{name} is a short position: not read. Add it yourself.',
    fr: '{name} est une position à découvert : elle n’est pas lue. Ajoutez-la vous-même.',
    de: '{name} ist eine Short-Position: wird nicht gelesen. Füge sie selbst hinzu.',
    it: '{name} è una posizione allo scoperto: non viene letta. Aggiungila tu stesso.',
  },
  no_chf_rate: {
    en: 'No exchange rate to CHF for {currency} in this export: CHF amounts in {currency} stay empty until the official rates are available.',
    fr: 'Aucun taux de change en CHF pour {currency} dans cet export : les montants en {currency} restent vides en CHF jusqu’à la publication des cours officiels.',
    de: 'Dieser Export enthält keinen Wechselkurs von {currency} in CHF: die CHF-Beträge für {currency} bleiben leer, bis die offiziellen Kurse verfügbar sind.',
    it: 'In questa esportazione non c’è un tasso di cambio in CHF per {currency}: gli importi in CHF per {currency} restano vuoti finché non sono disponibili i corsi ufficiali.',
  },
  cash_not_read: {
    en: 'Your cash at {broker} is not part of this list: add it with your bank accounts (comptes bancaires).',
    fr: 'Vos liquidités chez {broker} ne font pas partie de cette liste : ajoutez-les avec vos comptes bancaires.',
    de: 'Dein Bargeld bei {broker} ist nicht Teil dieser Liste: erfasse es zusammen mit deinen Bankkonten.',
    it: 'La tua liquidità presso {broker} non fa parte di questo elenco: aggiungila con i tuoi conti bancari.',
  },
  interest_not_read: {
    en: 'Interest on your cash at {broker} is not read: add it with your bank accounts (comptes bancaires).',
    fr: 'Les intérêts sur vos liquidités chez {broker} ne sont pas lus : ajoutez-les avec vos comptes bancaires.',
    de: 'Die Zinsen auf deinem Bargeld bei {broker} werden nicht gelesen: erfasse sie zusammen mit deinen Bankkonten.',
    it: 'Gli interessi sulla tua liquidità presso {broker} non vengono letti: aggiungili con i tuoi conti bancari.',
  },
  unknown_cash_type: {
    en: '{count} row(s) of type “{type}” are not read.',
    fr: '{count} ligne(s) de type « {type} » ne sont pas lues.',
    de: '{count} Zeile(n) vom Typ «{type}» werden nicht gelesen.',
    it: '{count} riga/righe di tipo «{type}» non vengono lette.',
  },
  cash_without_security: {
    en: 'Line {line}: {kind} of {amount} {currency} names no security, so it is not counted.',
    fr: 'Ligne {line} : {kind} de {amount} {currency} sans titre indiqué, donc pas compté.',
    de: 'Zeile {line}: {kind} von {amount} {currency} nennt kein Wertpapier und wird deshalb nicht gezählt.',
    it: 'Riga {line}: {kind} di {amount} {currency} non indica alcun titolo, quindi non viene conteggiato.',
  },
  corporate_actions: {
    en: '{count} corporate action(s) in this export (splits, mergers, spin-offs): check the quantities.',
    fr: '{count} opération(s) sur titres dans cet export (fractionnements, fusions, scissions) : vérifiez les quantités.',
    de: '{count} Kapitalmassnahme(n) in diesem Export (Splits, Fusionen, Abspaltungen): prüfe die Stückzahlen.',
    it: '{count} operazione/i societaria/e in questa esportazione (frazionamenti, fusioni, scissioni): verifica le quantità.',
  },
  unknown_row: {
    en: 'Line {line}: “{description}” for {name} is not read. Check whether it is income.',
    fr: 'Ligne {line} : « {description} » pour {name} n’est pas lu. Vérifiez s’il s’agit d’un revenu.',
    de: 'Zeile {line}: «{description}» für {name} wird nicht gelesen. Prüfe, ob es sich um Einkommen handelt.',
    it: 'Riga {line}: «{description}» per {name} non viene letto. Verifica se si tratta di un reddito.',
  },
  bond_interest_paid: {
    en: 'Accrued interest you paid when buying bonds is not counted.',
    fr: 'Les intérêts courus payés à l’achat d’obligations ne sont pas comptés.',
    de: 'Marchzinsen, die du beim Kauf von Obligationen bezahlt hast, werden nicht gezählt.',
    it: 'Gli interessi maturati che hai pagato all’acquisto di obbligazioni non vengono conteggiati.',
  },
  payment_in_lieu: {
    en: '{name}: the income includes {amount} {currency} paid in lieu of a dividend (securities lending). Check it with your broker.',
    fr: '{name} : le revenu comprend {amount} {currency} versés en remplacement d’un dividende (prêt de titres). Vérifiez-le auprès de votre courtier.',
    de: '{name}: die Erträge enthalten {amount} {currency}, die anstelle einer Dividende bezahlt wurden (Wertschriftenleihe). Prüfe das bei deinem Broker.',
    it: '{name}: il reddito comprende {amount} {currency} versati in sostituzione di un dividendo (prestito di titoli). Verificalo con il tuo broker.',
  },
  no_date: {
    en: 'This export has no date. Check that it shows what you held on 31 December {year}.',
    fr: 'Cet export n’est pas daté. Vérifiez qu’il montre ce que vous déteniez au 31 décembre {year}.',
    de: 'Dieser Export hat kein Datum. Prüfe, dass er zeigt, was du am 31. Dezember {year} hattest.',
    it: 'Questa esportazione non ha data. Verifica che mostri ciò che detenevi al 31 dicembre {year}.',
  },
  positions_not_year_end: {
    en: 'The positions are on {date}, not on 31 December {year}, so they are not used. Export them again for 31 December.',
    fr: 'Les positions sont au {date}, pas au 31 décembre {year}, elles ne sont donc pas utilisées. Exportez-les à nouveau au 31 décembre.',
    de: 'Die Positionen sind per {date}, nicht per 31. Dezember {year}, und werden deshalb nicht verwendet. Exportiere sie noch einmal per 31. Dezember.',
    it: 'Le posizioni sono al {date}, non al 31 dicembre {year}, quindi non vengono utilizzate. Esportale di nuovo al 31 dicembre.',
  },
  wrong_year: {
    en: 'This export covers {from} to {to}, not {year}, so it is not used.',
    fr: 'Cet export couvre la période du {from} au {to}, pas {year}, il n’est donc pas utilisé.',
    de: 'Dieser Export umfasst {from} bis {to}, nicht {year}, und wird deshalb nicht verwendet.',
    it: 'Questa esportazione copre il periodo da {from} a {to}, non il {year}, quindi non viene utilizzata.',
  },
  partial_year: {
    en: 'This export covers {from} to {to} only: income outside these dates is missing.',
    fr: 'Cet export couvre seulement la période du {from} au {to} : les revenus hors de ces dates manquent.',
    de: 'Dieser Export umfasst nur {from} bis {to}: Erträge ausserhalb dieser Daten fehlen.',
    it: 'Questa esportazione copre solo il periodo da {from} a {to}: mancano i redditi al di fuori di queste date.',
  },
  outside_year: {
    en: '{count} income or tax row(s) dated outside {year} are not counted.',
    fr: '{count} ligne(s) de revenu ou d’impôt datées hors de {year} ne sont pas comptées.',
    de: '{count} Ertrags- oder Steuerzeile(n) mit einem Datum ausserhalb von {year} werden nicht gezählt.',
    it: '{count} riga/righe di reddito o d’imposta con data al di fuori del {year} non vengono conteggiate.',
  },
  replaced: {
    en: 'Replaced by the newer export {file}.',
    fr: 'Remplacé par l’export plus récent {file}.',
    de: 'Ersetzt durch den neueren Export {file}.',
    it: 'Sostituito dall’esportazione più recente {file}.',
  },
  replaced_account: {
    en: 'Account {account}: replaced by the newer export {file}.',
    fr: 'Compte {account} : remplacé par l’export plus récent {file}.',
    de: 'Konto {account}: ersetzt durch den neueren Export {file}.',
    it: 'Conto {account}: sostituito dall’esportazione più recente {file}.',
  },
  withholding_country_unknown: {
    en: '{name}: Taxpresso can’t tell whether the tax withheld is Swiss (impôt anticipé) or foreign, so it is not counted.',
    fr: '{name} : Taxpresso ne peut pas dire si l’impôt retenu est suisse (impôt anticipé) ou étranger, il n’est donc pas compté.',
    de: '{name}: Taxpresso kann nicht erkennen, ob die abgezogene Steuer schweizerisch (Verrechnungssteuer) oder ausländisch ist, sie wird deshalb nicht gezählt.',
    it: '{name}: Taxpresso non può stabilire se l’imposta trattenuta è svizzera (imposta preventiva) o estera, quindi non viene conteggiata.',
  },
  empty: {
    en: 'This export has no positions and no income.',
    fr: 'Cet export ne contient ni positions ni revenus.',
    de: 'Dieser Export enthält weder Positionen noch Erträge.',
    it: 'Questa esportazione non contiene né posizioni né redditi.',
  },
} as const satisfies Record<string, { en: string; fr: string; de: string; it: string }>;

export type WarningCode = keyof typeof MESSAGES;

const NBSP = String.fromCharCode(0xa0);
const frenchSpacing = (s: string) =>
  s.replace(/ ([?!:;»])/g, `${NBSP}$1`).replace(/« /g, `«${NBSP}`);

/** 2026-12-31 -> 31.12.2026, as dates are written in Switzerland. */
export function swissDate(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : isoDate;
}

export function warning(
  code: WarningCode,
  params: Record<string, string | number> = {},
  line?: number,
): BrokerWarning {
  const fill = (s: string) =>
    s.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? (k === 'line' ? line : '')));
  return {
    code,
    en: fill(MESSAGES[code].en),
    fr: frenchSpacing(fill(MESSAGES[code].fr)),
    de: fill(MESSAGES[code].de),
    it: fill(MESSAGES[code].it),
    ...(line !== undefined ? { line } : {}),
  };
}
