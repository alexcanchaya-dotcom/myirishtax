'use client';

import { useState } from 'react';
import { IRISH_SIA_RULES, compareIrishIsaWrappers } from '@/lib/irishIsa';
import { parseAmount } from '@/lib/parseAmount';

const eur = (n: number) =>
  `€${Math.round(n).toLocaleString('en-IE')}`;
const pct = (r: number) => `${(r * 100).toFixed(1).replace(/\.0$/, '')}%`;

const field =
  'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink';

export default function IrishIsaCalculator() {
  const [initialAmount, setInitialAmount] = useState('5000');
  const [annualContribution, setAnnualContribution] = useState('6000');
  const [years, setYears] = useState('10');
  const [annualReturnPct, setAnnualReturnPct] = useState('6');
  const [etfRate, setEtfRate] = useState<string>(String(IRISH_SIA_RULES.etfExitTax2027Bill));
  const [cgtRate, setCgtRate] = useState<string>(String(IRISH_SIA_RULES.cgtRateFromOct2026));
  const [includeCgtExemption, setIncludeCgtExemption] = useState(true);

  const result = compareIrishIsaWrappers({
    initialAmount: parseAmount(initialAmount),
    annualContribution: parseAmount(annualContribution),
    years: parseAmount(years) || 1,
    annualReturnPct: parseAmount(annualReturnPct),
    etfExitTaxRate: Number(etfRate),
    cgtRate: Number(cgtRate),
    includeCgtExemption,
  });

  const bestNet = Math.max(
    result.sia.finalNetValue,
    result.etf.finalNetValue,
    result.directShares.finalNetValue,
  );

  return (
    <section
      data-testid="irish-isa-calculator"
      className="rounded-xl border border-line bg-white p-5 text-ink"
    >
      <h2 className="text-xl font-semibold text-ink">
        Investment Account (Irish ISA) vs ETF Exit Tax vs Direct Shares CGT
      </h2>
      <p className="mt-2 text-sm text-ink-muted">
        Compare estimated after-tax value across Ireland&apos;s proposed Investment Account (Finance
        (No. 2) Bill 2026, launching 1 July 2027) and existing non-wrapper rules. Estimate only, not
        tax or investment advice.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm">
          Year 1 contribution (€, max €12,000 in SIA)
          <input
            aria-label="Year 1 contribution"
            className={field}
            inputMode="decimal"
            value={initialAmount}
            onChange={(e) => setInitialAmount(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Ongoing annual contribution (€/yr, max €12,000 in SIA)
          <input
            aria-label="Ongoing annual contribution"
            className={field}
            inputMode="decimal"
            value={annualContribution}
            onChange={(e) => setAnnualContribution(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Investment horizon (years, 1–20)
          <input
            aria-label="Investment horizon in years"
            className={field}
            type="number"
            min={1}
            max={20}
            value={years}
            onChange={(e) => setYears(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Expected annual return (%, 0–15)
          <input
            aria-label="Expected annual return"
            className={field}
            inputMode="decimal"
            value={annualReturnPct}
            onChange={(e) => setAnnualReturnPct(e.target.value)}
          />
        </label>
        <label className="text-sm">
          Outside-account ETF exit tax rate
          <select
            aria-label="ETF exit tax rate"
            className={field}
            value={etfRate}
            onChange={(e) => setEtfRate(e.target.value)}
          >
            <option value={String(IRISH_SIA_RULES.etfExitTax2027Bill)}>
              35% — Finance (No. 2) Act 2026 (from 1 Jan 2027)
            </option>
            <option value={String(IRISH_SIA_RULES.etfExitTax2026)}>
              38% — Enacted 2026 rate
            </option>
          </select>
        </label>
        <label className="text-sm">
          Outside-account direct shares CGT rate
          <select
            aria-label="Direct shares CGT rate"
            className={field}
            value={cgtRate}
            onChange={(e) => setCgtRate(e.target.value)}
          >
            <option value={String(IRISH_SIA_RULES.cgtRateFromOct2026)}>
              31% — From 7 Oct 2026 (Finance (No. 2) Act 2026)
            </option>
            <option value={String(IRISH_SIA_RULES.cgtRatePreOct2026)}>
              33% — Pre-7 Oct 2026 enacted rate
            </option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={includeCgtExemption}
            onChange={(e) => setIncludeCgtExemption(e.target.checked)}
          />
          Include €1,270 annual CGT personal exemption on direct shares disposal
        </label>
      </div>

      {result.cappedByAnnualLimit && (
        <p
          data-testid="sia-cap-warning"
          className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          Your input exceeds the €12,000 annual Investment Account contribution limit. To keep the
          comparison like-for-like, all three options below model{' '}
          <strong>{eur(result.effectiveInitialAmount)}</strong> in year 1 and{' '}
          <strong>{eur(result.effectiveAnnualContribution)}/year</strong> after that (
          {eur(result.totalContributed)} total contributed).
        </p>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div
          data-testid="sia-card"
          className={`rounded-lg border p-3 ${
            result.sia.finalNetValue === bestNet ? 'border-brand-700 bg-paper' : 'border-line'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
            Finance (No. 2) Act 2026 · Launches 1 Jul 2027
          </p>
          <h3 className="mt-1 font-semibold text-ink">New Investment Account (SIA)</h3>
          <p className="mt-2 text-2xl font-semibold text-ink">{eur(result.sia.finalNetValue)}</p>
          <p className="text-xs text-ink-muted">Estimated net value after {result.years} yrs</p>
          <dl className="mt-3 space-y-1 text-xs text-ink-muted">
            <div className="flex justify-between">
              <dt>Contributed</dt>
              <dd className="text-ink">{eur(result.totalContributed)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Total tax paid</dt>
              <dd className="font-semibold text-ink">{eur(result.sia.totalTaxPaid)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Net gain kept</dt>
              <dd className="text-ink">{eur(result.sia.netGain)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-ink-muted">
            {result.sia.firstYearAboveThreshold === null
              ? `Stays under €50,000 for all ${result.years} years (0% tax).`
              : `0% tax for ${result.sia.yearsTaxFree} yrs; 1%/yr on value above €50,000 from year ${result.sia.firstYearAboveThreshold}.`}
          </p>
        </div>

        <div
          data-testid="etf-card"
          className={`rounded-lg border p-3 ${
            result.etf.finalNetValue === bestNet ? 'border-brand-700 bg-paper' : 'border-line'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Outside account · 8-yr deemed disposal
          </p>
          <h3 className="mt-1 font-semibold text-ink">
            Irish / EU ETF ({pct(result.etf.exitTaxRate)} Exit Tax)
          </h3>
          <p className="mt-2 text-2xl font-semibold text-ink">{eur(result.etf.finalNetValue)}</p>
          <p className="text-xs text-ink-muted">Estimated net value after {result.years} yrs</p>
          <dl className="mt-3 space-y-1 text-xs text-ink-muted">
            <div className="flex justify-between">
              <dt>Contributed</dt>
              <dd className="text-ink">{eur(result.totalContributed)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Total tax paid</dt>
              <dd className="font-semibold text-ink">{eur(result.etf.totalTaxPaid)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Net gain kept</dt>
              <dd className="text-ink">{eur(result.etf.netGain)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-ink-muted">
            {result.etf.deemedDisposalEvents > 0
              ? `Includes ${result.etf.deemedDisposalEvents} tranche deemed-disposal charge(s) before exit.`
              : 'Exit tax applied on final disposal; 8-year rule triggers if held beyond 8 years.'}
          </p>
        </div>

        <div
          data-testid="shares-card"
          className={`rounded-lg border p-3 ${
            result.directShares.finalNetValue === bestNet ? 'border-brand-700 bg-paper' : 'border-line'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Outside account · Tax on disposal
          </p>
          <h3 className="mt-1 font-semibold text-ink">
            Direct Shares ({pct(result.directShares.cgtRate)} CGT)
          </h3>
          <p className="mt-2 text-2xl font-semibold text-ink">
            {eur(result.directShares.finalNetValue)}
          </p>
          <p className="text-xs text-ink-muted">Estimated net value after {result.years} yrs</p>
          <dl className="mt-3 space-y-1 text-xs text-ink-muted">
            <div className="flex justify-between">
              <dt>Contributed</dt>
              <dd className="text-ink">{eur(result.totalContributed)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Total tax paid</dt>
              <dd className="font-semibold text-ink">{eur(result.directShares.totalTaxPaid)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Net gain kept</dt>
              <dd className="text-ink">{eur(result.directShares.netGain)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-ink-muted">
            Capital growth only (exemption used: {eur(result.directShares.exemptionUsed)}).
            Dividends taxed separately at marginal rate.
          </p>
        </div>
      </div>

      <div data-testid="sia-summary-banner" className="mt-4 rounded-lg bg-paper p-3 text-sm text-ink">
        <p>
          <strong>Investment Account vs ETF:</strong>{' '}
          {result.siaVsEtfDiff >= 0
            ? `${eur(result.siaVsEtfDiff)} higher estimated net value inside the Investment Account.`
            : `${eur(Math.abs(result.siaVsEtfDiff))} lower estimated net value inside the Investment Account (1% annual charge above €50,000 outweighs exit tax over this horizon).`}
        </p>
        <p className="mt-1">
          <strong>Investment Account vs Direct Shares:</strong>{' '}
          {result.siaVsSharesDiff >= 0
            ? `${eur(result.siaVsSharesDiff)} higher estimated net value inside the Investment Account.`
            : `${eur(Math.abs(result.siaVsSharesDiff))} lower estimated net value inside the Investment Account on pure capital growth.`}
        </p>
      </div>

      <p className="mt-3 text-xs text-ink-muted">
        Model notes: Investment Account annual 1% tax above €50,000 is approximated from average
        start-of-year and end-of-year value (Finance (No. 2) Act 2026 uses the average of daily
        values). Excludes provider fees, inflation, and dividend withholding taxes. Estimate only,
        not tax advice.
      </p>
    </section>
  );
}
