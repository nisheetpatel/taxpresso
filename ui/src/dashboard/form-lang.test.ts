// Which language the official words on the page are in (for screen readers and hyphenation), and
// when a form line's gloss tells the reader nothing its official label doesn't.
import { describe, expect, it } from 'vitest';
import { adds, documentLang, formLang, glossOf } from './form-lang';

describe('the language of the official words', () => {
  it('is that of the canton’s form', () => {
    const by = (l: string) =>
      [
        'GE',
        'VD',
        'FR',
        'TI',
        'ZH',
        'BE',
        'BS',
        'BL',
        'ZG',
        'LU',
        'SG',
        'AG',
        'JU',
        'NE',
        'VS',
        'SO',
        'TG',
        undefined,
      ].filter((c) => formLang(c) === l);
    expect(by('fr')).toEqual(['GE', 'VD', 'FR', 'JU', 'NE', 'VS', undefined]);
    expect(by('it')).toEqual(['TI']);
    expect(by('de')).toEqual(['ZH', 'BE', 'BS', 'BL', 'ZG', 'LU', 'SG', 'AG', 'SO', 'TG']);
  });

  it('is that of the document cited, by its canton', () => {
    expect(documentLang('ge-2025-guide-declaration-pp')).toBe('fr');
    expect(documentLang('ch-na-law-lifd')).toBe('fr');
    expect(documentLang('zh-2025-guide-wegleitung')).toBe('de');
    expect(documentLang('tg-na-stp-155-1-steuererklaerung')).toBe('de');
    expect(documentLang('be-2025-guide-instructions-fr')).toBe('fr');
    expect(documentLang('ne-2025-guide-instructions-generales-pp')).toBe('fr');
    expect(documentLang('ti-2025-guide-istruzioni-pf-pdf')).toBe('it');
  });
});

describe('what a line says under its official label', () => {
  const de = { same: true, alone: true };

  it('leaves out "person 1" for someone who files alone', () => {
    const gloss = 'Main employment, person 1 (salary certificate, figure 11)';
    expect(glossOf(gloss, 'Haupterwerb, Person 1', { same: false, alone: true })).toBe(
      'Main employment (salary certificate, figure 11)',
    );
    expect(glossOf(gloss, 'Haupterwerb, Person 1', { same: false, alone: false })).toBe(gloss);
    for (const p of ['person', 'personne', 'Person', 'persona'])
      expect(glossOf(`Etwas, ${p} 1`, 'X', { same: false, alone: true })).toBe('Etwas');
  });

  it('in the form’s own language, is there only for a detail the label lacks', () => {
    expect(glossOf('Abonnement öffentlicher Verkehr, Person 1', 'Abonnementkosten', de)).toBe('');
    expect(glossOf('Private Schulden', 'Schulden', de)).toBe('');
    expect(
      glossOf('Lohn aus Haupterwerb, Person 1 (Lohnausweis, Ziffer 11)', 'Haupterwerb', de),
    ).toBe('Lohn aus Haupterwerb (Lohnausweis, Ziffer 11)');
    const net = 'Krankenkassenprämien, nach einer bereits abgezogenen Prämienverbilligung';
    expect(glossOf(net, 'Private Krankenversicherungsprämien', de)).toBe(net);
  });

  it('is empty when it only says the label again', () => {
    expect(glossOf('Schulden', 'Schulden', { same: false, alone: true })).toBe('');
  });
});

describe('a gloss next to the official label', () => {
  it('is left out when it only says the label again', () => {
    expect(adds('Primes d’assurance-maladie', 'Primes d’assurance-maladie')).toBe(false);
    expect(adds('AHV/IV-Renten', 'AHV- und IV-Renten')).toBe(false);
    expect(adds('Schulden', 'Schulden')).toBe(false);
    expect(adds('Private Schuldzinsen', 'Private Schuldzinsen (Hypotheken)')).toBe(false);
  });

  it('stays when it says more, or says it in another language', () => {
    expect(adds('Health insurance premiums', 'Primes d’assurance-maladie')).toBe(true);
    expect(adds('Haupterwerb, Nettolohn', 'Haupterwerb')).toBe(true);
    expect(adds('Dein Eigenheim', 'Liegenschaften')).toBe(true);
  });
});
