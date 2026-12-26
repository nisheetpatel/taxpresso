// Warnings about last year's declaration, in English and French. Second person, plain words.
// Placeholders are filled from rubric codes, page numbers and years only: never from the
// document's own text, so no name or number of the taxpayer can end up in a warning.
import type { PriorWarning } from './types.js';

const MESSAGES = {
  no_text: {
    en: 'This declaration has no text layer (a scan or a photo), so Taxpresso can’t read it. Use the PDF from GeTax or from your online declaration.',
    fr: 'Cette déclaration n’a pas de couche texte (un scan ou une photo), Taxpresso ne peut donc pas la lire. Utilisez le PDF de GeTax ou de votre déclaration en ligne.',
    de: 'Diese Steuererklärung hat keine Textebene (ein Scan oder ein Foto), Taxpresso kann sie deshalb nicht lesen. Verwende das PDF aus GeTax oder aus deiner Online-Steuererklärung.',
    it: 'Questa dichiarazione non ha un livello di testo (una scansione o una foto), quindi Taxpresso non può leggerla. Usa il PDF di GeTax o della tua dichiarazione online.',
  },
  no_year: {
    en: 'The tax year can’t be read from this declaration. Check that it is last year’s.',
    fr: 'L’année fiscale ne peut pas être lue dans cette déclaration. Vérifiez qu’il s’agit bien de celle de l’an dernier.',
    de: 'Das Steuerjahr kann aus dieser Steuererklärung nicht gelesen werden. Prüfe, dass es die vom letzten Jahr ist.',
    it: 'L’anno fiscale non può essere letto da questa dichiarazione. Verifica che sia quella dell’anno scorso.',
  },
  years_differ: {
    en: 'The pages of this declaration name different tax years ({years}). Check that they all belong to one declaration.',
    fr: 'Les pages de cette déclaration indiquent des années fiscales différentes ({years}). Vérifiez qu’elles appartiennent toutes à la même déclaration.',
    de: 'Die Seiten dieser Steuererklärung nennen verschiedene Steuerjahre ({years}). Prüfe, ob sie alle zu einer Steuererklärung gehören.',
    it: 'Le pagine di questa dichiarazione indicano anni fiscali diversi ({years}). Verifica che appartengano tutte alla stessa dichiarazione.',
  },
  no_summary: {
    en: 'The summary pages (récapitulation, pages 2 to 4) were not found, so last year’s totals are missing.',
    fr: 'Les pages de récapitulation (pages 2 à 4) sont introuvables, les totaux de l’an dernier manquent donc.',
    de: 'Die Seiten mit der Zusammenfassung (récapitulation, Seiten 2 bis 4) wurden nicht gefunden, die Totale des letzten Jahres fehlen deshalb.',
    it: 'Le pagine di riepilogo (récapitulation, pagine da 2 a 4) non sono state trovate, quindi mancano i totali dell’anno scorso.',
  },
  pages_missing: {
    en: 'The declaration says it has {total} pages, but this file has {pages}. Some figures may be missing.',
    fr: 'La déclaration indique {total} pages, mais ce fichier en contient {pages}. Certains montants peuvent manquer.',
    de: 'Laut Steuererklärung hat sie {total} Seiten, diese Datei hat aber {pages}. Einige Beträge können fehlen.',
    it: 'La dichiarazione indica {total} pagine, ma questo file ne ha {pages}. Alcuni importi potrebbero mancare.',
  },
  column_guess: {
    en: 'Page {page}, code {code}: Taxpresso can’t tell whether the amount is for the cantonal tax (ICC) or the federal tax (IFD). It is kept as cantonal: check it.',
    fr: 'Page {page}, code {code} : Taxpresso ne peut pas dire si le montant concerne l’impôt cantonal (ICC) ou l’impôt fédéral (IFD). Il est gardé comme cantonal : vérifiez-le.',
    de: 'Seite {page}, Code {code}: Taxpresso kann nicht erkennen, ob der Betrag für die Kantonssteuer (ICC) oder die direkte Bundessteuer (IFD) gilt. Er wird als kantonal übernommen: prüfe ihn.',
    it: 'Pagina {page}, codice {code}: Taxpresso non può stabilire se l’importo riguarda l’imposta cantonale (ICC) o l’imposta federale (IFD). Viene mantenuto come cantonale: verificalo.',
  },
  commune_unclear: {
    en: 'Page {page}: more than one commune appears, so your commune is not suggested. Taxpresso asks you instead.',
    fr: 'Page {page} : plusieurs communes apparaissent, votre commune n’est donc pas proposée. Taxpresso vous la demande.',
    de: 'Seite {page}: es kommt mehr als eine Gemeinde vor, deshalb wird deine Gemeinde nicht vorgeschlagen. Taxpresso fragt dich stattdessen.',
    it: 'Pagina {page}: compaiono più comuni, quindi il tuo comune non viene proposto. Taxpresso te lo chiede.',
  },
} as const satisfies Record<string, { en: string; fr: string; de: string; it: string }>;

export type PriorWarningCode = keyof typeof MESSAGES;

const NBSP = String.fromCharCode(0xa0);
const frenchSpacing = (s: string) =>
  s.replace(/ ([?!:;»])/g, `${NBSP}$1`).replace(/« /g, `«${NBSP}`);

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A warning stored in English (documents.json keeps one language) in the page's language: the
 * English text is matched against its template and the other one filled with the same values.
 * Unknown text comes back as it is.
 */
export function localizePriorWarning(text: string, lang: 'en' | 'fr' | 'de' | 'it'): string {
  if (lang === 'en') return text;
  for (const m of Object.values(MESSAGES)) {
    const names: string[] = [];
    const re = new RegExp(
      `^${escapeRe(m.en).replace(/\\\{(\w+)\\\}/g, (_, name: string) => {
        names.push(name);
        return '(.*?)';
      })}$`,
    );
    const hit = re.exec(text);
    if (!hit) continue;
    const params = Object.fromEntries(names.map((n, i) => [n, hit[i + 1] ?? '']));
    const words = m[lang].replace(/\{(\w+)\}/g, (_, k: string) => params[k] ?? '');
    return lang === 'fr' ? frenchSpacing(words) : words;
  }
  return text;
}

export function priorWarning(
  code: PriorWarningCode,
  params: Record<string, string | number> = {},
  page?: number,
): PriorWarning {
  const fill = (s: string) =>
    s.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? (k === 'page' ? page : '')));
  return {
    code,
    en: fill(MESSAGES[code].en),
    fr: frenchSpacing(fill(MESSAGES[code].fr)),
    de: fill(MESSAGES[code].de),
    it: fill(MESSAGES[code].it),
    ...(page !== undefined ? { page } : {}),
  };
}
