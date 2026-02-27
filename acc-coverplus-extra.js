/**
 * ACC CoverPlus Extra Calculator - 2025/2026
 *
 * CORRECTED FORMULA:
 * CPX uses the nominated cover amount (NOT earnings) as the base.
 * There are TWO policy options with DIFFERENT rates:
 *   - Standard: higher work levy rate
 *   - LLWC (Lower Levels of Weekly Compensation): lower work levy rate, same earner's levy
 *
 * Total excl GST = (Cover/100 × Combined Work+Earner's Rate) + (Cover/100 × Working Safer)
 * Total incl GST = Total excl GST × 1.15
 *
 * KEY CORRECTIONS from your original formula:
 * 1. R_earner is NOT $1.67 - it's a different rate for CPX ($1.8175 for CU 02130)
 * 2. R_work is different between Standard and LLWC policy types
 * 3. Your 4 generic "classes" (0.03, 0.54, 1.05, 2.03) are inaccurate —
 *    each of the 537 CU codes has its own specific rate
 * 4. Standard and LLWC must be calculated separately (different rates)
 */

const { round2, GST_RATE } = require('./shared');
const cuRates = require('./data/acc-cu-rates.json');

// 2025/2026 thresholds
const CPX_MIN_COVER = 39492;
const CPX_MAX_COVER = 122232;
const WORKING_SAFER_RATE = 0.08;    // per $100

/**
 * Calculate ACC CoverPlus Extra levy
 *
 * @param {Object} inputs
 * @param {string} inputs.cuCode - Classification Unit code
 * @param {number} inputs.agreedCover - Annual pre-agreed cover amount
 * @param {string} inputs.policyType - 'standard' | 'llwc'
 * @returns {Object} Levy breakdown
 */
function calculate(inputs) {
  const { cuCode, agreedCover, policyType = 'standard' } = inputs;

  const cu = cuRates[cuCode];
  if (!cu) throw new Error(`Unknown CU code: ${cuCode}`);

  const rateKey = policyType === 'llwc' ? 'cpxl' : 'cpxs';
  if (cu[rateKey] === null) {
    throw new Error(`No CPX ${policyType} rates available for CU ${cuCode}. Rates need to be populated.`);
  }

  // Clamp cover to valid range
  const cover = Math.min(Math.max(agreedCover, CPX_MIN_COVER), CPX_MAX_COVER);
  const base = cover / 100;

  // Combined work + earner's levy
  const combinedWorkLevy = round2(base * cu[rateKey]);
  const workingSaferLevy = round2(base * WORKING_SAFER_RATE);

  // Breakdowns (if individual rates available)
  const workRateKey = policyType === 'llwc' ? 'workCpxl' : 'workCpxs';
  const earnersRateKey = policyType === 'llwc' ? 'earnersCpxl' : 'earnersCpxs';
  const workLevyOnly = cu[workRateKey] ? round2(base * cu[workRateKey]) : null;
  const earnersLevyOnly = cu[earnersRateKey] ? round2(base * cu[earnersRateKey]) : null;

  const totalExclGst = round2(combinedWorkLevy + workingSaferLevy);
  const gst = round2(totalExclGst * GST_RATE);
  const totalInclGst = round2(totalExclGst * (1 + GST_RATE));
  const monthly = round2(totalInclGst / 12);

  return {
    product: `ACC CoverPlus Extra (${policyType === 'llwc' ? 'LLWC' : 'Standard'})`,
    cuCode,
    cuDescription: cu.desc,
    agreedCover: round2(agreedCover),
    effectiveCover: round2(cover),
    coverClamped: cover !== agreedCover,
    breakdown: {
      workLevy: workLevyOnly,
      earnersLevy: earnersLevyOnly,
      netTotalWorkLevy: combinedWorkLevy,
      workingSaferLevy,
    },
    totalExclGst,
    gst,
    totalInclGst,
    monthly,
  };
}

/**
 * Compare all three ACC products side by side
 * (matching the ACC calculator output format)
 */
function compareAll(inputs) {
  const { cuCode, earnings, agreedCover, employmentStatus = 'full-time' } = inputs;
  const coverPlus = require('./acc-coverplus');

  return {
    coverPlus: coverPlus.calculate({ cuCode, earnings, employmentStatus }),
    cpxStandard: calculate({ cuCode, agreedCover, policyType: 'standard' }),
    cpxLlwc: calculate({ cuCode, agreedCover, policyType: 'llwc' }),
  };
}

module.exports = { calculate, compareAll };
