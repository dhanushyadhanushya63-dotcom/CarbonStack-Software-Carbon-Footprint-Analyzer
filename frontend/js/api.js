/* ==========================================================================
   CarbonStack - API Integration Layer & Estimation Engine
   Ready for Java Spring Boot + MySQL REST API backend.
   NOTE: Never hardcode credentials or store plain-text passwords in storage.
   ========================================================================== */

(function (window) {
  'use strict';

  const API_CONFIG = {
    BASE_URL: 'http://localhost:8080/api/v1',
    // Set to true once your Java Spring Boot backend is running on BASE_URL
    USE_BACKEND: false,
    TIMEOUT_MS: 8000,
    ENDPOINTS: {
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
      LOGOUT: '/auth/logout',
      DASHBOARD_SUMMARY: '/dashboard/summary',
      INFRASTRUCTURE: '/infrastructure',
      ANALYTICS_ENERGY: '/analytics/energy',
      ANALYTICS_EMISSIONS: '/analytics/emissions',
      ESTIMATE: '/calculator/estimate',
      COMPARISON: '/comparison',
      REPORTS: '/reports',
      PROFILE: '/profile'
    }
  };

  // Storage keys (non-sensitive demo data & session metadata only)
  const STORAGE_KEYS = {
    RECORDS: 'cs_demo_infra_records_v1',
    REPORTS: 'cs_demo_reports_v1',
    PROFILE: 'cs_demo_profile_v1',
    SESSION_USER: 'cs_session_user_v1'
  };

  // Documented Reference Grid Carbon Intensity Factors (gCO2e per kWh)
  // Illustrative regional averages for estimation / demo purposes only.
  const GRID_REGIONS = [
    { id: 'eu-north-1', label: 'EU North (Stockholm — Low Carbon)', factor: 42, renewablePct: 91 },
    { id: 'eu-west-3', label: 'EU West (Paris — Nuclear/Low Carbon)', factor: 58, renewablePct: 86 },
    { id: 'us-west-2', label: 'US West (Oregon — Hydro Mix)', factor: 112, renewablePct: 74 },
    { id: 'eu-central-1', label: 'EU Central (Frankfurt)', factor: 338, renewablePct: 48 },
    { id: 'us-east-1', label: 'US East (Virginia)', factor: 386, renewablePct: 36 },
    { id: 'ap-southeast-1', label: 'AP Southeast (Singapore)', factor: 408, renewablePct: 18 },
    { id: 'ap-south-1', label: 'AP South (Mumbai)', factor: 632, renewablePct: 24 },
    { id: 'global-avg', label: 'Global Cloud Average', factor: 436, renewablePct: 32 }
  ];

  // Estimation Factor Constants (transparent & documented)
  const ESTIMATION_FACTORS = {
    BASE_CPU_TDP_WATTS: 120,       // Assumed baseline server compute allocation (W at 100% CPU)
    IDLE_CPU_FRACTION: 0.18,       // Baseline idle draw factor
    MEMORY_WATTS_PER_GB: 0.375,    // ~0.375 W per GB RAM (DDR4/DDR5 estimate)
    STORAGE_WATTS_PER_TB: 1.2,     // ~1.2 W per TB SSD active/idle blend
    NETWORK_KWH_PER_GB: 0.015,     // Illustrative network transfer intensity (kWh/GB)
    DEFAULT_PUE: 1.28              // Typical hyperscale/modern DC PUE
  };

  /**
   * Transparent energy & carbon emission estimator.
   * Returns clearly labeled estimated values with component breakdown.
   */
  function calculateImpact(input) {
    const cpuPct = Math.min(100, Math.max(0, Number(input.cpuUsage) || 0));
    const memoryGb = Math.max(0, Number(input.memoryGb) || 0);
    const storageGb = Math.max(0, Number(input.storageGb) || 0);
    const runtimeHours = Math.max(0, Number(input.runtimeHours) || 0);
    const networkGb = Math.max(0, Number(input.networkGb) || 0);
    const pue = Math.max(1, Number(input.pue) || ESTIMATION_FACTORS.DEFAULT_PUE);

    const regionObj = GRID_REGIONS.find(r => r.id === input.region) || GRID_REGIONS[GRID_REGIONS.length - 1];
    const gridFactor = Number(input.gridFactor) > 0 ? Number(input.gridFactor) : regionObj.factor; // gCO2e/kWh

    const cpuWatts = ESTIMATION_FACTORS.BASE_CPU_TDP_WATTS *
      (ESTIMATION_FACTORS.IDLE_CPU_FRACTION + (1 - ESTIMATION_FACTORS.IDLE_CPU_FRACTION) * (cpuPct / 100));
    const memWatts = memoryGb * ESTIMATION_FACTORS.MEMORY_WATTS_PER_GB;
    const storageWatts = (storageGb / 1000) * ESTIMATION_FACTORS.STORAGE_WATTS_PER_TB;

    const computeKwh = ((cpuWatts * runtimeHours) / 1000) * pue;
    const memoryKwh = ((memWatts * runtimeHours) / 1000) * pue;
    const storageKwh = ((storageWatts * runtimeHours) / 1000) * pue;
    const networkKwh = networkGb * ESTIMATION_FACTORS.NETWORK_KWH_PER_GB;

    const totalEnergyKwh = computeKwh + memoryKwh + storageKwh + networkKwh;
    const totalEmissionsKg = (totalEnergyKwh * gridFactor) / 1000;

    return {
      energyKwh: round(totalEnergyKwh, 2),
      emissionsKg: round(totalEmissionsKg, 2),
      gridFactor,
      pue: round(pue, 2),
      regionLabel: regionObj.label,
      breakdown: {
        cpuKwh: round(computeKwh, 2),
        memoryKwh: round(memoryKwh, 2),
        storageKwh: round(storageKwh, 2),
        networkKwh: round(networkKwh, 2)
      },
      equivalents: {
        carKm: round(totalEmissionsKg / 0.171, 1),          // Avg passenger car ~0.171 kg CO2/km
        phoneCharges: Math.round(totalEnergyKwh / 0.012),   // ~12 Wh per full smartphone charge
        ledHours: Math.round(totalEnergyKwh / 0.01)         // 10W LED bulb hours
      },
      isEstimate: true
    };
  }

  function round(val, decimals) {
    const f = Math.pow(10, decimals);
    return Math.round((Number(val) + Number.EPSILON) * f) / f;
  }

  // Helper to build ISO dates relative to today for realistic demo filters
  function daysAgoISO(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  }

  // Initial Sample Demonstration Infrastructure Records
  function buildDefaultRecords() {
    const raw = [
      { id: 'INF-1001', serviceName: 'auth-api-service', environment: 'Production', region: 'eu-central-1', cpuUsage: 64, memoryGb: 32, storageGb: 520, runtimeHours: 720, networkGb: 410, date: daysAgoISO(2) },
      { id: 'INF-1002', serviceName: 'billing-worker', environment: 'Production', region: 'us-east-1', cpuUsage: 52, memoryGb: 24, storageGb: 380, runtimeHours: 720, networkGb: 290, date: daysAgoISO(4) },
      { id: 'INF-1003', serviceName: 'analytics-etl-job', environment: 'Production', region: 'ap-south-1', cpuUsage: 84, memoryGb: 64, storageGb: 2400, runtimeHours: 480, networkGb: 1620, date: daysAgoISO(5) },
      { id: 'INF-1004', serviceName: 'web-storefront', environment: 'Production', region: 'eu-north-1', cpuUsage: 46, memoryGb: 16, storageGb: 220, runtimeHours: 720, networkGb: 980, date: daysAgoISO(6) },
      { id: 'INF-1005', serviceName: 'notification-mailer', environment: 'Staging', region: 'us-west-2', cpuUsage: 28, memoryGb: 8, storageGb: 140, runtimeHours: 520, networkGb: 115, date: daysAgoISO(9) },
      { id: 'INF-1006', serviceName: 'search-indexer', environment: 'Production', region: 'ap-southeast-1', cpuUsage: 72, memoryGb: 48, storageGb: 1800, runtimeHours: 660, networkGb: 740, date: daysAgoISO(12) },
      { id: 'INF-1007', serviceName: 'ml-feature-pipeline', environment: 'Staging', region: 'us-east-1', cpuUsage: 79, memoryGb: 96, storageGb: 3100, runtimeHours: 240, networkGb: 860, date: daysAgoISO(18) },
      { id: 'INF-1008', serviceName: 'ci-build-runner', environment: 'Development', region: 'eu-west-3', cpuUsage: 55, memoryGb: 32, storageGb: 640, runtimeHours: 310, networkGb: 320, date: daysAgoISO(24) },
      { id: 'INF-1009', serviceName: 'report-export-svc', environment: 'Production', region: 'eu-central-1', cpuUsage: 38, memoryGb: 16, storageGb: 420, runtimeHours: 640, networkGb: 195, date: daysAgoISO(42) },
      { id: 'INF-1010', serviceName: 'dev-sandbox-cluster', environment: 'Development', region: 'ap-south-1', cpuUsage: 22, memoryGb: 24, storageGb: 500, runtimeHours: 210, networkGb: 85, date: daysAgoISO(68) },
      { id: 'INF-1011', serviceName: 'cdn-edge-origin', environment: 'Production', region: 'us-west-2', cpuUsage: 49, memoryGb: 32, storageGb: 950, runtimeHours: 720, networkGb: 2140, date: daysAgoISO(110) },
      { id: 'INF-1012', serviceName: 'archive-backup-node', environment: 'Production', region: 'eu-north-1', cpuUsage: 14, memoryGb: 8, storageGb: 4800, runtimeHours: 720, networkGb: 460, date: daysAgoISO(190) }
    ];

    return raw.map(item => {
      const impact = calculateImpact(item);
      return {
        ...item,
        energyKwh: impact.energyKwh,
        emissionsKg: impact.emissionsKg,
        gridFactor: impact.gridFactor,
        pue: impact.pue,
        regionLabel: impact.regionLabel,
        isDemo: true
      };
    });
  }

  function buildDefaultReports() {
    return [
      {
        id: 'RPT-2026-01',
        title: 'Monthly Sustainability Executive Summary',
        type: 'PDF',
        category: 'Summary',
        rangeDays: 30,
        generatedAt: daysAgoISO(1),
        status: 'Ready',
        sizeLabel: 'Client-generated PDF',
        isDemo: true
      },
      {
        id: 'RPT-2026-02',
        title: 'Infrastructure Energy & Emissions Export',
        type: 'CSV',
        category: 'Infrastructure',
        rangeDays: 30,
        generatedAt: daysAgoISO(3),
        status: 'Ready',
        sizeLabel: 'Client-generated CSV',
        isDemo: true
      },
      {
        id: 'RPT-2026-03',
        title: 'Quarterly Carbon Impact Assessment',
        type: 'PDF',
        category: 'Carbon Footprint',
        rangeDays: 90,
        generatedAt: daysAgoISO(7),
        status: 'Ready',
        sizeLabel: 'Client-generated PDF',
        isDemo: true
      },
      {
        id: 'RPT-2026-04',
        title: 'Annual Software Sustainability Snapshot',
        type: 'JSON',
        category: 'Analytics',
        rangeDays: 365,
        generatedAt: daysAgoISO(14),
        status: 'Ready',
        sizeLabel: 'Client-generated JSON',
        isDemo: true
      }
    ];
  }

  function getDefaultProfile() {
    return {
      fullName: 'Demo Sustainability Lead',
      email: 'sustainability@example.com',
      organization: 'CarbonStack Demo Org',
      role: 'Admin',
      defaultRegion: 'eu-central-1',
      defaultPue: 1.28,
      notifications: {
        highEmissionAlerts: true,
        weeklySummary: true,
        reportReady: true
      },
      isDemo: true
    };
  }

  // Local Demo Store Helpers
  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getDemoRecords() {
    let records = readJson(STORAGE_KEYS.RECORDS, null);
    if (!Array.isArray(records)) {
      records = buildDefaultRecords();
      writeJson(STORAGE_KEYS.RECORDS, records);
    }
    return records;
  }

  function saveDemoRecords(records) {
    return writeJson(STORAGE_KEYS.RECORDS, records);
  }

  function getDemoReports() {
    let reports = readJson(STORAGE_KEYS.REPORTS, null);
    if (!Array.isArray(reports)) {
      reports = buildDefaultReports();
      writeJson(STORAGE_KEYS.REPORTS, reports);
    }
    return reports;
  }

  function saveDemoReports(reports) {
    return writeJson(STORAGE_KEYS.REPORTS, reports);
  }

  function getProfile() {
    const stored = readJson(STORAGE_KEYS.PROFILE, null);
    return stored ? { ...getDefaultProfile(), ...stored } : getDefaultProfile();
  }

  function saveProfile(updates) {
    const next = { ...getProfile(), ...updates };
    writeJson(STORAGE_KEYS.PROFILE, next);
    return next;
  }

  function getSessionUser() {
    return readJson(STORAGE_KEYS.SESSION_USER, null) || sessionReadJson(STORAGE_KEYS.SESSION_USER);
  }

  function sessionReadJson(key) {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSessionUser(user, rememberMe) {
    // Store ONLY safe display metadata; never passwords or raw secrets
    const safeUser = {
      fullName: user.fullName || 'CarbonStack User',
      email: user.email || '',
      organization: user.organization || 'CarbonStack Demo Org',
      role: user.role || 'User',
      verifiedAt: new Date().toISOString(),
      mode: API_CONFIG.USE_BACKEND ? 'backend' : 'demo'
    };
    if (rememberMe) {
      writeJson(STORAGE_KEYS.SESSION_USER, safeUser);
      sessionStorage.removeItem(STORAGE_KEYS.SESSION_USER);
    } else {
      sessionStorage.setItem(STORAGE_KEYS.SESSION_USER, JSON.stringify(safeUser));
      localStorage.removeItem(STORAGE_KEYS.SESSION_USER);
    }
    // Sync display profile email/name gently
    saveProfile({
      fullName: safeUser.fullName,
      email: safeUser.email,
      organization: safeUser.organization,
      role: safeUser.role
    });
    return safeUser;
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.SESSION_USER);
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_USER);
  }

  /**
   * Generic Fetch Wrapper for Java Spring Boot REST API
   */
  async function request(endpoint, options) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT_MS);
    try {
      const response = await fetch(API_CONFIG.BASE_URL + endpoint, {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(options && options.headers ? options.headers : {})
        },
        signal: controller.signal,
        ...options
      });
      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json') ? await response.json() : await response.text();
      if (!response.ok) {
        return {
          ok: false,
          status: response.status,
          error: (payload && payload.message) || `Request failed (${response.status})`,
          data: payload
        };
      }
      return { ok: true, status: response.status, data: payload };
    } catch (err) {
      return {
        ok: false,
        status: 0,
        error: err.name === 'AbortError'
          ? 'Backend request timed out.'
          : 'Unable to reach CarbonStack backend API.'
      };
    } finally {
      clearTimeout(timer);
    }
  }

  // Public API Surface
  const CarbonStackAPI = {
    CONFIG: API_CONFIG,
    GRID_REGIONS,
    ESTIMATION_FACTORS,
    calculateImpact,
    round,
    daysAgoISO,

    // Auth endpoints (backend-ready; demo preview when USE_BACKEND === false)
    async login(email, password, rememberMe) {
      if (API_CONFIG.USE_BACKEND) {
        const res = await request(API_CONFIG.ENDPOINTS.LOGIN, {
          method: 'POST',
          body: JSON.stringify({ email, password, rememberMe })
        });
        if (res.ok) {
          setSessionUser((res.data && res.data.user) || { email }, rememberMe);
        }
        return res;
      }
      // Demo preview mode: never store password in browser storage
      await delay(450);
      const profile = getProfile();
      const userName = email === profile.email && profile.fullName
        ? profile.fullName
        : deriveNameFromEmail(email);
      setSessionUser({
        fullName: userName,
        email,
        organization: profile.organization || 'CarbonStack Demo Org',
        role: profile.role || 'User'
      }, rememberMe);
      return {
        ok: true,
        mode: 'demo',
        message: 'Signed in using Demo Preview Mode.'
      };
    },

    async register(payload) {
      if (API_CONFIG.USE_BACKEND) {
        return request(API_CONFIG.ENDPOINTS.REGISTER, {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }
      await delay(650);
      saveProfile({
        fullName: payload.fullName,
        email: payload.email,
        organization: payload.organization,
        role: payload.role,
        isDemo: true
      });
      return {
        ok: true,
        mode: 'demo',
        message: 'Registration UI verified in Demo Mode. Connect Java Spring Boot to persist users in MySQL.'
      };
    },

    async logout() {
      if (API_CONFIG.USE_BACKEND) {
        await request(API_CONFIG.ENDPOINTS.LOGOUT, { method: 'POST' });
      }
      clearSession();
      return { ok: true };
    },

    // Infrastructure CRUD
    getRecords(rangeDays) {
      const all = getDemoRecords();
      if (!rangeDays || rangeDays === 'all') return all;
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - Number(rangeDays));
      const cutoffStr = cutoff.toISOString().slice(0, 10);
      return all.filter(r => r.date >= cutoffStr);
    },

    addRecord(input) {
      const records = getDemoRecords();
      const impact = calculateImpact(input);
      const nextNum = 1001 + records.length + Math.floor(Math.random() * 40);
      const rec = {
        id: `INF-${nextNum}`,
        serviceName: String(input.serviceName || '').trim(),
        environment: input.environment || 'Production',
        region: input.region || 'eu-central-1',
        cpuUsage: Number(input.cpuUsage) || 0,
        memoryGb: Number(input.memoryGb) || 0,
        storageGb: Number(input.storageGb) || 0,
        runtimeHours: Number(input.runtimeHours) || 0,
        networkGb: Number(input.networkGb) || 0,
        date: input.date || daysAgoISO(0),
        energyKwh: impact.energyKwh,
        emissionsKg: impact.emissionsKg,
        gridFactor: impact.gridFactor,
        pue: impact.pue,
        regionLabel: impact.regionLabel,
        isDemo: true
      };
      records.unshift(rec);
      saveDemoRecords(records);
      return rec;
    },

    updateRecord(id, input) {
      const records = getDemoRecords();
      const idx = records.findIndex(r => r.id === id);
      if (idx === -1) return null;
      const impact = calculateImpact(input);
      const updated = {
        ...records[idx],
        serviceName: String(input.serviceName || records[idx].serviceName).trim(),
        environment: input.environment || records[idx].environment,
        region: input.region || records[idx].region,
        cpuUsage: Number(input.cpuUsage) || 0,
        memoryGb: Number(input.memoryGb) || 0,
        storageGb: Number(input.storageGb) || 0,
        runtimeHours: Number(input.runtimeHours) || 0,
        networkGb: Number(input.networkGb) || 0,
        date: input.date || records[idx].date,
        energyKwh: impact.energyKwh,
        emissionsKg: impact.emissionsKg,
        gridFactor: impact.gridFactor,
        pue: impact.pue,
        regionLabel: impact.regionLabel
      };
      records[idx] = updated;
      saveDemoRecords(records);
      return updated;
    },

    deleteRecord(id) {
      const records = getDemoRecords().filter(r => r.id !== id);
      saveDemoRecords(records);
      return true;
    },

    resetDemoData() {
      const records = buildDefaultRecords();
      const reports = buildDefaultReports();
      saveDemoRecords(records);
      saveDemoReports(reports);
      return { records, reports };
    },

    // Reports
    getReports() { return getDemoReports(); },
    addReport(report) {
      const reports = getDemoReports();
      reports.unshift(report);
      saveDemoReports(reports);
      return report;
    },
    deleteReport(id) {
      saveDemoReports(getDemoReports().filter(r => r.id !== id));
    },

    // Session & Profile
    getProfile,
    saveProfile,
    getSessionUser,
    setSessionUser,
    clearSession
  };

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function deriveNameFromEmail(email) {
    if (!email || !email.includes('@')) return 'CarbonStack User';
    const local = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
    return local
      .split(' ')
      .filter(Boolean)
      .map(p => p.charAt(0).toUpperCase() + p.slice(1))
      .join(' ');
  }

  window.CarbonStackAPI = CarbonStackAPI;
})(window);
