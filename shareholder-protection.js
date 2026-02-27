/**
 * Shareholder Protection Calculator
 *
 * Supports both STEPPED and LEVEL premium structures.
 *
 * Step 1 — Equity Valuation:
 *   S = (financial_metric × M_industry) × equity_share
 *
 *   Industry valuation multipliers:
 *     Accounting:           1.25 × Revenue
 *     IT Services:          1.40 × Revenue
 *     Trades:               3.00 × Profit
 *     Professional Services: 4.00 × Profit
 *
 * Step 2 — Premium using Life base rate (or TPD if specified).
 *
 * LEVEL:
 *   Default expiry: Life = 80, TPD = 65.
 *   Can override with expiryAge input.
 */

const {
  round2, interpolateAgeFactor, AGE_FACTORS,
  POLICY_FEE_MONTHLY, DISCOUNT_STANDARD, FREQ_LOADING_MONTHLY,
  OCC_CLASS_TPD, calcLumpSumPremium, calcLumpSumRisk, calcLevelPremium, LEVEL_EXPIRY_AGES,
} = require('./shared');

const INDUSTRY_MULTIPLIERS = {
  accounting:   1.25,
  it:           1.40,
  trades:       3.00,
  professional: 4.00,
};

/**
 * @param {Object} inputs
 * @param {string} inputs.industry         - 'accounting' | 'it' | 'trades' | 'professional'
 * @param {number} inputs.financialMetric  - Annual profit or revenue ($)
 * @param {number} inputs.equityShare      - 0.0–1.0 (e.g. 0.50 for 50%)
 * @param {string} [inputs.coverType]      - 'life' (default) | 'tpd'
 * @param {number} inputs.age              - Client age at entry
 * @param {string} inputs.gender           - 'male' | 'female'
 * @param {string} inputs.smoker           - 'smoker' | 'non-smoker'
 * @param {number} [inputs.occClass]       - 1–5 (default 1, applies to TPD only)
 * @param {string} [inputs.health]         - 'standard' | 'loaded'
 * @param {number} [inputs.discount]       - Override discount (default 0.10)
 * @param {string} [inputs.premiumType]    - 'stepped' (default) | 'level'
 * @param {number} [inputs.expiryAge]      - Level policy expiry age (default: 80 for life, 65 for tpd)
 */
function calculate(inputs) {
  const {
    industry, financialMetric, equityShare,
    coverType = 'life',
    age, gender, smoker, occClass = 1,
    health = 'standard', discount,
    premiumType = 'stepped', expiryAge,
  } = inputs;

  // Step 1: Valuation
  const industryMultiplier = INDUSTRY_MULTIPLIERS[industry];
  if (!industryMultiplier) throw new Error(`Invalid industry: ${industry}. Use: ${Object.keys(INDUSTRY_MULTIPLIERS).join(', ')}`);
  const businessValue = financialMetric * industryMultiplier;
  const sumInsured    = businessValue * equityShare;

  // Step 2: Factors
  const baseRate        = coverType === 'tpd' ? 0.65 : 0.825;
  const ageFactor       = interpolateAgeFactor(age, AGE_FACTORS.mortality);
  const smokerFactor    = smoker === 'smoker' ? (coverType === 'tpd' ? 1.55 : 2.00) : 1.00;
  const genderFactor    = gender === 'male' ? 1.15 : 1.00;
  const occFactor       = coverType === 'tpd' ? (OCC_CLASS_TPD[occClass] ?? 1.00) : 1.00;
  const medicalLoading  = health === 'loaded' ? 1.25 : 1.00;
  const disc            = discount ?? DISCOUNT_STANDARD;

  let monthly;
  let levelExpiry = null;

  if (premiumType === 'level') {
    const defaultExpiry = coverType === 'tpd' ? LEVEL_EXPIRY_AGES.tpd : LEVEL_EXPIRY_AGES.life;
    levelExpiry = expiryAge ?? defaultExpiry;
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
    product: 'Shareholder Protection',
    premiumType,
    ...(levelExpiry !== null && { expiryAge: levelExpiry }),
    coverType,
    valuation: {
      industry, industryMultiplier, financialMetric,
      businessValue: round2(businessValue),
      equityShare, sumInsured: round2(sumInsured),
    },
    factors: { age, ageFactor: round2(ageFactor), gender, genderFactor, smoker, smokerFactor, occClass, occFactor, health, medicalLoading },
    monthly,
    annual: round2(monthly * 12),
  };
}

module.exports = { calculate };
