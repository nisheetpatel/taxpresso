// From the ledger to the home its owners live in (./home.ts), for every canton whose rules read one
// (CantonRules.home): the answers to the shared questions on it (data/ch/2026/questions.yaml,
// swiss_property...), the values its documents give, and the user's own rough figures until those
// are in, as estimates. An answer still open is `missing`; one outside the simple case is in the
// home's `refused`, with its reason in plain words, so no tax is computed around it.
import type { DocumentKind, Fact, FactValue, Owner, VaultDocument } from '@taxpresso/ledger';
import type { Amount, HouseholdAmounts, OwnHomeInput, PersonInput, Text } from '../core/types.js';
import type { OwnHomeLaw } from './home.js';

const NB = ' ';
type Words = Required<Text>;
const w = (en: string, fr: string, de: string, it: string): Words => ({ en, fr, de, it });

/** "X: Taxpresso can't prepare it yet, so no tax is computed." */
const cant = (what: Words): Words =>
  w(
    `${what.en}: Taxpresso can’t prepare it yet, so no tax is computed.`,
    `${what.fr}${NB}: Taxpresso ne peut pas encore le préparer, aucun impôt n’est donc calculé.`,
    `${what.de}: Das kann Taxpresso noch nicht vorbereiten, darum wird keine Steuer berechnet.`,
    `${what.it}: Taxpresso non può ancora prepararlo, quindi non è calcolata alcuna imposta.`,
  );

/** Why each answer puts the home outside the simple case (the questions say so too). */
export const HOME_OUTSIDE: Readonly<Record<string, Words>> = {
  // profile.swiss_property
  let: cant(
    w(
      'A home or building you let',
      'Un logement ou un immeuble que vous louez à quelqu’un',
      'Eine Wohnung oder Liegenschaft, die du vermietest',
      'Un’abitazione o un immobile che affitti',
    ),
  ),
  other_canton: cant(
    w(
      'A property in another canton or commune (the cantons and communes share the tax)',
      'Un immeuble dans un autre canton ou une autre commune (les cantons et les communes se partagent l’impôt)',
      'Eine Liegenschaft in einem anderen Kanton oder einer anderen Gemeinde (Kantone und Gemeinden teilen sich die Steuer)',
      'Un immobile in un altro Cantone o Comune (Cantoni e Comuni si dividono l’imposta)',
    ),
  ),
  several: cant(
    w('Several properties', 'Plusieurs immeubles', 'Mehrere Liegenschaften', 'Più immobili'),
  ),
  abroad: cant(
    w(
      'A property abroad (it counts for the rate of your tax)',
      'Un immeuble à l’étranger (il compte pour le taux de votre impôt)',
      'Eine Liegenschaft im Ausland (sie zählt für den Satz deiner Steuer)',
      'Un immobile all’estero (conta per l’aliquota della tua imposta)',
    ),
  ),
  other: cant(
    w(
      'A farm, land, a holiday home or another property',
      'Une exploitation agricole, un terrain, une résidence secondaire ou un autre immeuble',
      'Ein Landwirtschaftsbetrieb, Land, eine Ferienwohnung oder eine andere Liegenschaft',
      'Un’azienda agricola, un terreno, una residenza secondaria o un altro immobile',
    ),
  ),
  // profile.swiss_property_owner
  others: cant(
    w(
      'A home owned with someone who isn’t your spouse, or an inheritance not divided yet (Erbengemeinschaft, hoirie)',
      'Un logement en copropriété avec quelqu’un d’autre que votre conjoint, ou une succession non partagée (hoirie)',
      'Ein Zuhause, das auch jemandem ausser deinem Ehepartner gehört, oder eine unverteilte Erbschaft (Erbengemeinschaft)',
      'Un’abitazione in comproprietà con chi non è il tuo coniuge, o un’eredità non ancora divisa (comunione ereditaria)',
    ),
  ),
  // profile.swiss_property_special
  moved: cant(
    w(
      'A home bought, sold, inherited or moved into or out of during the year',
      'Un logement acheté, vendu ou hérité dans l’année, ou dans lequel vous avez emménagé ou que vous avez quitté',
      'Ein Zuhause, das du dieses Jahr gekauft, verkauft oder geerbt hast oder in das du ein- oder aus dem du ausgezogen bist',
      'Un’abitazione comprata, venduta o ereditata nell’anno, o in cui sei entrato o da cui sei uscito',
    ),
  ),
  part_let: cant(
    w(
      'A home partly let, or let for holidays',
      'Un logement loué en partie, ou loué pour des vacances',
      'Ein Zuhause, das du teilweise oder für Ferien vermietest',
      'Un’abitazione affittata in parte, o per vacanze',
    ),
  ),
  business: cant(
    w(
      'A home partly used for your own business',
      'Un logement utilisé en partie pour votre activité indépendante',
      'Ein Zuhause, das du teilweise für dein Geschäft nutzt',
      'Un’abitazione usata in parte per la tua attività',
    ),
  ),
  works: cant(
    w(
      'An extension, a conversion, a demolition or other works that add value',
      'Un agrandissement, une transformation, une démolition ou d’autres travaux à plus-value',
      'Ein Anbau, ein Umbau, ein Abbruch oder andere wertvermehrende Arbeiten',
      'Un ampliamento, una trasformazione, una demolizione o altri lavori che aumentano il valore',
    ),
  ),
  subsidy: cant(
    w(
      'A subsidised home, or a subsidy for its works',
      'Un logement subventionné, ou une subvention pour ses travaux',
      'Ein verbilligtes Zuhause oder ein Beitrag an seine Arbeiten',
      'Un’abitazione sussidiata, o un sussidio per i suoi lavori',
    ),
  ),
  carried: cant(
    w(
      'Energy-saving or demolition costs carried over from an earlier year',
      'Des frais d’économie d’énergie ou de démolition reportés d’une année précédente',
      'Energiespar- oder Rückbaukosten, die aus einem früheren Jahr übertragen sind',
      'Costi di risparmio energetico o di demolizione riportati da un anno precedente',
    ),
  ),
  usufruct: cant(
    w(
      'A usufruct or a right to live there (usufruit, droit d’habitation, Nutzniessung, Wohnrecht)',
      'Un usufruit ou un droit d’habitation',
      'Eine Nutzniessung oder ein Wohnrecht',
      'Un usufrutto o un diritto di abitazione',
    ),
  ),
  leasehold: cant(
    w(
      'A home on land you don’t own (Baurecht, droit de superficie)',
      'Un logement sur un terrain qui ne vous appartient pas (droit de superficie)',
      'Ein Zuhause auf Land, das dir nicht gehört (Baurecht)',
      'Un’abitazione su un terreno che non ti appartiene (diritto di superficie)',
    ),
  ),
};

/**
 * Someone of the household is taxed at source, in a canton that publishes no amount from which a home
 * makes the ordinary assessment compulsory: whether this return is due, its tax office says.
 */
export const HOME_AT_SOURCE = w(
  'You own your home and tax is taken at source (Quellensteuer, impôt à la source). A home can make a tax return compulsory, and your canton doesn’t publish from which amount: ask its tax office. Until that is settled, no tax is computed.',
  `Vous êtes propriétaire de votre logement et l’impôt est retenu à la source. Un logement peut rendre la déclaration d’impôt obligatoire, et votre canton ne publie pas à partir de quel montant${NB}: demandez-le à son administration fiscale. En attendant, aucun impôt n’est calculé.`,
  'Dein Zuhause gehört dir, und die Steuer wird an der Quelle abgezogen (Quellensteuer). Ein Zuhause kann eine Steuererklärung obligatorisch machen, und dein Kanton veröffentlicht nicht, ab welchem Betrag: Frag das Steueramt. Bis das geklärt ist, wird keine Steuer berechnet.',
  'Sei proprietario della tua abitazione e l’imposta è trattenuta alla fonte. Un’abitazione può rendere obbligatoria la dichiarazione d’imposta, e il tuo Cantone non pubblica da quale importo: chiedi all’ufficio delle imposte. Finché non è chiarito, non è calcolata alcuna imposta.',
);

/** What is asked for while an answer is open. */
export const HOME_MISSING = w(
  'the questions about your home',
  'les questions sur votre logement',
  'die Fragen zu deinem Zuhause',
  'le domande sulla tua abitazione',
);

export interface HomeReading {
  /** The home; undefined when the household owns none. */
  home?: OwnHomeInput;
  /** The user's rough mortgage, while its statement isn't in. */
  mortgage?: Pick<HouseholdAmounts, 'debts' | 'debtInterest'>;
  /** What must be answered before anything can be computed. */
  missing: Text[];
}

/** The amounts of the facts together, with the least sure status. */
type Sum = (facts: readonly Fact[]) => Amount | undefined;

/**
 * The household's home, from the ledger. `facts` are the year's (factsOfYear), `all` every fact,
 * for a valuation letter of an earlier year where it still holds.
 */
export function homeFromFacts(input: {
  taxYear: number;
  law: OwnHomeLaw;
  facts: readonly Fact[];
  all: readonly Fact[];
  documents: readonly VaultDocument[];
  people: readonly Pick<PersonInput, 'id'>[];
  sum: Sum;
  /** Tax at source, and nothing settles whether the home makes this return due (HOME_AT_SOURCE). */
  atSourceOpen?: boolean;
}): HomeReading {
  const { law, facts, documents, people, sum } = input;
  const answer = (key: string, person: Owner = 'household'): FactValue | undefined =>
    facts.find((f) => f.key === key && f.person === person && f.status !== 'extracted')?.value;
  const special = answer('profile.special');
  if (!Array.isArray(special) || !special.includes('real_estate')) return { missing: [] };

  const what = answer('profile.swiss_property');
  const owner = answer('profile.swiss_property_owner');
  const specials = answer('profile.swiss_property_special');
  const built = answer('profile.swiss_property_built');
  const loan = answer('profile.swiss_property_loan');
  const kind: OwnHomeInput['kind'] = what === 'own_flat' ? 'flat' : 'house';
  const couple = people.length > 1;
  const whose: OwnHomeInput['owner'] =
    couple && owner === 'p2' ? 'p2' : couple && owner === 'both' ? 'household' : 'p1';

  // Outside the simple case: each reason, whatever else is still open.
  const refused = [what, owner, ...(Array.isArray(specials) ? specials : [])]
    .map((v) => (typeof v === 'string' ? HOME_OUTSIDE[v] : undefined))
    .filter((x): x is Words => x !== undefined);
  if (input.atSourceOpen) refused.push(HOME_AT_SOURCE);
  if (refused.length) return { home: { kind, owner: whose, refused }, missing: [] };

  // The canton's own answers: those this home needs; one left from another case doesn't count.
  const given = Object.fromEntries(
    Object.entries(law.answers ?? {}).flatMap(([name, key]) => {
      const value = answer(key);
      return value === undefined ? [] : [[name, value]];
    }),
  ) as Record<string, FactValue>;
  const needs = law.needs?.({ kind, facts: given }) ?? Object.keys(law.answers ?? {});
  if (
    what === undefined ||
    owner === undefined ||
    typeof built !== 'number' ||
    !Array.isArray(specials) ||
    typeof loan !== 'boolean' ||
    needs.some((name) => given[name] === undefined)
  ) {
    return { missing: [HOME_MISSING] };
  }

  const kinds = new Map(documents.map((d) => [d.id, d.kind]));
  const of = (list: readonly Fact[], key: string, from: readonly DocumentKind[]) =>
    list.filter(
      (f) =>
        f.key === key &&
        f.instance !== undefined &&
        from.includes(kinds.get(f.instance) as DocumentKind),
    );
  /** A value set by the canton or the commune: one document's, the latest, never added up. */
  const order = documents.map((d) => d.id);
  const year = new Map(documents.map((d) => [d.id, d.taxYear ?? 0]));
  const single = (key: string): Amount | undefined => {
    const list = of(law.valuationHolds ? input.all : facts, key, ['property_values']).filter(
      (f) => (year.get(f.instance!) ?? 0) <= input.taxYear,
    );
    const later = (a: string, b: string) =>
      (year.get(a) ?? 0) - (year.get(b) ?? 0) || order.indexOf(a) - order.indexOf(b);
    const last = list.reduce<string | undefined>(
      (best, f) => (best === undefined || later(f.instance!, best) > 0 ? f.instance : best),
      undefined,
    );
    return sum(list.filter((f) => f.instance === last));
  };
  /** The user's own figure, in francs, as an estimate. */
  const rough = (key: string): Amount | undefined => {
    const a = sum(facts.filter((f) => f.key === key && f.person === 'household'));
    return a && a.value > 0 ? { ...a, status: 'estimate' } : undefined;
  };
  const taxValue = single('property.tax_value') ?? rough('plan.property_value');
  const landValue = law.landApart ? single('property.land_value') : undefined;
  const rentalValue = single('property.rental_value') ?? rough('plan.property_rental_value');
  const federal = law.federalValue
    ? (single('property.rental_value_federal') ?? rough('plan.property_rental_value_federal'))
    : undefined;
  const upkeep = sum(
    of(facts, 'property.upkeep', ['property_upkeep_invoices', 'ppe_charges_statement']),
  );

  // The mortgage: its statement is read with the household's debts; until it is in, the user's
  // rough figures.
  const printed = (key: string) => of(facts, key, ['mortgage_statement']);
  const statement = printed('debt.interest').length > 0;
  const debts = loan && !statement ? rough('plan.mortgage_balance') : undefined;
  const debtInterest = loan && !statement ? rough('plan.mortgage_interest') : undefined;
  const its = {
    debts: debts ?? sum(printed('debt.balance')),
    debtInterest: debtInterest ?? sum(printed('debt.interest')),
  };
  return {
    home: {
      kind,
      owner: whose,
      built,
      ...(taxValue ? { taxValue } : {}),
      ...(landValue ? { landValue } : {}),
      ...(rentalValue ? { rentalValue } : {}),
      ...(federal ? { rentalValueFederal: federal } : {}),
      ...(upkeep ? { upkeep } : {}),
      ...(its.debts || its.debtInterest
        ? {
            mortgage: {
              ...(its.debts ? { debts: its.debts } : {}),
              ...(its.debtInterest ? { debtInterest: its.debtInterest } : {}),
            },
          }
        : {}),
      ...(loan && !statement && !debts && !debtInterest ? { mortgageUnknown: true } : {}),
      ...(needs.length ? { facts: Object.fromEntries(needs.map((n) => [n, given[n]!])) } : {}),
    },
    ...(debts || debtInterest
      ? {
          mortgage: {
            ...(debts ? { debts } : {}),
            ...(debtInterest ? { debtInterest } : {}),
          },
        }
      : {}),
    missing: [],
  };
}
