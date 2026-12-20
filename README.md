# Octopus Energy Consumption

A personal Angular dashboard for reviewing daily Octopus Energy electricity consumption and costs.

## Features

- Daily consumption and cost history from the Octopus API
- 7-day, 30-day and all-time views using complete daily reports
- Latest day marked as “Updating” until its full report arrives
- Daily average, projected monthly cost and projected annual usage
- Latest complete day, 7-day trend, highest/lowest day and weekday/weekend averages
- Tariff comparison based on actual average daily consumption
- Sortable history, copyable summary and CSV export
- Responsive, accessible interface with no charts

## Development

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm start
```

Build for production:

```bash
npm run build
```

## Tariff estimates

The comparison uses the tariff rates configured in `src/app/energy.constant.ts`. Update those values when Octopus offers new tariffs. Estimates are based on the selected period’s average daily consumption and include the standing charge.
