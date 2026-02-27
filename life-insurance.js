/**
 * Life Insurance Calculator
 *
 * Supports both STEPPED and LEVEL premium structures.
 *
 * STEPPED (default):
 *   P_monthly = (1/12) × (S × R_base × F_age × F_smk × F_gen × F_occ × L_med)
 *               × (1 - D_disc) × (1 + L_freq) + Fee_policy
 *
 * LEVEL:
 *   Uses PV annuity equivalence over the policy term (entry age → expiry age, default 80).
 *   The risk component is levelled; policy fee and frequency loading are then applied.
 *   Level premium is fixed for the life of the policy — no re-pricing on each birthday.
 */

const {
  round2, interpolateAgeFactor, AGE_FACTORS,
  POLICY_FEE_MONTHLY, DISCOUNT_STANDARD, FREQ_LOADING_MONTHLY,
  calcLumpSumPremium, calcLumpSumRisk, calcLevelPremium, LEVEL_EXPIRY_AGES,
} = require('./shared');

const BASE_RATE = 0.825;  // per 1,000 units

const SMOKER = { 'non-smoker': 1.00, 'smoker': 2.00 };
const GENDER = { 'male': 1.15, 'female': 1.00 };

/**
 * @param {Object} inputs
 * @param {number} inputs.sumInsured    - Total death benefit ($)
 * @param {number} inputs.age           - Client age at entry
 * @param {string} inputs.gender        - 'male' | 'female'
 * @param {string} inputs.smoker        - 'smoker' | 'non-smoker'
 * @param {string} [inputs.health]      - 'standard' | 'loaded'
 * @param {number} [inputs.discount]    - Override discount (default 0.10)
 * @param {string} [inputs.premiumType] - 'stepped' (default) | 'level'
 * @param {number} [inputs.expiryAge]   - Level policy expiry age (default 80)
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
  const ageFactor       = interpolateAgeFactor(age, AGE_FACTORS.mortality);

  let monthly;
  let levelExpiry = null;

  if (premiumType === 'level') {
    levelExpiry = expiryAge ?? LEVEL_EXPIRY_AGES.life;
    const steppedRiskFn = (a) => calcLumpSumRisk({
      sumInsured,
      baseRate: BASE_RATE,
      ageFactor: interpolateAgeFactor(a, AGE_FACTORS.mortality),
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
    product: 'Life Insurance',
    premiumType,
    ...(levelExpiry !== null && { expiryAge: levelExpiry }),
    sumInsured,
    factors: { age, ageFactor: round2(ageFactor), gender, genderFactor, smoker, smokerFactor, health, medicalLoading },
    monthly,
    annual: round2(monthly * 12),
  };
}

module.exports = { calculate };
