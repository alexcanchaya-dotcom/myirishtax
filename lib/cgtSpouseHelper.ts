/**
 * Married couple / civil partner CGT helper (2026 disposals).
 * Rules (TCA 1997 s.601 annual exemption, s.1028 spouses and civil partners), per Revenue guidance:
 * - Each spouse or civil partner has their own EUR 1,270 annual exemption. An unused portion cannot be
 *   transferred to the other spouse.
 * - Where the couple are living together, allowable losses of one spouse that are not used against
 *   their own gains can be set against the other spouse's gains for the same year, unless an election
 *   for separate treatment is made.
 * Estimate only, not tax advice.
 */
export const ANNUAL_EXEMPTION = 1270;

export type DisposalPeriod = 'jan-oct6' | 'oct7-nov30' | 'december';

export const PERIODS: Record<
  DisposalPeriod,
  { label: string; rate: number; provisional: boolean; due: string }
> = {
  'jan-oct6': {
    label: '1 Jan to 6 Oct 2026 (33%)',
    rate: 0.33,
    provisional: false,
    due: 'The payment date for 1 January to 30 November 2026 disposals, 15 December 2026, has passed. Pay as soon as possible: late payment incurs interest.'
  },
  'oct7-nov30': {
    label: '7 Oct to 30 Nov 2026 (31%, provisional)',
    rate: 0.31,
    provisional: true,
    due: 'The payment date for 1 January to 30 November 2026 disposals, 15 December 2026, has passed. Pay as soon as possible: late payment incurs interest.'
  },
  december: {
    label: '1 to 31 Dec 2026 (31%, provisional)',
    rate: 0.31,
    provisional: true,
    due: 'December 2026 disposals: pay by 31 January 2027. That is a Sunday, so aim to pay by Friday 29 January 2027.'
  }
};

export interface SpouseInput {
  gain: number;
  loss: number;
}
export interface HelperInput {
  spouse1: SpouseInput;
  spouse2: SpouseInput;
  /** When set, the joint gain and loss are split 50/50 and added to each spouse's own figures. */
  joint?: { gain: number; loss: number };
  period: DisposalPeriod;
  /** Apply the s.1028 automatic transfer of unused losses between spouses living together. */
  transferLosses: boolean;
}
export interface SpouseResult {
  gain: number;
  ownLoss: number;
  netBeforeTransfer: number;
  lossReceived: number;
  lossPassedOn: number;
  lossCarriedForward: number;
  netAfterLosses: number;
  exemptionUsed: number;
  exemptionUnused: number;
  taxable: number;
  cgt: number;
}
export interface HelperResult {
  spouse1: SpouseResult;
  spouse2: SpouseResult;
  combinedCgt: number;
  combinedExemption: number;
  rate: number;
  provisional: boolean;
  due: string;
  /** For a joint asset: CGT saved compared with one spouse owning it outright (null when no joint asset). */
  savingVsSingleOwner: number | null;
}

const c = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const r2 = (n: number) => Math.round(n * 100) / 100;

export function calculateSpouseCgt(input: HelperInput): HelperResult {
  const { rate, provisional, due } = PERIODS[input.period];
  const jg = c(input.joint?.gain ?? 0) / 2,
    jl = c(input.joint?.loss ?? 0) / 2;
  const g = [c(input.spouse1.gain) + jg, c(input.spouse2.gain) + jg];
  const l = [c(input.spouse1.loss) + jl, c(input.spouse2.loss) + jl];
  const net = [g[0] - l[0], g[1] - l[1]];
  const after = [...net],
    received = [0, 0],
    passed = [0, 0];
  if (input.transferLosses) {
    for (const [from, to] of [
      [0, 1],
      [1, 0]
    ] as const) {
      if (net[from] < 0 && after[to] > 0) {
        const t = Math.min(-net[from], after[to]);
        after[to] -= t;
        after[from] += t;
        received[to] = t;
        passed[from] = t;
      }
    }
  }
  const res = [0, 1].map((i): SpouseResult => {
    const pos = Math.max(0, after[i]);
    const ex = Math.min(ANNUAL_EXEMPTION, pos);
    const taxable = pos - ex;
    return {
      gain: r2(g[i]),
      ownLoss: r2(l[i]),
      netBeforeTransfer: r2(net[i]),
      lossReceived: r2(received[i]),
      lossPassedOn: r2(passed[i]),
      lossCarriedForward: r2(Math.max(0, -after[i])),
      netAfterLosses: r2(after[i]),
      exemptionUsed: r2(ex),
      exemptionUnused: r2(ANNUAL_EXEMPTION - ex),
      taxable: r2(taxable),
      cgt: r2(taxable * rate)
    };
  });
  const combinedCgt = r2(res[0].cgt + res[1].cgt);
  let savingVsSingleOwner: number | null = null;
  if (input.joint && (c(input.joint.gain) > 0 || c(input.joint.loss) > 0)) {
    const single = calculateSpouseCgt({
      ...input,
      joint: undefined,
      spouse1: {
        gain: c(input.spouse1.gain) + c(input.joint.gain),
        loss: c(input.spouse1.loss) + c(input.joint.loss)
      }
    });
    savingVsSingleOwner = r2(Math.max(0, single.combinedCgt - combinedCgt));
  }
  return {
    spouse1: res[0],
    spouse2: res[1],
    combinedCgt,
    combinedExemption: r2(res[0].exemptionUsed + res[1].exemptionUsed),
    rate,
    provisional,
    due,
    savingVsSingleOwner
  };
}
