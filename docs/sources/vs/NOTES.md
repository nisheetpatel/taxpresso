# Valais (VS) official sources for Taxpresso

Verified 2026-10-13 on vs.ch and lex.vs.ch; read page by page for the rules (packages/rules-vs) on 2026-12-26. "p." is the page of the PDF file, "annexe" the return's own. A manifest id stands for the document; the numbers live in the documents.

## Filing channels, tax year 2025
- VSTax is the free cantonal software; the Tell Tax app attaches supporting documents. (vs-2025-guide-declaration)
- Option A: all documents sent online, no signature. Option B: partly online, paper for some documents, with a pre-addressed cover letter. Option C: full printing, which the guide advises against. (vs-2025-guide-declaration)
- Fully online sending needs no printed or signed page; an electronic receipt is issued and must be kept. (vs-na-efiling-faq)
- Standard online sending returns a transmission receipt to print and sign, sent to the tax office with any paper documents. (vs-na-efiling-faq)
- A paper return must be signed personally; spouses sign jointly; paper goes to the SCC scanning centre in Sion. (vs-2025-guide-declaration)
- VSTax login method is not stated; vs.ch has a general portal login and a "Login IAM" link. Gap. (vs-2025-efiling-vstax)
- VSTax is installed on the computer, so the browser can't fill it: the copy panel is the way.

## Third-party and fiduciary software
- Tax representatives may prepare and file returns; the guide does not say how they submit electronically. (vs-2025-guide-declaration)
- No approved-software list or third-party submission rule was found on the VSTax page or FAQ. Gap; ask the SCC. (vs-na-efiling-faq)
- A tax representative can request an extension directly, without the payment slip. (vs-2025-guide-declaration p. 8)

## Deadlines
- The return is due 31 March of the next year. (vs-2025-guide-declaration p. 8)
- More time: pay the CHF 20 fee before that day with the payment slip that comes with the return; no written request. (vs-2025-guide-declaration p. 8)
- It then runs, as a rule and by itself, to 31 July without a main self-employed activity and to 31 October with one. (vs-2025-guide-declaration p. 8)
- Late filing: a summons first, then a fine, up to CHF 10,000 in repeat cases. (vs-2025-guide-declaration p. 8)
- CONFLICT: the window to correct after fully online sending is 15 days in the guide and on the VSTax page, 10 days in the FAQ. Ask the SCC. (vs-2025-guide-declaration; vs-na-efiling-faq)

## The law and the 2026 amounts
- vs-2026-law-loi-fiscale (LF, RS 642.1) is the law as of 1 January 2026 with its annexes: annexe 1 (p. 204 and 205) prints the canton's ordinary scale. The German text is vs-2026-law-steuergesetz-de: the German terms come from it, since the German guide and return were out of reach (Gaps).
- The amounts in the law are those before their indexation (art. 236 al. 1, p. 124, the deductions; art. 32 al. 4, p. 30, the scale). The canton's list for 2026, dated 7 November 2025 (vs-2026-deductions-forfaitaires p. 1), has them indexed: Taxpresso takes that list, and the law only for the rule. The list also states the indexation of the canton's scale: 173 %.
- The federal sheet on Valais (vs-2026-afc-feuille-cantonale) prints older classes of the scale on p. 13, and so does the table inside art. 32: annexe 1 is the newer one.
- The guide of 2026 and the return of 2026 come out early in 2027: labels, codes and wording follow 2025's, flagged provisional.

## The income scales
- Two scales: the canton's (LF art. 32 al. 1 and 2, p. 28 and 29) and the communes' (art. 178 al. 1 and 2, p. 102 and 103), each a table of classes at 100 % with a rate at the top of each class and a straight line between them; fractions under CHF 100 are dropped.
- The canton indexes its own (173 % for 2026). Each commune indexes the communes' scale itself (art. 178 al. 5 and 6, p. 104) and multiplies by its coefficient, 1 to 1.5 (art. 178 al. 4, p. 104): two communes with the same coefficient tax the same income differently.
- How the index is applied is read off annexe 1, printed at 170 %: the income is divided by 1.10 for each full step of 10 % and by the rest, the decimals dropped each time, then the table at 100 % is read. That gives its 22 rates and 20 of its 22 taxes.
- CONFLICT inside annexe 1: the rows for 155,800 and 175,300 do not follow from the law's classes (a rate of 12.9938 for 12.9922, and a tax 5 centimes higher). Taxpresso follows the classes.
- Commune: the scale's tax times the coefficient, then the 35 % cut (abattement) for couples and parents alone, between a least and a most (art. 32 al. 3 let. a, art. 178 al. 3 let. a; guide p. 40). Canton: the cut, then up to CHF 300 per child (art. 31a, p. 28), at least CHF 10.
- The deductions of the canton hold for the communes too (art. 176, p. 101).

## Communes: coefficients, indexation, church and personal tax
- The canton's table of coefficients and indexations (one PDF for 2022 to 2027) and its 2026 scale are linked on vs-na-communal-rates-page, but vs.ch's robots.txt keeps programs away from them: not fetched.
- So the coefficient, the indexation, the church tax and the personal tax of each of the 122 communes come from the Federal Tax Administration's calculator (ch-na-simulateur-fiscal), recorded by scripts/estv-cantons-golden.mjs. The calculator states coefficients; the indexation is worked out from its communal tax on five incomes, the one whole percent that gives all five to the franc.
- The canton's own table should confirm them: coefficients from 1.00 to 1.45, indexations from 110 to 176 %.
- Church tax (impôt de culte): the communes bear the costs of the recognised churches from their budget or levy a tax on the members (vs-na-law-lree art. 13 and 14, p. 5 and 6). In the calculator five communes levy one in 2026, from Roman Catholics only: Saxon, Vouvry, Savièse, Sion and Törbel, 2.5 to 5 % of the communal tax. Half for a couple of whom one is a member.
- CONFLICT: the federal information on church taxes of January 2022 names three communes, and 3 % for both churches in Sion; the calculator has nothing for the Reformed. A Reformed member in the five communes sees that it isn't counted and why.
- Personal tax (impôt personnel): up to 24 francs a year as the commune decides (LF art. 177, p. 102), once per couple, none without income and wealth. The calculator has CHF 24 in all 122 communes, and has it without income or wealth too.

## Deductions: where the documents differ or leave something open
- Children (2510): "jusqu'à 6 ans", "de 6 à 16 ans", "dès 16 ans" (LF art. 31 al. 1 let. b, p. 26). Taxpresso takes the middle amount for 6 to 15 on 31 December and the highest from 16.
- CONFLICT, childcare (2512) and looking after one's own children (2512a): the law says they don't add up (art. 29 al. 1 let. l, p. 25), and so does the guide's text on 2512 (p. 34); its text on 2512a, on the same page, adds them up to 10,000 a child. Taxpresso follows the law and takes the higher one.
- Both spouses work (2520): the return of 2025 prints 6,290, the list of 2026 says 7,000. At most the lower earned income; the documents don't say whether before or after its professional costs (Taxpresso: after, as the calculator does).
- Insurance and savings interest (2560): 7,240 and 3,620 in the guide of 2025 (p. 37), 7,600 and 3,800 in the list of 2026.
- Code 2566: pensioners in a care home on the return of 2025; pensioners who go on working in the list of 2026 (the deduction of the 2024 amendment, vs-na-law-lf-amendment-2024).
- The guide cites art. 20 let. j for what the law has under let. k (p. 14).
- Training costs: 12,550 in the guide, on the return of 2025 and in one column of the simplified guide, whose text says 12,270.
- Car to work above 15,000 km a year: a lower rate per band, without saying whether for all the kilometres; Taxpresso applies it to all, which deducts less. No rate above 40,000 km: refused.
- CONFLICT, the federal cap on travel: 3,300 on p. 27 of the guide, 3,200 on p. 28 and on the return (p. 11). The federal circular decides (ch-2026-ifd-progression-deductions).
- Unemployment benefits: the return's label of 320 names them, and annexe 1 has the daily allowances for 720: Taxpresso puts them on 720.
- AVS pensioner living alone, a modest income: art. 32 al. 3 let. d is on the canton's tax only; art. 178 al. 3 names let. a to c. Taxpresso takes it for the commune too, as the calculator does. The documents don't say whether it goes to people who live as a couple without being married; the guide leaves them out of the modest income deduction (p. 41).
- Shared custody without child support: half of the child deduction, of the insurance amount and of the cut (art. 29, 31 and 32). How the extra amount from the third child, the wealth deduction and the childcare limit are split isn't said.
- Not computed, said with the result: a married couple's child in shared custody, a child in shared custody while you pay child support, childcare for a child who counts for the other parent.

## Wealth
- One scale for the canton and the communes (LF art. 60 and 179), the commune times its coefficient.
- CONFLICT inside art. 60 (p. 41): the class up to 1,700,000 prints 2.8 per mille beside a tax that is 2.85 per mille. Taxpresso takes 2.85, as the printed tax and the calculator do.
- CONFLICT: holdings of at least 10 % count for 50 % by the law (art. 56 al. 4, p. 39) and for 60 % in the guide (p. 45). Not asked by Taxpresso.
- Limit (impôt confiscatoire): the taxes on wealth and its yield may not pass 20 % of the net taxable income; the tax office lowers them itself (vs-na-law-ordonnance-confiscatoire art. 2, p. 1; guide p. 48). The amount taken off is the taxes on wealth and its yield, less half of the yield and CHF 10,000, down to half of the wealth tax. How much of the income tax falls on the yield isn't said: Taxpresso gives no tax where the cut could apply.

## Rounding
- Annexe 1 gives the canton's income tax to 5 centimes. No document says how the other taxes are rounded: Taxpresso takes the nearest 5 centimes and says so.

## Federal tax
- "Le détail de l'impôt fédéral est établi par l'autorité fiscale" (vs-2025-form-personnes-physiques p. 3, 6.): the return has one column and nothing federal is typed. The guide lists the differences (p. 42 and 43).
- The federal tax of rules-vs equals Zurich's and Geneva's on 1,500 made-up households each (packages/rules-vs/test/federal.test.ts).

## Against the federal calculator (test/golden/estv/vs-2026.json, 2026-12-26)
The calculator is evidence of where to look; the canton's documents decide.
- 122 communes x 5 incomes = 610 communal taxes, and 182 made-up cases in Sion from a taxable income and wealth given as they are.
- Income: within CHF 1.50 everywhere. The calculator divides the income once by the whole index and drops the francs then; the canton's printed annexe comes out only with the step by step reading above. The test computes the calculator's own way too: every one of its figures to the franc.
- Wealth, church and personal tax: the calculator's figures, the cents aside.
- 8 cases aren't compared, because Taxpresso gives no tax there: an income of 60,000 with a wealth of 2, 3, 5 or 10 million (the limit on the wealth tax, which the calculator doesn't know).

## Part of a year (arrival from abroad, departure abroad)
- Tax for the period at the rate of a full year (LF art. 61 al. 3 and 4, p. 42; art. 31 al. 3, p. 28; guide p. 6 and 10, with an example the tests rebuild), wealth at the end of the period and its tax for the time (art. 66 al. 1 and 4, p. 44 and 45).
- Read by Taxpresso and said: yearly flat amounts, maximums and the least and most of the cut in proportion; the wealth deduction whole before a tax for the days (art. 59 al. 3, p. 40, says "au prorata").

## Own home, tax year 2026
The rules common to all cantons are in ch/NOTES.md. packages/rules-vs, home.ts.
- Rental value (valeur locative): what a similar home would cost in rent, declared by the owner on annexe 2 (guide p. 15). No letter sets it. The federal survey says 60 % of the market rent, the same value for both taxes, and a reduction for under-use (vs-2026-afc-valeur-locative p. 5). It counts as given; under-use isn't computed.
- Value: the valeur fiscale (taxe cadastrale) at 100 % (LF art. 55, p. 39; guide p. 44).
- Upkeep: actual costs or a flat 10 % up to ten years, 20 % above. CONFLICT: the rule counts the age at the start of the year (vs-na-law-ralf art. 16, p. 4), the guide at its end (p. 18). Taxpresso follows the rule and says so the year a home turns ten.
- The commune's impôt foncier, 1 per mille and at least CHF 25 (LF art. 181, p. 105), counts with the actual costs, never on top of the flat rate (guide p. 17 and 18).

## Taxed at source, tax year 2026
packages/rules-ch, source-tax/cantons/vs.ts; data/vs/2026/source-tax/tariffs.json from vs-2026-source-tariff-ascii.
- Yearly model (ch-na-is-circulaire-45-annexe-3-modeles p. 1, as of 2019). The file has the tariffs without church tax only.
- Ordinary assessment (taxation ordinaire ultérieure, TOU) compulsory from 120,000 gross (LF art. 108c, p. 67), and by vs-na-tou-request above 1,000 of other income, with any self-employment, and above 60,000 of taxable wealth (120,000 for a couple). That page is the edition for the tax year 2024; no newer one was found.
- OPEN: the page makes the TOU compulsory for someone living with a partner and their child too; the law names no such case. It is said to whoever still has the choice.
- On request: online only, by 31 March of the next year; it can't be withdrawn (vs-na-tou-request).
- The canton's printed tables are on vs.ch out of reach (Gaps): the file's rates aren't compared with a printed table, as they are for the other cantons.

## Self-employment, the simple case, tax year 2026
The rules common to all cantons are in ch/NOTES.md. packages/rules-vs, business.ts.
- Result on 100, losses of the seven earlier years on 110, own AVS contributions on 120, what is left on 140 (vs-2025-form-personnes-physiques p. 2; LF art. 27, p. 22). Family allowances paid by the fund on 220.
- Movable business assets on 3020, debts on 3600 by way of annexe 4; their interest stays in the accounts (form p. 10, note 3).
- The guide for the self-employed (vs-2025-guide-declaration from p. 60) has its own questionnaires: not filled.

## Lump sums from the 2nd pillar and pillar 3a, tax year 2026
The rules common to all cantons, and what is refused everywhere, are in ch/NOTES.md. packages/rules-vs, capital.ts.
- The rule: LF art. 33b (p. 32): apart from the other income, a full year's tax, no social deductions, at the rate that would apply if yearly benefits were paid instead, at least the scale's lowest rate (2 %) and at most 4 %.
- The yearly benefit is a life annuity by the Federal Tax Administration's table, by age and sex (vs-2026-afc-prestations-capital p. 3). The table is printed in Ticino's circular (ti-na-circolare-3-2009-prestazioni-capitale p. 15); no later one was found. Two answers of its own, asked only when they can change the rate.
- Reading chosen: the 4 % is the most after the commune's coefficient, the 2 % the least before it. No document says so; the calculator's 156 cases in Sion, Martigny and Brig-Glis come out this way.
- 2 % less tax for couples and parents who mainly provide for their children (art. 33b al. 4), at most CHF 2,450 (vs-2026-deductions-forfaitaires p. 1; 2,340 in the law before its indexation). CONFLICT: the calculator stops at 2,440, visible above 3 million. In shared custody without support the documents don't say who has it: not taken, and said.
- The commune is the one where you lived when it was paid (art. 189 al. 1, p. 108): a move within the canton is refused for the canton's and the commune's tax.
- Compared (test/golden/estv/capital-vs-2026.json, 156 cases, men and women of 40 to 70): ours is up to 0.0007 % of the lump sum lower, from the way the scale is indexed (6 francs at 1 million), and CHF 10 lower where the 2 % reach their limit.

## Gaps and blocked items
- Blocked by vs.ch's robots.txt, so recorded as parent pages and never fetched: the canton's 2026 scale, the communal coefficients and indexations, the 2025 provisional deductions, the source-tax tables, aids and directives.
- From 26 December 2026 vs.ch did not answer at all: the German guide and return, and the printed source-tax tables (/documents/d/scc/ab_fr, c_fr and h_fr), are still wanted.
- vs-na-law-lf-amendment-2024 answers with an error since its page moved (HTTP 404); its text is in vs-2026-law-loi-fiscale.
- Rectification deadline for the tax at source: not on the TOU page; it may be in the directives.
- The 2025 forms for people living outside the canton or the country, and the sheet for medical costs, are listed on the forms page and not fetched.

## To confirm with the tax office (Service cantonal des contributions)
1. The table of coefficients and indexations of the 122 communes for 2026, and the church tax of the five communes, for the Reformed too.
2. How the scale is indexed at 173 %, and how each tax is rounded.
3. The child deduction the year a child turns 6 or 16; childcare by others together with one's own.
4. The least and the most of the rate on lump sums, before or after the coefficient; the 2 % in shared custody.
5. The limit on the wealth tax: how the cut is worked out.
6. The TOU of someone who lives with a partner and their child, and its amounts for 2026.
