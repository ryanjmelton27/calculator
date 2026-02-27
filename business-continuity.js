/**
 * Business Continuity Insurance Calculator
 *
 * Step 1: Valuation
 *   Monthly benefit = (Annual Fixed Expenses / 12) × Indemnity Period Multiplier
 *   M_indemnity: 12 months = 1.0, 18 months = 1.5, 24 months = 2.0
 *
 * Step 2: Premium using IP formula
 *   F_benefit locked at 0.50 (2 years, industry standard)
 *   F_type locked at 1.15 (Agreed Value)
 *   Default wait: 90 days (F_wait = 0.575)
 */

const {
  round2, interpolateAgeFactor, AGE_FACTORS,
  OCC_CLASS_IP, WAIT_FACTORS,
  calcIncomePremium,
} = require('./shared');

const BASE_RATE = 1.50;
const TYPE_AGREED = 1.15;
const BENEFIT_FACTOR_LOCKED = 0.50;  // 2-year benefit period

const INDEMNITY_MULTIPLIERS = { 12: 1.0, 18: 1.5, 24: 2.0 };
const SMOKER = { 'non-smoker': 1.00, 'smoker': 1.30 };

function calculate(inputs) {
  const {
    annualFixedExpenses,
    indemnityPeriodMonths = 12,   // 12, 18, or 24
    age,                           // business owner age
    smoker,
    occClass = 1,
    waitingPeriodDays = 90,
    health = 'standard',
    discount,
  } = inputs;

  const indemnityMultiplier = INDEMNITY_MULTIPLIERS[indemnityPeriodMonths] ?? 1.0;
  const monthlyBenefit = (annualFixedExpenses / 12) * indemnityMultiplier;

  const ageFactor = interpolateAgeFactor(age, AGE_FACTORS.mortality);
  const waitFactor = WAIT_FACTORS[waitingPeriodDays] ?? 0.575;
  const occFactor = OCC_CLASS_IP[occClass] ?? 1.00;
  const smokerFactor = SMOKER[smoker] ?? 1.00;
  const medicalLoading = health === 'loaded' ? 1.25 : 1.00;

  const monthly = calcIncomePremium({
    monthlyBenefit,
    baseRate: BASE_RATE,
    waitFactor,
    benefitFactor: BENEFIT_FACTOR_LOCKED,
    typeFactor: TYPE_AGREED,
    occFactor,
    ageFactor,
    smokerFactor,
    medicalLoading,
    discount,
  });

  return {
    product: 'Business Continuity Insurance',
    annualFixedExpenses,
    indemnityPeriodMonths,
    monthlyBenefit: round2(monthlyBenefit),
    factors: {
      age, ageFactor: round2(ageFactor),
      occClass, occFactor,
      smoker, smokerFactor,
      waitingPeriodDays, waitFactor,
      benefitFactor: BENEFIT_FACTOR_LOCKED,
      typeFactor: TYPE_AGREED,
      health, medicalLoading,
    },
    monthly,
    annual: round2(monthly * 12),
  };
}

module.exports = { calculate };
