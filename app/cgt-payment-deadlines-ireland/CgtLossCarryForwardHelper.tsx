'use client';

import { useState } from 'react';
import { parseAmount } from '@/lib/parseAmount';
import { CGT_ANNUAL_EXEMPTION } from '@/lib/capitalGainsTax';
import {
  LOSS_PERIODS,
  LOSS_REMINDERS,
  LossPeriod,
  calculateLossCarryForward
} from '@/lib/cgtLossCarryForward';

const eur = (n: number) =>
  '€' +
  n.toLocaleString('en-IE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
const longDate = (d: string) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString('en-IE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });

export default function CgtLossCarryForwardHelper() {
  const [gains, setGains] = useState('10000');
  const [losses, setLosses] = useState('3000');
  const [bf, setBf] = useState('2000');
  const [period, setPeriod] = useState<LossPeriod>('december');
  const r = calculateLossCarryForward({
    gains: parseAmount(gains),
    currentLosses: parseAmount(losses),
    broughtForward: parseAmount(bf),
    period
  });
  const rows: [string, string][] = [
    ['Chargeable gains for 2026', eur(r.gains)],
    ['Less 2026 losses used', '−' + eur(r.currentLossesUsed)],
    ['Less losses brought forward used', '−' + eur(r.broughtForwardUsed)],
    [
      'Less ' + eur(CGT_ANNUAL_EXEMPTION) + ' exemption used',
      '−' + eur(r.exemptionUsed)
    ],
    ['Taxable gain', eur(r.taxableGain)],
    [
      'Estimated CGT at ' +
        Math.round(r.rate * 100) +
        '%' +
        (r.provisional ? ' (provisional)' : ''),
      eur(r.cgtDue)
    ]
  ];
  const field = (
    label: string,
    v: string,
    set: (s: string) => void,
    id: string
  ) => (
    <label htmlFor={id} className="block text-sm">
      {label}
      <input
        id={id}
        inputMode="decimal"
        value={v}
        onChange={(e) => set(e.target.value)}
        className="mt-1 block w-full rounded border px-2 py-1"
      />
    </label>
  );
  return (
    <section
      id="cgt-loss-carry-forward"
      data-testid="cgt-loss-helper"
      className="mx-auto my-8 max-w-3xl rounded-lg border p-4"
    >
      <h2 className="text-xl font-semibold">
        CGT loss offset and carry-forward helper
      </h2>
      <p className="text-sm">
        Losses come off your gains first: this year’s losses, then losses
        brought forward, then the {eur(CGT_ANNUAL_EXEMPTION)} exemption. You
        cannot hold losses back to use the exemption.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {field('2026 chargeable gains (€)', gains, setGains, 'lcf-gains')}
        {field('2026 allowable losses (€)', losses, setLosses, 'lcf-losses')}
        {field('Unused losses brought forward (€)', bf, setBf, 'lcf-bf')}
        <label htmlFor="lcf-period" className="block text-sm">
          When the gains were made
          <select
            id="lcf-period"
            value={period}
            onChange={(e) => setPeriod(e.target.value as LossPeriod)}
            className="mt-1 block w-full rounded border px-2 py-1"
          >
            {LOSS_PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <table className="mt-4 w-full text-sm">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <td className="py-1">{k}</td>
              <td className="text-right">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-sm">
        {period === 'december'
          ? 'December 2026 gains: pay by 31 January 2027. That date is a Sunday, so plan to pay before the weekend.'
          : 'Gains from 1 January to 30 November 2026 were due by 15 December 2026. That date has passed; pay as soon as possible.'}{' '}
        File your return by {longDate(r.returnDeadline)}.
      </p>
      {r.exemptionUnused > 0 && (
        <p className="text-sm">
          Unused exemption: {eur(r.exemptionUnused)}. This is lost and does not
          carry forward.
        </p>
      )}
      <h3 className="mt-4 font-semibold">Losses to carry into 2027</h3>
      <table className="w-full text-sm">
        <tbody>
          <tr>
            <td>Unused 2026 losses</td>
            <td className="text-right">{eur(r.currentLossesCarriedForward)}</td>
          </tr>
          <tr>
            <td>Losses brought forward still unused</td>
            <td className="text-right">
              {eur(r.broughtForwardCarriedForward)}
            </td>
          </tr>
          <tr>
            <td className="font-semibold">Total carried forward</td>
            <td className="text-right font-semibold">
              {eur(r.totalCarriedForward)}
            </td>
          </tr>
        </tbody>
      </table>
      <ul className="mt-3 list-disc pl-5 text-sm">
        {LOSS_REMINDERS.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  );
}
