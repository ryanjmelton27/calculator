/**
 * ACC CoverPlus (Standard) Calculator - 2025/2026
 *
 * CORRECTED FORMULA:
 * The ACC invoice for self-employed includes THREE components:
 *   1. Work Levy (CU-specific rate per $100 of liable earnings)
 *   2. Earner's Levy (per $100 of liable earnings, included in ACC invoice)
 *   3. Working Safer Levy ($0.08 per $100 of liable earnings)
 *
 * Total excl GST = Work Levy + Earner's Levy + Working Safer Levy
 * Total incl GST = Total excl GST × 1.15
 *
 * NOTE: Your original formula combined R_earner + R_work + R_safer which is
 * structurally correct, BUT the earners' levy rate is NOT $1.67 for all products.
 * The $1.67 rate is the IRD-collected employee earners' levy.
 * For CoverPlus self-employed, the earner's levy component has a different rate.
 *
 * The combined rate (work + earner's) varies by CU code AND by product type.
 * We store these as combined rates in the CU data for simplicity.
 */

const { round2, GST_RATE } = require('./shared');
const cuRates = require('./data/acc-cu-rates.json');

// 2025/2026 thresholds
const MIN_EARNINGS_FULLTIME = 49365;
const MAX_EARNINGS = 152790;
const WORKING_SAFER_RATE = 0.08;         // per $100
const COVERPLUS_COVER_RATIO = 0.80;      // cover = 80% of liable earnings

/**
 * Calculate ACC CoverPlus (Standard) levy
 *
 * @param {Object} inputs
 * @param {string} inputs.cuCode - Classification Unit code
 * @param {number} inputs.earnings - Actual/estimated annual earnings
 * @param {string} inputs.employmentStatus - 'full-time' | 'part-time'
 * @returns {Object} Levy breakdown
 */
function calculate(inputs) {
  const { cuCode, earnings, employmentStatus = 'full-time' } = inputs;

  const cu = cuRates[cuCode];
  if (!cu) throw new Error(`Unknown CU code: ${cuCode}`);
  if (cu.cp === null) throw new Error(`No CoverPlus rates available for CU ${cuCode}. Rates need to be populated.`);

  // Determine liable earnings
  let liableEarnings = earnings;
  if (employmentStatus === 'full-time') {
    liableEarnings = Math.max(liableEarnings, MIN_EARNINGS_FULLTIME);
  }
  liableEarnings = Math.min(liableEarnings, MAX_EARNINGS);

  const nominatedCover = round2(liableEarnings * COVERPLUS_COVER_RATIO);
  const base = liableEarnings / 100;

  // Combined work + earner's levy
  const combinedWorkLevy = round2(base * cu.cp);
  const workingSaferLevy = round2(base * WORKING_SAFER_RATE);

  // Breakdowns (if individual rates available)
  const workLevyOnly = cu.workCp ? round2(base * cu.workCp) : null;
  const earnersLevyOnly = cu.earnersCp ? round2(base * cu.earnersCp) : null;

  const totalExclGst = round2(combinedWorkLevy + workingSaferLevy);
  const gst = round2(totalExclGst * GST_RATE);
  const totalInclGst = round2(totalExclGst * (1 + GST_RATE));
  const monthly = round2(totalInclGst / 12);

  return {
    product: 'ACC CoverPlus (Standard)',
    cuCode,
    cuDescription: cu.desc,
    liableEarnings: round2(liableEarnings),
    nominatedCover,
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

module.exports = { calculate };
