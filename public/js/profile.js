/**
 * AgriSmart Profile Controller
 * Manages farmer profile details, location updates, and secure password modification
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAuthSession();
  if (!user) return;

  loadProfile();

  document.getElementById('profile-form').addEventListener('submit', handleProfileUpdate);
  document.getElementById('password-form').addEventListener('submit', handlePasswordChange);
});

async function loadProfile() {
  const res = await fetchAPI('/api/profile');
  if (!res.success) {
    showToast(res.message || 'Failed to load profile.', 'error');
    return;
  }

  const { user } = res;

  document.getElementById('prof_name').value = user.full_name || '';
  document.getElementById('prof_email').value = user.email || '';
  document.getElementById('prof_phone').value = user.phone || '';
  document.getElementById('prof_location').value = user.farm_location || '';

  document.getElementById('meta-total-farms').textContent = user.total_farms || 0;
  document.getElementById('meta-total-crops').textContent = user.total_crops || 0;

  if (user.created_at) {
    document.getElementById('meta-member-since').textContent = formatDate(user.created_at);
  }
}

async function handleProfileUpdate(e) {
  e.preventDefault();
  const full_name = document.getElementById('prof_name').value.trim();
  const phone = document.getElementById('prof_phone').value.trim();
  const farm_location = document.getElementById('prof_location').value.trim();
  const submitBtn = document.getElementById('prof-submit-btn');

  if (!full_name) {
    showToast('Name cannot be empty.', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Updating...';

  const res = await fetchAPI('/api/profile', {
    method: 'PUT',
    body: JSON.stringify({ full_name, phone, farm_location })
  });

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Profile Details';

  if (res.success) {
    showToast('Profile updated successfully!', 'success');
    checkAuthSession(false);
  } else {
    showToast(res.message || 'Failed to update profile.', 'error');
  }
}

async function handlePasswordChange(e) {
  e.preventDefault();
  const current_password = document.getElementById('curr_password').value;
  const new_password = document.getElementById('new_password').value;
  const confirm_password = document.getElementById('conf_password').value;
  const submitBtn = document.getElementById('pwd-submit-btn');

  if (new_password.length < 6) {
    showToast('New password must be at least 6 characters.', 'error');
    return;
  }

  if (new_password !== confirm_password) {
    showToast('New passwords do not match.', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Changing password...';

  const res = await fetchAPI('/api/profile/change-password', {
    method: 'POST',
    body: JSON.stringify({ current_password, new_password, confirm_password })
  });

  submitBtn.disabled = false;
  submitBtn.innerHTML = '<i class="fa-solid fa-key"></i> Change Password';

  if (res.success) {
    showToast('Password changed successfully!', 'success');
    document.getElementById('password-form').reset();
  } else {
    showToast(res.message || 'Failed to change password.', 'error');
  }
}

