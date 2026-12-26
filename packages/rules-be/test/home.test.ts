// The home its owners live in, in Bern (src/home.ts): a household worked out by hand from form 7's
// rules, the property tax, the limits, and what is refused. Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { PROPERTY_TAX_2026 } from '../src/2026/property-tax.js';
import {
  BE_TURNS_TEN,
  bePropertyTaxOpen,
  communesFor,
  rules,
  type BernCantonal,
  type BeTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;
const THUN = 942;

/** A single person in Thun, 2026, who owns the flat they live in, built in 1990. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<BernCantonal>> = {},
): HouseholdInput<BernCantonal> => ({
  taxYear: 2026,
  commune: THUN,
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(90_000), socialContributions: amt(5_760), pensionFund: amt(5_400) },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(800),
    },
  ],
  household: { healthPremiums: amt(4_800), debts: amt(250_000), debtInterest: amt(5_000) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: { ownHousehold: true, church: { p1: 'none' } },
  ...(home
    ? {
        home: {
          kind: 'flat',
          owner: 'p1',
          built: 1990,
          taxValue: amt(320_000),
          rentalValue: amt(12_000),
          rentalValueFederal: amt(15_600),
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: BeTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('a flat of its own in Thun, 2026', () => {
  // Thun's Liegenschaftssteuer is 1.20 per mille: 320,000 x 0.0012 = 384.
  // Canton: 12,000; built over ten years ago, 20 % = 2,400, plus the property tax, 2,784.
  // Federal: 15,600; 20 % = 3,120, the property tax inside it.
  // Interest 5,000, under 200 + 12,000 + 50,000.
  const r = rules.computeReturn(household());

  it('the lines of both taxes', () => {
    expect(r.unsupported).toEqual([]);
    expect(line(r, '7.1')).toBe(chf(12_000));
    expect(line(r, '7.2')).toBe(chf(-2_784));
    expect(line(r, '4.3')).toBe(chf(-5_000));
    expect(line(r, '7.1', 'ifd')).toBe(chf(15_600));
    expect(line(r, '7.2', 'ifd')).toBe(chf(-3_120));
    expect(r.icc?.wealth.items.find((i) => i.code === '7.0')?.amount).toBe(chf(320_000));
    // 320,000 + 40,000 - 250,000.
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(110_000));
    expect([r.home?.icc.propertyTax, r.home?.ifd.propertyTax]).toEqual([chf(384), undefined]);
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 12,000 - 2,784 - 5,000 = 4,216 for the canton, 15,600 - 3,120 - 5,000 = 7,480 for the federal
    // tax; 320,000 - 250,000 = 70,000 of wealth.
    const like = (other: number) =>
      rules.computeReturn(
        household(null, {
          household: {
            healthPremiums: amt(4_800),
            otherIncome: amt(other),
            otherAssets: amt(70_000),
          },
        }),
      );
    expect(r.icc?.taxableIncome.amount).toBe(like(4_216).icc?.taxableIncome.amount);
    expect(r.icc?.taxes.simpleIncome.amount).toBe(like(4_216).icc?.taxes.simpleIncome.amount);
    expect(r.ifd?.taxableIncome.amount).toBe(like(7_480).ifd?.taxableIncome.amount);
    expect(r.ifd?.tax.amount).toBe(like(7_480).ifd?.tax.amount);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(like(0).icc?.wealth.taxableWealth.amount);
  });

  it('the property tax, billed apart and not in the total', () => {
    expect(r.home?.propertyTax?.amount).toBe(chf(384));
    expect(r.home?.propertyTax?.how.en.replace(/\s/g, ' ')).toBe(
      'Thun: 1.20 per mille of the amtlicher Wert CHF 320’000.00: CHF 384.00, owed by whoever owns the home on 31 December.',
    );
    expect(r.total).toBe((r.icc?.taxes.total.amount ?? 0) + (r.ifd?.tax.amount ?? 0));
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) => {
    const r = rules.computeReturn(household(home));
    return [line(r, '7.2'), line(r, '7.2', 'ifd')];
  };

  it('the actual costs, the property tax with them: one choice for both taxes, the cheaper one', () => {
    expect(upkeep({ upkeep: amt(4_000) })).toEqual([chf(-4_384), chf(-4_384)]);
    expect(upkeep({ upkeep: amt(1_000) })).toEqual([chf(-2_784), chf(-3_120)]);
    // 2,500 + 384 = 2,884: 100 above the canton's 2,784, 236 under the federal 3,120. Of 100, the
    // canton and Thun take far more than the federal tax takes of 236 here.
    expect(upkeep({ upkeep: amt(2_500) })).toEqual([chf(-2_884), chf(-2_884)]);
    // One franc above the canton's flat amount saves less than the federal 335 it costs.
    expect(upkeep({ upkeep: amt(2_401) })).toEqual([chf(-2_784), chf(-3_120)]);
    const total = (home: Partial<Home>) => rules.computeReturn(household(home)).total!;
    for (const costs of [2_401, 2_450, 2_500, 2_600, 2_800]) {
      const [flat, actual] = (['flat', 'actual'] as const).map((upkeepChoice) =>
        total({ upkeep: amt(costs), upkeepChoice }),
      );
      expect(total({ upkeep: amt(costs) })).toBe(Math.min(flat!, actual!));
    }
  });

  it('says why the lower deduction counts in one tax', () => {
    const r = rules.computeReturn(household({ upkeep: amt(2_401) }));
    expect(r.home?.icc.upkeep?.how.en.replace(/\s/g, ' ')).toBe(
      'The flat 20 % of its rental value (the building is over 10 years old): CHF 2’400.00, plus the property tax CHF 384.00: CHF 2’784.00, as both taxes take the same choice here and this one gives less tax in all, instead of the actual costs, CHF 2’785.00.',
    );
  });

  it('10 % for a building at most ten years old at the start of the year', () => {
    // 1,200 + 384; 1,560.
    expect(upkeep({ built: 2016 })).toEqual([chf(-1_584), chf(-1_560)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-2_784), chf(-3_120)]);
  });

  it('says it when the ordinance and the guide count the age differently', () => {
    const says = (built: number) =>
      rules
        .computeReturn(household({ built }))
        .unverifiedRules.some((t) => t.en === BE_TURNS_TEN.en);
    expect([2015, 2016, 2017].map(says)).toEqual([false, true, false]);
  });
});

describe('solar panels', () => {
  it('are wealth of their own, which the return asks for apart from the home’s value', () => {
    // be-2025-wegleitung-np-de p. 156: 20 % of what the installation cost.
    const said = rules.computeReturn(household()).assumptions.map((t) => t.en);
    expect(said.join(' ')).toMatch(/solar.*20 % of what it cost.*wealth tax/);
  });
});

describe('the property tax of every commune', () => {
  it('at most 1.5 per mille, and none where the two official tables differ', () => {
    const communes = communesFor(2026).value;
    expect(Object.keys(PROPERTY_TAX_2026.value).map(Number)).toEqual(communes.map((c) => c.bfs));
    for (const v of Object.values(PROPERTY_TAX_2026.value)) {
      if (v !== null) expect(v).toBeGreaterThanOrEqual(0);
      expect(v ?? 0).toBeLessThanOrEqual(150);
    }
    const open = communes.filter((c) => PROPERTY_TAX_2026.value[c.bfs] === null);
    expect(open.map((c) => c.name)).toEqual(['Ittigen', 'Iffwil', 'Biglen', 'Loveresse', 'Gsteig']);
    // be-2026-steueranlagen-gemeinden-de p. 13 ff, read off the page: Bern 1.50, Köniz 1.20.
    expect([PROPERTY_TAX_2026.value[351], PROPERTY_TAX_2026.value[355]]).toEqual([150, 120]);
    const r = rules.computeReturn(household({}, { commune: open[0]!.bfs }));
    expect(r.home?.propertyTax).toBeUndefined();
    expect(line(r, '7.2')).toBe(chf(-2_400));
    expect(r.unverifiedRules.map((t) => t.en)).toContain(bePropertyTaxOpen('Ittigen').en);
  });
});

describe('the limits', () => {
  it('interest up to the income from wealth, the gross rental value included, plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debtInterest: amt(80_000), debts: amt(2_000_000) } }),
    );
    expect(line(r, '4.3')).toBe(chf(-62_200));
    expect(line(r, '4.3', 'ifd')).toBe(chf(-65_800));
  });

  it('the wealth tax’s maximum counts the home’s income (Art. 66 Abs. 2 and 3)', () => {
    // No mortgage, a value of 3,000,000: 25 % of 200 + 60,000 - (12,000 + 3,600) = 44,600 is
    // 11,150, above 2.4 per mille of 3,040,000, 7,296.
    const r = rules.computeReturn(
      household({ taxValue: amt(3_000_000), rentalValue: amt(60_000) }, { household: {} }),
    );
    const { cantonal, communal, wealthCap, simpleIncome } = r.icc!.taxes;
    // The einfache Steuer on wealth times 2.975 + 1.66 is above that: cut to 11,150.
    const wealthTax =
      cantonal.amount + communal.amount - Math.round((simpleIncome.amount * 4_635) / 1000);
    expect(Math.abs(wealthTax + wealthCap!.amount - chf(11_150))).toBeLessThanOrEqual(1);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(3_040_000));
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<BernCantonal>) => {
      const r = rules.computeReturn(h);
      expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
      return r.unsupported.map((t) => t.en).join(' ');
    };
    expect(none(household({ refused: [HOME_OUTSIDE.several!] }))).toBe(HOME_OUTSIDE.several!.en);
    expect(none(household({ built: 2026 }))).toBe(HOME_REFUSED.newHome.en);
    expect(none(household({}, { taxYear: 2025 }))).toBe(HOME_REFUSED.year.en);
    expect(none(household({}, { period: { kind: 'arrival', date: '2026-04-01' } }))).toBe(
      HOME_REFUSED.partYear.en,
    );
  });

  it('is a floor while a value is missing', () => {
    const r = rules.computeReturn(household({ rentalValueFederal: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/rental value for the federal tax/);
  });
});
