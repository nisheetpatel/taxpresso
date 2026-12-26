// What people say about Taxpresso, quoted as written, in the language it was written in. Only
// with the person's permission (the review form has a box for it, and the name they chose, or
// none), never invented or edited. Until there is one, the card invites the first review.
export interface Testimonial {
  quote: string;
  /** The name the person chose to show; empty for anonymous. */
  name: string;
  /** The language the quote is written in (the lang attribute of the quote). */
  lang: 'fr' | 'en' | 'de' | 'it' | 'es' | 'pt';
}

export const TESTIMONIALS: readonly Testimonial[] = [
  {
    quote:
      'Omg this is the best advance Christmas gift anyone can dream of. Tax admin is such a pain\u00a0!',
    name: 'Charlotte',
    lang: 'en',
  },
  {
    quote:
      'Taxpresso transformed a boring 1-day task into a seemingless 10-minute chat with Claude. It felt reliable, offering solid help on what it could guarantee to be correct, while refusing to help me with tasks outside its expertise or that were missing information. I would definitely use it again for my next tax return!',
    name: 'Pablo Tano',
    lang: 'en',
  },
];
