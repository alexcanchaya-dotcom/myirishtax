'use client';
import { useState } from 'react';
import {
  calculateSpouseCgt,
  PERIODS,
  ANNUAL_EXEMPTION,
  type DisposalPeriod
} from '@/lib/cgtSpouseHelper';

const eur = (n: number) =>
  '€' +
  n.toLocaleString('en-IE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

function Num({
  id,
  label,
  value,
  onChange
}: {
  id: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label htmlFor={id} className="block text-sm">
      {label}
      <input
        id={id}
        type="number"
        min={0}
        inputMode="decimal"
        value={value || ''}
        placeholder="0"
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="mt-1 w-full rounded border px-2 py-1"
      />
    </label>
  );
}

export default function MarriedCoupleCgtHelper() {
  const [s1g, setS1g] = useState(0),
    [s1l, setS1l] = useState(0);
  const [s2g, setS2g] = useState(0),
    [s2l, setS2l] = useState(0);
  const [jointOn, setJointOn] = useState(false),
    [jg, setJg] = useState(0),
    [jl, setJl] = useState(0);
  const [period, setPeriod] = useState<DisposalPeriod>('december');
  const [transfer, setTransfer] = useState(true);
  const r = calculateSpouseCgt({
    spouse1: { gain: s1g, loss: s1l },
    spouse2: { gain: s2g, loss: s2l },
    joint: jointOn ? { gain: jg, loss: jl } : undefined,
    period,
    transferLosses: transfer
  });
  const rows: [string, (s: typeof r.spouse1) => string][] = [
    ['Gains', (s) => eur(s.gain)],
    ['Own losses', (s) => eur(s.ownLoss)],
    ['Loss received from spouse', (s) => eur(s.lossReceived)],
    ['Loss passed to spouse', (s) => eur(s.lossPassedOn)],
    ['Net gain after losses', (s) => eur(Math.max(0, s.netAfterLosses))],
    ['Loss to carry forward', (s) => eur(s.lossCarriedForward)],
    ['€1,270 exemption used', (s) => eur(s.exemptionUsed)],
    ['Exemption unused (not transferable)', (s) => eur(s.exemptionUnused)],
    ['Taxable gain', (s) => eur(s.taxable)],
    ['CGT', (s) => eur(s.cgt)]
  ];
  return (
    <section
      id="married-couple-cgt"
      data-testid="married-couple-cgt-helper"
      className="mx-auto my-8 max-w-3xl rounded-lg border p-4"
    >
      <h2 className="text-xl font-semibold">
        Married couples and civil partners: two exemptions, shared losses
      </h2>
      <p className="mt-2 text-sm">
        Each spouse or civil partner has their own €
        {ANNUAL_EXEMPTION.toLocaleString('en-IE')} annual exemption. An unused
        exemption cannot be transferred to the other spouse, so €2,540 is only
        available when both of you have gains, for example on a jointly owned
        asset. If you live together, losses one of you cannot use can reduce the
        other's gains in the same year, unless you elect for separate treatment.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Num
          id="sp1-gain"
          label="Spouse 1 gains (own assets)"
          value={s1g}
          onChange={setS1g}
        />
        <Num
          id="sp1-loss"
          label="Spouse 1 losses"
          value={s1l}
          onChange={setS1l}
        />
        <Num
          id="sp2-gain"
          label="Spouse 2 gains (own assets)"
          value={s2g}
          onChange={setS2g}
        />
        <Num
          id="sp2-loss"
          label="Spouse 2 losses"
          value={s2l}
          onChange={setS2l}
        />
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={jointOn}
          onChange={(e) => setJointOn(e.target.checked)}
        />{' '}
        Jointly owned asset (split 50/50)
      </label>
      {jointOn && (
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Num
            id="joint-gain"
            label="Joint asset gain (total)"
            value={jg}
            onChange={setJg}
          />
          <Num
            id="joint-loss"
            label="Joint asset loss (total)"
            value={jl}
            onChange={setJl}
          />
        </div>
      )}
      <label htmlFor="sp-period" className="mt-3 block text-sm">
        Disposal period
        <select
          id="sp-period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as DisposalPeriod)}
          className="mt-1 w-full rounded border px-2 py-1"
        >
          {(Object.keys(PERIODS) as DisposalPeriod[]).map((k) => (
            <option key={k} value={k}>
              {PERIODS[k].label}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={transfer}
          onChange={(e) => setTransfer(e.target.checked)}
        />{' '}
        Apply spousal loss transfer (no separate-treatment election)
      </label>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr>
            <th className="text-left"></th>
            <th className="text-right">Spouse 1</th>
            <th className="text-right">Spouse 2</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, f]) => (
            <tr key={k}>
              <td>{k}</td>
              <td className="text-right">{f(r.spouse1)}</td>
              <td className="text-right">{f(r.spouse2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 font-semibold" data-testid="spouse-combined-cgt">
        Combined CGT: {eur(r.combinedCgt)} at {Math.round(r.rate * 100)}%
        {r.provisional ? ' (provisional)' : ''}
      </p>
      {r.savingVsSingleOwner !== null && (
        <p className="text-sm">
          Joint ownership saves {eur(r.savingVsSingleOwner)} compared with one
          spouse owning the asset outright.
        </p>
      )}
      <p className="mt-2 text-sm">{r.due}</p>
      {r.provisional && (
        <p className="text-xs">
          The 31% rate was introduced by a Financial Resolution on 6 October
          2026 and applies until the Finance (No. 2) Bill 2026 is enacted.
        </p>
      )}
      <p className="mt-2 text-xs">
        Estimate only, not tax advice. Based on Revenue guidance on the annual
        exemption and on spouses and civil partners (TCA 1997 s.601 and s.1028).
        Each spouse files and pays their own CGT.
      </p>
    </section>
  );
}
