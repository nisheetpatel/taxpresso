// A commune found by the name people give it (../src/commune-names.ts), on the cantons' own lists.
import * as be from '@taxpresso/rules-be';
import * as fr from '@taxpresso/rules-fr';
import * as ju from '@taxpresso/rules-ju';
import * as sg from '@taxpresso/rules-sg';
import * as vd from '@taxpresso/rules-vd';
import { describe, expect, it } from 'vitest';
import { communesNamed } from '../src/commune-names.js';

type Canton = { communeOptions(taxYear: number): readonly { name: string }[] };
const named = (canton: Canton, raw: string) =>
  communesNamed(canton.communeOptions(2026), raw).map((c) => c.name);

describe('a commune by the name people give it', () => {
  it('takes either name of a commune listed in two languages', () => {
    for (const name of ['Bienne', 'Biel', 'biel/bienne']) {
      expect(named(be, name)).toEqual(['Biel/Bienne']);
    }
    expect(named(be, 'Leubringen')).toEqual(['Evilard (Leubringen)']);
    // Fribourg's own list gives both (fr-2025-parish-coefficients-catholic p. 2 and 3).
    expect(named(fr, 'Freiburg')).toEqual(['Fribourg']);
    expect(named(fr, 'Morat')).toEqual(['Murten']);
  });

  it('takes a town’s name in another language', () => {
    expect(named(be, 'Berne')).toEqual(['Bern']);
    expect(named(sg, 'Saint-Gall')).toEqual(['St. Gallen']);
    expect(named(ju, 'Delsberg')).toEqual(['Delémont']);
    expect(named(ju, 'Pruntrut')).toEqual(['Porrentruy']);
  });

  it('takes the first words of a longer name, when one commune starts with them', () => {
    expect(named(vd, 'Yverdon')).toEqual(['Yverdon-les-Bains']);
    expect(named(sg, 'Rapperswil')).toEqual(['Rapperswil-Jona']);
  });

  it('gives every commune that starts the same way, and none for a scrap of a name', () => {
    expect(named(vd, 'Romanel').length).toBeGreaterThan(1);
    expect(named(vd, 'Yver')).toEqual([]);
    expect(named(vd, 'Le')).toEqual([]);
    expect(named(be, 'BE')).toEqual([]);
    expect(named(vd, 'Carouge')).toEqual([]);
  });
});
