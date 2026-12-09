'use client';

import { useMemo, useState } from 'react';
import { CalculatorInput } from '@/components/CalculatorInput';
import { SelectField } from '@/components/SelectField';
import { PageHeader } from '@/components/PageHeader';
import { TaxDisclaimer } from '@/components/TaxDisclaimer';
import { TrustStrip } from '@/components/TrustStrip';
import { RelatedCalculators } from '@/components/RelatedCalculators';
import {
  calculateTuitionFeesRelief,
  DISREGARD_2026_ENHANCED,
  DISREGARD_CURRENT,
  TUITION_MAX_QUALIFYING_PER_COURSE,
  type TuitionTaxYear,
} from '@/lib/tuitionFeesRelief';

const OVERVIEW =
  'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/education/tuition-fees-paid-for-third-level-education/index.aspx';
const HOW =
  'https://www.revenue.ie/en/personal-tax-credits-reliefs-and-exemptions/education/tuition-fees-paid-for-third-level-education/how-do-you-calculate-the-relief.aspx';
const FINANCE_PR =
  'https://www.gov.ie/en/department-of-finance/press-releases/t%C3%A1naiste-urges-families-to-claim-college-fee-tax-relief/';

const link = 'text-ink underline decoration-line underline-offset-2 hover:text-brand-700';
const euro = (n: number) =>
  `€${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const euro0 = (n: number) => `€${n.toLocaleString('en-IE', { maximumFractionDigits: 0 })}`;

type Row = { id: number; fees: number; partTime: boolean };
const MAX_ROWS = 6;

export default function TuitionFeesReliefClient() {
  // Revenue example 2 (John): €5,500 tuition + €3,000 student contribution = €8,500, capped at €7,000.
  const [rows, setRows] = useState<Row[]>([{ id: 1, fees: 8_500, partTime: false }]);
  const [nextId, setNextId] = useState(2);
  const [taxYear, setTaxYear] = useState<TuitionTaxYear>('2026');

  const r = useMemo(
    () => calculateTuitionFeesRelief({ courses: rows.map(({ fees, partTime }) => ({ fees, partTime })), taxYear }),
    [rows, taxYear],
  );

  const update = (id: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader title="Tuition fees tax relief calculator">
        <p>
          You can get 20% tax relief on college fees for an approved third-level course. The first part of
          the fees is ignored: €3,000 for full-time and €1,500 for part-time. Enter what you paid for each
          course to see your relief.
        </p>
        <TrustStrip
          sources={[
            { label: 'Revenue', href: HOW },
            { label: 'Revenue: overview', href: OVERVIEW },
          ]}
        />
        <TaxDisclaimer />
      </PageHeader>

      <div className="card grid gap-4">
        <SelectField
          label="Tax year the fees were paid in"
          value={taxYear}
          onChange={(v) => setTaxYear(v === '2025-or-earlier' ? '2025-or-earlier' : '2026')}
          options={[
            { value: '2026', label: '2026' },
            { value: '2025-or-earlier', label: '2025 or earlier' },
          ]}
          hint="For 2026, a lower disregard is planned but not yet law. We show both."
        />
        {rows.map((row, i) => (
          <fieldset key={row.id} className="grid gap-4 border-t border-line pt-4 md:grid-cols-2">
            <legend className="sr-only">Course {i + 1}</legend>
            <CalculatorInput
              label={`Course ${i + 1}: tuition fees and student contribution paid`}
              value={row.fees}
              onChange={(v) => update(row.id, { fees: v })}
              prefix="€"
              hint="Leave out the student levy, sports centre charge, USI levy and admin fees. Up to €7,000 counts per course per year."
            />
            <SelectField
              label={`Course ${i + 1}: type`}
              value={row.partTime ? 'part' : 'full'}
              onChange={(v) => update(row.id, { partTime: v === 'part' })}
              options={[
                { value: 'full', label: 'Full-time' },
                { value: 'part', label: 'Part-time' },
              ]}
            />
            {rows.length > 1 ? (
              <div className="md:col-span-2">
                <button
                  type="button"
                  className="btn-quiet min-h-[44px]"
                  onClick={() => setRows((rs) => rs.filter((x) => x.id !== row.id))}
                >
                  Remove course {i + 1}
                </button>
              </div>
            ) : null}
          </fieldset>
        ))}
        {rows.length < MAX_ROWS ? (
          <div>
            <button
              type="button"
              className="btn-quiet min-h-[44px]"
              onClick={() => {
                setRows((rs) => [...rs, { id: nextId, fees: 0, partTime: false }]);
                setNextId((n) => n + 1);
              }}
            >
              Add another course or student
            </button>
          </div>
        ) : null}
      </div>

      <section aria-live="polite" className="card mt-6 space-y-3 text-sm text-ink">
        <h2 className="text-lg font-semibold">Your estimate</h2>
        <p>Qualifying fees (up to {euro0(TUITION_MAX_QUALIFYING_PER_COURSE)} per course): {euro(r.totalQualifying)}</p>
        {r.overCap > 0 ? (
          <p className="text-ink-muted">
            {euro(r.overCap)} is over the {euro0(TUITION_MAX_QUALIFYING_PER_COURSE)} course limit and gets no relief.
          </p>
        ) : null}
        <p>
          Amount ignored (disregard, taken off once): {euro0(r.current.disregard)} (
          {r.fullTimeDisregard ? 'full-time' : 'part-time'})
        </p>
        <p>Fees the relief applies to: {euro(r.current.reliefBase)}</p>
        <p className="font-serif text-2xl">Tax relief at 20%: {euro(r.current.relief)}</p>
        {r.totalQualifying > 0 && r.current.reliefBase === 0 ? (
          <p className="text-ink-muted">
            The fees are no more than the disregard, so there is no relief on these figures.
          </p>
        ) : null}
        {r.enhanced ? (
          <div className="rounded-md border border-line p-3">
            <p className="font-medium">If the planned 2026 change becomes law</p>
            <p>
              The disregard would be {euro0(r.enhanced.disregard)}, so relief would be{' '}
              <strong>{euro(r.enhanced.relief)}</strong> ({euro(r.enhanced.relief - r.current.relief)} more).
              Revenue says this would apply back to 1 January 2026 and be claimed on your 2026 Income Tax
              return. It is in the Finance (No. 2) Bill 2026, which is not law yet.
            </p>
          </div>
        ) : null}
        <p className="text-ink-muted">
          The relief is a tax credit, so it cannot be more than the Income Tax you paid.
        </p>
      </section>

      <section className="mt-10 space-y-4 text-base leading-relaxed text-ink-muted">
        <h2 className="text-xl font-semibold text-ink">How the figures are worked out</h2>
        <p>
          Revenue gives relief at 20% on the qualifying fees you paid, after taking off one disregard from
          the whole claim. Qualifying fees are tuition fees and the student contribution, up to{' '}
          {euro0(TUITION_MAX_QUALIFYING_PER_COURSE)} per person per course per academic year. The
          disregard is {euro0(DISREGARD_CURRENT.fullTime)} if any course is full-time and{' '}
          {euro0(DISREGARD_CURRENT.partTime)} if all are part-time. It is taken off once, however many
          students or courses you pay for. See{' '}
          <a href={HOW} className={link} target="_blank" rel="noopener noreferrer">
            Revenue: how do you calculate the relief
          </a>
          .
        </p>
        <p>
          Official example (Revenue, Example 2): John pays €5,500 tuition fees and the €3,000 student
          contribution for a full-time course. The levy does not count. The most he can claim for the
          course is €7,000, less the €3,000 disregard, leaves €4,000. Relief at 20%: €800. The calculator
          starts with these figures. Revenue&apos;s other examples are covered in the tests: Mary
          (contribution equal to the disregard, no relief), Oscar (two children, one disregard, €1,500),
          Leanne (part-time, €1,100) and Josh (two full-time courses, €2,200).
        </p>
        <p>
          For tax year 2026 the Department of Finance and Revenue say the disregard will fall to{' '}
          {euro0(DISREGARD_2026_ENHANCED.fullTime)} (full-time) and {euro0(DISREGARD_2026_ENHANCED.partTime)}{' '}
          (part-time) once the Finance Act 2026 is enacted. That is up to €130 more relief for full-time and
          €65 for part-time. See the{' '}
          <a href={FINANCE_PR} className={link} target="_blank" rel="noopener noreferrer">
            Department of Finance announcement
          </a>
          .
        </p>
        <h2 className="text-xl font-semibold text-ink">What this estimate does not cover</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Whether your course and college are approved by Revenue.</li>
          <li>Fees paid by a grant, scholarship or employer. Only fees you paid yourself count.</li>
          <li>Fees paid in instalments across more than one tax year. Revenue explains how those work.</li>
          <li>How to claim. See Revenue&apos;s form IT31 or your myAccount.</li>
        </ul>
      </section>

      <RelatedCalculators current="tuition-fees" />
    </main>
  );
}
