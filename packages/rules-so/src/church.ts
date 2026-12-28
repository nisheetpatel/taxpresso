// How a family's church tax is shared between its members' churches (StG § 249 Abs. 3 to 4bis).
//
// The law writes it case by case; the cases are one rule. The whole tax is one part for each adult and
// one part for the children under 16 together, whatever their number: a couple with children has three
// parts (a: a spouse and the children two thirds; c: a spouse alone one third; d: the children alone
// one third), a couple without children two (b), a parent alone with children two (b: "ebenso
// Verwitwete, Getrennte, Geschiedene und Ledige, deren Kinder einer andern oder keiner Konfession
// angehören, und umgekehrt"), someone alone one. Children of different confessions share the
// children's part by their number (Abs. 4).
import { CHURCHES, type Church, type Confession } from './communes.js';

export interface ChurchShare {
  church: Church;
  /** The share of the whole church tax, `part` of `of`. */
  part: number;
  of: number;
}

/** Each church's share, in the order of the communes' table; the rest belongs to no church. */
export function churchShares(
  adults: readonly Confession[],
  childrenUnder16: readonly Confession[],
): ChurchShare[] {
  const heads = Math.max(1, childrenUnder16.length);
  const of = (adults.length + (childrenUnder16.length ? 1 : 0)) * heads;
  return CHURCHES.map((church) => ({
    church,
    part:
      adults.filter((c) => c === church).length * heads +
      childrenUnder16.filter((c) => c === church).length,
    of,
  })).filter((s) => s.part > 0);
}
