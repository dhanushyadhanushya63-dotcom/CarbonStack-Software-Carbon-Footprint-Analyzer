/* ==========================================================================
   CarbonStack - Dashboard & Inner Workspace Page Controllers
   Handles: dashboard, infrastructure, analytics, carbon-footprint, comparison, profile
   ========================================================================== */

(function () {
  'use strict';

  const api = window.CarbonStackAPI;
  const ui = window.CarbonStackUI;
  const charts = window.CarbonStackCharts;

  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.appPage;
    if (!page) return;
    ui.initAppShell(page);

    switch (page) {
      case 'dashboard': initDashboardPage(); break;
      case 'infrastructure': initInfrastructurePage(); break;
      case 'analytics': initAnalyticsPage(); break;
      case 'carbon': initCarbonEstimatorPage(); break;
      case 'comparison': initComparisonPage(); break;
      case 'profile': initProfilePage(); break;
      default: break;
    }
  });

  function envBadgeClass(env) {
    if (env === 'Production') return 'cs-badge-emerald';
    if (env === 'Staging') return 'cs-badge-cyan';
    return 'cs-badge-navy';
  }

  function summarizeRecords(records) {
    const count = records.length;
    const totalEnergy = records.reduce((s, r) => s + (Number(r.energyKwh) || 0), 0);
    const totalEmissions = records.reduce((s, r) => s + (Number(r.emissionsKg) || 0), 0);
    const avgCpu = count ? records.reduce((s, r) => s + (Number(r.cpuUsage) || 0), 0) / count : 0;
    return {
      count,
      totalEnergy: api.round(totalEnergy, 2),
      totalEmissions: api.round(totalEmissions, 2),
      avgCpu: api.round(avgCpu, 1)
    };
  }

  function buildTimeSeries(records, rangeDays) {
    const buckets = rangeDays === 7 ? 7 : rangeDays === 30 ? 6 : rangeDays === 90 ? 6 : 6;
    const labels = [];
    const energy = new Array(buckets).fill(0);
    const emissions = new Array(buckets).fill(0);

    const now = new Date();
    const totalSpan = rangeDays === 'all' ? 180 : Number(rangeDays);
    const stepDays = Math.max(1, totalSpan / buckets);

    for (let i = buckets - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - Math.round(i * stepDays));
      labels.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
    }

    // Spread each record's estimated usage deterministically into period buckets for clear trend visualization
    records.forEach((rec, idx) => {
      const recDate = new Date(rec.date + 'T00:00:00');
      const diffDays = Math.max(0, (now - recDate) / 86400000);
      let bucket = buckets - 1 - Math.floor(diffDays / stepDays);
      bucket = Math.max(0, Math.min(buckets - 1, bucket));
      energy[bucket] += Number(rec.energyKwh) || 0;
      emissions[bucket] += Number(rec.emissionsKg) || 0;
      // Add mild historical wave on adjacent bucket so multi-point demo trend stays informative
      const prev = Math.max(0, bucket - 1);
      const factor = 0.22 + ((idx % 3) * 0.08);
      energy[prev] += (Number(rec.energyKwh) || 0) * factor * 0.35;
      emissions[prev] += (Number(rec.emissionsKg) || 0) * factor * 0.35;
    });

    return {
      labels,
      energy: energy.map(v => api.round(v, 1)),
      emissions: emissions.map(v => api.round(v, 1))
    };
  }

  /* ------------------------------------------------------------------------
     1. DASHBOARD PAGE
     ------------------------------------------------------------------------ */
  function initDashboardPage() {
    const session = api.getSessionUser();
    const profile = api.getProfile();
    const welcomeName = document.getElementById('dashWelcomeName');
    if (welcomeName) {
      welcomeName.textContent = (session && session.fullName) || profile.fullName || 'Sustainability Lead';
    }

    let currentRange = 30;
    const filterButtons = document.querySelectorAll('[data-range-filter]');

    function render(range) {
      const records = api.getRecords(range);
      const stats = summarizeRecords(records);

      document.getElementById('kpiTotalRecords').textContent = stats.count;
      document.getElementById('kpiEnergyKwh').textContent = `${ui.formatNumber(stats.totalEnergy, 1)} kWh`;
      document.getElementById('kpiEmissionsKg').textContent = `${ui.formatNumber(stats.totalEmissions, 1)} kg`;
      document.getElementById('kpiAvgCpu').textContent = `${ui.formatNumber(stats.avgCpu, 1)}%`;

      const series = buildTimeSeries(records, range);
      charts.renderAreaLineChart('energyUsageChart', series.labels, [{
        label: 'Estimated Energy',
        data: series.energy,
        color: '#10B981',
        bgTop: 'rgba(16, 185, 129, 0.28)',
        bgBottom: 'rgba(16, 185, 129, 0.01)'
      }], 'kWh');

      charts.renderBarChart('carbonTrendChart', series.labels, [{
        label: 'Estimated CO₂e',
        data: series.emissions,
        color: series.emissions.map((_, i) => (i === series.emissions.length - 1 ? '#0891B2' : '#102A43'))
      }], 'kg CO₂e', false);

      // Summary Table
      const tbody = document.getElementById('dashSummaryTableBody');
      const emptyBox = document.getElementById('dashSummaryEmpty');
      if (!tbody) return;

      if (!records.length) {
        tbody.innerHTML = '';
        emptyBox?.classList.remove('d-none');
      } else {
        emptyBox?.classList.add('d-none');
        tbody.innerHTML = records.slice(0, 6).map(r => `
          <tr>
            <td>
              <div class="fw-semibold text-navy">${ui.escapeHtml(r.serviceName)}</div>
              <div class="text-muted font-mono" style="font-size:0.74rem;">${ui.escapeHtml(r.id)} · ${ui.escapeHtml(r.date)}</div>
            </td>
            <td><span class="cs-badge ${envBadgeClass(r.environment)}">${ui.escapeHtml(r.environment)}</span></td>
            <td class="text-muted small">${ui.escapeHtml(r.region)}</td>
            <td>
              <div class="d-flex align-items-center gap-2">
                <div class="cs-progress flex-grow-1" style="min-width:60px;">
                  <div class="cs-progress-bar" style="width:${Math.min(100, r.cpuUsage)}%;${r.cpuUsage > 75 ? 'background:#F59E0B;' : ''}"></div>
                </div>
                <span class="font-mono small fw-semibold">${r.cpuUsage}%</span>
              </div>
            </td>
            <td class="font-mono fw-semibold">${ui.formatNumber(r.energyKwh, 1)} kWh</td>
            <td class="font-mono fw-bold text-emerald-dark">${ui.formatNumber(r.emissionsKg, 1)} kg</td>
          </tr>
        `).join('');
      }

      // Recent Activity
      const actWrap = document.getElementById('dashRecentActivity');
      if (actWrap) {
        const items = records.slice(0, 4).map(r => ({
          icon: r.emissionsKg > 45 ? 'alert-triangle' : 'server',
          cls: r.emissionsKg > 45 ? 'cs-icon-cyan' : 'cs-icon-emerald',
          title: `${r.serviceName} recorded`,
          desc: `${ui.formatNumber(r.energyKwh, 1)} kWh · ${ui.formatNumber(r.emissionsKg, 1)} kg CO₂e (${r.environment})`,
          date: r.date
        }));
        actWrap.innerHTML = items.length ? items.map(it => `
          <div class="cs-activity-item">
            <div class="cs-activity-dot ${it.cls}"><i data-lucide="${it.icon}" style="width:16px;height:16px;"></i></div>
            <div class="flex-grow-1">
              <div class="fw-semibold text-navy small">${ui.escapeHtml(it.title)}</div>
              <div class="text-muted" style="font-size:0.8rem;">${ui.escapeHtml(it.desc)}</div>
            </div>
            <div class="text-muted font-mono" style="font-size:0.72rem;white-space:nowrap;">${ui.escapeHtml(it.date)}</div>
          </div>
        `).join('') : '<div class="text-muted small py-3 text-center">No activity in the selected period.</div>';
        ui.initIcons();
      }
    }

    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentRange = btn.dataset.rangeFilter === 'all' ? 'all' : Number(btn.dataset.rangeFilter);
        render(currentRange);
      });
    });

    render(currentRange);
  }

  /* ------------------------------------------------------------------------
     2. INFRASTRUCTURE MONITORING PAGE (Full CRUD in local demo store)
     ------------------------------------------------------------------------ */
  function initInfrastructurePage() {
    const tableBody = document.getElementById('infraTableBody');
    const emptyState = document.getElementById('infraEmptyState');
    const searchInput = document.getElementById('infraSearch');
    const envFilter = document.getElementById('infraEnvFilter');
    const recordForm = document.getElementById('infraRecordForm');
    const modalEl = document.getElementById('infraModal');
    const modal = modalEl ? new bootstrap.Modal(modalEl) : null;
    const regionSelect = document.getElementById('recRegion');

    if (regionSelect) {
      regionSelect.innerHTML = api.GRID_REGIONS.map(r =>
        `<option value="${r.id}">${ui.escapeHtml(r.label)} (${r.factor} gCO₂e/kWh)</option>`
      ).join('');
    }

    function updateLivePreview() {
      const est = api.calculateImpact({
        cpuUsage: document.getElementById('recCpu').value,
        memoryGb: document.getElementById('recMemory').value,
        storageGb: document.getElementById('recStorage').value,
        runtimeHours: document.getElementById('recRuntime').value,
        networkGb: document.getElementById('recNetwork').value,
        region: document.getElementById('recRegion').value
      });
      document.getElementById('previewEnergy').textContent = `${ui.formatNumber(est.energyKwh, 2)} kWh`;
      document.getElementById('previewEmissions').textContent = `${ui.formatNumber(est.emissionsKg, 2)} kg CO₂e`;
    }

    ['recCpu', 'recMemory', 'recStorage', 'recRuntime', 'recNetwork', 'recRegion'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', updateLivePreview);
      document.getElementById(id)?.addEventListener('change', updateLivePreview);
    });

    function renderTable() {
      const q = (searchInput?.value || '').trim().toLowerCase();
      const env = envFilter?.value || 'All';
      let records = api.getRecords('all');
      if (env !== 'All') records = records.filter(r => r.environment === env);
      if (q) {
        records = records.filter(r =>
          r.serviceName.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q)
        );
      }

      const stats = summarizeRecords(records);
      document.getElementById('infraCount').textContent = stats.count;
      document.getElementById('infraEnergy').textContent = `${ui.formatNumber(stats.totalEnergy, 1)} kWh`;
      document.getElementById('infraEmissions').textContent = `${ui.formatNumber(stats.totalEmissions, 1)} kg`;

      if (!records.length) {
        tableBody.innerHTML = '';
        emptyState?.classList.remove('d-none');
        return;
      }
      emptyState?.classList.add('d-none');
      tableBody.innerHTML = records.map(r => `
        <tr>
          <td>
            <div class="fw-semibold text-navy">${ui.escapeHtml(r.serviceName)}</div>
            <div class="text-muted font-mono" style="font-size:0.74rem;">${ui.escapeHtml(r.id)} · ${ui.escapeHtml(r.date)}</div>
          </td>
          <td><span class="cs-badge ${envBadgeClass(r.environment)}">${ui.escapeHtml(r.environment)}</span></td>
          <td class="small text-muted">${ui.escapeHtml(r.region)}<br><span class="font-mono" style="font-size:0.72rem;">${r.gridFactor} g/kWh</span></td>
          <td class="font-mono small">${r.cpuUsage}% / ${r.memoryGb} GB</td>
          <td class="font-mono small">${r.storageGb} GB / ${r.networkGb} GB</td>
          <td class="font-mono small">${r.runtimeHours}h</td>
          <td class="font-mono fw-semibold">${ui.formatNumber(r.energyKwh, 1)} kWh</td>
          <td class="font-mono fw-bold text-emerald-dark">${ui.formatNumber(r.emissionsKg, 1)} kg</td>
          <td class="text-end">
            <div class="d-inline-flex gap-1">
              <button type="button" class="btn btn-sm btn-light border rounded-3" data-edit-id="${r.id}" title="Edit">
                <i data-lucide="pencil" style="width:14px;height:14px;"></i>
              </button>
              <button type="button" class="btn btn-sm btn-light border rounded-3 text-danger" data-delete-id="${r.id}" title="Delete">
                <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
              </button>
            </div>
          </td>
        </tr>
      `).join('');
      ui.initIcons();

      tableBody.querySelectorAll('[data-edit-id]').forEach(btn => {
        btn.addEventListener('click', () => openEdit(btn.dataset.editId));
      });
      tableBody.querySelectorAll('[data-delete-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          api.deleteRecord(btn.dataset.deleteId);
          ui.showToast('info', 'Record Deleted', `Removed ${btn.dataset.deleteId} from demo records.`);
          renderTable();
        });
      });
    }

    function openAdd() {
      recordForm.reset();
      document.getElementById('recId').value = '';
      document.getElementById('recDate').value = api.daysAgoISO(0);
      document.getElementById('infraModalTitle').textContent = 'Add Infrastructure Record';
      updateLivePreview();
      modal?.show();
    }

    function openEdit(id) {
      const rec = api.getRecords('all').find(r => r.id === id);
      if (!rec) return;
      document.getElementById('recId').value = rec.id;
      document.getElementById('recService').value = rec.serviceName;
      document.getElementById('recEnv').value = rec.environment;
      document.getElementById('recRegion').value = rec.region;
      document.getElementById('recCpu').value = rec.cpuUsage;
      document.getElementById('recMemory').value = rec.memoryGb;
      document.getElementById('recStorage').value = rec.storageGb;
      document.getElementById('recRuntime').value = rec.runtimeHours;
      document.getElementById('recNetwork').value = rec.networkGb;
      document.getElementById('recDate').value = rec.date;
      document.getElementById('infraModalTitle').textContent = `Edit Record (${rec.id})`;
      updateLivePreview();
      modal?.show();
    }

    document.getElementById('addInfraBtn')?.addEventListener('click', openAdd);
    document.getElementById('emptyAddInfraBtn')?.addEventListener('click', openAdd);
    searchInput?.addEventListener('input', renderTable);
    envFilter?.addEventListener('change', renderTable);

    recordForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('recId').value;
      const serviceName = document.getElementById('recService').value.trim();
      if (!serviceName) {
        ui.showToast('error', 'Missing Service Name', 'Please enter a service name.');
        return;
      }
      const payload = {
        serviceName,
        environment: document.getElementById('recEnv').value,
        region: document.getElementById('recRegion').value,
        cpuUsage: document.getElementById('recCpu').value,
        memoryGb: document.getElementById('recMemory').value,
        storageGb: document.getElementById('recStorage').value,
        runtimeHours: document.getElementById('recRuntime').value,
        networkGb: document.getElementById('recNetwork').value,
        date: document.getElementById('recDate').value
      };
      if (id) {
        api.updateRecord(id, payload);
        ui.showToast('success', 'Record Updated', `Updated "${serviceName}" and recalculated estimates.`);
      } else {
        api.addRecord(payload);
        ui.showToast('success', 'Record Added', `Added "${serviceName}" to demo infrastructure records.`);
      }
      modal?.hide();
      renderTable();
    });

    renderTable();
  }

  /* ------------------------------------------------------------------------
     3. ENERGY ANALYTICS PAGE
     ------------------------------------------------------------------------ */
  function initAnalyticsPage() {
    let range = 30;
    const btns = document.querySelectorAll('[data-analytics-range]');

    function render() {
      const records = api.getRecords(range);
      let cpuKwh = 0, memKwh = 0, stoKwh = 0, netKwh = 0;
      records.forEach(r => {
        const impact = api.calculateImpact(r);
        cpuKwh += impact.breakdown.cpuKwh;
        memKwh += impact.breakdown.memoryKwh;
        stoKwh += impact.breakdown.storageKwh;
        netKwh += impact.breakdown.networkKwh;
      });
      const total = cpuKwh + memKwh + stoKwh + netKwh;
      document.getElementById('anTotalKwh').textContent = `${ui.formatNumber(total, 1)} kWh`;
      document.getElementById('anComputeShare').textContent = total ? `${Math.round((cpuKwh / total) * 100)}%` : '0%';
      document.getElementById('anNetworkKwh').textContent = `${ui.formatNumber(netKwh, 1)} kWh`;
      const peakSvc = records.slice().sort((a, b) => b.energyKwh - a.energyKwh)[0];
      document.getElementById('anTopService').textContent = peakSvc ? peakSvc.serviceName : '—';

      charts.renderDoughnutChart(
        'resourceBreakdownChart',
        ['Compute (CPU)', 'Memory (RAM)', 'Storage (SSD)', 'Network Transfer'],
        [api.round(cpuKwh, 1), api.round(memKwh, 1), api.round(stoKwh, 1), api.round(netKwh, 1)],
        ['#10B981', '#22D3EE', '#102A43', '#F59E0B'],
        'kWh'
      );

      const top = records.slice().sort((a, b) => b.energyKwh - a.energyKwh).slice(0, 6);
      charts.renderBarChart(
        'serviceEnergyBarChart',
        top.map(r => r.serviceName),
        [{ label: 'Estimated Energy', data: top.map(r => r.energyKwh), color: '#10B981' }],
        'kWh',
        true
      );

      const series = buildTimeSeries(records, range);
      charts.renderAreaLineChart('energyEfficiencyTrendChart', series.labels, [
        { label: 'Energy (kWh)', data: series.energy, color: '#0891B2', bgTop: 'rgba(34,211,238,0.28)', bgBottom: 'rgba(34,211,238,0)' }
      ], 'kWh');
    }

    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      range = b.dataset.analyticsRange === 'all' ? 'all' : Number(b.dataset.analyticsRange);
      render();
    }));

    render();
  }

  /* ------------------------------------------------------------------------
     4. CARBON FOOTPRINT ESTIMATOR PAGE
     ------------------------------------------------------------------------ */
  function initCarbonEstimatorPage() {
    const regionSelect = document.getElementById('calcRegion');
    if (regionSelect) {
      regionSelect.innerHTML = api.GRID_REGIONS.map(r =>
        `<option value="${r.id}">${ui.escapeHtml(r.label)} — ${r.factor} gCO₂e/kWh</option>`
      ).join('');
      regionSelect.value = 'eu-central-1';
    }

    const factorBody = document.getElementById('emissionFactorTableBody');
    if (factorBody) {
      factorBody.innerHTML = api.GRID_REGIONS.map(r => `
        <tr>
          <td class="fw-semibold text-navy">${ui.escapeHtml(r.label)}</td>
          <td class="font-mono">${r.factor} gCO₂e/kWh</td>
          <td>
            <div class="d-flex align-items-center gap-2">
              <div class="cs-progress flex-grow-1" style="max-width:120px;"><div class="cs-progress-bar" style="width:${r.renewablePct}%;"></div></div>
              <span class="small font-mono">${r.renewablePct}%</span>
            </div>
          </td>
        </tr>
      `).join('');
    }

    function compute() {
      const input = {
        serviceName: document.getElementById('calcServiceName').value || 'custom-estimate',
        cpuUsage: document.getElementById('calcCpu').value,
        memoryGb: document.getElementById('calcMemory').value,
        storageGb: document.getElementById('calcStorage').value,
        runtimeHours: document.getElementById('calcRuntime').value,
        networkGb: document.getElementById('calcNetwork').value,
        pue: document.getElementById('calcPue').value,
        region: document.getElementById('calcRegion').value
      };

      document.getElementById('calcCpuVal').textContent = `${input.cpuUsage}%`;
      document.getElementById('calcPueVal').textContent = Number(input.pue).toFixed(2);

      const est = api.calculateImpact(input);
      document.getElementById('calcResultEnergy').textContent = `${ui.formatNumber(est.energyKwh, 2)} kWh`;
      document.getElementById('calcResultEmissions').textContent = `${ui.formatNumber(est.emissionsKg, 2)} kg CO₂e`;
      document.getElementById('calcGridFactor').textContent = `${est.gridFactor} gCO₂e/kWh`;
      document.getElementById('eqCarKm').textContent = `${ui.formatNumber(est.equivalents.carKm, 1)} km`;
      document.getElementById('eqPhones').textContent = ui.formatNumber(est.equivalents.phoneCharges, 0);
      document.getElementById('eqLed').textContent = `${ui.formatNumber(est.equivalents.ledHours, 0)} hrs`;

      charts.renderDoughnutChart(
        'calcBreakdownChart',
        ['CPU Compute', 'Memory', 'Storage', 'Network'],
        [est.breakdown.cpuKwh, est.breakdown.memoryKwh, est.breakdown.storageKwh, est.breakdown.networkKwh],
        ['#10B981', '#22D3EE', '#102A43', '#F59E0B'],
        'kWh'
      );
      return { input, est };
    }

    ['calcCpu', 'calcMemory', 'calcStorage', 'calcRuntime', 'calcNetwork', 'calcPue', 'calcRegion'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', compute);
      document.getElementById(id)?.addEventListener('change', compute);
    });

    document.getElementById('saveEstimateBtn')?.addEventListener('click', () => {
      const { input } = compute();
      api.addRecord({
        serviceName: input.serviceName,
        environment: document.getElementById('calcEnv').value,
        region: input.region,
        cpuUsage: input.cpuUsage,
        memoryGb: input.memoryGb,
        storageGb: input.storageGb,
        runtimeHours: input.runtimeHours,
        networkGb: input.networkGb,
        pue: input.pue,
        date: api.daysAgoISO(0)
      });
      ui.showToast('success', 'Saved to Infrastructure', `Added "${input.serviceName}" to your demo records.`);
    });

    compute();
  }

  /* ------------------------------------------------------------------------
     5. ENVIRONMENTAL IMPACT COMPARISON PAGE
     ------------------------------------------------------------------------ */
  function initComparisonPage() {
    const records = api.getRecords('all');
    const selA = document.getElementById('compareServiceA');
    const selB = document.getElementById('compareServiceB');
    const regionSim = document.getElementById('simTargetRegion');

    if (selA && selB && records.length >= 2) {
      const opts = records.map(r => `<option value="${r.id}">${ui.escapeHtml(r.serviceName)} (${r.environment} · ${r.region})</option>`).join('');
      selA.innerHTML = opts;
      selB.innerHTML = opts;
      selA.value = records[2]?.id || records[0].id;
      selB.value = records[3]?.id || records[1].id;
    }

    if (regionSim) {
      regionSim.innerHTML = api.GRID_REGIONS.map(r =>
        `<option value="${r.id}">${ui.escapeHtml(r.label)} (${r.factor} gCO₂e/kWh)</option>`
      ).join('');
      regionSim.value = 'eu-north-1';
    }

    function renderComparison() {
      const a = records.find(r => r.id === selA?.value) || records[0];
      const b = records.find(r => r.id === selB?.value) || records[1] || records[0];
      if (!a || !b) return;

      document.getElementById('cmpNameA').textContent = a.serviceName;
      document.getElementById('cmpNameB').textContent = b.serviceName;
      document.getElementById('cmpMetaA').textContent = `${a.environment} · ${a.region} (${a.gridFactor} g/kWh)`;
      document.getElementById('cmpMetaB').textContent = `${b.environment} · ${b.region} (${b.gridFactor} g/kWh)`;
      document.getElementById('cmpEnergyA').textContent = `${ui.formatNumber(a.energyKwh, 1)} kWh`;
      document.getElementById('cmpEnergyB').textContent = `${ui.formatNumber(b.energyKwh, 1)} kWh`;
      document.getElementById('cmpCo2A').textContent = `${ui.formatNumber(a.emissionsKg, 1)} kg`;
      document.getElementById('cmpCo2B').textContent = `${ui.formatNumber(b.emissionsKg, 1)} kg`;

      const diff = a.emissionsKg - b.emissionsKg;
      const pct = Math.max(a.emissionsKg, b.emissionsKg) > 0
        ? Math.round((Math.abs(diff) / Math.max(a.emissionsKg, b.emissionsKg)) * 100)
        : 0;
      const summary = document.getElementById('cmpDeltaSummary');
      if (summary) {
        if (Math.abs(diff) < 0.05) {
          summary.textContent = 'Both selected services have nearly identical estimated carbon emissions.';
        } else if (diff > 0) {
          summary.innerHTML = `<strong>${ui.escapeHtml(b.serviceName)}</strong> emits <strong>${pct}% less CO₂e</strong> (${ui.formatNumber(diff, 1)} kg lower) than <strong>${ui.escapeHtml(a.serviceName)}</strong>.`;
        } else {
          summary.innerHTML = `<strong>${ui.escapeHtml(a.serviceName)}</strong> emits <strong>${pct}% less CO₂e</strong> (${ui.formatNumber(Math.abs(diff), 1)} kg lower) than <strong>${ui.escapeHtml(b.serviceName)}</strong>.`;
        }
      }

      charts.renderBarChart(
        'comparisonBarChart',
        ['Energy (kWh)', 'CO₂e Emissions (kg)', 'CPU Usage (%)', 'Network (GB / 10)'],
        [
          { label: a.serviceName, data: [a.energyKwh, a.emissionsKg, a.cpuUsage, api.round(a.networkGb / 10, 1)], color: '#102A43' },
          { label: b.serviceName, data: [b.energyKwh, b.emissionsKg, b.cpuUsage, api.round(b.networkGb / 10, 1)], color: '#10B981' }
        ],
        '',
        false
      );

      // Green Region Migration Simulator
      const targetRegion = regionSim?.value || 'eu-north-1';
      const simulated = api.calculateImpact({ ...a, region: targetRegion, gridFactor: undefined });
      const savings = api.round(a.emissionsKg - simulated.emissionsKg, 2);
      const simOut = document.getElementById('simSavingsOutput');
      if (simOut) {
        if (savings > 0) {
          const sPct = a.emissionsKg ? Math.round((savings / a.emissionsKg) * 100) : 0;
          simOut.innerHTML = `<span class="text-emerald-dark fw-bold">−${ui.formatNumber(savings, 1)} kg CO₂e (${sPct}% reduction)</span> if <strong>${ui.escapeHtml(a.serviceName)}</strong> migrates to <strong>${ui.escapeHtml(targetRegion)}</strong>.`;
        } else if (savings < 0) {
          simOut.innerHTML = `<span class="text-danger fw-bold">+${ui.formatNumber(Math.abs(savings), 1)} kg CO₂e increase</span> — target region has a higher grid carbon intensity.`;
        } else {
          simOut.textContent = 'No estimated change — same grid carbon intensity.';
        }
      }
    }

    selA?.addEventListener('change', renderComparison);
    selB?.addEventListener('change', renderComparison);
    regionSim?.addEventListener('change', renderComparison);
    renderComparison();

    // Environment Comparison Chart
    const envs = ['Production', 'Staging', 'Development'];
    const envTotals = envs.map(env =>
      api.round(records.filter(r => r.environment === env).reduce((s, r) => s + r.emissionsKg, 0), 1)
    );
    charts.renderDoughnutChart('envComparisonChart', envs, envTotals, ['#10B981', '#22D3EE', '#102A43'], 'kg CO₂e');
  }

  /* ------------------------------------------------------------------------
     6. PROFILE & SETTINGS PAGE
     ------------------------------------------------------------------------ */
  function initProfilePage() {
    const profile = api.getProfile();
    const session = api.getSessionUser();
    const regionSelect = document.getElementById('profDefaultRegion');
    if (regionSelect) {
      regionSelect.innerHTML = api.GRID_REGIONS.map(r =>
        `<option value="${r.id}">${ui.escapeHtml(r.label)}</option>`
      ).join('');
    }

    const displayName = (session && session.fullName) || profile.fullName;
    const displayEmail = (session && session.email) || profile.email;
    document.getElementById('profHeaderName').textContent = displayName;
    document.getElementById('profHeaderEmail').textContent = displayEmail;
    document.getElementById('profHeaderRole').textContent = profile.role;
    document.getElementById('profAvatar').textContent = ui.initialsFromName(displayName);

    document.getElementById('profFullName').value = displayName;
    document.getElementById('profEmail').value = displayEmail;
    document.getElementById('profOrg').value = profile.organization || '';
    document.getElementById('profDefaultRegion').value = profile.defaultRegion || 'eu-central-1';
    document.getElementById('profDefaultPue').value = profile.defaultPue || 1.28;
    document.getElementById('notifHighEmission').checked = Boolean(profile.notifications?.highEmissionAlerts);
    document.getElementById('notifWeeklySummary').checked = Boolean(profile.notifications?.weeklySummary);
    document.getElementById('notifReportReady').checked = Boolean(profile.notifications?.reportReady);
    document.getElementById('apiBaseUrlDisplay').textContent = api.CONFIG.BASE_URL;

    document.getElementById('profileForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const updated = api.saveProfile({
        fullName: document.getElementById('profFullName').value.trim(),
        email: document.getElementById('profEmail').value.trim(),
        organization: document.getElementById('profOrg').value.trim(),
        defaultRegion: document.getElementById('profDefaultRegion').value,
        defaultPue: Number(document.getElementById('profDefaultPue').value) || 1.28,
        notifications: {
          highEmissionAlerts: document.getElementById('notifHighEmission').checked,
          weeklySummary: document.getElementById('notifWeeklySummary').checked,
          reportReady: document.getElementById('notifReportReady').checked
        }
      });
      document.getElementById('profHeaderName').textContent = updated.fullName;
      document.getElementById('profHeaderEmail').textContent = updated.email;
      document.getElementById('profAvatar').textContent = ui.initialsFromName(updated.fullName);
      const topName = document.getElementById('csTopbarUserName');
      if (topName) topName.textContent = updated.fullName;
      ui.showToast('success', 'Profile Saved', 'Preferences saved locally (connect Spring Boot to persist in MySQL).');
    });

    document.getElementById('resetDemoDataBtn')?.addEventListener('click', () => {
      api.resetDemoData();
      ui.showToast('info', 'Demo Data Reset', 'Sample infrastructure records and reports have been restored.');
    });

    document.getElementById('passwordChangeForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const next = document.getElementById('newPwd').value;
      const conf = document.getElementById('confirmNewPwd').value;
      if (next.length < 8) {
        ui.showToast('error', 'Password Too Short', 'New password must be at least 8 characters.');
        return;
      }
      if (next !== conf) {
        ui.showToast('error', 'Mismatch', 'New password and confirmation do not match.');
        return;
      }
      e.target.reset();
      ui.showToast('info', 'Backend Integration Required', 'Password updates execute via Spring Boot (PUT /api/v1/profile/password). Nothing was stored locally.');
    });
  }
})();
