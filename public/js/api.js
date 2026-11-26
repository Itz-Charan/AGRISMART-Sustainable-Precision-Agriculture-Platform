/**
 * AgriSmart API Utility & Frontend Helpers
 * Clean, reusable vanilla JavaScript fetch client, toast notifications, and currency formatters
 */

// Central API Request Handler
async function fetchAPI(endpoint, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  };

  try {
    const response = await fetch(endpoint, config);
    const data = await response.json().catch(() => ({
      success: false,
      message: 'Failed to parse server response.'
    }));

    if (!response.ok) {
      if (response.status === 401 && !window.location.pathname.includes('login') && !window.location.pathname.includes('register') && !window.location.pathname.includes('index')) {
        window.location.href = '/login.html?expired=true';
      }
      return { success: false, status: response.status, message: data.message || 'Request failed.' };
    }

    return data;
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error);
    return { success: false, message: 'Network connection error. Is the server running?' };
  }
}

// Toast Notification System
function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? 'fa-circle-check text-green-600' : 'fa-circle-exclamation text-red-600';

  toast.innerHTML = `
    <div style="display:flex; align-items:center; gap:10px;">
      <i class="fa-solid ${icon}"></i>
      <span>${message}</span>
    </div>
    <button onclick="this.parentElement.remove()" style="background:none; border:none; cursor:pointer; color:#94A3B8;">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Indian Rupee (₹) Formatter
function formatINR(number) {
  if (number === null || number === undefined || isNaN(number)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(number);
}

// Date Formatter (DD Mon YYYY)
function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// Check session status and populate user UI
async function checkAuthSession(redirectIfUnauth = true) {
  const result = await fetchAPI('/api/auth/me');
  if (!result.success || !result.authenticated) {
    if (redirectIfUnauth) {
      window.location.href = '/login.html';
    }
    return null;
  }

  // Populate user display in topbar and sidebar if present
  const userNameElements = document.querySelectorAll('.current-user-name');
  userNameElements.forEach(el => el.textContent = result.user.full_name);

  const userInitialElements = document.querySelectorAll('.current-user-initial');
  const initial = result.user.full_name ? result.user.full_name.charAt(0).toUpperCase() : 'F';
  userInitialElements.forEach(el => el.textContent = initial);

  const userLocationElements = document.querySelectorAll('.current-user-location');
  userLocationElements.forEach(el => el.textContent = result.user.farm_location || 'Warangal, TS');

  return result.user;
}

// Global Logout Handler
async function handleLogout() {
  if (!confirm('Are you sure you want to log out of AgriSmart?')) return;
  const res = await fetchAPI('/api/auth/logout', { method: 'POST' });
  if (res.success) {
    window.location.href = '/login.html?logout=true';
  } else {
    showToast(res.message || 'Logout failed.', 'error');
  }
}

// Display current system date in topbar
document.addEventListener('DOMContentLoaded', () => {
  const dateEl = document.getElementById('current-date-display');
  if (dateEl) {
    const today = new Date();
    dateEl.textContent = today.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }
});

