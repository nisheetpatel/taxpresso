# Taxpresso

**Your Swiss tax return, done over an espresso.** With Claude or ChatGPT, on your own computer, in seventeen cantons. Free and open source.

[Get started](https://www.taxpresso.ch/en/start/) · [Try it without installing anything](https://www.taxpresso.ch/en/demo/) · [taxpresso.ch](https://www.taxpresso.ch/en/)

<p>
  <img src="test/fixtures/households/essai-carouge/screens/tax-en.webp" width="320" alt="The Taxpresso dashboard: this year's tax, about CHF 10'700, and three documents sorted">
  <img src="test/fixtures/households/essai-carouge/screens/less-en.webp" width="320" alt="Ways to pay less: paying into pillar 3a saves about CHF 1'850">
</p>

## Who does what

| The AI | Taxpresso | You |
| --- | --- | --- |
| Asks the questions, reads your documents, explains. It never does the sums. | Works out your tax with the official rates, finds what would lower it, and lists every value in the order of the official form. | Confirm each value, check the return and send it yourself. |

You get a first figure from your first message. It gets sharper as you answer and add documents.

## What it covers

Tax year 2026, in Geneva, Zurich, Bern, Vaud, Basel-Stadt, Basel-Landschaft, Zug, Lucerne, St. Gallen, Fribourg, Ticino, Aargau, Jura, Neuchâtel, Valais, Solothurn and Thurgau. All 26 cantons is the goal: [vote for yours](https://github.com/nisheetpatel/taxpresso/issues/1).

| | Geneva | The other cantons |
| --- | :---: | :---: |
| Salary, pension, family, savings and securities | ✓ | ✓ |
| Tax at source, and whether a full return pays off | ✓ | ✓ |
| Pillar 3a and pension fund buy-ins, before 31 December | ✓ | ✓ |
| Money taken out of a pension fund or pillar 3a | ✓ | ✓ |
| The home you own and live in | ✓ | ✓ |
| Self-employed, one business | ✓ | ✓ |
| Arriving in Switzerland or leaving during the year | ✓ | ✓ |
| A property you let, or one abroad | ✓ | |
| Tax year 2025 | ✓ | |
| Last year's return read, and the final PDF checked | ✓ | |

These are the common, simple cases. When yours goes further, Taxpresso says so and sends you to the official software or a fiduciary. The exact limits are in [SPEC.md](SPEC.md#scope-v1-tax-years-2026-and-2025).

## Why you can trust the numbers

- **Every rate, limit and deduction names its source**: an official document, and the page or article. If a value isn't published, the build stops.
- **Official calculators check it at every change.** Geneva matches its tax administration's own estimator to the centime on 412 made-up cases. Every canton is compared with the Federal Tax Administration's calculator.
- **Where a calculator and the law disagree, the law wins**, and [the difference is written down](test/golden/README.md).
- **It stays offline.** The extension makes no network requests, and a test checks that at every change with the network cut. Only what you show the AI goes to its maker, under your own account.

## Install

**Claude Desktop:** [download Taxpresso](https://www.taxpresso.ch/download/taxpresso.mcpb), double-click it, click Install. Then ask: "Help me with my taxes using Taxpresso."

**ChatGPT, on a Mac:** [follow these steps](https://www.taxpresso.ch/en/start/#chatgpt).

## Build and contribute

```
npm i -g pnpm@12.10.1   # with Node 24
pnpm install
pnpm check              # format, lint, types, tests
pnpm build:mcpb         # build/taxpresso-<version>.mcpb
```

[CONTRIBUTING.md](CONTRIBUTING.md) says how to report a wrong number, add a canton or translate. Never put real tax data in an issue or a test. Questions: hello@taxpresso.ch

## The small print

Taxpresso isn't tax advice, and you remain responsible for your return. It is an independent project, not affiliated with any tax administration, fiduciary or tax-services company, nor with Anthropic or OpenAI. Claude is a trademark of Anthropic, and ChatGPT of OpenAI.

Copyright (C) 2026 Nisheet Patel and the Taxpresso contributors. Licensed under the [GNU AGPL, version 3 or later](LICENSE), without any warranty. Third-party software and fonts keep their own licenses, listed in each build's `THIRD_PARTY_NOTICES.txt`. The official documents in `docs/sources/` belong to their publishers.

Want to say thanks? Give to [Precious Plastic Bugoma](https://www.preciousplasticbugoma.com/), which recycles plastic waste around Bugoma forest in Uganda. Taxpresso receives nothing.
