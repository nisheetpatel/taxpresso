# Thurgau (TG) official sources for Taxpresso

Collected 2026-12-26. "p." is the page of the PDF file; a paragraph (§) or Ziffer is the document's own. The documents are the source of truth: never copy a number from this file.

On 26 December 2026 the canton's own sites (steuerverwaltung.tg.ch, www.tg.ch, statistik.tg.ch, grgeko.tg.ch) didn't answer from here: connections timed out, no refusal. The law collection (rechtsbuch.tg.ch) and the Thurgauer Steuerpraxis (steuerpraxis.tg.ch), the tax administration's own instructions on every article, did.

## The law and the 2026 amounts
- The Steuergesetz in force in 2026 is the text of 1 January 2025 (tg-na-law-steuergesetz). The collection already lists the next one, from 1 January 2027.
- The tariff and the social deductions are indexed by the VAKP. Its version of 1 January 2025 holds until 31 December 2026 (tg-2026-law-kalte-progression): 2026 has the amounts of 2025. The version from 1 January 2027 has others: never use it for 2026.
- The law's annex prints the simple tax row by row (tg-2026-tariff-einfache-steuer), headed "Stand 2025" for the same reason.
- The federal administration's sheet of February 2026 (tg-2026-tariff-estv-kantonsblatt) repeats the articles and names one change the law's text doesn't show: life annuities follow the federal harmonisation act directly from 2025 (p. 6).

## Multipliers
- The tax is the simple tax times the sum of the multipliers of the canton, the political commune, the school communes and the parish (tg-na-law-steuergesetz § 6 and § 222; tg-na-stp-222-1-gemeindesteuern).
- The Grosse Rat sets the canton's multiplier each year (§ 6). Its decision of 3 December 2025 on the budget of 2026 is on grgeko.tg.ch, which didn't answer.
- The canton's own tables of multipliers of 2026 are on statistik.tg.ch (no answer) and on data.tg.ch, whose robots.txt keeps programs away from the downloads: not fetched.
- So the multipliers of 2026, the canton's and those of the 80 communes with their schools and parishes, come from the Federal Tax Administration's calculator (ch-na-simulateur-fiscal), recorded by scripts/estv-cantons-golden.mjs.

## Filing
- The return is due on 30 April of the next year, at the tax office of the commune (tg-na-stp-155-1-steuererklaerung Ziff. 3.2).
- More time: ask the commune's tax office. A first request is granted, until 30 September at the latest; a further one with reasons, until 30 November at the latest (tg-na-stp-155-2-fristerstreckung Ziff. 1). The first is free, each further one costs a fee (tg-na-law-steuerverordnung § 39b).
- The return can be filed online; a confirmation takes the place of the signature (tg-na-stp-153a-2-elektronisches-verfahren Ziff. 1).

## Gaps
Not fetched, because the canton's sites didn't answer. Their addresses, seen in a search engine:
- Guide 2026 (Form. 01a): https://steuerverwaltung.tg.ch/public/upload/assets/183684/FW26_Form_01a_Wegleitung.pdf
- Guide 2025: https://steuerverwaltung.tg.ch/public/upload/assets/175639/FW25_Form.01_Wegleitung_SteuererklaerungV2_neu.pdf
- Return 2025 (Form. 01): https://steuerverwaltung.tg.ch/public/upload/assets/172639/FW25_Form.01_Steuererklaerung_Web_GzD.pdf
- The list of forms: https://steuerverwaltung.tg.ch/hilfsmittel/formulare/natuerliche-personen.html/10810
- Basis of the tax at source of 2026: https://steuerverwaltung.tg.ch/public/upload/assets/183547/2026%20Berechnungsgrundlagen%20Quellensteuertarif.pdf
- The page of the filing software eFisc.
The 2026 guide and forms are not in the library, so the form map carries the terms of the law and of the Steuerpraxis, without line numbers, flagged provisional. When the site answers: read its robots.txt, fetch them, and give each line its Ziffer.

## What the rules follow (packages/rules-tg, tax year 2026)
- The simple tax: the annex's tariff on the taxable income in whole CHF 100 (tg-2026-tariff-einfache-steuer p. 1 and 94), at the rate of half of it with Vollsplitting (tg-na-law-steuergesetz § 37 Abs. 2, p. 21). All 3051 rows of the annex are compared: `node scripts/tg-tariff.mjs --check`.
- Nothing is collected when the simple tax of the year is under the limit of tg-na-law-steuerverordnung § 48 Abs. 1 (p. 20). Read on income and wealth together, and for the church tax too.
- The tax credit for minor children (§ 188a, p. 67; tg-na-stp-188a-2-steuergutschrift) comes off the taxes of the canton, the commune and the church, never below zero.
- Donations: the law deducts them "soweit" they exceed the limit (§ 34), the practice when they exceed it together (tg-na-stp-34-23-zuwendungen). The practice is followed: deducted in full.
- Medical costs: the law measures them on the Reineinkommen, the practice on the Nettoeinkommen (tg-na-stp-34-20-krankheitskosten). The practice is followed.
- Church tax: the Evangelical and the Roman Catholic churches only, half each in a mixed marriage, half in all with one member (tg-na-law-steuerverordnung § 56, p. 23).

## Part of a year (arrival from abroad, departure abroad)
- tg-na-law-steuergesetz § 55 Abs. 3 and 4 (p. 26), § 36 Abs. 4 (p. 21); tg-na-stp-55-2 to 55-5; tg-na-stp-11-4. The worked examples of an arrival on 1 August and of a departure on 30 September are tests.
- For the rate, the practice leaves childcare, work costs with receipts, training and the interest of loans other than mortgages as they were paid (tg-na-stp-55-3-satzbestimmung 2.5): Thurgau is the first canton with `PartYearLaw.asPaid`.
- The maximum for childcare is cut to the days like the other maximums: no document names it.
- A move inside Thurgau or from another canton is a full year here (tg-na-stp-55-2-unterjaehrig 1.1 to 1.3).

## Own home, tax year 2026
- The rental value counts with 40 % less for the canton and 20 % less for the federal tax (tg-na-stp-23-1-unbewegliches-vermoegen 3.4). The indexed value is on the property tax bill of the January after.
- The flat upkeep is a share of the taxable rental value (tg-na-law-steuerverordnung § 9, p. 5): the worked example takes it after the 40 % (tg-na-stp-55-4-zuzug-beispiel). For the federal tax, of the value after the 20 %.
- One choice, flat or actual, for both taxes: the documents don't say whether each tax may have its own.
- The Liegenschaftensteuer is worked out and shown apart (tg-na-law-steuergesetz § 123 and § 124, p. 49).

## Self-employment, the simple case, tax year 2026
- Earlier losses come off all income while the business goes on (tg-na-law-steuergesetz § 32, p. 17; tg-na-stp-32-1-verluste). Pillar 3a is a share of the year's result before them, as the worked example has it (4.2). Both of its examples are tests.
- The return's forms on the business are not laid out.

## Lump sums from the 2nd pillar and pillar 3a, tax year 2026
- One rate of the simple tax, a lower one for couples (tg-na-law-steuergesetz § 39, p. 23). The practice gives the lower one to single parents under the conditions of the Vollsplitting (tg-na-stp-39-2-kapitalleistungen-berechnung 2.1): the law's article names spouses only.
- Taxed in whole CHF 100, like the calculator. The practice's federal example still uses an older tariff.
- The canton where you lived when it fell due taxes it (§ 11 Abs. 3, p. 4), and between communes the same rule holds (tg-na-law-steuerverordnung § 54b, p. 23). After a move inside the canton the canton's and the commune's tax are refused, because the commune of that day isn't asked.

## Taxed at source, tax year 2026
- The ordinary assessment is compulsory from an amount "reached or exceeded" in the law (§ 113, p. 43) and "exceeded" in the ordinance (§ 23, p. 10): the law is followed.
- Other income or taxable wealth makes it compulsory too, without a published amount: Taxpresso says it may be compulsory.

## Checked against the federal calculator
packages/rules-tg/test/estv-golden.test.ts (income and wealth) and extension/test/capital-golden.test.ts (lump sums), recorded 2026-12-26.
- Income and wealth: 180 cases in Frauenfeld, every tax within a franc, but for a couple's income of 5 million, where the calculator is CHF 2 higher on the simple tax: the annex works with four decimals of the percentage (p. 94), and is followed.
- The calculator leaves out the tax credit for minor children (§ 188a): the engine is lower by it.
- Lump sums: 72 cases in three communes, all within a franc.
- The multipliers of the 80 communes come from the calculator itself, so they are not checked by it.

## Refused, with its reason
A married couple with a child in joint custody with another parent; a child of 18 or more in shared custody; childcare given for several children together when the split would change the deduction; a home or a business in part of a year; what the shared engines refuse everywhere. Said, not counted: a person you support, disability costs, life annuities paid, a weekly stay near work, the fire service levy.

## To confirm with the tax office (Steuerverwaltung Kanton Thurgau)
1. The multipliers of 2026 of the canton, the 80 communes with their schools, and the parishes. Where a commune has several parishes, the calculator gives one rate.
2. How the taxes of the canton, the commune and the church are rounded, and the taxable wealth (whole CHF 1'000 in the calculator).
3. The limit of StV § 48 Abs. 1: on income and wealth together, for the church tax too, and for a lump sum of its own.
4. Donations above the limit: in full, or only the part above it. Medical costs: on the Reineinkommen or the Nettoeinkommen.
5. The tax credit of § 188a against the church tax too.
6. A child of 18 or more, or a married couple's child, in shared custody.
7. Part of a year: the maximum for childcare cut to the days.
8. A home: the flat upkeep taken after the 40 % (20 % for the federal tax), and one choice or two for the two taxes.
9. Lump sums: the lower rate for single parents.
10. Tax at source: "reached" or "exceeded", the amounts for other income and wealth, and whose church counts for a couple's tariff.
11. The side job: when several part-time jobs count as main jobs.
12. The line numbers of the 2026 return, and whether eFisc is free.
