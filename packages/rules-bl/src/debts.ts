// The mortgage has lines of its own on Basel-Landschaft's return, for its interest (550) and its
// balance (890), beside those of the other private debts (555, 891): bl-2026-wegleitung p. 29 and 45,
// bl-2026-steuererklaerung-form p. 3 and 4. The limit on the interest is on both together, so the
// amount is worked out once and shared here between its two lines.
import { chf, roundFranc, Trace, type Amount } from '@taxpresso/rules-ch';
import { RUBRICS, WEALTH_RUBRICS } from './rubrics.js';
import type { Item } from './types.js';

const NB = '\u00a0';

/** The line, or its two parts: the mortgage's, then the other debts' when something is left. */
export function mortgageApart(line: Item, mortgage: Amount | undefined): Item[] {
  const part = Math.min(roundFranc(mortgage?.value ?? 0), -line.amount);
  if (part <= 0) return [line];
  const own = line.code === '555' ? '550' : '890';
  const rubric = own === '550' ? RUBRICS[own] : WEALTH_RUBRICS[own];
  const split = (code: string, amount: number, label: Item['label']): Item => ({
    ...line,
    code,
    ...new Trace()
      .from(line)
      .src(...line.sources, rubric.source)
      .line(-amount, label, {
        en: `${line.how.en} Of it, ${code === own ? 'the mortgage' : 'the other debts'}: ${chf(amount)}.`,
        fr: `${line.how.fr} Dont ${code === own ? 'l’hypothèque' : 'les autres dettes'}${NB}: ${chf(amount)}.`,
        de: `${line.how.de} Davon ${code === own ? 'die Hypothek' : 'die anderen Schulden'}: ${chf(amount)}.`,
        it: `${line.how.it} Di cui ${code === own ? 'l’ipoteca' : 'gli altri debiti'}: ${chf(amount)}.`,
      }),
  });
  const rest = -line.amount - part;
  return [
    split(own, part, rubric.label),
    ...(rest > 0 ? [split(line.code, rest, line.label)] : []),
  ];
}
