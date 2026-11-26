/**
 * AgriSmart Farms Controller
 * Handles farm listing, live search, creation, editing, and deletion
 */

let allFarms = [];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAuthSession();
  if (!user) return;

  loadFarms();

  // Handle form submission
  document.getElementById('farm-form').addEventListener('submit', handleFarmSubmit);
});

async function loadFarms(searchTerm = '') {
  const url = searchTerm ? `/api/farms?search=${encodeURIComponent(searchTerm)}` : '/api/farms';
  const res = await fetchAPI(url);

  if (!res.success) {
    showToast(res.message || 'Failed to load farms.', 'error');
    return;
  }

  allFarms = res.farms || [];
  renderFarms(allFarms);
}

function renderFarms(farms) {
  const container = document.getElementById('farms-container');
  const countBadge = document.getElementById('farm-count-badge');
  if (countBadge) countBadge.textContent = `Showing ${farms.length} farm${farms.length === 1 ? '' : 's'}`;

  if (!farms || farms.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1/-1; text-align:center; padding:60px 20px; background:#FFFFFF; border:1px dashed var(--border); border-radius:var(--radius-lg);">
        <div style="width:60px; height:60px; background:var(--accent-bg); color:var(--primary); border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:1.8rem; margin:0 auto 16px;">
          <i class="fa-solid fa-tractor"></i>
        </div>
        <h3 style="font-size:1.2rem; font-weight:700; margin-bottom:6px;">No Farms Found</h3>
        <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:18px;">You haven't added any farm plots yet. Add your first parcel to begin tracking crops.</p>
        <button class="btn btn-primary btn-sm" onclick="openFarmModal()">
          <i class="fa-solid fa-plus"></i> Add New Farm
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = farms.map(farm => `
    <div class="farm-card">
      <div>
        <div class="farm-card-header">
          <span class="farm-badge"><i class="fa-solid fa-leaf"></i> ${farm.soil_type || 'Loamy'}</span>
          <span style="font-size:0.8rem; font-weight:600; color:#64748B;">
            <i class="fa-solid fa-wheat-awn text-green-600"></i> ${farm.crop_count} Crops
          </span>
        </div>

        <h3 class="farm-card-title">${farm.farm_name}</h3>
        <div class="farm-card-location">
          <i class="fa-solid fa-location-dot"></i> ${farm.location}
        </div>

        <div class="farm-meta-grid">
          <div class="farm-meta-item">
            <p>Total Area</p>
            <h4>${farm.area} Acres</h4>
          </div>
          <div class="farm-meta-item">
            <p>Irrigation</p>
            <h4>${farm.irrigation_type || 'Drip'}</h4>
          </div>
        </div>

        ${farm.description ? `<p style="font-size:0.85rem; color:#64748B; margin-bottom:16px; line-height:1.5;">${farm.description}</p>` : ''}
      </div>

      <div class="farm-card-actions">
        <button class="btn btn-outline btn-sm" style="flex:1;" onclick="openFarmModal(${farm.id})">
          <i class="fa-solid fa-pen-to-square"></i> Edit
        </button>
        <button class="btn btn-danger btn-sm" style="flex:1;" onclick="deleteFarm(${farm.id}, '${escapeHtml(farm.farm_name)}')">
          <i class="fa-solid fa-trash"></i> Delete
        </button>
      </div>
    </div>
  `).join('');
}

let searchTimeout = null;
function handleFarmSearch() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    const term = document.getElementById('farm-search').value.trim();
    loadFarms(term);
  }, 300);
}

function openFarmModal(farmId = null) {
  const modal = document.getElementById('farm-modal');
  const modalTitle = document.getElementById('farm-modal-title');
  const form = document.getElementById('farm-form');
  form.reset();
  document.getElementById('farm-id').value = '';

  if (farmId) {
    const farm = allFarms.find(f => f.id === farmId);
    if (farm) {
      modalTitle.innerHTML = `<i class="fa-solid fa-pen-to-square text-green-700"></i> Edit Farm`;
      document.getElementById('farm-id').value = farm.id;
      document.getElementById('farm_name').value = farm.farm_name;
      document.getElementById('location').value = farm.location;
      document.getElementById('area').value = farm.area;
      document.getElementById('soil_type').value = farm.soil_type || 'Clay Loam';
      document.getElementById('irrigation_type').value = farm.irrigation_type || 'Drip Irrigation';
      document.getElementById('description').value = farm.description || '';
    }
  } else {
    modalTitle.innerHTML = `<i class="fa-solid fa-tractor text-green-700"></i> Add New Farm`;
  }

  modal.classList.add('active');
}

function closeFarmModal() {
  document.getElementById('farm-modal').classList.remove('active');
}

async function handleFarmSubmit(e) {
  e.preventDefault();
  const farmId = document.getElementById('farm-id').value;
  const farm_name = document.getElementById('farm_name').value.trim();
  const location = document.getElementById('location').value.trim();
  const area = document.getElementById('area').value;
  const soil_type = document.getElementById('soil_type').value;
  const irrigation_type = document.getElementById('irrigation_type').value;
  const description = document.getElementById('description').value.trim();
  const submitBtn = document.getElementById('farm-submit-btn');

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const payload = { farm_name, location, area, soil_type, irrigation_type, description };
  const url = farmId ? `/api/farms/${farmId}` : '/api/farms';
  const method = farmId ? 'PUT' : 'POST';

  const res = await fetchAPI(url, {
    method: method,
    body: JSON.stringify(payload)
  });

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Farm';

  if (res.success) {
    showToast(farmId ? 'Farm updated successfully!' : 'Farm created successfully!', 'success');
    closeFarmModal();
    loadFarms();
  } else {
    showToast(res.message || 'Operation failed.', 'error');
  }
}

async function deleteFarm(farmId, farmName) {
  if (!confirm(`Are you sure you want to delete "${farmName}"?\nAll associated crops, irrigation, and tasks will also be removed.`)) {
    return;
  }

  const res = await fetchAPI(`/api/farms/${farmId}`, { method: 'DELETE' });
  if (res.success) {
    showToast('Farm deleted successfully.', 'success');
    loadFarms();
  } else {
    showToast(res.message || 'Failed to delete farm.', 'error');
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

