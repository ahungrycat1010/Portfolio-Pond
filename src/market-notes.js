// Hand-curated part of "market views": policy rates and government /
// central-bank decisions. Prices (stocks, FX, oil) update automatically from
// public/data/markets.json; edit this file when a new decision lands.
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

export const DECISIONS = [
  {
    country: 'id',
    date: '2026-11-18',
    title: 'Bank Indonesia hikes the BI-Rate to 6.00%',
    body: 'A 25 bp rise, against most forecasts, to steady the rupiah as it slid past Rp18,000 per dollar and to keep inflation inside its 2.5% ± 1% target. Hikes since the start of 2026 now total 125 bp.',
    source: 'https://www.bi.go.id/en/publikasi/ruang-media/news-release/Pages/sp_2825426.aspx',
    take: '',
  },
  {
    country: 'uk',
    date: '2026-11',
    title: 'Autumn Budget 2026',
    body: 'Headline income tax, NI and VAT rates unchanged; the planned cut to the cash ISA allowance is dropped; tax on savings and property income rises 2 pp from April 2027; gas standing charges move onto the unit rate.',
    source: 'https://kpmg.com/uk/en/budget.html',
    take: '',
  },
  {
    country: 'uk',
    date: '2026-11-05',
    title: 'Bank of England raises Bank Rate to 4.00%',
    body: 'The first hike since 2023, voted 8–1 (one member wanted 50 bp). The Bank wants to stop high energy prices, driven by conflict in the Middle East, feeding into wider inflation, which it sees near 5% by mid-2027.',
    source: 'https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2026/november-2026',
    take: '',
  },
  {
    country: 'hk',
    date: '2026-09-17',
    title: 'HKMA lifts the Base Rate to 4.25%',
    body: 'Hong Kong’s peg to the US dollar means the Base Rate moves with the Fed: it rose 25 bp straight after the Fed’s first hike in three years.',
    source: 'https://www.hkma.gov.hk/eng/news-and-media/press-releases/2026/09/20260917-3/',
    take: '',
  },
  {
    country: 'hk',
    date: '2026-09-16',
    title: 'Policy Address 2026 and the first Five-Year Plan',
    body: 'A bigger newborn bonus, more public housing, wider MPF choices and further listing reforms, as IPO fundraising passed HK$340bn by August, already above all of 2025.',
    source: 'https://www.policyaddress.gov.hk/2026/en/policy.html',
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
