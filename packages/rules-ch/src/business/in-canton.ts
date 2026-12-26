// Self-employment, the simple case, in the cantons other than Geneva: one sole proprietorship per
// person, in the canton and commune where they live, its net result from the owner's accounts or
// simple records (./self-employment.ts), the owner's own AVS/AI/APG contributions, the losses of the
// seven previous business years, and the business wealth and debts. The federal rules are the same
// everywhere (./self-employment.ts cites them). What differs is where each figure goes on a
// canton's return, which its own documents say (`SelfEmploymentLaw`, one per canton):
//
// - the owner's contributions: a cost of the business, inside the result (every canton but Zurich,
//   which adds them back and deducts them on a line of its own). The accounts are read without them
//   (../keys/business.ts), so they count once either way;
// - the losses of earlier years: inside the result line, or on a line of their own;
// - the wealth: the equity on one line, or the assets and the debts on two.
//
// The tax is the same whichever line carries them. The private debt interest stays apart: the
// interest of the business is in its accounts, so it never enters the limit on private interest.
// Outside the simple case no tax is computed, with the reasons in plain words (fail closed).
import { chf, Trace } from '../core/calc.js';
import type {
  EnginePerson,
  HouseholdInput,
  Line,
  PersonInput,
  TaxResult,
  Text,
} from '../core/types.js';
import {
  businessYear,
  lossWindow,
  resultHow,
  SELF_EMPLOYMENT_FEDERAL,
  type BusinessFigure,
  type BusinessYear,
} from './self-employment.js';

const NB = '\u00a0';
type Words = Required<Text>;
const w = (en: string, fr: string, de: string, it: string): Words => ({ en, fr, de, it });

/** The tax year the cantons' documents were read for. Other years are refused. */
export const BUSINESS_TAX_YEAR = 2026;

type PerPerson<Code extends string> = Readonly<Record<EnginePerson, Code>>;

/** The lines of a canton's return a business goes to, for each person. */
export interface BusinessLines<Code extends string = string> {
  /** The result, for a main occupation (Haupterwerb, activité principale). */
  main: PerPerson<Code>;
  /** The result, for a side occupation, where the return has a line of its own. */
  side?: PerPerson<Code>;
  /** The owner's own contributions, where they are not inside the result (Zurich). */
  avs?: PerPerson<Code>;
  /** The losses of earlier years, where they are not inside the result. */
  losses?: PerPerson<Code>;
  /** The lines above that take one amount for the whole household (a couple's two added up). */
  household?: readonly Code[];
}

/** What a canton's documents say about self-employment, the simple case. */
export interface SelfEmploymentLaw<Code extends string = string> {
  name: Words;
  lines: BusinessLines<Code>;
  /**
   * Family allowances the compensation fund pays the owner directly: income, not part of the
   * business's result nor of what pillar 3a is worked out on.
   */
  allowances: PerPerson<Code>;
  /** The business wealth: its equity on one line, or its assets and its debts apart. */
  wealth: 'equity' | 'apart';
  /** Official sources: manifest id plus page or article. */
  sources: { result: string; avs: string; losses: string; wealth: string };
  /**
   * Where a canton's documents say that the losses of earlier years lower the income pillar 3a is
   * measured on (St. Gallen). Absent: they don't say so, and the result says that they don't.
   */
  lossesLower3a?: string;
  /**
   * Where a canton's documents show that they don't lower it (Thurgau's worked example): nothing is
   * open then.
   */
  lossesKeep3a?: string;
  /** What the result says of any business in this canton. */
  notes?: readonly Words[];
  /** Said when losses of earlier years count, where the documents leave something open. */
  lossesOpen?: Words;
  /** The return takes one amount for both taxes, though each has its own losses. */
  oneAmount?: true;
}

/** One figure of a business, with how it was found. */
export interface BusinessPart {
  trace: Trace;
  amount: number;
  how: Text;
}

/** What pillar 3a without a pension fund is measured on (../ifd/items.ts, pillar3a). */
export interface BusinessEarned {
  earned: number;
  known: boolean;
  trace: Trace;
  instructions?: string;
  /** The losses of earlier years already off `earned`, where the canton's documents say so. */
  losses?: { amount: number; source: string };
}

/** A person's business, as a canton's engine reads it. */
export interface BusinessFigures {
  person: EnginePerson;
  year: BusinessYear;
  /** The accounts are in, or a rough profit stands in for them. */
  known: boolean;
  /** The result is the user's own rough figure. */
  rough: boolean;
  /** Beside a salary: the line of a side occupation, where the return has one. */
  side: boolean;
  /** The result after the owner's own contributions (negative: a loss), 0 while not known. */
  earned: number;
  trace: Trace;
  /** That result as a line, for a deduction on earned income to say what it rests on. */
  line: Line;
  for3a(tax: 'icc' | 'ifd'): BusinessEarned;
  /** The result, the contributions and the losses, by tax, before they are put on lines. */
  parts(tax: 'icc' | 'ifd'): {
    result: BusinessPart;
    avs?: BusinessPart;
    losses?: BusinessPart;
  };
  allowances?: BusinessPart;
  /** The business assets, its debts (negative) and the two together, from its balance sheet. */
  assets?: BusinessPart;
  debts?: BusinessPart;
  equity?: BusinessPart;
}

const traceOf = (...figures: BusinessFigure[]) =>
  new Trace()
    .with(...figures.map((f) => f.trace))
    .src(...figures.flatMap((f) => [...f.trace.sources]));

const PRIOR = { icc: 'cantonal', ifd: 'federal' } as const;

/** The business of a person, or undefined when they have none. */
export function businessOf(
  law: SelfEmploymentLaw,
  p: Pick<PersonInput, 'id' | 'business' | 'selfEmploymentProfit' | 'employments'>,
  taxYear: number,
): BusinessFigures | undefined {
  if (!p.business && !p.selfEmploymentProfit) return undefined;
  const accounts = businessYear(p.business ?? {});
  const rough = !accounts.hasAccounts && p.selfEmploymentProfit !== undefined;
  // The rough profit is what is left after the owner's own contributions, and nothing else of the
  // business is known while the accounts aren't in.
  const year = rough ? businessYear({ turnover: p.selfEmploymentProfit! }) : accounts;
  const known = year.hasAccounts;
  const window = lossWindow(taxYear);
  const { sources: src } = law;

  const contributions = year.avsYear.amount + year.avsEarlier.amount;
  const parts: BusinessFigures['parts'] = (tax) => {
    const loss = year.priorLosses[PRIOR[tax]];
    const result: BusinessPart = {
      amount: year.result.amount,
      trace: traceOf(year.result).src(src.result),
      how: rough
        ? w(
            `The profit you expect this year, roughly, after your own AVS/AI/APG contributions: ${chf(year.result.amount)}.`,
            `Le bénéfice que vous attendez cette année, à peu près, après vos propres cotisations AVS/AI/APG${NB}: ${chf(year.result.amount)}.`,
            `Der Gewinn, den du dieses Jahr ungefähr erwartest, nach deinen eigenen AHV/IV/EO-Beiträgen: ${chf(year.result.amount)}.`,
            `L’utile che prevedi all’incirca quest’anno, dopo i tuoi contributi AVS/AI/IPG: ${chf(year.result.amount)}.`,
          )
        : resultHow(year),
    };
    const avs: BusinessPart | undefined =
      contributions > 0
        ? {
            amount: -contributions,
            trace: traceOf(year.avsYear, year.avsEarlier).src(src.avs),
            how: w(
              `Your own AVS/AI/APG contributions, in full: ${chf(contributions)}.`,
              `Vos propres cotisations AVS/AI/APG, en totalité${NB}: ${chf(contributions)}.`,
              `Deine eigenen AHV/IV/EO-Beiträge, voll: ${chf(contributions)}.`,
              `I tuoi contributi AVS/AI/IPG, per intero: ${chf(contributions)}.`,
            ),
          }
        : undefined;
    const from = window ? `${window.from}` : '';
    const losses: BusinessPart | undefined =
      loss.amount > 0
        ? {
            amount: -loss.amount,
            trace: traceOf(loss)
              .src(tax === 'icc' ? src.losses : 'ch-na-law-lifd art. 31 al. 1 (p. 23)')
              .src(...(window ? [window.source] : [])),
            how: w(
              `Losses of the seven previous business years${window ? ` (${from} to ${window.to})` : ''} not deducted yet, as you gave them from your last assessment: ${chf(loss.amount)}.`,
              `Pertes des sept exercices précédents${window ? ` (${from} à ${window.to})` : ''} pas encore déduites, telles que vous les avez données d’après votre dernière taxation${NB}: ${chf(loss.amount)}.`,
              `Noch nicht abgezogene Verluste der sieben vorangegangenen Geschäftsjahre${window ? ` (${from} bis ${window.to})` : ''}, so wie du sie aus deiner letzten Veranlagung angegeben hast: ${chf(loss.amount)}.`,
              `Perdite dei sette esercizi precedenti${window ? ` (dal ${from} al ${window.to})` : ''} non ancora dedotte, come le hai indicate dalla tua ultima tassazione: ${chf(loss.amount)}.`,
            ),
          }
        : undefined;
    return { result, ...(avs ? { avs } : {}), ...(losses ? { losses } : {}) };
  };

  const earnedTrace = traceOf(year.earned).src(src.result, src.avs);
  const instructions = SELF_EMPLOYMENT_FEDERAL[taxYear as 2025 | 2026]?.instructions;
  const for3a: BusinessFigures['for3a'] = (tax) => {
    const loss = year.priorLosses[PRIOR[tax]];
    const less = law.lossesLower3a && loss.amount > 0 ? law.lossesLower3a : undefined;
    return {
      known,
      earned: known ? year.earned.amount - (less ? loss.amount : 0) : 0,
      trace: less ? new Trace().with(earnedTrace, loss.trace).src(less) : earnedTrace,
      ...(instructions ? { instructions } : {}),
      ...(less ? { losses: { amount: loss.amount, source: less } } : {}),
    };
  };

  const figures: BusinessFigures = {
    person: p.id,
    year,
    known,
    rough,
    side: law.lines.side !== undefined && (p.employments?.length ?? 0) > 0,
    earned: known ? year.earned.amount : 0,
    trace: earnedTrace,
    line: earnedTrace.line(
      known ? year.earned.amount : 0,
      w(
        'Business result after your own AVS/AI/APG contributions',
        'Résultat de l’activité indépendante après vos cotisations AVS/AI/APG',
        'Geschäftsergebnis nach deinen eigenen AHV/IV/EO-Beiträgen',
        'Risultato dell’attività dopo i tuoi contributi AVS/AI/IPG',
      ),
      resultHow(year),
    ),
    for3a,
    parts,
  };
  if (accounts.hasBalance) {
    const { grossAssets, liabilities, equity } = accounts;
    figures.assets = {
      amount: grossAssets.amount,
      trace: traceOf(grossAssets).src(src.wealth),
      how: w(
        `Current and fixed assets at the close of the business year: ${chf(grossAssets.amount)}.`,
        `Actifs circulants et immobilisés à la clôture de l’exercice${NB}: ${chf(grossAssets.amount)}.`,
        `Umlauf- und Anlagevermögen beim Geschäftsabschluss: ${chf(grossAssets.amount)}.`,
        `Attivi circolanti e fissi alla chiusura dell’esercizio: ${chf(grossAssets.amount)}.`,
      ),
    };
    if (liabilities.amount > 0) {
      figures.debts = {
        amount: -liabilities.amount,
        trace: traceOf(liabilities).src(src.wealth),
        how: w(
          `Business debts and provisions at the close of the business year: ${chf(liabilities.amount)}.`,
          `Dettes commerciales et provisions à la clôture de l’exercice${NB}: ${chf(liabilities.amount)}.`,
          `Geschäftsschulden und Rückstellungen beim Geschäftsabschluss: ${chf(liabilities.amount)}.`,
          `Debiti commerciali e accantonamenti alla chiusura dell’esercizio: ${chf(liabilities.amount)}.`,
        ),
      };
    }
    figures.equity = {
      amount: equity.amount,
      trace: traceOf(equity).src(src.wealth),
      how: w(
        `Business assets ${chf(grossAssets.amount)} less business debts and provisions ${chf(liabilities.amount)}, at the close of the business year: ${chf(equity.amount)}.`,
        `Actifs commerciaux ${chf(grossAssets.amount)} moins dettes commerciales et provisions ${chf(liabilities.amount)}, à la clôture de l’exercice${NB}: ${chf(equity.amount)}.`,
        `Geschäftsvermögen ${chf(grossAssets.amount)} minus Geschäftsschulden und Rückstellungen ${chf(liabilities.amount)}, beim Geschäftsabschluss: ${chf(equity.amount)}.`,
        `Attivi commerciali ${chf(grossAssets.amount)} meno debiti commerciali e accantonamenti ${chf(liabilities.amount)}, alla chiusura dell’esercizio: ${chf(equity.amount)}.`,
      ),
    };
  }
  const family = p.business?.familyAllowances;
  if (family && family.value > 0) {
    const trace = new Trace();
    const amount = Math.round(trace.a(family) / 100) * 100;
    figures.allowances = {
      amount,
      trace,
      how: w(
        `Family allowances the compensation fund paid you directly: ${chf(amount)}.`,
        `Allocations familiales versées directement par la caisse de compensation${NB}: ${chf(amount)}.`,
        `Familienzulagen, die dir die Ausgleichskasse direkt ausbezahlt hat: ${chf(amount)}.`,
        `Assegni familiari che la cassa di compensazione ti ha versato direttamente: ${chf(amount)}.`,
      ),
    };
  }
  return figures;
}

/** One part after another on one line: the amounts added, the words in a row. */
function together(parts: readonly BusinessPart[]): BusinessPart {
  const amount = parts.reduce((s, p) => s + p.amount, 0);
  const trace = new Trace()
    .with(...parts.map((p) => p.trace))
    .src(...parts.flatMap((p) => [...p.trace.sources]));
  const words = (l: keyof Text) => parts.map((p) => p.how[l]).join(' ');
  return {
    amount,
    trace,
    how:
      parts.length > 1
        ? w(
            `${words('en')} Together: ${chf(amount)}.`,
            `${words('fr')} Ensemble${NB}: ${chf(amount)}.`,
            `${words('de')} Zusammen: ${chf(amount)}.`,
            `${words('it')} In totale: ${chf(amount)}.`,
          )
        : parts[0]!.how,
  };
}

/** Several businesses (a couple's two) on one line of a return; undefined when there is none. */
export function addParts(parts: readonly (BusinessPart | undefined)[]): BusinessPart | undefined {
  const given = parts.filter((p): p is BusinessPart => p !== undefined);
  return given.length ? together(given) : undefined;
}

/** A canton's own way of making a line of its return. */
type ItemOf<Code, Item> = (
  code: Code,
  person: EnginePerson | 'household',
  tr: Trace,
  amount: number,
  how: Text,
) => Item;

const personOf = <Code extends string>(
  lines: BusinessLines<Code>,
  code: Code,
  person: EnginePerson,
) => (lines.household?.includes(code) ? 'household' : person);

/**
 * A person's business as the lines of a canton's return, in one tax: the result, and the owner's
 * contributions and the losses of earlier years on lines of their own or inside it. `item` is the
 * canton's own way of making a line (its label and its form's page). Nothing while not known.
 */
export function businessItems<Code extends string, Item>(
  f: BusinessFigures,
  lines: BusinessLines<Code>,
  tax: 'icc' | 'ifd',
  item: ItemOf<Code, Item>,
): Item[] {
  if (!f.known) return [];
  const { result, avs, losses } = f.parts(tax);
  const line = together([
    result,
    ...(avs && !lines.avs ? [avs] : []),
    ...(losses && !lines.losses ? [losses] : []),
  ]);
  const at = (code: Code, part: BusinessPart) =>
    item(code, personOf(lines, code, f.person), part.trace, part.amount, part.how);
  const out = [at((f.side && lines.side ? lines.side : lines.main)[f.person], line)];
  if (avs && lines.avs) out.push(at(lines.avs[f.person], avs));
  if (losses && lines.losses) out.push(at(lines.losses[f.person], losses));
  return out;
}

/** The lines the household's businesses make on a return, in each tax. */
export interface BusinessOwn<Item> {
  icc: Item[];
  ifd: Item[];
}

/**
 * Every line of the household's businesses in both taxes: `businessItems`, and the family allowances
 * on the line of their own. The two taxes differ by the losses of earlier years.
 */
export function businessLines<Code extends string, Item>(
  figures: readonly (BusinessFigures | undefined)[],
  law: SelfEmploymentLaw<Code>,
  item: ItemOf<Code, Item>,
): BusinessOwn<Item> {
  const of = (tax: 'icc' | 'ifd') =>
    figures.flatMap((f) => {
      if (!f) return [];
      const a = f.allowances;
      return [
        ...businessItems(f, law.lines, tax, item),
        ...(a
          ? [
              item(
                law.allowances[f.person],
                personOf(law.lines, law.allowances[f.person], f.person),
                a.trace,
                a.amount,
                a.how,
              ),
            ]
          : []),
      ];
    });
  return { icc: of('icc'), ifd: of('ifd') };
}

/** The same lines for the federal tax: the businesses' own there instead of the canton's. */
export function federalLines<Item>(items: readonly Item[], own: BusinessOwn<Item>): Item[] {
  const cantonal = new Set(own.icc);
  return [...items.filter((i) => !cantonal.has(i)), ...own.ifd];
}

/**
 * Two amounts of one person on one line of a return (a pension fund buy-in and the owner's own
 * contributions, benefits and family allowances) added up into one, as the form takes one.
 */
export function joinItems<
  Item extends Line & { code: string; person: string; parts?: readonly unknown[] },
>(items: readonly Item[]): Item[] {
  const at = new Map<string, Item[]>();
  for (const i of items) {
    const key = `${i.code}|${i.person}`;
    at.set(key, [...(at.get(key) ?? []), i]);
  }
  return [...at.values()].map((same) => {
    const first = same[0]!;
    if (same.length === 1) return first;
    const amount = same.reduce((s, i) => s + i.amount, 0);
    const words = (l: keyof Text) => same.map((i) => i.how[l]).join(' ');
    const parts = same.flatMap((i) => i.parts ?? []);
    const tr = new Trace().from(...same).src(...same.flatMap((i) => i.sources));
    return {
      ...first,
      ...tr.line(
        amount,
        first.label,
        w(
          `${words('en')} Together: ${chf(Math.abs(amount))}.`,
          `${words('fr')} Ensemble${NB}: ${chf(Math.abs(amount))}.`,
          `${words('de')} Zusammen: ${chf(Math.abs(amount))}.`,
          `${words('it')} In totale: ${chf(Math.abs(amount))}.`,
        ),
      ),
      ...(parts.length ? { parts } : {}),
    };
  });
}

/** What the result says about any business (four languages: the dashboard shows them). */
export const BUSINESS_SAID = {
  asGiven: w(
    'Self-employment: Taxpresso adds up your accounts or records line by line, as you gave them. It doesn’t check them: depreciation, provisions and private shares are yours to get right.',
    `Activité indépendante${NB}: Taxpresso additionne vos comptes ou relevés ligne par ligne, tels que vous les avez donnés. Il ne les vérifie pas${NB}: les amortissements, les provisions et les parts privées restent votre affaire.`,
    'Selbständige Erwerbstätigkeit: Taxpresso zählt deinen Abschluss oder deine Aufzeichnungen Zeile für Zeile zusammen, so wie du sie gegeben hast. Es prüft sie nicht: Für Abschreibungen, Rückstellungen und Privatanteile bist du verantwortlich.',
    'Attività indipendente: Taxpresso somma i tuoi conti o le tue registrazioni riga per riga, come li hai dati. Non li verifica: ammortamenti, accantonamenti e quote private restano una tua responsabilità.',
  ),
  noAccounts: w(
    'Self-employment: your accounts aren’t in yet, so your business’s result isn’t counted, nor your own AVS contributions and any losses of earlier years.',
    `Activité indépendante${NB}: vos comptes ne sont pas encore là, le résultat de votre activité n’est donc pas compté, ni vos propres cotisations AVS et d’éventuelles pertes antérieures.`,
    'Selbständige Erwerbstätigkeit: Dein Abschluss fehlt noch, darum zählen weder das Ergebnis deines Geschäfts noch deine eigenen AHV-Beiträge und allfällige frühere Verluste.',
    'Attività indipendente: i tuoi conti non ci sono ancora, quindi non sono contati né il risultato della tua attività né i tuoi contributi AVS e le eventuali perdite precedenti.',
  ),
  noAvs: w(
    'Self-employment: your own AVS/AI/APG contributions aren’t in yet, so they are not deducted. The compensation fund’s statement shows them.',
    `Activité indépendante${NB}: vos propres cotisations AVS/AI/APG ne sont pas encore là, elles ne sont donc pas déduites. Le relevé de la caisse de compensation les indique.`,
    'Selbständige Erwerbstätigkeit: Deine eigenen AHV/IV/EO-Beiträge fehlen noch, darum sind sie nicht abgezogen. Sie stehen auf der Abrechnung der Ausgleichskasse.',
    'Attività indipendente: i tuoi contributi AVS/AI/IPG non ci sono ancora, quindi non sono dedotti. Li indica il conteggio della cassa di compensazione.',
  ),
  noBalance: w(
    'Self-employment: no assets and debts of the business are given, so no business wealth is counted.',
    `Activité indépendante${NB}: aucun actif ni passif de l’activité n’est donné, aucune fortune commerciale n’est donc comptée.`,
    'Selbständige Erwerbstätigkeit: Vermögen und Schulden des Geschäfts sind nicht angegeben, darum zählt kein Geschäftsvermögen.',
    'Attività indipendente: non sono indicati né attivi né debiti dell’attività, quindi non è contata alcuna sostanza commerciale.',
  ),
  // Business accounts and securities belong in the securities list, marked as the business's, and
  // come off its own lines (ch-2026-ifd-instructions-personnes-physiques p. 2, Séparation des
  // rendements de capitaux; each canton's guide says the same for the wealth).
  bank: w(
    'The bank accounts and securities of your business are in its balance sheet. Don’t add their statements to your private documents, or they count twice. On the return itself they go in the securities list, marked as the business’s, and their value and income come off the business’s lines: the tax stays the same.',
    'Les comptes bancaires et les titres de votre activité sont dans son bilan. N’ajoutez pas leurs relevés à vos documents privés, sinon ils comptent deux fois. Dans la déclaration elle-même, ils vont dans l’état des titres, marqués comme commerciaux, et leur valeur et leur rendement se déduisent des lignes de l’activité\u00a0: l’impôt reste le même.',
    'Die Bankkonten und Wertschriften deines Geschäfts stehen in seiner Bilanz. Füge ihre Auszüge nicht zu deinen privaten Dokumenten hinzu, sonst zählen sie doppelt. In der Steuererklärung selbst kommen sie ins Wertschriftenverzeichnis, als geschäftlich bezeichnet, und ihr Wert und Ertrag gehen von den Zeilen des Geschäfts ab: Die Steuer bleibt gleich.',
    'I conti bancari e i titoli della tua attività sono nel suo bilancio. Non aggiungere i loro estratti ai tuoi documenti privati, altrimenti contano due volte. Nella dichiarazione stessa vanno nell’elenco dei titoli, indicati come commerciali, e il loro valore e reddito si deducono dalle righe dell’attività: l’imposta resta la stessa.',
  ),
  allowances: w(
    'Family allowances that the compensation fund pays you directly are income too. Taxpresso reads them from the fund’s statement.',
    'Les allocations familiales que la caisse de compensation vous verse directement sont aussi un revenu. Taxpresso les lit sur le relevé de la caisse.',
    'Familienzulagen, die dir die Ausgleichskasse direkt auszahlt, sind auch Einkommen. Taxpresso liest sie von der Abrechnung der Kasse.',
    'Anche gli assegni familiari che la cassa di compensazione ti versa direttamente sono reddito. Taxpresso li legge dal conteggio della cassa.',
  ),
  lossesDiffer: w(
    'Your losses of earlier years differ between the two taxes. Taxpresso takes each tax’s own losses; the line of the return shows the figure for the canton’s tax.',
    `Vos pertes antérieures diffèrent entre les deux impôts. Taxpresso prend celles de chaque impôt${NB}; la ligne de la déclaration montre le montant pour l’impôt cantonal.`,
    'Deine früheren Verluste sind in den beiden Steuern verschieden hoch. Taxpresso nimmt für jede Steuer ihre eigenen; die Zeile der Steuererklärung zeigt den Betrag für die Kantonssteuer.',
    'Le tue perdite precedenti sono diverse nelle due imposte. Taxpresso prende quelle di ogni imposta; la riga della dichiarazione mostra l’importo per l’imposta cantonale.',
  ),
  losses3a: w(
    'Pillar 3a without a pension fund: no document of your canton says whether losses of earlier years lower the income that the 20 % is taken of. Taxpresso leaves them out. If you pay in close to the limit, ask the tax office first.',
    `Pilier 3a sans caisse de pension${NB}: aucun document de votre canton ne dit si les pertes antérieures réduisent le revenu sur lequel se calculent les 20${NB}%. Taxpresso n’en tient pas compte. Si vous versez un montant proche de la limite, demandez d’abord à l’administration fiscale.`,
    'Säule 3a ohne Pensionskasse: Kein Dokument deines Kantons sagt, ob frühere Verluste das Einkommen senken, von dem die 20 % gelten. Taxpresso lässt sie weg. Wenn du nahe an die Grenze einzahlst, frag zuerst das Steueramt.',
    'Pilastro 3a senza cassa pensione: nessun documento del tuo Cantone dice se le perdite precedenti riducono il reddito su cui si calcola il 20 %. Taxpresso non ne tiene conto. Se versi un importo vicino al limite, chiedi prima all’ufficio di tassazione.',
  ),
  lossCarried: w(
    'Nothing is left to tax this year after your business loss, so there is no income tax. Your assessment will say how much of the loss you can carry to the next seven years: keep it for next year’s return.',
    `Après votre perte commerciale, il ne reste rien à imposer cette année${NB}: pas d’impôt sur le revenu. Votre taxation dira quelle part de la perte vous pouvez reporter sur les sept années suivantes${NB}: gardez-la pour la déclaration de l’an prochain.`,
    'Nach deinem Geschäftsverlust bleibt dieses Jahr nichts zu versteuern, also keine Einkommenssteuer. Deine Veranlagung sagt, wie viel vom Verlust du auf die nächsten sieben Jahre übertragen kannst: Behalte sie für die Steuererklärung vom nächsten Jahr.',
    'Dopo la perdita della tua attività quest’anno non resta nulla da tassare, quindi nessuna imposta sul reddito. La tua tassazione dirà quanta parte della perdita puoi riportare sui sette anni seguenti: conservala per la dichiarazione dell’anno prossimo.',
  ),
} as const satisfies Record<string, Words>;

/** A business beside a salary: which line it is on, and the other one. */
const sideSaid = (side: string, main: string): Words =>
  w(
    `You have a salary too, so your business is on line ${side}, for a side occupation. If it is your main occupation, write it on line ${main} instead: the tax is the same.`,
    `Vous avez aussi un salaire${NB}: votre activité indépendante est donc à la ligne ${side}, celle d’une activité accessoire. Si c’est votre activité principale, inscrivez-la plutôt à la ligne ${main}${NB}: l’impôt est le même.`,
    `Du hast auch einen Lohn, darum steht dein Geschäft auf Zeile ${side}, der für einen Nebenerwerb. Wenn es dein Haupterwerb ist, trag es stattdessen auf Zeile ${main} ein: Die Steuer ist dieselbe.`,
    `Hai anche un salario, quindi la tua attività è alla riga ${side}, quella di un’attività accessoria. Se è la tua attività principale, scrivila invece alla riga ${main}: l’imposta è la stessa.`,
  );

/** Why a business isn't prepared (fail closed), from the rest of the household. */
export const BUSINESS_REFUSED = {
  year: w(
    'Self-employment: Taxpresso has your canton’s rules on it for the tax year 2026 only, so no tax is computed.',
    `Activité indépendante${NB}: Taxpresso n’a les règles de votre canton que pour l’année fiscale 2026, aucun impôt n’est donc calculé.`,
    'Selbständige Erwerbstätigkeit: Taxpresso hat die Regeln deines Kantons dazu nur für das Steuerjahr 2026, darum wird keine Steuer berechnet.',
    'Attività indipendente: Taxpresso ha le regole del tuo Cantone solo per l’anno fiscale 2026, quindi non è calcolata alcuna imposta.',
  ),
} as const satisfies Record<string, Words>;

const add = (list: readonly Text[], more: readonly Text[]) => [
  ...list,
  ...more.filter((m) => !list.some((x) => x.en === m.en)),
];

const hasBusiness = (p: PersonInput) =>
  p.business !== undefined || p.selfEmploymentProfit !== undefined;

/** A person as the engine reads them when their business can't be prepared. */
function withoutBusiness(p: PersonInput): PersonInput {
  const rest = { ...p };
  delete rest.business;
  delete rest.selfEmploymentProfit;
  return rest;
}

/** Why the household's businesses are outside the simple case; empty when they aren't. */
export function businessRefusals<C>(input: HouseholdInput<C>): Text[] {
  const own = input.people.filter(hasBusiness);
  if (!own.length) return [];
  return add(
    own.flatMap((p) => p.business?.refused ?? []),
    input.taxYear !== BUSINESS_TAX_YEAR ? [BUSINESS_REFUSED.year] : [],
  ).filter((x, i, all) => all.findIndex((y) => y.en === x.en) === i);
}

/**
 * A canton's return for a household with a business of its own, or without: `compute` is the
 * canton's engine, which reads each person's business through `businessOf` and puts its lines on
 * its return. Outside the simple case no tax is computed, with the reasons; within it, the result
 * says how the business was counted, and what of it is not in yet.
 */
export function businessReturn<C, R extends TaxResult>(
  input: HouseholdInput<C>,
  law: SelfEmploymentLaw,
  compute: (input: HouseholdInput<C>) => R,
): R {
  if (!input.people.some(hasBusiness)) return compute(input);
  const refused = businessRefusals(input);
  if (refused.length) {
    const r = compute({ ...input, people: input.people.map(withoutBusiness) });
    return {
      ...r,
      icc: null,
      ifd: null,
      total: null,
      notCounted: [],
      unverifiedRules: [],
      unsupported: add(refused, r.unsupported),
    };
  }
  const r = compute(input);
  const said = businessSaid(input, law, r.icc !== null && r.icc.netIncome.amount <= 0);
  if (!r.icc) return { ...r, notCounted: add(r.notCounted, said.notCounted) };
  return {
    ...r,
    assumptions: add(r.assumptions, said.assumptions),
    notCounted: add(r.notCounted, said.notCounted),
    unverifiedRules: add(r.unverifiedRules, said.unverified),
  };
}

/** What the result says about the household's businesses. */
function businessSaid<C>(input: HouseholdInput<C>, law: SelfEmploymentLaw, nothingLeft: boolean) {
  const assumptions: Text[] = [];
  const notCounted: Text[] = [];
  const unverified: Text[] = [];
  for (const p of input.people) {
    const f = businessOf(law, p, input.taxYear);
    if (!f) continue;
    const { year } = f;
    const { cantonal, federal } = year.priorLosses;
    const prior = cantonal.amount > 0 || federal.amount > 0;
    if (!f.known) {
      notCounted.push(BUSINESS_SAID.noAccounts);
      continue;
    }
    if (!f.rough) {
      assumptions.push(BUSINESS_SAID.asGiven, BUSINESS_SAID.bank);
      if (!year.hasAvs) notCounted.push(BUSINESS_SAID.noAvs);
      if (!year.hasBalance) notCounted.push(BUSINESS_SAID.noBalance);
    }
    assumptions.push(BUSINESS_SAID.allowances);
    if (f.side && law.lines.side) {
      assumptions.push(sideSaid(law.lines.side[f.person], law.lines.main[f.person]));
    }
    if (prior) {
      if ((!law.lines.losses || law.oneAmount) && cantonal.amount !== federal.amount) {
        assumptions.push(BUSINESS_SAID.lossesDiffer);
      }
      if (law.lossesOpen) unverified.push(law.lossesOpen);
      const fund =
        p.hasPensionFund ?? p.employments?.some((e) => (e.pensionFund?.value ?? 0) > 0) ?? false;
      if (!law.lossesLower3a && !law.lossesKeep3a && !fund && (p.pillar3a?.value ?? 0) > 0) {
        unverified.push(BUSINESS_SAID.losses3a);
      }
    }
    if (nothingLeft && (prior || year.result.amount < 0)) {
      notCounted.push(BUSINESS_SAID.lossCarried);
    }
    assumptions.push(...(law.notes ?? []));
  }
  return { assumptions, notCounted, unverified };
}
