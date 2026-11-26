/**
 * AgriSmart Crops Controller
 * Manages crop recording, filters by season/status, growth stages, and updates
 */

let allCrops = [];
let userFarms = [];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAuthSession();
  if (!user) return;

  // Set default sowing date to today
  const sowingInput = document.getElementById('sowing_date');
  if (sowingInput) {
    sowingInput.value = new Date().toISOString().split('T')[0];
  }

  await loadFarmsDropdown();
  loadCrops();

  document.getElementById('crop-form').addEventListener('submit', handleCropSubmit);
});

async function loadFarmsDropdown() {
  const res = await fetchAPI('/api/farms');
  if (res.success && res.farms) {
    userFarms = res.farms;

    // Populate modal farm select
    const modalSelect = document.getElementById('crop_farm_id');
    const filterSelect = document.getElementById('filter-farm');

    modalSelect.innerHTML = '<option value="">Select Farm Plot</option>' +
      userFarms.map(f => `<option value="${f.id}">${f.farm_name} (${f.area} Acres)</option>`).join('');

    filterSelect.innerHTML = '<option value="">All Farms</option>' +
      userFarms.map(f => `<option value="${f.id}">${f.farm_name}</option>`).join('');
  }
}

async function loadCrops() {
  const farmId = document.getElementById('filter-farm').value;
  const season = document.getElementById('filter-season').value;
  const status = document.getElementById('filter-status').value;
  const search = document.getElementById('crop-search').value.trim();

  let params = new URLSearchParams();
  if (farmId) params.append('farm_id', farmId);
  if (season) params.append('season', season);
  if (status) params.append('status', status);
  if (search) params.append('search', search);

  const res = await fetchAPI(`/api/crops?${params.toString()}`);
  if (!res.success) {
    showToast(res.message || 'Failed to load crops.', 'error');
    return;
  }

  allCrops = res.crops || [];
  renderCropsTable(allCrops);
}

function renderCropsTable(crops) {
  const tbody = document.getElementById('crops-tbody');
  const countLabel = document.getElementById('crop-count-label');
  if (countLabel) countLabel.textContent = `${crops.length} crop${crops.length === 1 ? '' : 's'}`;

  if (!crops || crops.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; padding:40px 20px; color:#94A3B8;">
          <i class="fa-solid fa-wheat-awn" style="font-size:2rem; margin-bottom:10px; display:block;"></i>
          No crop records match your criteria.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = crops.map(c => {
    let statusBadgeClass = 'badge-growing';
    if (c.status === 'Ready for Harvest') statusBadgeClass = 'badge-ready';
    if (c.status === 'Harvested') statusBadgeClass = 'badge-harvested';

    return `
      <tr>
        <td>
          <strong>${c.crop_name}</strong>
          <div style="font-size:0.75rem; color:#64748B;">Category: ${c.crop_type || 'Food Grain'}</div>
        </td>
        <td>
          <strong>${c.farm_name}</strong>
          <div style="font-size:0.75rem; color:#64748B;">${c.farm_location || ''}</div>
        </td>
        <td><span class="badge" style="background:#F0FDF4; color:#166534;">${c.season}</span></td>
        <td><strong>${c.cultivated_area} Acres</strong></td>
        <td>
          <div style="font-size:0.85rem;">Sown: ${formatDate(c.sowing_date)}</div>
          <div style="font-size:0.75rem; color:#64748B;">Harvest: ${c.harvest_date ? formatDate(c.harvest_date) : 'TBD'}</div>
        </td>
        <td><span class="badge" style="background:#EFF6FF; color:#1D4ED8;">${c.growth_stage || 'Vegetative'}</span></td>
        <td><span class="badge ${statusBadgeClass}">${c.status}</span></td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="btn-icon" title="Edit Crop" onclick="openCropModal(${c.id})">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button class="btn-icon danger" title="Delete Crop" onclick="deleteCrop(${c.id}, '${escapeHtml(c.crop_name)}')">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

let filterDebounce = null;
function handleCropFilter() {
  clearTimeout(filterDebounce);
  filterDebounce = setTimeout(() => {
    loadCrops();
  }, 250);
}

function openCropModal(cropId = null) {
  if (userFarms.length === 0) {
    alert('Please add at least one Farm Plot in Farm Management before recording crops.');
    window.location.href = '/farms.html';
    return;
  }

  const modal = document.getElementById('crop-modal');
  const modalTitle = document.getElementById('crop-modal-title');
  const form = document.getElementById('crop-form');
  form.reset();
  document.getElementById('crop-id').value = '';
  document.getElementById('sowing_date').value = new Date().toISOString().split('T')[0];

  if (cropId) {
    const crop = allCrops.find(c => c.id === cropId);
    if (crop) {
      modalTitle.innerHTML = `<i class="fa-solid fa-pen-to-square text-green-700"></i> Edit Crop`;
      document.getElementById('crop-id').value = crop.id;
      document.getElementById('crop_farm_id').value = crop.farm_id;
      document.getElementById('crop_name').value = crop.crop_name;
      document.getElementById('crop_type').value = crop.crop_type || 'Food Grain';
      document.getElementById('season').value = crop.season || 'Kharif';
      document.getElementById('cultivated_area').value = crop.cultivated_area;
      document.getElementById('growth_stage').value = crop.growth_stage || 'Vegetative';
      document.getElementById('sowing_date').value = crop.sowing_date || '';
      document.getElementById('harvest_date').value = crop.harvest_date || '';
      document.getElementById('crop_status').value = crop.status || 'Growing';
    }
  } else {
    modalTitle.innerHTML = `<i class="fa-solid fa-wheat-awn text-green-700"></i> Record New Crop`;
  }

  modal.classList.add('active');
}

function closeCropModal() {
  document.getElementById('crop-modal').classList.remove('active');
}

async function handleCropSubmit(e) {
  e.preventDefault();
  const cropId = document.getElementById('crop-id').value;
  const farm_id = document.getElementById('crop_farm_id').value;
  const crop_name = document.getElementById('crop_name').value.trim();
  const crop_type = document.getElementById('crop_type').value;
  const season = document.getElementById('season').value;
  const cultivated_area = document.getElementById('cultivated_area').value;
  const growth_stage = document.getElementById('growth_stage').value;
  const sowing_date = document.getElementById('sowing_date').value;
  const harvest_date = document.getElementById('harvest_date').value;
  const status = document.getElementById('crop_status').value;
  const submitBtn = document.getElementById('crop-submit-btn');

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const payload = {
    farm_id, crop_name, crop_type, season, cultivated_area,
    growth_stage, sowing_date, harvest_date, status
  };

  const url = cropId ? `/api/crops/${cropId}` : '/api/crops';
  const method = cropId ? 'PUT' : 'POST';

  const res = await fetchAPI(url, {
    method: method,
    body: JSON.stringify(payload)
  });

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Crop Details';

  if (res.success) {
    showToast(cropId ? 'Crop updated successfully!' : 'Crop recorded successfully!', 'success');
    closeCropModal();
    loadCrops();
  } else {
    showToast(res.message || 'Operation failed.', 'error');
  }
}

async function deleteCrop(cropId, cropName) {
  if (!confirm(`Are you sure you want to remove crop "${cropName}"?`)) return;

  const res = await fetchAPI(`/api/crops/${cropId}`, { method: 'DELETE' });
  if (res.success) {
    showToast('Crop removed successfully.', 'success');
    loadCrops();
  } else {
    showToast(res.message || 'Failed to delete crop.', 'error');
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

