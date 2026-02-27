/**
 * Income Protection (Agreed Value) Calculator
 *
 * IMPROVED:
 * - Age interpolation for smooth curves
 * - F_type_agreed = 1.15 (Agreed Value loading, immune to income fluctuation)
 * - Monthly benefit = salary × 0.75 / 12 (75% cap, locked at application)
 *
 * P_monthly = (B/100 × R_base × F_wait × F_benefit × F_type × F_occ × F_age × F_smk × L_med)
 *             × (1 - D_disc) + Fee_monthly
 */

const {
  round2, interpolateAgeFactor, AGE_FACTORS,
  OCC_CLASS_IP, WAIT_FACTORS, BENEFIT_FACTORS,
  POLICY_FEE_MONTHLY, DISCOUNT_STANDARD,
  calcIncomePremium,
} = require('./shared');

const BASE_RATE = 1.50;
const TYPE_AGREED = 1.15;
const INCOME_CAP = 0.75;

const SMOKER = { 'non-smoker': 1.00, 'smoker': 1.30 };

function calculate(inputs) {
  const {
    annualSalary,
    age,
    smoker,
    occClass = 1,
    waitingPeriodDays = 30,
    benefitPeriodYears = 65,  // 2, 5, 65, or 70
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
    typeFactor: TYPE_AGREED,
    occFactor,
    ageFactor,
    smokerFactor,
    medicalLoading,
    discount,
  });

  return {
    product: 'Income Protection (Agreed Value)',
    annualSalary,
    monthlyBenefit: round2(monthlyBenefit),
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
