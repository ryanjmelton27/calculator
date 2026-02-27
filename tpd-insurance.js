/**
 * Total and Permanent Disability (TPD) Insurance Calculator
 *
 * Supports both STEPPED and LEVEL premium structures.
 *
 * STEPPED (default):
 *   P_monthly = (1/12) × (S × R_base × F_age × F_smk × F_gen × F_occ × L_med)
 *               × (1 - D_disc) × (1 + L_freq) + Fee_policy
 *
 * LEVEL:
 *   Uses PV annuity equivalence over the policy term (entry age → expiry age, default 65).
 *   Supports both "Any Occupation" and "Own Occupation" definitions.
 *   Occupation class multipliers apply.
 */

const {
  round2, interpolateAgeFactor, AGE_FACTORS,
  POLICY_FEE_MONTHLY, DISCOUNT_STANDARD, FREQ_LOADING_MONTHLY,
  OCC_CLASS_TPD, calcLumpSumPremium, calcLumpSumRisk, calcLevelPremium, LEVEL_EXPIRY_AGES,
} = require('./shared');

const BASE_RATES = {
  'any-occupation': 0.65,
  'own-occupation': 0.80,
};

const SMOKER = { 'non-smoker': 1.00, 'smoker': 1.55 };
const GENDER = { 'male': 1.15, 'female': 1.00 };

/**
 * @param {Object} inputs
 * @param {number} inputs.sumInsured    - TPD benefit ($)
 * @param {number} inputs.age           - Client age at entry
 * @param {string} inputs.gender        - 'male' | 'female'
 * @param {string} inputs.smoker        - 'smoker' | 'non-smoker'
 * @param {number} [inputs.occClass]    - 1–5 (default 1)
 * @param {string} [inputs.definition]  - 'any-occupation' (default) | 'own-occupation'
 * @param {string} [inputs.health]      - 'standard' | 'loaded'
 * @param {number} [inputs.discount]    - Override discount (default 0.10)
 * @param {string} [inputs.premiumType] - 'stepped' (default) | 'level'
 * @param {number} [inputs.expiryAge]   - Level policy expiry age (default 65)
 */
function calculate(inputs) {
  const {
    sumInsured, age, gender, smoker,
    occClass = 1, definition = 'any-occupation',
    health = 'standard', discount,
    premiumType = 'stepped', expiryAge,
  } = inputs;

  const baseRate        = BASE_RATES[definition] ?? BASE_RATES['any-occupation'];
  const smokerFactor    = SMOKER[smoker] ?? 1.00;
  const genderFactor    = GENDER[gender] ?? 1.00;
  const occFactor       = OCC_CLASS_TPD[occClass] ?? 1.00;
  const medicalLoading  = health === 'loaded' ? 1.25 : 1.00;
  const disc            = discount ?? DISCOUNT_STANDARD;
  const ageFactor       = interpolateAgeFactor(age, AGE_FACTORS.mortality);

  let monthly;
  let levelExpiry = null;

  if (premiumType === 'level') {
    levelExpiry = expiryAge ?? LEVEL_EXPIRY_AGES.tpd;
    const steppedRiskFn = (a) => calcLumpSumRisk({
      sumInsured, baseRate,
      ageFactor: interpolateAgeFactor(a, AGE_FACTORS.mortality),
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
    product: 'TPD Insurance',
    premiumType,
    ...(levelExpiry !== null && { expiryAge: levelExpiry }),
    definition,
    sumInsured,
    factors: { age, ageFactor: round2(ageFactor), gender, genderFactor, smoker, smokerFactor, occClass, occFactor, health, medicalLoading },
    monthly,
    annual: round2(monthly * 12),
  };
}

module.exports = { calculate };
