# Taxpresso SO: official sources (verified 2026-12-26)

The documents are the source of truth; never copy a number from this file. "p." is the page of the PDF file.

On 26 December 2026 no page of so.ch answered from here: the canton's site, the tax office's pages, the Steuerbuch, the eTax address, the parliament's and the government's decisions all share one address, and every connection timed out, without a refusal. The canton's help site for eTax (so-support.etax.ch) and its gazette (amtsblatt.so.ch) ask robots to stay out: they are not used. What is here comes from the canton's law collection (bgs.so.ch), from the Federal Tax Administration's documentation, and from its calculator.

## Filing, tax year 2025 and later
- The return goes on paper or electronically (so-2026-law-steuergesetz § 140bis, p. 60). Electronically: "eTax Solothurn", a web application (so-na-efiling-steuerverordnung-21-etax).
- The access code comes with the letter of each year (so-2026-law-vollzugsverordnung § 51, p. 14). The account needs a mobile number and an e-mail address, and every login a one-time password by text message (so-na-efiling-steuerverordnung-21-etax § 3, p. 1 and 2). The code replaces the signature.
- After sending: 72 hours to correct it, not longer (§ 6, p. 3). If the transmission fails, the deadline is kept by handing in the paper form within five working days (§ 5, p. 2 and 3).
- Somebody else may file with the access code (§ 7, p. 3).

## Deadlines and extensions
- The return is due as a rule 30 days after it is asked for (so-2026-law-vollzugsverordnung § 52 Abs. 1, p. 14). No document here gives the calendar day; the tax office decides it, and also until when more time is granted without a word (§ 52 Abs. 2).
- More time beyond that costs CHF 30; a reminder CHF 60 (§ 52 Abs. 2 and 3, p. 14). A reminder to pay costs CHF 50 (so-na-law-steuerverordnung-10-bezug § 2bis, p. 1).
- The State tax is paid in three instalments: 31 May, 30 September and 31 December of the tax year (so-na-law-steuerverordnung-10-bezug § 3, p. 1). Less than CHF 20 in all is neither collected nor paid back (§ 2, p. 1).
- An objection (Einsprache): 30 days (so-2026-law-steuergesetz § 149).

## Tax at source
- Asking for an ordinary assessment: in writing, by 31 March of the following year; it can't be withdrawn (so-na-law-steuerverordnung-3-quellensteuer § 6, p. 3), and it goes on until the end of the tax at source (so-2026-law-steuergesetz § 114sexies Abs. 5, p. 51). Leaving Switzerland ends that time on the day of leaving (Abs. 3).
- Compulsory from the federal amount of gross pay, or with income or wealth that isn't taxed at source (§ 114quinquies, p. 51); the canton gives no amount for the second.
- The scales hold a share of the fire service levy (Feuerwehrersatzabgabe): a whole one in A and B, half for each spouse in C (so-na-law-steuerverordnung-3-quellensteuer § 1 Abs. 6, p. 2). The ordinary taxes Taxpresso works out don't include that levy.

## Missing: the documents that couldn't be opened
Their addresses were found through a search engine; none answered.
- The guide of 2025 (Wegleitung): https://so.ch/fileadmin/internet/fd/fd-ksta/pdf/np/ste/2025_ordentlich/120_Wegl_NP_SO_2025_HA_DEF_bf.pdf
- The short guide for part of a year, 2025: https://so.ch/fileadmin/internet/fd/fd-ksta/pdf/np/ste/2025_unterjaehrig/120_Kurzwegleitung_NP_SO_2025_VA.pdf
- The return's forms of 2025 and 2024 (the tax office's page "Steuererklärungsformulare").
- The canton's tax practice handbook (steuerbuch.so.ch) and its page "Steuertarife 2026".
- The page on more time to file (https://so.ch/fristverlaengerung) and the calendar day the return is due.
- The communes' and parishes' multipliers of 2026: https://so.ch/fileadmin/internet/vwd/vwd-agem/pdf/Gemeindefinanzen/Statistik/2026/Statistische_Mitteilung_Steuern_und_Gebuehren_2026_V3.0.pdf
- The parliament's decision on the budget of 2026, which sets the canton's multiplier.
- The canton's own print of the source-tax scales of 2026.

## The multipliers
- so-2026-estv-steuerfuss (p. 13) prints a row for Solothurn, but its asterisk says it is that of 2025.
- So the canton's, the communes' and the parishes' multipliers of 2026, and the personal tax of communes and parishes, come from the Federal Tax Administration's calculator (test/golden/estv/so-2026.json, written by scripts/estv-cantons-golden.mjs): to be confirmed with the canton.
- The law knows one multiplier per commune and parish for the whole state tax, income and wealth alike (so-2026-law-steuergesetz § 253, p. 95). The calculator holds other figures for wealth in three places: the commune of Obergerlafingen, the Reformed parish of Feldbrunnen-St. Niklaus, and the Roman Catholic parish of Solothurn. The income figure counts for both.

## Conflict inside the library
- The deduction for pensioners with a low income: the ordinance grants it when the net income doesn't reach the limit, and it grows by a franc for each franc below (so-2026-law-vollzugsverordnung § 25, p. 6). The federal sheet quotes the same article the wrong way round ("übersteigt", so-2026-estv-kantonsblatt p. 13). The ordinance counts.

## What the rules follow (packages/rules-so, tax year 2026)
- One whole state tax (ganze Staatssteuer) on income and on wealth, which the canton, the commune and the parish multiply by their Steuerfuss (so-2026-law-steuergesetz § 5, p. 2, § 253, p. 95), each levy to 5 centimes. No document here says how they are rounded.
- Income: the steps of 2026 (so-2026-tariff-steuerverordnung-20 § 1bis, p. 1 and 2) on the franc, the rate to seven decimals (so-2026-law-vollzugsverordnung § 4, p. 2). From CHF 319,900 the whole income is taxed at 10.5 %.
- Married couples, parents who mostly support a child living with them, and a surviving spouse for two more years pay the rate of their income divided by 1.9 (so-2026-law-steuergesetz § 44 Abs. 2, p. 24).
- Children: the child deduction, half of it for each parent with joint authority and no child support (§ 43 Abs. 1 Bst. a, p. 23). Who mainly bears the upkeep decides the divisor, and the whole deduction for a child of age.
- Church tax: only members pay. A family of several confessions shares it in thirds: him, her, the children under 16 (§ 249 Abs. 3, p. 93 and 94). So each child's church is asked when it can change the tax.
- Personal tax: each adult, in full even for part of a year (so-2026-law-vollzugsverordnung § 37, p. 9); the canton's, the commune's and the parish's together.
- Work costs: so-2026-law-steuerverordnung-13-berufskosten (travel § 3, p. 2; meals § 4, p. 3; the rest 3 % between two limits § 6, p. 4; a side job § 7, p. 4).
- Federal tax: no line of its own is known; each federal deduction stands on the Solothurn line of the same thing. It equals Geneva's on seeded households.

## Part of a year, tax year 2026
- The income of the period at the rate of a year's income, the social deductions in proportion (so-2026-law-steuergesetz § 43 Abs. 2, p. 24, § 74 Abs. 3 and 4, p. 34 and 35); a month has 30 days, a year 360 (so-2026-law-vollzugsverordnung § 38, p. 9).
- The other yearly maximums are cut to the days too: § 74 Abs. 4 only says that its rule on income holds for the deductions "in the same way". Said with the result.
- Wealth: its value at the end, its tax for the days (§ 77, p. 35). § 71 Abs. 4 (p. 34) also cuts the deductions from wealth "bei teilweiser Steuerpflicht". Both together would count the days twice, so the deductions stay whole.

## Own home, tax year 2026
- Katasterwert for the wealth tax (so-2026-law-steuergesetz § 62, p. 31) and Mietwert (§ 28, p. 14; so-2026-law-steuerverordnung-15-mietwert) from the owner's papers: Taxpresso doesn't work them out, as the office keeps the Mietwert between 60 and 90 % of a rent it estimates.
- The federal tax takes 25 % more for a Katasterwert up to CHF 240,000 (ch-na-valeur-locative-cantons-differents p. 3, a list of 2019; so-2026-estv-eigenmietwert p. 3 says the two differ up to that value, without the figure).
- Upkeep: actual costs, or a flat 10 % under ten years and 20 % above (so-na-law-steuerverordnung-16-liegenschaftskosten § 11, p. 5). The canton counts the age at the end of the year, the federal tax at its start: said when the building turned ten.

## Self-employment, the simple case, tax year 2026
- The result of the accounts after the owner's own AHV contributions (§ 41 Abs. 1 Bst. g, p. 21), seven years of losses (§ 37, p. 20), the equity in the wealth (§ 66 Abs. 1, p. 32, § 77 Abs. 2, p. 35). A business in another commune shares the tax (§ 250, p. 94): refused.

## Lump sums from the 2nd pillar and pillar 3a, tax year 2026
- Taxed apart, a quarter of the tax of § 44, the divisor included, without the social deductions; all of a year's together, both spouses' too (so-2026-law-steuergesetz § 47, p. 25; so-na-law-steuerverordnung-12-berufliche-vorsorge § 7 Abs. 3, p. 3).
- After a move within the canton, the rules between cantons hold between communes (§ 249bis, p. 94), and there the day it fell due decides. Taxpresso doesn't ask where you lived that day, so the canton's and the commune's tax is refused.

## Taxed at source, tax year 2026
- The tables are generated from the federal file (so-2026-source-tariff-ascii) by scripts/source-tax-tables.mjs. The canton's own print couldn't be had, so nothing printed was compared.
- With another income or wealth, whether the ordinary assessment is compulsory stays open: the canton gives no amount.

## Checked against the federal calculator
packages/rules-so/test/estv-golden.test.ts (income and wealth) and extension/test/capital-golden.test.ts (lump sums), recorded 2026-12-26.
- Income and wealth: 182 cases in the city of Solothurn, within a franc, and the multipliers and personal taxes of 104 communes. The federal tax: no difference.
- From CHF 319,900 (x 1.9 for couples) the calculator is CHF 1 to 2 higher, 18 cases: it goes on from the sum of the steps, 33,590.50, where the ordinance taxes the whole at 10.5 %, 33,589.50. The ordinance is followed.
- The church tax of mixed couples with children: the calculator halves it whatever the children, the law gives the children their third. The law is followed.
- The Roman Catholic parish of the city of Solothurn: 21 % on income and 12 % on wealth in the calculator. One rate in the law: 21 % for both.
- Lump sums: 72 cases in Solothurn, Olten and Flumenthal, every figure within a franc.

## Refused, with its reason
- Tax year 2025 and earlier.
- A married couple with a child whose authority is shared with a parent outside the household; childcare given as one sum for several children above one child's maximum; work costs above the net salary.
- In a year of arrival or departure: an owned home, self-employment, a lump sum.
- What the other cantons refuse too: a home that is let or in another commune, a business in another commune or canton, a partnership, and the rest of the "not supported" answers of data/ch/2026.
- Not counted, and said: the fire service levy, the citizens' commune's tax (§ 248, p. 93), the deductions for dependants and people in care, the lower value of securities with a low yield (§ 67 Abs. 3, p. 33), joining or leaving a church during the year. The year a spouse dies isn't worked out.

## To confirm with the tax office (Kantonales Steueramt)
1. The multipliers of 2026: the canton's 104 %, each commune's, each parish's, and the personal taxes.
2. One rate for income and wealth in Obergerlafingen (117 and 110 in the calculator), the Reformed parish of Feldbrunnen-St. Niklaus (16 and 0) and the Catholic parish of Solothurn (21 and 12).
3. The Christ Catholic parishes: 24 communes have a rate of 0 in the calculator.
4. The 25 % more of rental value for the federal tax, up to CHF 240,000, in 2026.
5. How the taxes are rounded.
6. Part of a year: the yearly maximums cut to the days, the deductions from wealth whole.
7. The church tax of a child in joint custody, when each parent has half of the deduction.
8. Childcare of parents who live apart: how the maximum is shared.
9. Medical costs: 5 % of the net income before these costs and donations, or after.
10. One choice of upkeep (flat or actual) for both taxes, or one for each.
11. The day the return is due, and until when more time is given without a word.
12. The form's lines, their numbers and order, against eTax Solothurn.
