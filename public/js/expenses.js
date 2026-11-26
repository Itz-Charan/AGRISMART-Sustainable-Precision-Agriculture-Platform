/**
 * AgriSmart Expense Controller
 * Indian Rupee (₹) financial tracking, category distribution chart, and expense logs
 */

let allExpenses = [];
let userFarms = [];
let categoryChartInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAuthSession();
  if (!user) return;

  const dateInput = document.getElementById('exp_date');
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }

  await loadFarmsDropdown();
  loadExpenses();

  document.getElementById('expense-form').addEventListener('submit', handleExpenseSubmit);
});

async function loadFarmsDropdown() {
  const res = await fetchAPI('/api/farms');
  if (res.success && res.farms) {
    userFarms = res.farms;
    const modalSelect = document.getElementById('exp_farm_id');
    const filterSelect = document.getElementById('exp-farm-filter');

    modalSelect.innerHTML = '<option value="">General (All Farms)</option>' +
      userFarms.map(f => `<option value="${f.id}">${f.farm_name}</option>`).join('');

    filterSelect.innerHTML = '<option value="">All Farms</option>' +
      userFarms.map(f => `<option value="${f.id}">${f.farm_name}</option>`).join('');
  }
}

async function loadExpenses() {
  const category = document.getElementById('exp-category-filter').value;
  const farmId = document.getElementById('exp-farm-filter').value;
  const search = document.getElementById('exp-search').value.trim();

  let params = new URLSearchParams();
  if (category) params.append('category', category);
  if (farmId) params.append('farm_id', farmId);
  if (search) params.append('search', search);

  const res = await fetchAPI(`/api/expenses?${params.toString()}`);
  if (!res.success) {
    showToast(res.message || 'Failed to load expenses.', 'error');
    return;
  }

  allExpenses = res.expenses || [];
  
  // Update metric counters
  document.getElementById('exp-total-amount').textContent = formatINR(res.totalAmount);
  document.getElementById('exp-total-count').textContent = `${allExpenses.length} transactions logged`;

  // Calculate monthly total and top category
  calculateTopCategoryAndMonthly(allExpenses, res.categoryTotals);

  // Render Table
  renderExpensesTable(allExpenses);

  // Render Category Chart
  renderCategoryChart(res.categoryTotals);
}

function calculateTopCategoryAndMonthly(expenses, categoryTotals) {
  const topCatEl = document.getElementById('exp-top-category');
  const topCatAmountEl = document.getElementById('exp-top-cat-amount');
  const monthlyAmountEl = document.getElementById('exp-monthly-amount');

  if (categoryTotals && categoryTotals.length > 0) {
    const top = categoryTotals[0];
    topCatEl.textContent = top.category;
    topCatAmountEl.textContent = formatINR(top.total);
  } else {
    topCatEl.textContent = 'None';
    topCatAmountEl.textContent = '₹0';
  }

  const currentMonthStr = new Date().toISOString().substring(0, 7);
  const monthlyTotal = expenses
    .filter(e => e.expense_date && e.expense_date.startsWith(currentMonthStr))
    .reduce((sum, e) => sum + Number(e.amount), 0);

  monthlyAmountEl.textContent = formatINR(monthlyTotal);
}

function renderCategoryChart(categoryTotals) {
  const ctx = document.getElementById('expenseCategoryChart');
  if (!ctx) return;

  if (categoryChartInstance) {
    categoryChartInstance.destroy();
  }

  if (!categoryTotals || categoryTotals.length === 0) {
    ctx.parentElement.innerHTML = '<div style="text-align:center; padding:60px 20px; color:#94A3B8;"><i class="fa-solid fa-receipt" style="font-size:2rem; margin-bottom:10px;"></i><p>No category expenses to display.</p></div>';
    return;
  }

  const labels = categoryTotals.map(c => c.category);
  const data = categoryTotals.map(c => c.total);
  const palette = ['#166534', '#22C55E', '#0284C7', '#EAB308', '#F97316', '#DC2626', '#8B5CF6', '#64748B'];

  categoryChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: palette.slice(0, data.length),
        borderWidth: 2,
        borderColor: '#FFFFFF'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { boxWidth: 12, font: { family: "'Inter', sans-serif", size: 11 } }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return ` ${context.label}: ₹${context.raw.toLocaleString('en-IN')}`;
            }
          }
        }
      },
      cutout: '60%'
    }
  });
}

function renderExpensesTable(expenses) {
  const tbody = document.getElementById('expenses-tbody');
  const countBadge = document.getElementById('exp-count-badge');
  if (countBadge) countBadge.textContent = `${expenses.length} entry${expenses.length === 1 ? '' : 'ies'}`;

  if (!expenses || expenses.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center; padding:40px 20px; color:#94A3B8;">
          <i class="fa-solid fa-indian-rupee-sign" style="font-size:2rem; margin-bottom:10px; display:block;"></i>
          No expense transactions recorded matching this filter.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = expenses.map(e => `
    <tr>
      <td>
        <strong>${e.title}</strong>
        ${e.description ? `<div style="font-size:0.75rem; color:#64748B;">${e.description}</div>` : ''}
      </td>
      <td>
        <span class="badge" style="background:#F1F5F9; color:#334155;">
          ${e.category}
        </span>
      </td>
      <td><strong>${e.farm_name || 'General Farm'}</strong></td>
      <td>${formatDate(e.expense_date)}</td>
      <td><strong style="color:var(--primary); font-size:1.05rem;">${formatINR(e.amount)}</strong></td>
      <td>
        <div style="display:flex; gap:6px;">
          <button class="btn-icon" onclick="openExpenseModal(${e.id})" title="Edit">
            <i class="fa-solid fa-pen-to-square"></i>
          </button>
          <button class="btn-icon danger" onclick="deleteExpense(${e.id})" title="Delete">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

let expDebounce = null;
function handleExpenseFilter() {
  clearTimeout(expDebounce);
  expDebounce = setTimeout(() => {
    loadExpenses();
  }, 250);
}

function openExpenseModal(expenseId = null) {
  const modal = document.getElementById('expense-modal');
  const modalTitle = document.getElementById('expense-modal-title');
  const form = document.getElementById('expense-form');
  form.reset();
  document.getElementById('expense-id').value = '';
  document.getElementById('exp_date').value = new Date().toISOString().split('T')[0];

  if (expenseId) {
    const e = allExpenses.find(item => item.id === expenseId);
    if (e) {
      modalTitle.innerHTML = `<i class="fa-solid fa-pen-to-square text-green-700"></i> Edit Expense Record`;
      document.getElementById('expense-id').value = e.id;
      document.getElementById('exp_title').value = e.title;
      document.getElementById('exp_farm_id').value = e.farm_id || '';
      document.getElementById('exp_category').value = e.category;
      document.getElementById('exp_amount').value = e.amount;
      document.getElementById('exp_date').value = e.expense_date;
      document.getElementById('exp_desc').value = e.description || '';
    }
  } else {
    modalTitle.innerHTML = `<i class="fa-solid fa-receipt text-green-700"></i> Log Agricultural Expense`;
  }

  modal.classList.add('active');
}

function closeExpenseModal() {
  document.getElementById('expense-modal').classList.remove('active');
}

async function handleExpenseSubmit(e) {
  e.preventDefault();
  const expenseId = document.getElementById('expense-id').value;
  const title = document.getElementById('exp_title').value.trim();
  const farm_id = document.getElementById('exp_farm_id').value;
  const category = document.getElementById('exp_category').value;
  const amount = document.getElementById('exp_amount').value;
  const expense_date = document.getElementById('exp_date').value;
  const description = document.getElementById('exp_desc').value.trim();
  const submitBtn = document.getElementById('expense-submit-btn');

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const payload = { title, farm_id, category, amount, expense_date, description };
  const url = expenseId ? `/api/expenses/${expenseId}` : '/api/expenses';
  const method = expenseId ? 'PUT' : 'POST';

  const res = await fetchAPI(url, {
    method: method,
    body: JSON.stringify(payload)
  });

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Expense';

  if (res.success) {
    showToast(expenseId ? 'Expense updated!' : 'Expense recorded successfully!', 'success');
    closeExpenseModal();
    loadExpenses();
  } else {
    showToast(res.message || 'Operation failed.', 'error');
  }
}

async function deleteExpense(expenseId) {
  if (!confirm('Are you sure you want to remove this expense record?')) return;

  const res = await fetchAPI(`/api/expenses/${expenseId}`, { method: 'DELETE' });
  if (res.success) {
    showToast('Expense record removed.', 'success');
    loadExpenses();
  } else {
    showToast(res.message || 'Failed to delete expense.', 'error');
  }
}

