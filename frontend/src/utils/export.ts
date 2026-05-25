export function exportToCsv<T extends Record<string, any>>(
  data: T[],
  filename: string
) {
  if (!data || !data.length) {
    return;
  }

  // Get headers from first object keys
  const headers = Object.keys(data[0]);

  // Map rows
  const csvRows = data.map(row => {
    return headers.map(header => {
      let cell = row[header] === null || row[header] === undefined ? '' : row[header];
      cell = String(cell).replace(/"/g, '""');
      // Quote strings that contain commas, newlines or double quotes
      if (cell.search(/("|,|\n)/g) >= 0) {
        cell = `"${cell}"`;
      }
      return cell;
    }).join(',');
  });

  // Join headers and rows
  const csvString = [headers.join(','), ...csvRows].join('\n');

  // Create a blob and trigger download
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
