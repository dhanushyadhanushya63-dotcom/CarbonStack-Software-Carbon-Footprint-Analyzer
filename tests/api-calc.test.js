const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');

// Load frontend/js/api.js inside an isolated VM context
const apiPath = path.join(__dirname, '..', 'frontend', 'js', 'api.js');
const apiCode = fs.readFileSync(apiPath, 'utf8');
const store = {};
const sandbox = {
  window: null,
  localStorage: {
    getItem: k => store[k] || null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  },
  sessionStorage: {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {}
  },
  console
};
sandbox.window = sandbox;
vm.runInNewContext(apiCode, sandbox);

const api = sandbox.CarbonStackAPI;
assert.ok(api, 'CarbonStackAPI should be attached to window');
assert.ok(api.GRID_REGIONS.length >= 6, 'Should define multiple grid regions');

// 1. Validate baseline calculation accuracy
const result = api.calculateImpact({
  cpuUsage: 60,
  memoryGb: 32,
  storageGb: 500,
  runtimeHours: 720,
  networkGb: 400,
  region: 'eu-central-1'
});
assert.strictEqual(result.isEstimate, true, 'Result must be marked as estimate');
assert.strictEqual(result.gridFactor, 338, 'EU Central grid factor should be 338 gCO2e/kWh');
assert.ok(result.energyKwh > 0 && result.emissionsKg > 0, 'Energy and emissions must be positive');

// 2. Lower-carbon region must emit less CO2e for the same workload
const lowCarbon = api.calculateImpact({
  cpuUsage: 60,
  memoryGb: 32,
  storageGb: 500,
  runtimeHours: 720,
  networkGb: 400,
  region: 'eu-north-1'
});
assert.ok(lowCarbon.emissionsKg < result.emissionsKg, 'Stockholm grid should yield lower CO2e than Frankfurt');

// 3. Zero-usage workload should yield zero energy and emissions
const zero = api.calculateImpact({
  cpuUsage: 0, memoryGb: 0, storageGb: 0, runtimeHours: 0, networkGb: 0, region: 'eu-central-1'
});
assert.strictEqual(zero.energyKwh, 0);
assert.strictEqual(zero.emissionsKg, 0);

// 4. Default demo records check
const records = api.getRecords('all');
assert.strictEqual(records.length, 12, 'Should load 12 default demo records');
assert.ok(records.every(r => r.isDemo === true), 'All default records must be marked as demo');

console.log('ALL CARBONSTACK CALCULATION TESTS PASSED!');
