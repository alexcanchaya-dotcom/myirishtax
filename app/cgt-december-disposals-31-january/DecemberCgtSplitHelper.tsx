'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CGT_ANNUAL_EXEMPTION } from '@/lib/capitalGainsTax';
import { parseAmount } from '@/lib/parseAmount';
import {
  DECEMBER_PAYMENT_CHECKLIST,
  calculateDecemberSplit
} from '@/lib/cgtDecemberSplitHelper';

const eur = (n: number) =>
  '€' +
  n.toLocaleString('en-IE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const eurWholeOrCents = (n: number) =>
  '€' +
  n.toLocaleString('en-IE', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2
  });

export default function DecemberCgtSplitHelper() {
  const [janNovInput, setJanNovInput] = useState('0');
  const [decInput, setDecInput] = useState('10000');
  const [exemptionAlreadyUsed, setExemptionAlreadyUsed] = useState(false);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const result = calculateDecemberSplit({
    janNovNetGains: parseAmount(janNovInput),
    decemberNetGains: parseAmount(decInput),
    exemptionAlreadyUsed
  });

  const checkedCount = DECEMBER_PAYMENT_CHECKLIST.filter(
    (item) => checkedItems[item.id]
  ).length;

  const toggleItem = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="december-cgt-split-helper"
      data-testid="december-cgt-split-helper"
      className="mx-auto my-8 max-w-2xl rounded-lg border p-4 sm:p-6"
    >
      <h2 className="text-xl font-semibold">
        December 2026 CGT split-year (31% vs 33%) &amp; 31 January payment
        helper
      </h2>
      <p className="mt-1 text-sm">
        Check how much of your single {eurWholeOrCents(CGT_ANNUAL_EXEMPTION)}{' '}
        annual exemption remains for December 2026 disposals, compare the 31%
        rate (now law) with the 33% rate that applied up to 6 October 2026, and run through the 31
        January 2027 payment checklist.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label htmlFor="cgt-split-jan-nov" className="block text-sm">
          Net chargeable gains: 1 Jan – 30 Nov 2026 (€)
          <input
            id="cgt-split-jan-nov"
            inputMode="decimal"
            value={janNovInput}
            onChange={(e) => setJanNovInput(e.target.value)}
            className="mt-1 block w-full rounded border px-2 py-1"
          />
          <span className="mt-1 block text-xs opacity-75">
            15 December 2026 payment date has passed.
          </span>
        </label>

        <label htmlFor="cgt-split-dec" className="block text-sm">
          Net chargeable gains: December 2026 (€)
          <input
            id="cgt-split-dec"
            inputMode="decimal"
            value={decInput}
            onChange={(e) => setDecInput(e.target.value)}
            className="mt-1 block w-full rounded border px-2 py-1"
          />
          <span className="mt-1 block text-xs opacity-75">
            Due by 31 January 2027 (Sunday).
          </span>
        </label>
      </div>

      <label
        htmlFor="cgt-split-exemption-used"
        className="mt-3 flex items-start gap-2 text-sm"
      >
        <input
          id="cgt-split-exemption-used"
          type="checkbox"
          checked={exemptionAlreadyUsed}
          onChange={(e) => setExemptionAlreadyUsed(e.target.checked)}
          className="mt-1"
        />
        <span>
          My {eurWholeOrCents(CGT_ANNUAL_EXEMPTION)} annual exemption was
          already used against earlier 2026 gains
        </span>
      </label>

      <table className="mt-4 w-full text-sm">
        <tbody>
          <tr>
            <td className="py-1">
              Remaining {eurWholeOrCents(CGT_ANNUAL_EXEMPTION)} exemption for
              December 2026
            </td>
            <td className="text-right">
              {eurWholeOrCents(result.exemptionRemainingForDecember)}
            </td>
          </tr>
          <tr>
            <td className="py-1">December 2026 taxable gain</td>
            <td className="text-right">{eur(result.decemberTaxableGain)}</td>
          </tr>
          <tr className="border-t font-semibold">
            <td className="py-1.5">
              31% CGT due by 31 January 2027
            </td>
            <td className="text-right">{eur(result.cgtDueAt31)}</td>
          </tr>
          <tr>
            <td className="py-1">
              For comparison: at the 33% rate (disposals up to 6 October 2026)
            </td>
            <td className="text-right">{eur(result.cgtDueAt33)}</td>
          </tr>
          <tr>
            <td className="py-1">Difference (33% vs 31%)</td>
            <td className="text-right">{eur(result.rateDifference)}</td>
          </tr>
        </tbody>
      </table>

      <p className="mt-3 text-sm">
        31 January 2027 is a Sunday. Aim to pay via myAccount or ROS by{' '}
        <strong>Friday 29 January 2027</strong> — this is our suggestion, not a
        Revenue rule. File your 2026 CGT return (Form CG1 or Form 11) by{' '}
        <strong>31 October 2027</strong>, even if no tax is due.
      </p>

      <p className="mt-2 text-sm">
        Reminder: any unpaid CGT on 1 Jan – 30 Nov 2026 disposals (where the 15
        December 2026 payment date has passed) should be paid as soon as
        possible.{' '}
        <Link
          href="/capital-gains-tax-calculator?period=december-2026"
          className="underline"
        >
          Open the full December 2026 CGT calculator
        </Link>
        .
      </p>

      <div className="mt-6 border-t pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold">
            31 January 2027 payment readiness checklist
          </h3>
          <span
            data-testid="checklist-progress"
            className="text-xs font-medium opacity-80"
          >
            {checkedCount} of {DECEMBER_PAYMENT_CHECKLIST.length} checked
          </span>
        </div>
        <p className="mt-1 text-xs opacity-75">
          Interactive browser checklist only — nothing is sent or stored on a
          server.
        </p>

        <ul className="mt-3 space-y-2 text-sm">
          {DECEMBER_PAYMENT_CHECKLIST.map((item) => (
            <li key={item.id}>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(checkedItems[item.id])}
                  onChange={() => toggleItem(item.id)}
                  className="mt-1"
                />
                <span>{item.label}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-4 text-xs opacity-75">
        Estimate only, not tax advice. Standard rates shown (31% from 7 October 2026, enacted by
        the Finance (No. 2) Act 2026; 33% up to 6 October 2026); development land and
        special rates are not modelled.
      </p>
    </section>
  );
}
