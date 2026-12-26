// Adaptive questions as data, per tax year (SPEC.md section 6): the questions every canton shares
// (data/ch/<year>/questions.yaml) and each canton's questionnaire, which takes them in its order.
// The *.yaml module type must reach every package that imports this one, hence a reference.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./yaml.d.ts" />
import ag2026 from '../../../data/ag/2026/questionnaire.yaml';
import ne2026 from '../../../data/ne/2026/questionnaire.yaml';
import be2026 from '../../../data/be/2026/questionnaire.yaml';
import bl2026 from '../../../data/bl/2026/questionnaire.yaml';
import bs2026 from '../../../data/bs/2026/questionnaire.yaml';
import ch2026 from '../../../data/ch/2026/questions.yaml';
import lumpSums2026 from '../../../data/ch/2026/lump-sums.yaml';
import selfEmployment2026 from '../../../data/ch/2026/self-employment.yaml';
import sourceTax2026 from '../../../data/ch/2026/source-tax.yaml';
import fr2026 from '../../../data/fr/2026/questionnaire.yaml';
import ge2026 from '../../../data/ge/2026/questionnaire.yaml';
import ju2026 from '../../../data/ju/2026/questionnaire.yaml';
import lu2026 from '../../../data/lu/2026/questionnaire.yaml';
import sg2026 from '../../../data/sg/2026/questionnaire.yaml';
import so2026 from '../../../data/so/2026/questionnaire.yaml';
import tg2026 from '../../../data/tg/2026/questionnaire.yaml';
import ti2026 from '../../../data/ti/2026/questionnaire.yaml';
import vd2026 from '../../../data/vd/2026/questionnaire.yaml';
import vs2026 from '../../../data/vs/2026/questionnaire.yaml';
import zg2026 from '../../../data/zg/2026/questionnaire.yaml';
import zh2026 from '../../../data/zh/2026/questionnaire.yaml';
import { parseQuestionnaire, servedYears, type QuestionnaireFile } from './schema.js';

type Shared = { questions: unknown[]; requirements: unknown[] };

/**
 * What the cantons other than Geneva take from: the shared questions, and those asked only once the
 * canton is known, on tax at source (data/ch/2026/source-tax.yaml), on self-employment
 * (data/ch/2026/self-employment.yaml, with the documents of a business) and on lump sums from the
 * 2nd pillar and pillar 3a (data/ch/2026/lump-sums.yaml, with their attestations).
 */
const cantons2026 = {
  ...(ch2026 as object),
  questions: [
    ...(ch2026 as Shared).questions,
    ...(sourceTax2026 as Pick<Shared, 'questions'>).questions,
    ...(selfEmployment2026 as Shared).questions,
    ...(lumpSums2026 as Shared).questions,
  ],
  requirements: [
    ...(ch2026 as Shared).requirements,
    ...(selfEmployment2026 as Shared).requirements,
    ...(lumpSums2026 as Shared).requirements,
  ],
};

export * from './engine.js';
export * from './schema.js';

/**
 * The questions every canton asks, validated for one tax year: what Taxpresso asks before it knows
 * the canton, starting with the canton itself. `offered`: the cantons Taxpresso prepares for that
 * year; the canton question says the others aren't available for it. The home they own waits for the
 * canton: Geneva asks its own questions on it, and each canton has its own papers.
 */
export function sharedQuestionnaire(
  taxYear: number,
  offered?: readonly string[],
): QuestionnaireFile {
  const file = parseQuestionnaire(ch2026, undefined, {
    taxYear,
    ...(offered ? { offered } : {}),
  });
  return {
    ...file,
    questions: file.questions.filter((q) => !q.key.startsWith('profile.swiss_property')),
    requirements: file.requirements.filter((r) => !r.id.startsWith('property_')),
  };
}

/** The tax years the shared questions serve (data/ch/2026/questions.yaml, taxYears). */
export const SHARED_QUESTIONNAIRE_YEARS: readonly number[] = servedYears(ch2026);

/** The questions every canton asks, tax year 2026, validated. */
export function sharedQuestionnaire2026(): QuestionnaireFile {
  return sharedQuestionnaire(2026);
}

/**
 * The Geneva questionnaire for one tax year, validated: one file for every year it serves
 * (data/ge/2026/questionnaire.yaml, taxYears), its texts naming the year and citing its documents.
 */
export function geQuestionnaire(taxYear: number): QuestionnaireFile {
  return parseQuestionnaire(ge2026, ch2026, { taxYear });
}

/** The tax years the Geneva questionnaire serves. */
export const GE_QUESTIONNAIRE_YEARS: readonly number[] = servedYears(ge2026, ch2026);

/** The Geneva questionnaire for tax year 2026, validated. */
export function geQuestionnaire2026(): QuestionnaireFile {
  return geQuestionnaire(2026);
}

/** The Zurich questionnaire for tax year 2026, validated. */
export function zhQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(zh2026, cantons2026);
}

/** The Bern questionnaire for tax year 2026, validated. */
export function beQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(be2026, cantons2026);
}

/** The Basel-Landschaft questionnaire for tax year 2026, validated. */
export function blQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(bl2026, cantons2026);
}

/**
 * The Vaud questionnaire for tax year 2026, validated. Its wording follows the 2025 guide: the 2026
 * guide and form are not published yet (data/vd/2026/questionnaire.yaml).
 */
export function vdQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(vd2026, cantons2026);
}

/** The Basel-Stadt questionnaire for tax year 2026, validated. */
export function bsQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(bs2026, cantons2026);
}

/** The Zug questionnaire for tax year 2026, validated. */
export function zgQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(zg2026, cantons2026);
}

/**
 * The Lucerne questionnaire for tax year 2026, validated. Its wording follows the 2026 guide
 * (data/lu/2026/questionnaire.yaml).
 */
export function luQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(lu2026, cantons2026);
}

/**
 * The St. Gallen questionnaire for tax year 2026, validated. Its wording follows the 2025 guide: the
 * 2026 guide and forms are not published yet (data/sg/2026/questionnaire.yaml).
 */
export function sgQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(sg2026, cantons2026);
}

/**
 * The Fribourg questionnaire for tax year 2026, validated. Its wording follows the 2025 guide: the
 * 2026 guide is not published yet (data/fr/2026/questionnaire.yaml).
 */
export function frQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(fr2026, cantons2026);
}

/**
 * The Ticino questionnaire for tax year 2026, validated. Its wording follows the 2025 instructions:
 * the 2026 instructions and forms are not published yet (data/ti/2026/questionnaire.yaml).
 */
export function tiQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(ti2026, cantons2026);
}

/**
 * The Aargau questionnaire for tax year 2026, validated. Its wording follows the 2025 guide: the
 * 2026 guide is not published yet (data/ag/2026/questionnaire.yaml).
 */
export function agQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(ag2026, cantons2026);
}

/**
 * The Jura questionnaire for tax year 2026, validated. Its wording follows the 2025 guide: the 2026
 * guide is not published yet (data/ju/2026/questionnaire.yaml).
 */
export function juQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(ju2026, cantons2026);
}

/**
 * The Neuchâtel questionnaire for tax year 2026, validated. Its wording follows the 2025 guide: the
 * 2026 guide and forms are not published yet (data/ne/2026/questionnaire.yaml).
 */
export function neQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(ne2026, cantons2026);
}

/**
 * The Valais questionnaire for tax year 2026, validated. Its wording follows the 2025 guide: the
 * 2026 guide is not published yet (data/vs/2026/questionnaire.yaml).
 */
export function vsQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(vs2026, cantons2026);
}

/**
 * The Solothurn questionnaire for tax year 2026, validated. Its wording follows the law and its
 * regulations: the canton's guide couldn't be had (data/so/2026/questionnaire.yaml).
 */
export function soQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(so2026, cantons2026);
}

/**
 * The Thurgau questionnaire for tax year 2026, validated. The 2026 guide and forms couldn't be
 * fetched, so it follows the law and the tax office's practice (data/tg/2026/questionnaire.yaml).
 */
export function tgQuestionnaire2026(): QuestionnaireFile {
  return parseQuestionnaire(tg2026, cantons2026);
}
