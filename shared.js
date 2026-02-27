/**
 * Shared constants, helpers, and interpolation functions
 * Used across all insurance product calculators.
 */

// ============================================================
// ROUNDING
// ============================================================
function round2(n) {
  return Math.round(n * 100) / 100;
}

// ============================================================
// AGE INTERPOLATION
// ============================================================
// Instead of only supporting ages 30/40/50/60, this performs
// log-linear interpolation between known data points.
// Mortality/morbidity curves are exponential, so log-linear
// interpolation is more accurate than simple linear.

function interpolateAgeFactor(age, ageTable) {
  const ages = Object.keys(ageTable).map(Number).sort((a, b) => a - b);

  if (age <= ages[0]) return ageTable[ages[0]];
  if (age >= ages[ages.length - 1]) return ageTable[ages[ages.length - 1]];

  let lower, upper;
  for (let i = 0; i < ages.length - 1; i++) {
    if (age >= ages[i] && age <= ages[i + 1]) {
      lower = ages[i];
      upper = ages[i + 1];
      break;
    }
  }

  const lnLower = Math.log(ageTable[lower]);
  const lnUpper = Math.log(ageTable[upper]);
  const t = (age - lower) / (upper - lower);
  return Math.exp(lnLower + t * (lnUpper - lnLower));
}

// ============================================================
// SHARED AGE FACTOR TABLES
// ============================================================
const AGE_FACTORS = {
  // Life, Key Person (Life), Shareholder, TPD, IP, Mortgage, Business Continuity
  mortality: { 20: 0.60, 25: 0.80, 30: 1.00, 35: 1.40, 40: 2.05, 45: 3.40, 50: 5.60, 55: 9.80, 60: 16.20, 65: 25.00 },
  // Trauma, Cancer
  trauma: { 20: 0.55, 25: 0.75, 30: 1.00, 35: 1.55, 40: 2.40, 45: 4.20, 50: 6.85, 55: 12.50, 60: 20.00, 65: 30.00 },
};

// ============================================================
// SHARED CONSTANTS
// ============================================================
const POLICY_FEE_MONTHLY = 11.02;       // $132.26 / 12
const DISCOUNT_STANDARD = 0.10;          // 10% bundling discount
const FREQ_LOADING_MONTHLY = 0.08;       // 8% monthly payment loading
const GST_RATE = 0.15;

// ============================================================
// OCCUPATION CLASSES
// ============================================================
const OCC_CLASS_TPD = { 1: 1.00, 2: 1.25, 3: 1.55, 4: 2.05, 5: 3.00 };
const OCC_CLASS_IP  = { 1: 1.00, 2: 1.225, 3: 1.55, 4: 2.05, 5: 3.00 };

// ============================================================
// WAITING PERIOD FACTORS (IP/Mortgage/Business Continuity)
// ============================================================
const WAIT_FACTORS = {
  14: 1.475,
  30: 1.00,
  60: 0.80,
  90: 0.575,
  365: 0.275,   // 1 year
  730: 0.275,   // 2 years
};

// ============================================================
// BENEFIT PERIOD FACTORS
// ============================================================
const BENEFIT_FACTORS = {
  2: 0.50,
  5: 0.75,
  65: 1.00,     // "to age 65"
  70: 1.175,    // "to age 70"
};

// ============================================================
// CORE LUMP-SUM PREMIUM FORMULA
// ============================================================
// Used by: Life, Trauma, TPD, Cancer, Key Person, Shareholder
function calcLumpSumPremium({ sumInsured, baseRate, ageFactor, smokerFactor, genderFactor, occFactor, medicalLoading, discount, freqLoading, policyFee }) {
  const S = sumInsured / 1000;
  const grossAnnual = S * baseRate * ageFactor * smokerFactor * genderFactor * occFactor * medicalLoading;
  const afterDiscount = grossAnnual * (1 - (discount ?? DISCOUNT_STANDARD));
  const afterFreq = afterDiscount * (1 + (freqLoading ?? FREQ_LOADING_MONTHLY));
  const monthly = afterFreq / 12 + (policyFee ?? POLICY_FEE_MONTHLY);
  return round2(monthly);
}

// ============================================================
// LEVEL PREMIUM SUPPORT
// ============================================================

// Default policy expiry ages for level premium products (NZ market standard)
const LEVEL_EXPIRY_AGES = {
  life:   80,   // Life: typically level to 80 or 85
  trauma: 65,   // Trauma: typically level to 65
  tpd:    65,   // TPD: typically level to 65
  cancer: 65,   // Cancer: typically level to 65
};

const LEVEL_DISCOUNT_RATE = 0.05;  // 5% p.a. — standard actuarial discount rate for NZ

/**
 * Annual risk premium only (no policy fee, no frequency loading).
 * Used as the input function for calcLevelPremium.
 */
function calcLumpSumRisk({ sumInsured, baseRate, ageFactor, smokerFactor, genderFactor, occFactor, medicalLoading, discount }) {
  const S = sumInsured / 1000;
  const grossAnnual = S * baseRate * ageFactor * smokerFactor * genderFactor * occFactor * medicalLoading;
  return grossAnnual * (1 - (discount ?? DISCOUNT_STANDARD));
}

/**
 * Converts a stepped risk premium into a level (fixed) premium using
 * present-value annuity equivalence over the policy term.
 *
 * Formula:
 *   Level = Σ(t=0..T-1) [ steppedRisk(entryAge+t) × v^t ]
 *         / Σ(t=0..T-1) [ v^t ]
 *   where v = 1 / (1 + discountRate), T = expiryAge - entryAge
 *
 * The result is the level ANNUAL risk premium.
 * Caller adds frequency loading and policy fee to get the final monthly premium.
 *
 * @param {Function} steppedRiskFn  - age => annual risk premium (no fee, no freq loading)
 * @param {number}   entryAge       - client's current age
 * @param {number}   expiryAge      - age at policy expiry (e.g. 65, 80)
 * @param {number}   [discountRate] - annual discount rate (default 5%)
 * @returns {number} level annual risk premium
 */
function calcLevelPremium(steppedRiskFn, entryAge, expiryAge, discountRate = LEVEL_DISCOUNT_RATE) {
  if (entryAge >= expiryAge) return steppedRiskFn(entryAge);
  const term = expiryAge - entryAge;
  let pvPremiums = 0;
  let pvAnnuity = 0;
  for (let t = 0; t < term; t++) {
    const v = Math.pow(1 / (1 + discountRate), t);
    pvPremiums += steppedRiskFn(entryAge + t) * v;
    pvAnnuity += v;
  }
  return pvPremiums / pvAnnuity;
}

// ============================================================
// CORE INCOME PREMIUM FORMULA
// ============================================================
// Used by: IP Agreed, IP Indemnity, Mortgage Protection, Business Continuity
function calcIncomePremium({ monthlyBenefit, baseRate, waitFactor, benefitFactor, typeFactor, occFactor, ageFactor, smokerFactor, medicalLoading, discount, policyFee }) {
  const B = monthlyBenefit / 100;
  const gross = B * baseRate * waitFactor * benefitFactor * typeFactor * occFactor * ageFactor * smokerFactor * medicalLoading;
  const afterDiscount = gross * (1 - (discount ?? DISCOUNT_STANDARD));
  const monthly = afterDiscount + (policyFee ?? POLICY_FEE_MONTHLY);
  return round2(monthly);
}

// ============================================================
// INPUT VALIDATION HELPER
// ============================================================
function validateRequired(inputs, requiredFields) {
  const errors = [];
  for (const field of requiredFields) {
    if (inputs[field] === undefined || inputs[field] === null || inputs[field] === '') {
      errors.push(`Missing required field: ${field}`);
    }
  }
  return errors;
}

module.exports = {
  round2,
  interpolateAgeFactor,
  AGE_FACTORS,
  POLICY_FEE_MONTHLY,
  DISCOUNT_STANDARD,
  FREQ_LOADING_MONTHLY,
  GST_RATE,
  OCC_CLASS_TPD,
  OCC_CLASS_IP,
  WAIT_FACTORS,
  BENEFIT_FACTORS,
  calcLumpSumPremium,
  calcLumpSumRisk,
  calcLevelPremium,
  LEVEL_EXPIRY_AGES,
  LEVEL_DISCOUNT_RATE,
  calcIncomePremium,
  validateRequired,
};
