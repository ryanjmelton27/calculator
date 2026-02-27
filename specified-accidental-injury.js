/**
 * Specified Accidental Injury Cover (SAIC) Calculator
 *
 * Simple flat-rate product:
 * P_monthly = (B_monthly / 100 × R_flat) + Fee_policy
 *
 * Payout = B_monthly × M_category
 */

const { round2, POLICY_FEE_MONTHLY } = require('./shared');

const FLAT_RATE = 1.20;  // per $100 of monthly benefit

const SEVERITY_MULTIPLIERS = {
  A: { multiplier: 1, desc: 'Minor Fractures (jaw, skull, forearm, big toe)' },
  B: { multiplier: 2, desc: 'Moderate Fractures (upper arm, vertebrae, kneecap)' },
  C: { multiplier: 3, desc: 'Major Fractures (pelvis, hip, femur)' },
  D: { multiplier: 6, desc: 'Severe Trauma (>20% burns, blindness in one eye)' },
  E: { multiplier: 12, desc: 'Catastrophic Injury (paralysis, total blindness, loss of 2+ limbs)' },
};

function calculate(inputs) {
  const { monthlyBenefit } = inputs;

  const premium = round2((monthlyBenefit / 100) * FLAT_RATE);
  const monthly = round2(premium + POLICY_FEE_MONTHLY);

  // Build payout table
  const payoutTable = {};
  for (const [cat, data] of Object.entries(SEVERITY_MULTIPLIERS)) {
    payoutTable[`Category ${cat}`] = {
      description: data.desc,
      payout: round2(monthlyBenefit * data.multiplier),
    };
  }

  return {
    product: 'Specified Accidental Injury Cover',
    monthlyBenefit,
    premium,
    policyFee: POLICY_FEE_MONTHLY,
    monthly,
    annual: round2(monthly * 12),
    payoutTable,
  };
}

module.exports = { calculate };
