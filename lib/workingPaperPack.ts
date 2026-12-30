/**
 * Flag-gated prototype for the MyIrishTax 2026/2027 CGT & PAYE Working-Paper Printable/PDF Pack.
 *
 * Strictly OFF by default:
 *   NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED=true
 *
 * Every euro figure is computed directly from the repository's verified 2026/2027 PAYE/USC/PRSI
 * and CGT calculation modules. Zero payment keys, zero live checkout, zero external dependencies.
 *
 * Estimate only, not tax advice — independent working paper for personal records.
 */

import {
  CGT_ANNUAL_EXEMPTION,
  CGT_BILL_STATUS,
} from '@/lib/capitalGainsTax';
import {
  calculateDecemberSplit,
  DECEMBER_PAYMENT_CHECKLIST,
  DECEMBER_PAYMENT_DUE_DATE,
  RETURN_DUE_DATE_2026,
  SUGGESTED_PAY_BY_DATE,
  type ChecklistItem,
  type DecemberSplitResult,
} from '@/lib/cgtDecemberSplitHelper';
import {
  CGT_RATE_BEFORE_7_OCT_2026,
  CGT_RATE_FROM_7_OCT_2026,
} from '@/lib/taxEngine/cgtRate';
import {
  calculateTaxInsightSnapshot,
  compareBudget2027Insight,
  PROFILE_META,
  type Budget2027Comparison,
  type TaxInsightProfile,
  type TaxInsightSnapshot,
} from '@/lib/taxInsights';

export const WORKING_PAPER_DISCLAIMER =
  'Estimate only, not tax advice — independent working paper for personal records.';

export const WORKING_PAPER_PROTOTYPE_BADGE =
  'Draft Prototype (€29 target tier — no live checkout enabled)';

export const JAN_NOV_PAYMENT_DUE_DATE = '2026-12-15';

type Env = Record<string, string | undefined>;

/**
 * Strictly OFF by default. Returns true only when NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED === 'true'.
 */
export function isWorkingPaperPackEnabled(env: Env = process.env): boolean {
  return env.NEXT_PUBLIC_WORKING_PAPER_PACK_ENABLED === 'true';
}

export interface WorkingPaperPackInput {
  profile: TaxInsightProfile;
  /** 2026 gross annual salary (€). For married-two without spouseSalary2026, treated as combined household gross (50/50 split). */
  grossSalary2026: number;
  /** 2027 gross annual salary (€). For married-two without spouseSalary2027, treated as combined household gross (50/50 split). */
  grossSalary2027: number;
  /** Optional explicit second-earner 2026 gross salary (€) for married-two. */
  spouseSalary2026?: number;
  /** Optional explicit second-earner 2027 gross salary (€) for married-two. */
  spouseSalary2027?: number;
  /** Net chargeable CGT gains for 1 Jan – 30 Nov 2026 (€), after same-year allowable losses. */
  janNovNetCgtGain2026: number;
  /** Net chargeable CGT gains for 1 Dec – 31 Dec 2026 (€), after same-year allowable losses. */
  decNetCgtGain2026: number;
  /** Unused allowable CGT losses brought forward from prior tax years (€). */
  priorYearCgtLosses: number;
  /** Optional user-defined reference label for the working paper header. */
  referenceLabel?: string;
  /** Optional ISO date string (YYYY-MM-DD) for deterministic output/testing. */
  generatedDate?: string;
}

export interface WorkingPaperPayeSection {
  profile: TaxInsightProfile;
  profileLabel: string;
  y2026: TaxInsightSnapshot;
  y2027: TaxInsightSnapshot;
  /** Actual year-on-year net annual take-home difference (y2027.netAnnual - y2026.netAnnual). */
  netAnnualChange: number;
  /** Actual year-on-year monthly take-home difference. */
  netMonthlyChange: number;
  /** Actual year-on-year effective tax rate change in percentage points. */
  effectiveRateChangePct: number;
  /** Pure Budget 2027 policy impact on the 2027 salary (holding salary constant between 2026 and 2027). */
  budget2027PolicyImpact: Budget2027Comparison;
  provisionalStatusNote: string;
}

export interface WorkingPaperCgtSection {
  janNovNetGainInput: number;
  decNetGainInput: number;
  totalNetGainsBeforePriorLosses: number;
  priorYearLossesInput: number;
  priorLossesAppliedToJanNov: number;
  priorLossesAppliedToDec: number;
  priorLossesUsedTotal: number;
  priorLossesCarryForward: number;
  janNovAfterPriorLosses: number;
  decAfterPriorLosses: number;
  annualExemptionLimit: number;
  split: DecemberSplitResult;
  janNovTaxableGain: number;
  /** Jan–Nov taxable gain at 33% (applies to disposals 1 Jan – 6 Oct 2026). */
  janNovCgtAt33: number;
  /** Jan–Nov taxable gain at 31% provisional (applies to disposals 7 Oct – 30 Nov 2026). */
  janNovCgtAt31: number;
  /** Combined 2026 CGT estimate assuming Jan–Nov disposals were pre-7 Oct (33%) and Dec at 31% provisional. */
  totalCgtMixedPre7OctAndDec31: number;
  /** Combined 2026 CGT estimate if all 2026 taxable gains were at 31% provisional (post-7 Oct). */
  totalCgtAllAt31: number;
  /** Combined 2026 CGT estimate if Finance (No. 2) Bill 2026 is not enacted and 33% fallback applies to all. */
  totalCgtAllAt33Fallback: number;
  janNovPaymentDueDate: string;
  decemberPaymentDueDate: string;
  suggestedPayByDate: string;
  returnDueDate: string;
  provisionalRate: number;
  fallbackRate: number;
  billStatusSummary: string;
  billEnacted: boolean;
}

export interface WorkingPaperChecklistSection {
  formGuidance: string;
  items: readonly ChecklistItem[];
  recordRetentionNote: string;
}

export interface WorkingPaperPack {
  referenceLabel: string;
  generatedDate: string;
  disclaimer: string;
  prototypeBadge: string;
  paye: WorkingPaperPayeSection;
  cgt: WorkingPaperCgtSection;
  checklist: WorkingPaperChecklistSection;
}

const cleanMoney = (n: number | undefined): number =>
  n !== undefined && Number.isFinite(n) && n > 0 ? Math.round((n + Number.EPSILON) * 100) / 100 : 0;

const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

function todayDublinIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Dublin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Builds a complete, deterministic 2026/2027 Irish PAYE & CGT working-paper pack
 * directly from the repository's verified tax engines.
 */
export function buildWorkingPaperPack(input: WorkingPaperPackInput): WorkingPaperPack {
  const gross2026 = cleanMoney(input.grossSalary2026);
  const gross2027 = cleanMoney(input.grossSalary2027);
  const spouse2026 =
    input.profile === 'married-two' && input.spouseSalary2026 !== undefined
      ? cleanMoney(input.spouseSalary2026)
      : undefined;
  const spouse2027 =
    input.profile === 'married-two' && input.spouseSalary2027 !== undefined
      ? cleanMoney(input.spouseSalary2027)
      : undefined;

  const y2026 = calculateTaxInsightSnapshot({
    income: gross2026,
    profile: input.profile,
    taxYear: 2026,
    ...(spouse2026 !== undefined ? { spouseIncome: spouse2026 } : {}),
  });

  const y2027 = calculateTaxInsightSnapshot({
    income: gross2027,
    profile: input.profile,
    taxYear: 2027,
    ...(spouse2027 !== undefined ? { spouseIncome: spouse2027 } : {}),
  });

  const budget2027PolicyImpact = compareBudget2027Insight({
    income: gross2027,
    profile: input.profile,
    ...(spouse2027 !== undefined ? { spouseIncome: spouse2027 } : {}),
  });

  const janNovNetGainInput = cleanMoney(input.janNovNetCgtGain2026);
  const decNetGainInput = cleanMoney(input.decNetCgtGain2026);
  const priorYearLossesInput = cleanMoney(input.priorYearCgtLosses);
  const totalNetGainsBeforePriorLosses = round2(janNovNetGainInput + decNetGainInput);

  // Per Revenue TDM Part 19-02-05 §5.5, unrelieved prior-year losses are deducted before the €1,270 exemption.
  const priorLossesAppliedToJanNov = round2(Math.min(priorYearLossesInput, janNovNetGainInput));
  const remainingPriorLossesAfterJanNov = round2(priorYearLossesInput - priorLossesAppliedToJanNov);
  const priorLossesAppliedToDec = round2(Math.min(remainingPriorLossesAfterJanNov, decNetGainInput));
  const priorLossesUsedTotal = round2(priorLossesAppliedToJanNov + priorLossesAppliedToDec);
  const priorLossesCarryForward = round2(Math.max(0, priorYearLossesInput - priorLossesUsedTotal));

  const janNovAfterPriorLosses = round2(Math.max(0, janNovNetGainInput - priorLossesAppliedToJanNov));
  const decAfterPriorLosses = round2(Math.max(0, decNetGainInput - priorLossesAppliedToDec));

  const split = calculateDecemberSplit({
    janNovNetGains: janNovAfterPriorLosses,
    decemberNetGains: decAfterPriorLosses,
  });

  const janNovTaxableGain = round2(Math.max(0, janNovAfterPriorLosses - split.exemptionUsedEarlier));
  const janNovCgtAt33 = round2(janNovTaxableGain * CGT_RATE_BEFORE_7_OCT_2026);
  const janNovCgtAt31 = round2(janNovTaxableGain * CGT_RATE_FROM_7_OCT_2026);

  const totalCgtMixedPre7OctAndDec31 = round2(janNovCgtAt33 + split.cgtDueAt31);
  const totalCgtAllAt31 = round2(janNovCgtAt31 + split.cgtDueAt31);
  const totalCgtAllAt33Fallback = round2(janNovCgtAt33 + split.cgtDueAt33);

  const referenceLabel = (input.referenceLabel ?? '').trim() || '2026/2027 Irish PAYE & CGT Working Paper';
  const generatedDate = (input.generatedDate ?? '').trim() || todayDublinIso();

  const filingChecklistItems: ChecklistItem[] = [
    ...DECEMBER_PAYMENT_CHECKLIST,
    {
      id: 'form-selection',
      label:
        'Choose the right 2026 return by 31 October 2027: PAYE-only taxpayers generally file Form CG1 (paper or via myAccount/MyEnquiries), while ROS self-assessed taxpayers include CGT in Form 11.',
    },
    {
      id: 'paye-statement',
      label:
        'Review your 2026 Employment Detail Summary and request a Statement of Liability in Revenue myAccount to reconcile PAYE, USC, PRSI, and tax credits.',
    },
    {
      id: 'records',
      label:
        'Keep contract notes, broker statements, acquisition/disposal cost invoices, loss schedules, and Revenue payment receipts for at least 6 years.',
    },
  ];

  const provisionalStatusNote = CGT_BILL_STATUS.enacted
    ? 'Budget 2027 tax changes and the 31% CGT rate have been enacted.'
    : 'Provisional status: Budget 2027 measures and the 31% CGT rate (from 7 Oct 2026 under Financial Resolution No. 3) remain subject to enactment of the Finance (No. 2) Bill 2026. ' +
      CGT_BILL_STATUS.summary;

  return {
    referenceLabel,
    generatedDate,
    disclaimer: WORKING_PAPER_DISCLAIMER,
    prototypeBadge: WORKING_PAPER_PROTOTYPE_BADGE,
    paye: {
      profile: input.profile,
      profileLabel: PROFILE_META[input.profile].label,
      y2026,
      y2027,
      netAnnualChange: y2027.netAnnual - y2026.netAnnual,
      netMonthlyChange: y2027.netMonthly - y2026.netMonthly,
      effectiveRateChangePct: y2027.effectiveRatePct - y2026.effectiveRatePct,
      budget2027PolicyImpact,
      provisionalStatusNote,
    },
    cgt: {
      janNovNetGainInput,
      decNetGainInput,
      totalNetGainsBeforePriorLosses,
      priorYearLossesInput,
      priorLossesAppliedToJanNov,
      priorLossesAppliedToDec,
      priorLossesUsedTotal,
      priorLossesCarryForward,
      janNovAfterPriorLosses,
      decAfterPriorLosses,
      annualExemptionLimit: CGT_ANNUAL_EXEMPTION,
      split,
      janNovTaxableGain,
      janNovCgtAt33,
      janNovCgtAt31,
      totalCgtMixedPre7OctAndDec31,
      totalCgtAllAt31,
      totalCgtAllAt33Fallback,
      janNovPaymentDueDate: JAN_NOV_PAYMENT_DUE_DATE,
      decemberPaymentDueDate: DECEMBER_PAYMENT_DUE_DATE,
      suggestedPayByDate: SUGGESTED_PAY_BY_DATE,
      returnDueDate: RETURN_DUE_DATE_2026,
      provisionalRate: CGT_RATE_FROM_7_OCT_2026,
      fallbackRate: CGT_RATE_BEFORE_7_OCT_2026,
      billStatusSummary: CGT_BILL_STATUS.summary,
      billEnacted: CGT_BILL_STATUS.enacted,
    },
    checklist: {
      formGuidance:
        'File a 2026 CGT return by 31 October 2027 even if no CGT is payable (for example, where the €1,270 annual exemption or prior-year losses cover your gains).',
      items: filingChecklistItems,
      recordRetentionNote:
        'Revenue requires taxpayers to retain supporting records (broker trade confirmations, purchase/sale contracts, allowable expense receipts, and payment confirmations) for 6 years.',
    },
  };
}

/** Escapes HTML special characters to prevent XSS in generated standalone HTML documents. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatEur(n: number): string {
  const abs = Math.abs(n);
  const formatted = abs.toLocaleString('en-IE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return n < 0 ? '-€' + formatted : '€' + formatted;
}

function formatSignedEur(n: number): string {
  if (n > 0) return '+' + formatEur(n);
  return formatEur(n);
}

function formatPct(n: number): string {
  return n.toFixed(2) + '%';
}

function formatSignedPp(n: number): string {
  return (n >= 0 ? '+' : '') + n.toFixed(2) + ' pp';
}

/**
 * Renders a self-contained, print-ready A4 HTML document with @media print styling,
 * zero external dependencies, and full HTML escaping.
 */
/** Labels for the working paper. They follow CGT_BILL_STATUS, so they change when that status changes. */
export function workingPaperStatusLabels(enacted: boolean = CGT_BILL_STATUS.enacted) {
  return enacted
    ? {
        pageRate: '31% from 7 Oct',
        year2027: '2027',
        difference: '33% Comparison Difference',
        decCgt: 'Dec 2026 CGT (31%)',
        cgt31: 'CGT at 31% (from 7 Oct 2026)',
        cgt33: 'CGT at 33% (pre-7 Oct 2026 / comparison)',
        printCgt33: 'Estimated CGT at 33% (pre-7 Oct 2026 / comparison)',
        status: 'under the Finance (No. 2) Act 2026',
      }
    : {
        pageRate: '31% provisional from 7 Oct',
        year2027: '2027 (Provisional)',
        difference: '33% Fallback Difference',
        decCgt: 'Dec 2026 CGT (31% Prov.)',
        cgt31: 'CGT at 31% (provisional from 7 Oct 2026)',
        cgt33: 'CGT at 33% (pre-7 Oct 2026 / fallback)',
        printCgt33: 'Estimated CGT at 33% (pre-7 Oct 2026 / fallback rate)',
        status: 'provisionally under Financial Resolution No. 3 until the Finance (No. 2) Bill 2026 is enacted',
      };
}

export function renderWorkingPaperHtml(pack: WorkingPaperPack): string {
  const statusLabels = workingPaperStatusLabels(pack.cgt.billEnacted);
  const safeTitle = escapeHtml(pack.referenceLabel);
  const safeDate = escapeHtml(pack.generatedDate);
  const safeProfile = escapeHtml(pack.paye.profileLabel);
  const safeDisclaimer = escapeHtml(pack.disclaimer);
  const safeBadge = escapeHtml(pack.prototypeBadge);
  const safeProvisional = escapeHtml(pack.paye.provisionalStatusNote);
  const safeFormGuidance = escapeHtml(pack.checklist.formGuidance);
  const safeRetention = escapeHtml(pack.checklist.recordRetentionNote);

  const checklistHtml = pack.checklist.items
    .map(
      (item) =>
        '<li><span class="box" aria-hidden="true">&#9744;</span><span>' +
        escapeHtml(item.label) +
        '</span></li>',
    )
    .join('\n          ');

  const { y2026, y2027, budget2027PolicyImpact } = pack.paye;
  const { cgt } = pack;

  const lines = [
    '<!DOCTYPE html>',
    '<html lang="en-IE">',
    '<head>',
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
    '  <meta name="robots" content="noindex, nofollow" />',
    '  <title>' + safeTitle + ' | MyIrishTax Working-Paper Pack</title>',
    '  <style>',
    '    @page { size: A4; margin: 14mm; }',
    '    * { box-sizing: border-box; }',
    '    body { margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; background: #f8fafc; line-height: 1.5; font-size: 13px; }',
    '    .sheet { max-width: 210mm; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 28px 32px; box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06); }',
    '    header { border-bottom: 2px solid #0f766e; padding-bottom: 14px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }',
    '    .brand { font-size: 12px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #0f766e; margin-bottom: 4px; }',
    '    h1 { font-size: 20px; margin: 0 0 6px 0; color: #0f172a; }',
    '    .meta { font-size: 12px; color: #475569; }',
    '    .badge { display: inline-block; font-size: 11px; font-weight: 600; color: #0f766e; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 999px; padding: 4px 10px; white-space: nowrap; }',
    '    .disclaimer-bar { background: #fffbeb; border: 1px solid #fde68a; color: #78350f; padding: 10px 12px; border-radius: 6px; font-size: 12px; margin-bottom: 18px; }',
    '    section { margin-bottom: 20px; break-inside: avoid; page-break-inside: avoid; }',
    '    h2 { font-size: 15px; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin: 0 0 10px 0; }',
    '    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 12px; }',
    '    .kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px; }',
    '    .kpi-label { font-size: 11px; color: #475569; text-transform: uppercase; letter-spacing: 0.03em; }',
    '    .kpi-value { font-size: 16px; font-weight: 700; color: #0f172a; margin-top: 2px; }',
    '    .kpi-sub { font-size: 11px; color: #64748b; margin-top: 2px; }',
    '    table { width: 100%; border-collapse: collapse; margin: 8px 0 10px 0; font-size: 12.5px; }',
    '    th, td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; }',
    '    th { background: #f1f5f9; font-weight: 600; color: #334155; }',
    '    td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }',
    '    tr.total-row td { font-weight: 700; background: #f8fafc; border-top: 1px solid #94a3b8; }',
    '    .note { font-size: 11.5px; color: #475569; background: #f8fafc; border-left: 3px solid #0f766e; padding: 8px 10px; margin-top: 8px; }',
    '    ul.checklist { list-style: none; padding: 0; margin: 8px 0; }',
    '    ul.checklist li { display: flex; align-items: flex-start; gap: 8px; padding: 5px 0; border-bottom: 1px dashed #e2e8f0; }',
    '    ul.checklist li .box { font-size: 15px; line-height: 1.2; color: #0f766e; }',
    '    footer { border-top: 1px solid #cbd5e1; padding-top: 10px; margin-top: 18px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }',
    '    @media print {',
    '      body { background: #ffffff; padding: 0; font-size: 11.5px; }',
    '      .sheet { max-width: none; border: none; border-radius: 0; box-shadow: none; padding: 0; }',
    '      .no-print { display: none !important; }',
    '    }',
    '  </style>',
    '</head>',
    '<body>',
    '  <article class="sheet">',
    '    <header>',
    '      <div>',
    '        <div class="brand">MyIrishTax.com &bull; Irish Tax Working-Paper Pack</div>',
    '        <h1>' + safeTitle + '</h1>',
    '        <div class="meta">Profile: <strong>' + safeProfile + '</strong> &bull; Generated: ' + safeDate + '</div>',
    '      </div>',
    '      <div class="badge">' + safeBadge + '</div>',
    '    </header>',
    '    <div class="disclaimer-bar"><strong>Important:</strong> ' + safeDisclaimer + '</div>',
    '    <section aria-labelledby="sec-paye">',
    '      <h2 id="sec-paye">Section 1: 2026 vs 2027 PAYE, USC &amp; PRSI Summary</h2>',
    '      <div class="grid-3">',
    '        <div class="kpi"><div class="kpi-label">2026 Net Take-Home</div><div class="kpi-value">' + formatEur(y2026.netAnnual) + '</div><div class="kpi-sub">' + formatEur(y2026.netMonthly) + '/mo &bull; Eff. ' + formatPct(y2026.effectiveRatePct) + '</div></div>',
    '        <div class="kpi"><div class="kpi-label">2027 Net Take-Home</div><div class="kpi-value">' + formatEur(y2027.netAnnual) + '</div><div class="kpi-sub">' + formatEur(y2027.netMonthly) + '/mo &bull; Eff. ' + formatPct(y2027.effectiveRatePct) + '</div></div>',
    '        <div class="kpi"><div class="kpi-label">Budget 2027 Policy Impact</div><div class="kpi-value">' + formatSignedEur(budget2027PolicyImpact.takeHomeDiffAnnual) + '/yr</div><div class="kpi-sub">' + formatSignedEur(budget2027PolicyImpact.takeHomeDiffMonthly) + '/mo on ' + formatEur(y2027.grossIncome) + '</div></div>',
    '      </div>',
    '      <table>',
    '        <thead><tr><th>Component</th><th class="num">2026</th><th class="num">' + statusLabels.year2027 + '</th><th class="num">Change</th></tr></thead>',
    '        <tbody>',
    '          <tr><td>Gross Annual Income</td><td class="num">' + formatEur(y2026.grossIncome) + '</td><td class="num">' + formatEur(y2027.grossIncome) + '</td><td class="num">' + formatSignedEur(y2027.grossIncome - y2026.grossIncome) + '</td></tr>',
    '          <tr><td>Income Tax (PAYE after credits)</td><td class="num">' + formatEur(y2026.incomeTax) + '</td><td class="num">' + formatEur(y2027.incomeTax) + '</td><td class="num">' + formatSignedEur(y2027.incomeTax - y2026.incomeTax) + '</td></tr>',
    '          <tr><td>Universal Social Charge (USC)</td><td class="num">' + formatEur(y2026.usc) + '</td><td class="num">' + formatEur(y2027.usc) + '</td><td class="num">' + formatSignedEur(y2027.usc - y2026.usc) + '</td></tr>',
    '          <tr><td>PRSI (Class A)</td><td class="num">' + formatEur(y2026.prsi) + '</td><td class="num">' + formatEur(y2027.prsi) + '</td><td class="num">' + formatSignedEur(y2027.prsi - y2026.prsi) + '</td></tr>',
    '          <tr class="total-row"><td>Total Tax &amp; Deductions</td><td class="num">' + formatEur(y2026.totalTax) + '</td><td class="num">' + formatEur(y2027.totalTax) + '</td><td class="num">' + formatSignedEur(y2027.totalTax - y2026.totalTax) + '</td></tr>',
    '          <tr class="total-row"><td>Net Annual Take-Home</td><td class="num">' + formatEur(y2026.netAnnual) + '</td><td class="num">' + formatEur(y2027.netAnnual) + '</td><td class="num">' + formatSignedEur(pack.paye.netAnnualChange) + '</td></tr>',
    '          <tr><td>Effective Combined Tax Rate</td><td class="num">' + formatPct(y2026.effectiveRatePct) + '</td><td class="num">' + formatPct(y2027.effectiveRatePct) + '</td><td class="num">' + formatSignedPp(pack.paye.effectiveRateChangePct) + '</td></tr>',
    '          <tr><td>Marginal Combined Tax Rate</td><td class="num">' + formatPct(y2026.marginalRatePct) + '</td><td class="num">' + formatPct(y2027.marginalRatePct) + '</td><td class="num">' + formatSignedPp(y2027.marginalRatePct - y2026.marginalRatePct) + '</td></tr>',
    '        </tbody>',
    '      </table>',
    '      <div class="note">' + safeProvisional + '</div>',
    '    </section>',
    '    <section aria-labelledby="sec-cgt">',
    '      <h2 id="sec-cgt">Section 2: 2026 CGT Disposal Working Paper</h2>',
    '      <div class="grid-3">',
    '        <div class="kpi"><div class="kpi-label">' + statusLabels.decCgt + '</div><div class="kpi-value">' + formatEur(cgt.split.cgtDueAt31) + '</div><div class="kpi-sub">Due ' + escapeHtml(cgt.decemberPaymentDueDate) + ' (aim for ' + escapeHtml(cgt.suggestedPayByDate) + ')</div></div>',
    '        <div class="kpi"><div class="kpi-label">' + statusLabels.difference + '</div><div class="kpi-value">+' + formatEur(cgt.split.rateDifference) + '</div><div class="kpi-sub">Dec at 33%: ' + formatEur(cgt.split.cgtDueAt33) + '</div></div>',
    '        <div class="kpi"><div class="kpi-label">€1,270 Exemption Remaining</div><div class="kpi-value">' + formatEur(cgt.split.exemptionUnusedTotal) + '</div><div class="kpi-sub">Used: ' + formatEur(cgt.annualExemptionLimit - cgt.split.exemptionUnusedTotal) + ' of ' + formatEur(cgt.annualExemptionLimit) + '</div></div>',
    '      </div>',
    '      <table>',
    '        <thead><tr><th>2026 CGT Line Item</th><th class="num">1 Jan – 30 Nov 2026</th><th class="num">1 Dec – 31 Dec 2026</th><th class="num">Full Year 2026</th></tr></thead>',
    '        <tbody>',
    '          <tr><td>Net Chargeable Gains (after same-year losses)</td><td class="num">' + formatEur(cgt.janNovNetGainInput) + '</td><td class="num">' + formatEur(cgt.decNetGainInput) + '</td><td class="num">' + formatEur(cgt.totalNetGainsBeforePriorLosses) + '</td></tr>',
    '          <tr><td>Less: Prior-Year Unused CGT Losses Applied</td><td class="num">' + formatEur(-cgt.priorLossesAppliedToJanNov) + '</td><td class="num">' + formatEur(-cgt.priorLossesAppliedToDec) + '</td><td class="num">' + formatEur(-cgt.priorLossesUsedTotal) + '</td></tr>',
    '          <tr><td>Less: Annual Personal Exemption (€1,270 max)</td><td class="num">' + formatEur(-cgt.split.exemptionUsedEarlier) + '</td><td class="num">' + formatEur(-cgt.split.exemptionUsedDecember) + '</td><td class="num">' + formatEur(-(cgt.split.exemptionUsedEarlier + cgt.split.exemptionUsedDecember)) + '</td></tr>',
    '          <tr class="total-row"><td>Taxable Gain</td><td class="num">' + formatEur(cgt.janNovTaxableGain) + '</td><td class="num">' + formatEur(cgt.split.decemberTaxableGain) + '</td><td class="num">' + formatEur(cgt.janNovTaxableGain + cgt.split.decemberTaxableGain) + '</td></tr>',
    '          <tr><td>Estimated ' + statusLabels.cgt31 + '</td><td class="num">' + formatEur(cgt.janNovCgtAt31) + '</td><td class="num">' + formatEur(cgt.split.cgtDueAt31) + '</td><td class="num">' + formatEur(cgt.totalCgtAllAt31) + '</td></tr>',
    '          <tr><td>' + statusLabels.printCgt33 + '</td><td class="num">' + formatEur(cgt.janNovCgtAt33) + '</td><td class="num">' + formatEur(cgt.split.cgtDueAt33) + '</td><td class="num">' + formatEur(cgt.totalCgtAllAt33Fallback) + '</td></tr>',
    '        </tbody>',
    '      </table>',
    '      <div class="note"><strong>Key Dates &amp; Rates:</strong> Disposals from 1 Jan to 6 Oct 2026 are taxed at 33%; disposals on or after 7 Oct 2026 are taxed at 31% ' + statusLabels.status + '. Payment for 1 Jan – 30 Nov 2026 disposals was due <strong>' + escapeHtml(cgt.janNovPaymentDueDate) + '</strong>. Payment for 1 Dec – 31 Dec 2026 disposals is due <strong>' + escapeHtml(cgt.decemberPaymentDueDate) + '</strong> (a Sunday — aim for Friday <strong>' + escapeHtml(cgt.suggestedPayByDate) + '</strong> as a practical buffer, our suggestion and not a Revenue rule). Prior-year losses remaining to carry forward to 2027: <strong>' + formatEur(cgt.priorLossesCarryForward) + '</strong>.</div>',
    '    </section>',
    '    <section aria-labelledby="sec-checklist">',
    '      <h2 id="sec-checklist">Section 3: Revenue Form CG1 / Form 11 / myAccount Checklist</h2>',
    '      <p style="margin: 0 0 8px 0;">' + safeFormGuidance + '</p>',
    '      <ul class="checklist">',
    '          ' + checklistHtml,
    '      </ul>',
    '      <div class="note">' + safeRetention + '</div>',
    '    </section>',
    '    <footer>',
    '      <span>' + safeDisclaimer + '</span>',
    '      <span>MyIrishTax.com &bull; Return due ' + escapeHtml(cgt.returnDueDate) + '</span>',
    '    </footer>',
    '  </article>',
    '</body>',
    '</html>',
  ];

  return lines.join('\n') + '\n';
}
