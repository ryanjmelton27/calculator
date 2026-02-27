/**
 * Enduring Power of Attorney (EPA) Calculator
 *
 * Combined Health & Property EPA setup: $650
 * Ongoing: $0 until legally activated
 * Corporate trustee fees apply only upon activation
 */

const { round2 } = require('./shared');

const SETUP_COMBINED = 650.00;
const CORPORATE_COMMISSION_STANDARD = 0.05;
const CORPORATE_COMMISSION_RENTAL = 0.075;

function calculate(inputs) {
  const {
    epaType = 'both',                // 'health' | 'property' | 'both'
    corporateTrusteeAppointed = false,
    incomeType = 'standard',          // 'standard' | 'rental' (only relevant if activated)
    managedIncome = 0,                // only used to project activation costs
  } = inputs;

  const setupFee = SETUP_COMBINED; // standard fee covers both documents
  const ongoingMonthly = 0;        // $0 until activation

  // Projected activation costs (conditional)
  let activationProjection = null;
  if (corporateTrusteeAppointed && managedIncome > 0) {
    const rate = incomeType === 'rental' ? CORPORATE_COMMISSION_RENTAL : CORPORATE_COMMISSION_STANDARD;
    activationProjection = {
      commissionRate: rate,
      annualCost: round2(managedIncome * rate),
      monthlyCost: round2((managedIncome * rate) / 12),
      note: 'These costs only apply if the donor is declared mentally incapable.',
    };
  }

  return {
    product: 'Enduring Power of Attorney',
    epaType,
    setupFee,
    ongoingMonthly,
    ongoingAnnual: 0,
    activationProjection,
  };
}

module.exports = { calculate };
