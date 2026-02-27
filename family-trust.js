/**
 * Family Trust Calculator
 *
 * First Year: Fee_setup + Fee_admin + Fee_capital_management + (I_gross × R_commission) + (I_net × R_tax)
 * Ongoing Monthly: (1/12) × [Fee_admin + (I_gross × R_commission)]
 *
 * Capital Management uses tiered Perpetual Guardian scale:
 *   5% on first $250,000
 *   2% on next $250,000
 *   1% on everything over $500,000
 */

const { round2 } = require('./shared');

const SETUP_FEE = 2750.00;
const ADMIN_FEE_ANNUAL = 2000.00;
const COMMISSION_STANDARD = 0.05;        // 5% of gross income
const COMMISSION_RENTAL = 0.075;         // 7.5% if rental income
const TRUSTEE_TAX_RATE = 0.39;           // 39% (April 2024 update)

function calcCapitalManagementFee(capital) {
  let fee = 0;
  if (capital <= 250000) {
    fee = capital * 0.05;
  } else if (capital <= 500000) {
    fee = 250000 * 0.05 + (capital - 250000) * 0.02;
  } else {
    fee = 250000 * 0.05 + 250000 * 0.02 + (capital - 500000) * 0.01;
  }
  return round2(fee);
}

function calculate(inputs) {
  const {
    isNewTrust = true,
    grossIncome = 0,           // annual gross income from trust assets
    netTaxableIncome = 0,      // annual net taxable income
    capitalManaged = 0,        // total capital under corporate trustee
    incomeType = 'standard',   // 'standard' | 'rental'
    useCorporateTrustee = false,
    lifeInsuranceInTrust = false,
  } = inputs;

  const commissionRate = incomeType === 'rental' ? COMMISSION_RENTAL : COMMISSION_STANDARD;
  const commissionAnnual = grossIncome * commissionRate;
  const capitalFee = useCorporateTrustee ? calcCapitalManagementFee(capitalManaged) : 0;
  const taxCost = netTaxableIncome * TRUSTEE_TAX_RATE;

  const setupFee = isNewTrust ? SETUP_FEE : 0;
  const firstYearCost = round2(setupFee + ADMIN_FEE_ANNUAL + capitalFee + commissionAnnual + taxCost);
  const ongoingAnnual = round2(ADMIN_FEE_ANNUAL + commissionAnnual);
  const ongoingMonthly = round2(ongoingAnnual / 12);

  return {
    product: 'Family Trust',
    isNewTrust,
    breakdown: {
      setupFee,
      adminFeeAnnual: ADMIN_FEE_ANNUAL,
      commissionRate,
      commissionAnnual: round2(commissionAnnual),
      capitalManagementFee: capitalFee,
      taxCost: round2(taxCost),
    },
    firstYearCost,
    ongoingAnnual,
    ongoingMonthly,
    notes: lifeInsuranceInTrust
      ? 'Trust is owner/beneficiary of Life Insurance policy. Bypasses Will/probate. Insured details dictate the Life Insurance premium (calculated separately).'
      : null,
  };
}

module.exports = { calculate };
