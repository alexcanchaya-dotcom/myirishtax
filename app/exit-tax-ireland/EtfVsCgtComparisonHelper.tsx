'use client';

import { useState } from 'react';
import {
  ETF_CGT_PERIODS,
  compareEtfVsCgt,
  type EtfCgtPeriod
} from '@/lib/etfVsCgtHelper';
import { parseAmount } from '@/lib/parseAmount';

const eur = (n: number) =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (r: number) => `${(r * 100).toFixed(1).replace(/\.0$/, '')}%`;
const field =
  'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink';

export default function EtfVsCgtComparisonHelper() {
  const [gain, setGain] = useState('10000');
  const [losses, setLosses] = useState('0');
  const [period, setPeriod] = useState<EtfCgtPeriod>('december');
  const [exempt, setExempt] = useState(true);
  const r = compareEtfVsCgt({
    gain: parseAmount(gain),
    losses: parseAmount(losses),
    period,
    includeExemption: exempt
  });
  const cgtLabel = `Direct shares (CGT ${pct(r.cgt.rate)}${r.cgt.provisional ? ' provisional' : ''})`;
  return (
    <section
      data-testid="etf-vs-cgt-helper"
      className="rounded-xl border border-line bg-white p-4 text-ink"
    >
      <h2 className="text-xl font-semibold text-ink">
        2026 gains: ETF exit tax (38%) vs direct shares CGT (31% / 33%)
      </h2>
      <p className="mt-2 text-sm text-ink-muted">
        Compare the tax on the same 2026 gain under each regime. Estimate only,
        not tax advice.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Realised gain (€)
          <input
            className={field}
            inputMode="decimal"
            value={gain}
            onChange={(e) => setGain(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Capital losses available (€, CGT side only)
          <input
            className={field}
            inputMode="decimal"
            value={losses}
            onChange={(e) => setLosses(e.target.value)}
          />
        </label>
        <label className="text-sm sm:col-span-2">
          Disposal period
          <select
            className={field}
            value={period}
            onChange={(e) => setPeriod(e.target.value as EtfCgtPeriod)}
          >
            {ETF_CGT_PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={exempt}
            onChange={(e) => setExempt(e.target.checked)}
          />
          Include €1,270 CGT annual exemption
        </label>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div
          data-testid="etf-card"
          className="rounded-lg border border-line p-3"
        >
          <h3 className="font-semibold">UCITS ETF (Exit Tax 38%)</h3>
          <p>
            Exemption: {eur(0)} · Losses used: {eur(0)}
          </p>
          <p>
            Tax due: <strong>{eur(r.etf.tax)}</strong>
          </p>
          <p>Effective rate: {pct(r.etf.effectiveRate)}</p>
          <p>Net gain kept: {eur(r.etf.net)}</p>
        </div>
        <div
          data-testid="cgt-card"
          className="rounded-lg border border-line p-3"
        >
          <h3 className="font-semibold">{cgtLabel}</h3>
          <p>
            Exemption: {eur(r.cgt.exemption)} · Losses used:{' '}
            {eur(r.cgt.lossesUsed)}
          </p>
          <p>
            Tax due: <strong>{eur(r.cgt.tax)}</strong>
          </p>
          <p>Effective rate: {pct(r.cgt.effectiveRate)}</p>
          <p>Net gain kept: {eur(r.cgt.net)}</p>
        </div>
      </div>
      <p data-testid="etf-cgt-difference" className="mt-3 font-semibold">
        {r.difference > 0
          ? `Direct shares pay ${eur(r.difference)} less tax on this gain.`
          : r.difference < 0
            ? `The ETF pays ${eur(-r.difference)} less tax on this gain.`
            : 'No difference in tax on this gain.'}
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink-muted">
        <li>
          €1,270 annual exemption: CGT only. Exit tax has no exemption, so in this
          2026 comparison the ETF pays 38% from the first euro.
        </li>
        <li>
          Capital losses: set against CGT gains only. They do not reduce exit
          tax, and this helper never uses them on the ETF side.
        </li>
        <li>
          Deemed disposal: ETFs only. Every {r.deemedDisposalYears} years you
          are taxed as if you sold, even if you did not. Direct shares are taxed
          when you dispose of them.
        </li>
        <li>{r.paymentNote}</li>
        {r.cgt.provisional && (
          <li>
            31% applies from 7 October 2026 and is provisional until the Finance
            (No. 2) Bill 2026 is enacted.
          </li>
        )}
      </ul>
      <p className="mt-3 text-xs text-ink-muted">
        Estimate only, not tax advice. One gain, one regime each; other reliefs
        are not modelled.
      </p>
    </section>
  );
}
