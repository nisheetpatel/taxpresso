// llms.txt (https://llmstxt.org): what the site says, in one plain English file for AI assistants
// that look something up for someone. Everything in it is the pages' own copy, never a sentence of
// its own about taxes: what changes there changes here.
import { CANTON_PAGES, cantonPath, cantonsPath } from './canton-data.ts';
import { cantonPages } from './canton-pages.ts';
import { CANTONS } from './cantons.ts';
import { copy, downloadPath, LANGS, SOURCE_URL, startPath } from './content.ts';
import { TAX_YEAR } from './geneva-data.ts';
import { GENEVA_IDS, geneva, genevaPagePath, genevaPath } from './geneva.ts';
import { GUIDE_IDS, guidePath, guides, guidesPath } from './guides.ts';
import { privacy, privacyPath } from './privacy.ts';
import { say, words } from './render.ts';
import { absoluteUrl, plain } from './seo.ts';
import { ASK, askPath } from './ask.ts';
import { DEMO, demoPath } from './demo.ts';
import { PLACES_COPY, communesPath } from './communes.ts';
import { MARRIED, marriedPath } from './married.ts';
import { PAYOUT_COPY, payoutPath } from './payout.ts';
import { THREE_A, threeAPath } from './three-a.ts';

const EN = '/en/';
const link = (title: string, path: string, text = '') =>
  `- [${title}](${absoluteUrl(path)})${text ? `: ${plain(text)}` : ''}`;

export function llms(): string {
  const t = copy.en;
  const g = guides.en;
  const ge = geneva.en;
  const cantons = cantonPages.en.index;
  const names = (status: 'complete' | 'preview') =>
    CANTONS.filter((c) => c.status === status)
      .map((c) => c.name.en)
      .join(', ');
  return `# Taxpresso

> ${t.metaDescription}

${t.lead} ${t.addOn} ${t.available}

- Cantons that work: ${names('complete')}, ${names('preview')}
- Every canton, tax year 2026: employees, the self-employed (one simple business), retirees and families, whether they rent or own their home, the separate tax on a pension or pillar 3a paid out as a lump sum, and whether a tax return pays for people taxed at source. Only in ${names('complete')} for now: tax year 2025 and a property abroad
- Languages of the site: ${LANGS.map((l) => `${l.name} (${absoluteUrl(l.path)})`).join(', ')}

## Get it

${link('Get started', startPath(EN))}
${link(DEMO.en.title, demoPath(EN), DEMO.en.metaDescription)}
${link('Download', downloadPath(EN))}
- [Source code](${SOURCE_URL})

## How it works

${t.start.steps.map(([title, text]) => `- ${title}: ${plain(text)}`).join('\n')}

## Pillar 3a: what a payment saves in tax

${link(THREE_A.en.title, threeAPath(EN), THREE_A.en.metaDescription)}

${THREE_A.en.faq.map(([q, a]) => `### ${q}\n\n${plain(a)}`).join('\n\n')}

## Income tax by commune: the same salary

${link(PLACES_COPY.en.title, communesPath(EN), PLACES_COPY.en.metaDescription)}

${PLACES_COPY.en.faq.map(([q, a]) => `### ${q}\n\n${plain(a)}`).join('\n\n')}

## Married or not: the same two salaries

${link(MARRIED.en.title, marriedPath(EN), MARRIED.en.metaDescription)}

${MARRIED.en.faq.map(([q, a]) => `### ${q}\n\n${plain(a)}`).join('\n\n')}

## A pension taken in cash: the tax on it

${link(PAYOUT_COPY.en.title, payoutPath(EN), PAYOUT_COPY.en.metaDescription)}

${PAYOUT_COPY.en.faq.map(([q, a]) => `### ${q}\n\n${plain(a)}`).join('\n\n')}

## Taxed at source: should you ask for a tax return?

${link(ASK.en.title, askPath(EN), ASK.en.metaDescription)}

${ASK.en.faq.map(([q, a]) => `### ${q}\n\n${plain(a)}`).join('\n\n')}

## Guides

${link(g.title, guidesPath(EN), g.lead)}
${GUIDE_IDS.map((id) => link(g.guides[id].title, guidePath(EN, id), g.guides[id].summary)).join('\n')}

## Figures by canton, each with its official source

${link(words(ge.title), genevaPath(EN), words(ge.metaDescription))}
${GENEVA_IDS.map((id) => link(words(ge.pages[id].title), genevaPagePath(EN, id), words(ge.pages[id].summary))).join('\n')}
${link(cantons.title, cantonsPath(EN), say(cantons.metaDescription, { year: String(TAX_YEAR) }))}
${CANTON_PAGES.map((page) => link(page.canton.name.en, cantonPath(EN, page.slug))).join('\n')}

## Privacy

${link(privacy.en.title, privacyPath(EN), privacy.en.metaDescription)}

## Questions

${t.faq.items.map(([q, a]) => `### ${q}\n\n${plain(a)}`).join('\n\n')}
`;
}
