/**
 * AgriSmart Authentication Logic
 * Handles login, registration, validation, and demo credentials filling
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Login Form Handling
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    // Check for query parameters like ?logout=true or ?registered=true
    const urlParams = new URLSearchParams(window.location.search);
    const alertBox = document.getElementById('auth-alert');

    if (urlParams.get('registered') === 'true' && alertBox) {
      alertBox.className = 'alert alert-success';
      alertBox.textContent = 'Account created successfully! Please log in.';
      alertBox.style.display = 'block';
    } else if (urlParams.get('logout') === 'true' && alertBox) {
      alertBox.className = 'alert alert-info';
      alertBox.textContent = 'You have been logged out safely.';
      alertBox.style.display = 'block';
    } else if (urlParams.get('expired') === 'true' && alertBox) {
      alertBox.className = 'alert alert-danger';
      alertBox.textContent = 'Your session has expired. Please log in again.';
      alertBox.style.display = 'block';
    }

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const submitBtn = document.getElementById('login-submit-btn');

      if (!email || !password) {
        showAuthAlert('Please enter both email and password.', 'danger');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Logging in...';

      const res = await fetchAPI('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      if (res.success) {
        showAuthAlert('Login successful! Redirecting to dashboard...', 'success');
        setTimeout(() => {
          window.location.href = '/dashboard.html';
        }, 800);
      } else {
        showAuthAlert(res.message || 'Login failed. Please check credentials.', 'danger');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Login to AgriSmart';
      }
    });

    // Quick Demo Credentials Button
    const fillDemoBtn = document.getElementById('fill-demo-btn');
    if (fillDemoBtn) {
      fillDemoBtn.addEventListener('click', () => {
        document.getElementById('email').value = 'farmer@agrismart.com';
        document.getElementById('password').value = 'Password@123';
        showToast('Demo farmer credentials applied!', 'success');
      });
    }
  }

  // 2. Registration Form Handling
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const full_name = document.getElementById('full_name').value.trim();
      const email = document.getElementById('email').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const farm_location = document.getElementById('farm_location').value.trim();
      const password = document.getElementById('password').value;
      const confirm_password = document.getElementById('confirm_password').value;
      const submitBtn = document.getElementById('register-submit-btn');

      if (!full_name || !email || !password || !confirm_password) {
        showAuthAlert('Please fill in all mandatory fields.', 'danger');
        return;
      }

      if (password.length < 6) {
        showAuthAlert('Password must be at least 6 characters long.', 'danger');
        return;
      }

      if (password !== confirm_password) {
        showAuthAlert('Passwords do not match.', 'danger');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating account...';

      const res = await fetchAPI('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          full_name,
          email,
          phone,
          farm_location,
          password,
          confirm_password
        })
      });

      if (res.success) {
        showAuthAlert('Registration successful! Redirecting...', 'success');
        setTimeout(() => {
          window.location.href = '/dashboard.html';
        }, 1000);
      } else {
        showAuthAlert(res.message || 'Registration failed.', 'danger');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-user-plus"></i> Create Account';
      }
    });
  }
});

function showAuthAlert(message, type = 'danger') {
  const alertBox = document.getElementById('auth-alert');
  if (alertBox) {
    alertBox.className = `alert alert-${type}`;
    alertBox.textContent = message;
    alertBox.style.display = 'block';
  } else {
    showToast(message, type === 'danger' ? 'error' : 'success');
  }
}

