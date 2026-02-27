/**
 * Will Calculator
 *
 * Simple Will: $350 setup, $0 ongoing (unless subscription)
 * Complex Will: $1,850 setup, $0 ongoing (unless subscription)
 * Subscription (Footprint): $120/year ($10/month), includes $10,000 estate admin
 */

const { round2 } = require('./shared');

const SETUP_SIMPLE = 350.00;
const SETUP_COMPLEX = 1850.00;
const SUBSCRIPTION_ANNUAL = 120.00;
const ESTATE_ADMIN_BENEFIT = 10000.00;

function calculate(inputs) {
  const {
    complexity = 'simple',     // 'simple' | 'complex'
    model = 'standard',        // 'standard' | 'subscription'
  } = inputs;

  const setupFee = complexity === 'complex' ? SETUP_COMPLEX : SETUP_SIMPLE;
  const adminAnnual = model === 'subscription' ? SUBSCRIPTION_ANNUAL : 0;
  const monthly = round2(adminAnnual / 12);

  return {
    product: 'Will',
    complexity,
    model,
    setupFee,
    adminAnnual,
    monthly,
    firstYearTotal: round2(setupFee + adminAnnual),
    estateAdminBenefit: model === 'subscription' ? ESTATE_ADMIN_BENEFIT : 0,
    notes: model === 'subscription'
      ? `Footprint subscription includes free updates and up to $${ESTATE_ADMIN_BENEFIT.toLocaleString()} estate administration coverage.`
      : 'Standard model: $0 ongoing cost until revision required.',
  };
}

module.exports = { calculate };
