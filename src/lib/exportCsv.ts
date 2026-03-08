import type { CellData } from '@/types';

export function exportToCsv(
  cells: Record<string, CellData>,
  fileName: string = 'spreadsheet'
): void {
  // Determine the bounds of data
  let maxCol = 0;
  let maxRow = 0;

  for (const cellId of Object.keys(cells)) {
    const col = cellId.replace(/[0-9]/g, '');
    const row = parseInt(cellId.replace(/[A-Z]/gi, ''), 10);
    const colNum = col.charCodeAt(0) - 65; // A=0, B=1, etc.
    if (colNum > maxCol) maxCol = colNum;
    if (row > maxRow) maxRow = row;
  }

  // Build CSV rows
  const rows: string[] = [];

  // Header row
  const headers: string[] = [];
  for (let c = 0; c <= maxCol; c++) {
    headers.push(String.fromCharCode(65 + c));
  }
  rows.push(headers.join(','));

  // Data rows
  for (let r = 1; r <= maxRow; r++) {
    const rowCells: string[] = [];
    for (let c = 0; c <= maxCol; c++) {
      const cellId = `${String.fromCharCode(65 + c)}${r}`;
      const cell = cells[cellId];
      const value = cell?.value ?? '';
      // Escape value for CSV
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        rowCells.push(`"${value.replace(/"/g, '""')}"`);
      } else {
        rowCells.push(value);
      }
    }
    rows.push(rowCells.join(','));
  }

  const csvContent = rows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${fileName}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
