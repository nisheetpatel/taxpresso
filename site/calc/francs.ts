/** Whole francs as the site writes them, in every language: 7’258. */
export const grouped = (n: number) =>
  String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2019');
export const chf = (n: number) => `CHF\u00a0${grouped(n)}`;
