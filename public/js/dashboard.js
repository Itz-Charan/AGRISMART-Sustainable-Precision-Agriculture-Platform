/**
 * AgriSmart Dashboard Controller
 * Fetches real-time metrics, instantiates Chart.js visualizations, and manages dashboard tables
 */

let cropChartInstance = null;
let expenseChartInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAuthSession();
  if (!user) return;

  loadDashboardStats();
  loadWeatherWidget();
});

async function loadDashboardStats() {
  const res = await fetchAPI('/api/dashboard/stats');
  if (!res.success) {
    showToast(res.message || 'Failed to load dashboard statistics.', 'error');
    return;
  }

  const { stats, charts, upcomingIrrigation, topTasks } = res;

  // 1. Update 4 Summary Cards
  document.getElementById('stat-total-farms').textContent = stats.totalFarms;
  document.getElementById('stat-total-acres').textContent = `${Number(stats.totalArea).toFixed(1)} Acres total`;
  
  document.getElementById('stat-total-crops').textContent = stats.totalCrops;
  
  document.getElementById('stat-pending-tasks').textContent = stats.pendingTasks;
  document.getElementById('stat-tasks-detail').textContent = `${stats.completedTasks} completed`;
  
  document.getElementById('stat-monthly-expenses').textContent = formatINR(stats.monthlyExpenses);
  document.getElementById('stat-lifetime-expenses').textContent = `Lifetime: ${formatINR(stats.totalExpenses)}`;

  // 2. Render Charts
  renderCropDistributionChart(charts.cropDistribution);
  renderMonthlyExpenseChart(charts.monthlyExpenseTrend);

  // 3. Render Upcoming Irrigation Table
  renderUpcomingIrrigation(upcomingIrrigation);

  // 4. Render Pending Tasks Table
  renderPendingTasks(topTasks);
}

function renderCropDistributionChart(cropData) {
  const ctx = document.getElementById('cropDistributionChart');
  if (!ctx) return;

  if (cropChartInstance) {
    cropChartInstance.destroy();
  }

  if (!cropData || cropData.length === 0) {
    ctx.parentElement.innerHTML = '<div style="text-align:center; padding:60px 20px; color:#94A3B8;"><i class="fa-solid fa-seedling" style="font-size:2rem; margin-bottom:10px;"></i><p>No crops added yet. <a href="/crops.html" style="color:var(--primary); font-weight:600;">Add your first crop</a></p></div>';
    return;
  }

  const labels = cropData.map(c => c.crop_name);
  const data = cropData.map(c => c.area);
  const backgroundColors = [
    '#166534', '#22C55E', '#86EFAC', '#EAB308', '#F97316', '#0284C7', '#8B5CF6'
  ];

  cropChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        label: 'Acreage (Acres)',
        data: data,
        backgroundColor: backgroundColors.slice(0, data.length),
        borderWidth: 2,
        borderColor: '#FFFFFF'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 12,
            font: { family: "'Inter', sans-serif", size: 12 }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return ` ${context.label}: ${context.raw} Acres`;
            }
          }
        }
      },
      cutout: '65%'
    }
  });
}

function renderMonthlyExpenseChart(expenseTrend) {
  const ctx = document.getElementById('monthlyExpenseChart');
  if (!ctx) return;

  if (expenseChartInstance) {
    expenseChartInstance.destroy();
  }

  if (!expenseTrend || expenseTrend.length === 0) {
    ctx.parentElement.innerHTML = '<div style="text-align:center; padding:60px 20px; color:#94A3B8;"><i class="fa-solid fa-receipt" style="font-size:2rem; margin-bottom:10px;"></i><p>No expenses logged yet. <a href="/expenses.html" style="color:var(--primary); font-weight:600;">Record an expense</a></p></div>';
    return;
  }

  const labels = expenseTrend.map(e => e.month);
  const data = expenseTrend.map(e => e.total);

  expenseChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Total Expenses (₹)',
        data: data,
        backgroundColor: '#166534',
        borderRadius: 6,
        hoverBackgroundColor: '#22C55E'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return '₹' + value.toLocaleString('en-IN');
            },
            font: { family: "'Inter', sans-serif" }
          },
          grid: { color: '#F1F5F9' }
        },
        x: {
          grid: { display: false },
          font: { family: "'Inter', sans-serif" }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(context) {
              return ` Expenses: ₹${context.raw.toLocaleString('en-IN')}`;
            }
          }
        }
      }
    }
  });
}

function renderUpcomingIrrigation(schedules) {
  const tbody = document.getElementById('upcoming-irrigation-tbody');
  if (!tbody) return;

  if (!schedules || schedules.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:24px; color:#94A3B8;">No pending irrigation schedules found.</td></tr>';
    return;
  }

  tbody.innerHTML = schedules.map(s => `
    <tr>
      <td>
        <strong>${formatDate(s.irrigation_date)}</strong>
        <div style="font-size:0.75rem; color:#64748B;">Time: ${s.irrigation_time || 'Morning'}</div>
      </td>
      <td>
        <strong>${s.farm_name}</strong>
        <div style="font-size:0.75rem; color:#64748B;">Crop: ${s.crop_name || 'All plots'}</div>
      </td>
      <td><strong>${s.water_quantity || 0} L</strong></td>
      <td><span class="badge badge-scheduled">${s.method}</span></td>
      <td>
        <button class="btn btn-primary btn-sm" onclick="markIrrigationComplete(${s.id})">
          <i class="fa-solid fa-check"></i> Done
        </button>
      </td>
    </tr>
  `).join('');
}

async function markIrrigationComplete(scheduleId) {
  const res = await fetchAPI(`/api/irrigation/${scheduleId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'Completed' })
  });

  if (res.success) {
    showToast('Irrigation marked as completed!', 'success');
    loadDashboardStats();
  } else {
    showToast(res.message || 'Failed to update schedule.', 'error');
  }
}

function renderPendingTasks(tasks) {
  const tbody = document.getElementById('pending-tasks-tbody');
  if (!tbody) return;

  if (!tasks || tasks.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:24px; color:#94A3B8;">All field tasks are up to date! 🎉</td></tr>';
    return;
  }

  tbody.innerHTML = tasks.map(t => {
    const priorityClass = t.priority === 'High' ? 'badge-high' : t.priority === 'Medium' ? 'badge-medium' : 'badge-low';
    const statusClass = t.status === 'In Progress' ? 'badge-in-progress' : 'badge-pending';

    return `
      <tr>
        <td>
          <strong>${t.title}</strong>
          ${t.description ? `<div style="font-size:0.75rem; color:#64748B;">${t.description}</div>` : ''}
        </td>
        <td>${t.farm_name || 'General Farm'} ${t.crop_name ? `• ${t.crop_name}` : ''}</td>
        <td><strong>${formatDate(t.due_date)}</strong></td>
        <td><span class="badge ${priorityClass}">${t.priority}</span></td>
        <td><span class="badge ${statusClass}">${t.status}</span></td>
        <td>
          <button class="btn btn-outline btn-sm" onclick="markTaskDone(${t.id})">
            <i class="fa-solid fa-check"></i> Complete
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

async function markTaskDone(taskId) {
  const res = await fetchAPI(`/api/tasks/${taskId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: 'Completed' })
  });

  if (res.success) {
    showToast('Task marked as completed!', 'success');
    loadDashboardStats();
  } else {
    showToast(res.message || 'Failed to complete task.', 'error');
  }
}

async function loadWeatherWidget() {
  const res = await fetchAPI('/api/weather');
  if (!res.success) return;

  const { weather } = res;
  const tempEl = document.getElementById('weather-temp');
  const condEl = document.getElementById('weather-cond');
  const humEl = document.getElementById('weather-humidity');
  const rainEl = document.getElementById('weather-rain');
  const topbarWeather = document.getElementById('topbar-weather');

  if (tempEl) tempEl.textContent = `${weather.current.temperature}°C`;
  if (condEl) condEl.textContent = weather.current.condition;
  if (humEl) humEl.textContent = `${weather.current.humidity}%`;
  if (rainEl) rainEl.textContent = `${weather.current.rainfall} mm`;

  if (topbarWeather) {
    topbarWeather.innerHTML = `
      <i class="fa-solid ${weather.current.icon}"></i>
      <span>${weather.current.temperature}°C • ${weather.current.condition}</span>
    `;
  }

  const tipsContainer = document.getElementById('agro-tips-list');
  if (tipsContainer && weather.farming_tips) {
    tipsContainer.innerHTML = weather.farming_tips.map(tip => `
      <div style="font-size:0.82rem; padding:10px 12px; border-radius:6px; background:${tip.type === 'warning' ? '#FEF3C7' : '#F0FDF4'}; border-left:3px solid ${tip.type === 'warning' ? '#F59E0B' : '#16A34A'}; color:#1E293B;">
        <strong>${tip.category}:</strong> ${tip.tip}
      </div>
    `).join('');
  }
}

