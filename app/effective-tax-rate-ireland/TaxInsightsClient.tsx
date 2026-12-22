'use client';

import React, { useMemo, useState } from 'react';
import { CalculatorInput } from '@/components/CalculatorInput';
import {
  buildBudget2027ImpactTable,
  buildEffectiveVsMarginalCurve,
  calculateTaxInsightSnapshot,
  compareBudget2027Insight,
  PROFILE_META,
  type TaxInsightProfile,
  type TaxInsightYear,
} from '@/lib/taxInsights';

const eur = (n: number) => `€${Math.round(n).toLocaleString('en-IE')}`;
const eur2 = (n: number) =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const signedEur = (n: number) => {
  if (Math.abs(n) < 0.5) return '€0';
  return `${n > 0 ? '+' : '−'}${eur(Math.abs(n))}`;
};
const signedEur2 = (n: number) => {
  if (Math.abs(n) < 0.005) return '€0.00';
  return `${n > 0 ? '+' : '−'}${eur2(Math.abs(n))}`;
};
const pct1 = (n: number) => `${n.toFixed(1)}%`;

const PROFILES: TaxInsightProfile[] = ['single', 'married-one', 'married-two'];

export function TaxInsightsClient() {
  const [profile, setProfile] = useState<TaxInsightProfile>('single');
  const [chartYear, setChartYear] = useState<TaxInsightYear>(2027);
  const [salary, setSalary] = useState<number>(60000);
  const [spouseSalary, setSpouseSalary] = useState<number>(40000);

  const activeComparison = useMemo(
    () =>
      compareBudget2027Insight({
        income: salary,
        profile,
        ...(profile === 'married-two' ? { spouseIncome: spouseSalary } : {}),
      }),
    [salary, profile, spouseSalary],
  );

  const activeSnapshot = chartYear === 2027 ? activeComparison.y2027 : activeComparison.y2026;

  const impactRows = useMemo(() => buildBudget2027ImpactTable(profile), [profile]);
  const curvePoints = useMemo(
    () => buildEffectiveVsMarginalCurve(profile, chartYear),
    [profile, chartYear],
  );

  // SVG chart dimensions (responsive viewBox, zero external dependencies)
  const W = 640;
  const H = 260;
  const PAD = { top: 20, right: 20, bottom: 38, left: 46 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const minX = 20000;
  const maxX = 150000;
  const maxY = 60;

  const xPos = (inc: number) =>
    PAD.left + (Math.min(maxX, Math.max(minX, inc)) - minX) / (maxX - minX) * plotW;
  const yPos = (rate: number) =>
    PAD.top + plotH - (Math.min(maxY, Math.max(0, rate)) / maxY) * plotH;

  const effPath = curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xPos(pt.grossIncome).toFixed(1)},${yPos(pt.effectiveRatePct).toFixed(1)}`)
    .join(' ');
  const effAreaPath = `${effPath} L${xPos(maxX).toFixed(1)},${(PAD.top + plotH).toFixed(1)} L${xPos(minX).toFixed(1)},${(PAD.top + plotH).toFixed(1)} Z`;
  const margPath = curvePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xPos(pt.grossIncome).toFixed(1)},${yPos(pt.marginalRatePct).toFixed(1)}`)
    .join(' ');

  const markerIncome = Math.min(maxX, Math.max(minX, activeSnapshot.grossIncome));
  const markerX = xPos(markerIncome);
  const markerSnapshot = useMemo(
    () => calculateTaxInsightSnapshot({ income: markerIncome, profile, taxYear: chartYear }),
    [markerIncome, profile, chartYear],
  );

  const sliderMax = 150000;
  const sliderMin = 20000;

  return (
    <div className="space-y-10">
      {/* Interactive Controls & Live Summary */}
      <section className="card" aria-labelledby="insights-controls-heading" data-testid="tax-insights-interactive">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="insights-controls-heading" className="text-xl font-semibold text-ink">
              Your effective rate &amp; Budget 2027 impact
            </h2>
            <p className="mt-1 text-sm text-ink-muted">{PROFILE_META[profile].description}</p>
          </div>
          <div className="inline-flex rounded-lg border border-line bg-paper p-1" role="group" aria-label="Tax year">
            {([2026, 2027] as const).map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setChartYear(yr)}
                aria-pressed={chartYear === yr}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  chartYear === yr
                    ? 'bg-brand-600 text-white'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        {/* Profile Selector */}
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Household profile">
          {PROFILES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setProfile(p)}
              aria-pressed={profile === p}
              className={profile === p ? 'btn-primary' : 'btn-quiet'}
            >
              {PROFILE_META[p].label}
            </button>
          ))}
        </div>

        {/* Salary Inputs & Slider */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <CalculatorInput
            label={profile === 'married-two' ? 'Your gross salary (per year)' : 'Gross annual salary'}
            value={salary}
            onChange={setSalary}
            prefix="€"
            hint="Enter any annual PAYE salary, or drag the slider below."
          />
          {profile === 'married-two' ? (
            <CalculatorInput
              label="Spouse / partner gross salary (per year)"
              value={spouseSalary}
              onChange={setSpouseSalary}
              prefix="€"
              hint="Jointly assessed household totals are shown below."
            />
          ) : (
            <div className="flex flex-col justify-end pb-1">
              <label htmlFor="salary-slider" className="text-sm font-medium text-ink">
                Quick salary slider ({eur(Math.min(sliderMax, Math.max(sliderMin, salary)))})
              </label>
              <input
                id="salary-slider"
                type="range"
                min={sliderMin}
                max={sliderMax}
                step={1000}
                value={Math.min(sliderMax, Math.max(sliderMin, salary))}
                onChange={(e) => setSalary(Number(e.target.value))}
                className="mt-3 w-full accent-brand-600"
              />
              <div className="mt-1 flex justify-between text-xs text-ink-muted">
                <span>€20k</span>
                <span>€60k</span>
                <span>€100k</span>
                <span>€150k</span>
              </div>
            </div>
          )}
        </div>

        {/* KPI Cards */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              {chartYear} Effective rate
            </p>
            <p className="mt-1 font-serif text-2xl font-semibold text-brand-700 tabular-nums">
              {pct1(activeSnapshot.effectiveRatePct)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {eur(activeSnapshot.totalTax)} total tax on {eur(activeSnapshot.grossIncome)}
            </p>
          </div>

          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              {chartYear} Marginal rate
            </p>
            <p className="mt-1 font-serif text-2xl font-semibold text-ink tabular-nums">
              {pct1(activeSnapshot.marginalRatePct)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Tax on next €1,000 ({pct1(activeSnapshot.marginalRatePct - activeSnapshot.effectiveRatePct)} above effective)
            </p>
          </div>

          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              Budget 2027 change
            </p>
            <p className="mt-1 font-serif text-2xl font-semibold text-brand-700 tabular-nums">
              {signedEur(activeComparison.takeHomeDiffAnnual)}/yr
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {signedEur(activeComparison.takeHomeDiffMonthly)}/mo · {signedEur2(activeComparison.takeHomeDiffWeekly)}/wk
            </p>
          </div>

          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              {chartYear} Take-home pay
            </p>
            <p className="mt-1 font-serif text-2xl font-semibold text-ink tabular-nums">
              {eur(activeSnapshot.netAnnual)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {eur(activeSnapshot.netMonthly)}/mo · {pct1(activeSnapshot.takeHomePct)} kept
            </p>
          </div>
        </div>

        {/* Stacked Horizontal Breakdown Bar */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-ink">
              Where every euro of {eur(activeSnapshot.grossIncome)} goes ({chartYear})
            </span>
            <span className="text-xs text-ink-muted">Income Tax + USC + PRSI vs Take-home</span>
          </div>
          <div
            className="mt-2 flex h-7 w-full overflow-hidden rounded-lg border border-line bg-paper"
            role="img"
            aria-label={`Salary breakdown: ${pct1(activeSnapshot.takeHomePct)} take-home, ${pct1(activeSnapshot.incomeTaxPct)} income tax, ${pct1(activeSnapshot.uscPct)} USC, ${pct1(activeSnapshot.prsiPct)} PRSI`}
          >
            <div
              style={{ width: `${activeSnapshot.takeHomePct}%` }}
              className="bg-brand-600 transition-all"
              title={`Take-home: ${eur(activeSnapshot.netAnnual)} (${pct1(activeSnapshot.takeHomePct)})`}
            />
            <div
              style={{ width: `${activeSnapshot.incomeTaxPct}%` }}
              className="bg-amber-600 transition-all"
              title={`Income Tax: ${eur(activeSnapshot.incomeTax)} (${pct1(activeSnapshot.incomeTaxPct)})`}
            />
            <div
              style={{ width: `${activeSnapshot.uscPct}%` }}
              className="bg-slate-600 transition-all"
              title={`USC: ${eur(activeSnapshot.usc)} (${pct1(activeSnapshot.uscPct)})`}
            />
            <div
              style={{ width: `${activeSnapshot.prsiPct}%` }}
              className="bg-teal-400 transition-all"
              title={`PRSI: ${eur(activeSnapshot.prsi)} (${pct1(activeSnapshot.prsiPct)})`}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-sm bg-brand-600" aria-hidden="true" />
              <span>
                <strong className="text-ink">Take-home:</strong> {eur(activeSnapshot.netAnnual)} ({pct1(activeSnapshot.takeHomePct)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-sm bg-amber-600" aria-hidden="true" />
              <span>
                <strong className="text-ink">Income Tax:</strong> {eur(activeSnapshot.incomeTax)} ({pct1(activeSnapshot.incomeTaxPct)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-sm bg-slate-600" aria-hidden="true" />
              <span>
                <strong className="text-ink">USC:</strong> {eur(activeSnapshot.usc)} ({pct1(activeSnapshot.uscPct)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-sm bg-teal-400" aria-hidden="true" />
              <span>
                <strong className="text-ink">PRSI:</strong> {eur(activeSnapshot.prsi)} ({pct1(activeSnapshot.prsiPct)})
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Effective vs Marginal Tax Rate SVG Curve */}
      <section className="card" aria-labelledby="curve-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="curve-heading" className="text-xl font-semibold text-ink">
            Effective vs marginal tax rate across Irish salaries ({chartYear})
          </h2>
          <span className="text-xs text-ink-muted">
            {PROFILE_META[profile].label} · €20k to €150k
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          The dashed line shows the tax rate on your next €1,000 (marginal rate). The solid green line shows the
          actual share of your total salary going to Income Tax, USC and PRSI combined (effective rate).
        </p>

        <div className="mt-4 overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full min-w-[320px]"
            role="img"
            aria-labelledby="curve-svg-title curve-svg-desc"
          >
            <title id="curve-svg-title">
              {`Irish effective tax rate vs marginal tax rate from €20,000 to €150,000 (${chartYear})`}
            </title>
            <desc id="curve-svg-desc">
              Line chart comparing combined effective tax rate against marginal tax rate across Irish salary levels.
            </desc>

            {/* Horizontal grid lines */}
            {[0, 15, 30, 45, 60].map((tick) => {
              const y = yPos(tick);
              return (
                <g key={tick}>
                  <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="#e2dfd6" strokeWidth="1" />
                  <text x={PAD.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#5a635f">
                    {tick}%
                  </text>
                </g>
              );
            })}

            {/* X-axis labels */}
            {[20000, 40000, 60000, 80000, 100000, 125000, 150000].map((inc) => (
              <text
                key={inc}
                x={xPos(inc)}
                y={H - 12}
                textAnchor="middle"
                fontSize="11"
                fill="#5a635f"
              >
                €{inc / 1000}k
              </text>
            ))}

            {/* Effective area fill */}
            <path d={effAreaPath} fill="#d5ebe6" fillOpacity="0.45" />

            {/* Marginal line (dashed) */}
            <path
              d={margPath}
              fill="none"
              stroke="#1c2422"
              strokeWidth="2"
              strokeDasharray="5 4"
            />

            {/* Effective line (solid brand) */}
            <path d={effPath} fill="none" stroke="#1f534a" strokeWidth="2.5" />

            {/* Current salary vertical marker */}
            <line
              x1={markerX}
              x2={markerX}
              y1={PAD.top}
              y2={PAD.top + plotH}
              stroke="#2a6b5f"
              strokeWidth="1.25"
              strokeDasharray="3 3"
            />
            <circle
              cx={markerX}
              cy={yPos(markerSnapshot.effectiveRatePct)}
              r="4.5"
              fill="#1f534a"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <circle
              cx={markerX}
              cy={yPos(markerSnapshot.marginalRatePct)}
              r="4"
              fill="#1c2422"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-5 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-5 bg-brand-600" aria-hidden="true" />
            <strong className="text-ink">Effective tax rate</strong> (Income Tax + USC + PRSI % of gross)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-0.5 w-5 border-t-2 border-dashed border-ink" aria-hidden="true" />
            <strong className="text-ink">Marginal tax rate</strong> (tax on next €1,000)
          </span>
        </div>
      </section>

      {/* What Budget 2027 does to your taxes: 2026 vs 2027 table */}
      <section className="card" aria-labelledby="budget-table-heading">
        <h2 id="budget-table-heading" className="text-xl font-semibold text-ink">
          What Budget 2027 does to your taxes ({PROFILE_META[profile].label})
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Year-on-year 2026 vs 2027 take-home pay and effective tax rate computed directly from the verified
          Budget 2027 / Finance (No. 2) Bill 2026 bands, credits, USC thresholds and scheduled Class A PRSI rates.
          {profile === 'married-two'
            ? ' Married 2-earner rows model an equal 50/50 split of household gross salary.'
            : ''}
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-ink">
                <th className="py-2 pr-3 font-semibold">Gross salary</th>
                <th className="py-2 pr-3 font-semibold">2026 take-home</th>
                <th className="py-2 pr-3 font-semibold">2027 take-home</th>
                <th className="py-2 pr-3 font-semibold">2027 change / yr</th>
                <th className="py-2 pr-3 font-semibold">Change / wk</th>
                <th className="py-2 pr-3 font-semibold">2027 effective</th>
                <th className="py-2 font-semibold">2027 marginal</th>
              </tr>
            </thead>
            <tbody>
              {impactRows.map((row) => (
                <tr key={row.grossIncome} className="border-b border-line last:border-0">
                  <td className="py-2.5 pr-3 font-medium text-ink tabular-nums">
                    {eur(row.grossIncome)}
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums">{eur(row.y2026.netAnnual)}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{eur(row.y2027.netAnnual)}</td>
                  <td className="py-2.5 pr-3 font-medium text-brand-700 tabular-nums">
                    {signedEur(row.takeHomeDiffAnnual)}
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums">{signedEur2(row.takeHomeDiffWeekly)}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{pct1(row.y2027.effectiveRatePct)}</td>
                  <td className="py-2.5 tabular-nums">{pct1(row.y2027.marginalRatePct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
