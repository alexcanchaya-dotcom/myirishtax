/** Turns a stored calculation into a few labelled figures for the saved-calculations page. */
export type SavedFigure = { label: string; value: string };

const euro = (n: unknown) =>
  typeof n === 'number' && Number.isFinite(n)
    ? new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(n)
    : null;

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function summariseSaved(type: string, data: unknown): SavedFigure[] {
  const d = obj(data);
  if (type === 'CGT') {
    const inputs = obj(d.inputs);
    const result = obj(d.result);
    if (result.supported !== true) return [{ label: 'Result', value: 'Not available for this date' }];
    const out: SavedFigure[] = [];
    if (typeof inputs.disposalDate === 'string') out.push({ label: 'Disposal date', value: inputs.disposalDate });
    const gain = euro(result.thisGain);
    if (gain) out.push({ label: 'Gain or loss', value: gain });
    const taxable = euro(result.taxableGain);
    if (taxable) out.push({ label: 'Taxable gain', value: taxable });
    if (typeof result.rate === 'number') out.push({ label: 'Rate', value: `${Math.round(result.rate * 100)}%${result.provisional === true ? ' (provisional)' : ''}` });
    const due = euro(result.cgtDue);
    if (due) out.push({ label: 'Capital gains tax', value: due });
    if (typeof result.paymentDeadline === 'string') out.push({ label: 'Pay by', value: result.paymentDeadline });
    return out;
  }
  // Other calculators: show up to six top-level numbers or short strings.
  const out: SavedFigure[] = [];
  for (const [k, v] of Object.entries(d)) {
    if (out.length >= 6) break;
    const money = euro(v);
    if (money) out.push({ label: k, value: money });
    else if (typeof v === 'string' && v.length <= 60) out.push({ label: k, value: v });
  }
  return out;
}
