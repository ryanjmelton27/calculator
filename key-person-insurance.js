/**
 * Key Person Insurance Calculator
 *
 * Supports both STEPPED and LEVEL premium structures.
 *
 * Step 1 — Financial valuation to establish Sum Insured:
 *   Profit Method:  S = net_profit × 5.0
 *   Revenue Method: S = gross_revenue × 2.0
 *   Salary Method:  S = salary × 10.0
 *
 * Step 2 — Premium using Life/Trauma/TPD base rates.
 *   Occupation factors apply only for Trauma/TPD.
 *
 * LEVEL:
 *   Default expiry: Life = 80, Trauma/TPD = 65.
 *   Can override with expiryAge input.
 */

const {
  round2, interpolateAgeFactor, AGE_FACTORS,
  POLICY_FEE_MONTHLY, DISCOUNT_STANDARD, FREQ_LOADING_MONTHLY,
  OCC_CLASS_TPD, calcLumpSumPremium, calcLumpSumRisk, calcLevelPremium, LEVEL_EXPIRY_AGES,
} = require('./shared');

const VALUATION_MULTIPLIERS = {
  profit:  5.0,
  revenue: 2.0,
  salary:  10.0,
};

const BASE_RATES = {
  life:   0.825,
  trauma: 2.15,
  tpd:    0.65,
};

const SMOKER_LIFE   = { 'non-smoker': 1.00, 'smoker': 2.00 };
const SMOKER_TRAUMA = { 'non-smoker': 1.00, 'smoker': 1.75 };
const SMOKER_TPD    = { 'non-smoker': 1.00, 'smoker': 1.55 };

const GENDER_LIFE   = { 'male': 1.15, 'female': 1.00 };
const GENDER_TRAUMA = { 'male': 1.00, 'female': 1.10 };

/**
 * @param {Object} inputs
 * @param {string} inputs.valuationMethod  - 'profit' | 'revenue' | 'salary'
 * @param {number} inputs.financialMetric  - Dollar amount for valuation
 * @param {string} [inputs.coverType]      - 'life' (default) | 'trauma' | 'tpd'
 * @param {number} inputs.age              - Client age at entry
 * @param {string} inputs.gender           - 'male' | 'female'
 * @param {string} inputs.smoker           - 'smoker' | 'non-smoker'
 * @param {number} [inputs.occClass]       - 1–5 (default 1)
 * @param {string} [inputs.health]         - 'standard' | 'loaded'
 * @param {number} [inputs.discount]       - Override discount (default 0.10)
 * @param {string} [inputs.premiumType]    - 'stepped' (default) | 'level'
 * @param {number} [inputs.expiryAge]      - Level policy expiry age (default: 80 for life, 65 for trauma/tpd)
 */
function calculate(inputs) {
  const {
    valuationMethod, financialMetric,
    coverType = 'life',
    age, gender, smoker, occClass = 1,
    health = 'standard', discount,
    premiumType = 'stepped', expiryAge,
  } = inputs;

  // Step 1: Valuation
  const multiplier = VALUATION_MULTIPLIERS[valuationMethod];
  if (!multiplier) throw new Error(`Invalid valuation method: ${valuationMethod}`);
  const sumInsured = financialMetric * multiplier;

  // Step 2: Determine factors
  const baseRate  = BASE_RATES[coverType] ?? BASE_RATES.life;
  const ageTable  = coverType === 'trauma' ? AGE_FACTORS.trauma : AGE_FACTORS.mortality;
  const ageFactor = interpolateAgeFactor(age, ageTable);

  let smokerFactor, genderFactor, occFactor;
  if (coverType === 'trauma') {
    smokerFactor = SMOKER_TRAUMA[smoker] ?? 1.00;
    genderFactor = GENDER_TRAUMA[gender] ?? 1.00;
    occFactor    = OCC_CLASS_TPD[occClass] ?? 1.00;
  } else if (coverType === 'tpd') {
    smokerFactor = SMOKER_TPD[smoker] ?? 1.00;
    genderFactor = GENDER_LIFE[gender] ?? 1.00;
    occFactor    = OCC_CLASS_TPD[occClass] ?? 1.00;
  } else {
    smokerFactor = SMOKER_LIFE[smoker] ?? 1.00;
    genderFactor = GENDER_LIFE[gender] ?? 1.00;
    occFactor    = 1.00;
  }

  const medicalLoading = health === 'loaded' ? 1.25 : 1.00;
  const disc           = discount ?? DISCOUNT_STANDARD;

  let monthly;
  let levelExpiry = null;

  if (premiumType === 'level') {
    const defaultExpiry = coverType === 'life' ? LEVEL_EXPIRY_AGES.life : LEVEL_EXPIRY_AGES.tpd;
    levelExpiry = expiryAge ?? defaultExpiry;
    const steppedRiskFn = (a) => calcLumpSumRisk({
      sumInsured, baseRate,
      ageFactor: interpolateAgeFactor(a, ageTable),
      smokerFactor, genderFactor, occFactor, medicalLoading, discount: disc,
    });
    const levelAnnualRisk = calcLevelPremium(steppedRiskFn, age, levelExpiry);
    monthly = round2(levelAnnualRisk * (1 + FREQ_LOADING_MONTHLY) / 12 + POLICY_FEE_MONTHLY);
  } else {
    monthly = calcLumpSumPremium({
      sumInsured, baseRate,
      ageFactor, smokerFactor, genderFactor, occFactor, medicalLoading, discount: disc,
    });
  }

  return {
    product: 'Key Person Insurance',
    premiumType,
    ...(levelExpiry !== null && { expiryAge: levelExpiry }),
    coverType,
    valuation: { method: valuationMethod, financialMetric, multiplier, sumInsured: round2(sumInsured) },
    factors: { age, ageFactor: round2(ageFactor), gender, genderFactor, smoker, smokerFactor, occClass, occFactor, health, medicalLoading },
    monthly,
    annual: round2(monthly * 12),
  };
}

module.exports = { calculate };
