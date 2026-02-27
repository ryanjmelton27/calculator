/**
 * Cancer Insurance Calculator
 *
 * Supports both STEPPED and LEVEL premium structures.
 *
 * Base rate = 1.62 (75% of Trauma's 2.15)
 * Uses trauma age curve (steeper progression)
 * Occupation is flat 1.00 (biological event)
 * Female 1.10x (breast/cervical cancer incidence)
 *
 * LEVEL:
 *   Uses PV annuity equivalence over the policy term (entry age → expiry age, default 65).
 */

const {
  round2, interpolateAgeFactor, AGE_FACTORS,
  POLICY_FEE_MONTHLY, DISCOUNT_STANDARD, FREQ_LOADING_MONTHLY,
  calcLumpSumPremium, calcLumpSumRisk, calcLevelPremium, LEVEL_EXPIRY_AGES,
} = require('./shared');

const BASE_RATE = 1.62;

const SMOKER = { 'non-smoker': 1.00, 'smoker': 1.75 };
const GENDER = { 'male': 1.00, 'female': 1.10 };

/**
 * @param {Object} inputs
 * @param {number} inputs.sumInsured    - Cancer benefit ($)
 * @param {number} inputs.age           - Client age at entry
 * @param {string} inputs.gender        - 'male' | 'female'
 * @param {string} inputs.smoker        - 'smoker' | 'non-smoker'
 * @param {string} [inputs.health]      - 'standard' | 'loaded'
 * @param {number} [inputs.discount]    - Override discount (default 0.10)
 * @param {string} [inputs.premiumType] - 'stepped' (default) | 'level'
 * @param {number} [inputs.expiryAge]   - Level policy expiry age (default 65)
 */
function calculate(inputs) {
  const {
    sumInsured, age, gender, smoker,
    health = 'standard', discount,
    premiumType = 'stepped', expiryAge,
  } = inputs;

  const smokerFactor    = SMOKER[smoker] ?? 1.00;
  const genderFactor    = GENDER[gender] ?? 1.00;
  const occFactor       = 1.00;
  const medicalLoading  = health === 'loaded' ? 1.25 : 1.00;
  const disc            = discount ?? DISCOUNT_STANDARD;
  const ageFactor       = interpolateAgeFactor(age, AGE_FACTORS.trauma);

  let monthly;
  let levelExpiry = null;

  if (premiumType === 'level') {
    levelExpiry = expiryAge ?? LEVEL_EXPIRY_AGES.cancer;
    const steppedRiskFn = (a) => calcLumpSumRisk({
      sumInsured, baseRate: BASE_RATE,
      ageFactor: interpolateAgeFactor(a, AGE_FACTORS.trauma),
      smokerFactor, genderFactor, occFactor, medicalLoading, discount: disc,
    });
    const levelAnnualRisk = calcLevelPremium(steppedRiskFn, age, levelExpiry);
    monthly = round2(levelAnnualRisk * (1 + FREQ_LOADING_MONTHLY) / 12 + POLICY_FEE_MONTHLY);
  } else {
    monthly = calcLumpSumPremium({
      sumInsured, baseRate: BASE_RATE,
      ageFactor, smokerFactor, genderFactor, occFactor, medicalLoading, discount: disc,
    });
  }

  return {
    product: 'Cancer Insurance',
    premiumType,
    ...(levelExpiry !== null && { expiryAge: levelExpiry }),
    sumInsured,
    factors: { age, ageFactor: round2(ageFactor), gender, genderFactor, smoker, smokerFactor, health, medicalLoading },
    monthly,
    annual: round2(monthly * 12),
  };
}

module.exports = { calculate };
