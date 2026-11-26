/**
 * AgriSmart Reports & Analytics Controller
 * Calculates macro-metrics directly from SQLite and renders high-density Chart.js visual reports
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAuthSession();
  if (!user) return;

  const printDateEl = document.getElementById('report-print-date');
  if (printDateEl) {
    printDateEl.textContent = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  loadReports();
});

async function loadReports() {
  const res = await fetchAPI('/api/dashboard/stats');
  if (!res.success) {
    showToast(res.message || 'Failed to load report data.', 'error');
    return;
  }

  const { stats, charts, farmsList } = res;

  // 1. Fill Summary Cards
  document.getElementById('rep-total-farms').textContent = stats.totalFarms;
  document.getElementById('rep-total-area').textContent = `${Number(stats.totalArea).toFixed(1)} Acres total`;
  document.getElementById('rep-total-crops').textContent = stats.totalCrops;
  
  const completionRate = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;
  document.getElementById('rep-task-rate').textContent = `${completionRate}%`;
  document.getElementById('rep-task-counts').textContent = `${stats.completedTasks} / ${stats.totalTasks} Done`;
  
  document.getElementById('rep-total-expenses').textContent = formatINR(stats.totalExpenses);
  document.getElementById('rep-monthly-expenses').textContent = `Monthly: ${formatINR(stats.monthlyExpenses)}`;

  // 2. Render Charts
  renderCropDistributionChart(charts.cropDistribution);
  renderFarmExpenseChart(charts.farmExpenses);
  renderMonthlyTrendChart(charts.monthlyExpenseTrend);
  renderCategoryCostChart(charts.categoryExpenses);

  // 3. Render Farms Table
  renderFarmsTable(farmsList);
}

function renderCropDistributionChart(crops) {
  const ctx = document.getElementById('repCropChart');
  if (!ctx || !crops || crops.length === 0) return;

  new Chart(ctx, {
    type: 'pie',
    data: {
      labels: crops.map(c => c.crop_name),
      datasets: [{
        data: crops.map(c => c.area),
        backgroundColor: ['#166534', '#22C55E', '#86EFAC', '#EAB308', '#F97316', '#0284C7', '#8B5CF6'],
        borderWidth: 2,
        borderColor: '#FFFFFF'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 12, font: { family: "'Inter', sans-serif" } } }
      }
    }
  });
}

function renderFarmExpenseChart(farmExpenses) {
  const ctx = document.getElementById('repFarmExpenseChart');
  if (!ctx || !farmExpenses || farmExpenses.length === 0) return;

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: farmExpenses.map(f => f.farm_name),
      datasets: [{
        label: 'Expenses (₹)',
        data: farmExpenses.map(f => f.total),
        backgroundColor: '#166534',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { callback: v => '₹' + v.toLocaleString('en-IN') }
        }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });
}

function renderMonthlyTrendChart(trend) {
  const ctx = document.getElementById('repMonthlyTrendChart');
  if (!ctx || !trend || trend.length === 0) return;

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: trend.map(t => t.month),
      datasets: [{
        label: 'Monthly Spend (₹)',
        data: trend.map(t => t.total),
        borderColor: '#22C55E',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.3,
        fill: true,
        pointBackgroundColor: '#166534',
        pointRadius: 5
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { callback: v => '₹' + v.toLocaleString('en-IN') }
        }
      }
    }
  });
}

function renderCategoryCostChart(categories) {
  const ctx = document.getElementById('repCategoryCostChart');
  if (!ctx || !categories || categories.length === 0) return;

  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: categories.map(c => c.category),
      datasets: [{
        data: categories.map(c => c.total),
        backgroundColor: ['#166534', '#22C55E', '#0284C7', '#EAB308', '#F97316', '#DC2626', '#8B5CF6'],
        borderWidth: 2,
        borderColor: '#FFFFFF'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { boxWidth: 12, font: { family: "'Inter', sans-serif", size: 11 } } }
      },
      cutout: '55%'
    }
  });
}

function renderFarmsTable(farms) {
  const tbody = document.getElementById('rep-farms-tbody');
  if (!tbody) return;

  if (!farms || farms.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#94A3B8;">No farm data available.</td></tr>';
    return;
  }

  tbody.innerHTML = farms.map(f => `
    <tr>
      <td><strong>${f.farm_name}</strong></td>
      <td>${f.location}</td>
      <td><strong>${f.area} Acres</strong></td>
      <td><span class="badge" style="background:#F0FDF4; color:#166534;">${f.soil_type || 'Loam'}</span></td>
      <td>${f.irrigation_type || 'Drip'}</td>
      <td><strong>${f.crop_count} Crops active</strong></td>
    </tr>
  `).join('');
}

