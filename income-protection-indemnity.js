/**
 * Income Protection (Indemnity) Calculator
 *
 * Same structure as Agreed Value but F_type = 1.00 (no loading).
 * Payout subject to financial verification at claim time.
 */

const {
  round2, interpolateAgeFactor, AGE_FACTORS,
  OCC_CLASS_IP, WAIT_FACTORS, BENEFIT_FACTORS,
  calcIncomePremium,
} = require('./shared');

const BASE_RATE = 1.50;
const TYPE_INDEMNITY = 1.00;
const INCOME_CAP = 0.75;

const SMOKER = { 'non-smoker': 1.00, 'smoker': 1.30 };

function calculate(inputs) {
  const {
    annualSalary,
    age,
    smoker,
    occClass = 1,
    waitingPeriodDays = 30,
    benefitPeriodYears = 65,
    health = 'standard',
    discount,
  } = inputs;

  const annualBenefit = annualSalary * INCOME_CAP;
  const monthlyBenefit = annualBenefit / 12;

  const ageFactor = interpolateAgeFactor(age, AGE_FACTORS.mortality);
  const waitFactor = WAIT_FACTORS[waitingPeriodDays] ?? 1.00;
  const benefitFactor = BENEFIT_FACTORS[benefitPeriodYears] ?? 1.00;
  const occFactor = OCC_CLASS_IP[occClass] ?? 1.00;
  const smokerFactor = SMOKER[smoker] ?? 1.00;
  const medicalLoading = health === 'loaded' ? 1.25 : 1.00;

  const monthly = calcIncomePremium({
    monthlyBenefit,
    baseRate: BASE_RATE,
    waitFactor,
    benefitFactor,
    typeFactor: TYPE_INDEMNITY,
    occFactor,
    ageFactor,
    smokerFactor,
    medicalLoading,
    discount,
  });

  return {
    product: 'Income Protection (Indemnity)',
    annualSalary,
    monthlyBenefit: round2(monthlyBenefit),
    factors: {
      age, ageFactor: round2(ageFactor),
      occClass, occFactor,
      smoker, smokerFactor,
      waitingPeriodDays, waitFactor,
      benefitPeriodYears, benefitFactor,
      typeFactor: TYPE_INDEMNITY,
      health, medicalLoading,
    },
    monthly,
    annual: round2(monthly * 12),
  };
}

module.exports = { calculate };
