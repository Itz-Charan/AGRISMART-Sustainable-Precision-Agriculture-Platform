/**
 * AgriSmart Irrigation Controller
 * Handles watering schedules, dynamic crop cascading dropdown, and completion status
 */

let allSchedules = [];
let userFarms = [];
let allCrops = [];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAuthSession();
  if (!user) return;

  // Set default date to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateInput = document.getElementById('irrigation_date');
  if (dateInput) {
    dateInput.value = tomorrow.toISOString().split('T')[0];
  }

  await loadFarmsAndCrops();
  loadIrrigationSchedules();

  document.getElementById('irrigation-form').addEventListener('submit', handleIrrigationSubmit);
});

async function loadFarmsAndCrops() {
  const [farmsRes, cropsRes] = await Promise.all([
    fetchAPI('/api/farms'),
    fetchAPI('/api/crops')
  ]);

  if (farmsRes.success && farmsRes.farms) {
    userFarms = farmsRes.farms;
    const modalSelect = document.getElementById('irr_farm_id');
    const filterSelect = document.getElementById('irrigation-farm-filter');

    modalSelect.innerHTML = '<option value="">Select Farm Plot</option>' +
      userFarms.map(f => `<option value="${f.id}">${f.farm_name}</option>`).join('');

    filterSelect.innerHTML = '<option value="">All Farms</option>' +
      userFarms.map(f => `<option value="${f.id}">${f.farm_name}</option>`).join('');
  }

  if (cropsRes.success && cropsRes.crops) {
    allCrops = cropsRes.crops;
  }
}

function populateCropsForFarm(farmId) {
  const cropSelect = document.getElementById('irr_crop_id');
  if (!farmId) {
    cropSelect.innerHTML = '<option value="">All Crops / General Plot</option>';
    return;
  }

  const filteredCrops = allCrops.filter(c => c.farm_id == farmId);
  cropSelect.innerHTML = '<option value="">All Crops / General Plot</option>' +
    filteredCrops.map(c => `<option value="${c.id}">${c.crop_name} (${c.cultivated_area} Acres)</option>`).join('');
}

async function loadIrrigationSchedules() {
  const status = document.getElementById('irrigation-status-filter').value;
  const farmId = document.getElementById('irrigation-farm-filter').value;

  let params = new URLSearchParams();
  if (status) params.append('status', status);
  if (farmId) params.append('farm_id', farmId);

  const res = await fetchAPI(`/api/irrigation?${params.toString()}`);
  if (!res.success) {
    showToast(res.message || 'Failed to load schedules.', 'error');
    return;
  }

  allSchedules = res.schedules || [];
  renderIrrigationTable(allSchedules);
}

function renderIrrigationTable(schedules) {
  const tbody = document.getElementById('irrigation-tbody');
  const countBadge = document.getElementById('irrigation-count-badge');
  if (countBadge) countBadge.textContent = `${schedules.length} schedule${schedules.length === 1 ? '' : 's'}`;

  if (!schedules || schedules.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:40px 20px; color:#94A3B8;">
          <i class="fa-solid fa-faucet-drip" style="font-size:2rem; margin-bottom:10px; display:block;"></i>
          No irrigation records found for selected filter.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = schedules.map(s => {
    const isCompleted = s.status === 'Completed';
    const statusBadge = isCompleted
      ? '<span class="badge badge-completed"><i class="fa-solid fa-check"></i> Completed</span>'
      : '<span class="badge badge-scheduled"><i class="fa-solid fa-clock"></i> Scheduled</span>';

    return `
      <tr>
        <td>
          <strong>${formatDate(s.irrigation_date)}</strong>
          <div style="font-size:0.75rem; color:#64748B;">Time: ${s.irrigation_time || '06:00'}</div>
        </td>
        <td>
          <strong>${s.farm_name}</strong>
          <div style="font-size:0.75rem; color:#64748B;">Crop: ${s.crop_name || 'Entire Plot'}</div>
        </td>
        <td><strong>${s.water_quantity ? `${s.water_quantity} Litres` : 'As needed'}</strong></td>
        <td><span class="badge" style="background:#F0FDF4; color:#166534;">${s.method}</span></td>
        <td>${statusBadge}</td>
        <td><span style="font-size:0.85rem; color:#475569;">${s.notes || '—'}</span></td>
        <td>
          <div style="display:flex; gap:6px;">
            ${!isCompleted ? `
              <button class="btn btn-primary btn-sm" onclick="toggleIrrigationStatus(${s.id}, 'Completed')" title="Mark as Done">
                <i class="fa-solid fa-check"></i>
              </button>
            ` : `
              <button class="btn btn-outline btn-sm" onclick="toggleIrrigationStatus(${s.id}, 'Scheduled')" title="Re-schedule">
                <i class="fa-solid fa-rotate-left"></i>
              </button>
            `}
            <button class="btn-icon" onclick="openIrrigationModal(${s.id})" title="Edit">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button class="btn-icon danger" onclick="deleteIrrigation(${s.id})" title="Delete">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openIrrigationModal(scheduleId = null) {
  if (userFarms.length === 0) {
    alert('Please add a Farm Plot before scheduling irrigation.');
    window.location.href = '/farms.html';
    return;
  }

  const modal = document.getElementById('irrigation-modal');
  const modalTitle = document.getElementById('irrigation-modal-title');
  const form = document.getElementById('irrigation-form');
  form.reset();
  document.getElementById('irrigation-id').value = '';

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById('irrigation_date').value = tomorrow.toISOString().split('T')[0];

  if (scheduleId) {
    const s = allSchedules.find(item => item.id === scheduleId);
    if (s) {
      modalTitle.innerHTML = `<i class="fa-solid fa-pen-to-square text-blue-600"></i> Edit Irrigation Schedule`;
      document.getElementById('irrigation-id').value = s.id;
      document.getElementById('irr_farm_id').value = s.farm_id;
      populateCropsForFarm(s.farm_id);
      document.getElementById('irr_crop_id').value = s.crop_id || '';
      document.getElementById('irrigation_date').value = s.irrigation_date;
      document.getElementById('irrigation_time').value = s.irrigation_time || '06:00';
      document.getElementById('water_quantity').value = s.water_quantity || '';
      document.getElementById('irr_method').value = s.method || 'Drip Irrigation';
      document.getElementById('irr_status').value = s.status || 'Scheduled';
      document.getElementById('irr_notes').value = s.notes || '';
    }
  } else {
    modalTitle.innerHTML = `<i class="fa-solid fa-faucet-drip text-blue-600"></i> Schedule Irrigation`;
  }

  modal.classList.add('active');
}

function closeIrrigationModal() {
  document.getElementById('irrigation-modal').classList.remove('active');
}

async function handleIrrigationSubmit(e) {
  e.preventDefault();
  const scheduleId = document.getElementById('irrigation-id').value;
  const farm_id = document.getElementById('irr_farm_id').value;
  const crop_id = document.getElementById('irr_crop_id').value;
  const irrigation_date = document.getElementById('irrigation_date').value;
  const irrigation_time = document.getElementById('irrigation_time').value;
  const water_quantity = document.getElementById('water_quantity').value;
  const method = document.getElementById('irr_method').value;
  const status = document.getElementById('irr_status').value;
  const notes = document.getElementById('irr_notes').value.trim();
  const submitBtn = document.getElementById('irrigation-submit-btn');

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const payload = { farm_id, crop_id, irrigation_date, irrigation_time, water_quantity, method, status, notes };
  const url = scheduleId ? `/api/irrigation/${scheduleId}` : '/api/irrigation';
  const apiMethod = scheduleId ? 'PUT' : 'POST';

  const res = await fetchAPI(url, {
    method: apiMethod,
    body: JSON.stringify(payload)
  });

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Schedule';

  if (res.success) {
    showToast(scheduleId ? 'Schedule updated!' : 'Irrigation scheduled successfully!', 'success');
    closeIrrigationModal();
    loadIrrigationSchedules();
  } else {
    showToast(res.message || 'Operation failed.', 'error');
  }
}

async function toggleIrrigationStatus(scheduleId, newStatus) {
  const res = await fetchAPI(`/api/irrigation/${scheduleId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: newStatus })
  });

  if (res.success) {
    showToast(`Irrigation marked as ${newStatus.toLowerCase()}!`, 'success');
    loadIrrigationSchedules();
  } else {
    showToast(res.message || 'Status update failed.', 'error');
  }
}

async function deleteIrrigation(scheduleId) {
  if (!confirm('Are you sure you want to delete this irrigation schedule?')) return;

  const res = await fetchAPI(`/api/irrigation/${scheduleId}`, { method: 'DELETE' });
  if (res.success) {
    showToast('Irrigation schedule deleted.', 'success');
    loadIrrigationSchedules();
  } else {
    showToast(res.message || 'Failed to delete schedule.', 'error');
  }
}

