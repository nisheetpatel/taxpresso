// The household's answers and planning figures every canton asks for (SPEC.md sections 4, 6 and 8):
// the profile the questionnaire collects (data/ch/2026/questions.yaml), the way to work and lunches
// away from home, and the rough figures the plans "before 31 December" start from. The terms and
// their sources are those of the first canton, Geneva (ge-2025-guide-declaration-pp), and the federal
// documents; a canton gives its own choices where its question differs (Zurich's way to work).
import type { KeyRegistry } from '@taxpresso/ledger';
import { LPP_BUYIN_FACTS } from '../pension/buy-ins.js';

export const KEYS_HOUSEHOLD_2026 = {
  'profile.civil_status': {
    type: 'enum',
    values: ['single', 'married', 'registered_partnership', 'separated', 'divorced', 'widowed'],
    perPerson: false,
    label: {
      en: 'Civil status on 31 December',
      fr: 'État civil au 31 décembre',
      de: 'Zivilstand am 31. Dezember',
      it: 'Stato civile al 31 dicembre',
    },
    official: 'état civil',
  },
  'profile.children_count': {
    type: 'integer',
    min: 0,
    max: 12,
    perPerson: false,
    label: {
      en: 'Dependent children',
      fr: 'Enfants à charge',
      de: 'Unterhaltsberechtigte Kinder',
      it: 'Figli a carico',
    },
    official: 'enfants à charge',
  },
  'profile.children_custody': {
    type: 'enum',
    values: ['with_household', 'shared', 'elsewhere'],
    perPerson: false,
    label: {
      en: 'Where the children live',
      fr: 'Où vivent les enfants',
      de: 'Wo die Kinder leben',
      it: 'Dove vivono i figli',
    },
  },
  /** Its age at the end of the year, per child: the rules of several cantons turn on it. */
  'profile.child_age': {
    type: 'integer',
    min: 0,
    max: 40,
    perPerson: true,
    label: {
      en: 'Age on 31 December',
      fr: 'Âge au 31 décembre',
      de: 'Alter am 31. Dezember',
      it: 'Età al 31 dicembre',
    },
  },
  'profile.income_sources': {
    type: 'enum_list',
    values: ['salary', 'replacement_income', 'pension', 'alimony', 'self_employment'],
    perPerson: true,
    label: {
      en: 'Kinds of income',
      fr: 'Types de revenus',
      de: 'Einkommensarten',
      it: 'Tipi di reddito',
    },
  },
  'profile.employers': {
    type: 'integer',
    min: 1,
    max: 9,
    perPerson: true,
    label: {
      en: 'Employers in the year',
      fr: 'Employeurs dans l’année',
      de: 'Arbeitgeber im Jahr',
      it: 'Datori di lavoro nell’anno',
    },
  },
  // Swiss, a settlement permit (C) or another one: what decides taxation at source. Workers without
  // a settlement permit are taxed at source on their pay and on the benefits that replace it, and
  // spouses living together are not when one of them is Swiss or holds one (ch-na-law-lifd p. 49,
  // art. 83 al. 1 and 2, art. 84 al. 2 let. a and b; for Geneva ge-na-law-lisp art. 1 and 2).
  'profile.residence': {
    type: 'enum',
    values: ['swiss', 'permit_c', 'permit_other', 'other'],
    perPerson: true,
    label: {
      en: 'Swiss citizenship or permit on 31 December',
      fr: 'Nationalité suisse ou permis au 31 décembre',
      de: 'Schweizer Bürgerrecht oder Bewilligung am 31. Dezember',
      it: 'Cittadinanza svizzera o permesso al 31 dicembre',
    },
    official: 'nationalité suisse, autorisation d’établissement (permis C)',
    source: 'ch-na-law-lifd p. 49 (art. 83 al. 1 and 2)',
  },
  // Derived from the answers above where the law settles it (the questionnaire's `derive`); asked
  // only where it doesn't (data/ch/2026/questions.yaml).
  'profile.taxed_at_source': {
    type: 'boolean',
    perPerson: true,
    label: {
      en: 'Taxed at source',
      fr: 'Imposé à la source',
      de: 'An der Quelle besteuert',
      it: 'Tassato alla fonte',
    },
    official: 'impôt à la source',
  },
  'profile.pillar3a': {
    type: 'boolean',
    perPerson: true,
    label: {
      en: 'Paid into pillar 3a',
      fr: 'Cotisations au 3e pilier A',
      de: 'In die Säule 3a einbezahlt',
      it: 'Versato nel pilastro 3a',
    },
    official: '3e pilier A',
  },
  'profile.lpp_buyin': {
    type: 'boolean',
    perPerson: true,
    label: {
      en: 'Pension fund buy-in',
      fr: 'Rachat de cotisations 2e pilier',
      de: 'Einkauf in die Pensionskasse',
      it: 'Riscatto della cassa pensione',
    },
    official: 'rachat 2e pilier (LPP)',
  },
  // Travel to work and lunches away from home (frais de déplacement, frais de repas): what people
  // know, which the engine turns into 31.60, 31.70 and 31.71 (../engine/compute.ts). The rules:
  // ch-2026-ifd-instructions-personnes-physiques p. 6 (federal: public transport paid; bike or
  // moped with a yellow plate, a flat amount; car or motorbike with a white plate, the price of
  // public transport, or by the kilometre when it can't be used; meals per day), and
  // ge-2025-guide-declaration-pp p. 19 to 22 (Geneva: the same costs, a lower cap; meals only when
  // the trip by public transport takes over 2 hours a day).
  'profile.commute': {
    type: 'enum',
    values: [
      'public_transport',
      'public_transport_long',
      'car',
      'motorbike',
      'bike',
      'walk',
      'mostly_home',
    ],
    perPerson: true,
    label: {
      en: 'Way to work',
      fr: 'Trajet pour le travail',
      de: 'Arbeitsweg',
      it: 'Tragitto per il lavoro',
    },
    official: 'frais de déplacement',
    source:
      'ch-2026-ifd-instructions-personnes-physiques p. 6; ge-2025-guide-declaration-pp p. 19, 20 and 22',
  },
  'commute.transit_cost': {
    type: 'money',
    min: 0,
    max: 2_000_000,
    perPerson: true,
    label: {
      en: 'Public transport to work, paid in the year',
      fr: 'Transports publics pour le travail, payés dans l’année',
      de: 'Öffentlicher Verkehr zur Arbeit, im Jahr bezahlt',
      it: 'Mezzi pubblici per il lavoro, pagati nell’anno',
    },
    official: 'frais de déplacement',
    source: 'ch-2026-ifd-instructions-personnes-physiques p. 6; ge-2025-guide-declaration-pp p. 22',
  },
  'commute.transit_usable': {
    type: 'enum',
    values: ['yes', 'yes_long', 'no'],
    perPerson: true,
    label: {
      en: 'Could the trip to work be made by public transport',
      fr: 'Le trajet pour le travail était-il possible en transports publics',
      de: 'Wäre der Arbeitsweg mit dem öffentlichen Verkehr möglich',
      it: 'Si poteva andare al lavoro con i mezzi pubblici',
    },
    source: 'ch-2026-ifd-instructions-personnes-physiques p. 6; ge-2025-guide-declaration-pp p. 19',
  },
  'commute.transit_equivalent': {
    type: 'money',
    min: 0,
    max: 2_000_000,
    perPerson: true,
    label: {
      en: 'What public transport to work would have cost',
      fr: 'Ce qu’auraient coûté les transports publics pour le travail',
      de: 'Was der öffentliche Verkehr zur Arbeit gekostet hätte',
      it: 'Quanto sarebbero costati i mezzi pubblici per il lavoro',
    },
    official: 'frais de déplacement',
    source: 'ch-2026-ifd-instructions-personnes-physiques p. 6; ge-2025-guide-declaration-pp p. 20',
  },
  'commute.distance_km': {
    type: 'integer',
    min: 1,
    max: 300,
    perPerson: true,
    label: {
      en: 'Home to work, one way, in kilometres',
      fr: 'Domicile au lieu de travail, aller simple, en kilomètres',
      de: 'Von zu Hause zur Arbeit, ein Weg, in Kilometern',
      it: 'Da casa al lavoro, sola andata, in chilometri',
    },
    source: 'ch-2026-ifd-instructions-personnes-physiques p. 6',
  },
  'commute.drive_days': {
    type: 'integer',
    min: 1,
    max: 366,
    perPerson: true,
    label: {
      en: 'Days driven to work',
      fr: 'Jours de trajet en véhicule pour le travail',
      de: 'Tage, an denen du selbst zur Arbeit gefahren bist',
      it: 'Giorni in cui hai guidato fino al lavoro',
    },
    source: 'ch-2026-ifd-instructions-personnes-physiques p. 6',
  },
  'meals.days': {
    type: 'integer',
    min: 0,
    max: 366,
    perPerson: true,
    label: {
      en: 'Work days with lunch away from home',
      fr: 'Jours de travail avec repas de midi hors du domicile',
      de: 'Arbeitstage mit auswärtigem Mittagessen',
      it: 'Giorni di lavoro con pranzo fuori casa',
    },
    official: 'frais de repas',
    source: 'ch-2026-ifd-instructions-personnes-physiques p. 6; ge-2025-guide-declaration-pp p. 19',
  },
  // Shared custody without a partner: who gets the federal parental scale and the child
  // deductions depends on child support (ch-na-circulaire-30-epoux-famille p. 24, p. 32 and 33:
  // ch. 13.4.2, 14.4, 14.5), and the Geneva family charge and splitting too
  // (ge-2025-guide-declaration-pp p. 45 and 46).
  'profile.child_support': {
    type: 'enum',
    values: ['i_receive', 'i_pay', 'none_i_earn_more', 'none_other_earns_more', 'none_unsure'],
    perPerson: false,
    label: {
      en: 'Child support between the parents',
      fr: 'Contribution d’entretien entre les parents',
      de: 'Kinderunterhalt zwischen den Eltern',
      it: 'Alimenti per i figli tra i genitori',
    },
    official: 'contribution d’entretien',
    source:
      'ch-na-circulaire-30-epoux-famille p. 24, p. 32 and 33; ge-2025-guide-declaration-pp p. 45 and 46',
  },
  'profile.childcare': {
    type: 'enum',
    values: ['creche_or_daycare', 'nanny', 'none'],
    perPerson: false,
    label: {
      en: 'Childcare',
      fr: 'Frais de garde',
      de: 'Kinderbetreuung',
      it: 'Custodia dei figli',
    },
    official: 'frais de garde',
  },
  'profile.banks': {
    type: 'integer',
    min: 0,
    max: 20,
    perPerson: false,
    label: {
      en: 'Banks with your accounts',
      fr: 'Banques où vous avez des comptes',
      de: 'Banken, bei denen du Konten hast',
      it: 'Banche in cui hai conti',
    },
    official: 'état des titres',
  },
  'profile.crypto': {
    type: 'boolean',
    perPerson: false,
    label: {
      en: 'Cryptocurrencies',
      fr: 'Crypto-monnaies',
      de: 'Kryptowährungen',
      it: 'Criptovalute',
    },
    official: 'crypto-monnaies',
  },
  'profile.payments': {
    type: 'enum_list',
    values: ['medical_costs', 'donations', 'loan_interest', 'alimony_paid'],
    perPerson: false,
    label: {
      en: 'Costs you paid',
      fr: 'Frais que vous avez payés',
      de: 'Kosten, die du bezahlt hast',
      it: 'Spese che hai pagato',
    },
  },
  'profile.special': {
    type: 'enum_list',
    values: [
      'real_estate',
      'inheritance_or_gift',
      'foreign_income',
      'legitimation_card',
      'pension_capital',
    ],
    perPerson: false,
    label: {
      en: 'Special situations',
      fr: 'Situations particulières',
      de: 'Besondere Situationen',
      it: 'Situazioni particolari',
    },
  },
  // Planning inputs for "before 31 December" (SPEC.md section 8, group B). Rough figures the user
  // gives for an estimate; never filed.
  'plan.gross_salary': {
    type: 'money',
    min: 0,
    max: 10_000_000_00,
    perPerson: true,
    label: {
      en: 'Gross salary this year, roughly',
      fr: 'Salaire brut de l’année, environ',
      de: 'Bruttolohn dieses Jahr, ungefähr',
      it: 'Salario lordo di quest’anno, all’incirca',
    },
  },
  // Rough yearly income from benefits (unemployment, sickness, accident, maternity) and from a
  // pension, for someone without its attestation yet (docs/design/three-pages.md, section 4): the
  // user's own figures, used as estimates until the document is in (core/from-ledger.ts).
  'plan.replacement_income': {
    type: 'money',
    min: 0,
    max: 10_000_000_00,
    perPerson: true,
    label: {
      en: 'Benefits this year, roughly',
      fr: 'Indemnités de l’année, environ',
      de: 'Taggelder dieses Jahr, ungefähr',
      it: 'Indennità di quest’anno, più o meno',
    },
  },
  'plan.pension_income': {
    type: 'money',
    min: 0,
    max: 10_000_000_00,
    perPerson: true,
    label: {
      en: 'Pensions this year, roughly',
      fr: 'Rentes de l’année, environ',
      de: 'Renten dieses Jahr, ungefähr',
      it: 'Rendite di quest’anno, più o meno',
    },
  },
  'plan.net_salary': {
    type: 'money',
    min: 0,
    max: 10_000_000_00,
    perPerson: true,
    label: {
      en: 'Net salary this year',
      fr: 'Salaire net de l’année',
      de: 'Nettolohn dieses Jahr',
      it: 'Salario netto di quest’anno',
    },
    official: 'salaire net (certificat de salaire, chiffre 11)',
  },
  'plan.has_pension_fund': {
    type: 'boolean',
    perPerson: true,
    label: {
      en: 'Pension fund at work',
      fr: 'Caisse de pension au travail',
      de: 'Pensionskasse bei der Arbeit',
      it: 'Cassa pensione al lavoro',
    },
    official: '2e pilier (LPP)',
  },
  'plan.pillar3a_paid': {
    type: 'money',
    min: 0,
    max: 10_000_000,
    perPerson: true,
    label: {
      en: 'Already paid into 3a this year',
      fr: 'Déjà versé au 3e pilier A cette année',
      de: 'Dieses Jahr schon in die Säule 3a einbezahlt',
      it: 'Già versato nel 3a quest’anno',
    },
  },
  // Planning inputs for the pension fund buy-in, the 3a catch-up and TOU (SPEC.md section 8, groups
  // B and C): ./pension.ts, ./tou.ts. Never filed.
  'plan.lpp_buyin_capacity': {
    type: 'money',
    min: 0,
    max: 10_000_000_00,
    perPerson: true,
    label: {
      en: 'Buy-in your pension fund allows (pension certificate)',
      fr: 'Rachat possible selon votre certificat de prévoyance',
      de: 'Möglicher Einkauf laut Pensionskasse (Vorsorgeausweis)',
      it: 'Riscatto possibile secondo la cassa pensione (certificato di previdenza)',
    },
    official: 'rachat 2e pilier (LPP)',
    source: LPP_BUYIN_FACTS.capacityFromFund,
  },
  'plan.lpp_buyin_amount': {
    type: 'money',
    min: 0,
    max: 10_000_000_00,
    perPerson: true,
    label: {
      en: 'Pension fund buy-in you plan this year',
      fr: 'Rachat 2e pilier envisagé cette année',
      de: 'Geplanter Einkauf in die Pensionskasse dieses Jahr',
      it: 'Riscatto della cassa pensione previsto quest’anno',
    },
    official: 'rachats de la prévoyance professionnelle',
    source: LPP_BUYIN_FACTS.paidInYear,
  },
  'plan.pillar3a_paid_2025': {
    type: 'money',
    min: 0,
    max: 10_000_000,
    perPerson: true,
    label: {
      en: 'Paid into 3a in 2025',
      fr: 'Versé au 3e pilier A en 2025',
      de: '2025 in die Säule 3a einbezahlt',
      it: 'Versato nel 3a nel 2025',
    },
    official: 'cotisations 3e pilier A',
  },
  // A year of arrival from abroad or of departure abroad: the day, per person (a couple taxed
  // together must give the same day), since the income of those days is taxed at the rate of a full
  // year's income (LIFD art. 40 al. 3; each canton's law, core/part-year.ts).
  'profile.arrival_date': {
    type: 'date',
    perPerson: true,
    label: {
      en: 'Day you arrived in Switzerland',
      fr: 'Date d’arrivée en Suisse',
      de: 'Tag deiner Ankunft in der Schweiz',
      it: 'Giorno del tuo arrivo in Svizzera',
    },
    source: 'ch-na-law-lifd art. 8 al. 1 (p. 5) and art. 40 al. 3 (p. 33)',
  },
  'profile.departure_date': {
    type: 'date',
    perPerson: true,
    label: {
      en: 'Day you left Switzerland',
      fr: 'Date de départ de Suisse',
      de: 'Tag deines Wegzugs aus der Schweiz',
      it: 'Giorno della tua partenza dalla Svizzera',
    },
    source: 'ch-na-law-lifd art. 8 al. 2 (p. 5) and art. 40 al. 3 (p. 33)',
  },
} as const satisfies KeyRegistry;

export type HouseholdKey = keyof typeof KEYS_HOUSEHOLD_2026;
