/* ==========================================================================
   CarbonStack - Chart.js Reusable Visualization Builders
   Uses CarbonStack palette: Navy #102A43, Emerald #10B981, Bright #34D399, Cyan #22D3EE
   ========================================================================== */

(function (window) {
  'use strict';

  const registry = {};

  const PALETTE = {
    navy: '#102A43',
    emerald: '#10B981',
    emeraldDark: '#059669',
    bright: '#34D399',
    cyan: '#22D3EE',
    cyanDark: '#0891B2',
    amber: '#F59E0B',
    slate: '#64748B',
    grid: 'rgba(148, 163, 184, 0.2)'
  };

  function destroyChart(canvasId) {
    if (registry[canvasId]) {
      registry[canvasId].destroy();
      delete registry[canvasId];
    }
  }

  function makeGradient(ctx, colorTop, colorBottom) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 280);
    gradient.addColorStop(0, colorTop);
    gradient.addColorStop(1, colorBottom);
    return gradient;
  }

  function baseFontOptions() {
    return {
      family: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      size: 12
    };
  }

  function renderAreaLineChart(canvasId, labels, datasets, unitLabel) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !window.Chart) return null;
    destroyChart(canvasId);

    const ctx = canvas.getContext('2d');
    const chartDatasets = datasets.map(ds => ({
      label: ds.label,
      data: ds.data,
      borderColor: ds.color || PALETTE.emerald,
      backgroundColor: ds.fill !== false
        ? makeGradient(ctx, ds.bgTop || 'rgba(16, 185, 129, 0.28)', ds.bgBottom || 'rgba(16, 185, 129, 0.0)')
        : 'transparent',
      borderWidth: 2.6,
      tension: 0.38,
      fill: ds.fill !== false,
      pointRadius: 3.5,
      pointHoverRadius: 6,
      pointBackgroundColor: '#FFFFFF',
      pointBorderColor: ds.color || PALETTE.emerald,
      pointBorderWidth: 2.5
    }));

    registry[canvasId] = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets: chartDatasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: datasets.length > 1,
            position: 'top',
            align: 'end',
            labels: { usePointStyle: true, boxWidth: 8, font: baseFontOptions(), color: PALETTE.navy }
          },
          tooltip: {
            backgroundColor: PALETTE.navy,
            padding: 12,
            cornerRadius: 10,
            titleFont: { ...baseFontOptions(), weight: 'bold' },
            bodyFont: baseFontOptions(),
            callbacks: {
              label: (item) => `${item.dataset.label}: ${item.parsed.y.toLocaleString()} ${unitLabel || ''}`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: PALETTE.slate, font: baseFontOptions() }
          },
          y: {
            beginAtZero: true,
            grid: { color: PALETTE.grid },
            ticks: { color: PALETTE.slate, font: baseFontOptions() }
          }
        }
      }
    });
    return registry[canvasId];
  }

  function renderBarChart(canvasId, labels, datasets, unitLabel, horizontal) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !window.Chart) return null;
    destroyChart(canvasId);

    const ctx = canvas.getContext('2d');
    registry[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: datasets.map(ds => ({
          label: ds.label,
          data: ds.data,
          backgroundColor: ds.colors || ds.color || PALETTE.emerald,
          borderRadius: 8,
          borderSkipped: false,
          maxBarThickness: 42
        }))
      },
      options: {
        indexAxis: horizontal ? 'y' : 'x',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: datasets.length > 1,
            position: 'top',
            align: 'end',
            labels: { usePointStyle: true, boxWidth: 8, font: baseFontOptions(), color: PALETTE.navy }
          },
          tooltip: {
            backgroundColor: PALETTE.navy,
            padding: 12,
            cornerRadius: 10,
            callbacks: {
              label: (item) => {
                const v = horizontal ? item.parsed.x : item.parsed.y;
                return `${item.dataset.label}: ${Number(v).toLocaleString()} ${unitLabel || ''}`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: horizontal,
            grid: { display: horizontal, color: PALETTE.grid },
            ticks: { color: PALETTE.slate, font: baseFontOptions() }
          },
          y: {
            beginAtZero: !horizontal,
            grid: { display: !horizontal, color: PALETTE.grid },
            ticks: { color: PALETTE.slate, font: baseFontOptions() }
          }
        }
      }
    });
    return registry[canvasId];
  }

  function renderDoughnutChart(canvasId, labels, values, colors, unitLabel) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !window.Chart) return null;
    destroyChart(canvasId);

    const ctx = canvas.getContext('2d');
    registry[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: colors || [PALETTE.emerald, PALETTE.cyan, PALETTE.navy, PALETTE.amber],
          borderWidth: 3,
          borderColor: '#FFFFFF',
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 14, usePointStyle: true, boxWidth: 9, font: baseFontOptions(), color: PALETTE.navy }
          },
          tooltip: {
            backgroundColor: PALETTE.navy,
            padding: 11,
            cornerRadius: 10,
            callbacks: {
              label: (item) => `${item.label}: ${Number(item.parsed).toLocaleString()} ${unitLabel || ''}`
            }
          }
        }
      }
    });
    return registry[canvasId];
  }

  window.CarbonStackCharts = {
    PALETTE,
    destroyChart,
    renderAreaLineChart,
    renderBarChart,
    renderDoughnutChart
  };
})(window);
