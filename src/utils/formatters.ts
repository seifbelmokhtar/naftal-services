import { formatCurrencyDA, getStoredLang } from '../i18n/domain';
import { Lang } from '../i18n/types';

export function fmtDA(n: number | undefined | null, lang?: Lang): string {
  return formatCurrencyDA(n, lang ?? getStoredLang());
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) and applies RFC-4180 CSV quoting.
 */
export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function csvRow(cells: unknown[], separator = ';'): string {
  return cells.map(escapeCsvCell).join(separator);
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<unknown[]>,
  separator = ';'
): void {
  const lines = [csvRow(headers, separator), ...rows.map((r) => csvRow(r, separator))];
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
