/* ==========================================================================
   CarbonStack - Authentication Flow Controller
   Handles: login.html -> Email Confirmation Modal
            -> Login Successful Popup -> dashboard.html
            and register.html with full validation + Email Confirmation.
   NOTE: Never stores plain-text passwords in browser storage.
   ========================================================================== */

(function () {
  'use strict';

  const api = window.CarbonStackAPI;
  const val = window.CarbonStackValidation;
  const ui = window.CarbonStackUI;

  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.authPage;
    if (page === 'login') initLoginPage();
    if (page === 'register') initRegisterPage();
  });

  /* ------------------------------------------------------------------------
     LOGIN PAGE
     ------------------------------------------------------------------------ */
  function initLoginPage() {
    const form = document.getElementById('loginForm');
    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    const rememberInput = document.getElementById('rememberMe');
    const confirmModalEl = document.getElementById('emailConfirmModal');
    const confirmEmailDisplay = document.getElementById('confirmEmailText');
    const confirmBtn = document.getElementById('confirmEmailBtn');
    const cancelBtn = document.getElementById('cancelEmailBtn');
    const successModalEl = document.getElementById('loginSuccessModal');
    const forgotForm = document.getElementById('forgotPasswordForm');

    val.bindPasswordToggle('toggleLoginPassword', 'loginPassword');

    // Clear inline error as user types
    emailInput?.addEventListener('input', () => val.clearFieldState(emailInput));
    passwordInput?.addEventListener('input', () => val.clearFieldState(passwordInput));

    let pendingLogin = null;
    const confirmModal = confirmModalEl ? new bootstrap.Modal(confirmModalEl) : null;
    const successModal = successModalEl
      ? new bootstrap.Modal(successModalEl, { backdrop: 'static', keyboard: false })
      : null;

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      let isValid = true;
      const email = emailInput.value.trim();
      const password = passwordInput.value;

      if (!email) {
        val.setFieldError(emailInput, 'Please enter your email address.');
        isValid = false;
      } else if (!val.isValidEmail(email)) {
        val.setFieldError(emailInput, 'Please enter a valid email address (e.g. name@company.com).');
        isValid = false;
      } else {
        val.setFieldValid(emailInput);
      }

      if (!password) {
        val.setFieldError(passwordInput, 'Please enter your password.');
        isValid = false;
      } else if (password.length < 6) {
        val.setFieldError(passwordInput, 'Password must be at least 6 characters.');
        isValid = false;
      } else {
        val.setFieldValid(passwordInput);
      }

      if (!isValid) {
        ui.showToast('error', 'Check your details', 'Please fix the highlighted fields to continue.');
        return;
      }

      // Open Email Ownership Confirmation Modal ("Is this your email address?")
      pendingLogin = {
        email,
        password, // Kept in memory only for the immediate API call; never stored in local/sessionStorage
        rememberMe: Boolean(rememberInput?.checked)
      };
      if (confirmEmailDisplay) confirmEmailDisplay.textContent = email;
      confirmModal?.show();
    });

    // Cancel -> let user edit email
    cancelBtn?.addEventListener('click', () => {
      pendingLogin = null;
      confirmModal?.hide();
      setTimeout(() => {
        emailInput?.focus();
        emailInput?.select();
      }, 250);
    });

    // Confirm -> authenticate and show Login Successful Popup
    confirmBtn?.addEventListener('click', async () => {
      if (!pendingLogin) return;
      const originalHtml = confirmBtn.innerHTML;
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = `<span class="cs-spinner me-1"></span> Signing in...`;

      const { email, password, rememberMe } = pendingLogin;
      const res = await api.login(email, password, rememberMe);

      // Immediately drop password reference from memory
      pendingLogin = null;
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = originalHtml;

      if (res.ok) {
        confirmModal?.hide();
        const modalEmail = document.getElementById('successUserEmail');
        if (modalEmail) modalEmail.textContent = email;
        setTimeout(() => successModal?.show(), 220);
      } else {
        confirmModal?.hide();
        ui.showToast('error', 'Login Failed', res.error || 'Unable to verify credentials.');
      }
    });

    // Forgot Password Modal Form (honest backend-ready flow)
    forgotForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fpEmail = document.getElementById('forgotEmail');
      const fpAlert = document.getElementById('forgotAlert');
      const value = fpEmail?.value.trim() || '';
      if (!val.isValidEmail(value)) {
        val.setFieldError(fpEmail, 'Enter a valid email address.');
        return;
      }
      val.setFieldValid(fpEmail);
      if (fpAlert) {
        fpAlert.className = 'cs-backend-notice mt-3';
        fpAlert.innerHTML = `<strong>Backend Ready:</strong> Password reset email dispatch requires the Java Spring Boot mail endpoint (<code>POST /api/v1/auth/forgot-password</code>). No real email was sent in Preview Mode.`;
        fpAlert.classList.remove('d-none');
      }
    });
  }

  /* ------------------------------------------------------------------------
     REGISTRATION PAGE
     ------------------------------------------------------------------------ */
  function initRegisterPage() {
    const form = document.getElementById('registerForm');
    const nameInput = document.getElementById('regFullName');
    const emailInput = document.getElementById('regEmail');
    const passInput = document.getElementById('regPassword');
    const confirmPassInput = document.getElementById('regConfirmPassword');
    const orgInput = document.getElementById('regOrg');
    const roleInput = document.getElementById('regRole');
    const termsInput = document.getElementById('regTerms');
    const statusBox = document.getElementById('registerStatusBox');

    const confirmModalEl = document.getElementById('regEmailConfirmModal');
    const confirmEmailDisplay = document.getElementById('regConfirmEmailText');
    const confirmBtn = document.getElementById('regConfirmEmailBtn');
    const cancelBtn = document.getElementById('regCancelEmailBtn');
    const confirmModal = confirmModalEl ? new bootstrap.Modal(confirmModalEl) : null;

    val.bindPasswordToggle('toggleRegPassword', 'regPassword');
    val.bindPasswordToggle('toggleRegConfirmPassword', 'regConfirmPassword');

    // Live password strength indicator
    passInput?.addEventListener('input', () => {
      val.clearFieldState(passInput);
      val.updateStrengthMeter(passInput.value, 'passwordStrengthBars', 'passwordStrengthLabel');
      if (confirmPassInput.value) {
        if (confirmPassInput.value === passInput.value) {
          val.setFieldValid(confirmPassInput);
        } else {
          val.setFieldError(confirmPassInput, 'Passwords do not match.');
        }
      }
    });

    confirmPassInput?.addEventListener('input', () => {
      if (!confirmPassInput.value) {
        val.clearFieldState(confirmPassInput);
      } else if (confirmPassInput.value === passInput.value) {
        val.setFieldValid(confirmPassInput);
      } else {
        val.setFieldError(confirmPassInput, 'Passwords do not match.');
      }
    });

    [nameInput, emailInput, orgInput].forEach(el => {
      el?.addEventListener('input', () => val.clearFieldState(el));
    });
    termsInput?.addEventListener('change', () => {
      const err = document.getElementById('termsError');
      if (err) err.classList.toggle('show', !termsInput.checked);
    });

    let pendingReg = null;

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      statusBox?.classList.add('d-none');
      let valid = true;

      if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
        val.setFieldError(nameInput, 'Please enter your full name (at least 2 characters).');
        valid = false;
      } else val.setFieldValid(nameInput);

      if (!val.isValidEmail(emailInput.value.trim())) {
        val.setFieldError(emailInput, 'Please enter a valid email address.');
        valid = false;
      } else val.setFieldValid(emailInput);

      const strength = val.evaluatePasswordStrength(passInput.value);
      if (strength.score < 2) {
        val.setFieldError(passInput, 'Please choose a stronger password (at least 8 characters with letters and numbers).');
        valid = false;
      } else val.setFieldValid(passInput);

      if (!confirmPassInput.value || confirmPassInput.value !== passInput.value) {
        val.setFieldError(confirmPassInput, 'Passwords do not match.');
        valid = false;
      } else val.setFieldValid(confirmPassInput);

      if (!orgInput.value.trim()) {
        val.setFieldError(orgInput, 'Please enter your company or organization name.');
        valid = false;
      } else val.setFieldValid(orgInput);

      const termsError = document.getElementById('termsError');
      if (!termsInput.checked) {
        if (termsError) {
          termsError.textContent = 'You must accept the Terms & Conditions to create an account.';
          termsError.classList.add('show');
        }
        valid = false;
      } else if (termsError) {
        termsError.classList.remove('show');
      }

      if (!valid) {
        ui.showToast('error', 'Validation Error', 'Please review the highlighted fields.');
        return;
      }

      pendingReg = {
        fullName: nameInput.value.trim(),
        email: emailInput.value.trim(),
        password: passInput.value, // memory only; never persisted in localStorage
        organization: orgInput.value.trim(),
        role: roleInput?.value || 'User'
      };
      if (confirmEmailDisplay) confirmEmailDisplay.textContent = pendingReg.email;
      confirmModal?.show();
    });

    cancelBtn?.addEventListener('click', () => {
      pendingReg = null;
      confirmModal?.hide();
      setTimeout(() => { emailInput?.focus(); emailInput?.select(); }, 250);
    });

    confirmBtn?.addEventListener('click', async () => {
      if (!pendingReg) return;
      const origHtml = confirmBtn.innerHTML;
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = `<span class="cs-spinner me-1"></span> Creating...`;

      const payload = pendingReg;
      const res = await api.register(payload);
      pendingReg = null;

      confirmBtn.disabled = false;
      confirmBtn.innerHTML = origHtml;
      confirmModal?.hide();

      if (res.ok) {
        form.reset();
        val.updateStrengthMeter('', 'passwordStrengthBars', 'passwordStrengthLabel');
        form.querySelectorAll('.is-valid').forEach(el => el.classList.remove('is-valid'));
        if (statusBox) {
          statusBox.className = 'cs-backend-notice success mb-3';
          statusBox.innerHTML = `
            <div class="d-flex gap-2 align-items-start">
              <i data-lucide="check-circle-2" class="text-success flex-shrink-0 mt-1" style="width:18px;height:18px;"></i>
              <div>
                <strong>Account Ready (${ui.escapeHtml(res.mode === 'backend' ? 'Registered' : 'Demo Preview')})!</strong><br>
                <span>${ui.escapeHtml(res.message)}</span>
                <div class="mt-2"><a href="login.html" class="fw-bold text-emerald-dark">Proceed to Login →</a></div>
              </div>
            </div>
          `;
          statusBox.classList.remove('d-none');
          ui.initIcons();
        }
        ui.showToast('success', 'Registration Submitted', 'You can now continue to the Login page.');
      } else {
        if (statusBox) {
          statusBox.className = 'alert alert-danger rounded-4 small mb-3';
          statusBox.textContent = res.error || 'Could not complete registration.';
          statusBox.classList.remove('d-none');
        }
        ui.showToast('error', 'Registration Failed', res.error || 'Please try again.');
      }
    });
  }
})();
