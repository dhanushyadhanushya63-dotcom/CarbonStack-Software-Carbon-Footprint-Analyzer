/* ==========================================================================
   CarbonStack - Reports & Real Client-Side File Generation (PDF, CSV, JSON)
   Generates genuine downloadable files using Blob — never fakes downloads.
   ========================================================================== */

(function () {
  'use strict';

  const api = window.CarbonStackAPI;
  const ui = window.CarbonStackUI;

  document.addEventListener('DOMContentLoaded', () => {
    if (document.body.dataset.appPage !== 'reports') return;
    ui.initAppShell('reports');
    initReportsPage();
  });

  function triggerDownload(blob, filename) {
    if (!blob || blob.size === 0) {
      throw new Error('Generated file was empty.');
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function sanitizeFilename(name) {
    return String(name || 'carbonstack-report')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'carbonstack-report';
  }

  /* ------------------------------------------------------------------------
     Real CSV Generator (RFC-4180 escaped)
     ------------------------------------------------------------------------ */
  function csvCell(val) {
    const s = String(val == null ? '' : val);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function generateCsvBlob(records, meta) {
    const header = [
      'Record ID', 'Service Name', 'Environment', 'Region', 'Date',
      'CPU Usage (%)', 'Memory (GB)', 'Storage (GB)', 'Runtime (hrs)',
      'Network (GB)', 'PUE', 'Grid Factor (gCO2e/kWh)',
      'Estimated Energy (kWh)', 'Estimated CO2e (kg)', 'Data Notice'
    ];
    const lines = [
      `# CarbonStack - ${meta.title}`,
      `# Generated: ${new Date().toISOString()}`,
      `# Notice: Demo / Estimated values only (not certified carbon accounting)`,
      header.map(csvCell).join(',')
    ];
    records.forEach(r => {
      lines.push([
        r.id, r.serviceName, r.environment, r.region, r.date,
        r.cpuUsage, r.memoryGb, r.storageGb, r.runtimeHours,
        r.networkGb, r.pue, r.gridFactor,
        r.energyKwh, r.emissionsKg, 'Estimated (Demo)'
      ].map(csvCell).join(','));
    });
    return new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  }

  /* ------------------------------------------------------------------------
     Real JSON Sustainability Summary Generator
     ------------------------------------------------------------------------ */
  function generateJsonBlob(records, meta) {
    const totalEnergy = api.round(records.reduce((s, r) => s + (Number(r.energyKwh) || 0), 0), 2);
    const totalEmissions = api.round(records.reduce((s, r) => s + (Number(r.emissionsKg) || 0), 2), 2);
    const avgCpu = records.length
      ? api.round(records.reduce((s, r) => s + (Number(r.cpuUsage) || 0), 0) / records.length, 1)
      : 0;

    const payload = {
      platform: 'CarbonStack - Software Carbon Footprint Analyzer',
      reportTitle: meta.title,
      generatedAt: new Date().toISOString(),
      dataStatus: 'DEMO_ESTIMATES_NOT_CERTIFIED',
      disclaimer: 'Results are modeled estimates based on sample infrastructure data and illustrative grid factors, not direct measurements or certified carbon-accounting reports.',
      summary: {
        totalRecords: records.length,
        estimatedEnergyKwh: totalEnergy,
        estimatedEmissionsKgCO2e: totalEmissions,
        averageCpuUsagePct: avgCpu
      },
      records
    };
    return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  }

  /* ------------------------------------------------------------------------
     Pure-JS Valid PDF 1.4 Generator (Zero external deps, works offline!)
     ------------------------------------------------------------------------ */
  function pdfEscape(str) {
    return String(str == null ? '' : str)
      .replace(/[^\x20-\x7E]/g, ' ') // ASCII safe for Helvetica base font
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function generatePdfBlob(records, meta) {
    const totalEnergy = api.round(records.reduce((s, r) => s + (Number(r.energyKwh) || 0), 0), 2);
    const totalEmissions = api.round(records.reduce((s, r) => s + (Number(r.emissionsKg) || 0), 0), 2);
    const avgCpu = records.length
      ? api.round(records.reduce((s, r) => s + (Number(r.cpuUsage) || 0), 0) / records.length, 1)
      : 0;

    const commands = [];
    // Header Banner (Deep Navy)
    commands.push('0.063 0.165 0.263 rg 0 760 612 82 re f');
    // Emerald Accent Stripe
    commands.push('0.063 0.725 0.506 rg 0 755 612 5 re f');
    // Header Text
    commands.push('BT /F2 20 Tf 1 1 1 rg 42 806 Td (CarbonStack Sustainability Report) Tj ET');
    commands.push(`BT /F1 11 Tf 0.204 0.827 0.600 rg 42 785 Td (${pdfEscape(meta.title)}) Tj ET`);
    commands.push(`BT /F1 9 Tf 0.80 0.85 0.90 rg 42 769 Td (Generated: ${pdfEscape(new Date().toLocaleString())}  |  Period: Last ${meta.rangeDays === 'all' ? 'All' : meta.rangeDays} days) Tj ET`);

    // Disclaimer Banner
    commands.push('0.996 0.953 0.780 rg 42 706 528 34 re f');
    commands.push('0.851 0.467 0.024 RG 1 w 42 706 528 34 re S');
    commands.push('BT /F2 8.5 Tf 0.47 0.21 0.06 rg 52 726 Td (DEMO DATA NOTICE - ESTIMATED RESULTS) Tj ET');
    commands.push('BT /F1 8 Tf 0.47 0.21 0.06 rg 52 714 Td (These figures are software estimates using sample data, not certified carbon accounting certificates.) Tj ET');

    // KPI Summary Boxes
    const kpis = [
      { label: 'TOTAL RECORDS', value: String(records.length) },
      { label: 'EST. ENERGY (kWh)', value: String(totalEnergy) },
      { label: 'EST. CO2e (kg)', value: String(totalEmissions) },
      { label: 'AVG CPU USAGE', value: `${avgCpu}%` }
    ];
    kpis.forEach((k, i) => {
      const x = 42 + i * 135;
      commands.push(`0.941 0.992 0.957 rg ${x} 636 123 54 re f`);
      commands.push(`0.063 0.725 0.506 RG 0.6 w ${x} 636 123 54 re S`);
      commands.push(`BT /F2 7.5 Tf 0.39 0.45 0.55 rg ${x + 10} 674 Td (${pdfEscape(k.label)}) Tj ET`);
      commands.push(`BT /F2 16 Tf 0.063 0.165 0.263 rg ${x + 10} 650 Td (${pdfEscape(k.value)}) Tj ET`);
    });

    // Table Header
    commands.push('BT /F2 11 Tf 0.063 0.165 0.263 rg 42 606 Td (Infrastructure Usage & Carbon Estimates) Tj ET');
    commands.push('0.063 0.165 0.263 rg 42 578 528 20 re f');
    commands.push('BT /F2 8 Tf 1 1 1 rg 48 585 Td (SERVICE) Tj 132 0 Td (ENV) Tj 66 0 Td (REGION) Tj 88 0 Td (CPU) Tj 44 0 Td (RUNTIME) Tj 60 0 Td (kWh) Tj 58 0 Td (CO2e kg) Tj ET');

    let y = 562;
    const rows = records.slice(0, 22);
    rows.forEach((r, idx) => {
      if (idx % 2 === 1) {
        commands.push(`0.973 0.980 0.988 rg 42 ${y - 4} 528 18 re f`);
      }
      const svc = String(r.serviceName || '').slice(0, 22);
      const env = String(r.environment || '').slice(0, 10);
      const reg = String(r.region || '').slice(0, 15);
      commands.push(
        `BT /F1 8 Tf 0.118 0.161 0.231 rg 48 ${y + 2} Td (${pdfEscape(svc)}) Tj ` +
        `132 0 Td (${pdfEscape(env)}) Tj 66 0 Td (${pdfEscape(reg)}) Tj ` +
        `88 0 Td (${pdfEscape(r.cpuUsage + '%')}) Tj 44 0 Td (${pdfEscape(r.runtimeHours + 'h')}) Tj ` +
        `60 0 Td (${pdfEscape(String(r.energyKwh))}) Tj 58 0 Td (${pdfEscape(String(r.emissionsKg))}) Tj ET`
      );
      y -= 18;
    });

    if (records.length > 22) {
      commands.push(`BT /F1 8 Tf 0.39 0.45 0.55 rg 48 ${y - 6} Td (...and ${records.length - 22} additional record(s). Export CSV for full dataset.) Tj ET`);
    }

    // Methodology Footnote
    commands.push('0.88 0.91 0.94 RG 0.6 w 42 74 m 570 74 l S');
    commands.push('BT /F2 8 Tf 0.063 0.165 0.263 rg 42 60 Td (Estimation Assumptions:) Tj ET');
    commands.push('BT /F1 7.5 Tf 0.39 0.45 0.55 rg 42 48 Td (CPU baseline TDP 120W | Memory 0.375 W/GB | Storage 1.2 W/TB | Network 0.015 kWh/GB | Default PUE 1.28) Tj ET');
    commands.push('BT /F1 7.5 Tf 0.39 0.45 0.55 rg 42 36 Td (CarbonStack - Software Carbon Footprint Analyzer  |  Client-generated Demo PDF Report  |  Page 1 of 1) Tj ET');

    const stream = commands.join('\n');
    const objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n',
      `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
      '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n'
    ];

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach(obj => {
      offsets.push(pdf.length);
      pdf += obj;
    });

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    return new Blob([pdf], { type: 'application/pdf' });
  }

  function downloadReportFile(report) {
    const records = api.getRecords(report.rangeDays === 'all' ? 'all' : report.rangeDays);
    if (!records.length) {
      ui.showToast('warning', 'No Data Available', 'No infrastructure records match this report range. Add records first.');
      return false;
    }

    const baseName = `${sanitizeFilename(report.title)}-${new Date().toISOString().slice(0, 10)}`;
    try {
      if (report.type === 'PDF') {
        const blob = generatePdfBlob(records, report);
        triggerDownload(blob, `${baseName}.pdf`);
      } else if (report.type === 'CSV') {
        const blob = generateCsvBlob(records, report);
        triggerDownload(blob, `${baseName}.csv`);
      } else {
        const blob = generateJsonBlob(records, report);
        triggerDownload(blob, `${baseName}.json`);
      }
      ui.showToast('success', `${report.type} Downloaded`, `"${report.title}" generated from ${records.length} demo record(s).`);
      return true;
    } catch (err) {
      ui.showToast('error', 'Download Failed', err.message || 'Could not generate file.');
      return false;
    }
  }

  function initReportsPage() {
    const grid = document.getElementById('reportsGrid');
    const emptyBox = document.getElementById('reportsEmptyState');
    const typeFilter = document.getElementById('reportTypeFilter');
    const dateFilter = document.getElementById('reportDateFilter');
    const genForm = document.getElementById('generateReportForm');

    function typeBadge(type) {
      if (type === 'PDF') return 'cs-badge-danger';
      if (type === 'CSV') return 'cs-badge-emerald';
      return 'cs-badge-cyan';
    }

    function renderReports() {
      let reports = api.getReports();
      const tVal = typeFilter?.value || 'All';
      const dVal = dateFilter?.value || 'all';

      if (tVal !== 'All') reports = reports.filter(r => r.type === tVal);
      if (dVal !== 'all') {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - Number(dVal));
        const cutoffStr = cutoff.toISOString().slice(0, 10);
        reports = reports.filter(r => r.generatedAt >= cutoffStr);
      }

      document.getElementById('rptTotalCount').textContent = api.getReports().length;
      document.getElementById('rptReadyCount').textContent = api.getReports().filter(r => r.status === 'Ready').length;

      if (!reports.length) {
        grid.innerHTML = '';
        emptyBox?.classList.remove('d-none');
        return;
      }
      emptyBox?.classList.add('d-none');

      grid.innerHTML = reports.map(r => `
        <div class="col-md-6 col-xl-4">
          <div class="cs-report-card">
            <div class="d-flex align-items-start justify-content-between gap-2 mb-3">
              <div class="cs-icon-box ${r.type === 'PDF' ? 'cs-icon-navy' : r.type === 'CSV' ? 'cs-icon-emerald' : 'cs-icon-cyan'} mb-0" style="width:46px;height:46px;">
                <i data-lucide="${r.type === 'PDF' ? 'file-text' : r.type === 'CSV' ? 'table' : 'file-json'}" style="width:22px;height:22px;"></i>
              </div>
              <span class="cs-badge ${typeBadge(r.type)}">${ui.escapeHtml(r.type)}</span>
            </div>
            <h6 class="fw-bold text-navy mb-1">${ui.escapeHtml(r.title)}</h6>
            <div class="small text-muted mb-3">
              ${ui.escapeHtml(r.category)} · Last ${r.rangeDays === 'all' ? 'All' : r.rangeDays} days<br>
              <span class="font-mono" style="font-size:0.75rem;">${ui.escapeHtml(r.id)} · ${ui.escapeHtml(r.generatedAt)}</span>
            </div>
            <div class="d-flex flex-wrap gap-2 mb-3">
              <span class="cs-badge cs-badge-emerald"><i data-lucide="check-circle-2" style="width:12px;height:12px;"></i> ${ui.escapeHtml(r.status)}</span>
              <span class="cs-badge cs-badge-demo">Demo Data</span>
            </div>
            <div class="mt-auto d-flex gap-2">
              <button type="button" class="btn-cs-primary btn-cs-sm flex-grow-1" data-download-id="${r.id}">
                <i data-lucide="download" style="width:15px;height:15px;"></i> Download ${ui.escapeHtml(r.type)}
              </button>
              <button type="button" class="btn btn-sm btn-light border rounded-3 text-danger px-2" data-remove-id="${r.id}" title="Remove from list">
                <i data-lucide="trash-2" style="width:15px;height:15px;"></i>
              </button>
            </div>
          </div>
        </div>
      `).join('');

      ui.initIcons();

      grid.querySelectorAll('[data-download-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rpt = api.getReports().find(x => x.id === btn.dataset.downloadId);
          if (rpt) downloadReportFile(rpt);
        });
      });

      grid.querySelectorAll('[data-remove-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          api.deleteReport(btn.dataset.removeId);
          ui.showToast('info', 'Report Removed', 'Removed report entry from the list.');
          renderReports();
        });
      });
    }

    typeFilter?.addEventListener('change', renderReports);
    dateFilter?.addEventListener('change', renderReports);

    // Quick Export Buttons
    document.getElementById('quickPdfBtn')?.addEventListener('click', () => {
      downloadReportFile({ title: 'CarbonStack Sustainability Summary', type: 'PDF', rangeDays: 'all' });
    });
    document.getElementById('quickCsvBtn')?.addEventListener('click', () => {
      downloadReportFile({ title: 'CarbonStack Infrastructure Data', type: 'CSV', rangeDays: 'all' });
    });
    document.getElementById('quickJsonBtn')?.addEventListener('click', () => {
      downloadReportFile({ title: 'CarbonStack JSON Summary', type: 'JSON', rangeDays: 'all' });
    });

    // Generate Custom Report Form
    genForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('newRptTitle').value.trim();
      const type = document.getElementById('newRptType').value;
      const category = document.getElementById('newRptCategory').value;
      const rangeDays = document.getElementById('newRptRange').value;
      const btn = document.getElementById('genRptBtn');

      if (!title) {
        ui.showToast('error', 'Title Required', 'Please give your report a descriptive title.');
        return;
      }

      const orig = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="cs-spinner me-1"></span> Generating...`;

      setTimeout(() => {
        const newRpt = {
          id: `RPT-${new Date().getFullYear()}-${String(Math.floor(10 + Math.random() * 89))}`,
          title,
          type,
          category,
          rangeDays: rangeDays === 'all' ? 'all' : Number(rangeDays),
          generatedAt: api.daysAgoISO(0),
          status: 'Ready',
          sizeLabel: `Client-generated ${type}`,
          isDemo: true
        };
        api.addReport(newRpt);
        const modal = bootstrap.Modal.getInstance(document.getElementById('generateReportModal'));
        modal?.hide();
        genForm.reset();
        btn.disabled = false;
        btn.innerHTML = orig;
        renderReports();
        downloadReportFile(newRpt);
      }, 650);
    });

    renderReports();
  }
})();
