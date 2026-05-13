/**
 * Export simulation historical data array as a CSV file download
 * @param {Array<Object>} data - Array of data frame objects
 * @param {string} filename - Output file name
 */
export const exportToCsv = (data, filename = 'simulation_data.csv') => {
  if (!data || !data.length) {
    alert('No simulation data available to export.');
    return;
  }

  // Extract column headers from the first data row keys
  const headers = Object.keys(data[0]);

  // Map rows to CSV format strings
  const csvRows = [
    headers.join(','), // Header row
    ...data.map(row => 
      headers.map(header => {
        const val = row[header];
        // Format numeric values cleanly
        return typeof val === 'number' ? val.toFixed(4) : `"${val}"`;
      }).join(',')
    )
  ];

  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  
  // Create an invisible download link and trigger it
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
