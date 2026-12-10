import {
  buildPortfolioSummary,
  matchFifo,
  parseStoredImport,
  tradesFromTransactions,
} from '../../lib/portfolio/summary';
import type { RawTransaction } from '../../lib/normalisers/types';

let n = 0;
function t212(side: 'buy' | 'sell', ticker: string, date: string, quantity: number, total: number, extra: Partial<RawTransaction> = {}): RawTransaction {
  n += 1;
  return {
    id: 'trading212_' + n + '_' + date,
    date,
    description: 'Market ' + side + ' ' + ticker + ' (' + ticker + ' Inc)',
    quantity,
    price: total / quantity,
    amount: total,
    currency: 'EUR',
    source: 'trading212',
    ...extra,
  };
}
const imp = (...transactions: RawTransaction[]) => [{ transactions }];

describe('buildPortfolioSummary: CGT from the existing engine', () => {
  it('sale on 6 Oct 2026 is taxed at 33%: (10,000 - 1,270) x 33% = 2,880.90', () => {
    const r = buildPortfolioSummary(
      imp(t212('buy', 'AAA', '2026-01-10 10:00:00', 100, 1000), t212('sell', 'AAA', '2026-10-06 10:00:00', 100, 11000)),
      2026,
    );
    expect(r.summary.realizedGains).toBe(10000);
    expect(r.summary.exemptionUsed).toBe(1270);
    expect(r.summary.taxableGain).toBe(8730);
    expect(r.summary.cgtDue).toBeCloseTo(2880.9, 2);
  });

  it('sale on 7 Oct 2026 is taxed at 31% (provisional): (10,000 - 1,270) x 31% = 2,706.30', () => {
    const r = buildPortfolioSummary(
      imp(t212('buy', 'AAA', '2026-01-10 10:00:00', 100, 1000), t212('sell', 'AAA', '2026-10-07 10:00:00', 100, 11000)),
      2026,
    );
    expect(r.summary.cgtDue).toBeCloseTo(2706.3, 2);
  });

  it('reads the Trading 212 timestamp as UTC: 23:30 UTC on 6 Oct is 00:30 on 7 Oct in Dublin, so 31%', () => {
    const r = buildPortfolioSummary(
      imp(t212('buy', 'AAA', '2026-01-10 10:00:00', 100, 1000), t212('sell', 'AAA', '2026-10-06 23:30:00', 100, 11000)),
      2026,
    );
    expect(r.summary.cgtDue).toBeCloseTo(2706.3, 2);
  });

  it('mixed rates in one year: exemption fills from the lower rate first', () => {
    const r = buildPortfolioSummary(
      imp(
        t212('buy', 'AAA', '2026-01-10 10:00:00', 50, 1000),
        t212('sell', 'AAA', '2026-10-06 10:00:00', 50, 6000), // gain 5,000 at 33%
        t212('buy', 'BBB', '2026-01-11 10:00:00', 50, 1000),
        t212('sell', 'BBB', '2026-10-07 10:00:00', 50, 6000), // gain 5,000 at 31%
      ),
      2026,
    );
    expect(r.summary.taxableGain).toBe(8730);
    // 5,000 x 31% + 3,730 x 33% (the engine's existing order)
    expect(r.summary.cgtDue).toBeCloseTo(2780.9, 2);
  });

  it('losses in the same year come off gains before the exemption', () => {
    const r = buildPortfolioSummary(
      imp(
        t212('buy', 'AAA', '2026-01-10 10:00:00', 100, 1000),
        t212('sell', 'AAA', '2026-03-06 10:00:00', 100, 11000), // +10,000
        t212('buy', 'BBB', '2026-01-11 10:00:00', 10, 2000),
        t212('sell', 'BBB', '2026-04-06 10:00:00', 10, 500), // -1,500
      ),
      2026,
    );
    expect(r.summary.realizedGains).toBe(8500);
    expect(r.summary.taxableGain).toBe(7230);
    expect(r.summary.cgtDue).toBeCloseTo(7230 * 0.33, 2);
  });

  it('a gain under the 1,270 exemption has no CGT', () => {
    const r = buildPortfolioSummary(
      imp(t212('buy', 'AAA', '2026-01-10 10:00:00', 10, 1000), t212('sell', 'AAA', '2026-03-10 10:00:00', 10, 2000)),
      2026,
    );
    expect(r.summary.realizedGains).toBe(1000);
    expect(r.summary.cgtDue).toBe(0);
  });

  it('only counts disposals in the selected year (Irish calendar year)', () => {
    const rows = imp(
      t212('buy', 'AAA', '2024-01-10 10:00:00', 100, 1000),
      t212('sell', 'AAA', '2025-12-31 12:00:00', 50, 5500), // 2025
      t212('sell', 'AAA', '2026-01-01 00:30:00', 50, 5500), // 2026
    );
    expect(buildPortfolioSummary(rows, 2025).summary.realizedGains).toBe(5000);
    expect(buildPortfolioSummary(rows, 2026).summary.realizedGains).toBe(5000);
    expect(buildPortfolioSummary(rows, 2027).summary.realizedGains).toBe(0);
  });
});

describe('matching and holdings', () => {
  it('matches first-in, first-out and leaves the rest as holdings at cost', () => {
    const r = buildPortfolioSummary(
      imp(
        t212('buy', 'AAA', '2026-01-10 10:00:00', 10, 1000),
        t212('buy', 'AAA', '2026-02-10 10:00:00', 10, 2000),
        t212('sell', 'AAA', '2026-03-10 10:00:00', 15, 3000),
      ),
      2026,
    );
    // cost of the 15 sold: 1,000 + half of 2,000 = 2,000; gain 1,000
    expect(r.summary.realizedGains).toBe(1000);
    expect(r.holdings).toHaveLength(1);
    expect(r.holdings[0]).toMatchObject({ symbol: 'AAA', quantity: 5, costBasis: 1000, avgCost: 200 });
    expect(r.summary.totalCost).toBe(1000);
  });

  it('never invents a cost for a sale with no earlier purchase', () => {
    const r = buildPortfolioSummary(
      imp(t212('buy', 'AAA', '2026-01-10 10:00:00', 10, 1000), t212('sell', 'AAA', '2026-03-10 10:00:00', 15, 3000)),
      2026,
    );
    expect(r.coverage.incompleteHistory).toEqual([{ symbol: 'AAA', unmatchedQuantity: 5 }]);
    // only the 10 matched units (proceeds 2,000 against cost 1,000) count
    expect(r.summary.realizedGains).toBe(1000);
    expect(r.holdings).toHaveLength(0);
  });

  it('reports no prices, value or unrealised gain (there is no price source)', () => {
    const r = buildPortfolioSummary(imp(t212('buy', 'AAA', '2026-01-10 10:00:00', 10, 1000)), 2026);
    expect(r.summary.pricesAvailable).toBe(false);
    expect(r.summary.totalValue).toBeNull();
    expect(r.summary.unrealizedGains).toBeNull();
    expect(r.summary.totalGain).toBeNull();
    expect(r.holdings[0].currentPrice).toBeNull();
    expect(r.holdings[0].value).toBeNull();
    expect(r.holdings[0].gain).toBeNull();
  });

  it('matchFifo keeps symbols apart', () => {
    const { trades } = tradesFromTransactions([
      t212('buy', 'AAA', '2026-01-10 10:00:00', 1, 100),
      t212('buy', 'BBB', '2026-01-10 10:00:00', 1, 900),
      t212('sell', 'AAA', '2026-02-10 10:00:00', 1, 150),
    ]);
    const m = matchFifo(trades);
    expect(m.disposals).toHaveLength(1);
    expect(m.disposals[0].acquisitionCost).toBe(100);
    expect(m.held.get('BBB')?.[0].cost).toBe(900);
  });
});

describe('what is left out', () => {
  it('excludes other exchanges, non-EUR rows and unusable rows, and says how many', () => {
    const r = buildPortfolioSummary(
      imp(
        t212('buy', 'AAA', '2026-01-10 10:00:00', 10, 1000),
        { id: 'binance_1', date: '2026-02-01', description: 'Buy BTC - x', amount: 5, currency: 'BTC', source: 'binance' },
        { id: 'kraken_1', date: '2026-02-01', description: 'trade x XBT', amount: 5, currency: 'XBT', source: 'kraken' },
        t212('buy', 'USDSTOCK', '2026-02-02 10:00:00', 1, 50, { currency: 'USD' }),
        t212('buy', 'NOQTY', '2026-02-02 10:00:00', 1, 50, { quantity: undefined }),
      ),
      2026,
    );
    expect(r.coverage.tradesUsed).toBe(1);
    expect(r.coverage.rowsExcluded).toBe(4);
    expect(r.coverage.excludedBySource).toEqual({ binance: 1, kraken: 1, trading212: 2 });
    expect(r.holdings.map((h) => h.symbol)).toEqual(['AAA']);
  });

  it('counts a trade once when the same CSV was imported twice', () => {
    const buy = t212('buy', 'AAA', '2026-01-10 10:00:00', 10, 1000);
    const r = buildPortfolioSummary([{ transactions: [buy] }, { transactions: [buy] }], 2026);
    expect(r.coverage.tradesUsed).toBe(1);
    expect(r.holdings[0].quantity).toBe(10);
  });

  it('empty data gives zeros that are true zeros, with a coverage count of 0', () => {
    const r = buildPortfolioSummary([], 2026);
    expect(r.summary.cgtDue).toBe(0);
    expect(r.coverage).toMatchObject({ importsRead: 0, tradesUsed: 0, rowsExcluded: 0 });
  });

  it('ignores broken stored data', () => {
    expect(parseStoredImport('not json')).toBeNull();
    expect(parseStoredImport('{"exchange":"x"}')).toBeNull();
    expect(parseStoredImport('{"transactions":[]}')).toEqual({ transactions: [] });
  });

  it('says plainly what it does not cover', () => {
    const r = buildPortfolioSummary([], 2026);
    const text = r.notes.join(' ');
    expect(text).toMatch(/Trading 212/);
    expect(text).toMatch(/exit tax/);
    expect(text).toMatch(/No market prices/);
    expect(text).not.toMatch(/accountant/i);
  });
});
