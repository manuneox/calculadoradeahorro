/* =============================================
   CALCULADORA DE AHORRO E INVERSIÓN
   Interés compuesto anual con aportación mensual
   ============================================= */

// ── Chart.js defaults ─────────────────────────
Chart.defaults.color = '#8892a4';
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
Chart.defaults.font.size = 12;

// ── State ──────────────────────────────────────
let pieChart  = null;
let lineChart = null;

// ── Format ─────────────────────────────────────
const fmt = (n) =>
  new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(n);

const fmtPct = (n) => n.toFixed(1) + '%';

// ── Calculation ────────────────────────────────
function calculate(capital, edad, interes, aportacion) {
  const años = Math.max(65 - edad, 0);
  const r    = interes / 100;           // tasa anual
  const rm   = Math.pow(1 + r, 1 / 12) - 1; // tasa mensual equivalente

  const labels      = [];
  const totalData   = [];
  const aportData   = [];
  const interesData = [];

  let saldo = capital;

  for (let y = 0; y <= años; y++) {
    // Aportación mensual durante este año con interés compuesto mensual
    // Formula: FV = P*(1+rm)^12 + A * [((1+rm)^12 - 1) / rm]
    if (y > 0) {
      saldo = saldo * Math.pow(1 + rm, 12) +
              aportacion * ((Math.pow(1 + rm, 12) - 1) / rm);
    }

    const aportadoAcum = capital + aportacion * 12 * y;
    const interesAcum  = Math.max(0, saldo - aportadoAcum);

    labels.push(edad + y);
    totalData.push(Math.round(saldo));
    aportData.push(Math.round(aportadoAcum));
    interesData.push(Math.round(interesAcum));
  }

  const capitalFinal  = totalData[totalData.length - 1];
  const totalAportado = capital + aportacion * 12 * años;
  const totalIntereses = Math.max(0, capitalFinal - totalAportado);

  return { labels, totalData, aportData, interesData, capitalFinal, totalAportado, totalIntereses, años };
}

// ── Update summary cards ───────────────────────
function updateSummary({ totalAportado, totalIntereses, capitalFinal, años, edad }) {
  animateValue('total-aportado',  totalAportado);
  animateValue('total-intereses', totalIntereses);
  animateValue('capital-final',   capitalFinal);

  const yearsBadge = document.getElementById('years-badge');
  const yearsText  = document.getElementById('years-text');
  yearsText.textContent =
    años <= 0
      ? 'Ya has alcanzado los 65 años 🎉'
      : `Faltan ${años} año${años !== 1 ? 's' : ''} para los 65 · Empezando a los ${edad}`;
}

// ── Smooth counter animation ───────────────────
function animateValue(id, target) {
  const el = document.getElementById(id);
  const start = parseFloat(el.dataset.raw || '0');
  el.dataset.raw = target;

  const duration = 600;
  const startTime = performance.now();

  const step = (now) => {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const current  = start + (target - start) * eased;
    el.textContent = fmt(current);
    if (progress < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

// ── PIE CHART ──────────────────────────────────
function buildPieChart(totalAportado, totalIntereses) {
  const ctx = document.getElementById('pieChart').getContext('2d');

  const data = {
    labels:   ['Aportado por ti', 'Generado por intereses'],
    datasets: [{
      data:            [totalAportado, totalIntereses],
      backgroundColor: ['rgba(108,99,255,0.85)', 'rgba(34,211,165,0.85)'],
      hoverBackgroundColor: ['rgba(108,99,255,1)', 'rgba(34,211,165,1)'],
      borderColor:     ['rgba(108,99,255,0.3)', 'rgba(34,211,165,0.3)'],
      borderWidth:     2,
      hoverBorderWidth: 3,
      hoverOffset:     8,
    }],
  };

  const options = {
    responsive: true,
    cutout: '65%',
    animation: { duration: 600, easing: 'easeOutQuart' },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${fmt(ctx.parsed)} (${fmtPct(ctx.parsed / (totalAportado + totalIntereses) * 100)})`,
        },
        backgroundColor: '#1a1e2a',
        borderColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        padding: 12,
        titleFont: { weight: '600' },
        bodyColor: '#f0f2f8',
      },
    },
  };

  if (pieChart) {
    pieChart.data.datasets[0].data = [totalAportado, totalIntereses];
    pieChart.update('active');
  } else {
    pieChart = new Chart(ctx, { type: 'doughnut', data, options });
  }

  // Custom legend
  updatePieLegend(totalAportado, totalIntereses);
}

function updatePieLegend(totalAportado, totalIntereses) {
  const total = totalAportado + totalIntereses;
  const pctA  = total > 0 ? (totalAportado  / total * 100) : 0;
  const pctI  = total > 0 ? (totalIntereses / total * 100) : 0;

  document.getElementById('pie-legend').innerHTML = `
    <div class="legend-item">
      <span class="legend-dot" style="background:#6c63ff"></span>
      <span class="legend-label">Aportado por ti</span>
      <span class="legend-pct">${fmtPct(pctA)}</span>
    </div>
    <div class="legend-item">
      <span class="legend-dot" style="background:#22d3a5"></span>
      <span class="legend-label">Generado por intereses</span>
      <span class="legend-pct">${fmtPct(pctI)}</span>
    </div>
  `;
}

// ── LINE CHART ─────────────────────────────────
function buildLineChart({ labels, totalData, aportData, interesData }) {
  const ctx = document.getElementById('lineChart').getContext('2d');

  // Gradient fills
  const gradTotal = ctx.createLinearGradient(0, 0, 0, 280);
  gradTotal.addColorStop(0,   'rgba(108,99,255,0.35)');
  gradTotal.addColorStop(1,   'rgba(108,99,255,0.00)');

  const gradAport = ctx.createLinearGradient(0, 0, 0, 280);
  gradAport.addColorStop(0,   'rgba(34,211,165,0.20)');
  gradAport.addColorStop(1,   'rgba(34,211,165,0.00)');

  const datasets = [
    {
      label:           'Capital total',
      data:            totalData,
      borderColor:     '#6c63ff',
      backgroundColor: gradTotal,
      borderWidth:     2.5,
      pointRadius:     0,
      pointHoverRadius: 6,
      pointHoverBackgroundColor: '#6c63ff',
      fill:            true,
      tension:         0.4,
    },
    {
      label:           'Lo que has aportado',
      data:            aportData,
      borderColor:     '#22d3a5',
      backgroundColor: gradAport,
      borderWidth:     2,
      borderDash:      [5, 4],
      pointRadius:     0,
      pointHoverRadius: 5,
      pointHoverBackgroundColor: '#22d3a5',
      fill:            true,
      tension:         0.4,
    },
  ];

  const options = {
    responsive:          true,
    maintainAspectRatio: false,
    animation: { duration: 700, easing: 'easeOutQuart' },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display:  true,
        position: 'top',
        align:    'start',
        labels: {
          boxWidth:     10,
          boxHeight:    10,
          borderRadius: 5,
          usePointStyle: true,
          pointStyle:   'circle',
          padding:      20,
          color:        '#8892a4',
          font:         { size: 12, weight: '500' },
        },
      },
      tooltip: {
        backgroundColor: '#1a1e2a',
        borderColor:     'rgba(255,255,255,0.1)',
        borderWidth:     1,
        padding:         14,
        titleFont:       { weight: '700', size: 13 },
        bodyColor:       '#f0f2f8',
        callbacks: {
          title: (items) => `Edad: ${items[0].label} años`,
          label: (item)  => ` ${item.dataset.label}: ${fmt(item.parsed.y)}`,
        },
      },
    },
    scales: {
      x: {
        grid:   { color: 'rgba(255,255,255,0.04)' },
        border: { color: 'rgba(255,255,255,0.06)' },
        ticks:  {
          color:    '#4a5568',
          maxTicksLimit: 10,
          callback: (_, i, ticks) => {
            if (i === 0 || i === ticks.length - 1 || i % Math.ceil(ticks.length / 8) === 0)
              return labels[i];
            return '';
          },
        },
      },
      y: {
        grid:   { color: 'rgba(255,255,255,0.04)' },
        border: { color: 'rgba(255,255,255,0.06)', dash: [4, 4] },
        ticks:  {
          color: '#4a5568',
          callback: (v) => {
            if (v >= 1_000_000) return (v / 1_000_000).toFixed(1) + 'M€';
            if (v >= 1_000)     return (v / 1_000).toFixed(0)     + 'k€';
            return v + '€';
          },
        },
      },
    },
  };

  if (lineChart) {
    lineChart.data.labels              = labels;
    lineChart.data.datasets[0].data   = totalData;
    lineChart.data.datasets[1].data   = aportData;
    lineChart.data.datasets[0].backgroundColor = gradTotal;
    lineChart.data.datasets[1].backgroundColor = gradAport;
    lineChart.update('active');
  } else {
    lineChart = new Chart(ctx, { type: 'line', data: { labels, datasets }, options });
  }
}

// ── Main render ────────────────────────────────
function render() {
  const capital    = Math.max(0, parseFloat(document.getElementById('capital').value)    || 0);
  const edad       = Math.min(64, Math.max(18, parseInt(document.getElementById('edad').value)   || 18));
  const interes    = Math.max(0.01, parseFloat(document.getElementById('interes').value) || 0.01);
  const aportacion = Math.max(0, parseFloat(document.getElementById('aportacion').value) || 0);

  const result = calculate(capital, edad, interes, aportacion);

  updateSummary({ ...result, edad });
  buildPieChart(result.totalAportado, result.totalIntereses);
  buildLineChart(result);
}

// ── Event listeners ────────────────────────────
['capital', 'edad', 'interes', 'aportacion'].forEach((id) => {
  document.getElementById(id).addEventListener('input', render);
});

// ── Initial render ─────────────────────────────
render();
