// Tax at source in the cantons other than Geneva, end to end through the MCP tools and the dashboard
// API, for each canton whose law Taxpresso has (packages/rules-ch/src/source-tax/cantons): who is
// taxed at source and with which tariff follows from the household's answers; the tax withheld comes
// from the salary certificate, else from the canton's official table (an estimate); the ordinary
// assessment has the canton's own name, limits and way to ask. The same made-up people in every
// canton: Rafael Ribeiro, single, and the Dupont couple, all with a B permit.
import { SOURCE_TAX_LAWS, sourceTaxLaw, type SourceTaxCanton } from '@taxpresso/rules-ch';
import { CANTONS as REGISTRY } from '../src/cantons.js';
import { cantonSourceTax, hasCantonTables } from '@taxpresso/rules-ch/source-tax-tables';
import { describe, expect, it } from 'vitest';
import { connect, dupont, PLACES, ribeiro } from './source-tax-households.js';

const CANTONS = Object.keys(SOURCE_TAX_LAWS) as SourceTaxCanton[];

it('every canton and year Taxpresso prepares has its own rules, never another canton’s', () => {
  for (const c of Object.values(REGISTRY)) {
    if (c.tou) continue; // Geneva's own (packages/rules-ge)
    for (const year of c.years) {
      expect(sourceTaxLaw(c.code, year), `${c.code} ${year}`).toMatchObject({
        canton: c.code,
        taxYear: year,
      });
    }
  }
});

describe.each(CANTONS)('tax at source in %s', (canton) => {
  const law = SOURCE_TAX_LAWS[canton];
  const place = PLACES[canton];
  const { short, assessment } = law.names;
  // With both letters, N only, or none: church tax in every tariff, member or not (Fribourg).
  const hasChurch = law.church.kind === 'answer';
  const noLetter = law.church.kind === 'included';
  const single = noLetter ? 'A0' : 'A0N';
  // Ticino's table is held back: no estimate there, the certificate or a statement gives the tax.
  const table = hasCantonTables(canton);
  /** The gross salary, and where no table gives the tax withheld, the year's from a statement. */
  const salary = async (t: Awaited<ReturnType<typeof connect>>, francs: number) => {
    await t.fact('plan.gross_salary', francs, 'p1');
    if (!table) await t.fact('plan.source_tax_withheld', Math.round(francs / 10), 'p1');
  };

  it('follows from the permit, never asked; the tariff and the tax withheld with it', async () => {
    const t = await connect();
    try {
      const asked = await t.answer(ribeiro(canton));
      expect(asked).toContain('residence:p1');
      expect(asked.filter((id) => id.startsWith('taxed_at_source'))).toEqual([]);
      await t.fact('plan.gross_salary', 84_000, 'p1');
      const { journey, planning } = await t.state();
      if (table) {
        const withheld = cantonSourceTax(canton, single, 8_400_000).taxCentimes;
        expect(planning?.tou.withheld).toMatchObject({
          totalCentimes: withheld,
          people: [{ person: 'p1', from: 'tariff', tariff: single }],
        });
      } else {
        expect(planning?.tou.withheld).toBeUndefined();
        expect(planning?.tou.missingWithheld).toEqual(['p1']);
        expect(planning).toMatchObject({ law: { noTable: true } });
        const { text } = await t.call('list_optimizations');
        expect(text).toMatch(
          /salary certificate shows it \(box 12\); Taxpresso has no tariff table/,
        );
      }
      const facts = journey.about.filter((f) => f.id === 'source_tax');
      expect(facts.map((f) => f.text!.en)).toEqual([
        'You are taxed at source (no C permit).',
        `Your tariff is ${single}.`,
        expect.stringMatching(
          table
            ? /^Your tax taken at source for 2026: about CHF /
            : /^Your tax taken at source for 2026: not known yet/,
        ),
      ]);
      // Every statement names a document, by its title and with a link.
      for (const f of table ? facts : facts.slice(0, 2)) {
        expect(f.sources?.length, f.text!.en).toBeGreaterThan(0);
        for (const s of f.sources!) expect(s.title, s.id).toBeTruthy();
      }
      // The canton's own names, limits and way to ask.
      expect(planning).toMatchObject({ law: { short, name: assessment } });
      const view = (planning as unknown as { law: { reasons: Record<string, { en: string }> } })
        .law;
      expect(view.reasons.other_income!.en).toMatch(place.otherIncome);
      expect(view.reasons.taxable_wealth!.en).toMatch(place.wealth);
      expect(planning?.tariffs.some((c) => c.endsWith('Y'))).toBe(hasChurch);
      expect(planning?.tariffs.every((c) => /[NY]$/.test(c))).toBe(!noLetter);
      // French on the card: no line breaks before a colon or inside an amount.
      const french = JSON.stringify(planning).match(/"fr":"[^"]*"/g)!;
      expect(french.length).toBeGreaterThan(5);
      for (const fr of french) expect(fr).not.toMatch(/ [?!:;»]|« |CHF \d|\d \d{3}/);
    } finally {
      await t.close();
    }
  });

  if (hasChurch) {
    it('takes the tariff with church tax for a member of a church that levies it', async () => {
      const t = await connect();
      try {
        await t.answer(ribeiro(canton, 'yes'));
        await t.fact('plan.gross_salary', 84_000, 'p1');
        const { planning } = await t.state();
        expect(planning?.tou.withheld?.people[0]).toMatchObject({
          tariff: 'A0Y',
          centimes: cantonSourceTax(canton, 'A0Y', 8_400_000).taxCentimes,
        });
        // Church tax on one side of the comparison only would show too much coming back.
        expect(planning!.tou.assumptions.includes('church_tax_left_out')).toBe(
          place.churchLeftOut === true,
        );
        const { text } = await t.call('list_optimizations');
        expect(/this ordinary tax doesn't/.test(text)).toBe(place.churchLeftOut === true);
      } finally {
        await t.close();
      }
    });
  }

  if (noLetter) {
    it('counts church tax back for whoever owes none, and says how to get it back', async () => {
      const comparison = async (church: 'yes' | 'no') => {
        const t = await connect();
        try {
          await t.answer(ribeiro(canton, church));
          await t.fact('plan.gross_salary', 84_000, 'p1');
          const { planning } = await t.state();
          return { tou: planning!.tou, text: (await t.call('list_optimizations')).text };
        } finally {
          await t.close();
        }
      };
      const [member, other] = [await comparison('yes'), await comparison('no')];
      // The same tax at source, church tax included; the ordinary one holds it for a member only.
      expect(member.tou.withheld).toEqual(other.tou.withheld);
      expect(member.tou.ordinary!.totalCentimes).toBeGreaterThan(other.tou.ordinary!.totalCentimes);
      for (const c of [member, other]) {
        expect(c.tou.assumptions).not.toContain('church_tax_left_out');
        expect(c.text).toMatch(/church tax is in this canton’s tariffs for everyone/);
        expect(c.text).toMatch(/you can have it back without the TOU/);
      }
    });
  }

  it('compares on request, says how to ask, and records only an explicit choice', async () => {
    const t = await connect();
    try {
      await t.answer(ribeiro(canton));
      await salary(t, 84_000);
      expect((await t.state()).planning?.tou.mode).toBe('unknown');
      await t.fact('plan.tou_other_income', false);
      await t.fact('plan.tou_taxable_wealth', false);
      // Only an estimate from the table rests on how the pay came (source-tax-open.test.ts).
      if (table) {
        const open = (await t.state()).planning!.tou;
        expect(open.differenceCentimes).toBeUndefined();
        expect(open.open?.needs).toContain('months');
        await t.fact('plan.months_worked', 12);
        await t.fact('plan.extra_pay', 'none');
      }
      const { planning, journey } = await t.state();
      const tou = planning!.tou;
      expect(tou).toMatchObject({ mode: 'choice', deadline: '2027-03-31', deadlinePassed: false });
      expect(tou.differenceCentimes).toBe(
        tou.withheld!.totalCentimes - tou.ordinary!.totalCentimes,
      );
      expect(journey.atSource).toMatchObject({ how: 'open', estimate: table });

      const { text } = await t.call('list_optimizations');
      expect(text).toContain(`(${assessment}, ${short})`);
      expect(text).toContain(law.request.url);
      expect(text).toMatch(
        /With the \w+: about CHF [\d,]+ (back|more to pay)\. Say it is an estimate/,
      );
      expect(text).toMatch(/A request can't be withdrawn/);
      // Geneva's form, tax space and office are not this canton's; nor its name where NOV is used.
      for (const said of [text, (await t.call('get_status')).text]) {
        expect(said).not.toMatch(/DRIS|e-démarches|\bAFC\b|barème/);
        if (short !== 'TOU') expect(said).not.toMatch(/\bTOU\b/);
      }

      const early = await t.call('decide_optimization', {
        id: 'tou',
        choice: 'request',
        confirmed: false,
      });
      expect(early.error, early.text).toBe(true);
      const chosen = await t.call('decide_optimization', {
        id: 'tou',
        choice: 'request',
        confirmed: true,
      });
      expect(chosen.error, chosen.text).toBeFalsy();
      const after = await t.state();
      expect(after.journey.atSource).toMatchObject({ how: 'counts' });
      expect(after.journey.about.map((f) => f.id)).toContain('tou_chosen_request');
    } finally {
      await t.close();
    }
  });

  it('is compulsory from CHF 120,000 gross: the balance of the withheld tax, no choice', async () => {
    const t = await connect();
    try {
      await t.answer(ribeiro(canton));
      await salary(t, 119_999);
      expect((await t.state()).planning?.tou.mode).toBe('unknown');
      await salary(t, 120_000);
      const { planning, journey } = await t.state();
      expect(planning?.tou).toMatchObject({ mode: 'compulsory', compulsory: 'yes' });
      expect(planning?.tou.reasons.find((r) => r.id === 'gross')).toMatchObject({
        status: 'yes',
        source: law.gross.source,
      });
      expect(planning?.needsTou).toBe(false);
      expect(journey.atSource?.how).toBe('counts');
      expect(journey.atSource?.balanceCentimes).toEqual(expect.any(Number));
      // The tax rests on a rough gross salary, without contributions: the balance says so.
      expect(journey.atSource?.roughGross).toBe(true);
      expect((await t.call('get_status')).text).toMatch(/The real balance is likely better/);
      expect(journey.about.map((f) => f.id)).toContain('tou_compulsory');
      const refused = await t.call('decide_optimization', {
        id: 'tou',
        choice: 'decline',
        confirmed: true,
      });
      expect(refused.error).toBe(true);
      const { text } = await t.call('list_optimizations');
      expect(text).toContain(`it is compulsory (`);
      expect(text).toContain(law.compulsory.how.en);
      // What only helps someone without the ordinary assessment isn't said to someone who has it.
      const shown = JSON.stringify((planning as unknown as { law: unknown }).law);
      for (const n of law.notes) {
        const said = n.unlessCompulsory !== true;
        expect(text.includes(n.text.en), n.source).toBe(said);
        expect(shown.includes(JSON.stringify(n.text.en).slice(1, -1)), n.source).toBe(said);
      }
    } finally {
      await t.close();
    }
  });

  it('takes the tax withheld from the salary certificate (box 12), for a couple with children', async () => {
    const t = await connect();
    try {
      await t.answer(dupont(canton));
      let n = 0;
      for (const [p, gross, net, withheld] of [
        ['p1', '78000.00', '68640.00', '4321.05'],
        ['p2', '52000.00', '45760.00', '2100.00'],
      ] as const) {
        n += 1;
        const { document } = await t.ws.addDocument(
          Buffer.from(`%PDF-1.7 synthetic certificate ${canton} ${n}`),
          `certificate-${n}.pdf`,
          'dashboard',
        );
        await t.ws.proposeExtraction(
          document.id,
          { kind: 'salary_certificate', taxYear: 2026, person: p },
          [
            ['salary.base', gross],
            ['salary.gross', gross],
            ['salary.net', net],
            ['salary.source_tax', withheld],
          ].map(([key, value]) => ({ key: key!, value: value!, page: 1 })),
        );
        await t.ws.confirmDocument(document.id, 'dashboard');
      }
      const { planning, journey } = await t.state();
      expect(planning?.tou.withheld).toMatchObject({
        totalCentimes: 642_105,
        people: [
          { person: 'p1', from: 'certificate', centimes: 432_105 },
          { person: 'p2', from: 'certificate', centimes: 210_000 },
        ],
      });
      // Both work: tariff C, with two children, each with their own church letter.
      const tariffs = journey.about
        .filter((f) => f.id === 'source_tax')
        .map((f) => f.text!.en)
        .join(' ');
      if (law.church.kind === 'answer' && law.church.couple === 'not_said') {
        // Only one of them pays church tax, and the canton doesn't say which letter that gives.
        expect(tariffs).toMatch(/can’t work out your tariffs? yet/);
        expect(tariffs).not.toMatch(/C2[YN]/);
      } else {
        expect(tariffs).toContain(noLetter ? 'C2.' : 'C2N');
        if (hasChurch) expect(tariffs).toContain('C2Y');
      }
      expect(journey.atSource).toMatchObject({ withheldCentimes: 642_105, complete: true });
      expect(journey.atSource?.roughGross).toBeUndefined();
    } finally {
      await t.close();
    }
  });
});
