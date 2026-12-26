// A year of arrival from abroad or of departure abroad, in Geneva and in every canton whose rules
// compute one (rules-ch, PartYearLaw; elsewhere no tax is computed, ./moved.ts): what the extension
// says about it beside the engine. Simple first (docs/design/simple.md): no card and no field of its
// own. The day is an answer (the questions arrival_date and departure_date); the fact is a sentence
// in "About you" (journey.ts); the assistant's guidance sits in the next step (partYearHint) and in
// compute_tax's result (partYearGuide).
import { dayText } from '@taxpresso/questionnaire';
import type { PartYearRates, Text } from '@taxpresso/rules-ch';
import type { CantonEntry } from './cantons.js';
import { movedKind, type MovedKind } from './moved.js';
import { sourceTaxOf } from './source-tax.js';
import { leavingText } from './source-tax-law.js';
import { sourceTaxLawOf } from './source-tax-rules.js';
import type { Workspace } from './workspace.js';

type Lang = 'en' | 'fr' | 'de' | 'it';
const LANGS: readonly Lang[] = ['en', 'fr', 'de', 'it'];

/** The household's year of arrival or departure, as the answers give it. */
export interface PartYearAnswers {
  kind: MovedKind;
  /** Each person's day, when answered: the same for a couple, or not supported. */
  days: string[];
  couple: boolean;
}

/** Undefined for a full year, and in a canton whose rules don't compute part of one. */
export function partYearAnswers(ws: Workspace): PartYearAnswers | undefined {
  const canton = ws.canton().canton;
  if (!canton || (canton.code !== 'GE' && !canton.rules.partYear)) return undefined;
  const snap = ws.snapshot();
  const kind = movedKind(snap.answers.get('profile.moved|household'));
  if (!kind) return undefined;
  const key = kind === 'arrival' ? 'profile.arrival_date' : 'profile.departure_date';
  const people = snap.people.filter((p) => p === 'p1' || p === 'p2');
  const days = people
    .map((p) => snap.answers.get(`${key}|${p}`))
    .filter((d): d is string => typeof d === 'string');
  return { kind, days, couple: people.length > 1 };
}

/**
 * A fact of "About you" about the year of arrival or departure, in every language: one short
 * sentence, why in a few more words (behind "Why?" on the dashboard), and its source.
 */
export interface PartYearFact {
  id: 'part_year';
  text: Required<Text>;
  why?: Required<Text>;
  source: string;
}

const NB = ' ';

/** CHF 1’234, whole francs, the Swiss way. */
const francs = (centimes: number) =>
  `CHF${NB}${String(Math.round(Math.abs(centimes) / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '’')}`;

const inEach = (f: (lang: Lang) => string) =>
  Object.fromEntries(LANGS.map((l) => [l, f(l)])) as Required<Text>;

/** What a result says of the part year, and what stops it: the same in every canton. */
interface PartYearResult {
  unsupported?: readonly Text[];
  partYear?: PartYearRates;
}

/** The income for the rate, once the engine has it, in brackets: "(CHF 70’590 for the rate, term)". */
function rateText(rate: number | undefined, term: string, lang: Lang): string {
  if (rate === undefined) return '';
  return {
    en: ` (${francs(rate)} for the rate, ${term})`,
    fr: ` (${francs(rate)} pour le taux, ${term})`,
    de: ` (${francs(rate)} für den Satz, ${term})`,
    it: ` (${francs(rate)} per l’aliquota, ${term})`,
  }[lang];
}

/** The reasons that are about this year, in the engine's words (the pension capital's are apart). */
function stoppedBy(r: PartYearResult | null, kind: MovedKind, source: string): PartYearFact[] {
  const year =
    kind === 'arrival'
      ? /arrived|part of a year/i
      : /left Switzerland|the day you left|part of a year/i;
  return (r?.unsupported ?? [])
    .filter((u) => year.test(u.en) && !/pension capital/i.test(u.en))
    .map((u) => ({
      id: 'part_year' as const,
      text: { en: u.en, fr: u.fr, de: u.de ?? u.en, it: u.it ?? u.en },
      source,
    }));
}

/**
 * "About you" in a canton read through the shared rules (PartYearLaw): the day, and how the canton
 * taxes the period, with its name and the documents that say it.
 */
function cantonFacts(
  a: PartYearAnswers,
  r: PartYearResult | null,
  law: NonNullable<CantonEntry['rules']['partYear']>,
): PartYearFact[] {
  const arrival = a.kind === 'arrival';
  const source = `${arrival ? law.sources.arrival : law.sources.departure}; ${law.sources.income}; ch-na-law-lifd art. 40 al. 3 (p. 33)`;
  const day = a.days[0]!;
  const both = a.couple && a.days.length > 1;
  const within = (l: Lang) => law.name[l].charAt(0).toLowerCase() + law.name[l].slice(1);
  const text = (lang: Lang): string => {
    const d = dayText(day, lang);
    const c = within(lang);
    return arrival
      ? {
          en: `${both ? 'You both arrived' : 'You arrived'} on ${d}: ${c} taxes your income from that day.`,
          fr: `${both ? 'Vous êtes arrivés tous les deux' : 'Vous êtes arrivé'} le ${d}${NB}: ${c} impose votre revenu dès cette date.`,
          de: `${both ? 'Ihr seid beide' : 'Du bist'} am ${d} zugezogen: ${c} besteuert dein Einkommen ab diesem Tag.`,
          it: `${both ? 'Siete arrivati entrambi' : 'Sei arrivato'} il ${d}: ${c} tassa il tuo reddito da quel giorno.`,
        }[lang]
      : {
          en: `${both ? 'You both leave' : 'You leave'} Switzerland on ${d}: ${c} taxes your income up to that day.`,
          fr: `${both ? 'Vous quittez tous les deux' : 'Vous quittez'} la Suisse le ${d}${NB}: ${c} impose votre revenu jusqu’à cette date.`,
          de: `${both ? 'Ihr verlasst beide' : 'Du verlässt'} die Schweiz am ${d}: ${c} besteuert dein Einkommen bis zu diesem Tag.`,
          it: `${both ? 'Lasciate entrambi' : 'Lasci'} la Svizzera il ${d}: ${c} tassa il tuo reddito fino a quel giorno.`,
        }[lang];
  };
  const why = (lang: Lang): string => {
    const rate = rateText(r?.partYear?.icc?.rateTotal.amount, law.rateTerm, lang);
    return {
      en: `Your income is taxed at the rate of a full year’s income${rate}, and your wealth as it is on ${arrival ? '31 December' : 'that day'}, for the days you were here.`,
      fr: `Votre revenu est imposé au taux d’un revenu annuel${rate}, et votre fortune telle qu’elle est ${arrival ? 'au 31 décembre' : 'ce jour-là'}, pour les jours passés ici.`,
      de: `Dein Einkommen wird zum Satz eines ganzen Jahreseinkommens besteuert${rate}, dein Vermögen nach dem Stand ${arrival ? 'am 31. Dezember' : 'an diesem Tag'}, für die Tage hier.`,
      it: `Il tuo reddito è tassato all’aliquota di un reddito annuo${rate}, la tua sostanza secondo il suo stato ${arrival ? 'al 31 dicembre' : 'a quel giorno'}, per i giorni passati qui.`,
    }[lang];
  };
  return [
    { id: 'part_year', text: inEach(text), why: inEach(why), source },
    ...stoppedBy(r, a.kind, source),
  ];
}

/**
 * Taxed at source and leaving Switzerland, outside Geneva: the ordinary assessment can only be asked
 * for until the notice of departure is given (LIFD art. 89a al. 3), not until 31 March.
 */
function leavingAtSource(ws: Workspace, a: PartYearAnswers): PartYearFact[] {
  const law = sourceTaxLawOf(ws);
  if (a.kind !== 'departure' || !law || !sourceTaxOf(ws)?.any) return [];
  const { text, why, source } = leavingText(law);
  return [{ id: 'part_year', text, why, source }];
}

/**
 * "About you" for a year of arrival or departure: the day, and that the canton taxes the income of
 * the period at the rate of a full year's income (with that rate's income once the engine has it);
 * or, when Taxpresso can't prepare it, the engine's reason. Nothing otherwise, or before the day.
 */
export function partYearFacts(ws: Workspace): PartYearFact[] {
  const a = partYearAnswers(ws);
  if (!a || !a.days.length) return [];
  const r = ws.estimate().result as PartYearResult | null;
  const law = ws.canton().canton?.rules.partYear;
  if (law) return [...cantonFacts(a, r, law), ...leavingAtSource(ws, a)];
  const arrival = a.kind === 'arrival';
  const source = arrival
    ? 'ge-2025-guide-declaration-pp p. 53; ge-na-law-lipp art. 62 al. 3; ch-na-law-lifd art. 40 al. 3 (p. 33)'
    : 'ge-2025-guide-declaration-pp p. 54; ge-na-law-lipp art. 62 al. 3 and 64 al. 1; ch-na-law-lifd art. 40 al. 3 (p. 33)';
  // Not prepared (fail closed): the engine's own reasons about this year, in its words, after the
  // fact itself (the pension capital's are its own: ./journey.ts says them with the capital).
  const stopped = stoppedBy(r, a.kind, source);
  const day = a.days[0]!;
  const left = !arrival && ws.today() > day;
  const both = a.couple && a.days.length > 1;
  const rate = r?.partYear?.icc?.rateTotal.amount;
  // The day first, in one sentence; how Geneva taxes the period behind "Why?". Leaving, the
  // sentence is what to do: the tax office's departure form, at least 15 days before.
  const text = (lang: Lang): string => {
    const d = dayText(day, lang);
    if (arrival) {
      return {
        en: `${both ? 'You both arrived' : 'You arrived'} on ${d}: Geneva taxes your income from that day.`,
        fr: `${both ? 'Vous êtes arrivés tous les deux' : 'Vous êtes arrivé'} le ${d}${NB}: Genève impose votre revenu dès cette date.`,
        de: `${both ? 'Ihr seid beide' : 'Du bist'} am ${d} zugezogen: Genf besteuert dein Einkommen ab diesem Tag.`,
        it: `${both ? 'Siete arrivati entrambi' : 'Sei arrivato'} il ${d}: Ginevra tassa il tuo reddito da quel giorno.`,
      }[lang];
    }
    // Once the day has passed: what was asked for, and what to do if it wasn't done.
    if (left) {
      return {
        en: `${both ? 'You both left' : 'You left'} Switzerland on ${d}. The tax office asks for the departure form (questionnaire de départ) and the ${ws.taxYear} return at least 15 days before leaving: if it doesn’t have them yet, contact it now.`,
        fr: `${both ? 'Vous avez tous les deux quitté' : 'Vous avez quitté'} la Suisse le ${d}. L’administration fiscale demande le questionnaire de départ et la déclaration ${ws.taxYear} au moins 15 jours avant le départ${NB}: si elle ne les a pas encore, contactez-la maintenant.`,
        de: `${both ? 'Ihr habt beide' : 'Du hast'} die Schweiz am ${d} verlassen. Die Steuerverwaltung verlangt das Wegzugsformular (questionnaire de départ) und die Steuererklärung ${ws.taxYear} mindestens 15 Tage vor dem Wegzug: Falls sie sie noch nicht hat, ${both ? 'meldet euch' : 'melde dich'} jetzt bei ihr.`,
        it: `${both ? 'Avete lasciato entrambi' : 'Hai lasciato'} la Svizzera il ${d}. L’amministrazione fiscale chiede il questionario di partenza (questionnaire de départ) e la dichiarazione ${ws.taxYear} almeno 15 giorni prima della partenza: se non li ha ancora, ${both ? 'contattatela' : 'contattala'} adesso.`,
      }[lang];
    }
    return {
      en: `${both ? 'You both leave' : 'You leave'} Switzerland on ${d}: go to the tax office at least 15 days before, with its departure form (questionnaire de départ) and the ${ws.taxYear} return, filled in up to that day.`,
      fr: `${both ? 'Vous quittez tous les deux' : 'Vous quittez'} la Suisse le ${d}${NB}: présentez-vous à l’administration fiscale au moins 15 jours avant, avec son questionnaire de départ et la déclaration ${ws.taxYear}, remplie jusqu’à ce jour.`,
      de: `${both ? 'Ihr verlasst beide' : 'Du verlässt'} die Schweiz am ${d}: ${both ? 'Geht' : 'Geh'} mindestens 15 Tage vorher zur Steuerverwaltung, mit dem Wegzugsformular (questionnaire de départ) und der Steuererklärung ${ws.taxYear}, ausgefüllt bis zu diesem Tag.`,
      it: `${both ? 'Lasciate entrambi' : 'Lasci'} la Svizzera il ${d}: ${both ? 'presentatevi' : 'presentati'} all’amministrazione fiscale almeno 15 giorni prima, con il suo questionario di partenza (questionnaire de départ) e la dichiarazione ${ws.taxYear}, compilata fino a quel giorno.`,
    }[lang];
  };
  const why = (lang: Lang): string => {
    const rt = rateText(rate, 'revenu net pour le taux', lang);
    if (arrival) {
      return {
        en: `Your income is taxed at the rate of a full year’s income${rt}, and your wealth as it is on 31 December.`,
        fr: `Votre revenu est imposé au taux d’un revenu annuel${rt}, et votre fortune telle qu’elle est au 31 décembre.`,
        de: `Dein Einkommen wird zum Satz eines ganzen Jahreseinkommens besteuert${rt}, dein Vermögen nach dem Stand am 31. Dezember.`,
        it: `Il tuo reddito è tassato all’aliquota di un reddito annuo${rt}, la tua sostanza secondo il suo stato al 31 dicembre.`,
      }[lang];
    }
    return {
      en: `Geneva taxes your income from 1 January to that day, at the rate of a full year’s income${rt}, and your wealth as it is on that day.`,
      fr: `Genève impose votre revenu du 1er janvier à cette date, au taux d’un revenu annuel${rt}, et votre fortune telle qu’elle est ce jour-là.`,
      de: `Genf besteuert dein Einkommen vom 1. Januar bis zu diesem Tag, zum Satz eines ganzen Jahreseinkommens${rt}, und dein Vermögen nach dem Stand an diesem Tag.`,
      it: `Ginevra tassa il tuo reddito dal 1° gennaio fino a quel giorno, all’aliquota di un reddito annuo${rt}, e la tua sostanza secondo il suo stato a quel giorno.`,
    }[lang];
  };
  const out: PartYearFact[] = [{ id: 'part_year', text: inEach(text), why: inEach(why), source }];
  // Taxed at source and leaving: TOU goes with the departure form, before leaving (ch. 8.5).
  if (!arrival && sourceTaxOf(ws)?.any) {
    const d = (lang: Lang) => dayText(day, lang);
    out.push({
      id: 'part_year',
      text: left
        ? {
            en: `A TOU (taxation ordinaire ultérieure) had to be asked for with your departure form, before ${d('en')}.`,
            fr: `Une TOU (taxation ordinaire ultérieure) était à demander avec votre formulaire de départ, avant le ${d('fr')}.`,
            de: `Eine TOU (taxation ordinaire ultérieure) musstest du mit deinem Wegzugsformular verlangen, vor dem ${d('de')}.`,
            it: `Una TOU (taxation ordinaire ultérieure) andava chiesta con il tuo modulo di partenza, prima del ${d('it')}.`,
          }
        : {
            en: `A TOU (taxation ordinaire ultérieure) goes with your departure form, before ${d('en')}.`,
            fr: `Une TOU (taxation ordinaire ultérieure) se fait avec votre formulaire de départ, avant le ${d('fr')}.`,
            de: `Eine TOU (taxation ordinaire ultérieure) läuft über dein Wegzugsformular, vor dem ${d('de')}.`,
            it: `Una TOU (taxation ordinaire ultérieure) va con il tuo modulo di partenza, prima del ${d('it')}.`,
          },
      why: {
        en: 'Taxed at source and leaving: a TOU, compulsory or asked for, goes with the departure form you hand in at the tax office, not by 31 March.',
        fr: `Imposé à la source et sur le départ${NB}: une TOU, obligatoire ou demandée, se fait avec le formulaire de départ que vous déposez à l’administration fiscale, et non au 31 mars.`,
        de: 'An der Quelle besteuert und Wegzug: Eine TOU, obligatorisch oder beantragt, läuft über das Wegzugsformular, das du bei der Steuerverwaltung abgibst, nicht bis zum 31. März.',
        it: 'Imposta alla fonte e partenza: una TOU, obbligatoria o chiesta, va con il modulo di partenza che consegni all’amministrazione fiscale, non entro il 31 marzo.',
      },
      source: `ge-${ws.taxYear}-source-directives ${ws.taxYear === 2025 ? 'p. 53' : 'p. 54'} (ch. 8.5)`,
    });
  }
  return [...out, ...stopped];
}

/**
 * What Claude asks for in a year of arrival or departure, in the steps where it asks for figures or
 * documents: the figures of the period only, never a full year's. Empty otherwise.
 */
export function partYearHint(ws: Workspace): string {
  const a = partYearAnswers(ws);
  if (!a) return '';
  if (a.kind === 'arrival') {
    return ' They arrived from abroad this year: every figure is from the day they arrived (salary, premiums, 3a), never a full year’s; a rough salary saved with set_fact (plan.gross_salary) is what they earn in Switzerland from that day. Their salary certificate shows the period; their arrival attestation or permit, the day.';
  }
  return ' They leave Switzerland this year: every figure is from 1 January to the day they leave, never a full year’s, and their accounts and debts on that day, never on 31 December; a rough salary saved with set_fact (plan.gross_salary) is what they earn until then.';
}

/**
 * compute_tax's line for a year of arrival or departure, only when the result has one. `term`: the
 * canton's own name of the income for the rate; Geneva's by default, with its rubric.
 */
export function partYearGuide(r: PartYearResult, term = 'revenu net pour le taux, 95.00'): string {
  const p = r.partYear;
  if (!p) return '';
  const icc = p.icc?.rateTotal.amount;
  const ifd = p.ifd?.rateTotal.amount;
  const chf = (c: number) => `CHF ${Math.round(c / 100).toLocaleString('en-US')}`;
  return `A year of ${p.kind === 'arrival' ? 'arrival from abroad' : 'departure abroad'}: the taxes are on the income of ${p.from} to ${p.to} (${p.days} of 360 days), at the rate of a full year's income${icc !== undefined ? ` (${term}: ${chf(icc)} cantonal${ifd !== undefined ? `, ${chf(ifd)} federal` : ''})` : ''}. Say it as it is; never present a full year's tax, and say the readings it lists as not spelled out.`;
}
