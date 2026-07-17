# Harborline

Harborline is a visual planning dashboard for a future apartment in coastal Spain or southern France. It combines a savings runway, down-payment and all-in cash milestones, a mortgage stress test, daily USD/EUR reference data, city-level buying-power estimates, and live property-portal searches.

## Planning baseline

- $7,000 currently saved
- $32,000 annual contribution
- $450,000 apartment price ceiling
- 30% down-payment baseline for a non-resident borrower
- Adjustable growth, financing, car, relocation, and reserve assumptions
- Separate resale-property purchase-cost assumptions for coastal Spain and southern France

All calculations are educational estimates. Taxes, fees, market prices, exchange rates, investment returns, and loan decisions must be confirmed with qualified professionals before a purchase.

## Local development

This project uses pnpm and Node 22 or later.

```bash
pnpm install
pnpm dev
```

Build the Cloudflare/Sites-compatible version with `pnpm build`. Build the static GitHub Pages export with `pnpm build:pages`.

## Authorized listing feed

The deployed dashboard always includes current, pre-filtered searches on Idealista, Fotocasa, Kyero, SeLoger, and Bien’ici. It does not scrape or republish those portals.

The repository also includes an optional daily Idealista Search API snapshot. After [Idealista approves Search API access](https://developers.idealista.com/access-request?action=main), add these GitHub Actions repository secrets:

- `IDEALISTA_API_KEY`
- `IDEALISTA_API_SECRET`

The scheduled workflow then refreshes authorized Spanish listings up to the configured euro ceiling and deploys the new snapshot. French portals require their own licensed data agreement; until one is connected, France remains a live-search handoff.

## Primary research links

- [Catalonia transfer-tax rates](https://atc.gencat.cat/es/tributs/itpajd/tpo/tarifes-tipus/)
- [Notaires de France acquisition costs](https://www.notaires.fr/en/housing-tax-system/financing/cost-buying-house-conveyancing-fees-0)
- [Bankinter guidance for non-resident mortgages](https://www.bankinter.com/banca/en/faqs/mortgages/what-mortgages-are-there-for-foreigners-and-non-residents)
- [European Central Bank reference exchange rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html)
- [Idealista sale-price reports](https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/venta/report/)
