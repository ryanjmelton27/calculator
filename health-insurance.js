/**
 * Health Insurance Calculator
 *
 * IMPROVED:
 * - Expanded age bands: 5-year increments from 20 to 75+
 *   (your original only had 30/40/50/65+ which creates large jumps)
 * - Linear interpolation between age bands (health uses community rating, not exponential)
 * - Modular add-on pricing
 *
 * P_monthly = (B_age_band × F_gen × F_smk × F_excess × L_med) + Fee_addons
 */

const { round2 } = require('./shared');

// Monthly base premiums at $0 excess by age band
// Expanded from your 4-point table to smooth 5-year bands
const AGE_BAND_PREMIUMS = {
  20: 155.00,
  25: 178.00,
  30: 201.38,
  35: 238.50,
  40: 277.77,
  45: 320.00,
  50: 364.58,
  55: 430.00,
  60: 560.00,
  65: 729.16,
  70: 850.00,
  75: 980.00,
};

function getAgeBandPremium(age) {
  const ages = Object.keys(AGE_BAND_PREMIUMS).map(Number).sort((a, b) => a - b);
  if (age <= ages[0]) return AGE_BAND_PREMIUMS[ages[0]];
  if (age >= ages[ages.length - 1]) return AGE_BAND_PREMIUMS[ages[ages.length - 1]];

  let lower, upper;
  for (let i = 0; i < ages.length - 1; i++) {
    if (age >= ages[i] && age <= ages[i + 1]) {
      lower = ages[i];
      upper = ages[i + 1];
      break;
    }
  }
  // Linear interpolation (health insurance uses community rating, not exponential)
  const t = (age - lower) / (upper - lower);
  return AGE_BAND_PREMIUMS[lower] + t * (AGE_BAND_PREMIUMS[upper] - AGE_BAND_PREMIUMS[lower]);
}

const GENDER = { 'male': 1.00, 'female': 1.10 };
const SMOKER = { 'non-smoker': 1.00, 'smoker': 1.18 };
const EXCESS = { 0: 1.00, 500: 0.85, 1000: 0.72 };

const ADDONS = {
  'dental-optical': 42.00,
  'non-pharmac': 5.55,
};

function calculate(inputs) {
  const {
    age,
    gender,
    smoker,
    excess = 500,         // $0, $500, or $1000
    health = 'standard',
    addons = [],          // array of: 'dental-optical', 'non-pharmac'
  } = inputs;

  const basePremium = getAgeBandPremium(age);
  const genderFactor = GENDER[gender] ?? 1.00;
  const smokerFactor = SMOKER[smoker] ?? 1.00;
  const excessFactor = EXCESS[excess] ?? 0.85;
  const medicalLoading = health === 'loaded' ? 1.25 : 1.00;

  const corePremium = basePremium * genderFactor * smokerFactor * excessFactor * medicalLoading;

  let addonTotal = 0;
  const addonDetails = {};
  for (const addon of addons) {
    if (ADDONS[addon]) {
      addonTotal += ADDONS[addon];
      addonDetails[addon] = ADDONS[addon];
    }
  }

  const monthly = round2(corePremium + addonTotal);

  return {
    product: 'Health Insurance',
    factors: {
      age, basePremium: round2(basePremium),
      gender, genderFactor,
      smoker, smokerFactor,
      excess, excessFactor,
      health, medicalLoading,
    },
    addons: addonDetails,
    addonTotal: round2(addonTotal),
    corePremium: round2(corePremium),
    monthly,
    annual: round2(monthly * 12),
  };
}

module.exports = { calculate };
