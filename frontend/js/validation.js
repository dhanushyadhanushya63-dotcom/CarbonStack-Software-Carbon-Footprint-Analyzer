/* ==========================================================================
   CarbonStack - Reusable Form Validation Module
   ========================================================================== */

(function (window) {
  'use strict';

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function isValidEmail(email) {
    return EMAIL_REGEX.test(String(email || '').trim());
  }

  function evaluatePasswordStrength(password) {
    const val = String(password || '');
    let score = 0;
    const checks = {
      length: val.length >= 8,
      upperLower: /[a-z]/.test(val) && /[A-Z]/.test(val),
      number: /\d/.test(val),
      symbol: /[^A-Za-z0-9]/.test(val)
    };
    if (checks.length) score += 1;
    if (checks.upperLower) score += 1;
    if (checks.number) score += 1;
    if (checks.symbol) score += 1;

    const map = [
      { score: 0, label: 'Enter a password', level: '', colorClass: 'text-muted' },
      { score: 1, label: 'Weak', level: 'weak', colorClass: 'text-danger' },
      { score: 2, label: 'Fair', level: 'fair', colorClass: 'text-warning' },
      { score: 3, label: 'Good', level: 'good', colorClass: 'text-info' },
      { score: 4, label: 'Strong', level: 'strong', colorClass: 'text-success' }
    ];
    return { ...map[score], checks };
  }

  function setFieldError(inputEl, message) {
    if (!inputEl) return false;
    inputEl.classList.add('is-invalid');
    inputEl.classList.remove('is-valid');
    const errorEl = findErrorEl(inputEl);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.add('show');
    }
    return false;
  }

  function setFieldValid(inputEl) {
    if (!inputEl) return true;
    inputEl.classList.remove('is-invalid');
    inputEl.classList.add('is-valid');
    const errorEl = findErrorEl(inputEl);
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.classList.remove('show');
    }
    return true;
  }

  function clearFieldState(inputEl) {
    if (!inputEl) return;
    inputEl.classList.remove('is-invalid', 'is-valid');
    const errorEl = findErrorEl(inputEl);
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.classList.remove('show');
    }
  }

  function findErrorEl(inputEl) {
    const targetId = inputEl.getAttribute('data-error-target');
    if (targetId) return document.getElementById(targetId);
    const parent = inputEl.closest('.mb-3, .mb-4, .col-md-6, .col-12');
    return parent ? parent.querySelector('.cs-field-error') : null;
  }

  function updateStrengthMeter(password, containerId, labelId) {
    const result = evaluatePasswordStrength(password);
    const container = document.getElementById(containerId);
    const label = document.getElementById(labelId);
    if (container) {
      const bars = container.querySelectorAll('.cs-strength-bar');
      bars.forEach((bar, index) => {
        bar.className = 'cs-strength-bar';
        if (password && index < result.score) {
          bar.classList.add(result.level);
        }
      });
    }
    if (label) {
      label.textContent = password ? `Strength: ${result.label}` : 'Use 8+ chars with upper, lower, number & symbol';
      label.className = `small mt-1 d-block ${password ? result.colorClass : 'text-muted'}`;
    }
    return result;
  }

  function bindPasswordToggle(toggleBtnId, inputId) {
    const btn = document.getElementById(toggleBtnId);
    const input = document.getElementById(inputId);
    if (!btn || !input) return;

    btn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      btn.innerHTML = `<i data-lucide="${showing ? 'eye' : 'eye-off'}" style="width:18px;height:18px;"></i>`;
      if (window.lucide) window.lucide.createIcons({ nodes: [btn] });
    });
  }

  window.CarbonStackValidation = {
    isValidEmail,
    evaluatePasswordStrength,
    setFieldError,
    setFieldValid,
    clearFieldState,
    updateStrengthMeter,
    bindPasswordToggle
  };
})(window);
