import { describe, expect, it } from 'vitest';
import { languageOf } from './i18n';

describe('languageOf', () => {
  it('reads the dashboard’s language in the app’s or browser’s locale', () => {
    expect(['fr-CH', 'de_CH', 'IT', 'en-GB'].map(languageOf)).toEqual(['fr', 'de', 'it', 'en']);
  });

  it('is nothing for a language the dashboard does not speak', () => {
    expect(['es-ES', 'rm-CH', '', undefined, 3].map(languageOf)).toEqual(Array(5).fill(undefined));
  });
});
