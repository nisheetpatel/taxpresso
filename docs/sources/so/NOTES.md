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
