# Taxpresso

Your taxes, done over an espresso. Vos impôts, le temps d’un espresso.

Taxpresso helps you prepare your Swiss tax return with Claude (in Claude Desktop) or ChatGPT (in its desktop app, on a Mac), in fifteen cantons. It runs on your own computer: the extension makes no network requests, and your documents stay in your Taxpresso folder. You review the official declaration and transmit it yourself.

Taxes should be painless, simple and free. Taxpresso is free and open source, and owned by its community.

## Status

For tax year 2026 (returns filed in early 2027), and for tax year 2025 in Geneva: if you haven't filed it yet, or to check the return you filed and your assessment.

- Fifteen cantons: Geneva, Zurich, Bern, Vaud, Basel-Stadt, Basel-Landschaft, Zug, Lucerne, St. Gallen, Fribourg, Ticino, Aargau, Jura, Neuchâtel and Valais. All of them work out the whole tax of employees, retired people and families. All of them also cover the home you own and live in, in the simple case, people taxed at source, self-employed people in the simple case, and the separate tax on a lump sum from your pension fund or pillar 3a. Foreign property and tax year 2025 work in Geneva only for now. The goal is all 26 cantons.
- Works today, in the chat or in a local dashboard:
  - a first figure from your first message, in every canton: what you haven't said yet is counted in its ordinary case, said to you, never saved and never filed;
  - the questions that matter for your return, for you and your partner, in any order you like;
  - last year's Geneva declaration, read on your computer: it suggests answers for you to confirm, and your estimate is shown next to last year's figures;
  - your documents in one folder: salary certificates and bank e-tax statements read from their barcodes, other documents read with Claude (PDFs and photos from your phone, read on your computer), each value confirmed by you, with checks across documents;
  - your estimate: Geneva cantonal and communal tax (ICC) and federal tax (IFD), income and wealth, every line explained with its official source;
  - in Geneva, a lump sum from your pension fund or pillar 3a (at retirement, for your home, or to start out on your own): the separate tax on it, cantonal, communal and federal, apart from the tax on your income;
  - in Geneva, self-employed in the simple case (a business in your own name in your home commune, annexe B): the result from your accounts or simple records, your own AVS contributions, business wealth, earlier losses and the higher pillar 3a limit without a pension fund; anything beyond that is said plainly, for GeTax or a fiduciary;
  - in Geneva, a home or land abroad in the simple case (one property that you use, let all year, or land; annexe D): counted only for the rate of your tax, at the official exchange rates, with your debts and deductions shared with it as the federal rules say; anything beyond that (a loss abroad, several properties, a company, tax at source) is said plainly;
  - in Geneva, a property in the canton in the simple case (your home, a house or a PPE flat, or one let all year in your commune; annexe D): the AFC's tax value and rental value, the abattement for the years you have lived there, the flat or actual upkeep for each tax, the mortgage, and the impôt immobilier complémentaire shown apart; anything beyond that (another canton, several properties, a part let, a sale or a move in the year, tax at source) is said plainly;
  - in Geneva, a year you arrived from abroad or left Switzerland (alone, or as a couple on the same day): the income of your months here at the rate of a full year's income, the date of arrival on the form (date d'arrivée), tax at source and TOU worked out for your months here, and plans at your real rate; anything beyond that (spouses on different days, a lump sum because you leave, a business, wealth above the deduction) is said plainly;
  - Zurich: the canton is the first question; Zurich's own questions (commune, church tax), your cantonal, communal, church and federal tax (Staats- und Gemeindesteuern, direkte Bundessteuer), and the values to type in the Zurich form's order, its annexes included, with the few rules the documents don't spell out shown to you;
  - Bern: its own questions in English, French and German (your own household, church tax and parish, shared custody, payments to political parties, education costs per child), your cantonal, communal, church and federal tax (Kantons-, Gemeinde- und Kirchensteuern, direkte Bundessteuer) laid out as TaxMe's summaries, and the values to type form by form, with the few rules the documents don't spell out shown to you;
  - in the other cantons too, a year you arrived from abroad or left Switzerland (alone, or as a couple on the same day): the income of your time here at the rate of a full year's income, the wealth tax for that time, and plans at your real rate; what a canton's documents leave open is said plainly;
  - in the other cantons too, the home you own and live in, in the simple case (one house or flat in your commune, lived in all year, owned alone or with your spouse; tax year 2026): its rental value and its value for the wealth tax from your canton's or commune's letter, or worked out by the canton's own rules in Vaud, Lucerne, Basel-Stadt and Neuchâtel (in Valais, the rental value you declare yourself), the flat or actual upkeep, the mortgage within its limit, and the yearly property tax shown apart where there is one. In Aargau the federal tax of an owner is a minimum, because its 2026 surcharge on the rental value isn't published. Anything beyond that (several properties, a part let or used for work, another canton, a purchase, sale or move in the year, works that add value, a usufruct, co-owners who aren't married, tax at source) is said plainly;
  - in the other cantons too, self-employed in the simple case (one business in your own name in your home commune, for you, your spouse or both, also beside a job; tax year 2026): the result from your accounts or simple records, your own AVS contributions, business wealth and debts, the losses of the last seven years and the higher pillar 3a limit without a pension fund, on the lines of your canton's return; what a canton's documents leave open is said plainly, and so is anything beyond that (a partnership, a farm, business real estate, VAT, your own pension fund, several businesses, a business elsewhere, tax at source, a year you arrived or left);
  - in the other cantons too, a lump sum from your pension fund or pillar 3a (at retirement, for your home, or to start out on your own; tax year 2026): the separate tax on it by your canton's own rules, cantonal, communal and federal, with the church tax where Taxpresso computes it, apart from the tax on your income and on its own line of the form. A year you moved, arrived or left, tax at source and any other reason for the payment are said plainly;
  - the dashboard in English, French, German or Italian;
  - the tax year, chosen in the chat or in the dashboard: each year keeps its own answers, documents and checks;
  - one Taxpresso folder for Claude and ChatGPT: each keeps the other's answers, and a damaged file is put back from its last good copy;
  - your securities list (état des titres): bank accounts, broker exports (Interactive Brokers, DEGIRO), crypto and bank tax statements, with the Swiss withholding tax you get back and the foreign tax credit;
  - before 31 December: a pillar 3a payment (the full amount, and what a smaller one saves), a pension fund buy-in and the 3a catch-up, each with what it saves on your actual tax;
  - when your return is due, in every canton, with its source;
  - for people taxed at source: who is taxed at source, your tariff and the tax taken at source, worked out from your permit, your household and your documents, never asked; source tax next to the ordinary tax when the ordinary assessment afterwards (TOU, or NOV in German-speaking cantons) is a real choice, by your canton's own limits and form, with the 31 March deadline (in Ticino the tax taken at source comes from your salary certificate only, with no estimate before that);
  - every value in the official form's order, ready to copy into your declaration;
  - a final check before you file, a check of the official PDF before you transmit, and a review of what you could have saved last year;
  - your tax assessment checked against your return, with the deadline to object.
- Coming next: the two Geneva amounts of 2026 that come only with the canton's 2026 guide in January 2027 (the limit for health insurance premiums and the meal amounts; the 2026 scales and the other amounts are the official ones already), and Claude filling in the official online declaration (e-démarches) in Claude in Chrome or its built-in browser, while you press transmit yourself.

## How the numbers are checked

Every tax constant comes from an official document and says which one, page or article. On top of that, at every change:

- Geneva's engine is compared with the Geneva tax administration's own estimator, line by line and to the centime, on 412 made-up cases (2025 and 2026, all 45 communes, six kinds of household, every step of the scales), and with the Federal Tax Administration's calculator on 1,210 more, to the franc.
- Six invented households go through the whole app, from their documents to their tax, and must come out at the figure worked out by hand from the official documents.
- Where an official calculator and an official document disagree, the document wins, and the difference is written down ([test/golden](test/golden/README.md)).

It isn't tax advice, and no check replaces yours: you review the official declaration and you press transmit.

## Install

1. Download [`taxpresso.mcpb`](https://github.com/nisheetpatel/taxpresso/releases/latest/download/taxpresso.mcpb), the latest release, or build it (below).
2. Double-click it, or drag it onto Claude Desktop's Settings, Extensions page. Click Install.
3. In a new chat, ask Claude: "Help me with my taxes using Taxpresso."

Your tax folder is `~/Documents/Taxpresso` unless you choose another one at install. The website has a [Get started](https://taxpresso.ch/en/start/) page with every step.

Nothing leaves your computer, except what you share with the AI you use: that's Claude, or ChatGPT (in its desktop app, on a Mac), under your own account and your own privacy settings.

## Build from source

Node 24 and pnpm 12 (`npm i -g pnpm@12.10.1`).

```
pnpm install
pnpm check          # format, lint, typecheck, unit tests
pnpm build:mcpb     # build/taxpresso-<version>.mcpb
pnpm test:offline   # end to end, with the network blocked
pnpm build:site     # the landing page, into site/dist
```

`SPEC.md` is the source of truth for what Taxpresso does and how. `CLAUDE.md` lists the rules for working on the code, with or without Claude Code.

## Contact

hello@taxpresso.ch

## Contributing

Bug reports, tax rules, translations, new cantons and fixes are all welcome. To ask for your canton or language, add a 👍 in the pinned votes: [cantons](https://github.com/nisheetpatel/taxpresso/issues/1), [languages](https://github.com/nisheetpatel/taxpresso/issues/2). Start with [CONTRIBUTING.md](CONTRIBUTING.md). Never put real personal or tax data in an issue, a pull request or a test.

## Say thanks

Taxpresso costs nothing. If you’d like to say thanks or support a good cause, you can donate to [Precious Plastic Bugoma](https://www.preciousplasticbugoma.com/), which recycles plastic waste around Bugoma forest in Uganda. Taxpresso receives nothing from donations.

## Not tax advice

Taxpresso is an independent, free and open-source software project. It is not affiliated with, sponsored by or associated with any accounting firm, fiduciary or tax-services company, in Switzerland or elsewhere, nor with the Geneva cantonal tax administration (AFC) or Anthropic. It isn’t tax advice: you remain responsible for your return. Claude is a trademark of Anthropic.

## License

Taxpresso is free and open source, under the GNU Affero General Public License, version 3 or later (AGPL-3.0-or-later). The copyright notice below is the one the license itself asks for: it is what lets the license keep Taxpresso free.

Copyright (C) 2026 Nisheet Patel and the Taxpresso contributors.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE) for the full text.

Third-party software keeps its own license: every build lists it in `THIRD_PARTY_NOTICES.txt`. The fonts (Geist and Geist Mono) are under the SIL Open Font License. The official documents in `docs/sources/` belong to their publishers and are not covered by this license.
