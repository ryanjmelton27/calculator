/**
 * Sal - Actuarial Calculator Engine
 * Central export for all insurance product calculators.
 *
 * Usage:
 *   const calculators = require('./calculators');
 *   const result = calculators.lifeInsurance.calculate({ sumInsured: 500000, age: 35, ... });
 */

const accCoverPlus = require('./acc-coverplus');
const accCoverPlusExtra = require('./acc-coverplus-extra');
const lifeInsurance = require('./life-insurance');
const traumaInsurance = require('./trauma-insurance');
const tpdInsurance = require('./tpd-insurance');
const cancerInsurance = require('./cancer-insurance');
const keyPersonInsurance = require('./key-person-insurance');
const shareholderProtection = require('./shareholder-protection');
const incomeProtectionAgreed = require('./income-protection-agreed');
const incomeProtectionIndemnity = require('./income-protection-indemnity');
const mortgageProtection = require('./mortgage-protection');
const businessContinuity = require('./business-continuity');
const healthInsurance = require('./health-insurance');
const specifiedAccidentalInjury = require('./specified-accidental-injury');
const familyTrust = require('./family-trust');
const will = require('./will');
const epa = require('./epa');

// Map product slugs to calculators (for API routing)
const PRODUCT_MAP = {
  'acc-coverplus': accCoverPlus,
  'acc-coverplus-extra': accCoverPlusExtra,
  'life-insurance': lifeInsurance,
  'trauma-insurance': traumaInsurance,
  'tpd-insurance': tpdInsurance,
  'cancer-insurance': cancerInsurance,
  'key-person-insurance': keyPersonInsurance,
  'shareholder-protection': shareholderProtection,
  'income-protection-agreed': incomeProtectionAgreed,
  'income-protection-indemnity': incomeProtectionIndemnity,
  'mortgage-protection': mortgageProtection,
  'business-continuity': businessContinuity,
  'health-insurance': healthInsurance,
  'specified-accidental-injury': specifiedAccidentalInjury,
  'family-trust': familyTrust,
  'will': will,
  'epa': epa,
};

/**
 * Calculate premium for any product by slug name
 * @param {string} product - Product slug (e.g., 'life-insurance')
 * @param {Object} inputs - Product-specific inputs
 * @returns {Object} Calculation result
 */
function calculate(product, inputs) {
  const calculator = PRODUCT_MAP[product];
  if (!calculator) {
    throw new Error(`Unknown product: "${product}". Available: ${Object.keys(PRODUCT_MAP).join(', ')}`);
  }
  return calculator.calculate(inputs);
}

/**
 * Get list of all available products
 */
function listProducts() {
  return Object.keys(PRODUCT_MAP);
}

module.exports = {
  calculate,
  listProducts,
  PRODUCT_MAP,
  // Direct access
  accCoverPlus,
  accCoverPlusExtra,
  lifeInsurance,
  traumaInsurance,
  tpdInsurance,
  cancerInsurance,
  keyPersonInsurance,
  shareholderProtection,
  incomeProtectionAgreed,
  incomeProtectionIndemnity,
  mortgageProtection,
  businessContinuity,
  healthInsurance,
  specifiedAccidentalInjury,
  familyTrust,
  will,
  epa,
};
