// A household with a legitimation card (carte de légitimation, FDFA), or a job at an international
// organisation, an embassy or a consulate: what that changes in the tax is in none of the official
// documents Taxpresso holds (ge-2026-source-directives p. 32 and 33 lists organisations, without a
// rule). So no tax and no saving in any canton, never an ordinary one on that salary, and no rule
// about it is stated (SPEC.md section 2, fail closed). A G permit, or a status the question doesn't
// list, is the same: not known, not computed.
import type { TaxResult, Text } from '@taxpresso/rules-ch';

type Answers = ReadonlyMap<string, unknown>;

/** The questionnaire's own answers for it: the permit question, and the special situations. */
export function hasOfficialStatus(answers: Answers): boolean {
  const special = answers.get('profile.special|household');
  return (
    (['p1', 'p2'] as const).some((p) => answers.get(`profile.residence|${p}`) === 'other') ||
    (Array.isArray(special) && special.includes('legitimation_card'))
  );
}

const NB = ' ';

/** Why the tax isn't computed, in the languages of the dashboard. */
export const STATUS_NOT_COMPUTED: Required<Text> = {
  en: 'A legitimation card (carte de légitimation), a G permit or another status than the usual permits, or a job at an international organisation, an embassy or a consulate, yours or your spouse’s: the official documents Taxpresso holds don’t say what that changes, so no tax is computed. Your canton’s tax office can tell you.',
  fr: `Une carte de légitimation, un permis G ou un autre statut que les permis habituels, ou un emploi dans une organisation internationale, une ambassade ou un consulat, pour vous ou votre conjoint${NB}: les documents officiels dont dispose Taxpresso ne disent pas ce que cela change, il ne calcule donc pas d’impôt. L’administration fiscale de votre canton peut vous le dire.`,
  de: 'Eine Legitimationskarte (carte de légitimation), ein Ausweis G oder ein anderer Status als die üblichen Bewilligungen, oder eine Stelle bei einer internationalen Organisation, einer Botschaft oder einem Konsulat, bei dir oder deinem Partner: Die offiziellen Dokumente, die Taxpresso hat, sagen nicht, was das ändert. Darum berechnet es keine Steuer. Das Steueramt deines Kantons kann es dir sagen.',
  it: 'Una carta di legittimazione (carte de légitimation), un permesso G o uno statuto diverso dai permessi abituali, o un impiego presso un’organizzazione internazionale, un’ambasciata o un consolato, per te o per il tuo coniuge: i documenti ufficiali di cui dispone Taxpresso non dicono che cosa cambia, quindi non calcola l’imposta. L’ufficio fiscale del tuo Cantone può dirtelo.',
};

/** The result with no tax in it, and why. */
export function statusRefused(result: TaxResult): TaxResult {
  const rest = { ...result };
  delete rest.capital;
  delete rest.ceiling;
  delete rest.floor;
  return {
    ...rest,
    icc: null,
    ifd: null,
    total: null,
    notCounted: [],
    unverifiedRules: [],
    unsupported: [STATUS_NOT_COMPUTED, ...result.unsupported],
  };
}
