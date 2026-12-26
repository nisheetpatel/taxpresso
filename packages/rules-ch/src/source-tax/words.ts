// The cases that make the ordinary assessment compulsory in a canton other than Geneva, in words,
// from its law file (./law.ts): one sentence per case and language, so that the amount and its
// "or more" or "more than" are always the canton's own. Used by the server for the chat and for
// the dashboard's card.
import type { Text } from '../core/types.js';
import type { SourceTaxLaw } from './law.js';

export type SourceTaxReason =
  'gross' | 'other_income' | 'taxable_wealth' | 'previous_tou' | 'back_to_source';
type Lang = 'en' | 'fr' | 'de' | 'it';
type Words = Required<Text>;

const LANGS: readonly Lang[] = ['en', 'fr', 'de', 'it'];

/**
 * Whole francs in a sentence: "CHF 3,000" in English, "CHF 3’000" in the others. Grouped here, never
 * by the computer's own Swiss format: that one changes with its version ("130’000", "130'000").
 */
export const francsText = (centimes: number, lang: Lang): string =>
  `CHF ${String(Math.round(centimes / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : '’')}`;

const each = (f: (lang: Lang) => string): Words =>
  Object.fromEntries(LANGS.map((l) => [l, f(l)])) as Words;

/** "CHF 3,000 or more", "more than CHF 3,000". */
const amount = (kind: 'at_least' | 'above', centimes: number, lang: Lang): string => {
  const c = francsText(centimes, lang);
  if (kind === 'at_least') {
    return { en: `${c} or more`, fr: `${c} ou plus`, de: `${c} oder mehr`, it: `${c} o più` }[lang];
  }
  return { en: `more than ${c}`, fr: `plus de ${c}`, de: `mehr als ${c}`, it: `più di ${c}` }[lang];
};

/**
 * Income an employer takes no tax from: the federal list, "les revenus d'une activité lucrative
 * indépendante, les pensions alimentaires, les contributions d'entretien, les rentes d'orphelins,
 * les rentes de veufs et les revenus de la fortune mobilière ou de la fortune immobilière"
 * (circular 45, ch. 11.2, p. 65). A home's rental value is income from property (ch-na-law-lifd
 * p. 17, art. 21 al. 1 let. b).
 */
const LISTED: Words = {
  en: 'interest, dividends, rent, the rental value of a home you own, alimony, a widow’s or orphan’s pension',
  fr: 'intérêts, dividendes, loyers, la valeur locative de votre propre logement, pension alimentaire, rente de veuve, de veuf ou d’orphelin',
  de: 'Zinsen, Dividenden, Mieten, Eigenmietwert der eigenen Wohnung, Unterhaltsbeiträge, Witwen-, Witwer- oder Waisenrente',
  it: 'interessi, dividendi, affitti, valore locativo della casa di proprietà, alimenti, rendita per vedovi o orfani',
};
const OWN_WORK: Words = {
  en: 'self-employment',
  fr: 'activité indépendante',
  de: 'selbständige Arbeit',
  it: 'attività indipendente',
};
/** A canton where self-employment counts from the first franc, beside its amount for the rest. */
const OWN_WORK_ANY: Words = {
  en: 'Self-employment counts whatever it earns.',
  fr: 'Une activité indépendante compte quel que soit son revenu.',
  de: 'Selbständige Arbeit zählt immer, egal wie viel sie einbringt.',
  it: 'Un’attività indipendente conta sempre, qualunque sia il reddito.',
};

const and = (t: Text | undefined, lang: Lang) => (t ? ` ${t[lang] ?? t.en}` : '');
const nb = ' ';

function otherIncome(law: SourceTaxLaw, place: Text): Words {
  const l = law.otherIncome;
  const apart = law.selfEmployment?.value === 'any' && l.kind !== 'any';
  const SUCH_AS = each((lang) => `${LISTED[lang]}${apart ? '' : `, ${OWN_WORK[lang]}`}…`);
  const at = (lang: Lang) => place[lang] ?? place.en;
  return each((lang) => {
    if (l.kind === 'at_least' || l.kind === 'above') {
      const a = amount(l.kind, l.centimes, lang);
      return (
        {
          en: `Other income not taxed at source of ${a} in the year: ${SUCH_AS.en}`,
          fr: `D’autres revenus non imposés à la source, ${a} dans l’année${nb}: ${SUCH_AS.fr}`,
          de: `Anderes, nicht an der Quelle besteuertes Einkommen von ${a} im Jahr: ${SUCH_AS.de}`,
          it: `Altri redditi non tassati alla fonte, ${a} nell’anno: ${SUCH_AS.it}`,
        }[lang] +
        and(l.also, lang) +
        (apart ? and(OWN_WORK_ANY, lang) : '')
      );
    }
    const any = {
      en: `Other income not taxed at source in the year, of any amount: ${SUCH_AS.en}`,
      fr: `D’autres revenus non imposés à la source dans l’année, quel qu’en soit le montant${nb}: ${SUCH_AS.fr}`,
      de: `Anderes, nicht an der Quelle besteuertes Einkommen im Jahr, in jeder Höhe: ${SUCH_AS.de}`,
      it: `Altri redditi non tassati alla fonte nell’anno, di qualsiasi importo: ${SUCH_AS.it}`,
    };
    const open = {
      en: `Other income not taxed at source in the year: ${SUCH_AS.en} ${at('en')} publishes no amount from which it counts.`,
      fr: `D’autres revenus non imposés à la source dans l’année${nb}: ${SUCH_AS.fr} Le canton (${at('fr')}) ne publie pas de montant à partir duquel ils comptent.`,
      de: `Anderes, nicht an der Quelle besteuertes Einkommen im Jahr: ${SUCH_AS.de} Der Kanton (${at('de')}) veröffentlicht keinen Betrag, ab dem es zählt.`,
      it: `Altri redditi non tassati alla fonte nell’anno: ${SUCH_AS.it} Il Cantone (${at('it')}) non pubblica un importo a partire dal quale contano.`,
    };
    return (
      (l.kind === 'any' ? any : open)[lang] +
      and(l.also, lang) +
      (apart ? and(OWN_WORK_ANY, lang) : '')
    );
  });
}

function taxableWealth(law: SourceTaxLaw, place: Text): Words {
  const l = law.wealth;
  const at = (lang: Lang) => place[lang] ?? place.en;
  return each((lang) => {
    if (l.kind === 'at_least' || l.kind === 'above') {
      const a = amount(l.kind, l.centimes, lang);
      const couple = l.coupleCentimes === undefined ? '' : amount(l.kind, l.coupleCentimes, lang);
      const who = l.singleParentAsCouple
        ? {
            en: 'for a couple or a single parent',
            fr: 'pour un couple ou une famille monoparentale',
            de: 'für ein Paar oder Alleinerziehende',
            it: 'per una coppia o una famiglia monoparentale',
          }
        : { en: 'for a couple', fr: 'pour un couple', de: 'für ein Paar', it: 'per una coppia' };
      const more = couple ? ` (${couple} ${who[lang]})` : '';
      if (l.basis === 'net') {
        return (
          {
            en: `Net wealth (what you own less your debts) of ${a} on 31 December${more}. That amount is free of wealth tax: anything above it counts.`,
            fr: `Une fortune nette (ce que vous possédez moins vos dettes) au 31 décembre, ${a}${more}. Ce montant est exonéré de l’impôt sur la fortune${nb}: tout ce qui le dépasse compte.`,
            de: `Reinvermögen (was du besitzt, weniger deine Schulden) am 31. Dezember von ${a}${more}. Dieser Betrag ist von der Vermögenssteuer befreit: Alles darüber zählt.`,
            it: `Sostanza netta (ciò che possiedi meno i debiti) al 31 dicembre, ${a}${more}. Questo importo è esente dall’imposta sulla sostanza: conta tutto ciò che lo supera.`,
          }[lang] + and(l.also, lang)
        );
      }
      const plain = l.basis === 'not_said';
      return (
        {
          en: `${plain ? 'Wealth' : 'Taxable wealth'} of ${a} on 31 December${more}`,
          fr: `Une fortune ${plain ? '' : 'imposable '}au 31 décembre, ${a}${more}`,
          de: `${plain ? 'Vermögen' : 'Steuerbares Vermögen'} am 31. Dezember von ${a}${more}`,
          it: `Sostanza ${plain ? '' : 'imponibile '}al 31 dicembre, ${a}${more}`,
        }[lang] + (l.also ? `.${and(l.also, lang)}` : '')
      );
    }
    const any = {
      en: 'Taxable wealth on 31 December, of any amount',
      fr: 'Une fortune imposable au 31 décembre, quel qu’en soit le montant',
      de: 'Steuerbares Vermögen am 31. Dezember, in jeder Höhe',
      it: 'Sostanza imponibile al 31 dicembre, di qualsiasi importo',
    };
    const open = {
      en: `Taxable wealth on 31 December. ${at('en')} publishes no amount from which it counts`,
      fr: `Une fortune imposable au 31 décembre. Le canton (${at('fr')}) ne publie pas de montant à partir duquel elle compte`,
      de: `Steuerbares Vermögen am 31. Dezember. Der Kanton (${at('de')}) veröffentlicht keinen Betrag, ab dem es zählt`,
      it: `Sostanza imponibile al 31 dicembre. Il Cantone (${at('it')}) non pubblica un importo a partire dal quale conta`,
    };
    return (l.kind === 'any' ? any : open)[lang] + (l.also ? `.${and(l.also, lang)}` : '');
  });
}

/** Each case that makes the ordinary assessment compulsory; `place`: the canton's name. */
export function sourceTaxReasons(law: SourceTaxLaw, place: Text): Record<SourceTaxReason, Words> {
  const short = law.names.short;
  return {
    gross: each(
      (lang) =>
        ({
          en: `Gross pay taxed at source of ${amount('at_least', law.gross.value, lang)} in the year, for one person`,
          fr: `Un revenu brut imposé à la source, ${amount('at_least', law.gross.value, lang)} dans l’année pour une personne`,
          de: `Ein an der Quelle besteuerter Bruttolohn von ${amount('at_least', law.gross.value, lang)} im Jahr, pro Person`,
          it: `Un salario lordo tassato alla fonte, ${amount('at_least', law.gross.value, lang)} nell’anno per una persona`,
        })[lang],
    ),
    other_income: otherIncome(law, place),
    taxable_wealth: taxableWealth(law, place),
    previous_tou: {
      en: `You are already assessed ordinarily (${short}) for an earlier year`,
      fr: `Vous êtes déjà taxé de façon ordinaire (${short}) pour une année précédente`,
      de: `Du wirst schon für ein früheres Jahr ordentlich veranlagt (${short})`,
      it: `Sei già tassato in via ordinaria (${short}) per un anno precedente`,
    },
    // OIS art. 13: the ordinary assessment goes on for whoever comes back to tax at source.
    back_to_source: {
      en: 'You were taxed ordinarily before, and are taxed at source again since a separation, a divorce, your spouse’s death or the loss of a C permit',
      fr: 'Vous étiez taxé de façon ordinaire avant, et vous êtes de nouveau imposé à la source depuis une séparation, un divorce, le décès de votre conjoint ou la perte d’un permis C',
      de: 'Du wurdest vorher ordentlich besteuert und bist seit einer Trennung, einer Scheidung, dem Tod deines Ehepartners oder dem Verlust der C-Bewilligung wieder an der Quelle besteuert',
      it: 'Prima eri tassato in via ordinaria e paghi di nuovo l’imposta alla fonte da una separazione, un divorzio, la morte del coniuge o la perdita di un permesso C',
    },
  };
}
