// The home page's posters (posters.ts): one short sentence each, and at most two lines under it.
import type { Lang } from './content.ts';

export interface PostersCopy {
  watch: string;
  privacy: readonly [title: string, text: string];
  source: readonly [title: string, text: string];
  geneva: readonly [title: string, text: string];
  /** "{n}" is how many cantons work. */
  cantons: string;
  /** What a full cup, a half cup and an empty one mean. */
  legend: readonly [complete: string, preview: string, vote: string];
  tips: string;
}

export const POSTERS_COPY: Partial<Record<Lang, PostersCopy>> & { en: PostersCopy } = {
  en: {
    watch: 'Watch: 1 minute',
    privacy: [
      'We never see your taxes.',
      'They stay in a folder on your computer. Only the AI you use sees what you share with it, under your own account.',
    ],
    source: [
      'Every number has a source.',
      'The math follows the official tax guides and cites the page. Claude explains, it doesn’t calculate.',
    ],
    geneva: [
      'Made in Geneva.',
      'By people who were tired of their own taxes. Independent of any tax office, and of Anthropic.',
    ],
    cantons: '{n} cantons on the menu.',
    legend: ['Complete', 'Works, as a preview', 'Not yet: vote for it'],
    tips: 'It’s free. Tips are welcome.',
  },
};
