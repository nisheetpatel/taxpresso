// The cases that make the ordinary assessment compulsory in a canton other than Geneva, in words,
// from its law file (./law.ts): one sentence per case and language, so that the amount and its
// "or more" or "more than" are always the canton's own. Used by the server for the chat and for
// the dashboard's card.
import type { Text } from '../core/types.js';
import type { SourceTaxLaw } from './law.js';

export type SourceTaxReason = 'gross' | 'other_income' | 'taxable_wealth' | 'previous_tou';
type Lang = 'en' | 'fr' | 'de' | 'it';
type Words = Required<Text>;

const LANGS: readonly Lang[] = ['en', 'fr', 'de', 'it'];
const LOCALE = { en: 'en-US', fr: 'fr-CH', de: 'de-CH', it: 'it-CH' } as const;

const chf = (centimes: number, lang: Lang) =>
  `CHF ${new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 0 }).format(centimes / 100)}`;

const each = (f: (lang: Lang) => string): Words =>
  Object.fromEntries(LANGS.map((l) => [l, f(l)])) as Words;

/** "CHF 3,000 or more", "more than CHF 3,000". */
const amount = (kind: 'at_least' | 'above', centimes: number, lang: Lang): string => {
  const c = chf(centimes, lang);
  if (kind === 'at_least') {
    return { en: `${c} or more`, fr: `${c} ou plus`, de: `${c} oder mehr`, it: `${c} o più` }[lang];
  }
  return { en: `more than ${c}`, fr: `plus de ${c}`, de: `mehr als ${c}`, it: `più di ${c}` }[lang];
};

/** Income an employer takes no tax from (circular 45, ch. 11.2). */
const SUCH_AS: Words = {
  en: 'interest, dividends, rent, alimony, self-employment…',
  fr: 'intérêts, dividendes, loyers, pension alimentaire, activité indépendante…',
  de: 'Zinsen, Dividenden, Mieten, Unterhaltsbeiträge, selbständige Arbeit…',
  it: 'interessi, dividendi, affitti, alimenti, attività indipendente…',
};

const and = (t: Text | undefined, lang: Lang) => (t ? ` ${t[lang] ?? t.en}` : '');
const nb = ' ';

function otherIncome(law: SourceTaxLaw, place: Text): Words {
  const l = law.otherIncome;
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
        }[lang] + and(l.also, lang)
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
    return (l.kind === 'any' ? any : open)[lang] + and(l.also, lang);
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
      en: `You were already assessed ordinarily (${short}) before`,
      fr: `Vous avez déjà été taxé de façon ordinaire (${short})`,
      de: `Du wurdest schon früher ordentlich veranlagt (${short})`,
      it: `Sei già stato tassato in via ordinaria (${short})`,
    },
  };
}
