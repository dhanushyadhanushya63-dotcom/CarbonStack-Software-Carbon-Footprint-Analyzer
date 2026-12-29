/* ==========================================================================
   CarbonStack - Direct Infrastructure Table CSV Export Utility
   ========================================================================== */

(function (window) {
  'use strict';

  function escapeCsvCell(value) {
    const text = String(value == null ? '' : value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function exportRecordsToCsv(records, filename) {
    if (!Array.isArray(records) || !records.length) {
      if (window.CarbonStackUI) {
        window.CarbonStackUI.showToast('warning', 'Nothing to Export', 'No infrastructure records match the current filter.');
      }
      return false;
    }

    const headers = [
      'ID', 'Service', 'Environment', 'Region', 'Date',
      'CPU (%)', 'Memory (GB)', 'Storage (GB)', 'Runtime (hrs)',
      'Network (GB)', 'Grid Factor (gCO2e/kWh)', 'Energy (kWh)', 'CO2e (kg)'
    ];
    const rows = records.map(r => [
      r.id, r.serviceName, r.environment, r.region, r.date,
      r.cpuUsage, r.memoryGb, r.storageGb, r.runtimeHours,
      r.networkGb, r.gridFactor, r.energyKwh, r.emissionsKg
    ].map(escapeCsvCell).join(','));

    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `carbonstack-infrastructure-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(url);
    }, 800);

    if (window.CarbonStackUI) {
      window.CarbonStackUI.showToast('success', 'CSV Exported', `Exported ${records.length} record(s) cleanly.`);
    }
    return true;
  }

  window.CarbonStackInfraExport = { escapeCsvCell, exportRecordsToCsv };
})(window);
