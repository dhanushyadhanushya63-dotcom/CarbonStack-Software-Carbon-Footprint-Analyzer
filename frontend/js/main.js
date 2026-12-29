/* ==========================================================================
   CarbonStack - Shared UI Utilities, Toasts, Animations & App Shell
   ========================================================================== */

(function (window) {
  'use strict';

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(val, decimals) {
    const num = Number(val) || 0;
    return num.toLocaleString(undefined, {
      minimumFractionDigits: decimals || 0,
      maximumFractionDigits: decimals != null ? decimals : 2
    });
  }

  function initialsFromName(name) {
    const parts = String(name || 'CS').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'CS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function initIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function initTooltips() {
    if (!window.bootstrap || !bootstrap.Tooltip) return;
    document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(el => {
      if (!bootstrap.Tooltip.getInstance(el)) {
        new bootstrap.Tooltip(el);
      }
    });
  }

  // Toast Notification System
  function ensureToastContainer() {
    let container = document.getElementById('csToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'csToastContainer';
      container.className = 'cs-toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'true');
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(type, title, message, duration) {
    const container = ensureToastContainer();
    const icons = {
      success: 'check-circle-2',
      error: 'alert-circle',
      warning: 'alert-triangle',
      info: 'info'
    };
    const toast = document.createElement('div');
    toast.className = `cs-toast cs-toast-${type || 'info'}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <div class="cs-toast-icon">
        <i data-lucide="${icons[type] || 'info'}" style="width:18px;height:18px;"></i>
      </div>
      <div class="flex-grow-1">
        <div class="cs-toast-title">${escapeHtml(title)}</div>
        ${message ? `<div class="cs-toast-message">${escapeHtml(message)}</div>` : ''}
      </div>
      <button type="button" class="cs-toast-close" aria-label="Close notification">
        <i data-lucide="x" style="width:16px;height:16px;"></i>
      </button>
    `;
    container.appendChild(toast);
    if (window.lucide) window.lucide.createIcons({ nodes: [toast] });

    const closeBtn = toast.querySelector('.cs-toast-close');
    const removeToast = () => {
      if (toast.classList.contains('hiding')) return;
      toast.classList.add('hiding');
      setTimeout(() => toast.remove(), 260);
    };
    closeBtn.addEventListener('click', removeToast);
    setTimeout(removeToast, duration || 4200);
  }

  // Landing Page Navbar Scroll Effect & Active Links
  function initLandingNavbar() {
    const navbar = document.querySelector('.cs-navbar');
    if (!navbar) return;
    const onScroll = () => {
      if (window.scrollY > 40) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    // Close mobile collapse when clicking anchor links
    const navCollapse = document.getElementById('csMainNav');
    if (navCollapse && window.bootstrap) {
      navCollapse.querySelectorAll('a.nav-link').forEach(link => {
        link.addEventListener('click', () => {
          const instance = bootstrap.Collapse.getInstance(navCollapse);
          if (instance) instance.hide();
        });
      });
    }

    // Highlight active section on scroll
    const sections = Array.from(document.querySelectorAll('section[id]'));
    const navLinks = Array.from(navbar.querySelectorAll('a.nav-link[href^="#"]'));
    if (sections.length && navLinks.length) {
      window.addEventListener('scroll', () => {
        const y = window.scrollY + 130;
        let currentId = 'home';
        sections.forEach(sec => {
          if (sec.offsetTop <= y) currentId = sec.id;
        });
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === `#${currentId}`);
        });
      }, { passive: true });
    }
  }

  // Scroll Reveal Observer
  function initScrollReveal() {
    const elements = document.querySelectorAll('.reveal');
    if (!elements.length) return;
    if (!('IntersectionObserver' in window)) {
      elements.forEach(el => el.classList.add('in-view'));
      return;
    }
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });

    elements.forEach(el => observer.observe(el));
  }

  // Animated Counters
  function initCounters() {
    const counters = document.querySelectorAll('[data-counter]');
    if (!counters.length) return;

    const animate = (el) => {
      if (el.dataset.counted === 'true') return;
      el.dataset.counted = 'true';
      const target = parseFloat(el.dataset.counter) || 0;
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      const duration = 1500;
      const start = performance.now();

      function frame(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = target * eased;
        el.textContent = `${prefix}${value.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        })}${suffix}`;
        if (progress < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    };

    if (!('IntersectionObserver' in window)) {
      counters.forEach(animate);
      return;
    }
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animate(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });

    counters.forEach(el => observer.observe(el));
  }

  // Scroll to Top Button
  function initScrollTop() {
    const btn = document.getElementById('csScrollTop');
    if (!btn) return;
    window.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 380);
    }, { passive: true });
    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Reusable Sidebar + Topbar + Logout Modal Shell for Inner App Pages
  function initAppShell(activeKey) {
    const sidebarHost = document.getElementById('csSidebarMount');
    const topbarHost = document.getElementById('csTopbarMount');
    if (!sidebarHost && !topbarHost) return;

    const api = window.CarbonStackAPI;
    const session = api ? api.getSessionUser() : null;
    const profile = api ? api.getProfile() : { fullName: 'Demo User', email: 'demo@example.com', role: 'Admin' };
    const displayName = (session && session.fullName) || profile.fullName || 'Demo User';
    const displayEmail = (session && session.email) || profile.email || 'sustainability@example.com';
    const displayRole = (session && session.role) || profile.role || 'Admin';
    const avatarInitials = initialsFromName(displayName);

    const navItems = [
      { key: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'layout-dashboard' },
      { key: 'infrastructure', label: 'Infrastructure Monitoring', href: 'infrastructure.html', icon: 'server' },
      { key: 'analytics', label: 'Energy Analytics', href: 'analytics.html', icon: 'zap' },
      { key: 'carbon', label: 'Carbon Footprint', href: 'carbon-footprint.html', icon: 'leaf' },
      { key: 'comparison', label: 'Impact Comparison', href: 'comparison.html', icon: 'git-compare-arrows' },
      { key: 'reports', label: 'Reports', href: 'reports.html', icon: 'file-down' }
    ];

    if (sidebarHost) {
      sidebarHost.innerHTML = `
        <div class="cs-sidebar-backdrop" id="csSidebarBackdrop"></div>
        <aside class="cs-sidebar" id="csSidebar" aria-label="Primary Sidebar Navigation">
          <div class="cs-sidebar-header">
            <a href="index.html" class="cs-brand cs-brand-light">
              <span class="cs-brand-mark">
                <i data-lucide="leaf" style="width:20px;height:20px;"></i>
              </span>
              <span>Carbon<span style="color:#34D399;">Stack</span></span>
            </a>
            <button type="button" class="btn btn-sm text-white d-lg-none p-1" id="csSidebarClose" aria-label="Close sidebar">
              <i data-lucide="x" style="width:20px;height:20px;"></i>
            </button>
          </div>
          <nav class="cs-sidebar-nav">
            <div class="cs-sidebar-section-label">Workspace</div>
            ${navItems.map(item => `
              <a href="${item.href}" class="cs-nav-item ${activeKey === item.key ? 'active' : ''}">
                <i data-lucide="${item.icon}"></i>
                <span>${escapeHtml(item.label)}</span>
              </a>
            `).join('')}
            <div class="cs-sidebar-section-label mt-3">Account</div>
            <a href="profile.html" class="cs-nav-item ${activeKey === 'profile' ? 'active' : ''}">
              <i data-lucide="user-circle"></i>
              <span>Profile</span>
            </a>
            <a href="index.html" class="cs-nav-item">
              <i data-lucide="globe"></i>
              <span>Public Home</span>
            </a>
          </nav>
          <div class="cs-sidebar-footer">
            <div class="cs-sidebar-status">
              <div class="d-flex align-items-center gap-2 mb-1">
                <span class="cs-live-dot"></span>
                <strong class="text-white" style="font-size:0.78rem;">${api && api.CONFIG.USE_BACKEND ? 'API Connected' : 'Demo Preview Mode'}</strong>
              </div>
              <div style="color:rgba(203,213,225,0.78);font-size:0.73rem;">
                ${api && api.CONFIG.USE_BACKEND ? 'Synced with Spring Boot backend' : 'Sample estimated data · Spring Boot ready'}
              </div>
            </div>
            <button type="button" class="cs-nav-item logout" id="csSidebarLogoutBtn">
              <i data-lucide="log-out"></i>
              <span>Logout</span>
            </button>
          </div>
        </aside>
      `;
    }

    if (topbarHost) {
      const pageTitles = {
        dashboard: 'Sustainability Dashboard',
        infrastructure: 'Infrastructure Monitoring',
        analytics: 'Energy Analytics',
        carbon: 'Carbon Footprint Estimator',
        comparison: 'Environmental Impact Comparison',
        reports: 'Reports & Exports',
        profile: 'Profile & Settings'
      };
      topbarHost.innerHTML = `
        <header class="cs-topbar">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <button type="button" class="cs-topbar-btn d-lg-none" id="csSidebarToggle" aria-label="Open menu">
              <i data-lucide="menu" style="width:20px;height:20px;"></i>
            </button>
            <div class="min-w-0">
              <div class="fw-bold text-navy text-truncate" style="font-family:var(--cs-font-heading);font-size:1.06rem;">
                ${escapeHtml(pageTitles[activeKey] || 'CarbonStack')}
              </div>
              <div class="d-none d-sm-flex align-items-center gap-2 small text-muted" style="font-size:0.76rem;">
                <span>Software Carbon Footprint Analyzer</span>
                <span class="cs-badge cs-badge-demo" style="padding:1px 7px;font-size:0.68rem;">Demo Estimates</span>
              </div>
            </div>
          </div>

          <div class="d-flex align-items-center gap-2 gap-sm-3">
            <a href="reports.html" class="cs-topbar-btn d-none d-md-inline-flex" data-bs-toggle="tooltip" data-bs-placement="bottom" title="Download Reports" aria-label="Reports">
              <i data-lucide="download" style="width:18px;height:18px;"></i>
            </a>

            <!-- Notifications Dropdown -->
            <div class="dropdown">
              <button type="button" class="cs-topbar-btn" id="csNotifBtn" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Notifications">
                <i data-lucide="bell" style="width:18px;height:18px;"></i>
                <span class="cs-notif-dot" id="csNotifDot"></span>
              </button>
              <div class="dropdown-menu dropdown-menu-end cs-notif-menu">
                <div class="d-flex align-items-center justify-content-between px-3 py-2 border-bottom bg-light">
                  <strong class="small text-navy">Notifications</strong>
                  <button type="button" class="btn btn-link btn-sm p-0 text-emerald text-decoration-none" id="csMarkAllRead">Mark all read</button>
                </div>
                <div id="csNotifList">
                  <div class="cs-notif-item unread">
                    <div class="cs-activity-dot cs-icon-emerald"><i data-lucide="leaf" style="width:16px;height:16px;"></i></div>
                    <div>
                      <div class="small fw-semibold text-navy">Monthly estimate updated</div>
                      <div class="text-muted" style="font-size:0.76rem;">Sample emissions metrics recalculated for the current period.</div>
                      <div class="text-muted mt-1" style="font-size:0.7rem;">Demo event · Today</div>
                    </div>
                  </div>
                  <div class="cs-notif-item unread">
                    <div class="cs-activity-dot cs-icon-cyan"><i data-lucide="alert-triangle" style="width:16px;height:16px;"></i></div>
                    <div>
                      <div class="small fw-semibold text-navy">High CPU service spotted</div>
                      <div class="text-muted" style="font-size:0.76rem;"><code>analytics-etl-job</code> averages 84% CPU in AP South.</div>
                      <div class="text-muted mt-1" style="font-size:0.7rem;">Recommendation · Review region</div>
                    </div>
                  </div>
                  <div class="cs-notif-item">
                    <div class="cs-activity-dot cs-icon-navy"><i data-lucide="server" style="width:16px;height:16px;"></i></div>
                    <div>
                      <div class="small fw-semibold text-navy">Backend API Ready</div>
                      <div class="text-muted" style="font-size:0.76rem;">Spring Boot integration endpoints are configured in <code>js/api.js</code>.</div>
                      <div class="text-muted mt-1" style="font-size:0.7rem;">System note</div>
                    </div>
                  </div>
                </div>
                <div class="px-3 py-2 text-center border-top bg-light">
                  <a href="analytics.html" class="small fw-semibold text-emerald-dark">View Energy Analytics →</a>
                </div>
              </div>
            </div>

            <!-- Profile Dropdown -->
            <div class="dropdown">
              <button type="button" class="cs-profile-trigger" data-bs-toggle="dropdown" aria-expanded="false">
                <span class="cs-avatar">${escapeHtml(avatarInitials)}</span>
                <span class="d-none d-md-flex flex-column text-start lh-sm">
                  <span class="fw-semibold text-navy" style="font-size:0.84rem;" id="csTopbarUserName">${escapeHtml(displayName)}</span>
                  <span class="text-muted" style="font-size:0.72rem;">${escapeHtml(displayRole)}</span>
                </span>
                <i data-lucide="chevron-down" class="d-none d-md-block text-muted" style="width:15px;height:15px;"></i>
              </button>
              <ul class="dropdown-menu dropdown-menu-end shadow border-0 rounded-4 p-2" style="min-width:230px;">
                <li class="px-3 py-2 border-bottom mb-1">
                  <div class="fw-bold text-navy small">${escapeHtml(displayName)}</div>
                  <div class="text-muted text-truncate" style="font-size:0.76rem;">${escapeHtml(displayEmail)}</div>
                </li>
                <li><a class="dropdown-item rounded-3 py-2 d-flex align-items-center gap-2" href="profile.html"><i data-lucide="user" style="width:16px;height:16px;"></i> Profile & Settings</a></li>
                <li><a class="dropdown-item rounded-3 py-2 d-flex align-items-center gap-2" href="reports.html"><i data-lucide="file-text" style="width:16px;height:16px;"></i> My Reports</a></li>
                <li><a class="dropdown-item rounded-3 py-2 d-flex align-items-center gap-2" href="index.html"><i data-lucide="home" style="width:16px;height:16px;"></i> Landing Page</a></li>
                <li><hr class="dropdown-divider my-1"></li>
                <li><button type="button" class="dropdown-item rounded-3 py-2 d-flex align-items-center gap-2 text-danger" id="csTopbarLogoutBtn"><i data-lucide="log-out" style="width:16px;height:16px;"></i> Logout</button></li>
              </ul>
            </div>
          </div>
        </header>
      `;
    }

    // Logout Confirmation Modal
    if (!document.getElementById('csLogoutModal')) {
      const modalWrap = document.createElement('div');
      modalWrap.innerHTML = `
        <div class="modal fade" id="csLogoutModal" tabindex="-1" aria-labelledby="csLogoutModalLabel" aria-hidden="true">
          <div class="modal-dialog modal-dialog-centered" style="max-width:410px;">
            <div class="modal-content cs-modal cs-modal-animated">
              <div class="modal-body text-center p-4">
                <div class="cs-modal-icon mx-auto" style="background:rgba(239,68,68,0.12);color:#DC2626;">
                  <i data-lucide="log-out" style="width:28px;height:28px;"></i>
                </div>
                <h5 class="fw-bold mb-2" id="csLogoutModalLabel">Sign out of CarbonStack?</h5>
                <p class="text-muted small mb-4">You will be returned to the login page. Your demo infrastructure records remain saved locally.</p>
                <div class="d-flex gap-2 justify-content-center">
                  <button type="button" class="btn-cs-outline btn-cs-sm flex-fill" data-bs-dismiss="modal">Cancel</button>
                  <button type="button" class="btn-cs-danger btn-cs-sm flex-fill" id="csConfirmLogoutBtn">
                    <i data-lucide="log-out" style="width:16px;height:16px;"></i> Confirm Logout
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modalWrap.firstElementChild);
    }

    // Wire Mobile Sidebar Drawer
    const sidebar = document.getElementById('csSidebar');
    const backdrop = document.getElementById('csSidebarBackdrop');
    const openSidebar = () => {
      if (sidebar) sidebar.classList.add('open');
      if (backdrop) backdrop.classList.add('show');
    };
    const closeSidebar = () => {
      if (sidebar) sidebar.classList.remove('open');
      if (backdrop) backdrop.classList.remove('show');
    };
    document.getElementById('csSidebarToggle')?.addEventListener('click', openSidebar);
    document.getElementById('csSidebarClose')?.addEventListener('click', closeSidebar);
    backdrop?.addEventListener('click', closeSidebar);

    // Wire Mark All Read
    document.getElementById('csMarkAllRead')?.addEventListener('click', () => {
      document.querySelectorAll('.cs-notif-item.unread').forEach(el => el.classList.remove('unread'));
      const dot = document.getElementById('csNotifDot');
      if (dot) dot.style.display = 'none';
      showToast('info', 'All caught up', 'All notifications have been marked as read.');
    });

    // Wire Logout Buttons -> Confirmation Modal
    const openLogoutModal = () => {
      const el = document.getElementById('csLogoutModal');
      if (el && window.bootstrap) {
        bootstrap.Modal.getOrCreateInstance(el).show();
      }
    };
    document.getElementById('csSidebarLogoutBtn')?.addEventListener('click', openLogoutModal);
    document.getElementById('csTopbarLogoutBtn')?.addEventListener('click', openLogoutModal);
    document.getElementById('csConfirmLogoutBtn')?.addEventListener('click', async () => {
      if (api) await api.logout();
      showToast('success', 'Logged Out', 'You have been safely signed out.');
      setTimeout(() => { window.location.href = 'login.html'; }, 450);
    });

    initIcons();
    initTooltips();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initIcons();
    initTooltips();
    initLandingNavbar();
    initScrollReveal();
    initCounters();
    initScrollTop();
  });

  window.CarbonStackUI = {
    escapeHtml,
    formatNumber,
    initialsFromName,
    initIcons,
    initTooltips,
    showToast,
    initAppShell
  };
})(window);
