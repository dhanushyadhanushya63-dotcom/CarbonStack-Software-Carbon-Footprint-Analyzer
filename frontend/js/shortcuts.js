/* ==========================================================================
   CarbonStack - Keyboard Shortcuts Helper (Workspace Pages)
   Alt+D: Dashboard | Alt+I: Infrastructure | Alt+A: Analytics
   Alt+C: Calculator | Alt+R: Reports | Alt+P: Profile | ?: Help Toast
   ========================================================================== */

(function () {
  'use strict';

  const SHORTCUTS = {
    d: 'dashboard.html',
    i: 'infrastructure.html',
    a: 'analytics.html',
    c: 'carbon-footprint.html',
    r: 'reports.html',
    p: 'profile.html'
  };

  document.addEventListener('keydown', (event) => {
    const tag = (event.target && event.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable) {
      return;
    }

    if (event.altKey && SHORTCUTS[event.key.toLowerCase()]) {
      event.preventDefault();
      window.location.href = SHORTCUTS[event.key.toLowerCase()];
      return;
    }

    if (event.key === '?' && window.CarbonStackUI) {
      window.CarbonStackUI.showToast(
        'info',
        'Keyboard Shortcuts',
        'Alt+D Dashboard · Alt+I Infra · Alt+A Analytics · Alt+C Calculator · Alt+R Reports · Alt+P Profile',
        5500
      );
    }
  });
})();
