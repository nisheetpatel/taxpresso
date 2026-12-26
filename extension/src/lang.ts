// The dashboard's languages (config.ts, UI_LANGUAGES): English, French, German and Italian. A text
// is one record with all four, and `say` picks one. extension/test/languages.test.ts finds the texts
// that would still show in English.
// The page's own words are German and Italian throughout (ui/src/dashboard/i18n*.ts).
export { say, type Lang as UiLang } from '@taxpresso/questionnaire';
