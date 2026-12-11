// Hand-curated part of "markets" and "industrials": policy rates and the
// industrials notes. Prices (stocks, FX, oil) update automatically from
// public/data/markets.json; edit this file when a rate changes.
// `take` is optional: write your own view and it shows under the item.

export const COUNTRIES = [
  {
    id: 'id',
    name: 'Indonesia',
    index: 'jkse',
    fx: 'usdidr',
    rate: {
      name: 'BI-Rate',
      value: 6.0,
      prev: 5.75,
      date: '2026-11-18',
      source: 'https://www.bi.go.id/en/publikasi/ruang-media/news-release/Pages/sp_2825426.aspx',
    },
    take: '',
  },
  {
    id: 'uk',
    name: 'United Kingdom',
    index: 'ftse',
    fx: 'gbpusd',
    rate: {
      name: 'Bank Rate',
      value: 4.0,
      prev: 3.75,
      date: '2026-11-05',
      next: '2026-12-17',
      source: 'https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2026/november-2026',
    },
    take: '',
  },
  {
    id: 'hk',
    name: 'Hong Kong',
    index: 'hsi',
    fx: 'usdhkd',
    rate: {
      name: 'HKMA Base Rate',
      value: 4.25,
      prev: 4.0,
      date: '2026-09-17',
      source: 'https://www.hkma.gov.hk/eng/news-and-media/press-releases/2026/09/20260917-3/',
    },
    take: '',
  },
];

// The industrials piece: three segments, two lines each.
export const INDUSTRIALS = [
  {
    name: 'Oil',
    rows: [['Brent', 'brent'], ['WTI', 'wti']],
    note: 'Brent prices most of Asia and Europe; WTI is the US benchmark. Indonesia imports oil, so a higher price weighs on the rupiah and the fuel-subsidy bill.',
  },
  {
    name: 'Energy',
    rows: [['UK', 'shel'], ['US sector', 'xle']],
    note: 'Producers’ shares tend to follow the oil price, cushioning portfolios when energy costs bite elsewhere.',
  },
  {
    name: 'Defence',
    rows: [['UK', 'bae'], ['US sector', 'ita']],
    note: 'Rising defence budgets in Europe and conflict in the Middle East keep orders and valuations elevated.',
  },
];
