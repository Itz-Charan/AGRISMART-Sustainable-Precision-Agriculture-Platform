/**
 * AgriSmart Fertilizers Controller
 * Manages fertilizer applications, chemical vs organic classification, and field dosage history
 */

let allFertilizers = [];
let userFarms = [];
let allCrops = [];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAuthSession();
  if (!user) return;

  const dateInput = document.getElementById('application_date');
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }

  await loadFarmsAndCrops();
  loadFertilizers();

  document.getElementById('fert-form').addEventListener('submit', handleFertilizerSubmit);
});

async function loadFarmsAndCrops() {
  const [farmsRes, cropsRes] = await Promise.all([
    fetchAPI('/api/farms'),
    fetchAPI('/api/crops')
  ]);

  if (farmsRes.success && farmsRes.farms) {
    userFarms = farmsRes.farms;
    const modalSelect = document.getElementById('fert_farm_id');
    modalSelect.innerHTML = '<option value="">Select Farm Plot</option>' +
      userFarms.map(f => `<option value="${f.id}">${f.farm_name}</option>`).join('');
  }

  if (cropsRes.success && cropsRes.crops) {
    allCrops = cropsRes.crops;
  }
}

function populateFertCrops(farmId) {
  const cropSelect = document.getElementById('fert_crop_id');
  if (!farmId) {
    cropSelect.innerHTML = '<option value="">Entire Farm</option>';
    return;
  }

  const filtered = allCrops.filter(c => c.farm_id == farmId);
  cropSelect.innerHTML = '<option value="">Entire Farm</option>' +
    filtered.map(c => `<option value="${c.id}">${c.crop_name}</option>`).join('');
}

async function loadFertilizers() {
  const type = document.getElementById('fert-type-filter').value;
  const search = document.getElementById('fert-search').value.trim();

  let params = new URLSearchParams();
  if (type) params.append('fertilizer_type', type);
  if (search) params.append('search', search);

  const res = await fetchAPI(`/api/fertilizers?${params.toString()}`);
  if (!res.success) {
    showToast(res.message || 'Failed to load fertilizer records.', 'error');
    return;
  }

  allFertilizers = res.fertilizers || [];
  renderFertilizersTable(allFertilizers);
}

function renderFertilizersTable(records) {
  const tbody = document.getElementById('fertilizer-tbody');
  const countBadge = document.getElementById('fert-count-badge');
  if (countBadge) countBadge.textContent = `${records.length} application${records.length === 1 ? '' : 's'}`;

  if (!records || records.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; padding:40px 20px; color:#94A3B8;">
          <i class="fa-solid fa-flask-vial" style="font-size:2rem; margin-bottom:10px; display:block;"></i>
          No fertilizer application logs found.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = records.map(r => {
    let typeClass = 'background:#DCFCE7; color:#15803D;'; // Organic
    if (r.fertilizer_type === 'Chemical') typeClass = 'background:#FEF3C7; color:#B45309;';
    if (r.fertilizer_type === 'Biofertilizer') typeClass = 'background:#E0F2FE; color:#0369A1;';

    return `
      <tr>
        <td><strong>${r.fertilizer_name}</strong></td>
        <td><span class="badge" style="${typeClass}">${r.fertilizer_type}</span></td>
        <td>
          <strong>${r.farm_name}</strong>
          <div style="font-size:0.75rem; color:#64748B;">Crop: ${r.crop_name || 'Entire plot'}</div>
        </td>
        <td><strong>${r.quantity} kg/L</strong></td>
        <td><strong>${formatDate(r.application_date)}</strong></td>
        <td><span class="badge" style="background:#F1F5F9; color:#475569;">${r.method}</span></td>
        <td><span style="font-size:0.85rem; color:#475569;">${r.notes || '—'}</span></td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="btn-icon" onclick="openFertilizerModal(${r.id})" title="Edit">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button class="btn-icon danger" onclick="deleteFertilizer(${r.id})" title="Delete">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

let fertDebounce = null;
function handleFertilizerFilter() {
  clearTimeout(fertDebounce);
  fertDebounce = setTimeout(() => {
    loadFertilizers();
  }, 250);
}

function openFertilizerModal(recordId = null) {
  if (userFarms.length === 0) {
    alert('Please register at least one Farm Plot first.');
    window.location.href = '/farms.html';
    return;
  }

  const modal = document.getElementById('fert-modal');
  const modalTitle = document.getElementById('fert-modal-title');
  const form = document.getElementById('fert-form');
  form.reset();
  document.getElementById('fert-id').value = '';
  document.getElementById('application_date').value = new Date().toISOString().split('T')[0];

  if (recordId) {
    const r = allFertilizers.find(item => item.id === recordId);
    if (r) {
      modalTitle.innerHTML = `<i class="fa-solid fa-pen-to-square text-green-700"></i> Edit Fertilizer Log`;
      document.getElementById('fert-id').value = r.id;
      document.getElementById('fert_farm_id').value = r.farm_id;
      populateFertCrops(r.farm_id);
      document.getElementById('fert_crop_id').value = r.crop_id || '';
      document.getElementById('fertilizer_name').value = r.fertilizer_name;
      document.getElementById('fertilizer_type').value = r.fertilizer_type || 'Organic';
      document.getElementById('fert_quantity').value = r.quantity;
      document.getElementById('application_date').value = r.application_date;
      document.getElementById('fert_method').value = r.method || 'Broadcasting';
      document.getElementById('fert_notes').value = r.notes || '';
    }
  } else {
    modalTitle.innerHTML = `<i class="fa-solid fa-flask-vial text-green-700"></i> Record Fertilizer Application`;
  }

  modal.classList.add('active');
}

function closeFertilizerModal() {
  document.getElementById('fert-modal').classList.remove('active');
}

async function handleFertilizerSubmit(e) {
  e.preventDefault();
  const recordId = document.getElementById('fert-id').value;
  const farm_id = document.getElementById('fert_farm_id').value;
  const crop_id = document.getElementById('fert_crop_id').value;
  const fertilizer_name = document.getElementById('fertilizer_name').value.trim();
  const fertilizer_type = document.getElementById('fertilizer_type').value;
  const quantity = document.getElementById('fert_quantity').value;
  const application_date = document.getElementById('application_date').value;
  const method = document.getElementById('fert_method').value;
  const notes = document.getElementById('fert_notes').value.trim();
  const submitBtn = document.getElementById('fert-submit-btn');

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const payload = { farm_id, crop_id, fertilizer_name, fertilizer_type, quantity, application_date, method, notes };
  const url = recordId ? `/api/fertilizers/${recordId}` : '/api/fertilizers';
  const apiMethod = recordId ? 'PUT' : 'POST';

  const res = await fetchAPI(url, {
    method: apiMethod,
    body: JSON.stringify(payload)
  });

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Record';

  if (res.success) {
    showToast(recordId ? 'Record updated!' : 'Fertilizer application logged!', 'success');
    closeFertilizerModal();
    loadFertilizers();
  } else {
    showToast(res.message || 'Operation failed.', 'error');
  }
}

async function deleteFertilizer(recordId) {
  if (!confirm('Are you sure you want to remove this fertilizer application record?')) return;

  const res = await fetchAPI(`/api/fertilizers/${recordId}`, { method: 'DELETE' });
  if (res.success) {
    showToast('Record deleted.', 'success');
    loadFertilizers();
  } else {
    showToast(res.message || 'Failed to delete record.', 'error');
  }
}

