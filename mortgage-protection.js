/**
 * Mortgage Protection Insurance Calculator
 *
 * KEY DIFFERENCE from IP: Benefit is based on mortgage repayment, NOT salary.
 * No 75% income cap. F_type is hardcoded to 1.15 (Agreed Value).
 */

const {
  round2, interpolateAgeFactor, AGE_FACTORS,
  OCC_CLASS_IP, WAIT_FACTORS, BENEFIT_FACTORS,
  calcIncomePremium,
} = require('./shared');

const BASE_RATE = 1.50;
const TYPE_AGREED = 1.15;  // Hardcoded: mortgage benefit is always agreed value

const SMOKER = { 'non-smoker': 1.00, 'smoker': 1.30 };

function calculate(inputs) {
  const {
    monthlyMortgage,    // Monthly mortgage repayment (no income cap applied)
    age,
    smoker,
    occClass = 1,
    waitingPeriodDays = 30,
    benefitPeriodYears = 65,
    health = 'standard',
    discount,
  } = inputs;

  const ageFactor = interpolateAgeFactor(age, AGE_FACTORS.mortality);
  const waitFactor = WAIT_FACTORS[waitingPeriodDays] ?? 1.00;
  const benefitFactor = BENEFIT_FACTORS[benefitPeriodYears] ?? 1.00;
  const occFactor = OCC_CLASS_IP[occClass] ?? 1.00;
  const smokerFactor = SMOKER[smoker] ?? 1.00;
  const medicalLoading = health === 'loaded' ? 1.25 : 1.00;

  const monthly = calcIncomePremium({
    monthlyBenefit: monthlyMortgage,
    baseRate: BASE_RATE,
    waitFactor,
    benefitFactor,
    typeFactor: TYPE_AGREED,
    occFactor,
    ageFactor,
    smokerFactor,
    medicalLoading,
    discount,
  });

  return {
    product: 'Mortgage Protection Insurance',
    monthlyMortgage,
    factors: {
      age, ageFactor: round2(ageFactor),
      occClass, occFactor,
      smoker, smokerFactor,
      waitingPeriodDays, waitFactor,
      benefitPeriodYears, benefitFactor,
      typeFactor: TYPE_AGREED,
      health, medicalLoading,
    },
    monthly,
    annual: round2(monthly * 12),
  };
}

module.exports = { calculate };
