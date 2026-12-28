// The cantons Taxpresso prepares a return for (docs/design/cantons.md, section 2): for each, its
// rules (packages/rules-<c>), its questionnaire (data/<c>/<year>) and its communes, and the questions
// every canton shares, which are all Taxpresso asks until it knows the canton. The canton is the
// answer to the first question (profile.canton); one tax year has one canton.
import {
  filing as genevaFiling,
  type CopyLabels,
  type FormItem,
  type FormMap,
} from '@taxpresso/filing-ge';
import { filing as aargauFiling } from '@taxpresso/filing-ag';
import { filing as bernFiling } from '@taxpresso/filing-be';
import { filing as baselLandFiling } from '@taxpresso/filing-bl';
import { filing as valaisFiling } from '@taxpresso/filing-vs';
import { filing as vaudFiling } from '@taxpresso/filing-vd';
import { filing as baselFiling } from '@taxpresso/filing-bs';
import { filing as fribourgFiling } from '@taxpresso/filing-fr';
import { filing as juraFiling } from '@taxpresso/filing-ju';
import { filing as lucerneFiling } from '@taxpresso/filing-lu';
import { filing as neuchatelFiling } from '@taxpresso/filing-ne';
import { filing as stGallenFiling } from '@taxpresso/filing-sg';
import { filing as solothurnFiling } from '@taxpresso/filing-so';
import { filing as thurgauFiling } from '@taxpresso/filing-tg';
import { filing as ticinoFiling } from '@taxpresso/filing-ti';
import { filing as zugFiling } from '@taxpresso/filing-zg';
import { filing as zurichFiling } from '@taxpresso/filing-zh';
import type { Fact, FactValue, KeyRegistry, Ledger, VaultDocument } from '@taxpresso/ledger';
import type { CantonPlan } from '@taxpresso/optimizer';
import {
  agQuestionnaire2026,
  beQuestionnaire2026,
  blQuestionnaire2026,
  bsQuestionnaire2026,
  frQuestionnaire2026,
  GE_QUESTIONNAIRE_YEARS,
  geQuestionnaire,
  juQuestionnaire2026,
  luQuestionnaire2026,
  neQuestionnaire2026,
  sgQuestionnaire2026,
  soQuestionnaire2026,
  tgQuestionnaire2026,
  QuestionnaireEngine,
  sharedQuestionnaire,
  tiQuestionnaire2026,
  vdQuestionnaire2026,
  vsQuestionnaire2026,
  zgQuestionnaire2026,
  zhQuestionnaire2026,
  type QuestionnaireFile,
} from '@taxpresso/questionnaire';
import {
  cantonInputFromFacts,
  isSupportedCanton,
  KEYS_CANTON_2026,
  type LumpSumLaw,
  type OwnHomeLaw,
  type SelfEmploymentLaw,
  KEYS_HOUSEHOLD_2026,
  SUPPORTED_CANTONS,
  type CantonAnswer,
  type CantonCode,
  type CantonFiling,
  type CantonLedgerInput,
  type CantonLedgerReading,
  type CantonRules,
  type CantonTerms,
  type HouseholdInput,
  type PartYearLaw,
  type ResultView,
  type SupportedCanton,
  type TaxResult,
  type Text,
} from '@taxpresso/rules-ch';
import {
  COMMUNES_2026,
  computeReturn as genevaReturn,
  engineInputFromFacts,
  rules as genevaRules,
  view as genevaView,
} from '@taxpresso/rules-ge';
import {
  communeOptions,
  NOTE_VALUABLES,
  zhParamsFor,
  rules as zurichRules,
  view as zurichView,
  ZH_TERMS,
  ZURICH_READING,
  type ZhTaxResult,
  type ZurichCantonal,
} from '@taxpresso/rules-zh';
import {
  BE_TERMS,
  beParamsFor,
  BERN_READING,
  communeOptions as bernCommunes,
  rules as bernRules,
  view as bernView,
  type BernCantonal,
  type BeTaxResult,
} from '@taxpresso/rules-be';
import {
  BASEL_LAND_READING,
  BL_TERMS,
  blParamsFor,
  communeOptions as baselLandCommunes,
  NOTE_VALUABLES as BL_NOTE_VALUABLES,
  rules as baselLandRules,
  view as baselLandView,
  type BaselLandCantonal,
  type BlTaxResult,
} from '@taxpresso/rules-bl';
import {
  communeOptions as vaudCommunes,
  NOTE_VALUABLES as VAUD_VALUABLES,
  rules as vaudRules,
  VAUD_READING,
  vdParamsFor,
  view as vaudView,
  VD_TERMS,
  type VaudCantonal,
  type VdTaxResult,
} from '@taxpresso/rules-vd';
import {
  communeOptions as valaisCommunes,
  NOTE_VALUABLES as VS_NOTE_VALUABLES,
  rules as valaisRules,
  VALAIS_READING,
  view as valaisView,
  VS_TERMS,
  vsParamsFor,
  type ValaisCantonal,
  type VsTaxResult,
} from '@taxpresso/rules-vs';
import {
  communeOptions as thurgauCommunes,
  NOTE_VALUABLES as TG_NOTE_VALUABLES,
  rules as thurgauRules,
  TG_TERMS,
  tgParamsFor,
  THURGAU_READING,
  view as thurgauView,
  type TgTaxResult,
  type ThurgauCantonal,
} from '@taxpresso/rules-tg';
import {
  BASEL_READING,
  BS_TERMS,
  bsParamsFor,
  communeOptions as baselCommunes,
  NOTE_VALUABLES as BASEL_VALUABLES,
  rules as baselRules,
  view as baselView,
  type BaselCantonal,
  type BsTaxResult,
} from '@taxpresso/rules-bs';
import {
  communeOptions as zugCommunes,
  NOTE_VALUABLES as ZG_NOTE_VALUABLES,
  rules as zugRules,
  view as zugView,
  ZG_TERMS,
  zgParamsFor,
  ZUG_READING,
  type ZgTaxResult,
  type ZugCantonal,
} from '@taxpresso/rules-zg';
import {
  communeOptions as lucerneCommunes,
  LU_TERMS,
  LUCERNE_READING,
  luParamsFor,
  NOTE_VALUABLES as LU_NOTE_VALUABLES,
  rules as lucerneRules,
  view as lucerneView,
  type LucerneCantonal,
  type LuTaxResult,
} from '@taxpresso/rules-lu';
import {
  communeOptions as stGallenCommunes,
  NOTE_VALUABLES as SG_NOTE_VALUABLES,
  rules as stGallenRules,
  SG_TERMS,
  sgParamsFor,
  ST_GALLEN_READING,
  view as stGallenView,
  type SgTaxResult,
  type StGallenCantonal,
} from '@taxpresso/rules-sg';
import {
  communeOptions as fribourgCommunes,
  FR_TERMS,
  FRIBOURG_READING,
  frParamsFor,
  NOTE_VALUABLES as FR_NOTE_VALUABLES,
  rules as fribourgRules,
  view as fribourgView,
  type FribourgCantonal,
  type FrTaxResult,
} from '@taxpresso/rules-fr';
import {
  communeOptions as ticinoCommunes,
  NOTE_VALUABLES as TI_NOTE_VALUABLES,
  rules as ticinoRules,
  TI_TERMS,
  TICINO_READING,
  tiParamsFor,
  view as ticinoView,
  type TicinoCantonal,
  type TiTaxResult,
} from '@taxpresso/rules-ti';
import {
  communeOptions as juraCommunes,
  JU_TERMS,
  juParamsFor,
  type JuTaxResult,
  JURA_READING,
  type JuraCantonal,
  NOTE_VALUABLES as JU_NOTE_VALUABLES,
  rules as juraRules,
  view as juraView,
} from '@taxpresso/rules-ju';
import {
  AARGAU_READING,
  AG_TERMS,
  agParamsFor,
  communeOptions as aargauCommunes,
  NOTE_VALUABLES as AG_NOTE_VALUABLES,
  rules as aargauRules,
  view as aargauView,
  type AargauCantonal,
  type AgTaxResult,
} from '@taxpresso/rules-ag';
import {
  communeOptions as neuchatelCommunes,
  NE_TERMS,
  neParamsFor,
  NEUCHATEL_READING,
  NOTE_VALUABLES as NE_NOTE_VALUABLES,
  rules as neuchatelRules,
  view as neuchatelView,
  type NeTaxResult,
  type NeuchatelCantonal,
} from '@taxpresso/rules-ne';
import {
  communeOptions as solothurnCommunes,
  NOTE_VALUABLES as SO_NOTE_VALUABLES,
  rules as solothurnRules,
  SO_TERMS,
  SOLOTHURN_READING,
  soParamsFor,
  view as solothurnView,
  type SolothurnCantonal,
  type SoTaxResult,
} from '@taxpresso/rules-so';
import { named } from './config.js';
import { movedKind, PART_YEAR_NOT_COMPUTED } from './moved.js';
import { movableWealth } from './wealth.js';

/** The language of each canton's forms: its questions reach the assistant in it, beside English. */
export const FORM_LANGUAGE: Readonly<Record<SupportedCanton, 'fr' | 'de' | 'it'>> = {
  GE: 'fr',
  ZH: 'de',
  BE: 'de',
  VD: 'fr',
  BS: 'de',
  BL: 'de',
  ZG: 'de',
  LU: 'de',
  SG: 'de',
  FR: 'fr',
  TI: 'it',
  AG: 'de',
  JU: 'fr',
  NE: 'fr',
  VS: 'fr',
  SO: 'de',
  TG: 'de',
};

/** A canton's name in the UI languages. */
export interface CantonName extends Text {
  de: string;
  it: string;
}

/** What a canton's tax is computed from: the values that count, for the tax year. */
export interface LedgerContext {
  taxYear: number;
  /** The ledger's current facts, without those of documents replaced or gone. */
  facts: readonly Fact[];
  /** The documents that count. */
  documents: readonly VaultDocument[];
  /** The people of the household. */
  people: readonly ('p1' | 'p2')[];
  /** Taxed at source, and nothing settles whether their home makes this return due (homeAtSourceOpen). */
  homeAtSourceOpen?: boolean;
}

/** The tax of the year from the ledger: null while answers it needs are missing. */
export interface LedgerEstimate {
  result: TaxResult | null;
  /** What must be answered before anything can be computed. */
  missing: Text[];
  /** How the ledger was read: what was left out or assumed. */
  notes: Text[];
}

/** What no amount can be taken for yet (alimony) is said first among what the tax doesn't count. */
const withLeftOut = <R extends Pick<TaxResult, 'notCounted'>>(result: R, leftOut: Text[]): R =>
  leftOut.length ? { ...result, notCounted: [...leftOut, ...result.notCounted] } : result;

/** A canton's filing side, with the shapes of the shared copy panel (@taxpresso/filing-ge). */
export type CantonFilingEntry = CantonFiling<FormMap<string>, FormItem, CopyLabels>;

export interface CantonEntry {
  code: SupportedCanton;
  name: CantonName;
  /** The canton's free official tax software, for "not supported" answers. */
  software: string;
  /** No document of ours says it is free: said to be the canton's own (Thurgau). */
  softwareNotSaidFree?: true;
  /** The canton's tax rules behind the canton interface (packages/rules-ch, canton.ts). */
  rules: {
    canton: CantonCode;
    taxYears: readonly number[];
    /**
     * What its documents say about a year of arrival from abroad or of departure abroad, when its
     * rules compute one. Geneva's has its own (./part-year.ts); absent elsewhere: no tax then.
     */
    partYear?: Pick<PartYearLaw, 'name' | 'rateTerm' | 'sources'>;
    /** The home its owners live in: the canton's law, where its rules compute it. */
    home?: OwnHomeLaw;
    /** Self-employment, the simple case: the canton's law, where its rules read a business. */
    business?: SelfEmploymentLaw;
    /** Lump sums from the 2nd pillar and pillar 3a, taxed apart: the canton's law and form line. */
    lumpSum?: Pick<
      LumpSumLaw<never, never>,
      'line' | 'form' | 'terms' | 'together' | 'source' | 'within'
    >;
  };
  /**
   * The tax years Taxpresso prepares for the canton (docs/design/tax-years.md): only years its
   * rules, its form map and its questions all cover, with that year's documents cited (a test
   * checks). Any other year fails closed: the canton question says it isn't available yet.
   */
  years: readonly number[];
  /** The canton's questionnaire for the year, or undefined while it has none. */
  questionnaire(taxYear: number): QuestionnaireFile | undefined;
  /** Every ledger key of the year: the canton question, the shared keys and the canton's own. */
  keys(taxYear: number): KeyRegistry;
  /** The communes the questionnaire offers, by the value stored for profile.commune. */
  communes(taxYear: number): { slug: string; name: string }[];
  /** For Claude, after "Answer: the name of the commune": what else the answer needs. */
  communeHint?: string;
  /**
   * For a return started before Taxpresso asked for the canton: the answers that only this canton
   * asks, in words, when there are some (then the return is taken as this canton's).
   */
  inferFrom?(ledger: Ledger): Text[];
  /** The tax of the year: the ledger read into the canton's household input, then its engine. */
  estimate(ctx: LedgerContext): LedgerEstimate;
  /** How its result reads in the generic views (compute_tax, the estimate card, the plans). */
  view: ResultView;
  /** The official form. */
  filing: CantonFilingEntry;
  /**
   * The official terms of the canton's form for the generic texts (final check, plans, copy
   * panel). Absent for Geneva, whose texts are the defaults everywhere.
   */
  terms?: CantonTerms;
  /**
   * Every canton but Geneva (whose engine reads its own input, with the état des titres): the
   * ledger read into the shared household input, with the canton's own part (`cantonal`).
   */
  household?(ctx: LedgerContext): CantonLedgerInput<unknown>;
  /** The commune of the answer, as the canton's engine takes it (the shared reading's). */
  communeOf?(answer: FactValue | undefined, taxYear: number): string | number | undefined;
  /**
   * How the plans run on the canton's engine (packages/optimizer, CantonPlan), and the commune they
   * assume when none is answered, in words. Absent for Geneva, whose engine the plans run directly.
   */
  plan?: CantonPlan & {
    communeName: Text;
    /** With `noTax`: why the canton's tax can't be computed for those years, in words. */
    noTaxText?: Text;
  };
  /** Tax at source and its TOU by Geneva's own rules (rules-ge); the others' are in rules-ch. */
  tou: boolean;
}

/**
 * The canton's rules read a business, one sole proprietorship per person: Geneva's own (annexe B),
 * and the cantons whose law gives where it goes (CantonRules.business).
 */
export const readsBusiness = (canton: Pick<CantonEntry, 'code' | 'rules'> | undefined): boolean =>
  canton?.code === 'GE' || canton?.rules.business !== undefined;

/**
 * A canton read through the shared ledger reading (rules-ch, cantonInputFromFacts) and computed by
 * its rules behind the canton interface: everything but its own answers is generic.
 * `valuables`: the note when the canton's form has its own lines for cash, gold and vehicles.
 */
export function sharedLedger<Cantonal extends object>(
  reading: CantonLedgerReading<Cantonal>,
  rules: CantonRules<Cantonal, TaxResult>,
  valuables?: Text,
): Pick<CantonEntry, 'estimate' | 'household' | 'communeOf'> {
  const household = (ctx: LedgerContext) =>
    cantonInputFromFacts(
      ctx.taxYear,
      ctx.facts,
      ctx.documents,
      {
        ...reading,
        partYear: rules.partYear !== undefined,
        ...(rules.home ? { home: rules.home } : {}),
        ...(ctx.homeAtSourceOpen ? { homeAtSourceOpen: true } : {}),
        ...(rules.business ? { business: rules.business } : {}),
        ...(rules.lumpSum ? { lumpSum: true } : {}),
      },
      movableWealth(ctx.taxYear, ctx.people, ctx.facts, ctx.documents, valuables),
    );
  return {
    household,
    communeOf: (answer, taxYear) => reading.commune(answer, taxYear),
    estimate(ctx) {
      const { input, missing, notes, leftOut } = household(ctx);
      const result = input ? withLeftOut(rules.computeReturn(input), leftOut) : null;
      return {
        result: result && (rules.partYear ? result : partYearRefused(result, ctx)),
        missing,
        notes,
      };
    },
  };
}

/**
 * A year of arrival from abroad or of departure abroad in a canton without rules for it
 * (CantonRules.partYear): the engine computes a whole year's tax, so none is shown, and why
 * (./moved.ts). Its questionnaire already says it is not supported.
 */
function partYearRefused(result: TaxResult, ctx: LedgerContext): TaxResult {
  const kind = movedKind(
    ctx.facts.find((f) => f.key === 'profile.moved' && f.status !== 'extracted')?.value,
  );
  if (!kind) return result;
  return {
    ...result,
    icc: null,
    ifd: null,
    total: null,
    notCounted: [],
    unverifiedRules: [],
    unsupported: [PART_YEAR_NOT_COMPUTED[kind], ...result.unsupported],
  };
}

/** An answer the user gave (stated), not a suggestion read from a document. */
const stated = (ledger: Ledger, key: string): FactValue | undefined => {
  const f = ledger.get(key);
  return f && f.status !== 'extracted' ? f.value : undefined;
};

const GENEVA: CantonEntry = {
  code: 'GE',
  name: { en: 'Geneva', fr: 'Genève', de: 'Genf', it: 'Ginevra' },
  software: 'GeTax',
  rules: genevaRules,
  // The rules (rules-ge, 2025 published, 2026 with Geneva's 2025 scales flagged), the form maps
  // (filing-ge, FORM_2025 and FORM_2026) and the questions (data/ge/2026, taxYears) of both years.
  years: [2025, 2026],
  questionnaire: (taxYear) =>
    GE_QUESTIONNAIRE_YEARS.includes(taxYear) ? geQuestionnaire(taxYear) : undefined,
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...genevaRules.keys(taxYear) }),
  communes: () => COMMUNES_2026.map((c) => ({ slug: c.slug, name: c.name })),
  inferFrom(ledger) {
    const why: Text[] = [];
    const commune = stated(ledger, 'profile.commune');
    if (typeof commune === 'string' && COMMUNES_2026.some((c) => c.slug === commune)) {
      why.push({
        en: 'your commune is in Geneva',
        fr: 'votre commune est genevoise',
        de: 'deine Gemeinde liegt in Genf',
        it: 'il tuo comune è a Ginevra',
      });
    }
    if (stated(ledger, 'profile.moved') === 'within_geneva') {
      why.push({
        en: 'you moved within Geneva',
        fr: 'vous avez déménagé dans le canton',
        de: 'du bist innerhalb von Genf umgezogen',
        it: 'hai traslocato all’interno di Ginevra',
      });
    }
    if (['p1', 'p2'].some((p) => ledger.get('profile.tou', p as 'p1')?.status === 'stated')) {
      why.push({
        en: 'you answered about TOU',
        fr: 'vous avez répondu sur la TOU',
        de: 'du hast zur NOV (TOU) geantwortet',
        it: 'hai risposto sulla TOU',
      });
    }
    return why;
  },
  // Geneva's engine reads its own input, with the état des titres (@taxpresso/rules-ge).
  estimate(ctx) {
    const { input, missing, notes, leftOut } = engineInputFromFacts(
      ctx.taxYear,
      ctx.facts,
      ctx.documents,
    );
    return { result: input ? withLeftOut(genevaReturn(input), leftOut) : null, missing, notes };
  },
  view: genevaView,
  filing: genevaFiling,
  tou: true,
};

const ZURICH: CantonEntry = {
  code: 'ZH',
  name: { en: 'Zurich', fr: 'Zurich', de: 'Zürich', it: 'Zurigo' },
  software: 'ZHprivateTax',
  rules: zurichRules,
  // Its questions are 2026's only (data/<canton>/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? zhQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...zurichRules.keys(taxYear) }),
  communes: (taxYear) => communeOptions(taxYear),
  communeHint: ' (Uster and Turbenthal: the part too, as listed in the dashboard)',
  ...sharedLedger(ZURICH_READING, zurichRules, NOTE_VALUABLES),
  view: zurichView,
  filing: zurichFiling,
  terms: ZH_TERMS,
  plan: {
    computeReturn: (input) => zurichRules.computeReturn(input as HouseholdInput<ZurichCantonal>),
    incomeTax: (r) => zurichView.incomeTax(r as ZhTaxResult),
    // The City of Zurich, by its BFS number.
    defaultCommune: 261,
    communeName: {
      en: 'City of Zurich',
      fr: 'Ville de Zurich',
      it: 'Città di Zurigo',
      de: 'Stadt Zürich',
    },
    sources(taxYear) {
      // The documents a Zurich household's income tax rests on, for the year.
      const P = zhParamsFor(taxYear);
      return [
        P.incomeTariff.married.source,
        P.cantonalRate.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'zh_preview', communeDefault: 'zh_commune_default' },
    catchUpRule: 'zh-2026-guide-unterjaehrig p. 14',
  },
  tou: false,
};

const BERN: CantonEntry = {
  code: 'BE',
  name: { en: 'Bern', fr: 'Berne', de: 'Bern', it: 'Berna' },
  software: 'TaxMe-Online',
  rules: bernRules,
  // Its questions are 2026's only (data/<canton>/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? beQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...bernRules.keys(taxYear) }),
  communes: (taxYear) => bernCommunes(taxYear),
  // Form 4.1 takes cash, gold, vehicles and other valuables together: no note needed.
  ...sharedLedger(BERN_READING, bernRules),
  view: bernView,
  filing: bernFiling,
  terms: BE_TERMS,
  plan: {
    computeReturn: (input) => bernRules.computeReturn(input as HouseholdInput<BernCantonal>),
    incomeTax: (r) => bernView.incomeTax(r as BeTaxResult),
    // The City of Bern, by its BFS number.
    defaultCommune: 351,
    communeName: {
      en: 'City of Bern',
      fr: 'Ville de Berne',
      it: 'Città di Berna',
      de: 'Stadt Bern',
    },
    sources(taxYear) {
      // The documents a Bern household's income tax rests on, for the year.
      const P = beParamsFor(taxYear);
      return [
        P.incomeTariff.married.source,
        P.cantonalRate.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'be_preview', communeDefault: 'be_commune_default' },
    catchUpRule: 'be-na-deductions-taxinfo-saeule-3a (3)',
  },
  tou: false,
};

const BASEL_LAND: CantonEntry = {
  code: 'BL',
  name: {
    en: 'Basel-Landschaft',
    fr: 'Bâle-Campagne',
    de: 'Basel-Landschaft',
    it: 'Basilea Campagna',
  },
  software: 'E-Tax BL',
  rules: baselLandRules,
  // Its questions are 2026's only (data/<canton>/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? blQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...baselLandRules.keys(taxYear) }),
  communes: (taxYear) => baselLandCommunes(taxYear),
  // Page 4 has lines of its own for cash and gold (805) and vehicles (815): say they are together.
  ...sharedLedger(BASEL_LAND_READING, baselLandRules, BL_NOTE_VALUABLES),
  view: baselLandView,
  filing: baselLandFiling,
  terms: BL_TERMS,
  plan: {
    computeReturn: (input) =>
      baselLandRules.computeReturn(input as HouseholdInput<BaselLandCantonal>),
    incomeTax: (r) => baselLandView.incomeTax(r as BlTaxResult),
    // Liestal, the capital, by its name (the canton's table has no BFS numbers).
    defaultCommune: 'Liestal',
    communeName: { en: 'Liestal', fr: 'Liestal', it: 'Liestal', de: 'Liestal' },
    sources(taxYear) {
      // The documents a Basel-Landschaft household's income tax rests on, for the year.
      const P = blParamsFor(taxYear);
      return [
        P.income.source,
        P.multiplier.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'bl_preview', communeDefault: 'bl_commune_default' },
    catchUpRule: 'bl-2026-wegleitung p. 31',
  },
  tou: false,
};

const VAUD: CantonEntry = {
  code: 'VD',
  name: { en: 'Vaud', fr: 'Vaud', de: 'Waadt', it: 'Vaud' },
  software: 'VaudTax',
  rules: vaudRules,
  // Its questions are 2026's only (data/<canton>/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? vdQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...vaudRules.keys(taxYear) }),
  communes: (taxYear) => vaudCommunes(taxYear),
  // The return has its own lines for cash and gold (420) and vehicles (430): the note says so.
  ...sharedLedger(VAUD_READING, vaudRules, VAUD_VALUABLES),
  view: vaudView,
  filing: vaudFiling,
  terms: VD_TERMS,
  plan: {
    computeReturn: (input) => vaudRules.computeReturn(input as HouseholdInput<VaudCantonal>),
    incomeTax: (r) => vaudView.incomeTax(r as VdTaxResult),
    // Lausanne, by its slug (the official tables carry no federal number).
    defaultCommune: 'lausanne',
    communeName: { en: 'Lausanne', fr: 'Lausanne', it: 'Losanna', de: 'Lausanne' },
    sources(taxYear) {
      // The documents a Vaud household's income tax rests on, for the year.
      const P = vdParamsFor(taxYear);
      return [
        P.incomeScale.source,
        P.cantonalCoefficient.source,
        P.lrippReductionBp.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'vd_preview', communeDefault: 'vd_commune_default' },
    catchUpRule: 'vd-2026-law-li p. 22 (art. 37 al. 1 let. e)',
  },
  tou: false,
};

const BASEL: CantonEntry = {
  code: 'BS',
  name: { en: 'Basel-Stadt', fr: 'Bâle-Ville', de: 'Basel-Stadt', it: 'Basilea Città' },
  // The canton's official software, in the eSteuern.BS portal (bs-2025-efiling-baltax-tipps p. 1).
  software: 'BalTax Online',
  rules: baselRules,
  // Its questions are 2026's only (data/<canton>/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? bsQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...baselRules.keys(taxYear) }),
  communes: (taxYear) => baselCommunes(taxYear),
  // Line 835 takes cash, precious metals and other assets together; a vehicle of daily use is
  // tax-free there, which the shared reading can't tell: the note says so.
  ...sharedLedger(BASEL_READING, baselRules, BASEL_VALUABLES),
  view: baselView,
  filing: baselFiling,
  terms: BS_TERMS,
  plan: {
    computeReturn: (input) => baselRules.computeReturn(input as HouseholdInput<BaselCantonal>),
    incomeTax: (r) => baselView.incomeTax(r as BsTaxResult),
    // The city of Basel, by its name (no document gives Basel-Stadt's federal commune numbers).
    defaultCommune: 'Basel',
    communeName: {
      en: 'City of Basel',
      fr: 'Ville de Bâle',
      it: 'Città di Basilea',
      de: 'Stadt Basel',
    },
    sources(taxYear) {
      // The documents a Basel-Stadt household's income tax rests on, for the year.
      const P = bsParamsFor(taxYear);
      return [
        P.income.B.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'bs_preview', communeDefault: 'bs_commune_default' },
    catchUpRule: 'bs-2026-guide-wegleitung-b p. 34',
  },
  tou: false,
};

const ZUG: CantonEntry = {
  code: 'ZG',
  name: { en: 'Zug', fr: 'Zoug', de: 'Zug', it: 'Zugo' },
  // eTax.zug, the canton's online return, in the browser with an AGOV login (zg-na-efiling-etax-zug).
  software: 'eTax.zug',
  rules: zugRules,
  // Its questions are 2026's only (data/<canton>/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? zgQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...zugRules.keys(taxYear) }),
  communes: (taxYear) => zugCommunes(taxYear),
  // Form K has lines of its own for cash and gold (601) and vehicles (604): say they are together.
  ...sharedLedger(ZUG_READING, zugRules, ZG_NOTE_VALUABLES),
  view: zugView,
  filing: zugFiling,
  terms: ZG_TERMS,
  plan: {
    computeReturn: (input) => zugRules.computeReturn(input as HouseholdInput<ZugCantonal>),
    incomeTax: (r) => zugView.incomeTax(r as ZgTaxResult),
    // The town of Zug, the capital, by its name (the canton's table has no BFS numbers).
    defaultCommune: 'Zug',
    communeName: { en: 'Zug', fr: 'Zoug', it: 'Zugo', de: 'Zug' },
    sources(taxYear) {
      // The documents a Zug household's income tax rests on, for the year.
      const P = zgParamsFor(taxYear);
      return [
        P.income.source,
        P.canton.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'zg_preview', communeDefault: 'zg_commune_default' },
    catchUpRule: 'zg-2025-guide-wegleitung p. 36',
  },
  tou: false,
};

const LUCERNE: CantonEntry = {
  code: 'LU',
  name: { en: 'Lucerne', fr: 'Lucerne', de: 'Luzern', it: 'Lucerna' },
  // eSteuern.LU, the canton's online return, in the browser with your own eSteuern account and the
  // PersID and Zugangscode eFiling printed on your return (lu-2025-efiling-merkblatt-esteuern).
  software: 'eSteuern.LU',
  rules: lucerneRules,
  // Its questions are 2026's only (data/<canton>/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? luQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...lucerneRules.keys(taxYear) }),
  communes: (taxYear) => lucerneCommunes(taxYear),
  // Page 4 has lines of its own for cash and gold (404) and vehicles (412): say they are together.
  ...sharedLedger(LUCERNE_READING, lucerneRules, LU_NOTE_VALUABLES),
  view: lucerneView,
  filing: lucerneFiling,
  terms: LU_TERMS,
  plan: {
    computeReturn: (input) => lucerneRules.computeReturn(input as HouseholdInput<LucerneCantonal>),
    incomeTax: (r) => lucerneView.incomeTax(r as LuTaxResult),
    // The city of Lucerne, the capital, by its name (the canton's table has no BFS numbers).
    defaultCommune: 'Luzern',
    communeName: {
      en: 'City of Lucerne',
      fr: 'Ville de Lucerne',
      it: 'Città di Lucerna',
      de: 'Stadt Luzern',
    },
    sources(taxYear) {
      // The documents a Lucerne household's income tax rests on, for the year.
      const P = luParamsFor(taxYear);
      return [
        ...new Set([P.incomeTariff.single.source, P.incomeTariff.family.source]),
        P.stateUnits.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'lu_preview', communeDefault: 'lu_commune_default' },
    catchUpRule: 'lu-2026-deductions-steuerbuch-band1 p. 169 (§ 40 Nr. 5)',
  },
  tou: false,
};

const ST_GALLEN: CantonEntry = {
  code: 'SG',
  name: { en: 'St. Gallen', fr: 'Saint-Gall', de: 'St. Gallen', it: 'San Gallo' },
  // E-Tax SG, the canton's online return, in the browser with the cantonal E-Login on AGOV
  // (sg-na-efiling-etax-sg; sg-2025-efiling-faltblatt-etax).
  software: 'E-Tax SG',
  rules: stGallenRules,
  // Its questions are 2026's only (data/<canton>/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? sgQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...stGallenRules.keys(taxYear) }),
  communes: (taxYear) => stGallenCommunes(taxYear),
  // The return has lines of its own for cash and gold (30.2) and vehicles (30.4): say they are
  // together.
  ...sharedLedger(ST_GALLEN_READING, stGallenRules, SG_NOTE_VALUABLES),
  view: stGallenView,
  filing: stGallenFiling,
  terms: SG_TERMS,
  plan: {
    computeReturn: (input) =>
      stGallenRules.computeReturn(input as HouseholdInput<StGallenCantonal>),
    incomeTax: (r) => stGallenView.incomeTax(r as SgTaxResult),
    // The city of St. Gallen, the capital, by its name (the canton's table has no BFS numbers).
    defaultCommune: 'St. Gallen',
    communeName: {
      en: 'City of St. Gallen',
      fr: 'Ville de Saint-Gall',
      it: 'Città di San Gallo',
      de: 'Stadt St. Gallen',
    },
    sources(taxYear) {
      // The documents a St. Gallen household's income tax rests on, for the year.
      const P = sgParamsFor(taxYear);
      return [
        P.income.source,
        P.multiplier.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'sg_preview', communeDefault: 'sg_commune_default' },
    catchUpRule: 'sg-2026-guide-merkblatt-unterjaehrig p. 4 (13.1)',
  },
  tou: false,
};

const FRIBOURG: CantonEntry = {
  code: 'FR',
  name: { en: 'Fribourg', fr: 'Fribourg', de: 'Freiburg', it: 'Friburgo' },
  // FriTax, the SCC's free program installed on the computer, the only one that files
  // electronically (fr-2025-fritax-accueil; fr-na-efiling-ordonnance-631-15 art. 2 al. 2). A desktop
  // program: no browser filling, the copy panel is the way (@taxpresso/filing-fr).
  software: 'FriTax',
  rules: fribourgRules,
  // Its questions are 2026's only (data/fr/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? frQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...fribourgRules.keys(taxYear) }),
  communes: (taxYear) => fribourgCommunes(taxYear),
  // The return has codes of its own for cash and gold (3.230) and vehicles (3.510): say they are
  // together.
  ...sharedLedger(FRIBOURG_READING, fribourgRules, FR_NOTE_VALUABLES),
  view: fribourgView,
  filing: fribourgFiling,
  terms: FR_TERMS,
  plan: {
    computeReturn: (input) =>
      fribourgRules.computeReturn(input as HouseholdInput<FribourgCantonal>),
    incomeTax: (r) => fribourgView.incomeTax(r as FrTaxResult),
    // The city of Fribourg, the capital, by its BFS number.
    defaultCommune: 2196,
    communeName: {
      en: 'City of Fribourg',
      fr: 'Ville de Fribourg',
      it: 'Città di Friburgo',
      de: 'Stadt Freiburg',
    },
    sources(taxYear) {
      // The documents a Fribourg household's income tax rests on, for the year.
      const P = frParamsFor(taxYear);
      return [
        P.incomeScale.source,
        P.coefficients.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'fr_preview', communeDefault: 'fr_commune_default' },
    catchUpRule: 'fr-2025-law-licd-consolidee p. 23 (art. 34 al. 1 let. e)',
  },
  tou: false,
};

const TICINO: CantonEntry = {
  code: 'TI',
  name: { en: 'Ticino', fr: 'Tessin', de: 'Tessin', it: 'Ticino' },
  // eTax PF, the canton's free program for Windows, macOS and Linux (ti-2025-efiling-etax-pf;
  // ti-2025-guide-istruzioni-pf-pdf p. 8).
  software: 'eTax PF',
  rules: ticinoRules,
  // Its questions are 2026's only (data/ti/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? tiQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...ticinoRules.keys(taxYear) }),
  communes: (taxYear) => ticinoCommunes(taxYear).map((c) => ({ slug: c.slug, name: c.name })),
  // The return has lines of its own for cash and gold (29.2) and vehicles (29.4): say they are
  // together.
  ...sharedLedger(TICINO_READING, ticinoRules, TI_NOTE_VALUABLES),
  view: ticinoView,
  filing: ticinoFiling,
  terms: TI_TERMS,
  plan: {
    computeReturn: (input) => ticinoRules.computeReturn(input as HouseholdInput<TicinoCantonal>),
    incomeTax: (r) => ticinoView.incomeTax(r as TiTaxResult),
    // Lugano, the largest commune, by its name in the canton's table (which has no BFS numbers).
    defaultCommune: 'LUGANO',
    communeName: { en: 'Lugano', fr: 'Lugano', de: 'Lugano', it: 'Lugano' },
    sources(taxYear) {
      // The documents a Ticino household's income tax rests on, for the year.
      const P = tiParamsFor(taxYear);
      return [
        ...new Set([P.income.single.source, P.income.family.source]),
        P.amounts.coefficient.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'ti_preview', communeDefault: 'ti_commune_default' },
    catchUpRule: 'ti-2026-law-lt-640-100 p. 14 (art. 32 cpv. 1 lett. e)',
  },
  tou: false,
};

const AARGAU: CantonEntry = {
  code: 'AG',
  name: { en: 'Aargau', fr: 'Argovie', de: 'Aargau', it: 'Argovia' },
  software: 'eTAX AARGAU',
  rules: aargauRules,
  // Its questions are 2026's only (data/ag/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? agQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...aargauRules.keys(taxYear) }),
  communes: (taxYear) => aargauCommunes(taxYear),
  communeHint: ' as the canton’s list prints it (some carry the canton: "Brugg (AG)")',
  // The guide has lines of its own for cash and gold (20.2) and vehicles (20.5): the note says so.
  ...sharedLedger(AARGAU_READING, aargauRules, AG_NOTE_VALUABLES),
  view: aargauView,
  filing: aargauFiling,
  terms: AG_TERMS,
  plan: {
    computeReturn: (input) => aargauRules.computeReturn(input as HouseholdInput<AargauCantonal>),
    incomeTax: (r) => aargauView.incomeTax(r as AgTaxResult),
    // Aarau, the capital, by its name (the canton's list has no BFS numbers).
    defaultCommune: 'Aarau',
    communeName: { en: 'Aarau', fr: 'Aarau', it: 'Aarau', de: 'Aarau' },
    sources(taxYear) {
      // The documents an Aargau household's income tax rests on, for the year.
      const P = agParamsFor(taxYear);
      return [
        P.incomeTariff.source,
        P.cantonalRate.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'ag_preview', communeDefault: 'ag_commune_default' },
    catchUpRule: 'ag-na-law-steuergesetz p. 25 (§ 40 Abs. 1 lit. e)',
  },
  tou: false,
};

const JURA: CantonEntry = {
  code: 'JU',
  name: { en: 'Jura', fr: 'Jura', de: 'Jura', it: 'Giura' },
  // JuraTax: online on the canton's Guichet virtuel, signed with SwissID, or its free program for
  // Windows, macOS and Linux (ju-2025-efiling-juratax-online, ju-2025-efiling-juratax-logiciel).
  software: 'JuraTax',
  rules: juraRules,
  // Its questions are 2026's only (data/ju/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? juQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...juraRules.keys(taxYear) }),
  communes: (taxYear) => juraCommunes(taxYear),
  // The return has codes of its own for cash and gold, and vehicles: say they are together.
  ...sharedLedger(JURA_READING, juraRules, JU_NOTE_VALUABLES),
  view: juraView,
  filing: juraFiling,
  terms: JU_TERMS,
  plan: {
    computeReturn: (input) => juraRules.computeReturn(input as HouseholdInput<JuraCantonal>),
    incomeTax: (r) => juraView.incomeTax(r as JuTaxResult),
    // Delémont, the capital, by its BFS number.
    defaultCommune: 6711,
    communeName: { en: 'Delémont', fr: 'Delémont', it: 'Delémont', de: 'Delsberg' },
    sources(taxYear) {
      // The documents a Jura household's income tax rests on, for the year.
      const P = juParamsFor(taxYear);
      return [
        ...new Set([P.incomeScale.single.source, P.incomeScale.family.source]),
        P.stateRate.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'ju_preview', communeDefault: 'ju_commune_default' },
    catchUpRule: 'ju-2026-law-li p. 20 (art. 31 let. b)',
  },
  tou: false,
};

const NEUCHATEL: CantonEntry = {
  code: 'NE',
  name: { en: 'Neuchâtel', fr: 'Neuchâtel', de: 'Neuenburg', it: 'Neuchâtel' },
  // Clic&Tax, the canton's free program installed on the computer, whose return goes through the
  // Guichet unique (ne-na-efiling-clictax-page; ne-2025-guide-instructions-generales-pp p. 7).
  software: 'Clic&Tax',
  rules: neuchatelRules,
  // Its questions are 2026's only (data/ne/2026): 2025 is not offered yet (tax-years.md).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? neQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...neuchatelRules.keys(taxYear) }),
  communes: (taxYear) => neuchatelCommunes(taxYear),
  // The return has lines of its own for cash and gold (3.3) and vehicles (5.3): say they are
  // together.
  ...sharedLedger(NEUCHATEL_READING, neuchatelRules, NE_NOTE_VALUABLES),
  view: neuchatelView,
  filing: neuchatelFiling,
  terms: NE_TERMS,
  plan: {
    computeReturn: (input) =>
      neuchatelRules.computeReturn(input as HouseholdInput<NeuchatelCantonal>),
    incomeTax: (r) => neuchatelView.incomeTax(r as NeTaxResult),
    // The town of Neuchâtel, the capital, by its BFS number.
    defaultCommune: 6458,
    communeName: {
      en: 'Town of Neuchâtel',
      fr: 'Ville de Neuchâtel',
      it: 'Città di Neuchâtel',
      de: 'Stadt Neuenburg',
    },
    sources(taxYear) {
      // The documents a Neuchâtel household's income tax rests on, for the year.
      const P = neParamsFor(taxYear);
      return [
        P.incomeScale.source,
        P.coefficient.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'ne_preview', communeDefault: 'ne_commune_default' },
    catchUpRule: 'ne-na-law-lcdir p. 19 (art. 36 al. 1 let. f)',
  },
  tou: false,
};

const VALAIS: CantonEntry = {
  code: 'VS',
  name: { en: 'Valais', fr: 'Valais', de: 'Wallis', it: 'Vallese' },
  // VSTax, the canton's free program, which can send the return online (vs-2025-efiling-vstax).
  software: 'VSTax',
  rules: valaisRules,
  // Its first year (data/vs/2026; packages/rules-vs, VS_TAX_YEARS).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? vsQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...valaisRules.keys(taxYear) }),
  communes: (taxYear) => valaisCommunes(taxYear).map((c) => ({ slug: c.slug, name: c.name })),
  // The return has one line for cash, gold, vehicles and collections (3300): the note says so.
  ...sharedLedger(VALAIS_READING, valaisRules, VS_NOTE_VALUABLES),
  view: valaisView,
  filing: valaisFiling,
  terms: VS_TERMS,
  plan: {
    computeReturn: (input) => valaisRules.computeReturn(input as HouseholdInput<ValaisCantonal>),
    incomeTax: (r) => valaisView.incomeTax(r as VsTaxResult),
    // Sion, the capital, by its BFS number.
    defaultCommune: 6266,
    communeName: { en: 'Sion', fr: 'Sion', it: 'Sion', de: 'Sitten' },
    sources(taxYear) {
      // The documents a Valais household's income tax rests on, for the year.
      const P = vsParamsFor(taxYear);
      return [
        P.income.canton.source,
        P.income.communes.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'vs_preview', communeDefault: 'vs_commune_default' },
    catchUpRule: 'vs-2026-law-loi-fiscale p. 24 (art. 29 al. 1 let. f)',
  },
  tou: false,
};

const SOLOTHURN: CantonEntry = {
  code: 'SO',
  name: { en: 'Solothurn', fr: 'Soleure', de: 'Solothurn', it: 'Soletta' },
  // The canton's electronic channel (so-na-efiling-steuerverordnung-21-etax § 1, p. 1).
  software: 'eTax Solothurn',
  rules: solothurnRules,
  // Its first year (data/so/2026; packages/rules-so, SO_TAX_YEARS).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? soQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...solothurnRules.keys(taxYear) }),
  communes: (taxYear) => solothurnCommunes(taxYear),
  ...sharedLedger(SOLOTHURN_READING, solothurnRules, SO_NOTE_VALUABLES),
  view: solothurnView,
  filing: solothurnFiling,
  terms: SO_TERMS,
  plan: {
    computeReturn: (input) =>
      solothurnRules.computeReturn(input as HouseholdInput<SolothurnCantonal>),
    incomeTax: (r) => solothurnView.incomeTax(r as SoTaxResult),
    // The town of Solothurn, the capital, by its BFS number.
    defaultCommune: 2601,
    communeName: {
      en: 'Town of Solothurn',
      fr: 'Ville de Soleure',
      it: 'Città di Soletta',
      de: 'Stadt Solothurn',
    },
    sources(taxYear) {
      // The documents a Solothurn household's income tax rests on, for the year.
      const P = soParamsFor(taxYear);
      return [
        P.incomeTariff.source,
        P.cantonalRate.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'so_preview', communeDefault: 'so_commune_default' },
    catchUpRule: 'so-2026-law-steuergesetz p. 21 (§ 41 Abs. 1 Bst. i)',
  },
  tou: false,
};

const THURGAU: CantonEntry = {
  code: 'TG',
  name: { en: 'Thurgau', fr: 'Thurgovie', de: 'Thurgau', it: 'Turgovia' },
  // The canton's own program (docs/sources/tg/NOTES.md, Filing): its page couldn't be fetched, so
  // nothing more is said of it than its name.
  software: 'eFisc',
  softwareNotSaidFree: true,
  rules: thurgauRules,
  // Its first year (data/tg/2026; packages/rules-tg, TG_TAX_YEARS).
  years: [2026],
  questionnaire: (taxYear) => (taxYear === 2026 ? tgQuestionnaire2026() : undefined),
  keys: (taxYear) => ({ ...KEYS_CANTON_2026, ...thurgauRules.keys(taxYear) }),
  communes: (taxYear) => thurgauCommunes(taxYear),
  ...sharedLedger(THURGAU_READING, thurgauRules, TG_NOTE_VALUABLES),
  view: thurgauView,
  filing: thurgauFiling,
  terms: TG_TERMS,
  plan: {
    computeReturn: (input) => thurgauRules.computeReturn(input as HouseholdInput<ThurgauCantonal>),
    incomeTax: (r) => thurgauView.incomeTax(r as TgTaxResult),
    // Frauenfeld, the capital, by its BFS number.
    defaultCommune: 4566,
    communeName: { en: 'Frauenfeld', fr: 'Frauenfeld', it: 'Frauenfeld', de: 'Frauenfeld' },
    sources(taxYear) {
      // The documents a Thurgau household's income tax rests on, for the year.
      const P = tgParamsFor(taxYear);
      return [
        P.income.source,
        P.multiplier.source,
        P.communes.source,
        'ch-2026-ifd-progression-deductions p. 2, p. 4',
      ];
    },
    assumptions: { preview: 'tg_preview', communeDefault: 'tg_commune_default' },
    // Gaps in the 3a from 2025 on, bought in from 2026 (BVV 3 art. 7a and 7b).
    catchUpRule: 'tg-na-stp-34-16-saeule-3a-hoehe (9.)',
  },
  tou: false,
};

export const CANTONS: Readonly<Record<SupportedCanton, CantonEntry>> = {
  GE: GENEVA,
  ZH: ZURICH,
  BE: BERN,
  BL: BASEL_LAND,
  VD: VAUD,
  BS: BASEL,
  ZG: ZUG,
  LU: LUCERNE,
  SG: ST_GALLEN,
  FR: FRIBOURG,
  TI: TICINO,
  AG: AARGAU,
  JU: JURA,
  NE: NEUCHATEL,
  VS: VALAIS,
  SO: SOLOTHURN,
  TG: THURGAU,
};

/** What to call a canton's own program, for the assistant: "the canton's free software". */
export const ownSoftware = (canton: CantonEntry): string =>
  canton.softwareNotSaidFree ? 'the canton’s own software' : "the canton's free software";

/**
 * The code of a line as the canton's form prints it: '' where the codes are only the program's own
 * names (CantonFiling.unnumbered), which are never shown.
 */
export const printedCode = (canton: CantonEntry | undefined, code: string): string =>
  canton?.filing.unnumbered ? '' : code;

/**
 * Canton names in words, the last one joined by "and" or "or", in the registry's order: "Zurich,
 * Bern and Basel-Landschaft". For the texts that list the cantons, so a new canton needs no text.
 */
export function cantonNames(
  codes: readonly SupportedCanton[],
  join: 'and' | 'or',
  lang: 'en' | 'fr' | 'de' | 'it' = 'en',
): string {
  const names = codes.map((c) => CANTONS[c].name[lang]);
  const word = {
    and: { en: 'and', fr: 'et', de: 'und', it: 'e' },
    or: { en: 'or', fr: 'ou', de: 'oder', it: 'o' },
  }[join][lang];
  return names.length > 1
    ? `${names.slice(0, -1).join(', ')} ${word} ${names.at(-1)}`
    : names.join('');
}

/** The canton of the year being prepared, and how Taxpresso knows it. */
export interface CantonState {
  /** undefined: not answered yet. 'other': a canton Taxpresso doesn't cover yet. */
  answer: CantonAnswer | undefined;
  /** The canton whose return this is, when Taxpresso covers it for the year. */
  canton: CantonEntry | undefined;
  /**
   * A canton Taxpresso covers, but not for this tax year (CantonEntry.years): nothing is computed
   * for it, and the canton question says it isn't available yet (fail closed).
   */
  notOffered?: CantonEntry;
  /** answer: the user said so. earlier_answers: taken from answers only this canton asks. */
  from: 'answer' | 'earlier_answers' | 'none';
  /** With earlier_answers: which answers, in words. */
  because: Text[];
}

/** The questionnaire engines, one per canton and one for the questions every canton shares. */
export class CantonRegistry {
  readonly taxYear: number;
  /** The cantons Taxpresso prepares for this tax year (CantonEntry.years). */
  readonly offered: readonly SupportedCanton[];
  readonly #engines = new Map<string, QuestionnaireEngine>();
  /** Every key any canton of the year knows: what the ledger accepts (one year, one ledger). */
  readonly ledgerKeys: KeyRegistry;

  constructor(taxYear: number) {
    this.taxYear = taxYear;
    this.offered = SUPPORTED_CANTONS.filter((c) => CANTONS[c].years.includes(taxYear));
    this.ledgerKeys = mergeKeys([
      KEYS_CANTON_2026,
      ...this.offered.map((c) => CANTONS[c].keys(taxYear)),
    ]);
  }

  /** What the canton of the ledger's year is, from the answer or, before it, the other answers. */
  state(ledger: Ledger): CantonState {
    const answer = stated(ledger, 'profile.canton');
    if (isSupportedCanton(answer)) {
      // A canton Taxpresso covers, but not for this year: nothing of it applies (fail closed).
      if (!this.offered.includes(answer)) {
        return {
          answer,
          canton: undefined,
          notOffered: CANTONS[answer],
          from: 'answer',
          because: [],
        };
      }
      return { answer, canton: CANTONS[answer], from: 'answer', because: [] };
    }
    if (answer === 'other') return { answer, canton: undefined, from: 'answer', because: [] };
    for (const code of this.offered) {
      const because = CANTONS[code].inferFrom?.(ledger) ?? [];
      if (because.length) {
        return { answer: code, canton: CANTONS[code], from: 'earlier_answers', because };
      }
    }
    return { answer: undefined, canton: undefined, from: 'none', because: [] };
  }

  /** The keys of a canton's return; before the canton is known, the shared ones. */
  keys(canton: CantonEntry | undefined): KeyRegistry {
    return canton ? canton.keys(this.taxYear) : this.ledgerKeys;
  }

  /** The questionnaire of a canton; its own once it has one, else the questions every canton shares. */
  engine(canton: CantonEntry | undefined): QuestionnaireEngine {
    // Every read asks for the engine: the questionnaire file is parsed once, not on each call.
    const asked = canton?.code ?? 'shared';
    const known = this.#engines.get(`for:${asked}`);
    if (known) return known;
    // The questionnaires name the assistant as {assistant}: filled here, once, for every reader.
    const file = named(canton?.questionnaire(this.taxYear));
    const id = file && canton ? canton.code : 'shared';
    let engine = this.#engines.get(id);
    if (!engine) {
      engine =
        file && canton
          ? new QuestionnaireEngine(file, canton.keys(this.taxYear), canton.communes(this.taxYear))
          : // The shared questions read the shared keys: a canton may offer more values (Bern's
            // payments to political parties), which the shared question doesn't ask about. The
            // cantons not offered this year say so in the canton question.
            new QuestionnaireEngine(
              named(sharedQuestionnaire(this.taxYear, this.offered)),
              { ...this.ledgerKeys, ...KEYS_HOUSEHOLD_2026 },
              [],
            );
      this.#engines.set(id, engine);
    }
    this.#engines.set(`for:${asked}`, engine);
    return engine;
  }
}

/**
 * The keys of several registries together. A key two cantons both define must be the same key,
 * except for the values of a choice (each canton's communes), which are joined.
 */
export function mergeKeys(registries: readonly KeyRegistry[]): KeyRegistry {
  const out: Record<string, KeyRegistry[string]> = {};
  for (const reg of registries) {
    for (const [key, def] of Object.entries(reg)) {
      const had = out[key];
      if (!had) {
        out[key] = def;
        continue;
      }
      if (had === def) continue;
      if (
        had.type !== def.type ||
        had.perPerson !== def.perPerson ||
        Boolean(had.multiple) !== Boolean(def.multiple)
      ) {
        throw new Error(`Key ${key} differs between cantons: ${had.type} and ${def.type}`);
      }
      if (had.values || def.values) {
        out[key] = { ...had, values: [...new Set([...(had.values ?? []), ...(def.values ?? [])])] };
      }
    }
  }
  return out;
}
