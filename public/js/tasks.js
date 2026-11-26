/**
 * AgriSmart Tasks Controller
 * Daily farm activity planning, overdue detection, and completion toggles
 */

let allTasks = [];
let userFarms = [];
let allCrops = [];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAuthSession();
  if (!user) return;

  const dateInput = document.getElementById('task_due_date');
  if (dateInput) {
    const today = new Date();
    today.setDate(today.getDate() + 2);
    dateInput.value = today.toISOString().split('T')[0];
  }

  await loadFarmsAndCrops();
  loadTasks();

  document.getElementById('task-form').addEventListener('submit', handleTaskSubmit);
});

async function loadFarmsAndCrops() {
  const [farmsRes, cropsRes] = await Promise.all([
    fetchAPI('/api/farms'),
    fetchAPI('/api/crops')
  ]);

  if (farmsRes.success && farmsRes.farms) {
    userFarms = farmsRes.farms;
    const modalSelect = document.getElementById('task_farm_id');
    modalSelect.innerHTML = '<option value="">General (All Farms)</option>' +
      userFarms.map(f => `<option value="${f.id}">${f.farm_name}</option>`).join('');
  }

  if (cropsRes.success && cropsRes.crops) {
    allCrops = cropsRes.crops;
  }
}

function populateTaskCrops(farmId) {
  const cropSelect = document.getElementById('task_crop_id');
  if (!farmId) {
    cropSelect.innerHTML = '<option value="">General (All Crops)</option>';
    return;
  }

  const filtered = allCrops.filter(c => c.farm_id == farmId);
  cropSelect.innerHTML = '<option value="">General (All Crops)</option>' +
    filtered.map(c => `<option value="${c.id}">${c.crop_name}</option>`).join('');
}

async function loadTasks() {
  const status = document.getElementById('task-status-filter').value;
  const priority = document.getElementById('task-priority-filter').value;

  let params = new URLSearchParams();
  if (status) params.append('status', status);
  if (priority) params.append('priority', priority);

  const res = await fetchAPI(`/api/tasks?${params.toString()}`);
  if (!res.success) {
    showToast(res.message || 'Failed to load tasks.', 'error');
    return;
  }

  allTasks = res.tasks || [];
  renderTasksTable(allTasks);
}

function renderTasksTable(tasks) {
  const tbody = document.getElementById('tasks-tbody');
  const countBadge = document.getElementById('task-count-badge');
  if (countBadge) countBadge.textContent = `${tasks.length} task${tasks.length === 1 ? '' : 's'}`;

  if (!tasks || tasks.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center; padding:40px 20px; color:#94A3B8;">
          <i class="fa-solid fa-list-check" style="font-size:2rem; margin-bottom:10px; display:block;"></i>
          No farming tasks found matching your filter.
        </td>
      </tr>
    `;
    return;
  }

  const todayStr = new Date().toISOString().split('T')[0];

  tbody.innerHTML = tasks.map(t => {
    const isCompleted = t.status === 'Completed';
    const isOverdue = !isCompleted && t.due_date < todayStr;

    let priorityBadge = '<span class="badge badge-medium">Medium</span>';
    if (t.priority === 'High') priorityBadge = '<span class="badge badge-high">High</span>';
    if (t.priority === 'Low') priorityBadge = '<span class="badge badge-low">Low</span>';

    let statusBadge = '<span class="badge badge-pending">Pending</span>';
    if (t.status === 'In Progress') statusBadge = '<span class="badge badge-in-progress">In Progress</span>';
    if (isCompleted) statusBadge = '<span class="badge badge-completed"><i class="fa-solid fa-check"></i> Completed</span>';

    return `
      <tr style="${isOverdue ? 'background-color:#FFF5F5;' : ''}">
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            ${isOverdue ? '<i class="fa-solid fa-triangle-exclamation text-red-600" title="Task Overdue!"></i>' : ''}
            <strong>${t.title}</strong>
          </div>
          ${t.description ? `<div style="font-size:0.75rem; color:#64748B; margin-top:2px;">${t.description}</div>` : ''}
        </td>
        <td>
          <strong>${t.farm_name || 'General Farm'}</strong>
          <div style="font-size:0.75rem; color:#64748B;">Crop: ${t.crop_name || 'All'}</div>
        </td>
        <td>
          <strong style="${isOverdue ? 'color:#DC2626;' : ''}">${formatDate(t.due_date)}</strong>
          ${isOverdue ? '<div style="font-size:0.72rem; color:#DC2626; font-weight:700;">OVERDUE</div>' : ''}
        </td>
        <td>${priorityBadge}</td>
        <td>${statusBadge}</td>
        <td>
          <div style="display:flex; gap:6px;">
            ${!isCompleted ? `
              <button class="btn btn-primary btn-sm" onclick="toggleTaskStatus(${t.id}, 'Completed')" title="Mark Done">
                <i class="fa-solid fa-check"></i>
              </button>
            ` : `
              <button class="btn btn-outline btn-sm" onclick="toggleTaskStatus(${t.id}, 'Pending')" title="Mark Pending">
                <i class="fa-solid fa-rotate-left"></i>
              </button>
            `}
            <button class="btn-icon" onclick="openTaskModal(${t.id})" title="Edit">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button class="btn-icon danger" onclick="deleteTask(${t.id})" title="Delete">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openTaskModal(taskId = null) {
  const modal = document.getElementById('task-modal');
  const modalTitle = document.getElementById('task-modal-title');
  const form = document.getElementById('task-form');
  form.reset();
  document.getElementById('task-id').value = '';

  const today = new Date();
  today.setDate(today.getDate() + 2);
  document.getElementById('task_due_date').value = today.toISOString().split('T')[0];

  if (taskId) {
    const t = allTasks.find(item => item.id === taskId);
    if (t) {
      modalTitle.innerHTML = `<i class="fa-solid fa-pen-to-square text-green-700"></i> Edit Task`;
      document.getElementById('task-id').value = t.id;
      document.getElementById('task_title').value = t.title;
      document.getElementById('task_farm_id').value = t.farm_id || '';
      populateTaskCrops(t.farm_id);
      document.getElementById('task_crop_id').value = t.crop_id || '';
      document.getElementById('task_due_date').value = t.due_date;
      document.getElementById('task_priority').value = t.priority || 'Medium';
      document.getElementById('task_status').value = t.status || 'Pending';
      document.getElementById('task_desc').value = t.description || '';
    }
  } else {
    modalTitle.innerHTML = `<i class="fa-solid fa-clipboard-check text-green-700"></i> Create Farming Task`;
  }

  modal.classList.add('active');
}

function closeTaskModal() {
  document.getElementById('task-modal').classList.remove('active');
}

async function handleTaskSubmit(e) {
  e.preventDefault();
  const taskId = document.getElementById('task-id').value;
  const title = document.getElementById('task_title').value.trim();
  const farm_id = document.getElementById('task_farm_id').value;
  const crop_id = document.getElementById('task_crop_id').value;
  const due_date = document.getElementById('task_due_date').value;
  const priority = document.getElementById('task_priority').value;
  const status = document.getElementById('task_status').value;
  const description = document.getElementById('task_desc').value.trim();
  const submitBtn = document.getElementById('task-submit-btn');

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const payload = { title, farm_id, crop_id, due_date, priority, status, description };
  const url = taskId ? `/api/tasks/${taskId}` : '/api/tasks';
  const method = taskId ? 'PUT' : 'POST';

  const res = await fetchAPI(url, {
    method: method,
    body: JSON.stringify(payload)
  });

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Task';

  if (res.success) {
    showToast(taskId ? 'Task updated!' : 'Task created successfully!', 'success');
    closeTaskModal();
    loadTasks();
  } else {
    showToast(res.message || 'Operation failed.', 'error');
  }
}

async function toggleTaskStatus(taskId, newStatus) {
  const res = await fetchAPI(`/api/tasks/${taskId}`, {
    method: 'PUT',
    body: JSON.stringify({ status: newStatus })
  });

  if (res.success) {
    showToast(`Task marked as ${newStatus.toLowerCase()}!`, 'success');
    loadTasks();
  } else {
    showToast(res.message || 'Status update failed.', 'error');
  }
}

async function deleteTask(taskId) {
  if (!confirm('Are you sure you want to delete this task?')) return;

  const res = await fetchAPI(`/api/tasks/${taskId}`, { method: 'DELETE' });
  if (res.success) {
    showToast('Task deleted successfully.', 'success');
    loadTasks();
  } else {
    showToast(res.message || 'Failed to delete task.', 'error');
  }
}

