/**
 * Portfolio summary for the logged-in /portfolio page, built from the user's own imported transactions.
 *
 * Data source: rows the CSV import route saves in the existing SavedCalculation table (type
 * INVESTMENT_IMPORT, JSON in "data"). No new tables or migrations.
 *
 * What it can and cannot do (nothing here is guessed):
 * - Only Trading 212 "Market buy" / "Market sell" rows are used. They are the only parsed rows that carry a ticker,
 *   a quantity and a direction. Rows from other exchanges don't say which asset or which way, so they are counted as
 *   excluded and never turned into figures.
 * - Only rows in EUR are used. No exchange-rate conversion is done.
 * - Sales are matched to earlier purchases first-in, first-out. A sale with no earlier purchase in the imports is
 *   left out (its cost is unknown) and reported as incomplete history.
 * - No market prices are available, so current value and unrealised gain are not reported.
 * - CGT comes from calculateCGT in lib/taxEngine/investmentCGT.ts: rate by disposal date (33% before 7 Oct 2026,
 *   31% from then, enacted by the Finance (No. 2) Act 2026), €1,270 annual exemption, and losses set against gains of the same year.
 */
import type { RawTransaction } from '../normalisers/types';
import { irishDisposalDay } from '../taxEngine/cgtRate';
import { calculateCGT, type Investment } from '../taxEngine/investmentCGT';

export const PORTFOLIO_IMPORT_TYPE = 'INVESTMENT_IMPORT';

export interface Trade {
  id: string;
  /** Irish calendar day, YYYY-MM-DD. */
  day: string;
  symbol: string;
  side: 'buy' | 'sell';
  quantity: number;
  /** Total in EUR including fees, always positive. */
  total: number;
}

export interface PortfolioHoldingRow {
  symbol: string;
  name: string;
  type: 'stock';
  quantity: number;
  avgCost: number;
  /** Cost basis of the units still held. */
  costBasis: number;
  currentPrice: null;
  value: null;
  gain: null;
  gainPercent: null;
}

export interface PortfolioSummaryResult {
  summary: {
    totalCost: number;
    /** Always null: there's no price source, so current value and unrealised gain are not reported. */
    totalValue: null;
    totalGain: null;
    totalGainPercent: null;
    unrealizedGains: null;
    /** Net realised gain (gains less losses) on disposals in the year, before the exemption. */
    realizedGains: number;
    cgtDue: number;
    taxableGain: number;
    exemptionUsed: number;
    pricesAvailable: false;
  };
  holdings: PortfolioHoldingRow[];
  year: number;
  coverage: {
    importsRead: number;
    tradesUsed: number;
    rowsExcluded: number;
    /** Sources of excluded rows, e.g. { binance: 12 }. */
    excludedBySource: Record<string, number>;
    /** Symbols with sales larger than the purchases imported, so part of the sale is left out. */
    incompleteHistory: { symbol: string; unmatchedQuantity: number }[];
  };
  notes: string[];
}

interface StoredImport {
  transactions: RawTransaction[];
}

export function parseStoredImport(data: string): StoredImport | null {
  try {
    const parsed = JSON.parse(data);
    if (!parsed || !Array.isArray(parsed.transactions)) return null;
    return { transactions: parsed.transactions as RawTransaction[] };
  } catch {
    return null;
  }
}

const T212_DESCRIPTION = /^Market (buy|sell) (\S+) \(/;

/** Turns Trading 212 trade rows into trades; every other row is excluded. */
export function tradesFromTransactions(transactions: RawTransaction[]): {
  trades: Trade[];
  excluded: RawTransaction[];
} {
  const trades: Trade[] = [];
  const excluded: RawTransaction[] = [];
  const seen = new Set<string>();

  for (const tx of transactions) {
    // The same CSV imported twice gives the same ids: count each trade once.
    if (tx && typeof tx.id === 'string' && seen.has(tx.id)) continue;
    if (tx && typeof tx.id === 'string') seen.add(tx.id);

    const match = tx?.source === 'trading212' ? T212_DESCRIPTION.exec(tx.description ?? '') : null;
    const day = irishDisposalDay(normaliseTimestamp(tx?.date));
    const quantity = tx?.quantity;
    const amount = tx?.amount;
    const currency = (tx?.currency ?? '').toUpperCase();
    if (
      !match ||
      !day ||
      currency !== 'EUR' ||
      typeof quantity !== 'number' ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      typeof amount !== 'number' ||
      !Number.isFinite(amount) ||
      amount === 0
    ) {
      excluded.push(tx);
      continue;
    }
    trades.push({
      id: tx.id,
      day,
      symbol: match[2],
      side: match[1] === 'buy' ? 'buy' : 'sell',
      quantity,
      total: Math.abs(amount),
    });
  }
  return { trades, excluded };
}

/** '2026-11-05 14:32:11' (UTC in Trading 212 exports) -> ISO so it is read as UTC, not server-local time. */
function normaliseTimestamp(date?: string): string | undefined {
  if (!date) return undefined;
  const t = date.trim();
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(t) ? t.replace(' ', 'T') + 'Z' : t;
}

interface Lot {
  day: string;
  quantity: number;
  cost: number;
}

/** First-in, first-out matching of sales to purchases. Returns disposals for the CGT engine and the lots still held. */
export function matchFifo(trades: Trade[]): {
  disposals: Investment[];
  held: Map<string, Lot[]>;
  incomplete: { symbol: string; unmatchedQuantity: number }[];
} {
  const sorted = [...trades].sort((a, b) =>
    a.day === b.day ? (a.id < b.id ? -1 : 1) : a.day < b.day ? -1 : 1,
  );
  const held = new Map<string, Lot[]>();
  const disposals: Investment[] = [];
  const unmatched = new Map<string, number>();

  for (const t of sorted) {
    const lots = held.get(t.symbol) ?? [];
    held.set(t.symbol, lots);
    if (t.side === 'buy') {
      lots.push({ day: t.day, quantity: t.quantity, cost: t.total });
      continue;
    }
    let remaining = t.quantity;
    const proceedsPerUnit = t.total / t.quantity;
    while (remaining > 1e-12 && lots.length > 0) {
      const lot = lots[0];
      const used = Math.min(lot.quantity, remaining);
      const cost = lot.cost * (used / lot.quantity);
      disposals.push({
        id: t.id + ':' + disposals.length,
        symbol: t.symbol,
        type: 'stock',
        quantity: used,
        acquisitionDate: lot.day,
        acquisitionPrice: cost / used,
        acquisitionCost: cost,
        disposalDate: t.day,
        disposalPrice: proceedsPerUnit,
        disposalProceeds: proceedsPerUnit * used,
      });
      lot.cost -= cost;
      lot.quantity -= used;
      remaining -= used;
      if (lot.quantity <= 1e-12) lots.shift();
    }
    if (remaining > 1e-9) unmatched.set(t.symbol, (unmatched.get(t.symbol) ?? 0) + remaining);
  }

  return {
    disposals,
    held,
    incomplete: [...unmatched].map(([symbol, unmatchedQuantity]) => ({ symbol, unmatchedQuantity })),
  };
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function buildPortfolioSummary(imports: StoredImport[], year: number): PortfolioSummaryResult {
  const all = imports.flatMap((i) => i.transactions);
  const { trades, excluded } = tradesFromTransactions(all);
  const { disposals, held, incomplete } = matchFifo(trades);
  const cgt = calculateCGT(disposals, year);

  const holdings: PortfolioHoldingRow[] = [];
  for (const [symbol, lots] of held) {
    const quantity = lots.reduce((s, l) => s + l.quantity, 0);
    const costBasis = lots.reduce((s, l) => s + l.cost, 0);
    if (quantity <= 1e-12) continue;
    holdings.push({
      symbol,
      name: symbol,
      type: 'stock',
      quantity,
      avgCost: round2(costBasis / quantity),
      costBasis: round2(costBasis),
      currentPrice: null,
      value: null,
      gain: null,
      gainPercent: null,
    });
  }
  holdings.sort((a, b) => a.symbol.localeCompare(b.symbol));

  const excludedBySource: Record<string, number> = {};
  for (const tx of excluded) {
    const key = tx?.source || 'unknown';
    excludedBySource[key] = (excludedBySource[key] ?? 0) + 1;
  }

  const notes = [
    'Only Trading 212 share trades in EUR are included. Rows from other exchanges, and rows in other currencies, are left out because they do not show the asset, the direction or a EUR value.',
    'Sales are matched to purchases first-in, first-out. Rules for sales and purchases made close together are not applied, and losses from earlier years are not brought forward.',
    'Irish-domiciled funds and most EU ETFs pay exit tax, not CGT, and cannot be told apart from shares here. Remove any you hold before relying on the CGT figure.',
    'No market prices are available, so current value and unrealised gains are not shown.',
  ];

  return {
    summary: {
      totalCost: round2(holdings.reduce((s, h) => s + h.costBasis, 0)),
      totalValue: null,
      totalGain: null,
      totalGainPercent: null,
      unrealizedGains: null,
      realizedGains: round2(cgt.netGain),
      cgtDue: round2(cgt.cgtDue),
      taxableGain: round2(cgt.taxableGain),
      exemptionUsed: round2(Math.min(cgt.annualExemption, Math.max(0, cgt.netGain))),
      pricesAvailable: false,
    },
    holdings,
    year,
    coverage: {
      importsRead: imports.length,
      tradesUsed: trades.length,
      rowsExcluded: excluded.length,
      excludedBySource,
      incompleteHistory: incomplete,
    },
    notes,
  };
}
