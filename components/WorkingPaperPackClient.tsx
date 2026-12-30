'use client';

import { useMemo, useState } from 'react';
import {
  buildWorkingPaperPack,
  renderWorkingPaperHtml,
  workingPaperStatusLabels,
  WORKING_PAPER_DISCLAIMER,
  WORKING_PAPER_PROTOTYPE_BADGE,
} from '@/lib/workingPaperPack';
import { PROFILE_META, type TaxInsightProfile } from '@/lib/taxInsights';

const eur = (n: number) =>
  (n < 0 ? '-' : '') +
  '€' +
  Math.abs(n).toLocaleString('en-IE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const signedEur = (n: number) => (n > 0 ? '+' + eur(n) : eur(n));
const pct = (n: number) => n.toFixed(2) + '%';

function parseNumeric(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function WorkingPaperPackClient() {
  const [referenceLabel, setReferenceLabel] = useState('2026/2027 Personal Tax Record');
  const [profile, setProfile] = useState<TaxInsightProfile>('single');
  const [gross2026, setGross2026] = useState('75000');
  const [gross2027, setGross2027] = useState('75000');
  const [spouse2026, setSpouse2026] = useState('45000');
  const [spouse2027, setSpouse2027] = useState('45000');
  const [janNovGain, setJanNovGain] = useState('4500');
  const [decGain, setDecGain] = useState('6200');
  const [priorLosses, setPriorLosses] = useState('1000');

  const pack = useMemo(
    () =>
      buildWorkingPaperPack({
        profile,
        grossSalary2026: parseNumeric(gross2026),
        grossSalary2027: parseNumeric(gross2027),
        ...(profile === 'married-two'
          ? {
              spouseSalary2026: parseNumeric(spouse2026),
              spouseSalary2027: parseNumeric(spouse2027),
            }
          : {}),
        janNovNetCgtGain2026: parseNumeric(janNovGain),
        decNetCgtGain2026: parseNumeric(decGain),
        priorYearCgtLosses: parseNumeric(priorLosses),
        referenceLabel,
      }),
    [profile, gross2026, gross2027, spouse2026, spouse2027, janNovGain, decGain, priorLosses, referenceLabel],
  );

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleDownloadHtml = () => {
    const html = renderWorkingPaperHtml(pack);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'myirishtax-working-paper-2026-2027.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const statusLabels = workingPaperStatusLabels(pack.cgt.billEnacted);
  return (
    <div className="space-y-8">
      <div className="print:hidden rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <span className="font-semibold">{WORKING_PAPER_PROTOTYPE_BADGE}</span>
        <span className="ml-2 text-amber-900">
          Preview route gated behind NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED. No payment or checkout is connected.
        </span>
      </div>

      <section
        aria-label="Working paper inputs"
        className="print:hidden rounded-2xl border border-line bg-surface p-6 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-ink">Configure your 2026/2027 working paper</h2>
        <p className="mt-1 text-sm text-ink-muted">
          All PAYE, USC, PRSI, and CGT numbers update live from the verified 2026/2027 Irish tax engines.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-ink">Working-paper reference label</span>
            <input
              type="text"
              value={referenceLabel}
              onChange={(e) => setReferenceLabel(e.target.value)}
              maxLength={120}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
            />
          </label>

          <label className="block text-sm">
            <span className="font-medium text-ink">Filing status</span>
            <select
              value={profile}
              onChange={(e) => setProfile(e.target.value as TaxInsightProfile)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
            >
              {(Object.keys(PROFILE_META) as TaxInsightProfile[]).map((key) => (
                <option key={key} value={key}>
                  {PROFILE_META[key].label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-medium text-ink">
              {profile === 'married-two' ? 'Primary earner 2026 gross salary (€)' : '2026 gross salary (€)'}
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={gross2026}
              onChange={(e) => setGross2026(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
            />
          </label>

          <label className="block text-sm">
            <span className="font-medium text-ink">
              {profile === 'married-two' ? 'Primary earner 2027 gross salary (€)' : '2027 gross salary (€)'}
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={gross2027}
              onChange={(e) => setGross2027(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
            />
          </label>

          {profile === 'married-two' && (
            <>
              <label className="block text-sm">
                <span className="font-medium text-ink">Second earner 2026 gross salary (€)</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={spouse2026}
                  onChange={(e) => setSpouse2026(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
                />
              </label>
              <label className="block text-sm">
                <span className="font-medium text-ink">Second earner 2027 gross salary (€)</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={spouse2027}
                  onChange={(e) => setSpouse2027(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
                />
              </label>
            </>
          )}

          <label className="block text-sm">
            <span className="font-medium text-ink">1 Jan – 30 Nov 2026 net CGT gain (€)</span>
            <input
              type="number"
              min="0"
              step="100"
              value={janNovGain}
              onChange={(e) => setJanNovGain(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
            />
          </label>

          <label className="block text-sm">
            <span className="font-medium text-ink">1 Dec – 31 Dec 2026 net CGT gain (€)</span>
            <input
              type="number"
              min="0"
              step="100"
              value={decGain}
              onChange={(e) => setDecGain(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
            />
          </label>

          <label className="block text-sm sm:col-span-2">
            <span className="font-medium text-ink">Prior-year unused CGT losses brought forward (€)</span>
            <input
              type="number"
              min="0"
              step="100"
              value={priorLosses}
              onChange={(e) => setPriorLosses(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
          >
            Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50"
          >
            Download Working Paper (.html)
          </button>
        </div>
      </section>

      <article
        aria-label="Live A4 working paper preview"
        className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8 print:border-0 print:p-0 print:shadow-none"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-brand-700 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
              MyIrishTax.com &bull; Irish Tax Working-Paper Pack
            </p>
            <h2 className="mt-1 text-2xl font-bold text-ink">{pack.referenceLabel}</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Profile: {pack.paye.profileLabel} &bull; Generated: {pack.generatedDate}
            </p>
          </div>
          <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            {WORKING_PAPER_PROTOTYPE_BADGE}
          </span>
        </div>

        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
          <strong>Important:</strong> {WORKING_PAPER_DISCLAIMER}
        </div>

        <section className="mt-6">
          <h3 className="border-b border-line pb-1.5 text-base font-semibold text-ink">
            Section 1: 2026 vs 2027 PAYE, USC &amp; PRSI Summary
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-line bg-slate-50 p-3">
              <p className="text-xs uppercase text-ink-muted">2026 Net Take-Home</p>
              <p className="mt-0.5 text-lg font-bold text-ink">{eur(pack.paye.y2026.netAnnual)}</p>
              <p className="text-xs text-ink-muted">
                Eff. {pct(pack.paye.y2026.effectiveRatePct)} &bull; Marg. {pct(pack.paye.y2026.marginalRatePct)}
              </p>
            </div>
            <div className="rounded-lg border border-line bg-slate-50 p-3">
              <p className="text-xs uppercase text-ink-muted">2027 Net Take-Home</p>
              <p className="mt-0.5 text-lg font-bold text-ink">{eur(pack.paye.y2027.netAnnual)}</p>
              <p className="text-xs text-ink-muted">
                Eff. {pct(pack.paye.y2027.effectiveRatePct)} &bull; Marg. {pct(pack.paye.y2027.marginalRatePct)}
              </p>
            </div>
            <div className="rounded-lg border border-line bg-slate-50 p-3">
              <p className="text-xs uppercase text-ink-muted">Budget 2027 Policy Impact</p>
              <p className="mt-0.5 text-lg font-bold text-ink">
                {signedEur(pack.paye.budget2027PolicyImpact.takeHomeDiffAnnual)}/yr
              </p>
              <p className="text-xs text-ink-muted">
                {signedEur(pack.paye.budget2027PolicyImpact.takeHomeDiffMonthly)}/mo
              </p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-slate-50 text-left text-xs text-ink-muted">
                  <th className="px-2 py-2">Component</th>
                  <th className="px-2 py-2 text-right">2026</th>
                  <th className="px-2 py-2 text-right">{statusLabels.year2027}</th>
                  <th className="px-2 py-2 text-right">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="px-2 py-1.5">Gross Annual Income</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2026.grossIncome)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2027.grossIncome)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {signedEur(pack.paye.y2027.grossIncome - pack.paye.y2026.grossIncome)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5">Income Tax (PAYE)</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2026.incomeTax)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2027.incomeTax)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {signedEur(pack.paye.y2027.incomeTax - pack.paye.y2026.incomeTax)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5">USC</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2026.usc)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2027.usc)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {signedEur(pack.paye.y2027.usc - pack.paye.y2026.usc)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5">PRSI</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2026.prsi)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2027.prsi)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {signedEur(pack.paye.y2027.prsi - pack.paye.y2026.prsi)}
                  </td>
                </tr>
                <tr className="bg-slate-50 font-semibold">
                  <td className="px-2 py-1.5">Net Annual Take-Home</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2026.netAnnual)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.paye.y2027.netAnnual)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{signedEur(pack.paye.netAnnualChange)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 border-l-2 border-brand-700 bg-slate-50 px-3 py-2 text-xs text-ink-muted">
            {pack.paye.provisionalStatusNote}
          </p>
        </section>

        <section className="mt-6">
          <h3 className="border-b border-line pb-1.5 text-base font-semibold text-ink">
            Section 2: 2026 CGT Disposal Working Paper
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-line bg-slate-50 p-3">
              <p className="text-xs uppercase text-ink-muted">{statusLabels.decCgt}</p>
              <p className="mt-0.5 text-lg font-bold text-ink">{eur(pack.cgt.split.cgtDueAt31)}</p>
              <p className="text-xs text-ink-muted">
                Due {pack.cgt.decemberPaymentDueDate} (aim for {pack.cgt.suggestedPayByDate})
              </p>
            </div>
            <div className="rounded-lg border border-line bg-slate-50 p-3">
              <p className="text-xs uppercase text-ink-muted">{statusLabels.difference}</p>
              <p className="mt-0.5 text-lg font-bold text-ink">+{eur(pack.cgt.split.rateDifference)}</p>
              <p className="text-xs text-ink-muted">Dec at 33%: {eur(pack.cgt.split.cgtDueAt33)}</p>
            </div>
            <div className="rounded-lg border border-line bg-slate-50 p-3">
              <p className="text-xs uppercase text-ink-muted">Prior Losses Carry-Forward</p>
              <p className="mt-0.5 text-lg font-bold text-ink">{eur(pack.cgt.priorLossesCarryForward)}</p>
              <p className="text-xs text-ink-muted">Used in 2026: {eur(pack.cgt.priorLossesUsedTotal)}</p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-slate-50 text-left text-xs text-ink-muted">
                  <th className="px-2 py-2">CGT Line Item</th>
                  <th className="px-2 py-2 text-right">1 Jan – 30 Nov 2026</th>
                  <th className="px-2 py-2 text-right">1 Dec – 31 Dec 2026</th>
                  <th className="px-2 py-2 text-right">Full Year 2026</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="px-2 py-1.5">Net Chargeable Gains</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.janNovNetGainInput)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.decNetGainInput)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {eur(pack.cgt.totalNetGainsBeforePriorLosses)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5">Prior-Year Losses Applied</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(-pack.cgt.priorLossesAppliedToJanNov)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(-pack.cgt.priorLossesAppliedToDec)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(-pack.cgt.priorLossesUsedTotal)}</td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5">€1,270 Annual Exemption Used</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(-pack.cgt.split.exemptionUsedEarlier)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {eur(-pack.cgt.split.exemptionUsedDecember)}
                  </td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {eur(-(pack.cgt.split.exemptionUsedEarlier + pack.cgt.split.exemptionUsedDecember))}
                  </td>
                </tr>
                <tr className="bg-slate-50 font-semibold">
                  <td className="px-2 py-1.5">Taxable Gain</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.janNovTaxableGain)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.split.decemberTaxableGain)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">
                    {eur(pack.cgt.janNovTaxableGain + pack.cgt.split.decemberTaxableGain)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5">{statusLabels.cgt31}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.janNovCgtAt31)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.split.cgtDueAt31)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.totalCgtAllAt31)}</td>
                </tr>
                <tr>
                  <td className="px-2 py-1.5">{statusLabels.cgt33}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.janNovCgtAt33)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.split.cgtDueAt33)}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(pack.cgt.totalCgtAllAt33Fallback)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-6">
          <h3 className="border-b border-line pb-1.5 text-base font-semibold text-ink">
            Section 3: Revenue Form CG1 / Form 11 / myAccount Checklist
          </h3>
          <p className="mt-2 text-sm text-ink-muted">{pack.checklist.formGuidance}</p>
          <ul className="mt-3 space-y-2 text-sm text-ink">
            {pack.checklist.items.map((item) => (
              <li key={item.id} className="flex items-start gap-2">
                <span className="text-brand-700" aria-hidden="true">
                  &#9744;
                </span>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-l-2 border-brand-700 bg-slate-50 px-3 py-2 text-xs text-ink-muted">
            {pack.checklist.recordRetentionNote}
          </p>
        </section>

        <footer className="mt-6 flex flex-wrap justify-between gap-2 border-t border-line pt-3 text-xs text-ink-muted">
          <span>{WORKING_PAPER_DISCLAIMER}</span>
          <span>MyIrishTax.com &bull; 2026 CGT return due {pack.cgt.returnDueDate}</span>
        </footer>
      </article>
    </div>
  );
}
