// A year of arrival from abroad or of departure abroad, in a canton whose rules for part of a year
// Taxpresso doesn't have (every canton but Geneva so far, ./part-year.ts): no tax and no saving is
// shown, never a whole year's, and the reason is said (SPEC.md section 2, fail closed).
import type { Text } from '@taxpresso/rules-ch';

export type MovedKind = 'arrival' | 'departure';

/** What the "did you move" answer says about the year: part of it only, or nothing. */
export function movedKind(answer: unknown): MovedKind | undefined {
  return answer === 'from_abroad'
    ? 'arrival'
    : answer === 'leaving_switzerland'
      ? 'departure'
      : undefined;
}

/**
 * The day the household leaves Switzerland, once given (the later of a couple's). Its return is due
 * before it, and nothing is paid into the year after it (ge-2025-guide-declaration-pp p. 54).
 */
export function departureDay(answers: ReadonlyMap<string, unknown>): string | undefined {
  if (movedKind(answers.get('profile.moved|household')) !== 'departure') return undefined;
  return ['p1', 'p2']
    .map((p) => answers.get(`profile.departure_date|${p}`))
    .filter((d): d is string => typeof d === 'string')
    .sort()
    .at(-1);
}

/**
 * The documents of a household leaving Switzerland: the balances that count are those of the day
 * they leave (ge-2025-guide-declaration-pp p. 54), not of 31 December.
 */
export function atDeparture<T extends Text>(text: T): T {
  return {
    ...text,
    en: text.en.replace(/on 31 December/g, 'on the day you leave Switzerland'),
    fr: text.fr.replace(/au 31 décembre/g, 'au jour où vous quittez la Suisse'),
    ...(text.de
      ? { de: text.de.replace(/(?:am|per) 31\. Dezember/g, 'am Tag deines Wegzugs') }
      : {}),
    ...(text.it
      ? { it: text.it.replace(/al 31 dicembre/g, 'al giorno in cui lasci la Svizzera') }
      : {}),
  };
}

const NB = ' ';

/** Why the tax isn't computed, in the languages of the dashboard. */
export const PART_YEAR_NOT_COMPUTED: Record<MovedKind, Required<Text>> = {
  arrival: {
    en: 'You arrived from abroad during the year, so only part of the year is taxed here, at the rate of a full year’s income: Taxpresso doesn’t work that out for your canton yet. Your canton’s free software or a fiduciary can.',
    fr: `Vous êtes arrivé de l’étranger en cours d’année${NB}: seule une partie de l’année est imposée ici, au taux d’un revenu annuel, et Taxpresso ne sait pas encore le calculer pour votre canton. Le logiciel gratuit de votre canton ou une fiduciaire le peuvent.`,
    de: 'Du bist während des Jahres aus dem Ausland zugezogen. Hier wird darum nur ein Teil des Jahres besteuert, zum Satz eines ganzen Jahreseinkommens: Das rechnet Taxpresso für deinen Kanton noch nicht aus. Die kostenlose Software deines Kantons oder eine Treuhand kann es.',
    it: 'Sei arrivato dall’estero durante l’anno: qui è tassata solo una parte dell’anno, all’aliquota di un reddito annuo, e Taxpresso non la calcola ancora per il tuo Cantone. Il software gratuito del tuo Cantone o una fiduciaria possono farlo.',
  },
  departure: {
    en: 'You leave Switzerland during the year, so only part of the year is taxed here, at the rate of a full year’s income: Taxpresso doesn’t work that out for your canton yet. Your canton’s free software or a fiduciary can.',
    fr: `Vous quittez la Suisse en cours d’année${NB}: seule une partie de l’année est imposée ici, au taux d’un revenu annuel, et Taxpresso ne sait pas encore le calculer pour votre canton. Le logiciel gratuit de votre canton ou une fiduciaire le peuvent.`,
    de: 'Du verlässt die Schweiz während des Jahres. Hier wird darum nur ein Teil des Jahres besteuert, zum Satz eines ganzen Jahreseinkommens: Das rechnet Taxpresso für deinen Kanton noch nicht aus. Die kostenlose Software deines Kantons oder eine Treuhand kann es.',
    it: 'Lasci la Svizzera durante l’anno: qui è tassata solo una parte dell’anno, all’aliquota di un reddito annuo, e Taxpresso non la calcola ancora per il tuo Cantone. Il software gratuito del tuo Cantone o una fiduciaria possono farlo.',
  },
};
