// New version: the other years offered by the home page tax year selector, newest first.
import { getDefaultTaxYear, listSupportedYears } from './config/taxYearConfig';

export function otherCalculatorYearsText(conjunction: 'or' | 'and'): string {
  const list = listSupportedYears()
    .filter((y) => y !== getDefaultTaxYear())
    .sort((a, b) => b - a)
    .map(String);
  if (list.length < 2) return list.join('');
  return list.slice(0, -1).join(', ') + ' ' + conjunction + ' ' + list[list.length - 1];
}
